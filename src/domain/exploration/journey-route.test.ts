import { describe, expect, it } from "vitest";
import {
  COMMON_MAP_UNLOCK_AT,
  getJourneyLocation,
  getJourneyRevealAtMove,
  STARTING_JOURNEY_ROUTE
} from "./journey-route";

describe("starting journey route", () => {
  it("reveals one new landmark every four expedition moves", () => {
    expect(getJourneyRevealAtMove(4)?.id).toBe("first-dawn-pass");
    expect(getJourneyRevealAtMove(8)?.id).toBe("stone-bridge");
    expect(getJourneyRevealAtMove(12)?.id).toBe("whispering-woods");
    expect(getJourneyRevealAtMove(16)?.id).toBe("silvermoon-lake");
    expect(getJourneyRevealAtMove(20)?.id).toBe("timeless-ruins");
    expect(getJourneyRevealAtMove(24)?.id).toBe("common-world-gate");
    expect(getJourneyRevealAtMove(23)).toBeNull();
  });

  it("unlocks the shared map on the 24th move", () => {
    expect(COMMON_MAP_UNLOCK_AT).toBe(24);
    expect(STARTING_JOURNEY_ROUTE.at(-1)?.revealAtMove).toBe(COMMON_MAP_UNLOCK_AT);
  });

  it("falls back safely for an unknown location ID", () => {
    expect(getJourneyLocation("unknown").id).toBe("homeland");
  });
});
