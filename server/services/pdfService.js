import { getDocumentProxy, extractText } from "unpdf";

/**
 * Extract raw text from a PDF buffer.
 */
export const extractTextFromPdf = async (data, password) => {
  try {
    const pdfData = data instanceof Uint8Array ? data : new Uint8Array(data);

    // 1. Load the PDF document using unpdf to handle environment differences safely (Cloudflare Workers)
    const pdfDocument = await getDocumentProxy(pdfData, {
      password: password
    });

    // 2. Pass the loaded document to unpdf for high-quality text extraction
    const result = await extractText(pdfDocument);

    if (result && typeof result.text === "string") {
      return result.text;
    } else if (result && Array.isArray(result.text)) {
      return result.text.join("\n");
    }

    return "";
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
 * Parse the extracted PDF text into an array of transaction objects.
 */
export const parseBankStatementStr = (text) => {
  if (typeof text !== "string") {
    console.error("parseBankStatementStr: Expected string, got", typeof text);
    return [];
  }
  // Never log the extracted text: it is the user's bank statement.

  const transactions = [];

  // Helper to clean and parse amount strings. The regex below always captures two
  // decimal digits, so whichever separator comes last is the decimal one:
  // "1.234,56" (pt-BR) and "1,234.56" (en-US) both become 1234.56.
  const parseAmount = (amtStr) => {
    if (!amtStr) return NaN;
    let clean = amtStr.replace(/[R$€\s]/g, "");
    const isNeg = clean.startsWith("-") || clean.endsWith("-");
    clean = clean.replace(/-/g, "");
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

  const dateRegex =
    /^(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/;
  // Optional trailing "-" covers statements that print debits as "9,90-".
  const amountRegex = /(-?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})-?)/;

  const lines = text.split("\n");
  let previousLine = "";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      previousLine = "";
      continue;
    }
    const amountMatch = line.match(amountRegex);
    if (amountMatch) {
      const amountStr = amountMatch[1];
      const amount = parseAmount(amountStr);
      if (isNaN(amount)) {
        previousLine = line;
        continue;
      }
      // Determine description by removing amount
      let description = line.replace(amountStr, "").trim();
      // If description empty, try previous line
      if (!description && previousLine) description = previousLine.trim();
      // Find date: either in current line or previous line
      let date = "";
      const dateMatchCurrent = line.match(dateRegex);
      if (dateMatchCurrent) {
        date = dateMatchCurrent[1];
        // The date is its own column; keep it out of the description.
        description = description.replace(dateRegex, "").trim() || description;
      } else {
        const dateMatchPrev = previousLine.match(dateRegex);
        if (dateMatchPrev) date = dateMatchPrev[1];
      }
      if (!description) description = "Unknown Transaction";
      transactions.push({ date, description, amount });
    }
    previousLine = line;
  }

  console.log("Parsed transactions count:", transactions.length);
  return transactions;
};
