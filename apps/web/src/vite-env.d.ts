/// <reference types="vite/client" />

// Augments vite/client's ImportMetaEnv with our typed env vars. vite/client
// already wires ImportMeta.env to this interface.
interface ImportMetaEnv {
  /** Base URL of the marketplace API (no trailing slash). */
  readonly VITE_API_URL: string;
}
