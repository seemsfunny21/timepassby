import type { CharacterSave } from "../../domain/character/local-save-types";
import { applyExperience } from "../../domain/character/progression";
import { refreshActivityEnergy, type ActivityEnergy } from "../../domain/actions/activity-energy";
import { getTravelMinutes, getWorldLocation, WORLD_ENEMIES } from "../../domain/world/world-map";
import { getDynamicPatrol, isPatrolActive } from "../../domain/world/dynamic-threats";
import { readActivityEnergy, readWorldState, type WorldState } from "../../domain/world/world-state";
import { getGameplayMode, getLocalCharacter, saveSoloMutation } from "../../infrastructure/local/solo-save-service";

export interface SoloWorldSnapshot {
  character: CharacterSave;
  world: WorldState;
  energy: ActivityEnergy;
  now: string;
}

function jsonValue<T>(value: T): CharacterSave["payload"][string] {
  return value as unknown as CharacterSave["payload"][string];
}

function ensureSolo(mode: string): void {
  if (mode !== "solo") throw new Error("Το νέο σύστημα χάρτη είναι προς το παρόν διαθέσιμο μόνο στην προσωπική λειτουργία. Η ομαδική έκδοση απαιτεί server-authoritative gameplay.");
}

async function currentCharacter(profileId: string): Promise<CharacterSave> {
  if (!profileId) throw new Error("Απαιτείται συνδεδεμένος λογαριασμός.");
  ensureSolo(await getGameplayMode(profileId));
  const character = await getLocalCharacter(profileId);
  if (!character) throw new Error("Δεν βρέθηκε χαρακτήρας.");
  return character;
}

export async function getSoloWorldSnapshot(profileId: string, now = new Date()): Promise<SoloWorldSnapshot> {
  const character = await currentCharacter(profileId);
  const energy = refreshActivityEnergy(readActivityEnergy(character.payload.activityEnergy), now);
  return {
    character,
    world: { ...readWorldState(character.payload.worldState), dynamicPatrol: getDynamicPatrol(now) },
    energy,
    now: now.toISOString()
  };
}

async function commitWorldMutation(input: {
  character: CharacterSave;
  world: WorldState;
  type: string;
  payload: Record<string, string | number | boolean | null>;
  now: Date;
  energyCost?: number;
}): Promise<CharacterSave> {
  return saveSoloMutation({
    character: {
      ...input.character,
      payload: { ...input.character.payload, worldState: jsonValue(input.world) }
    },
    activityEnergyCost: input.energyCost,
    now: input.now,
    event: {
      id: crypto.randomUUID(),
      characterId: input.character.id,
      type: input.type,
      payload: input.payload
    }
  });
}

export async function startSoloTravel(profileId: string, destinationId: string, now = new Date(), random = Math.random): Promise<SoloWorldSnapshot> {
  const character = await currentCharacter(profileId);
  const world = readWorldState(character.payload.worldState);
  if (world.travel) throw new Error("Βρίσκεσαι ήδη σε ταξίδι.");
  if (world.battle) throw new Error("Δεν μπορείς να ταξιδέψεις όσο βρίσκεσαι σε μάχη.");
  const destination = getWorldLocation(destinationId);
  if (!destination) throw new Error("Η τοποθεσία δεν υπάρχει στον χάρτη.");
  const minutes = getTravelMinutes(world.currentLocationId, destinationId);
  if (minutes === null) throw new Error("Η τοποθεσία δεν συνδέεται με την τρέχουσα θέση σου.");
  const arrivesAt = new Date(now.getTime() + minutes * 60_000);
  const availableEnergy = refreshActivityEnergy(readActivityEnergy(character.payload.activityEnergy), now);
  const ambushEnemyId = destination.ambushChance && availableEnergy.remaining >= 2 && random() < destination.ambushChance
    ? destination.ambushEnemyId ?? null
    : null;
  const nextWorld: WorldState = {
    ...world,
    travel: {
      fromId: world.currentLocationId,
      toId: destinationId,
      startedAt: now.toISOString(),
      arrivesAt: arrivesAt.toISOString(),
      ambushEnemyId
    }
  };
  const saved = await commitWorldMutation({
    character, world: nextWorld, type: "world.travel.started",
    payload: { fromId: world.currentLocationId, toId: destinationId, minutes },
    now
  });
  return getSoloWorldSnapshotFromCharacter(saved, now);
}

