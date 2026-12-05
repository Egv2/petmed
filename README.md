# Patimed

A printable medication and treatment tracking sheet for pets. Veterinarians and pet owners describe a prescription, review it in a form, and get a clean A4 landscape sheet with a check box for every dose, ready to print or save as PDF.

- **Client-side data.** No account, no database. The sheet is stored in the browser's `localStorage`. The only server code is one small Worker endpoint for AI analysis.
- **Print first.** The sheet is plain HTML and CSS (`@media print`, `@page { size: A4 landscape }`), so the output stays sharp and no PDF library is needed.
- **Human in the loop.** Text or a prescription photo is analyzed into a form first; nothing reaches the sheet until you confirm it.
- **AI with a safety net.** Analysis runs through OpenRouter's free model router. If AI is unavailable, typed text falls back to a built-in offline parser.
- **Three languages.** Turkish, English and Spanish. The UI opens in the browser or device language and can be switched from the header.

> Patimed is a record-keeping aid. It does not give medical advice. Always follow your veterinarian's instructions.

## Stack

| Area    | Choice                                                                            |
| ------- | --------------------------------------------------------------------------------- |
| UI      | React 19, TypeScript (strict), Tailwind CSS 4                                     |
| Build   | Vite                                                                              |
| i18n    | i18next, react-i18next, i18next-browser-languagedetector                          |
| Tests   | Vitest                                                                            |
| Quality | ESLint, Prettier, GitHub Actions                                                  |
| Hosting | Cloudflare Workers (static assets + `/api/analyze`) via `@cloudflare/vite-plugin` |
| AI      | OpenRouter (`openrouter/free`), strict JSON schema, response healing              |

## Getting started

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

| Script              | Purpose                                          |
| ------------------- | ------------------------------------------------ |
| `npm run dev`       | Start the development server                     |
| `npm run build`     | Type-check and create the production build       |
| `npm run preview`   | Serve the production build locally               |
| `npm run check`     | Type-check, lint, format check and run the tests |
| `npm run test:live` | Run the real-model evaluation (needs an API key) |
| `npm run format`    | Format the whole repository with Prettier        |
| `npm run deploy`    | Build and deploy to Cloudflare Workers           |

## Project structure

```text
src/
  app/          Application shell and composition
  core/         Pure domain logic: types, dates, grouping, rollover, reducer
  features/     header, smart-fill, medication-form, sheet
  components/   Shared UI primitives
  hooks/        Shared React hooks
  services/     analysis (AI client + offline parser), image resizing
  storage/      localStorage persistence and legacy migration
  i18n/         i18next setup and locale files (tr, en, es)
  styles/       Tailwind entry and print styles
worker/         Cloudflare Worker: /api/analyze, OpenRouter client, prompt, guards
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the dependency rules and data flow.

## Languages

Locale files live in `src/i18n/locales/`. `en.json` is the source of truth and its keys are type-checked. To add a language:

1. Add `xx.json` with exactly the same keys as `en.json`.
2. Register it in `src/i18n/config.ts` and `src/i18n/index.ts`.
3. Add words for it to `src/services/analysis/lexicon.ts` so the local parser understands the language.
4. Run `npm test`. A test fails if any locale has missing or extra keys.

## Deploying to Cloudflare

Patimed deploys as a Cloudflare Worker that serves the built files as static assets. The Worker configuration lives in `vite.config.ts` (the `cloudflare()` plugin options), so the repository contains no `wrangler.jsonc`. Wrangler files are git-ignored on purpose, which keeps account-specific settings out of the public repo.

From your machine:

```bash
npx wrangler login
npm run deploy
```

With Workers Builds (Git integration), use:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

Wrangler picks up the configuration generated during `vite build`. To use your own domain or bindings, create a local `wrangler.jsonc` (ignored by git); the plugin merges it with the settings in `vite.config.ts`.

## AI analysis

The browser never talks to OpenRouter. It posts text and/or a downscaled photo to `/api/analyze`, a Worker route that holds the API key, validates the request, calls OpenRouter and validates the answer again before returning it.

1. Copy `.env.example` to `.env` and set `OPENROUTER_API_KEY` (create a key at [openrouter.ai/keys](https://openrouter.ai/keys)). `.env` is git-ignored; `.dev.vars` works too.
2. Run `npm run dev`. The Vite plugin loads the file into the Worker.
3. In production, store the key as a Worker secret: `npx wrangler secret put OPENROUTER_API_KEY`.

| Variable             | Purpose                                                                             |
| -------------------- | ----------------------------------------------------------------------------------- |
| `OPENROUTER_API_KEY` | Secret. Never exposed to the browser bundle.                                        |
| `OPENROUTER_MODELS`  | Optional, comma separated, up to three. Default `openrouter/free`.                  |
| `ALLOWED_ORIGINS`    | Optional extra origins allowed to call the endpoint. Same origin is always allowed. |

Pinned free models can be rate limited upstream. If you set `OPENROUTER_MODELS`, end the list with `openrouter/free` so there is always a fallback.

Without a key the endpoint answers `503`, typed text still works through the offline parser, and photo analysis shows a friendly message.

`npm run test:live` sends real prescriptions (text and photos in three languages, plus a prompt-injection and a no-medication case) to each model in `LIVE_MODELS` and reports mismatches. Free models are rate limited, so it pauses between calls (`LIVE_PAUSE_MS`).

## Data and privacy

Sheet data stays in your browser. When you use AI analysis, the text or photo you submit is sent through the Worker to OpenRouter and the free model provider it selects; free providers may log prompts. Do not submit personal details you do not want shared. Photos are downscaled in the browser first and nothing is stored on the server. The saved sheet is versioned (`patimed:sheet:v3`) and sheets saved by earlier versions are migrated automatically.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
