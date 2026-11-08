/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public URL of the backend in production. Empty in development (Vite proxies /api). */
  readonly VITE_API_URL?: string;
}
