/**
 * Anonymous conversion metrics, written to the D1 database bound as METRICS
 * (schema in db/metrics.sql). Only the technical result is recorded: outcome,
 * document type and bank guessed from the text, page and transaction counts.
 * The text itself, file names, amounts and descriptions are never stored.
 */

const BANKS = [
  ["nubank", /nu pagamentos|nubank/],
  ["itau", /ita[uú] unibanco|banco ita[uú]|\bita[uú]\b/],
  ["bradesco", /bradesco/],
  ["banco_do_brasil", /banco do brasil/],
  ["caixa", /caixa econ[oô]mica|\bcaixa\b/],
  ["santander", /santander/],
  ["inter", /banco inter\b|\binter&co|\binter\b/],
  ["c6", /\bc6\b|c6 bank/],
  ["btg", /\bbtg\b/],
  ["sicoob", /sicoob/],
  ["sicredi", /sicredi/],
  ["mercado_pago", /mercado ?pago/],
  ["picpay", /picpay/],
  ["pagbank", /pagbank|pagseguro/],
  ["neon", /\bneon\b/],
  ["xp", /\bxp investimentos\b|banco xp/],
  ["banrisul", /banrisul/],
  ["original", /banco original/],
  ["will_bank", /will ?bank/],
];

/** Document type and bank guessed from the extracted text (header first). */
export const classifyText = (text) => {
  const lower = String(text || "").toLowerCase();
  const docType = /fatura|cart[aã]o de cr[eé]dito|limite (total|dispon)|vencimento da fatura/.test(lower)
    ? "fatura"
    : /extrato|saldo (anterior|dispon|em conta)|conta corrente|conta de pagamento/.test(lower)
      ? "extrato"
      : "outro";
  const head = lower.slice(0, 2000);
  const bank =
    (BANKS.find(([, re]) => re.test(head)) || BANKS.find(([, re]) => re.test(lower)) || ["nao_identificado"])[0];
  return { docType, bank };
};

/**
 * Records one event without delaying the response. Silently does nothing where
 * the binding is missing (local Node server) or the insert fails.
 */
export const recordConversion = (c, event) => {
  const db = c.env?.METRICS;
  if (!db) return;
  const insert = db
    .prepare(
      "INSERT INTO conversion_events (outcome, doc_type, bank, pages, transactions, source, batch, format) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      event.outcome,
      event.docType ?? null,
      event.bank ?? null,
      event.pages ?? null,
      event.transactions ?? 0,
      event.source,
      event.batch ? 1 : 0,
      event.format ?? null,
    )
    .run()
    .catch((err) => console.error("metrics insert failed:", err.message));
  try {
    c.executionCtx.waitUntil(insert);
  } catch {
    // No ExecutionContext outside Workers; the promise still runs.
  }
};
