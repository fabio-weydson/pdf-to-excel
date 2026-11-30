import { useTranslation } from "react-i18next";

interface FaqItem {
  q: string;
  a: string;
}

/**
 * Visible FAQ for landing pages. Uses native <details>, so the answers are in the
 * prerendered HTML and need no JavaScript to open.
 */
export const Faq = ({ seoKey }: { seoKey: string }) => {
  const { t } = useTranslation();
  const items = t(`seo.${seoKey}.faq`, { returnObjects: true }) as FaqItem[] | string;

  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="w-full max-w-3xl mt-16" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="text-2xl font-bold text-gray-900 mb-6 text-center">
        {t("faq_heading")}
      </h2>
      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <details
            key={item.q}
            className="group bg-white border border-gray-100 rounded-xl px-5 py-4 shadow-sm"
          >
            <summary className="cursor-pointer font-semibold text-gray-900 list-none flex justify-between items-center gap-4">
              {item.q}
              <span className="text-blue-600 transition-transform group-open:rotate-45 text-xl leading-none">
                +
              </span>
            </summary>
            <p className="text-gray-600 mt-3 leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
};
