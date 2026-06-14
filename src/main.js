const { Plugin, PluginSettingTab, Setting, requestUrl } = require("obsidian");

const {
  replaceRangeWithOrigin,
  replaceSelectionWithOrigin
} = require("../lib/editor-ops");
const { isProtectedMarkdownContext } = require("../lib/markdown-context");
const { resolveTitle } = require("../lib/title-resolver");
const {
  buildMarkdownLink,
  getSingleUrlCandidate,
  matchesExcludedDomain
} = require("../lib/url-utils");

const DEFAULT_SETTINGS = {
  webFallbackEnabled: true,
  selectionLinkEnabled: true,
  chromeHistoryPath: "",
  excludedDomains: ["localhost", "127.0.0.1", "0.0.0.0"]
};

class BrowserHistoryLinkTitlePlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new BrowserHistoryLinkTitleSettingTab(this.app, this));

    this.registerEvent(
      this.app.workspace.on("editor-paste", (event, editor) => {
        this.handleEditorPaste(event, editor).catch((error) => {
          console.error("[Browser History Link Title] Paste handling failed", error);
        });
      })
    );
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    this.settings.excludedDomains = Array.isArray(this.settings.excludedDomains)
      ? this.settings.excludedDomains
      : [];
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  async handleEditorPaste(event, editor) {
    const pastedText = event && event.clipboardData ? event.clipboardData.getData("text/plain") : "";
    const candidateUrl = getSingleUrlCandidate(pastedText);

    if (!candidateUrl) {
      return;
    }

    if (matchesExcludedDomain(candidateUrl, this.settings.excludedDomains)) {
      return;
    }

    const selection = editor.getSelection();
    const from = editor.getCursor("from");
    const to = editor.getCursor("to");

    if (selection && !this.settings.selectionLinkEnabled) {
      return;
    }

    if (isProtectedMarkdownContext(editor, from, to)) {
      return;
    }

    if (selection && this.settings.selectionLinkEnabled) {
      event.preventDefault();
      replaceSelectionWithOrigin(editor, buildMarkdownLink(selection, candidateUrl), "browser-history-link-title.selection");
      return;
    }

    event.preventDefault();
    const insertFrom = { line: from.line, ch: from.ch };
    const insertTo = { line: from.line, ch: from.ch + candidateUrl.length };
    replaceSelectionWithOrigin(editor, candidateUrl, "browser-history-link-title.url");

    const activeFile = this.app.workspace.getActiveFile();
    const filePath = activeFile ? activeFile.path : null;
    this.replaceWithResolvedTitle(editor, insertFrom, insertTo, candidateUrl, filePath);
  }

  async replaceWithResolvedTitle(editor, from, to, url, filePath) {
    const result = await resolveTitle({
      url,
      chromeHistoryPath: this.settings.chromeHistoryPath,
      requestUrl,
      webFallbackEnabled: this.settings.webFallbackEnabled
    });

    if (!result || !result.title) {
      return;
    }

    const currentFile = this.app.workspace.getActiveFile();
    if ((currentFile ? currentFile.path : null) !== filePath) {
      return;
    }

    const currentText = editor.getRange(from, to);
    if (currentText !== url) {
      return;
    }

    if (isProtectedMarkdownContext(editor, from, to)) {
      return;
    }

    replaceRangeWithOrigin(editor, buildMarkdownLink(result.title, url), from, to, "browser-history-link-title.title");
  }
}

class BrowserHistoryLinkTitleSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Web Fallback")
      .setDesc("Fetch the page title from the web when Chrome history does not contain a usable title.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.webFallbackEnabled).onChange(async (value) => {
          this.plugin.settings.webFallbackEnabled = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Chrome History Path")
      .setDesc("Optional explicit path to the Chrome History database.")
      .addText((text) =>
        text
          .setPlaceholder("Leave blank to auto-detect")
          .setValue(this.plugin.settings.chromeHistoryPath)
          .onChange(async (value) => {
            this.plugin.settings.chromeHistoryPath = value.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Link Selected Text")
      .setDesc("Use the selected text as the link label when pasting a single URL.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.selectionLinkEnabled).onChange(async (value) => {
          this.plugin.settings.selectionLinkEnabled = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Excluded Domains")
      .setDesc("One domain or IP address per line.")
      .addTextArea((text) =>
        text
          .setPlaceholder("example.com\nlocalhost\n127.0.0.1")
          .setValue(this.plugin.settings.excludedDomains.join("\n"))
          .onChange(async (value) => {
            this.plugin.settings.excludedDomains = value
              .split("\n")
              .map((entry) => entry.trim())
              .filter(Boolean);
            await this.plugin.saveSettings();
          })
      );
  }
}

module.exports = BrowserHistoryLinkTitlePlugin;
