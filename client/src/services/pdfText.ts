/**
 * Opens a password-protected PDF in the browser, so the password never leaves
 * the visitor's device. Only the extracted text is sent to the server.
 *
 * pdf.js is loaded on demand (only when a protected PDF is converted) and pinned
 * to the version bundled in the server's unpdf, so the text matches what the
 * server would extract from the same file.
 */

export class PdfPasswordError extends Error {
  /** "password_required" when no password was given, "invalid_password" otherwise. */
  reason: "password_required" | "invalid_password";
  constructor(reason: "password_required" | "invalid_password") {
    super(reason);
    this.reason = reason;
  }
}

type PdfJs = typeof import("pdfjs-dist");
let pdfjsPromise: Promise<PdfJs> | null = null;

const loadPdfJs = (): Promise<PdfJs> => {
  pdfjsPromise ??= Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]).then(([pdfjs, worker]) => {
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    return pdfjs;
  });
  return pdfjsPromise;
};

/** Same joining rules as unpdf's extractText on the server (pages joined by "\n"). */
export async function extractPdfText(file: File, password: string): Promise<string> {
  const pdfjs = await loadPdfJs();
  let pdf;
  try {
    pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), password }).promise;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "PasswordException") {
      throw new PdfPasswordError(password ? "invalid_password" : "password_required");
    }
    throw err;
  }
  try {
    const pages: string[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const content = await (await pdf.getPage(n)).getTextContent();
      pages.push(
        content.items
          .filter((item) => "str" in item && item.str != null)
          .map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : "") : ""))
          .join(""),
      );
    }
    return pages.join("\n");
  } finally {
    await pdf.destroy();
  }
}

/** Text sent in place of the PDF; the server reads text/plain uploads directly. */
export const toTextFile = (text: string, originalName: string): File =>
  new File([text], originalName, { type: "text/plain" });