export async function completeSoloTravel(profileId: string, now = new Date()): Promise<SoloWorldSnapshot> {
  const character = await currentCharacter(profileId);
  const world = readWorldState(character.payload.worldState);
  if (!world.travel) return getSoloWorldSnapshotFromCharacter(character, now);
  if (new Date(world.travel.arrivesAt).getTime() > now.getTime()) {
    return getSoloWorldSnapshotFromCharacter(character, now);
  }
  const destination = getWorldLocation(world.travel.toId);
  if (!destination) throw new Error("Ο προορισμός του ταξιδιού δεν είναι πλέον διαθέσιμος.");
  const ambushEnemy = world.travel.ambushEnemyId ? WORLD_ENEMIES[world.travel.ambushEnemyId] : undefined;
  const battle = ambushEnemy ? {
    locationId: destination.id,
    enemyId: ambushEnemy.id,
    enemyHealth: ambushEnemy.maxHealth,
    heroHealth: world.heroHealth,
    startedAt: now.toISOString(),
    source: "patrol" as const
  } : null;
  const nextWorld: WorldState = {
    ...world,
    currentLocationId: destination.id,
    discoveredLocationIds: [...new Set([...world.discoveredLocationIds, destination.id])],
    travel: null,
    battle
  };
  const saved = await commitWorldMutation({
    character, world: nextWorld, type: battle ? "world.travel.ambush" : "world.travel.arrived",
    payload: { locationId: destination.id, ambush: Boolean(battle), enemyId: battle?.enemyId ?? null },
    energyCost: battle ? 2 : undefined,
    now
  });
  return getSoloWorldSnapshotFromCharacter(saved, now);
}

export async function beginSoloEncounter(profileId: string, now = new Date()): Promise<SoloWorldSnapshot> {
  const character = await currentCharacter(profileId);
  const world = readWorldState(character.payload.worldState);
  if (world.travel) throw new Error("Πρέπει πρώτα να ολοκληρωθεί το ταξίδι.");
  if (world.battle) throw new Error("Υπάρχει ήδη ενεργή μάχη.");
  const location = getWorldLocation(world.currentLocationId);
  if (!location) throw new Error("Η τοποθεσία δεν υπάρχει.");
  const patrol = getDynamicPatrol(now);
  const activePatrol = isPatrolActive(patrol, now) && patrol.locationId === location.id ? patrol : null;
  const enemyId = activePatrol?.enemyId ?? location.encounterId;
  if (!enemyId) throw new Error("Δεν υπάρχει γνωστή εχθρική παρουσία σε αυτή την τοποθεσία.");
  if (location.kind === "lair" && world.lairStates[location.id] && world.lairStates[location.id] !== "active") {
    throw new Error("Αυτή η φωλιά έχει μετασχηματιστεί μόνιμα και δεν φιλοξενεί πλέον εχθρούς.");
  }
  const cooldown = world.lairCooldowns[location.id];
  if (cooldown && new Date(cooldown).getTime() > now.getTime()) {
    throw new Error("Η περιοχή ανασυντάσσεται. Η απειλή θα επιστρέψει αργότερα.");
  }
  const enemy = WORLD_ENEMIES[enemyId];
  if (!enemy) throw new Error("Δεν βρέθηκαν δεδομένα για αυτή τη συνάντηση.");
  const battle = {
    locationId: location.id,
    enemyId: enemy.id,
    enemyHealth: enemy.maxHealth,
    heroHealth: world.heroHealth,
    startedAt: now.toISOString(),
    source: activePatrol ? "patrol" as const : location.kind === "lair" ? "lair" as const : "fixed" as const
  };
  const saved = await commitWorldMutation({
    character, world: { ...world, dynamicPatrol: patrol, battle }, type: "combat.started",
    payload: { locationId: location.id, enemyId: enemy.id },
    energyCost: 2, now
  });
  return getSoloWorldSnapshotFromCharacter(saved, now);
}

