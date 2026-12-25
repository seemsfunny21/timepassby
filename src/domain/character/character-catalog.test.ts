import { describe, expect, it } from "vitest";
import { BASE_ATTRIBUTES, CLASSES, RACES } from "./character-catalog";

describe("initial character catalog", () => {
  it("contains the four starter races and classes from the master design", () => {
    expect(RACES.map((race) => race.id)).toEqual(["human", "elf", "dwarf", "dragonborn"]);
    expect(CLASSES.map((characterClass) => characterClass.id)).toEqual(["warrior", "mage", "archer", "rogue"]);
  });

  it("starts every character with neutral base attributes without hidden class bonuses", () => {
    expect(Object.values(BASE_ATTRIBUTES)).toEqual([10, 10, 10, 10, 10, 10, 10]);
  });

  it("uses unique stable IDs", () => {
    expect(new Set(RACES.map((race) => race.id)).size).toBe(RACES.length);
    expect(new Set(CLASSES.map((characterClass) => characterClass.id)).size).toBe(CLASSES.length);
  });
});
