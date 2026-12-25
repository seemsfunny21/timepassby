export type WorldLocationKind = "settlement" | "road" | "forest" | "lair" | "ruins" | "lake" | "shrine";

export interface WorldLocation {
  id: string;
  name: string;
  description: string;
  kind: WorldLocationKind;
  region: string;
  x: number;
  y: number;
  connections: Array<{ to: string; minutes: number }>;
  encounterId?: string;
  activity?: "gather" | "search";
  safe?: boolean;
  initiallyKnown?: boolean;
  ambushChance?: number;
  ambushEnemyId?: string;
}

export interface WorldEnemy {
  id: string;
  name: string;
  title: string;
  maxHealth: number;
  attack: number;
  experience: number;
  gold: number;
  material?: string;
}

export const WORLD_MAP_VERSION = 1;
export const WORLD_LOCATIONS: readonly WorldLocation[] = [
  { id: "homeland", name: "Η Πατρίδα", description: "Ένας ασφαλής οικισμός στην άκρη της κοιλάδας. Εδώ ξεκινούν οι δρόμοι προς τον έξω κόσμο.", kind: "settlement", region: "Κοιλάδα της Αυγής", x: 14, y: 58, connections: [{to:"amber-road",minutes:1},{to:"old-shrine",minutes:2}], safe: true, initiallyKnown: true },
  { id: "amber-road", name: "Ο Κεχριμπαρένιος Δρόμος", description: "Ένας παλιός εμπορικός δρόμος που διασχίζει λιβάδια και χαμηλούς λόφους. Οι ταξιδιώτες αναφέρουν περιστασιακές ενέδρες.", kind: "road", region: "Κοιλάδα της Αυγής", x: 34, y: 48, connections: [{to:"homeland",minutes:1},{to:"whispering-woods",minutes:2},{to:"stone-bridge",minutes:2}], activity: "search", initiallyKnown: true, ambushChance:0.08, ambushEnemyId:"road-bandit" },
  { id: "whispering-woods", name: "Το Δάσος των Ψιθύρων", description: "Πυκνά δέντρα κρύβουν παλιά μονοπάτια και κινδύνους που κινούνται κάτω από τα κλαδιά.", kind: "forest", region: "Κοιλάδα της Αυγής", x: 55, y: 25, connections: [{to:"amber-road",minutes:2},{to:"wolf-den",minutes:2},{to:"moonwell",minutes:3}], encounterId:"wood-wolf", activity:"gather", initiallyKnown:true },
  { id: "stone-bridge", name: "Η Πέτρινη Γέφυρα", description: "Μια αρχαία γέφυρα πάνω από ορμητικό ποτάμι. Περιπολίες έχουν θεαθεί στα γύρω περάσματα.", kind: "road", region: "Κοιλάδα της Αυγής", x: 58, y: 66, connections: [{to:"amber-road",minutes:2},{to:"ruined-watch",minutes:3}], encounterId:"road-bandit", activity:"search", ambushChance:0.16, ambushEnemyId:"road-bandit" },
  { id: "old-shrine", name: "Το Παλιό Ιερό", description: "Ένα μικρό ιερό αφιερωμένο σε ξεχασμένους προστάτες. Η σιωπή του είναι γαλήνια.", kind: "shrine", region: "Κοιλάδα της Αυγής", x: 26, y: 82, connections: [{to:"homeland",minutes:2}], safe:true, activity:"search" },
  { id: "wolf-den", name: "Η Φωλιά των Λυκοθηρίων", description: "Μια βαθιά κοιλότητα κάτω από τις ρίζες. Τα ίχνη δείχνουν ότι η αγέλη επιστρέφει ξανά και ξανά.", kind: "lair", region: "Δάσος των Ψιθύρων", x: 76, y: 18, connections: [{to:"whispering-woods",minutes:2}], encounterId:"alpha-wolf" },
  { id: "moonwell", name: "Η Ασημένια Πηγή", description: "Μια πηγή με παράξενα φωτεινά νερά. Στις όχθες της φυτρώνουν σπάνια βότανα.", kind: "lake", region: "Δάσος των Ψιθύρων", x: 83, y: 42, connections: [{to:"whispering-woods",minutes:3}], activity:"gather" },
  { id: "ruined-watch", name: "Ο Ερειπωμένος Πύργος", description: "Ένα εγκαταλελειμμένο παρατηρητήριο που δεσπόζει πάνω από το πέρασμα.", kind: "ruins", region: "Ανατολικά Περάσματα", x: 79, y: 76, connections: [{to:"stone-bridge",minutes:3}], encounterId:"ruin-guardian", activity:"search" }
];

export const WORLD_ENEMIES: Readonly<Record<string, WorldEnemy>> = {
  "wood-wolf": { id:"wood-wolf", name:"Δασόλυκος", title:"Αρπακτικό του δάσους", maxHealth:34, attack:5, experience:22, gold:9, material:"Δέρμα θηρίου" },
  "road-bandit": { id:"road-bandit", name:"Ληστής του Δρόμου", title:"Εχθρός των περασμάτων", maxHealth:42, attack:6, experience:28, gold:14, material:"Σιδερένιο θραύσμα" },
  "alpha-wolf": { id:"alpha-wolf", name:"Άλφα Λυκοθήριο", title:"Αρχηγός της αγέλης", maxHealth:76, attack:9, experience:65, gold:32, material:"Κυνόδοντας άλφα" },
  "ruin-guardian": { id:"ruin-guardian", name:"Φρουρός των Ερειπίων", title:"Αρχαίος φύλακας", maxHealth:92, attack:10, experience:82, gold:40, material:"Αρχαίο θραύσμα" }
};

export function getWorldLocation(id: string): WorldLocation | undefined {
  return WORLD_LOCATIONS.find((location) => location.id === id);
}

export function getTravelMinutes(fromId: string, toId: string): number | null {
  const from = getWorldLocation(fromId);
  return from?.connections.find((connection) => connection.to === toId)?.minutes ?? null;
}

export function getConnectedLocations(locationId: string): WorldLocation[] {
  const location = getWorldLocation(locationId);
  return (location?.connections ?? []).map((connection) => getWorldLocation(connection.to)).filter((item): item is WorldLocation => Boolean(item));
}
