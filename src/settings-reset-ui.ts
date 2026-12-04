import { App, Modal, Notice, Setting } from "obsidian";
import type NotionTogglePlugin from "../main";
import { resetSettingsToDefaults } from "./settings-reset";

class ResetSettingsModal extends Modal {
  constructor(app: App, private readonly onReset: () => Promise<void>) {
    super(app);
  }

  onOpen(): void {
    this.setTitle("Reset plugin settings?");
    this.contentEl.createEl("p", {
      text: "This restores preferences to their defaults. Recall progress and research runs will be kept.",
    });
    new Setting(this.contentEl).addButton((button) =>
      button.setWarning().setButtonText("Reset settings").onClick(async () => {
        await this.onReset();
        this.close();
      })
    );
    new Setting(this.contentEl).addButton((button) =>
      button.setButtonText("Cancel").onClick(() => this.close())
    );
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

/** Render the quick-to-reach reset control and compact settings presentation. */
export function renderSettingsReset(
  containerEl: HTMLElement,
  app: App,
  plugin: NotionTogglePlugin,
  onResetComplete: () => void
): void {
  containerEl.addClass("ntt-settings-compact");
  const compactStyles = document.createElement("style");
  compactStyles.textContent = `
    .ntt-settings-compact .setting-item { padding-block: 0.45em; }
    .ntt-settings-compact .setting-item-info { padding-block: 0; min-width: 0; }
    .ntt-settings-compact .setting-item-description { margin-top: 0.15em; line-height: 1.35; }
    .ntt-settings-compact .setting-item-control { gap: 0.35em; }
  `;
  containerEl.prepend(compactStyles);

  new Setting(containerEl)
    .setName("Reset all settings")
    .setDesc("Restore plugin preferences to their defaults. Recall progress and research runs are kept.")
    .addButton((button) =>
      button.setWarning().setButtonText("Reset settings").onClick(() => {
        new ResetSettingsModal(app, async () => {
          plugin.settings = resetSettingsToDefaults(plugin.settings);
          await plugin.saveSettings();
          plugin.refreshTimerDurations();
          plugin.renderTimer();
          plugin.syncScrollFab();
          new Notice("Settings restored. Recall progress and research runs were kept.");
          onResetComplete();
        }).open();
      })
    );
}
