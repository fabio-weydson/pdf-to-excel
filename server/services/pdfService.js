import { getDocumentProxy, extractText } from "unpdf";

/**
 * Extract raw text from a PDF buffer.
 */
export const extractTextFromPdf = async (data, password) =>
  (await extractPdf(data, password)).text;

/**
 * Extract raw text and the page count from a PDF buffer.
 */
export const extractPdf = async (data, password) => {
  try {
    const pdfData = data instanceof Uint8Array ? data : new Uint8Array(data);

    // 1. Load the PDF document using unpdf to handle environment differences safely (Cloudflare Workers)
    const pdfDocument = await getDocumentProxy(pdfData, {
      password: password
    });

    // 2. Pass the loaded document to unpdf for high-quality text extraction
    const result = await extractText(pdfDocument);

    const pages = pdfDocument.numPages ?? null;
    if (result && typeof result.text === "string") {
      return { text: result.text, pages };
    } else if (result && Array.isArray(result.text)) {
      return { text: result.text.join("\n"), pages };
    }

    return { text: "", pages };
  } catch (error) {
    if (
      error.name === "PasswordException" ||
      error.message?.includes("password")
    ) {
      if (!password) {
        throw new Error("PASSWORD_REQUIRED");
      } else {
        throw new Error("INVALID_PASSWORD");
      }
    }
    console.error(
      "Error extracting text from PDF. details:",
      error.name,
      error.message,
    );
    throw new Error(`Failed to parse PDF: ${error.message}`);
  }
};

/**
 * Lines that carry an amount but are not transactions: balances, totals,
 * minimum payment and limits. Anchored at the start of the description so a
 * merchant named "Total ..." still counts unless it matches a full phrase.
 */
const NON_TRANSACTION_RE = new RegExp(
  "^(?:" +
    [
      "saldo\\b",
      "sdo\\b",
      "subtotal\\b",
      "total\\s+(?:da fatura|desta fatura|geral|a pagar|parcial|nacional|internacional|dos lan[cç]amentos|de (?:cr[eé]ditos|d[eé]bitos|lan[cç]amentos|compras|pagamentos|despesas))\\b",
      "pagamento m[ií]nimo\\b",
      "limite\\b",
      // English statements.
      "(?:beginning|opening|ending|closing|previous|new|available|current|daily)\\s+balance\\b",
      "balance\\s+(?:forward|brought forward|carried forward)\\b",
      "total\\s+(?:deposits|withdrawals|fees|interest|credits|debits|purchases|payments)\\b",
      "minimum payment\\b",
      "credit limit\\b",
    ].join("|") +
    ")",
  "i",
);

const CURRENCY_CODES = { "R$": "BRL", "US$": "USD", $: "USD", "€": "EUR", "£": "GBP" };

/**
 * The statement's currency, from the symbols printed next to amounts. The most
 * frequent one wins; no symbol at all means a Brazilian statement (BRL).
 */
export const detectCurrency = (text) => {
  const counts = {};
  for (const [, symbol] of String(text ?? "").matchAll(/(R\$|US\$|\$|€|£)\s?-?\d/g)) {
    const code = CURRENCY_CODES[symbol];
    counts[code] = (counts[code] ?? 0) + 1;
  }
  const [best] = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return best ? best[0] : "BRL";
};

/** "PARC 02/10", "PARCELA 2 DE 10" or a trailing "02/10" become "2/10". */
export const detectInstallment = (description) => {
  const m =
    description.match(/\bparc(?:ela)?\.?\s*(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})\b/i) ||
    description.match(/\s(\d{1,2})\/(\d{1,2})$/);
  if (!m) return null;
  const [n, of] = [Number(m[1]), Number(m[2])];
  return n >= 1 && of >= 2 && n <= of ? `${n}/${of}` : null;
};

/**
 * Parse the extracted PDF text into an array of transaction objects.
 */
