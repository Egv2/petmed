<div align="center">

<img src="docs/assets/banner.svg" alt="Patimed. Pet medication tracking sheets, ready to print." width="100%" />

<br />

![React 19](https://img.shields.io/badge/React-19-2b4aa6?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-2b4aa6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-2b4aa6?logo=tailwindcss&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-d9501a?logo=cloudflare&logoColor=white)
![License: MIT](https://img.shields.io/badge/license-MIT-0f1a35)

</div>

**Patimed** turns a veterinary prescription into a clean, printable medication sheet for your pet. Describe the treatment in a sentence or snap a photo of the prescription, review what was found, and get an A4 landscape table with a check box for every dose, ready to print or save as PDF. No account, no database, nothing to install for the people who use it.

<p align="center">
  <img src="docs/assets/screenshot-en.png" alt="Patimed in English with a filled medication sheet" width="900" />
</p>

> Patimed is a record-keeping aid. It does not give medical advice. Always follow your veterinarian's instructions.

## Features

- **Print-first sheet.** Plain HTML and CSS (`@media print`, `@page { size: A4 landscape }`): one check box per dose per day, hatched days where no dose is due, repeated table headers on continuation pages, optional notes area and blank rows. No PDF library needed.
- **AI quick fill.** Type a note or upload a prescription photo. The text is analyzed through OpenRouter's free model router with a strict JSON schema, then validated again before it reaches the form. Everything found is added to the sheet in one go and revealed row by row.
- **Works offline too.** If AI is unavailable or rate limited, typed text falls back to a built-in multilingual parser.
- **Easy to correct.** Hover a row to edit or delete it; edits reuse the same form. Every change is saved to your browser immediately.
- **Continuation sheets.** "Next period" drops finished medications, counts down the remaining days and keeps open-ended ones, with a confirmation that shows what will change. Earlier and later periods stay saved in your browser, so you can step back and forth between them.
- **Three languages.** Turkish, English and Spanish. The app opens in your browser or device language and switches from the round flag in the header.
- **Private by default.** The sheet lives in your browser's `localStorage`. Saved data is versioned and older sheets are migrated automatically.
- **Accessible.** Labeled form controls, visible focus states, keyboard-friendly dialogs and `prefers-reduced-motion` support.

## Quick start

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open the printed local URL. The app works right away; to enable AI analysis, add an API key (see [Configuration](#configuration)).

## How AI analysis works

```text
browser ──> POST /api/analyze ──> Worker guards ──> OpenRouter ──> validate ──> browser ──> sheet
 (resizes     same origin, size,      holds the key,     strict JSON      normalize,     re-checks    rows
  photo)      type and rate limits    system prompt      schema           de-duplicate   the answer   reveal
```

- The browser never talks to OpenRouter. The API key lives only in the Worker environment and never reaches the browser bundle or any response.
- The Worker accepts same-origin POST requests, caps body size, accepts only raster `data:image` URLs and rate limits per client.
- The request uses `json_schema` strict output, `provider.require_parameters` and the `response-healing` plugin, with up to three attempts and a `json_object` fallback.
- Model output is treated as untrusted: enum values are coerced, durations clamped, duplicates removed, and names that do not appear in the typed text are dropped.
- Typed text falls back to the offline parser when AI fails. Photos never fall back silently; you get a clear message instead.

## Configuration

Copy `.env.example` to `.env` and fill in your key. Create one at [openrouter.ai/keys](https://openrouter.ai/keys). `.env` is git-ignored and `.dev.vars` works too. The Vite plugin loads it into the Worker during `npm run dev`.

| Variable             | Purpose                                                                             |
| -------------------- | ----------------------------------------------------------------------------------- |
| `OPENROUTER_API_KEY` | Secret. Never exposed to the browser bundle.                                        |
| `OPENROUTER_MODELS`  | Optional, comma separated, up to three. Default `openrouter/free`.                  |
| `ALLOWED_ORIGINS`    | Optional extra origins allowed to call the endpoint. Same origin is always allowed. |

Pinned free models can be rate limited upstream. If you set `OPENROUTER_MODELS`, end the list with `openrouter/free` so there is always a fallback. Without a key the endpoint answers `503`, typed text still works through the offline parser, and photo analysis shows a friendly message.

## Scripts

| Script              | Purpose                                          |
| ------------------- | ------------------------------------------------ |
| `npm run dev`       | Start the development server                     |
| `npm run build`     | Type-check and create the production build       |
| `npm run preview`   | Serve the production build locally               |
| `npm run check`     | Type-check, lint, format check and run the tests |
| `npm run test:live` | Run the real-model evaluation (needs an API key) |
| `npm run format`    | Format the whole repository with Prettier        |
| `npm run deploy`    | Build and deploy to Cloudflare Workers           |

`npm run test:live` sends real prescriptions (text and photos in three languages, plus a prompt-injection and a no-medication case) to each model in `LIVE_MODELS` and reports mismatches. Free models are rate limited, so it pauses between calls (`LIVE_PAUSE_MS`).

## Project structure

```text
src/
  app/          Application shell and composition
  core/         Pure domain logic: types, dates, grouping, rollover, reducer, AI contract
  features/     header, smart-fill, medication-form, sheet
  components/   Shared UI primitives
  hooks/        Shared React hooks
  services/     analysis (AI client + offline parser), image resizing
  storage/      localStorage persistence and legacy migration
  i18n/         i18next setup and locale files (tr, en, es)
  styles/       Tailwind entry, design tokens and print styles
worker/         Cloudflare Worker: /api/analyze, OpenRouter client, prompt, guards
docs/           Architecture notes and README assets
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the dependency rules and data flow.

**Stack:** React 19, TypeScript (strict), Tailwind CSS 4, Vite, i18next, Vitest, ESLint, Prettier, GitHub Actions.

### Adding a language

Locale files live in `src/i18n/locales/`. `en.json` is the source of truth and its keys are type-checked.

1. Add `xx.json` with exactly the same keys as `en.json`.
2. Register it in `src/i18n/config.ts` and `src/i18n/index.ts`.
3. Add words for it to `src/services/analysis/lexicon.ts` so the offline parser understands the language.
4. Run `npm test`. A test fails if any locale has missing or extra keys.

## Deploying to Cloudflare

Patimed deploys as a Cloudflare Worker that serves the built files as static assets and handles `/api/analyze`. The Worker configuration lives in `vite.config.ts` (the `cloudflare()` plugin options), so the repository contains no `wrangler.jsonc`. Wrangler files are git-ignored on purpose, which keeps account-specific settings out of the public repo.

From your machine:

```bash
npx wrangler login
npm run deploy
npx wrangler secret put OPENROUTER_API_KEY
```

With Workers Builds (Git integration), use:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

Then add `OPENROUTER_API_KEY` as a secret in the Worker's settings. Wrangler picks up the configuration generated during `vite build`. To use your own domain or bindings, create a local `wrangler.jsonc` (ignored by git); the plugin merges it with the settings in `vite.config.ts`.

## Privacy

Sheet data stays in your browser. When you use AI analysis, the text or photo you submit is sent through the Worker to OpenRouter and the free model provider it selects; free providers may log prompts. Do not submit personal details you do not want shared. Photos are downscaled in the browser first and nothing is stored on the server.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
