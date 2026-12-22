function parseNumberInRange(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return fallback;
  }
  return parsed;
}

function parseLanguage(raw: string | undefined): 'en' | 'ml' {
  return raw === 'ml' ? 'ml' : 'en';
}

function parseDemoPhone(raw: string | undefined): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  return digits.length === 10 ? digits : '9876543210';
}

const minLatencyMs = Math.round(
  parseNumberInRange(import.meta.env.VITE_MOCK_API_MIN_LATENCY_MS, 200, 0, 10000)
);
const maxLatencyMs = Math.max(
  minLatencyMs,
  Math.round(
    parseNumberInRange(import.meta.env.VITE_MOCK_API_MAX_LATENCY_MS, 1500, 0, 15000)
  )
);

/** Typed runtime configuration read from `.env` (`VITE_*`) with safe fallbacks. */
export const appEnv = {
  mockApi: {
    minLatencyMs,
    maxLatencyMs,
    failureRate: parseNumberInRange(import.meta.env.VITE_MOCK_API_FAILURE_RATE, 0.2, 0, 1),
  },
  demoDevoteePhone: parseDemoPhone(import.meta.env.VITE_DEMO_DEVOTEE_PHONE),
  defaultLanguage: parseLanguage(import.meta.env.VITE_DEFAULT_LANGUAGE),
} as const;
