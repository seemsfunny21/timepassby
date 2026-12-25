import { useEffect, useState } from "react";
import {
  attackSoloEncounter,
  beginSoloEncounter,
  completeSoloTravel,
  exploreSoloLocation,
  getSoloWorldSnapshot,
  transformSoloLair,
  restSoloHero,
  startSoloTravel,
  type SoloWorldSnapshot
} from "../application/world/solo-world-service";
import { getWorldLocation, WORLD_ENEMIES, WORLD_LOCATIONS, type WorldLocation } from "../domain/world/world-map";
import { isPatrolActive } from "../domain/world/dynamic-threats";
import { getNextAthensMidnight } from "../domain/time/athens-clock";

interface Props {
  profileId: string;
  mode: "solo" | "group";
  onCharacterChange: (character: SoloWorldSnapshot["character"]) => void;
}

function formatCountdown(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}

function locationSymbol(location: WorldLocation): string {
  return ({ settlement:"⌂", road:"⚑", forest:"♣", lair:"☠", ruins:"▥", lake:"◈", shrine:"✧" } as Record<string,string>)[location.kind] ?? "•";
}

export function WorldMapPanel({ profileId, mode, onCharacterChange }: Props) {
  const [snapshot, setSnapshot] = useState<SoloWorldSnapshot | null>(null);
  const [selectedId, setSelectedId] = useState("homeland");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [clock, setClock] = useState(Date.now());

  function accept(next: SoloWorldSnapshot) {
    setSnapshot(next);
    onCharacterChange(next.character);
    setSelectedId(next.world.currentLocationId);
  }

  useEffect(() => {
    let active = true;
    if (mode !== "solo") {
      setSnapshot(null);
      setMessage("Η κοινή έκδοση του χάρτη ενεργοποιείται όταν ολοκληρωθεί η server-authoritative υποδομή.");
      return;
    }
    void getSoloWorldSnapshot(profileId).then((next) => {
      if (active) {
        setSnapshot(next);
        setSelectedId(next.world.currentLocationId);
      }
    }).catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : "Δεν φορτώθηκε ο χάρτης.");
    });
    return () => { active = false; };
  }, [profileId, mode]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (mode !== "solo") return;
    let timer: number | undefined;
    let stopped = false;
    const schedule = () => {
      const now = new Date();
      const next = getNextAthensMidnight(now);
      timer = window.setTimeout(async () => {
        try {
          const refreshed = await getSoloWorldSnapshot(profileId, new Date());
          if (!stopped) setSnapshot((current) => current ? { ...current, energy: refreshed.energy } : refreshed);
        } catch {
          // The next app resume or activity request refreshes the daily energy.
        } finally {
          if (!stopped) schedule();
        }
      }, Math.max(0, next.getTime() - now.getTime()));
    };
    schedule();
    return () => { stopped = true; if (timer !== undefined) window.clearTimeout(timer); };
  }, [profileId, mode]);

  useEffect(() => {
    const arrivesAt = snapshot?.world.travel?.arrivesAt;
    if (!arrivesAt) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void completeSoloTravel(profileId).then((next) => {
        if (active) {
          accept(next);
          setMessage(next.world.battle
            ? "ΕΝΕΔΡΑ! Μια εχθρική περίπολος σε περίμενε στη διαδρομή. Η μάχη ξεκίνησε."
            : "Έφτασες στον προορισμό σου. Η νέα τοποθεσία προστέθηκε στις ανακαλύψεις σου.");
        }
      }).catch((error: unknown) => {
        if (active) setMessage(error instanceof Error ? error.message : "Δεν ολοκληρώθηκε το ταξίδι.");
      });
    }, Math.max(0, new Date(arrivesAt).getTime() - Date.now()));
    return () => { active = false; window.clearTimeout(timer); };
  }, [snapshot?.world.travel?.arrivesAt, profileId]);

  const world = snapshot?.world;
  const current = world ? getWorldLocation(world.currentLocationId) : undefined;
  const selected = getWorldLocation(selectedId);
  const currentConnections = current?.connections ?? [];
  const visibleIds = new Set([
    ...(world?.discoveredLocationIds ?? []),
    ...currentConnections.map((connection) => connection.to)
  ]);
  const isTraveling = Boolean(world?.travel);
  const travelRemaining = world?.travel ? new Date(world.travel.arrivesAt).getTime() - clock : 0;
  const battle = world?.battle;
  const enemy = battle ? WORLD_ENEMIES[battle.enemyId] : undefined;
  const patrolCandidate = world?.dynamicPatrol;
  const patrol = isPatrolActive(patrolCandidate, new Date(clock)) ? patrolCandidate : null;
  const selectedEncounterId = selected?.encounterId ?? (patrol && patrol.locationId === selected?.id ? patrol.enemyId : undefined);
  const previewEnemy = selectedEncounterId ? WORLD_ENEMIES[selectedEncounterId] : undefined;
  const selectedLairState = selected ? world?.lairStates[selected.id] : undefined;
  const cooldown = selected && world?.lairCooldowns[selected.id] ? new Date(world.lairCooldowns[selected.id]).getTime() - clock : 0;
  const isAdjacent = Boolean(currentConnections.find((connection) => connection.to === selectedId));
  const travelMinutes = currentConnections.find((connection) => connection.to === selectedId)?.minutes;

  async function act(action: () => Promise<SoloWorldSnapshot>, success: string) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      accept(await action());
      setMessage(success);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Η ενέργεια δεν ολοκληρώθηκε.");
    } finally {
      setBusy(false);
    }
  }

  async function attack() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await attackSoloEncounter(profileId);
      accept(result.snapshot);
      setMessage(result.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Η επίθεση απέτυχε.");
    } finally {
      setBusy(false);
    }
  }

  if (mode !== "solo") {
    return <section className="world-panel"><p className="eyebrow">ΚΟΙΝΟΣ ΚΟΣΜΟΣ</p><h3>Ομαδικός χάρτης</h3><p className="muted-note">{message}</p></section>;
  }

  return (
    <section className="world-panel" aria-live="polite">
      <div className="world-panel-heading">
        <div><p className="eyebrow">Ο ΚΟΣΜΟΣ ΤΟΥ TIME BY PASS</p><h3>Κοιλάδα της Αυγής</h3><p>Εξερεύνησε τοποθεσίες, ταξίδεψε στους δρόμους και αντιμετώπισε τις απειλές.</p></div>
        <div className="energy-counter"><span>ΕΝΕΡΓΕΙΑ ΣΗΜΕΡΑ</span><strong>{snapshot?.energy.remaining ?? "—"} <small>/ {snapshot?.energy.maximum ?? 12}</small></strong></div>
      </div>
      <div className="energy-track"><span style={{width:`${((snapshot?.energy.remaining ?? 0) / (snapshot?.energy.maximum ?? 12)) * 100}%`}} /></div>
      <div className="world-map-frame">
        <div className="map-region-label region-west">ΚΟΙΛΑΔΑ ΤΗΣ ΑΥΓΗΣ</div>
        <div className="map-region-label region-east">ΑΝΑΤΟΛΙΚΑ ΠΕΡΑΣΜΑΤΑ</div>
        <svg className="world-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {WORLD_LOCATIONS.flatMap((location) => location.connections.filter((edge) => location.id < edge.to).map((edge) => {
            const target = getWorldLocation(edge.to);
            if (!target) return null;
            const known = visibleIds.has(location.id) || visibleIds.has(target.id);
            return <line key={location.id + "-" + target.id} x1={location.x} y1={location.y} x2={target.x} y2={target.y} className={known ? "route-known" : "route-hidden"} />;
          }))}
        </svg>
        {WORLD_LOCATIONS.map((location) => {
          const known = visibleIds.has(location.id) || location.initiallyKnown === true;
          const currentLocation = world?.currentLocationId === location.id;
          const active = selectedId === location.id;
          const reachable = currentConnections.some((edge) => edge.to === location.id);
          return (
            <button
              type="button"
              key={location.id}
              className={`map-pin ${known ? "" : "is-hidden"} ${currentLocation ? "is-current" : ""} ${active ? "is-selected" : ""} ${reachable ? "is-reachable" : ""} ${patrol?.locationId === location.id ? "has-patrol" : ""}`}
              style={{left:`${location.x}%`,top:`${location.y}%`}}
              onClick={() => setSelectedId(location.id)}
              aria-label={known ? location.name : "Άγνωστη τοποθεσία"}
              disabled={!known || Boolean(battle)}
            >
              <span>{known ? patrol?.locationId === location.id ? "☠" : locationSymbol(location) : "?"}</span>
              <small>{known ? location.name : "Άγνωστο"}</small>
            </button>
          );
        })}
        {isTraveling && world?.travel && <div className="travel-banner"><span>ΤΑΞΙΔΙ ΠΡΟΣ {getWorldLocation(world.travel.toId)?.name.toUpperCase()}</span><strong>{formatCountdown(travelRemaining)}</strong></div>}
      </div>
      <div className="world-current-row">
        <div><span>ΤΡΕΧΟΥΣΑ ΤΟΠΟΘΕΣΙΑ</span><strong>{current?.name ?? "—"}</strong></div>
        <div><span>ΧΡΥΣΟΣ</span><strong>{world?.gold ?? 0} ◈</strong></div>
        <div><span>ΖΩΗ ΗΡΩΑ</span><strong>{world?.heroHealth ?? 100} / 100</strong></div>
      </div>
      {selected && (
        <div className="location-detail">
          <div className="location-title-row"><div><p className="eyebrow">{selected.region} · {selected.kind === "lair" ? "ΦΩΛΙΑ ΕΧΘΡΩΝ" : "ΤΟΠΟΘΕΣΙΑ"}</p><h4>{selected.name}</h4></div>{selectedEncounterId && <span className="danger-tag">{patrol?.locationId === selected.id ? "Κινούμενη περιπολία" : "Εχθρική παρουσία"}</span>}{selectedLairState === "sealed" && <span className="safe-tag">Σφραγισμένη φωλιά</span>}</div>
          <p>{selected.description}</p>
          {selected.ambushChance !== undefined && selected.ambushChance > 0 && selected.id !== current?.id && (
            <p className="ambush-warning">Κίνδυνος ενέδρας στη διαδρομή: {Math.round(selected.ambushChance * 100)}%. Η μετακίνηση παραμένει δωρεάν, αλλά μπορεί να ξεκινήσει απρόσμενη μάχη.</p>
          )}
          {previewEnemy && !battle && (
            <div className="encounter-preview">
              <div><span>ΑΝΤΙΠΑΛΟΣ</span><strong>{previewEnemy.name}</strong><small>{previewEnemy.title}</small></div>
              <div className="encounter-meta">
                <span>Δυσκολία: {previewEnemy.maxHealth >= 80 ? "Υψηλή" : previewEnemy.maxHealth >= 40 ? "Μέτρια" : "Χαμηλή"}</span>
                <span>Ζωή: {previewEnemy.maxHealth}</span>
                <span>Επίθεση: {previewEnemy.attack}</span>
              </div>
              <p>Πιθανές ανταμοιβές: {previewEnemy.experience} XP · {previewEnemy.gold} χρυσός{previewEnemy.material ? ` · ${previewEnemy.material}` : ""}</p>
            </div>
          )}
          {battle && enemy ? (
            <div className="battle-card">
              <div className="battle-title"><div><span>ΕΝΕΡΓΗ ΜΑΧΗ</span><strong>{enemy.name}</strong></div><span className="enemy-level">ΕΧΘΡΟΣ</span></div>
              <div className="health-label"><span>Ζωή εχθρού</span><strong>{battle.enemyHealth} / {enemy.maxHealth}</strong></div>
              <div className="health-track enemy-health"><span style={{width:`${battle.enemyHealth / enemy.maxHealth * 100}%`}} /></div>
              <div className="health-label"><span>Η δική σου ζωή</span><strong>{battle.heroHealth} / 100</strong></div>
              <div className="health-track hero-health"><span style={{width:`${battle.heroHealth}%`}} /></div>
              <button className="gold-button" type="button" onClick={attack} disabled={busy}>Επίθεση</button>
            </div>
          ) : (
            <div className="location-actions">
              {selected.id === current?.id && selectedEncounterId && selectedLairState !== "sealed" && (
                <button className="gold-button" type="button" onClick={() => void act(() => beginSoloEncounter(profileId), "Η μάχη ξεκίνησε.")} disabled={busy || isTraveling || cooldown > 0 || (snapshot?.energy.remaining ?? 0) < 2}>
                  {cooldown > 0 ? `Η φωλιά ανανεώνεται · ${formatCountdown(cooldown)}` : `Αντιμετώπιση · 2 ενέργεια`}
                </button>
              )}
              {selected.id === current?.id && selected.activity && (
                <button className="secondary-action" type="button" onClick={() => {
                  if (busy) return;
                  setBusy(true);
                  void exploreSoloLocation(profileId).then((result) => { accept(result.snapshot); setMessage(result.message); }).catch((error: unknown) => setMessage(error instanceof Error ? error.message : "Η εξερεύνηση απέτυχε.")).finally(() => setBusy(false));
                }} disabled={busy || isTraveling || (snapshot?.energy.remaining ?? 0) < 1}>
                  {selected.activity === "gather" ? "Συλλογή υλικών" : "Έρευνα τοποθεσίας"} · 1 ενέργεια
                </button>
              )}
              {selected.id === current?.id && selected.kind === "lair" && selectedLairState !== "sealed" && (world?.materials["Κυνόδοντας άλφα"] ?? 0) > 0 && (
                <button className="secondary-action" type="button" onClick={() => void act(() => transformSoloLair(profileId), "Η φωλιά σφραγίστηκε μόνιμα. Η αλλαγή καταγράφηκε στον κόσμο σου.")} disabled={busy || isTraveling || (snapshot?.energy.remaining ?? 0) < 2}>
                  Σφράγισε μόνιμα τη φωλιά · 2 ενέργεια
                </button>
              )}
              {selected.id === current?.id && selected.safe && (world?.heroHealth ?? 100) < 100 && (
                <button className="secondary-action" type="button" onClick={() => void act(() => restSoloHero(profileId), "Αναπαύθηκες και η ζωή σου αποκαταστάθηκε πλήρως.")} disabled={busy || isTraveling || (snapshot?.energy.remaining ?? 0) < 1}>
                  Ανάπαυση και αποκατάσταση ζωής · 1 ενέργεια
                </button>
              )}
              {selected.id === current?.id && selectedLairState === "sealed" && <p className="safe-note">Η φωλιά έχει σφραγιστεί. Δεν θα αναγεννήσει εχθρούς.</p>}
              {isAdjacent && selected.id !== current?.id && (
                <button className="gold-button" type="button" onClick={() => void act(() => startSoloTravel(profileId, selected.id), `Ξεκίνησες για ${selected.name}.`)} disabled={busy || isTraveling || Boolean(battle)}>
                  Ταξίδι προς τον προορισμό · {travelMinutes} λεπτά
                </button>
              )}
              {selected.id !== current?.id && !isAdjacent && <small className="muted-note">Η τοποθεσία δεν συνδέεται απευθείας με την τρέχουσα θέση σου.</small>}
            </div>
          )}
          {message && <p className="world-feedback">{message}</p>}
        </div>
      )}
      <div className="world-inventory">
        <div><span>ΥΛΙΚΑ ΠΟΥ ΣΥΛΛΕΧΘΗΚΑΝ</span><div>{Object.keys(world?.materials ?? {}).length ? Object.entries(world?.materials ?? {}).map(([name, count]) => <span className="material-chip" key={name}>{name} × {count}</span>) : <small>Δεν έχεις συλλέξει ακόμη υλικά.</small>}</div></div>
      </div>
      <p className="world-footnote">Η μετακίνηση ακολουθεί συνδεδεμένες διαδρομές και δεν καταναλώνει ενέργεια. Οι μάχες και οι δραστηριότητες έχουν κόστος. Η προσωπική πρόοδος αποθηκεύεται τοπικά.</p>
    </section>
  );
}
