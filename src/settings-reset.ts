import { DEFAULT_AUTOSCROLL } from "./autoscroll";
import { DEFAULT_NOTION_WRITING } from "./notion-writing";
import { DEFAULT_OUTLINE_SETTINGS } from "./outline-service";
import { DEFAULT_QUIZ } from "./quiz";
import { DEFAULT_RESEARCH_SETTINGS } from "./research/types";
import { DEFAULT_POMODORO } from "./timer";
import { SETTINGS_VERSION, preserveSettingsData, type MigratableSettings } from "./settings-migrate";

/** Reset baseline kept aligned with main.ts DEFAULT_SETTINGS. */
export const DEFAULT_SETTINGS_FOR_RESET = {
  typedAutoLink: true,
  ...DEFAULT_POMODORO,
  ...DEFAULT_AUTOSCROLL,
  ...DEFAULT_QUIZ,
  ...DEFAULT_RESEARCH_SETTINGS,
  ...DEFAULT_OUTLINE_SETTINGS,
  calloutType: "question",
  defaultCollapsed: true,
  boldSummary: true,
  autoContinue: true,
  format: "callout",
  numberedByDefault: false,
  color: "default",
  mcqOptionCount: 4,
  matchRowCount: 4,
  addAnswerLine: true,
  minimalNames: true,
  srs: {},
  autoReview: true,
  scrollFab: true,
  toolbarGuideDone: [],
  scrollBarClassic: false,
  scrollQuiet: true,
  scrollForceReading: true,
  scrollRestoreMode: true,
  quizFilter: [],
  quizMinimalUi: true,
  perfLog: false,
  ...DEFAULT_NOTION_WRITING,
  settingsVersion: SETTINGS_VERSION,
};

/** Restore preferences while retaining durable recall progress and research runs. */
export function resetSettingsToDefaults<T extends MigratableSettings>(settings: T): T {
  const defaults = JSON.parse(JSON.stringify(DEFAULT_SETTINGS_FOR_RESET)) as Partial<T>;
  return Object.assign(defaults, preserveSettingsData(settings)) as T;
}
