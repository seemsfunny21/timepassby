export const GAME_TIME_ZONE = "Europe/Athens";
export const NIGHTLY_BACKUP_HOUR = 23;
export const NIGHTLY_BACKUP_MINUTE = 50;

export interface AthensDateTimeParts {
  year: number; month: number; day: number; hour: number; minute: number; second: number;
}

const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: GAME_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
});

export function getAthensDateTimeParts(date: Date): AthensDateTimeParts {
  const values = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
  return {
    year: Number(values.year), month: Number(values.month), day: Number(values.day),
    hour: Number(values.hour), minute: Number(values.minute), second: Number(values.second)
  };
}

export function getAthensDayKey(date: Date): string {
  const p = getAthensDateTimeParts(date);
  return [String(p.year).padStart(4, "0"), String(p.month).padStart(2, "0"), String(p.day).padStart(2, "0")].join("-");
}

export function getPreviousAthensDayKey(date: Date): string {
  const p = getAthensDateTimeParts(date);
  const previous = new Date(Date.UTC(p.year, p.month - 1, p.day - 1));
  return [
    String(previous.getUTCFullYear()).padStart(4, "0"),
    String(previous.getUTCMonth() + 1).padStart(2, "0"),
    String(previous.getUTCDate()).padStart(2, "0")
  ].join("-");
}

export function getNextAthensMidnight(date: Date): Date {
  const p = getAthensDateTimeParts(date);
  const nextDay = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
  const targetUtc = Date.UTC(nextDay.getUTCFullYear(), nextDay.getUTCMonth(), nextDay.getUTCDate());
  let candidate = targetUtc;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const local = getAthensDateTimeParts(new Date(candidate));
    const localAsUtc = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second);
    const correction = targetUtc - localAsUtc;
    candidate += correction;
    if (correction === 0) break;
  }
  return new Date(candidate);
}

export function isNightlyBackupDue(date: Date): boolean {
  const p = getAthensDateTimeParts(date);
  return p.hour > NIGHTLY_BACKUP_HOUR || (p.hour === NIGHTLY_BACKUP_HOUR && p.minute >= NIGHTLY_BACKUP_MINUTE);
}

export function getNextNightlyBackupTime(date: Date): Date {
  return new Date(getNextAthensMidnight(date).getTime() - 10 * 60 * 1000);
}