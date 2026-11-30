import {
  extractTextFromPdf,
  parseBankStatementStr,
} from "../services/pdfService.js";
import {
  convertToCsv,
  convertToExcel,
  convertToOfx,
  convertToText,
} from "../services/conversionService.js";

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
    // 1. Upload input file to Supabase from backend
    const fileExt = file.name ? file.name.split(".").pop() : "pdf";
    const inputFileName = file.name || `file_${Date.now()}.pdf`;
    const inputFilePath = `uploads/${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;

    console.log("--- Uploading input file to Supabase from backend ---");
    const { error: uploadInputError } = await supabase.storage
      .from("bank-statements")
      .upload(inputFilePath, file, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadInputError) {
      console.error("Supabase input upload error:", uploadInputError);
      return c.json(
        {
          error: t("upload_error") || "Upload error",
          details: uploadInputError,
        },
        500,
      );
    }

    // 2. Parse PDF
    const arrayBuffer = await file.arrayBuffer();
    const pdfData = new Uint8Array(arrayBuffer);
    const text = await extractTextFromPdf(pdfData, password);
    const transactions = parseBankStatementStr(text);

    console.log("--- Transactions parsed ---");
    console.log("Transactions count:", transactions.length);

    if (transactions.length === 0) {
      return c.json(
        { error: t("no_transactions") || "No transactions found" },
        400,
      );
    }

    // 3. Convert
    let outputBuffer;
    let contentType;
    let extension;

    switch (format.toLowerCase()) {
      case "csv":
        outputBuffer = Buffer.from(convertToCsv(transactions));
        contentType = "text/csv";
        extension = "csv";
        break;
      case "xlsx":
        outputBuffer = convertToExcel(transactions);
        contentType =
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        extension = "xlsx";
        break;
      case "txt":
        outputBuffer = Buffer.from(convertToText(transactions));
        contentType = "text/plain";
        extension = "txt";
        break;
      case "ofx":
        outputBuffer = Buffer.from(convertToOfx(transactions));
        contentType = "application/x-ofx";
        extension = "ofx";
        break;
      default:
        return c.json({ error: t("invalid_format") }, 400);
    }

    // 4. Upload result to Supabase
    // Use the input file name for the output file
    const baseName = inputFileName.split(".")[0] || "file";
    const outputFilePath = `${userId || "anonymous"}/converted/${baseName}_${Date.now()}.${extension}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("bank-statements")
      .upload(outputFilePath, outputBuffer, {
        contentType: contentType,
        upsert: false,
      });

    if (uploadError) {
      console.error("Supabase upload error:", uploadError);
      return c.json(
        { error: t("upload_error") || "Upload error", details: uploadError },
        500,
      );
    }

    // 5. Get Signed URL
    console.log("Generating signed URL for:", outputFilePath);
    const { data: signedUrlData, error: urlError } = await supabase.storage
      .from("bank-statements")
      .createSignedUrl(outputFilePath, 60 * 60); // 1 hour

    if (urlError) {
      console.error(
        "Supabase URL error object:",
        JSON.stringify(urlError, null, 2),
      );
      return c.json(
        { error: t("url_error") || "URL error", details: urlError },
        500,
      );
    }

    console.log("Signed URL:", signedUrlData?.signedUrl);

    const baseUrl = new URL(c.req.url).origin;
    const apiKey =
      c.env?.API_SECRET ||
      (typeof process !== "undefined" ? process.env.API_SECRET : "");
    const proxiedUrl = `${baseUrl}/api/download?path=${encodeURIComponent(outputFilePath)}&apiKey=${apiKey}`;

    // Set auto-deletion time (e.g. 1 hour)
    const validUntil = Date.now() + 60 * 60 * 1000;

    return c.json({
      message: t("conversion_success") || "Conversion successful",
      downloadUrl: proxiedUrl,
      filePath: outputFilePath,
      validUntil: validUntil,
      transactionsCount: transactions.length,
      transactions: transactions,
    });
  } catch (error) {
    console.error("Conversion error:", error);
    if (error.message === 'PASSWORD_REQUIRED') {
      return c.json({ error: t("password_required_error") || "Password required" }, 401);
    }
    if (error.message === 'INVALID_PASSWORD') {
      return c.json({ error: t("incorrect_password_error") || "Incorrect password" }, 401);
    }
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
