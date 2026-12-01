import { useState } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";
import { apiService } from "../services/apiService";

type Status = "idle" | "submitting" | "done" | "error";

/** E-mail waitlist for the expense analyzer. Consent is required (LGPD). */
export const WaitlistForm = () => {
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [errorKey, setErrorKey] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setErrorKey("");
    try {
      await apiService.joinWaitlist({
        email: email.trim(),
        lang: i18n.language.startsWith("en") ? "en" : "pt-BR",
        consent,
      });
      setStatus("done");
    } catch (err) {
      const code = axios.isAxiosError(err) ? err.response?.data?.error : undefined;
      setErrorKey(
        code === "invalid_email"
          ? "waitlist.error_email"
          : code === "consent_required"
            ? "waitlist.error_consent"
            : code === "rate_limited"
              ? "waitlist.error_rate_limited"
              : "waitlist.error_generic",
      );
      setStatus("error");
    }
  };

  if (status === "done") {
    return (
      <p className="mt-8 p-4 rounded-xl bg-emerald-50 text-emerald-800 font-semibold text-center">
        {t("waitlist.success")}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3 max-w-md mx-auto text-left">
      <label htmlFor="waitlist-email" className="text-sm font-bold text-gray-800">
        {t("waitlist.label")}
      </label>
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          id="waitlist-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("waitlist.placeholder")}
          className="flex-1 px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <button
          type="submit"
          disabled={status === "submitting"}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold disabled:opacity-60 hover:opacity-90 transition-opacity"
        >
          {status === "submitting" ? t("waitlist.submitting") : t("waitlist.button")}
        </button>
      </div>
      <label className="flex items-start gap-2 text-xs text-gray-600">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5"
        />
        <span>{t("waitlist.consent")}</span>
      </label>
      <p className="text-xs text-gray-500">{t("waitlist.benefit")}</p>
      {status === "error" && (
        <p role="alert" className="text-sm text-red-600">
          {t(errorKey)}
        </p>
      )}
    </form>
  );
};
