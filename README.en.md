# dsh-1c-bsl-preview

[![CI](https://github.com/dmtr-io/dsh-1c-bsl-preview/actions/workflows/ci.yml/badge.svg)](https://github.com/dmtr-io/dsh-1c-bsl-preview/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A DSH client plugin for the Sidebar document preview: 1C (BSL / OneScript) syntax highlighting, `Ctrl+F` in-file search, and copying the file text.

[Русский](./README.md)

![Preview: 1C code highlighting and search panel in the DSH Sidebar](docs/images/preview.png)

## Features

- Opens `.bsl` and `.os` files in a dedicated preview renderer with syntax highlighting: keywords, strings (including multiline `|` strings), `//` comments, numbers, single-quoted date literals, constants, `&...` annotations, `#...` directives, and function calls.
- In-file search: the toolbar button or `Ctrl+F` (`⌘F` on macOS) while focus is in the code area. All matches are highlighted, `Enter` / `Shift+Enter` move to the next / previous match with wrapping, a **Match case** toggle is available, and `Esc` closes the search panel.
- Line numbers, wrap from the preview tab header, copying the whole text, and source-line link navigation.
- DSH light and dark themes; UI localized in Russian, English, and Chinese.

## Requirements

- DSH `^0.4.0-rc.1` (checked on 0.4.0-rc.1; the range is declared in `engines.dsh`).
- No extra dependencies and no build step: the plugin is a client module plus an empty Host half.

## Installation

From GitHub (`dmtr-io/dsh-1c-bsl-preview`):

```bash
dsh plugin add github:dmtr-io/dsh-1c-bsl-preview
```

Or in the GUI: **Plugins** → **Add plugin**, then point to the local project folder (or a `.tgz` from a release). From a local folder:

```bash
dsh plugin add ./dsh-1c-bsl-preview
```

The plugin has no `prepare`/build scripts, so installing from GitHub does not require allowing build scripts in `pnpm-workspace.yaml`. Restart DSH after installation (when only `client.js` changes, refreshing the already-loaded app page is usually enough).

Releases are built from `v*` tags and published to [Releases](https://github.com/dmtr-io/dsh-1c-bsl-preview/releases) with `SHA256SUMS`; the `.tgz` can be installed with `dsh plugin add ./dsh-1c-bsl-preview-1.0.0.tgz`.

## Usage

Open a `.bsl` or `.os` file in the Sidebar; the preview tab opens with highlighting. The toolbar shows the language (`BSL` or `OneScript`) and the search and copy buttons.

- `Ctrl+F` / `⌘F` — open search (with focus in the code area); `Enter` / `Shift+Enter` — next / previous match; `Esc` — close search.
- **Match case** — case-sensitive search.
- **Copy** — copies the whole file text.
- The wrap toggle is in the preview tab header.

More details: [docs/DETAIL.en.md](./docs/DETAIL.en.md).

## Limitations

- The renderer handles only `.bsl` and `.os`; other file types use the built-in DSH renderers.
- Search is single-line, case-insensitive by default, with no regular expressions or whole-word matching.
- While the file is only partially loaded, search covers the loaded prefix; a notice is shown under the toolbar.
- Highlighting is simplified and non-semantic, so exotic constructs may be coloured imprecisely.

## Development and checks

```bash
npm run check   # node --check client.js index.js
npm test        # tokenizer, search, and manifest tests (node --test)
```

Project layout:

- `client.js` — client module: `documentPreviews` renderer (`dsh-1c-bsl-preview/bsl`), `sidebar.right.tab.document` slot body, highlighting, search, and copy.
- `index.js` — empty Host half of the bundle.
- `cordis.patch.yml` — plugin row `bsl-preview`.
- `locale/` — plugin metadata and plugin-manager description (ru, en, zh).
- `docs/` — detailed description for the plugin page and the `images/preview.png` screenshot.
- `test/` — dependency-free Node tests.
- `.github/` — CI (`ci.yml`), tag release (`release.yml`), issue and pull request templates.
- `CONTRIBUTING.en.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md` — contributing, vulnerability reports, and community rules.

## Contributing and security

- [CONTRIBUTING.en.md](./CONTRIBUTING.en.md) — how to verify changes and what to send.
- [SECURITY.md](./SECURITY.md) — private vulnerability reports.
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) — community rules.

## License

MIT, see [LICENSE](./LICENSE).