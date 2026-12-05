export interface AnalysisRequest {
  text: string;
  imageDataUrl: string | null;
}

export interface AnalysisDefaults {
  medicationName: string;
  dose: string;
}

export type AnalysisErrorCode =
  'imageNeedsAi' | 'aiUnavailable' | 'aiRateLimited' | 'aiInvalidResponse' | 'aiRejected';

export class AnalysisError extends Error {
  readonly code: AnalysisErrorCode;

  constructor(code: AnalysisErrorCode) {
    super(code);
    this.name = 'AnalysisError';
    this.code = code;
  }
}
