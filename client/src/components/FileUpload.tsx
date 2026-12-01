import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  apiService,
  BatchError,
  MAX_BATCH_FILES,
  type BatchFailureReason,
  type ConversionResult,
} from "../services/apiService";
import { extractPdfText, PdfPasswordError, toTextFile } from "../services/pdfText";

interface FileUploadProps {
  onConversionComplete: (result: ConversionResult) => void;
  onUploadStart: () => void;
  /** Output format selected when the page opens (e.g. "csv" on the CSV pages). */
  defaultFormat?: string;
}

interface Failure {
  id: string;
  name: string;
  reason: BatchFailureReason;
}

interface SelectedFile {
  id: string;
  file: File;
  encrypted: boolean;
  password: string;
}

const fileId = (f: File) => `${f.name}:${f.size}:${f.lastModified}`;

const checkIfEncrypted = (f: File): Promise<boolean> =>
  new Promise((resolve) => {
    const reader = new FileReader();
    // Basic check for /Encrypt in the PDF trailer, usually in the last 50KB.
    reader.onload = (e) => resolve(String(e.target?.result ?? "").includes("/Encrypt"));
    reader.onerror = () => resolve(false);
    reader.readAsText(f.slice(Math.max(0, f.size - 50000)));
  });

export const FileUpload = ({
  onConversionComplete,
  onUploadStart,
  defaultFormat = "xlsx",
}: FileUploadProps) => {
  const { t } = useTranslation();
  const [items, setItems] = useState<SelectedFile[]>([]);
  const [format, setFormat] = useState<string>(defaultFormat);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<Failure[]>([]);
  const [summary, setSummary] = useState<string | null>(null);

  const addFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setError(null);
    setFailed([]);
    setSummary(null);

    const pdfs = Array.from(list).filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"),
    );
    const known = new Set(items.map((i) => i.id));
    const fresh = pdfs.filter((f) => !known.has(fileId(f)));
    const room = MAX_BATCH_FILES - items.length;
    if (fresh.length > room) setError(t("batch.limit", { max: MAX_BATCH_FILES }));

    const added = await Promise.all(
      fresh.slice(0, Math.max(0, room)).map(async (file) => ({
        id: fileId(file),
        file,
        encrypted: await checkIfEncrypted(file),
        password: "",
      })),
    );
    setItems((prev) => [...prev, ...added].slice(0, MAX_BATCH_FILES));
  };

  const removeFile = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setFailed([]);
  };

  const setPassword = (id: string, password: string) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, password } : i)));

  /**
   * Protected PDFs are opened here, in the browser, with the password the user
   * typed; only their text goes to the server. Unprotected PDFs are uploaded as is.
   */
  const prepare = async () => {
    const ready: { item: SelectedFile; file: File }[] = [];
    const local: Failure[] = [];
    for (const item of items) {
      if (!item.encrypted) {
        ready.push({ item, file: item.file });
        continue;
      }
      try {
        const text = await extractPdfText(item.file, item.password);
        ready.push({ item, file: toTextFile(text, item.file.name) });
      } catch (err) {
        local.push({
          id: item.id,
          name: item.file.name,
          reason: err instanceof PdfPasswordError ? err.reason : "unreadable",
        });
      }
    }
    return { ready, local };
  };

  const handleUploadAndConvert = async () => {
    if (items.length === 0) {
      setError(t("error_missing_file"));
      return;
    }

    setUploading(true);
    setError(null);
    setFailed([]);
    setSummary(null);

    const { ready, local } = await prepare();
    const keepFailed = (list: Failure[]) => {
      setFailed(list);
      const ids = new Set(list.map((f) => f.id));
      setItems((prev) => prev.filter((i) => ids.has(i.id)));
    };

    if (ready.length === 0) {
      keepFailed(local);
      setUploading(false);
      return;
    }

    onUploadStart();
    const serverFailures = (list: { index: number; reason: BatchFailureReason }[] = []) =>
      list
        .map((f) => ready[f.index] && { id: ready[f.index].item.id, name: ready[f.index].item.file.name, reason: f.reason })
        .filter((f): f is Failure => Boolean(f));

    try {
      const result =
        ready.length === 1
          ? await apiService.convertFile(ready[0].file, format)
          : await apiService.convertBatch(ready.map(({ file }) => ({ file })), format);

      onConversionComplete(result);
      if (result.files || local.length > 0) {
        setSummary(t("batch.summary", { ok: result.files?.length ?? 1, total: items.length }));
      }
      // Keep only the files that failed, so the user can fix the password and retry.
      keepFailed([...local, ...serverFailures(result.failed)]);
    } catch (err: unknown) {
      console.error(err);
      const fromServer = err instanceof BatchError ? serverFailures(err.failed) : [];
      setFailed([...local, ...fromServer]);
      setError(err instanceof Error ? err.message : t("unexpected_error"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
      <div className="mb-6">
        <label className="block text-gray-700 text-sm font-bold mb-2">
          {t("upload_label")}
        </label>
        <div className="flex items-center justify-center w-full">
          <label
            className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
          >
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              <svg
                className="w-8 h-8 mb-4 text-gray-500"
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 20 16"
              >
                <path
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"
                />
              </svg>
              <p className="text-sm text-gray-500">
                <span className="font-semibold">{t("click_to_upload")}</span>{" "}
                {t("drag_and_drop")}
              </p>
              <p className="text-xs text-gray-500">{t("pdf_only")}</p>
            </div>
            <input
              type="file"
              className="hidden"
              accept=".pdf,application/pdf"
              multiple
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {items.length > 0 && (
          <div className="mt-3">
            <p className="text-sm font-semibold text-gray-700 mb-2">
              {t("batch.selected", { count: items.length })}
            </p>
            <ul className="flex flex-col gap-2">
              {items.map((item) => (
                <li key={item.id} className="text-sm border border-gray-100 rounded-lg p-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-green-700" data-hj-suppress data-clarity-mask="True">
                      {item.encrypted ? "🔒 " : ""}
                      {item.file.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFile(item.id)}
                      className="text-xs text-gray-500 hover:text-red-600 shrink-0"
                    >
                      {t("batch.remove")}
                    </button>
                  </div>
                  {item.encrypted && (
                    <input
                      type="password"
                      data-hj-suppress
                      data-clarity-mask="True"
                      value={item.password}
                      onChange={(e) => setPassword(item.id, e.target.value)}
                      placeholder={t("batch.password_for", { name: item.file.name })}
                      aria-label={t("batch.password_for", { name: item.file.name })}
                      className="mt-2 block w-full p-2 bg-white border border-amber-300 text-gray-900 text-sm rounded-lg focus:ring-amber-500 focus:border-amber-500"
                    />
                  )}
                </li>
              ))}
            </ul>
            {items.length > 1 && (
              <p className="mt-2 text-xs text-gray-500">{t("batch.hint")}</p>
            )}
          </div>
        )}

        <p className="mt-2 text-xs text-amber-600 font-medium">
          ⚠️{" "}
          {t("sensitive_data_warning") ||
            "Teste primeiro com um documento sem dados sensíveis."}
        </p>
      </div>

      <div className="mb-6">
        <label className="block text-gray-700 text-sm font-bold mb-2">
          {t("output_format_label")}
        </label>
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          className="block w-full p-2.5 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="xlsx">{t("format_xlsx")}</option>
          <option value="csv">{t("format_csv")}</option>
          <option value="txt">{t("format_txt")}</option>
          <option value="ofx">{t("format_ofx")}</option>
        </select>
      </div>

      {summary && <div className="mb-4 text-green-700 text-sm">{summary}</div>}

      {failed.length > 0 && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
          <p className="font-semibold mb-1">{t("batch.failed_title")}</p>
          <ul className="list-disc pl-5">
            {failed.map((f) => (
              <li key={f.id}>
                {f.name}: {t(`batch.reason.${f.reason}`)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <div className="mb-4 text-red-500 text-sm">{error}</div>}

      <button
        onClick={handleUploadAndConvert}
        disabled={uploading || items.length === 0}
        className={`w-full text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 mr-2 mb-2 focus:outline-none ${uploading ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        {uploading ? t("processing") : t("convert_button")}
      </button>
    </div>
  );
};
