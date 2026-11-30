/**
 * Per-IP rate limit for public endpoints, using the Cloudflare Workers Rate
 * Limiting binding named in wrangler.toml. Each route gets its own binding, so
 * limits are independent. Without the binding (local Node server) requests pass.
 */
export const rateLimit = (bindingName) => async (c, next) => {
  const limiter = c.env?.[bindingName];
  if (!limiter) return next();

  const ip = c.req.header("CF-Connecting-IP") || "unknown";
  const { success } = await limiter.limit({ key: ip });
  if (!success) {
    c.header("Retry-After", "60");
    return c.json(
      { error: c.get("t")("rate_limited"), code: "rate_limited" },
      429,
    );
  }
  return next();
};
