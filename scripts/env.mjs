// Loads .env.local for scripts run outside Next (cron jobs, one-off admin tools), which
// get none of the app's environment. Import it before anything that reads process.env.
// Real environment variables win, so cron can override per-run.
import { readFileSync } from 'node:fs';

try {
  for (const line of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {
  // No .env.local: fine in production, where the environment is set by the service manager.
}
