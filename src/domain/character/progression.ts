export const EXPERIENCE_PER_LEVEL = 100;

export interface ProgressionResult {
  experience: number;
  level: number;
  previousLevel: number;
  levelsGained: number;
}

export function applyExperience(currentExperience: number, currentLevel: number, gained: number): ProgressionResult {
  if (!Number.isInteger(currentExperience) || currentExperience < 0) throw new RangeError("Η υπάρχουσα εμπειρία δεν είναι έγκυρη.");
  if (!Number.isInteger(currentLevel) || currentLevel < 1) throw new RangeError("Το επίπεδο πρέπει να είναι θετικός ακέραιος.");
  if (!Number.isInteger(gained) || gained < 0) throw new RangeError("Η εμπειρία ανταμοιβής δεν μπορεί να είναι αρνητική.");
  const experience = currentExperience + gained;
  const level = Math.max(currentLevel, Math.floor(experience / EXPERIENCE_PER_LEVEL) + 1);
  return { experience, level, previousLevel:currentLevel, levelsGained:level-currentLevel };
}
