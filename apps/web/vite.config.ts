import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Phase 0: minimal Vite + React starter.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
