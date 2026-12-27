/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_ENABLE_DEMO_FAILURES?: string;
  readonly VITE_ENABLE_DEMO_SEARCH_DELAYS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
