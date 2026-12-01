import axios from "axios";
import i18n from "../i18n";

const getApiBaseUrl = (): string => {
  const rawUrl = (import.meta.env.VITE_API_URL || "http://localhost:3001/api").trim();
  const cleanUrl = rawUrl.endsWith("/") ? rawUrl.slice(0, -1) : rawUrl;
  return cleanUrl.endsWith("/api") ? cleanUrl : `${cleanUrl}/api`;
};

const API_URL = getApiBaseUrl();
const API_SECRET = import.meta.env.VITE_API_SECRET;

export interface FeedbackData {
  name: string;
  email: string;
  message: string;
  rating?: number | null;
}

export interface ConversionResult {
  transactions: any[];
  transactionsCount: number;
  downloadUrl: string;
  filePath: string;
  validUntil: number;
  /** Batch only: files combined into the output. */
  files?: { name: string; count: number }[];
  /** Batch only: files that could not be converted. */
  failed?: BatchFailure[];
}

export type BatchFailureReason =
  | "password_required"
  | "invalid_password"
  | "no_transactions"
  | "unreadable";

export interface BatchFailure {
  name: string;
  index: number;
  reason: BatchFailureReason;
}

/** Error thrown by convertBatch; `failed` lists the files that failed, if any. */
export class BatchError extends Error {
  failed: BatchFailure[];
  constructor(message: string, failed: BatchFailure[] = []) {
    super(message);
    this.failed = failed;
  }
}

export const MAX_BATCH_FILES = 10;

export const apiService = {
  /**
   * Sends a request to the backend to convert a file
   * @param file The file object to convert
   * @param format The desired output format (xlsx, csv, txt)
   * @returns The conversion results
   */
  async convertFile(
    file: File,
    format: string,
    password?: string,
  ): Promise<ConversionResult> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("format", format);
    // Site language: picks the CSV separators (";" and decimal comma in Portuguese).
    formData.append("locale", i18n.language);
    if (password) {
      formData.append("password", password);
    }

    try {
      const response = await axios.post(`${API_URL}/convert`, formData, {
        headers: {
          "X-API-Key": API_SECRET,
          "Content-Type": "multipart/form-data",
        },
      });

      return response.data;
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw error;
    }
  },

  /**
   * Converts several PDFs into one combined output file.
   * Passwords are matched to files by position.
   */
  async convertBatch(
    items: { file: File; password?: string }[],
    format: string,
  ): Promise<ConversionResult> {
    const formData = new FormData();
    for (const { file } of items) formData.append("files", file);
    formData.append("format", format);
    formData.append("locale", i18n.language);
    formData.append("passwords", JSON.stringify(items.map((i) => i.password ?? "")));

    try {
      const response = await axios.post(`${API_URL}/convert-batch`, formData, {
        headers: {
          "X-API-Key": API_SECRET,
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new BatchError(error.response.data.error, error.response.data.failed ?? []);
      }
      throw error;
    }
  },

  /**
   * Deletes a file from the server
   * @param path The path of the file to delete
   */
  async deleteFile(path: string): Promise<void> {
    await axios.post(
      `${API_URL}/delete`,
      { path },
      {
        headers: {
          "X-API-Key": API_SECRET,
          "Content-Type": "application/json",
        },
      },
    );
  },

  /**
   * Submits feedback to the server
   * @param data The feedback data
   */
  async submitFeedback(data: FeedbackData): Promise<void> {
    await axios.post(`${API_URL}/feedback`, data, {
      headers: {
        "X-API-Key": API_SECRET,
        "Content-Type": "application/json",
      },
    });
  },

  async joinWaitlist(data: { email: string; lang: string; consent: boolean }): Promise<void> {
    await axios.post(`${API_URL}/waitlist`, data, {
      headers: {
        "X-API-Key": API_SECRET,
        "Content-Type": "application/json",
      },
    });
  },
};
