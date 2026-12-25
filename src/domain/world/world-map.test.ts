import { describe, expect, it } from "vitest";
import { getConnectedLocations, getTravelMinutes, WORLD_LOCATIONS } from "./world-map";

describe("world map graph", () => {
  it("has unique location identifiers", () => {
    expect(new Set(WORLD_LOCATIONS.map((location) => location.id)).size).toBe(WORLD_LOCATIONS.length);
  });

  it("only uses valid destinations for route connections", () => {
    const ids = new Set(WORLD_LOCATIONS.map((location) => location.id));
    for (const location of WORLD_LOCATIONS) {
      for (const connection of location.connections) {
        expect(ids.has(connection.to)).toBe(true);
        expect(connection.minutes).toBeGreaterThan(0);
      }
    }
  });

  it("allows travel only along direct connections", () => {
    expect(getTravelMinutes("homeland", "amber-road")).toBe(1);
    expect(getTravelMinutes("homeland", "wolf-den")).toBeNull();
    expect(getConnectedLocations("homeland").map((location) => location.id)).toEqual(["amber-road", "old-shrine"]);
  });
});
