import express from 'express';
import type { Ping } from '@marketplace/shared';

// Phase 0: minimal Express server to prove the workspace boots and the
// shared package is linked. Real routing/layers arrive in Phase 3.
const app = express();
const port = Number(process.env.PORT ?? 3000);

app.get('/health', (_req, res) => {
  // Using the shared type here just to verify the @marketplace/shared link.
  const status: Ping = { message: 'api is up' };
  res.json({ ok: true, status });
});

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
