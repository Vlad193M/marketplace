import { defineConfig } from 'vitest/config';

// Vitest config for the API workspace. Unit tests (domain + application) run
// against in-memory repos with no DB. Integration tests (tests/integration)
// hit the real app against the test schema; globalSetup syncs that schema once
// per run.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['./tests/integration/globalSetup.ts'],
    coverage: {
      provider: 'v8',
      // Business logic lives in domain + application; that is where coverage matters.
      include: ['src/domain/**', 'src/application/**'],
    },
  },
});
