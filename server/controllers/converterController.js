import { detectCurrency, extractPdf, parseBankStatementStr } from "../services/pdfService.js";
import { classifyText, recordConversion } from "../services/metricsService.js";
import {
  convertToCsv,
  convertBatchToExcel,
  convertToExcel,
  convertToOfx,
  convertToText,
} from "../services/conversionService.js";

const BUCKET = "bank-statements";
export const MAX_BATCH_FILES = 10;
const MAX_BATCH_BYTES = 30 * 1024 * 1024;

const CONTENT_TYPES = {
  csv: "text/csv",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
  ofx: "application/x-ofx",
};

/**
 * Builds the output file. With `groups` (batch), rows carry their source file:
 * a "file" column in CSV/TXT, one sheet per file plus "Todos" in XLSX.
 * `locale` picks the CSV separators; `currency` (ISO code) labels the OFX.
 * Returns null for an unknown format.
 */
export const renderOutput = (format, transactions, { groups, locale, currency } = {}) => {
  const extension = String(format || "").toLowerCase();
  if (!CONTENT_TYPES[extension]) return null;
  const rows = groups
    ? groups.flatMap((g) => g.transactions.map((t) => ({ file: g.name, ...t })))
    : transactions;
  let buffer;
  switch (extension) {
    case "csv":
      buffer = Buffer.from(convertToCsv(rows, { locale }));
      break;
    case "xlsx":
      buffer = groups ? convertBatchToExcel(groups) : convertToExcel(rows);
      break;
    case "txt":
      buffer = Buffer.from(
        groups
          ? rows.map((t) => `${t.file}\t${t.date}\t${t.description}\t${t.amount}`).join("\n")
          : convertToText(rows),
      );
      break;
    case "ofx":
      buffer = Buffer.from(convertToOfx(transactions, undefined, { currency }));
      break;
  }
  return { buffer, extension, contentType: CONTENT_TYPES[extension] };
};

/** Stores the converted file (deleted by the hourly cleanup) and builds the download link. */
const storeOutput = async (c, supabase, baseName, output, userId = "anonymous") => {
  const safeBase = String(baseName).split(".")[0].replace(/[^\w.-]+/g, "_") || "file";
  const outputFilePath = `${userId || "anonymous"}/converted/${safeBase}_${Date.now()}.${output.extension}`;
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(outputFilePath, output.buffer, { contentType: output.contentType, upsert: false });
  if (uploadError) {
    console.error("Supabase upload error:", uploadError);
    throw Object.assign(new Error("UPLOAD_ERROR"), { details: uploadError });
  }
  const baseUrl = new URL(c.req.url).origin;
  const apiKey =
    c.env?.API_SECRET || (typeof process !== "undefined" ? process.env.API_SECRET : "");
  return {
    downloadUrl: `${baseUrl}/api/download?path=${encodeURIComponent(outputFilePath)}&apiKey=${apiKey}`,
    filePath: outputFilePath,
    validUntil: Date.now() + 60 * 60 * 1000,
  };
};

/**
 * Reads one upload in memory and returns { transactions, meta }. On failure it
 * throws PASSWORD_REQUIRED / INVALID_PASSWORD / NO_TRANSACTIONS with `meta`
 * attached. A text/plain upload is text the browser already extracted from a
 * password-protected PDF (client/src/services/pdfText.ts), so the password never
 * reaches the server. `meta` only holds anonymous facts for the metrics.
 */
const parsePdf = async (file, password) => {
  const fromBrowser = String(file.type || "").startsWith("text/plain");
  const meta = { source: fromBrowser ? "browser_text" : "pdf", pages: null };
  let text;
  try {
    if (fromBrowser) {
      text = await file.text();
    } else {
      const pdf = await extractPdf(new Uint8Array(await file.arrayBuffer()), password || undefined);
      text = pdf.text;
      meta.pages = pdf.pages;
    }
  } catch (error) {
    error.meta = meta;
    throw error;
  }
  Object.assign(meta, classifyText(text));
  const transactions = parseBankStatementStr(text);
  if (transactions.length === 0) throw Object.assign(new Error("NO_TRANSACTIONS"), { meta });
  return { transactions, meta, currency: detectCurrency(text) };
};

