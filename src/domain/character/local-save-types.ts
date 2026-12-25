import type { DailyActionPool } from "../actions/daily-actions";

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type GameplayMode = "solo" | "group";

export interface CharacterSave {
  id: string;
  profileId: string;
  version: number;
  mode: GameplayMode;
  payload: { [key: string]: JsonValue };
  updatedAt: string;
}

export interface SoloEvent {
  id: string;
  characterId: string;
  sequence: number;
  type: string;
  payload: { [key: string]: JsonValue };
  createdAt: string;
  dayKey: string;
}

export interface LocalBackup {
  id: string;
  profileId: string;
  scheduledDayKey: string;
  createdAt: string;
  character: CharacterSave;
  events: SoloEvent[];
  dailyActions: DailyActionPool;
  checksum: string;
}

export interface GroupCharacterSnapshot {
  character: CharacterSave;
  acceptedEventSequence: number;
  serverVersion: number;
  membershipId: string;
}
