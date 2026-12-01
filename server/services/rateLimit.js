/**
 * Per-IP rate limit for public endpoints, using the Cloudflare Workers Rate
 * Limiting binding named in wrangler.toml. Each route gets its own binding, so
 * limits are independent. Without the binding (local Node server) requests pass.
 */
export const rateLimit = (bindingName) => async (c, next) => {
  const limiter = c.env?.[bindingName];
  // TEMP DIAGNOSTIC (remove after investigation)
  c.header("X-RL-Binding", limiter ? "yes" : "no");
  c.header("X-RL-Env", c.env ? Object.keys(c.env).filter((k) => k.endsWith("LIMITER")).join(",") || "none" : "no-env");
  if (!limiter) return next();

  const ip = c.req.header("CF-Connecting-IP") || "unknown";
  const { success } = await limiter.limit({ key: ip });
  c.header("X-RL-Success", String(success));
  if (!success) {
    c.header("Retry-After", "60");
    return c.json(
      { error: c.get("t")("rate_limited"), code: "rate_limited" },
      429,
    );
  }
  return next();
};
