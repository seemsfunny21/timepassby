export const COMMON_MAP_UNLOCK_AT = 24;
export const LOCATION_REVEAL_INTERVAL = 4;

export interface JourneyLocation {
  id: string;
  name: string;
  description: string;
  revealAtMove: number;
}

export const STARTING_LOCATION: JourneyLocation = {
  id: "homeland",
  name: "Η Πατρίδα",
  description: "Το ασφαλές καταφύγιο από όπου ξεκινά η προσωπική σου πορεία.",
  revealAtMove: 0
};

/**
 * Versioned starter route. Each fourth expedition move reveals a new
 * landmark; the final landmark opens access to the common world map.
 */
export const STARTING_JOURNEY_ROUTE: readonly JourneyLocation[] = [
  STARTING_LOCATION,
  {
    id: "first-dawn-pass",
    name: "Πέρασμα της Πρώτης Αυγής",
    description: "Ένα παλιό μονοπάτι ανάμεσα σε πέτρινες κορυφές, εκεί όπου χαράζει πρώτο το φως.",
    revealAtMove: 4
  },
  {
    id: "stone-bridge",
    name: "Η Πέτρινη Γέφυρα",
    description: "Μια γέφυρα αρχαίας κατασκευής πάνω από ορμητικό ποτάμι.",
    revealAtMove: 8
  },
  {
    id: "whispering-woods",
    name: "Το Δάσος των Ψιθύρων",
    description: "Αρχαία δέντρα κρύβουν μυστικά και ξεχασμένα σημάδια.",
    revealAtMove: 12
  },
  {
    id: "silvermoon-lake",
    name: "Η Λίμνη των Ασημένιων Φεγγαριών",
    description: "Τα νερά της καθρεφτίζουν έναν ουρανό που μοιάζει να ανήκει σε άλλη εποχή.",
    revealAtMove: 16
  },
  {
    id: "timeless-ruins",
    name: "Τα Ερείπια της Άχρονης Πύλης",
    description: "Σπασμένοι μονόλιθοι μαρτυρούν πως κάποτε εδώ ενώνονταν μακρινοί τόποι.",
    revealAtMove: 20
  },
  {
    id: "common-world-gate",
    name: "Η Πύλη του Κοινού Χάρτη",
    description: "Πέρα από την πύλη απλώνεται ο κόσμος που μοιράζονται όλοι οι ταξιδιώτες.",
    revealAtMove: 24
  }
] as const;

export function getJourneyRevealAtMove(movesCompleted: number): JourneyLocation | null {
  return STARTING_JOURNEY_ROUTE.find((location) => location.revealAtMove === movesCompleted) ?? null;
}

export function getJourneyLocation(locationId: string): JourneyLocation {
  return STARTING_JOURNEY_ROUTE.find((location) => location.id === locationId) ?? STARTING_LOCATION;
}
