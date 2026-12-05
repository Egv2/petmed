# Architecture

Patimed is a single-page React application plus one Cloudflare Worker route (`/api/analyze`) that proxies AI analysis. This document describes how the source is layered so new code lands in the right place.

## Layers

```text
app  ->  features  ->  hooks / components  ->  services / storage  ->  core
                                  i18n is available to every layer above core
```

| Layer        | Responsibility                                                        | May import                   |
| ------------ | --------------------------------------------------------------------- | ---------------------------- |
| `core`       | Types, constants, date helpers, grouping, rollover, the sheet reducer | nothing outside `core`       |
| `storage`    | Reading, validating, migrating and writing the saved sheet            | `core`                       |
| `services`   | Turning text or photos into drafts (`analysis`), image resizing       | `core`                       |
| `worker`     | `/api/analyze`: guards, OpenRouter client, prompt, retry pipeline     | `core`                       |
| `hooks`      | App-wide React hooks (sheet state, toasts, confirm dialog)            | `core`, `storage`, `i18n`    |
| `components` | Presentational primitives shared by features                          | `hooks` (types only), `i18n` |
| `features`   | `header`, `smart-fill`, `medication-form`, `sheet`                    | everything below `app`       |
| `app`        | Composition root: wires state, dialogs and features together          | everything                   |

`core` is framework-free and fully unit tested.

## Data flow

```text
free text / photo
      |
      v
services/analysis  ->  MedicationDraft[]
      |
      v
medication form (human review)  ->  sheetReducer  ->  SheetState
                                                          |
                                      storage (localStorage) <-> PrintableSheet
```

1. `smart-fill` resizes any photo in the browser and sends the request to `analyzePrescription`, which calls `/api/analyze` and falls back to the offline parser for text when AI is unavailable.
2. A single draft fills the form. Several drafts wait in a queue, where each one can be sent to the form or all can be added at once. Nothing is added to the sheet before the user confirms.
3. The user confirms through the form, which dispatches `addMedication` or `updateMedication`.
4. `useSheet` persists every state change through `storage`.
5. `features/sheet` renders the state as an A4 landscape table.

## State

The whole sheet is a single `SheetState` managed by `sheetReducer` (`src/core/sheet-reducer.ts`). Every transition, including the next-period rollover, is a pure function and is covered by tests.

## Consistency rules

The reducer keeps the sheet internally consistent so the table never shows stale or impossible state:

- Drafts are trimmed, length-limited and have their duration clamped before they are stored.
- Check marks are only accepted for existing medications, slots and active days, and are pruned when a medication is edited or removed.
- Periods form a zipper: the flat `SheetState` fields are the period on screen, `pastPeriods` / `futurePeriods` hold the others. `previousPeriod` / `nextPeriod` move between them; `nextPeriod` only derives a new period when no later one exists. Later periods are derived data, so a change to dates, sheet length or medications discards them, while check marks, notes and blank rows do not. History is capped at `MAX_STORED_PERIODS` per direction.
- `reset` returns a pristine sheet. `saveSheet` removes the storage entries (current and legacy key) instead of writing a pristine sheet, and other tabs follow via the `storage` event.
- Continuation sheets (`nextPeriod` on the last period) drop finished medications, decrement the remaining days and keep open-ended ones; the confirmation dialog shows how many are removed and warns when nothing would remain.
- Other tabs are kept in sync through the `storage` event, and writes are skipped when nothing changed.

## Design tokens

Colours and the shared easing curve live in the `@theme` block of `src/styles/index.css`: `canvas` (page), `surface` (cards and the sheet), `field` (inputs), `line`, `ink`. Interactive elements use the `press` utility for the pressed state, and every animation respects `prefers-reduced-motion`.

## Language-neutral data

Stored values never contain translated text. Categories, timings and durations are identifiers (`general`, `morning_evening`, `until_finished`) and are translated only when rendered. Medication names and doses are free text typed by the user.

## Storage

`storage/sheet-storage.ts` validates everything it reads and falls back to safe defaults. The current key is `patimed:sheet:v3`. The previous format (`patimed_react_state_v2`, Turkish labels) is migrated on first load.

## Internationalisation

- Detection order: explicit choice stored in `localStorage` (`patimed:language`), then `navigator.languages`. Regional codes such as `tr-TR` or `es-MX` resolve to their base language; anything unsupported falls back to English.
- Only a language chosen with the header flag button (which cycles through the supported languages) is persisted, so a changed device language is picked up on the next visit.
- `document.documentElement.lang` follows the active language.
- Dates are formatted with `Intl` for the active language.

## Print

Print styles live in `src/styles/index.css`. Elements with `.no-print` are hidden and the sheet (`#print-sheet`) becomes borderless and full width on an A4 landscape page.

## Deployment

The production build is a set of static files served by a Cloudflare Worker using static assets with single-page-application fallback. The Worker settings are defined in `vite.config.ts`.

## AI analysis

```text
browser -> POST /api/analyze -> guards -> OpenRouter -> parse -> normalize -> browser -> readDrafts
```

- `src/core/analysis-contract.ts` is shared by the Worker and the browser: the JSON schema sent to the model, `normalizeModelOutput` (enum coercion, clamping, de-duplication, hallucination check against the typed text) and `readDrafts` (strict check of the Worker response).
- `worker/request.ts` validates origin, size, type and image format. `worker/openrouter.ts` builds the request: `json_schema` strict output, `provider.require_parameters`, the `response-healing` plugin, temperature 0. `worker/pipeline.ts` retries up to three times, switching to `json_object` mode when the schema is rejected or the answer is not JSON.
- `worker/prompt.ts` holds the system prompt that explains the sheet, every field and its allowed values, and includes worked examples in all three languages.
- The browser maps HTTP statuses to localized messages. Photo requests never fall back silently; text requests fall back to `local-parser`.
