import { getAthensDayKey } from "../time/athens-clock";

export interface GroupEnergyEntry {
  id: string;
  kind: "daily-grant" | "earned" | "spent";
  amount: number;
  memberId: string | null;
  reason: string;
  createdAt: string;
}

export interface GroupEnergyLedger {
  dayKey: string;
  balance: number;
  capacity: number;
  dailyBaseline: number;
  updatedAt: string;
  entries: GroupEnergyEntry[];
}

export interface GroupEnergyConfig {
  capacity: number;
  dailyBaseline: number;
}

export function createGroupEnergy(now: Date, config: GroupEnergyConfig): GroupEnergyLedger {
  validateConfig(config);
  const grant = Math.min(config.capacity, config.dailyBaseline);
  return {
    dayKey: getAthensDayKey(now),
    balance: grant,
    capacity: config.capacity,
    dailyBaseline: config.dailyBaseline,
    updatedAt: now.toISOString(),
    entries: grant ? [{ id:"daily:" + getAthensDayKey(now), kind:"daily-grant", amount:grant, memberId:null, reason:"Ημερήσια βασική αναπλήρωση", createdAt:now.toISOString() }] : []
  };
}

export function refreshGroupEnergy(current: GroupEnergyLedger, now: Date): GroupEnergyLedger {
  if (current.dayKey === getAthensDayKey(now)) return current;
  const grant = Math.min(current.capacity, current.dailyBaseline);
  const balance = Math.min(current.capacity, current.balance + grant);
  const entry: GroupEnergyEntry = {
    id:"daily:" + getAthensDayKey(now),
    kind:"daily-grant",
    amount:balance - current.balance,
    memberId:null,
    reason:"Ημερήσια βασική αναπλήρωση",
    createdAt:now.toISOString()
  };
  return {
    ...current,
    dayKey:getAthensDayKey(now),
    balance,
    updatedAt:now.toISOString(),
    entries:entry.amount > 0 ? [...current.entries, entry] : current.entries
  };
}

export function applyGroupEnergyEntry(
  current: GroupEnergyLedger,
  entry: GroupEnergyEntry
): GroupEnergyLedger {
  if (!entry.id || !entry.reason.trim()) throw new Error("Η ομαδική μεταβολή χρειάζεται αναγνωριστικό και αιτιολογία.");
  if (!Number.isInteger(entry.amount) || entry.amount <= 0) throw new RangeError("Η ποσότητα ενέργειας πρέπει να είναι θετικός ακέραιος.");
  if (current.entries.some((item) => item.id === entry.id)) return current;
  const balance = entry.kind === "spent" ? current.balance - entry.amount : Math.min(current.capacity, current.balance + entry.amount);
  if (entry.kind === "spent" && balance < 0) throw new Error("Δεν υπάρχει αρκετή ομαδική ενέργεια.");
  return { ...current, balance, updatedAt:entry.createdAt, entries:[...current.entries, entry] };
}

function validateConfig(config: GroupEnergyConfig): void {
  if (!Number.isInteger(config.capacity) || config.capacity <= 0) throw new RangeError("Η χωρητικότητα της ομάδας πρέπει να είναι θετική.");
  if (!Number.isInteger(config.dailyBaseline) || config.dailyBaseline < 0) throw new RangeError("Η ημερήσια αναπλήρωση δεν μπορεί να είναι αρνητική.");
}
