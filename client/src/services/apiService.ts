import axios from "axios";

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
}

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
};
