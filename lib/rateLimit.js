// shortcut: in-memory, so the limit is per process, not per cluster. Move to Redis or a
// Postgres counter table when the app runs on more than one instance.
const hits = new Map();

export function rateLimit(key, { limit = 5, windowMs = 10 * 60 * 1000 } = {}) {
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || now > entry.resetAt) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (now > v.resetAt) hits.delete(k);
    }
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }

  entry.count += 1;
  return {
    ok: entry.count <= limit,
    remaining: Math.max(0, limit - entry.count),
    retryAfter: Math.ceil((entry.resetAt - now) / 1000),
  };
}
