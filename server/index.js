import { Hono } from "hono";
import { cors } from "hono/cors";
import { createClient } from "@supabase/supabase-js";
import i18next from "i18next";

import ptBRTranslations from "./locales/pt-BR/translation.json" with { type: "json" };
import enTranslations from "./locales/en/translation.json" with { type: "json" };

import converterRoutes from "./routes/converterRoutes.js";
import nfceRoutes from "./routes/nfceRoutes.js";
import { deleteExpiredFiles } from "./services/cleanupService.js";

// Load environment variables for local Node.js development
if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
  try {
    const dotenv = await import("dotenv");
    dotenv.config();
  } catch (e) {
    // dotenv might not be available in Worker environment even in dev
  }
}

const app = new Hono();

// i18n initialization
i18next.init({
  fallbackLng: "pt-BR",
  preload: ["pt-BR", "en"],
  resources: {
    "pt-BR": { translation: ptBRTranslations },
    en: { translation: enTranslations },
  },
});

// Security: Restrict CORS
app.use(
  "*",
  cors({
    origin: (origin) => {
      const allowed = [
        "https://www.meugasto.app.br",
        "https://meugasto.app.br",
        "http://localhost:5173",
        "http://localhost:3000",
        "http://localhost:3001",
      ];
      if (allowed.includes(origin) || !origin) return origin; // !origin allows tools like curl/postman if needed, but we'll check API Key
      return null;
    },
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "X-API-Key", "Accept-Language"],
    maxAge: 86400,
  }),
);

// Request Logger
app.use("*", async (c, next) => {
  console.log(`[${new Date().toISOString()}] ${c.req.method} ${c.req.url}`);
  await next();
});

// Request Logger
app.use("*", async (c, next) => {
  console.log(`[${new Date().toISOString()}] ${c.req.method} ${c.req.url}`);
  await next();
});

// Basic In-Memory Rate Limiter (Note: In Workers, this is per-instance)
const rateLimitMap = new Map();
const RATE_LIMIT = 20; // 20 requests
const WINDOW_MS = 60 * 1000; // per 1 minute

app.use("*", async (c, next) => {
  const ip = c.req.header("cf-connecting-ip") || "anon";
  const now = Date.now();
  const userData = rateLimitMap.get(ip) || { count: 0, start: now };

  if (now - userData.start > WINDOW_MS) {
    userData.count = 1;
    userData.start = now;
  } else {
    userData.count++;
  }

  rateLimitMap.set(ip, userData);

  if (userData.count > RATE_LIMIT) {
    return c.json(
      {
        error: "Too many requests",
        message: "Rate limit exceeded. Try again in a minute.",
      },
      429,
    );
  }

  return await next();
});

// API Key Validation
app.use("/api/*", async (c, next) => {
  const apiKey = c.req.header("X-API-Key") || c.req.query("apiKey");
  const validApiKey =
    c.env?.API_SECRET ||
    (typeof process !== "undefined" ? process.env.API_SECRET : undefined);

  if (!validApiKey) {
    console.warn("API_SECRET not configured");
    return await next(); // Allow if not configured yet to prevent breaking changes, but warn
  }

  if (apiKey !== validApiKey) {
    return c.json({ error: "Unauthorized", message: "Invalid API Key" }, 401);
  }

  return await next();
});

// Context Setup
app.use("*", async (c, next) => {
  const lang = c.req.header("accept-language")?.split(",")[0] || "pt-BR";
  c.set("t", (key, options) => i18next.t(key, { ...options, lng: lang }));

  const supabaseUrl =
    c.env?.SUPABASE_URL ||
    (typeof process !== "undefined" ? process.env.SUPABASE_URL : undefined);
  const supabaseKey =
    c.env?.SUPABASE_KEY ||
    (typeof process !== "undefined" ? process.env.SUPABASE_KEY : undefined);

  if (supabaseUrl && supabaseKey) {
    c.set("supabase", createClient(supabaseUrl, supabaseKey));
  }

  return await next();
});

app.get("/", (c) => c.text("PDF Bank Statement Converter API"));

app.onError((err, c) => {
  console.error("Hono Error:", err);
  return c.json({ error: "Internal Server Error", message: err.message }, 500);
});

app.route("/api", converterRoutes);
app.route("/api", nfceRoutes);

/**
 * Cron trigger (wrangler.toml [triggers]): removes converted files older than 1 hour.
 */
async function scheduled(_event, env, ctx) {
  if (!env.SUPABASE_URL || !env.SUPABASE_KEY) {
    console.error("cleanup skipped: Supabase not configured");
    return;
  }
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_KEY);
  ctx.waitUntil(
    deleteExpiredFiles(supabase)
      .then((count) => console.log(`cleanup: removed ${count} expired file(s)`))
      .catch((err) => console.error("cleanup failed:", err.message)),
  );
  // Rate-limit counters older than 1 hour are no longer needed.
  if (env.METRICS) {
    const staleBefore = Math.floor(Date.now() / 1000 / 60) - 60;
    ctx.waitUntil(
      env.METRICS.prepare("DELETE FROM rate_limits WHERE window_start < ?1").bind(staleBefore).run()
        .catch((err) => console.error("rate limit prune failed:", err.message)),
    );
  }
}

// `fetch` keeps entry-node.js (app.fetch) and the Worker runtime working;
// `scheduled` is only invoked by Workers cron triggers.
export default { fetch: app.fetch, scheduled };
