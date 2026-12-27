/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set to call a real backend. Leave unset to use the in-browser mock. */
  readonly VITE_API_BASE_URL?: string
}
