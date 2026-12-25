export interface RaceDefinition {
  id: string;
  name: string;
  description: string;
}

export interface ClassDefinition {
  id: string;
  name: string;
  role: string;
  description: string;
}

export const RACE_CATALOG_VERSION = 1;
export const CLASS_CATALOG_VERSION = 1;

/**
 * Initial playable roster based on the approved Master Design examples.
 * Racial modifiers and class balance are intentionally not applied until
 * the combat/stat ruleset is approved.
 */
export const RACES: readonly RaceDefinition[] = [
  { id: "human", name: "Άνθρωπος", description: "Ευέλικτος και προσαρμοστικός, με θέση σε κάθε πολιτισμό." },
  { id: "elf", name: "Ξωτικό", description: "Λαός με μακρά μνήμη, οξυμένη αντίληψη και βαθιά σύνδεση με τη φύση." },
  { id: "dwarf", name: "Νάνος", description: "Ανθεκτικός λαός των ορέων, με παράδοση στην τέχνη και τη μεταλλουργία." },
  { id: "dragonborn", name: "Δρακογέννητος", description: "Περήφανος λαός με αρχαία δρακόντεια κληρονομιά." }
] as const;

export const CLASSES: readonly ClassDefinition[] = [
  { id: "warrior", name: "Πολεμιστής", role: "Μάχη σώμα με σώμα", description: "Αντιμετωπίζει τους εχθρούς στην πρώτη γραμμή με όπλο και ασπίδα." },
  { id: "mage", name: "Μάγος", role: "Απόκρυφη δύναμη", description: "Χειρίζεται απόκρυφες δυνάμεις και στοιχειακή μαγεία." },
  { id: "archer", name: "Τοξότης", role: "Επίθεση από απόσταση", description: "Χτυπά με ακρίβεια από απόσταση και εκμεταλλεύεται τα αδύνατα σημεία." },
  { id: "rogue", name: "Απατεώνας", role: "Ευκινησία και τεχνάσματα", description: "Βασίζεται στην ταχύτητα, τη διείσδυση και την τακτική." }
] as const;

export const BASE_ATTRIBUTES = {
  strength: 10,
  vitality: 10,
  endurance: 10,
  agility: 10,
  intelligence: 10,
  wisdom: 10,
  luck: 10
} as const;

export interface CharacterProfileData {
  schemaVersion: 1;
  catalogVersion: 1;
  name: string;
  raceId: string;
  classId: string;
  level: 1;
  experience: 0;
  attributes: typeof BASE_ATTRIBUTES;
  activeSkillIds: string[];
  equipment: Record<string, string | null>;
  journey: {
    movesCompleted: number;
    currentLocationId: string;
    discoveredLocationIds: string[];
    commonMapUnlocked: boolean;
  };
  createdAt: string;
}
