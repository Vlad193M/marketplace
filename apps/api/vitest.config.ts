import { defineConfig } from 'vitest/config';

// Vitest config for the API workspace. No real tests yet — Phase 2 adds
// unit tests for the domain and application layers.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/domain/**', 'src/application/**'],
    },
  },
});
