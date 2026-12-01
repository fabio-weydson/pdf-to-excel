-- Cloudflare D1 database "meugasto-metrics" (binding METRICS in wrangler.toml).
-- One row per converted (or failed) document. Never store file names, text,
-- amounts or descriptions: only the technical result of the conversion.
-- Apply: npx wrangler d1 execute meugasto-metrics --remote --file=db/metrics.sql
-- conversion_events and rate_limits are anonymous. The waitlist table at the end holds e-mails.
CREATE TABLE IF NOT EXISTS conversion_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  outcome TEXT NOT NULL,          -- ok | no_transactions | password_required | invalid_password | unreadable
  doc_type TEXT,                  -- fatura | extrato | outro (NULL when the file could not be read)
  bank TEXT,                      -- bank guessed from the text, or "nao_identificado"
  pages INTEGER,                  -- NULL for text sent by the browser (protected PDFs)
  transactions INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL,           -- pdf | browser_text
  batch INTEGER NOT NULL DEFAULT 0,
  format TEXT
);
CREATE INDEX IF NOT EXISTS idx_conversion_events_created_at ON conversion_events (created_at);

-- Per-IP fixed-window counters for public endpoints (services/rateLimit.js).
-- key = "<route>:<ip>", window_start = minute index since epoch.
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);

-- Waitlist for /analisador-de-gastos. This table holds personal data (e-mail),
-- unlike the anonymous metrics above. Only people who tick the consent box are
-- stored. Rows are deleted on request or when the feature launches.
CREATE TABLE IF NOT EXISTS waitlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  lang TEXT,                      -- pt-BR | en
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