export const parseBankStatementStr = (text) => {
  if (typeof text !== "string") {
    console.error("parseBankStatementStr: Expected string, got", typeof text);
    return [];
  }
  // Never log the extracted text: it is the user's bank statement.

  const transactions = [];

  // Helper to clean and parse amount tokens. The regex below always captures two
  // decimal digits, so whichever separator comes last is the decimal one:
  // "1.234,56" (pt-BR) and "1,234.56" (en-US) both become 1234.56.
  // Debits come as "-12,50", "12,50-", "-$12.50", "$-12.50" or "($12.50)".
  const parseAmount = (amtStr) => {
    if (!amtStr) return NaN;
    const token = amtStr.trim();
    const isNeg = token.includes("-") || (token.startsWith("(") && token.endsWith(")"));
    let clean = token.replace(/[^\d.,]/g, "");
    const lastComma = clean.lastIndexOf(",");
    const lastDot = clean.lastIndexOf(".");
    if (lastComma > lastDot) {
      clean = clean.replace(/\./g, "").replace(",", ".");
    } else {
      clean = clean.replace(/,/g, "");
    }
    const val = parseFloat(clean);
    return isNeg ? -Math.abs(val) : val;
  };

  // Dates at the start of a line. Full dates first; credit card bills often print
  // "15/03" or "15 MAR" without the year, so those are accepted too.
  const dateRegex = new RegExp(
    "^(" +
      [
        "\\d{4}-\\d{2}-\\d{2}",
        "\\d{1,2}[\\/\\-.]\\d{1,2}[\\/\\-.]\\d{4}",
        "\\d{1,2}\\/\\d{1,2}\\/\\d{2}(?!\\d)",
        "\\d{1,2}\\s+[A-Za-z]{3,9}\\.?\\s+\\d{4}",
        "\\d{1,2}\\/\\d{1,2}(?![\\/\\d])",
        "\\d{1,2}\\s+(?:jan|janeiro|january|fev|fevereiro|feb|february|mar|mar[cç]o|march|abr|abril|apr|april|mai|maio|may|jun|junho|june|jul|julho|july|ago|agosto|aug|august|set|setembro|sep|sept|september|out|outubro|oct|october|nov|novembro|november|dez|dezembro|dec|december)\\.?(?=\\s)",
        // English statements print the month first: "Nov 07" or "Nov 7, 2026".
        "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+\\d{1,2}(?:,?\\s+\\d{4})?(?!\\d)",
      ].join("|") +
      ")",
    "i",
  );
  // An amount token: optional currency, sign before or after, or parentheses for
  // debits. "1234,56" without a thousands separator is read whole.
  const CURRENCY = "(?:R\\$|US\\$|\\$|€|£)";
  const NUMBER = "\\d+(?:[.,]\\d{3})*[.,]\\d{2}(?!\\d)";
  const amountRegex = new RegExp(
    `(\\(\\s*${CURRENCY}?\\s?${NUMBER}\\s*\\)|-?(?:${CURRENCY}\\s?)?-?${NUMBER}-?)`,
    "g",
  );

  const lines = text.split("\n");
  let previousLine = "";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      previousLine = "";
      continue;
    }
    // The date is its own column: take it off first, so "07.11.2026" is never
    // read as an amount and never ends up in the description.
    const dateMatchCurrent = line.match(dateRegex);
    const body = dateMatchCurrent ? line.slice(dateMatchCurrent[1].length) : line;
    const amountTokens = body.match(amountRegex);
    if (amountTokens) {
      // The first amount is the transaction; later ones are balance columns.
      const amount = parseAmount(amountTokens[0]);
      if (isNaN(amount)) {
        previousLine = line;
        continue;
      }
      let description = body;
      for (const token of amountTokens) description = description.replace(token, " ");
      description = description.replace(/\s+/g, " ").trim();
      // If description empty, try previous line
      if (!description && previousLine) description = previousLine.trim();
      // Find date: either in current line or previous line
      let date = "";
      if (dateMatchCurrent) {
        date = dateMatchCurrent[1];
      } else {
        const dateMatchPrev = previousLine.match(dateRegex);
        if (dateMatchPrev) date = dateMatchPrev[1];
      }
      if (!description) description = "Unknown Transaction";
      // Balances, totals and limits are not transactions.
      if (NON_TRANSACTION_RE.test(description)) {
        previousLine = line;
        continue;
      }
      const tx = { date, description, amount };
      const installment = detectInstallment(description);
      if (installment) tx.installment = installment;
      transactions.push(tx);
    }
    previousLine = line;
  }

  // Keep the same columns on every row when a bill has installments.
  if (transactions.some((t) => t.installment)) {
    for (const t of transactions) t.installment ??= "";
  }

  console.log("Parsed transactions count:", transactions.length);
  return transactions;
};
