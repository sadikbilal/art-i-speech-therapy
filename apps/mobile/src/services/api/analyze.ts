export type AnalyzeResponse = {
  utterance_id: string;
  duration_sec: number;
  vad: { status: string; segments: { start_sec: number; end_sec: number }[] };
  alignment: { model: string; pieces: { symbol: string; start_sec: number; end_sec: number }[] };
  pronunciation: {
    model: string;
    units: { unit: string; score: number; label: string; confidence: number }[];
  };
  meta?: { age_band: string; disclaimer: string };
};

const DEFAULT_BASE   = 'http://127.0.0.1:8000';
const TIMEOUT_MS     = 15_000;
const SLOW_MS        = 8_000;

export class ApiConfigError extends Error {
  constructor() { super('EXPO_PUBLIC_SPEECH_API_URL tanımlı değil.'); this.name = 'ApiConfigError'; }
}
export class ApiNetworkError extends Error {
  constructor(cause?: unknown) { super('Sunucuya ulaşılamadı.'); this.name = 'ApiNetworkError'; if (cause) this.cause = cause; }
}
export class ApiHttpError extends Error {
  constructor(public status: number, body: string) { super(`Sunucu hatası (${status}): ${body}`); this.name = 'ApiHttpError'; }
}

export function getSpeechApiBase(override?: string): string {
  const raw = override?.trim() || process.env.EXPO_PUBLIC_SPEECH_API_URL || '';
  if (!raw) throw new ApiConfigError();
  return raw.replace(/\/$/, '');
}

export const isStubMode = (): boolean =>
  process.env.EXPO_PUBLIC_DEV_STUB_MODE === 'true';

export function makeStubResponse(targetText: string): AnalyzeResponse {
  const score = 0.65 + Math.random() * 0.30;
  const label = score >= 0.72 ? 'correct' : score >= 0.45 ? 'ambiguous' : 'incorrect';
  return {
    utterance_id: `stub_${Date.now()}`,
    duration_sec: 1.5,
    vad: { status: 'speech_detected', segments: [{ start_sec: 0, end_sec: 1.5 }] },
    alignment: { model: 'stub', pieces: [] },
    pronunciation: { model: 'stub', units: [{ unit: targetText, score, label, confidence: score }] },
    meta: { age_band: '4-6', disclaimer: 'DEV_STUB_MODE aktif' },
  };
}

export async function analyzeExercise(
  uri: string,
  targetText: string,
  ageBand: string,
  options?: { baseUrl?: string; onSlow?: () => void },
): Promise<AnalyzeResponse> {
  if (isStubMode()) {
    await new Promise((r) => setTimeout(r, 600 + Math.random() * 800));
    return makeStubResponse(targetText);
  }

  const root = getSpeechApiBase(options?.baseUrl);

  const form = new FormData();
  form.append('target_text', targetText);
  form.append('age_band', ageBand);
  const name = uri.split('/').pop() ?? 'recording.m4a';
  const lower = name.toLowerCase();
  const mime = lower.endsWith('.wav') ? 'audio/wav' : lower.endsWith('.caf') ? 'audio/x-caf' : 'audio/mp4';
  form.append('audio', { uri, name, type: mime } as unknown as Blob);

  const controller = new AbortController();
  const abortTimer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const slowTimer  = options?.onSlow ? setTimeout(options.onSlow, SLOW_MS) : undefined;

  try {
    const res = await fetch(`${root}/v1/analyze`, {
      method: 'POST', body: form, signal: controller.signal,
    });
    if (!res.ok) throw new ApiHttpError(res.status, await res.text());
    return res.json() as Promise<AnalyzeResponse>;
  } catch (err: unknown) {
    if (err instanceof ApiHttpError) throw err;
    throw new ApiNetworkError(err);
  } finally {
    clearTimeout(abortTimer);
    clearTimeout(slowTimer);
  }
}
