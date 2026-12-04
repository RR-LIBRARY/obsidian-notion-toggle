import { describe, expect, test } from "bun:test";
import { DEFAULT_SETTINGS_FOR_RESET, resetSettingsToDefaults } from "../src/settings-reset";

describe("settings reset", () => {
  test("restores preferences while preserving recall and research history", () => {
    const scrollMemory = { "biology.md": [{ due: 12, lapses: 2 }] };
    const srs = { "biology.md": { due: 24, ease: 2.3 } };
    const researchRuns = [{ id: "run-1", markdown: "saved research" }];
    const current = {
      ...DEFAULT_SETTINGS_FOR_RESET,
      numberedByDefault: true,
      scrollStartNumber: 8,
      scrollMemory,
      srs,
      researchRuns,
    };

    const reset = resetSettingsToDefaults(current);

    expect(reset.numberedByDefault).toBe(false);
    expect(reset.scrollStartNumber).toBe(1);
    expect(reset.scrollSpeed).toBe(60);
    expect(reset.scrollMemory).toEqual(scrollMemory);
    expect(reset.srs).toEqual(srs);
    expect(reset.researchRuns).toEqual(researchRuns);
  });
});
