import { Pool } from 'pg';

// One pool per process. Next's dev server reloads modules, so cache it on globalThis.
const pool = globalThis.__zatiyaPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
});
if (process.env.NODE_ENV !== 'production') globalThis.__zatiyaPool = pool;

export const query = (text, params) => pool.query(text, params);
export default pool;
