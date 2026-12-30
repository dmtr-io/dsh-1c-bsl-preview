# Contributing

Thanks for stopping by. dsh-1c-bsl-preview is a DeepSeek Harness client plugin
for 1C code highlighting and in-file search in the Sidebar document preview.

[Русский](CONTRIBUTING.md) · English

If you are using an AI assistant, give it [AGENTS.md](AGENTS.md) first: it has the commands, constraints, and definition of done.

## Setup

- DSH `^0.4.0-rc.1` for manual checks.
- Node.js 22+ for the tests; there are no runtime dependencies and there should
  not be any.
- No build step: the plugin is `client.js`, `index.js`, and `cordis.patch.yml`.

```bash
npm run check   # node --check client.js index.js
npm test        # tokenizer, search, and manifest tests
```

## Tests and fixtures

- Synthetic examples only. Do not paste real 1C sources, personal data, keys, or
  session logs into tests, examples, or screenshots.
- New tokenizer behavior needs a test in `test/bsl-preview.test.mjs`.
- New manifest, locale, or documentation fields need a check in
  `test/manifest.test.mjs`.
- When the package name changes, update `package.json`, `cordis.patch.yml`,
  the module id in `client.js`, and the `documentPreviews` id; the manifest test
  checks this.

## Code style

- `client.js` is one self-contained client module; imports only come from the
  DSH module table (`react`).
- UI copy lives in the `zh`/`en`/`ru` dictionaries inside `client.js`; plugin
  metadata lives in `locale/*.json`. Add a key to all three dictionaries.
- Layout and themes use DSH tokens (`--dsw-*`, `--shiki-token-*`), not a private
  color source.

## Pull request checklist

- [ ] tests added or updated;
- [ ] `npm run check` and `npm test` are green;
- [ ] no real data in code, examples, or screenshots;
- [ ] no new runtime dependencies;
- [ ] documentation updated when behavior changes.

## Bugs and security

Ordinary bugs go through the issue template. Report vulnerabilities privately
as described in [SECURITY.md](SECURITY.md).

Participation is covered by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).