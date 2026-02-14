import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { apiService } from "../services/apiService";

interface DeletionControlProps {
  filePath: string;
  validUntil: number;
}

export const DeletionControl = ({
  filePath,
  validUntil,
}: DeletionControlProps) => {
  const { t } = useTranslation();
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleted, setShowDeleted] = useState(false);

  useEffect(() => {
    const updateTimer = () => {
      const now = Date.now();
      const diff = validUntil - now;

      if (diff <= 0) {
        setTimeLeft("00:00");
        // Optionally auto-trigger delete or just show expired
        return;
      }

      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setTimeLeft(
        `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`,
      );
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [validUntil]);

  const handleDelete = async () => {
    if (!filePath) return;

    setIsDeleting(true);
    setError(null);
    try {
      await apiService.deleteFile(filePath);
      setShowDeleted(true);
    } catch (err: any) {
      console.error(err);
      setError(t("delete_error") || "Error deleting file");
      setIsDeleting(false);
    }
  };

  return (
    <div className="mt-6 p-4 bg-orange-50 border border-orange-100 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
      {!showDeleted && (
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-100 rounded-full text-orange-600">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-orange-800">
              {t("auto_delete_in") || "Auto-delete in:"}{" "}
              <span className="font-bold font-mono">{timeLeft}</span>
            </p>
            <p className="text-xs text-orange-600">
              {t("file_will_be_removed") ||
                "File will be permanently removed from server"}
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        {showDeleted && (
          <span className="text-xs text-green-500 font-medium">
            {t("delete_success") || "File deleted"}
          </span>
        )}
        {error && (
          <span className="text-xs text-red-500 font-medium">{error}</span>
        )}
        {!showDeleted && (
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="px-4 py-2 bg-red-50 text-red-600 border border-red-100 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors flex items-center gap-2"
          >
            {isDeleting ? (
              <svg
                className="animate-spin h-4 w-4 text-red-600"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            ) : (
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            )}
            {t("delete_now") || "Delete Now"}
          </button>
        )}
      </div>
    </div>
  );
};
