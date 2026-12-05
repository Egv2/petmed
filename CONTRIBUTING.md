# Contributing

Thanks for your interest in Patimed.

## Setup

```bash
npm install
npm run dev
```

Node.js 22 or newer is required (see `.nvmrc`).

## Before opening a pull request

```bash
npm run check
npm run build
```

CI runs the same commands. Pull requests should be small and focused, with tests for new logic in `src/core`, `src/services` or `src/storage`.

## Conventions

- **Layering.** Follow the dependency rules in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). `src/core` must not import React or browser APIs.
- **No comments.** Express intent through names, small functions and types. Comments are only allowed where a module documents an external contract that cannot be expressed in code.
- **Strings.** Every user-visible string comes from `src/i18n/locales`. Add the key to all three locale files.
- **Design.** Keep the visual design consistent and use the colour tokens from `src/styles/index.css` instead of raw colours. Print output (`src/styles/index.css`) is part of the product; check it with the browser's print preview.
- **Formatting.** `npm run format` applies Prettier. ESLint and TypeScript must pass without warnings.

## Secrets

Never commit API keys, tokens or `.dev.vars` / `.env` files. Local secrets belong in git-ignored files; production secrets belong in the hosting provider's secret store.
