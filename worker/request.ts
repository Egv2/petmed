import type { AnalyzeErrorCode, AnalyzeRequestBody } from '@/core/analysis-contract';
import {
  IMAGE_DATA_URL_PATTERN,
  MAX_IMAGE_DATA_URL_CHARS,
  MAX_REQUEST_BODY_CHARS,
} from '@/core/analysis-contract';
import { MAX_SMART_FILL_LENGTH } from '@/core/constants';

import type { Env } from './config';

type RejectionCode = Extract<AnalyzeErrorCode, 'bad_request' | 'too_large'>;

export class RequestRejection extends Error {
  readonly code: RejectionCode;

  constructor(code: RejectionCode) {
    super(code);
    this.name = 'RequestRejection';
    this.code = code;
  }
}

export function isAllowedOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return false;
  const allowed = new Set([
    new URL(request.url).origin,
    ...(env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
  ]);
  return allowed.has(origin);
}

export async function readAnalyzeRequest(request: Request): Promise<AnalyzeRequestBody> {
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
    throw new RequestRejection('bad_request');
  }
  const declared = Number(request.headers.get('Content-Length') ?? 0);
  if (declared > MAX_REQUEST_BODY_CHARS) throw new RequestRejection('too_large');

  const raw = await request.text();
  if (raw.length > MAX_REQUEST_BODY_CHARS) throw new RequestRejection('too_large');

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new RequestRejection('bad_request');
  }
  if (typeof parsed !== 'object' || parsed === null) throw new RequestRejection('bad_request');

  const { text = '', image = null } = parsed as Record<string, unknown>;
  if (typeof text !== 'string' || (image !== null && typeof image !== 'string')) {
    throw new RequestRejection('bad_request');
  }
  if (text.length > MAX_SMART_FILL_LENGTH) throw new RequestRejection('too_large');
  if (image !== null) {
    if (image.length > MAX_IMAGE_DATA_URL_CHARS) throw new RequestRejection('too_large');
    if (!IMAGE_DATA_URL_PATTERN.test(image)) throw new RequestRejection('bad_request');
  }

  const cleanText = text.trim();
  if (!cleanText && image === null) throw new RequestRejection('bad_request');
  return { text: cleanText, image };
}
