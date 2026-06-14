# Browser History Link Title

Browser History Link Title converts pasted URLs into Markdown links inside Obsidian.

The plugin looks up page titles in your local Chrome history first, which helps with private or authenticated pages and avoids unnecessary network requests. If no history title is found, it can optionally fall back to fetching the page title from the web.

This plugin is for Obsidian Desktop only.

## Features

- Convert a pasted single URL into `[Title](url)`
- Use selected text as link text when pasting a URL
- Look up titles from local Chrome history
- Optional web fallback when history is missing
- Exclude domains, subdomains, localhost, and specific IP addresses
- Issue separate editor transactions for URL insertion and title replacement so Undo can return to the pasted URL state

## Settings

- `Web Fallback`: Fetch page titles from the web when history lookup misses
- `Chrome History Path`: Optional explicit path to the Chrome `History` database
- `Link Selected Text`: Wrap selected text with the pasted URL instead of fetching a title
- `Excluded Domains`: One hostname or IP per line
  Defaults to `localhost`, `127.0.0.1`, and `0.0.0.0`

## How It Works

When you paste a single HTTP or HTTPS URL into a normal markdown text position, the plugin:

1. Inserts the raw URL
2. Resolves the page title from local Chrome history
3. Falls back to a web request if history lookup misses and `Web Fallback` is enabled
4. Replaces the URL with a markdown link such as `[Example Domain](https://example.com/)`

If text is selected and `Link Selected Text` is enabled, the plugin skips title lookup and wraps the selected text with the pasted URL.

The plugin avoids transforming URLs inside fenced code blocks, inline code, wiki links, and existing markdown links.

## Privacy

Browser history is used only on the local machine for URL and title lookup.

History data is never sent externally. Network access happens only when web fallback is enabled and history lookup does not find a usable title.

## Dependencies

This plugin does not use npm-installed runtime dependencies.

It does vendor one external library for SQLite access:

- `sql.js` version `1.13.0`
- Upstream: [sql.js](https://github.com/sql-js/sql.js)
- Source files kept in this repository for build-time use:
  - [vendor/sql-wasm.js](/Users/yashima/y2/obsidian-browser-history-link-title-plugin/vendor/sql-wasm.js)
  - [vendor/sql-wasm.wasm](/Users/yashima/y2/obsidian-browser-history-link-title-plugin/vendor/sql-wasm.wasm)
- Original download source used during development:
  - [sql-wasm.js](https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/sql-wasm.js)
  - [sql-wasm.wasm](https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/sql-wasm.wasm)

During the build, `sql-wasm.wasm` is embedded into the bundled `main.js`. Release assets do not include separate `vendor` runtime files.

Other than Obsidian's own plugin runtime APIs, there are no additional third-party runtime dependencies.

## Build

- `node scripts/build-dev.js`
  Creates a local development plugin bundle in [dist/dev/browser-history-link-title](/Users/yashima/y2/obsidian-browser-history-link-title-plugin/dist/dev/browser-history-link-title).
- `node scripts/build-release.js`
  Creates release files in `dist/release/browser-history-link-title/` and a zip archive beside them.
- `node scripts/build.js`
  Runs both builds.