const outcomeOf = (error) =>
  ({ PASSWORD_REQUIRED: "password_required", INVALID_PASSWORD: "invalid_password", NO_TRANSACTIONS: "no_transactions" })[
    error?.message
  ] ?? "unreadable";

export const convertFile = async (c) => {
  const body = await c.req.parseBody();
  const file = body["file"]; // Should be a File/Blob object
  const format = body["format"];
  const password = body["password"];
  const userId = body["userId"] || "anonymous";

  const t = c.get("t");
  const supabase = c.get("supabase");

  if (!supabase) {
    return c.json({ error: "Supabase client not initialized" }, 500);
  }

  if (!file || !format) {
    return c.json(
      { error: t("missing_params") || "File or format missing" },
      400,
    );
  }

  try {
    // The original PDF is never stored: it is parsed in memory and discarded.
    const inputFileName = file.name || `file_${Date.now()}.pdf`;
    const { transactions, meta, currency } = await parsePdf(file, password);
    console.log("Transactions count:", transactions.length);
    recordConversion(c, { ...meta, outcome: "ok", transactions: transactions.length, format });

    const output = renderOutput(format, transactions, { locale: body["locale"], currency });
    if (!output) return c.json({ error: t("invalid_format") }, 400);

    const stored = await storeOutput(c, supabase, inputFileName, output, userId);
    return c.json({
      message: t("conversion_success") || "Conversion successful",
      ...stored,
      transactionsCount: transactions.length,
      transactions,
    });
  } catch (error) {
    console.error("Conversion error:", error.message);
    if (error.message !== "UPLOAD_ERROR") {
      recordConversion(c, { source: "pdf", ...error.meta, outcome: outcomeOf(error), format });
    }
    if (error.message === "NO_TRANSACTIONS") {
      return c.json({ error: t("no_transactions") || "No transactions found" }, 400);
    }
    if (error.message === "PASSWORD_REQUIRED") {
      return c.json({ error: t("password_required_error") || "Password required" }, 401);
    }
    if (error.message === "INVALID_PASSWORD") {
      return c.json({ error: t("incorrect_password_error") || "Incorrect password" }, 401);
    }
    if (error.message === "UPLOAD_ERROR") {
      return c.json({ error: t("upload_error") || "Upload error" }, 500);
    }
    return c.json({ error: t("internal_error"), details: error.message }, 500);
  }
};

const FAILURE_REASONS = {
  PASSWORD_REQUIRED: "password_required",
  INVALID_PASSWORD: "invalid_password",
  NO_TRANSACTIONS: "no_transactions",
};

/**
 * Several PDFs in one request ("files" repeated, "passwords" as a JSON array in
 * the same order). Files that fail are reported in `failed` with a reason code;
 * the rest are combined into one output file.
 */
