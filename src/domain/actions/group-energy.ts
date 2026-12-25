import { getAthensDayKey } from "../time/athens-clock";

export interface GroupEnergyEntry {
  id: string;
  kind: "daily-grant" | "earned" | "spent" | "personal-spent";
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
  processedActionIds: string[];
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
    entries: grant ? [{ id:"daily:" + getAthensDayKey(now), kind:"daily-grant", amount:grant, memberId:null, reason:"Ημερήσια βασική αναπλήρωση", createdAt:now.toISOString() }] : [],
    processedActionIds: []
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
    entries:entry.amount > 0 ? [...current.entries, entry] : current.entries,
    processedActionIds: current.processedActionIds
  };
}

export function applyGroupEnergyEntry(
  current: GroupEnergyLedger,
  entry: GroupEnergyEntry
): GroupEnergyLedger {
  if (!entry.id || !entry.reason.trim()) throw new Error("Η ομαδική μεταβολή χρειάζεται αναγνωριστικό και αιτιολογία.");
  if (!Number.isInteger(entry.amount) || entry.amount <= 0) throw new RangeError("Η ποσότητα ενέργειας πρέπει να είναι θετικός ακέραιος.");
  if (current.processedActionIds.includes(entry.id) || current.entries.some((item) => item.id === entry.id)) return current;
  const balance = entry.kind === "spent"
    ? current.balance - entry.amount
    : entry.kind === "personal-spent"
      ? current.balance
      : Math.min(current.capacity, current.balance + entry.amount);
  if (entry.kind === "spent" && balance < 0) throw new Error("Δεν υπάρχει αρκετή ομαδική ενέργεια.");
  return { ...current, balance, updatedAt:entry.createdAt, entries:[...current.entries, entry], processedActionIds:[...current.processedActionIds, entry.id] };
}

function validateConfig(config: GroupEnergyConfig): void {
  if (!Number.isInteger(config.capacity) || config.capacity <= 0) throw new RangeError("Η χωρητικότητα της ομάδας πρέπει να είναι θετική.");
  if (!Number.isInteger(config.dailyBaseline) || config.dailyBaseline < 0) throw new RangeError("Η ημερήσια αναπλήρωση δεν μπορεί να είναι αρνητική.");
}

export interface PersonalEnergyContribution {
  memberId: string;
  available: number;
}

export interface GroupActivityPayment {
  ledger: GroupEnergyLedger;
  groupEnergySpent: number;
  personalDeductions: Array<{ memberId: string; amount: number }>;
}

export function payForGroupActivity(
  current: GroupEnergyLedger,
  cost: number,
  actionId: string,
  personalContributions: PersonalEnergyContribution[],
  now: Date
): GroupActivityPayment {
  if (!Number.isInteger(cost) || cost <= 0) throw new RangeError("Το κόστος της ομαδικής δραστηριότητας πρέπει να είναι θετικό.");
  if (!actionId) throw new Error("Απαιτείται αναγνωριστικό ομαδικής ενέργειας.");
  if (current.processedActionIds.includes(actionId) || current.entries.some((entry) => entry.id === actionId)) {
    return { ledger: current, groupEnergySpent: 0, personalDeductions: [] };
  }
  const groupEnergySpent = Math.min(current.balance, cost);
  let shortfall = cost - groupEnergySpent;
  const personalDeductions: Array<{ memberId: string; amount: number }> = [];
  const seen = new Set<string>();
  for (const contribution of personalContributions) {
    if (!contribution.memberId || seen.has(contribution.memberId)) throw new Error("Κάθε μέλος μπορεί να συνεισφέρει μία φορά ανά ενέργεια.");
    seen.add(contribution.memberId);
    if (!Number.isInteger(contribution.available) || contribution.available < 0) throw new RangeError("Το προσωπικό απόθεμα ενέργειας δεν είναι έγκυρο.");
    if (shortfall <= 0) break;
    const amount = Math.min(shortfall, contribution.available);
    if (amount > 0) {
      personalDeductions.push({ memberId: contribution.memberId, amount });
      shortfall -= amount;
    }
  }
  if (shortfall > 0) throw new Error("Δεν επαρκεί η ομαδική και η συνεισφερόμενη προσωπική ενέργεια.");
  let ledger = groupEnergySpent > 0
    ? applyGroupEnergyEntry(current, {
        id: actionId,
        kind: "spent",
        amount: groupEnergySpent,
        memberId: null,
        reason: "Ομαδική δραστηριότητα",
        createdAt: now.toISOString()
      })
    : current;
  for (const deduction of personalDeductions) {
    ledger = applyGroupEnergyEntry(ledger, {
      id: actionId + ":personal:" + deduction.memberId,
      kind: "personal-spent",
      amount: deduction.amount,
      memberId: deduction.memberId,
      reason: "Προσωπική συνεισφορά σε ομαδική δραστηριότητα",
      createdAt: now.toISOString()
    });
  }
  if (!ledger.processedActionIds.includes(actionId)) {
    ledger = { ...ledger, updatedAt:now.toISOString(), processedActionIds:[...ledger.processedActionIds, actionId] };
  }
  return { ledger, groupEnergySpent, personalDeductions };
}
