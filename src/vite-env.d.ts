/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PORT?: string;
  readonly VITE_MOCK_API_MIN_LATENCY_MS?: string;
  readonly VITE_MOCK_API_MAX_LATENCY_MS?: string;
  readonly VITE_MOCK_API_FAILURE_RATE?: string;
  readonly VITE_DEMO_DEVOTEE_PHONE?: string;
  readonly VITE_DEFAULT_LANGUAGE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
