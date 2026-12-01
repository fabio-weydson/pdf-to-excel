/**
 * Per-IP fixed-window rate limit, counted in the METRICS D1 database.
 *
 * Why not the Workers Rate Limiting binding: in production its counter did not
 * block requests from the same IP (8 requests in 16s, limit 5/min, all allowed),
 * while the local emulator did. D1 writes are strongly consistent, so the count
 * is exact. One row per (route, IP, minute window); old rows are pruned.
 *
 * Without a database binding (local Node server) requests pass.
 */
export const RATE_LIMIT_SQL = `
  INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, 1)
  ON CONFLICT (key) DO UPDATE SET
    count = CASE WHEN rate_limits.window_start = excluded.window_start
                 THEN rate_limits.count + 1 ELSE 1 END,
    window_start = excluded.window_start
  RETURNING count`;

/** Counts this request and returns whether it is within `limit` for the window. */
export const hit = async (db, { route, ip, limit, windowSeconds = 60, now = Date.now() }) => {
  const windowStart = Math.floor(now / 1000 / windowSeconds);
  const row = await db
    .prepare(RATE_LIMIT_SQL)
    .bind(`${route}:${ip}`, windowStart)
    .first();
  const count = Number(row?.count ?? 0);
  return { allowed: count <= limit, count };
};

export const rateLimit = (route, limit) => async (c, next) => {
  const db = c.env?.METRICS;
  if (!db) return next();

  const ip = c.req.header("CF-Connecting-IP") || "unknown";
  let result;
  try {
    result = await hit(db, { route, ip, limit });
  } catch (err) {
    // Fail open: a counter outage must not take the conversor down.
    console.error("rate limit check failed:", err.message);
    return next();
  }
  if (!result.allowed) {
    c.header("Retry-After", "60");
    return c.json({ error: c.get("t")("rate_limited"), code: "rate_limited" }, 429);
  }
  return next();
};
