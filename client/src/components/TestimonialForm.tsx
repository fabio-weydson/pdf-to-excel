import { useState } from "react";
import { useTranslation } from "react-i18next";

export const TestimonialForm = () => {
  const { t } = useTranslation();
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Simulate submission delay
    await new Promise((resolve) => setTimeout(resolve, 1500));

    setSubmitted(true);
    setIsSubmitting(false);
  };

  if (submitted) {
    return (
      <div className="bg-green-50 border border-green-100 rounded-2xl p-8 max-w-2xl mx-auto my-12 text-center animate-in fade-in zoom-in duration-300">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg
            className="w-8 h-8"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-green-900 mb-2">
          {t("feedback.thank_you_title")}
        </h3>
        <p className="text-green-700">{t("feedback.thank_you_message")}</p>
        <p className="mt-4 text-xs font-semibold text-green-600 uppercase tracking-widest">
          {t("feedback.queue_joined")}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl p-8 md:p-10 shadow-lg border border-gray-100 max-w-2xl mx-auto my-16">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold text-blue-900 mb-2">
          {t("feedback.title")}
        </h3>
        <p className="text-gray-600 text-sm">{t("feedback.description")}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label
              htmlFor="name"
              className="block text-xs font-bold text-gray-500 uppercase tracking-wider pl-1"
            >
              {t("feedback.name_label")}
            </label>
            <input
              type="text"
              id="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder-gray-400 text-sm"
              placeholder={t("feedback.name_placeholder")}
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="email"
              className="block text-xs font-bold text-gray-500 uppercase tracking-wider pl-1"
            >
              {t("feedback.email_label")}
            </label>
            <input
              type="email"
              id="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder-gray-400 text-sm"
              placeholder={t("feedback.email_placeholder")}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="feedback"
            className="block text-xs font-bold text-gray-500 uppercase tracking-wider pl-1"
          >
            {t("feedback.message_label")}
          </label>
          <textarea
            id="feedback"
            required
            rows={4}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder-gray-400 text-sm resize-none"
            placeholder={t("feedback.message_placeholder")}
          ></textarea>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-4 rounded-xl font-bold text-white shadow-lg shadow-blue-500/30 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 ${
              isSubmitting
                ? "bg-blue-400 cursor-not-allowed"
                : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            }`}
          >
            {isSubmitting ? (
              <>
                <svg
                  className="animate-spin h-5 w-5 text-white"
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
                {t("feedback.submitting")}
              </>
            ) : (
              <span>{t("feedback.submit_btn")}</span>
            )}
          </button>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          {t("feedback.privacy_note")}
        </p>
      </form>
    </div>
  );
};
