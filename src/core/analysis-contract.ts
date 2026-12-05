import {
  DEFAULT_CATEGORY,
  DEFAULT_DURATION_DAYS,
  DEFAULT_TIMING,
  MAX_DURATION_DAYS,
  MAX_PARSED_MEDICATIONS,
  MAX_SMART_FILL_LENGTH,
} from './constants';
import { clampDuration, sanitizeDraft } from './medications';
import type { Category, MedicationDraft, Timing } from './types';
import { CATEGORIES, TIMINGS, UNTIL_FINISHED } from './types';

export const ANALYZE_PATH = '/api/analyze';
export const MAX_IMAGE_DATA_URL_CHARS = 3_500_000;
export const MAX_REQUEST_BODY_CHARS = MAX_IMAGE_DATA_URL_CHARS + MAX_SMART_FILL_LENGTH + 1024;
export const IMAGE_DATA_URL_PATTERN =
  /^data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/]+=*$/;

export const ANALYZE_ERROR_CODES = [
  'not_configured',
  'rate_limited',
  'bad_request',
  'forbidden',
  'too_large',
  'upstream_unavailable',
  'invalid_response',
  'not_found',
  'method_not_allowed',
] as const;
export type AnalyzeErrorCode = (typeof ANALYZE_ERROR_CODES)[number];

export interface AnalyzeRequestBody {
  text: string;
  image: string | null;
}

export interface AnalyzeSuccessBody {
  medications: MedicationDraft[];
  model: string;
}

export interface AnalyzeErrorBody {
  error: AnalyzeErrorCode;
}

export const MODEL_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['medications'],
  properties: {
    medications: {
      type: 'array',
      description: 'One entry per distinct medication or treatment, in order of appearance.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'dose', 'category', 'timing', 'until_finished', 'duration_days'],
        properties: {
          name: { type: 'string', description: 'Product name as written, without dose or timing.' },
          dose: { type: 'string', description: 'Amount per administration with unit, or "".' },
          category: { type: 'string', enum: [...CATEGORIES] },
          timing: { type: 'string', enum: [...TIMINGS] },
          until_finished: {
            type: 'boolean',
            description: 'True when the treatment runs until the package is finished.',
          },
          duration_days: {
            type: 'integer',
            description: `Course length in days, 1 to ${MAX_DURATION_DAYS}. Use ${DEFAULT_DURATION_DAYS} when until_finished is true.`,
          },
        },
      },
    },
  },
} as const;

const CATEGORY_ALIASES: Record<string, Category> = {
  internal: 'general',
  systemic: 'general',
  mouth: 'oral',
  dental: 'oral',
  teeth: 'oral',
  fungal: 'skin',
  dermal: 'skin',
  topical: 'skin',
  eye: 'eyeEar',
  ear: 'eyeEar',
  eyes: 'eyeEar',
  ears: 'eyeEar',
  vitamin: 'supplement',
  vitamins: 'supplement',
  nutrition: 'supplement',
};

const TIMING_ALIASES: Record<string, Timing> = {
  morningandevening: 'morning_evening',
  morningevening: 'morning_evening',
  amandpm: 'morning_evening',
  bid: 'twice_daily',
  twice: 'twice_daily',
  twiceaday: 'twice_daily',
  twicedaily: 'twice_daily',
  daily: 'morning',
  once: 'morning',
  oncedaily: 'morning',
  night: 'evening',
};

function toKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function toCategory(value: unknown): Category {
  if (typeof value !== 'string') return DEFAULT_CATEGORY;
  const key = toKey(value);
  const exact = CATEGORIES.find((category) => toKey(category) === key);
  return exact ?? CATEGORY_ALIASES[key] ?? DEFAULT_CATEGORY;
}

function toTiming(value: unknown): Timing {
  if (typeof value !== 'string') return DEFAULT_TIMING;
  const key = toKey(value);
  const exact = TIMINGS.find((timing) => toKey(timing) === key);
  return exact ?? TIMING_ALIASES[key] ?? DEFAULT_TIMING;
}

function toFlag(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return ['true', 'yes', '1'].includes(value.trim().toLowerCase());
  return value === 1;
}

function toDays(value: unknown): number {
  const parsed = typeof value === 'string' ? Number.parseFloat(value) : value;
  return typeof parsed === 'number' ? clampDuration(parsed) : DEFAULT_DURATION_DAYS;
}

function toText(value: unknown): string {
  if (typeof value === 'string') return value.replace(/\s+/g, ' ').trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function fold(value: string): string {
  return value
    .toLowerCase()
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ');
}

export function isGroundedIn(name: string, source: string): boolean {
  const haystack = fold(source);
  const tokens = fold(name)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length >= 3);
  if (tokens.length === 0) return haystack.includes(fold(name));
  return tokens.some((token) => haystack.includes(token));
}

function dedupeKey(draft: MedicationDraft): string {
  return [fold(draft.name), fold(draft.dose), draft.timing, draft.duration].join('|');
}

function collectItems(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (isRecord(raw) && Array.isArray(raw.medications)) return raw.medications;
  return [];
}

export function normalizeModelOutput(raw: unknown, sourceText = ''): MedicationDraft[] {
  const seen = new Set<string>();
  const drafts: MedicationDraft[] = [];

  for (const item of collectItems(raw)) {
    if (!isRecord(item)) continue;
    const name = toText(item.name);
    if (!name) continue;
    if (sourceText.trim() && !isGroundedIn(name, sourceText)) continue;

    const draft = sanitizeDraft({
      category: toCategory(item.category),
      name,
      dose: toText(item.dose),
      timing: toTiming(item.timing),
      duration: toFlag(item.until_finished) ? UNTIL_FINISHED : toDays(item.duration_days),
    });
    if (!draft) continue;

    const key = dedupeKey(draft);
    if (seen.has(key)) continue;
    seen.add(key);
    drafts.push(draft);
    if (drafts.length >= MAX_PARSED_MEDICATIONS) break;
  }

  return drafts;
}

export function readDrafts(raw: unknown): MedicationDraft[] | null {
  if (!isRecord(raw) || !Array.isArray(raw.medications)) return null;
  const drafts: MedicationDraft[] = [];

  for (const item of raw.medications.slice(0, MAX_PARSED_MEDICATIONS)) {
    if (!isRecord(item)) return null;
    const { category, name, dose, timing, duration } = item;
    const validShape =
      typeof name === 'string' &&
      typeof dose === 'string' &&
      (CATEGORIES as readonly unknown[]).includes(category) &&
      (TIMINGS as readonly unknown[]).includes(timing) &&
      (duration === UNTIL_FINISHED || (typeof duration === 'number' && Number.isFinite(duration)));
    if (!validShape) return null;

    const draft = sanitizeDraft({
      category: category as Category,
      name,
      dose,
      timing: timing as Timing,
      duration: duration as MedicationDraft['duration'],
    });
    if (draft) drafts.push(draft);
  }

  return drafts;
}

export function parseModelJson(content: string): unknown {
  const trimmed = content.trim();
  const candidates = [trimmed];

  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenced?.[1]) candidates.push(fenced[1].trim());

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start !== -1 && end > start) candidates.push(trimmed.slice(start, end + 1));

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      continue;
    }
  }
  throw new SyntaxError('Model output is not valid JSON');
}
