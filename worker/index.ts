import { ANALYZE_PATH } from '@/core/analysis-contract';

import { handleAnalyze } from './analyze';
import type { Env } from './config';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === ANALYZE_PATH) return handleAnalyze(request, env);
    return Response.json({ error: 'not_found' }, { status: 404 });
  },
};
