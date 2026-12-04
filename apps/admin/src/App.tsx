import type { RuntimeConfig } from './lib/config';

/** Placeholder until the admin shell arrives in a later Unit. */
export function App({ config }: { config: RuntimeConfig | null }) {
  return (
    <main className="placeholder" data-testid="admin-placeholder">
      <h1>Portfolio admin</h1>
      {config ? (
        <p data-testid="admin-ready">The admin area is not available yet.</p>
      ) : (
        <p role="alert" className="problem" data-testid="admin-config-error">
          The runtime configuration is missing. Check /config.js.
        </p>
      )}
    </main>
  );
}