export const convertBatch = async (c) => {
  const t = c.get("t");
  const supabase = c.get("supabase");
  if (!supabase) return c.json({ error: "Supabase client not initialized" }, 500);

  const body = await c.req.parseBody({ all: true });
  const files = [].concat(body["files"] ?? []).filter((f) => f && typeof f.arrayBuffer === "function");
  const format = [].concat(body["format"] ?? [])[0];
  let passwords = [];
  try {
    passwords = JSON.parse([].concat(body["passwords"] ?? ["[]"])[0] || "[]");
  } catch {
    passwords = [];
  }

  if (files.length === 0 || !format) {
    return c.json({ error: t("missing_params") || "File or format missing" }, 400);
  }
  if (files.length > MAX_BATCH_FILES) {
    return c.json({ error: t("batch_too_many", { max: MAX_BATCH_FILES }), code: "too_many_files" }, 400);
  }
  if (files.reduce((sum, f) => sum + (f.size || 0), 0) > MAX_BATCH_BYTES) {
    return c.json({ error: t("batch_too_large"), code: "too_large" }, 400);
  }
  if (!CONTENT_TYPES[String(format).toLowerCase()]) {
    return c.json({ error: t("invalid_format") }, 400);
  }

  const groups = [];
  const failed = [];
  for (const [i, file] of files.entries()) {
    const name = file.name || `arquivo_${i + 1}.pdf`;
    try {
      const { transactions, meta, currency } = await parsePdf(file, passwords[i]);
      groups.push({ name, transactions, currency });
      recordConversion(c, { ...meta, outcome: "ok", transactions: transactions.length, batch: true, format });
    } catch (error) {
      failed.push({ name, index: i, reason: FAILURE_REASONS[error.message] ?? "unreadable" });
      recordConversion(c, { source: "pdf", ...error.meta, outcome: outcomeOf(error), batch: true, format });
    }
  }

  if (groups.length === 0) {
    return c.json({ error: t("batch_all_failed"), code: "all_failed", failed }, 400);
  }

  try {
    const transactions = groups.flatMap((g) => g.transactions.map((tx) => ({ file: g.name, ...tx })));
    // One currency for the OFX: the files' own when they agree, else BRL.
    const currencies = new Set(groups.map((g) => g.currency));
    const currency = currencies.size === 1 ? [...currencies][0] : "BRL";
    const output = renderOutput(format, transactions, {
      groups,
      locale: [].concat(body["locale"] ?? [])[0],
      currency,
    });
    const stored = await storeOutput(c, supabase, `lote_${groups.length}_arquivos`, output);
    return c.json({
      message: t("conversion_success") || "Conversion successful",
      ...stored,
      transactionsCount: transactions.length,
      transactions,
      files: groups.map((g) => ({ name: g.name, count: g.transactions.length })),
      failed,
    });
  } catch (error) {
    console.error("Batch conversion error:", error.message);
    return c.json({ error: t("internal_error"), details: error.message }, 500);
  }
};

export const proxyDownload = async (c) => {
  const path = c.req.query("path");
  const supabase = c.get("supabase");

  if (!path || !supabase) {
    return c.json({ error: "Missing path or client" }, 400);
  }

  try {
    const { data, error } = await supabase.storage
      .from("bank-statements")
      .download(path);

    if (error || !data) {
      console.error("Proxy download error:", error);
      return c.json({ error: "File not found" }, 404);
    }

    const fileName = path.split("/").pop();

    return new Response(data, {
      headers: {
        "Content-Type": data.type || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (err) {
    console.error("Download proxy internal error:", err);
    return c.json({ error: "Internal server error" }, 500);
  }
};

export const deleteFile = async (c) => {
  const t = c.get("t");
  const supabase = c.get("supabase");

  let path;
  try {
    // Attempt to parse JSON body first, fallback to form data if needed (though client sends JSON)
    const contentType = c.req.header("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await c.req.json();
      path = body["path"];
    } else {
      const body = await c.req.parseBody();
      path = body["path"];
    }
  } catch (e) {
    console.error("Error parsing body:", e);
    return c.json(
      { error: t("invalid_request") || "Invalid request body" },
      400,
    );
  }

  if (!path || !supabase) {
    return c.json(
      { error: t("missing_params") || "Path or client missing" },
      400,
    );
  }

  try {
    console.log(`Attempting to delete file: ${path}`);
    const { data, error } = await supabase.storage
      .from("bank-statements")
      .remove([path]);

    if (error) {
      console.error("Delete error from Supabase:", error);
      return c.json({ error: t("delete_error") || "Error deleting file" }, 500);
    }

    // Check if file was actually deleted? Supabase remove returns array of deleted files if successful
    if (data && data.length === 0) {
      console.warn(
        "Supabase returned empty deletion list. File might not exist or path is wrong.",
      );
      // We still return success as idempotent operation, or user might find it confusing
    }

    return c.json({
      message: t("file_deleted") || "File deleted successfully",
    });
  } catch (err) {
    console.error("Delete internal error:", err);
    return c.json(
      { error: t("internal_error") || "Internal server error" },
      500,
    );
  }
};