export interface BattleRoundResult {
  snapshot: SoloWorldSnapshot;
  outcome: "ongoing" | "victory" | "defeat";
  heroDamage: number;
  enemyDamage: number;
  message: string;
}

export async function attackSoloEncounter(profileId: string, now = new Date()): Promise<BattleRoundResult> {
  const character = await currentCharacter(profileId);
  const world = readWorldState(character.payload.worldState);
  const battle = world.battle;
  if (!battle) throw new Error("Δεν υπάρχει ενεργή μάχη.");
  const enemy = WORLD_ENEMIES[battle.enemyId];
  if (!enemy) throw new Error("Τα δεδομένα του εχθρού δεν είναι διαθέσιμα.");
  const strength = typeof character.payload.attributes === "object" && character.payload.attributes !== null
    ? Number((character.payload.attributes as Record<string, unknown>).strength ?? 10) : 10;
  const classId = String(character.payload.classId ?? "warrior");
  const classBonus = classId === "warrior" ? 5 : classId === "mage" ? 4 : classId === "archer" ? 3 : 2;
  const heroDamage = Math.max(5, Math.floor(strength * 0.9) + classBonus);
  const enemyHealth = Math.max(0, battle.enemyHealth - heroDamage);
  let enemyDamage = 0;
  let outcome: BattleRoundResult["outcome"] = "ongoing";
  let nextWorld: WorldState;
  let rewardExperience = 0;
  let rewardGold = 0;
  let message = "Η μάχη συνεχίζεται.";

  if (enemyHealth <= 0) {
    outcome = "victory";
    rewardExperience = enemy.experience;
    rewardGold = enemy.gold;
    const source = battle.source ?? "fixed";
    const cooldownMinutes = source === "lair" ? 30 : 10;
    nextWorld = {
      ...world,
      battle: null,
      heroHealth: battle.heroHealth,
      gold: world.gold + rewardGold,
      materials: enemy.material ? { ...world.materials, [enemy.material]: (world.materials[enemy.material] ?? 0) + 1 } : world.materials,
      dynamicPatrol: source === "patrol" ? null : world.dynamicPatrol,
      lairCooldowns: source === "patrol" ? world.lairCooldowns : { ...world.lairCooldowns, [battle.locationId]: new Date(now.getTime() + cooldownMinutes * 60_000).toISOString() }
    };
    message = `Νίκη! Κέρδισες ${rewardExperience} XP και ${rewardGold} χρυσό.`;
  } else {
    enemyDamage = enemy.attack;
    const heroHealth = Math.max(0, battle.heroHealth - enemyDamage);
    if (heroHealth <= 0) {
      outcome = "defeat";
      nextWorld = { ...world, battle: null, currentLocationId: "homeland", heroHealth: 40 };
      message = "Ηττήθηκες και υποχώρησες στην Πατρίδα με 40 ζωή. Δεν χάθηκαν αντικείμενα.";
    } else {
      nextWorld = { ...world, battle: { ...battle, enemyHealth, heroHealth }, heroHealth };
    }
  }

  const progression = applyExperience(
    Number(character.payload.experience ?? 0),
    Number(character.payload.level ?? 1),
    rewardExperience
  );
  if (outcome === "victory" && progression.levelsGained > 0) {
    message = `Νίκη! Κέρδισες ${rewardExperience} XP, ${rewardGold} χρυσό και ανέβηκες στο επίπεδο ${progression.level}.`;
  }
  const nextPayload = { ...character.payload, experience: progression.experience, level: progression.level };
  const saved = await saveSoloMutation({
    character: { ...character, payload: { ...nextPayload, worldState: jsonValue(nextWorld) } },
    now,
    event: {
      id: crypto.randomUUID(), characterId: character.id, type: "combat.round",
      payload: { enemyId: enemy.id, heroDamage, enemyDamage, outcome, rewardExperience, rewardGold }
    }
  });
  return {
    snapshot: await getSoloWorldSnapshotFromCharacter(saved, now),
    outcome, heroDamage, enemyDamage, message
  };
}

