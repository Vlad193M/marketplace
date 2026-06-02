import type { Ping } from '@marketplace/shared';

// Phase 0: render a simple page and use a type from @marketplace/shared
// to prove the workspace link works end-to-end.
export function App() {
  const ping: Ping = { message: 'shared workspace linked' };

  return (
    <main style={{ fontFamily: 'sans-serif', padding: '2rem' }}>
      <h1>Marketplace</h1>
      <p>Phase 0 scaffold is up.</p>
      <p>Shared package says: {ping.message}</p>
    </main>
  );
}