export async function exploreSoloLocation(profileId: string, now = new Date()): Promise<{ snapshot: SoloWorldSnapshot; message: string }> {
  const character = await currentCharacter(profileId);
  const world = readWorldState(character.payload.worldState);
  if (world.travel || world.battle) throw new Error("Δεν μπορείς να εξερευνήσεις όσο ταξιδεύεις ή μάχεσαι.");
  const location = getWorldLocation(world.currentLocationId);
  if (!location?.activity) throw new Error("Δεν υπάρχει διαθέσιμη δραστηριότητα σε αυτή την τοποθεσία.");
  const material = location.activity === "gather" ? "Βότανα της Κοιλάδας" : "Ανακτημένα ευρήματα";
  const nextWorld: WorldState = {
    ...world,
    materials: { ...world.materials, [material]: (world.materials[material] ?? 0) + 1 }
  };
  const saved = await commitWorldMutation({
    character, world: nextWorld, type: "world.location.explored",
    payload: { locationId: location.id, activity: location.activity, material },
    energyCost: 1, now
  });
  return {
    snapshot: await getSoloWorldSnapshotFromCharacter(saved, now),
    message: `Βρήκες 1 × ${material}.`
  };
}

async function getSoloWorldSnapshotFromCharacter(character: CharacterSave, now: Date): Promise<SoloWorldSnapshot> {
  return {
    character,
    world: { ...readWorldState(character.payload.worldState), dynamicPatrol: getDynamicPatrol(now) },
    energy: refreshActivityEnergy(readActivityEnergy(character.payload.activityEnergy), now),
    now: now.toISOString()
  };
}

export async function transformSoloLair(profileId: string, now = new Date()): Promise<SoloWorldSnapshot> {
  const character = await currentCharacter(profileId);
  const world = readWorldState(character.payload.worldState);
  const location = getWorldLocation(world.currentLocationId);
  if (!location || location.kind !== "lair") throw new Error("Δεν βρίσκεσαι σε φωλιά εχθρών.");
  if (world.travel || world.battle) throw new Error("Δεν μπορείς να μετασχηματίσεις τη φωλιά κατά τη διάρκεια ταξιδιού ή μάχης.");
  if (world.lairStates[location.id] && world.lairStates[location.id] !== "active") throw new Error("Η φωλιά έχει ήδη μετασχηματιστεί.");
  const material = "Κυνόδοντας άλφα";
  if ((world.materials[material] ?? 0) < 1) throw new Error("Χρειάζεσαι έναν Κυνόδοντα άλφα για να σφραγίσεις τη φωλιά.");
  const materials = { ...world.materials, [material]: world.materials[material] - 1 };
  const lairCooldowns = { ...world.lairCooldowns };
  delete lairCooldowns[location.id];
  const nextWorld: WorldState = {
    ...world,
    materials,
    lairCooldowns,
    lairStates: { ...world.lairStates, [location.id]: "sealed" }
  };
  const saved = await commitWorldMutation({
    character, world: nextWorld, type: "world.lair.sealed",
    payload: { locationId: location.id, material, transformation: "sealed" },
    energyCost: 2, now
  });
  return getSoloWorldSnapshotFromCharacter(saved, now);
}

export async function restSoloHero(profileId: string, now = new Date()): Promise<SoloWorldSnapshot> {
  const character = await currentCharacter(profileId);
  const world = readWorldState(character.payload.worldState);
  const location = getWorldLocation(world.currentLocationId);
  if (!location?.safe) throw new Error("Μπορείς να αναπαυθείς μόνο σε ασφαλή τοποθεσία.");
  if (world.travel || world.battle) throw new Error("Δεν μπορείς να αναπαυθείς κατά τη διάρκεια ταξιδιού ή μάχης.");
  if (world.heroHealth >= 100) throw new Error("Η ζωή σου είναι ήδη πλήρης.");
  const nextWorld: WorldState = { ...world, heroHealth:100 };
  const saved = await commitWorldMutation({
    character, world:nextWorld, type:"character.rested",
    payload:{ locationId:location.id, restored:100-world.heroHealth },
    energyCost:1, now
  });
  return getSoloWorldSnapshotFromCharacter(saved, now);
}
