import { useState, useEffect } from "react";
import {
  useLocation,
  Routes,
  Route,
  Link,
  useNavigate,
} from "react-router-dom";
import { FileUpload } from "./components/FileUpload";
import { CookieBanner } from "./components/CookieBanner";
import { DeletionControl } from "./components/DeletionControl";
import { LgpdBadge } from "./components/LgpdBadge";
import { Faq } from "./components/Faq";
import { RelatedLinks } from "./components/RelatedLinks";
import { WaitlistForm } from "./components/WaitlistForm";
import { TestimonialForm } from "./components/TestimonialForm";
import { FeedbackWidget } from "./components/FeedbackWidget";
import { NFCeConverterPage } from "./pages/NFCeConverterPage";
import "./i18n";
import { useTranslation } from "react-i18next";
import { findSeoRoute, localizedPath, switchLanguagePath } from "./seo/routes";
import { applyHead, buildHead } from "./seo/head";

const LANDING_SLUGS = [
  "extrato-para-excel",
  "extrato-para-csv",
  "fatura-de-cartao-pdf-para-excel",
  "fatura-de-cartao-pdf-para-csv",
  "fatura-de-cartao-pdf-para-txt",
  "pdf-para-excel",
  "pdf-para-csv",
  "pdf-to-excel",
  "pdf-to-csv",
  "pdf-com-senha",
  "pdf-with-password",
  "extrato-nubank-para-excel",
  "extrato-itau-para-excel",
  "extrato-bradesco-para-excel",
  "extrato-banco-do-brasil-para-excel",
  "fatura-santander-pdf-para-excel",
  "fatura-bradesco-pdf-para-excel",
  "fatura-itau-pdf-para-excel",
  "extrato-santander-para-excel",
  "extrato-wise-para-excel",
  "extrato-caixa-para-excel",
];

// Component to handle language synchronization from URL
function LanguageHandler() {
  const location = useLocation();
  const { i18n } = useTranslation();

  useEffect(() => {
    const isEnglish = location.pathname.startsWith("/en");
    const targetLng = isEnglish ? "en" : "pt-BR";

    if (i18n.language !== targetLng) {
      i18n.changeLanguage(targetLng);
    }
  }, [location.pathname, i18n]);

  return null;
}

function MainLayout() {
  const { t, i18n } = useTranslation();
  const [lastResult, setLastResult] = useState<any>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const isEnglish = i18n.language === "en";

  const seoKey = findSeoRoute(location.pathname)?.seoKey ?? "default";

  useEffect(() => {
    applyHead(buildHead(location.pathname, i18n.t.bind(i18n)));
  }, [location.pathname, i18n, i18n.language]);

  const changeLanguage = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLng = e.target.value === "en" ? "en" : "pt-BR";
    navigate(switchLanguagePath(location.pathname, newLng));
  };

  const handleUploadStart = () => {
    setLastResult(null);
  };

  const l = (path: string) => localizedPath(path, isEnglish ? "en" : "pt-BR");

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <LanguageHandler />
      <header className="w-full bg-white shadow-sm px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-8">
          <Link
            to={l("/")}
            className="font-bold text-xl text-blue-900 flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 2a2 2 0 00-2 2v8a2 2 0 002 2h6a2 2 0 002-2V6.414A2 2 0 0016.414 5L14 2.586A2 2 0 0012.586 2H9z" />
              <path d="M3 8a2 2 0 012-2v10h8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
            </svg>
            <span>{t("title")}</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6">
            <Link
              to={l("/conversor-nota-fiscal")}
              className="flex items-center gap-1.5 text-sm font-bold text-blue-900 hover:text-blue-600 transition-colors"
            >
              <span>🧾 {t("nav.nfce_short")}</span>
              <span className="text-[9px] uppercase px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full font-bold">
                {t("nav.new_badge")}
              </span>
            </Link>
            <Link
              to={l("/fatura-de-cartao-pdf-para-excel")}
              className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors"
            >
              {t("nav.fatura_para_excel")}
            </Link>
            <Link
              to={l("/fatura-de-cartao-pdf-para-csv")}
              className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors"
            >
              {t("nav.fatura_para_csv")}
            </Link>
            <Link
              to={l("/extrato-para-excel")}
              className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors"
            >
              {t("nav.extrato_para_excel")}
            </Link>
            <Link
              to={l("/extrato-para-csv")}
              className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors"
            >
              {t("nav.extrato_para_csv")}
            </Link>
            <Link
              to={l("/analisador-de-gastos")}
              className="flex items-center gap-1.5 text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-80 transition-all group"
            >
              <svg
                className="w-4 h-4 text-purple-600 group-hover:animate-pulse"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1a1 1 0 112 0v1a1 1 0 11-2 0zM13.536 15.657a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM10 11a1 1 0 100-2 1 1 0 000 2z" />
              </svg>
              {t("nav.analisador_de_gastos")}
              <span className="text-[9px] uppercase px-1.5 py-0.5 bg-gradient-to-r from-purple-100 to-blue-100 text-purple-700 rounded-full border border-purple-200">
                {t("coming_soon.soon_badge")}
              </span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-full px-3 py-1">
            <label
              className="text-[10px] font-bold uppercase text-gray-400 mr-2"
              htmlFor="language-select"
            >
              🌍
            </label>
            <select
              id="language-select"
              onChange={changeLanguage}
              value={i18n.language.startsWith("pt") ? "pt-BR" : "en"}
              className="bg-transparent text-xs font-semibold text-gray-700 outline-none cursor-pointer"
            >
              <option value="pt-BR">PT</option>
              <option value="en">EN</option>
            </select>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-4 py-12">
        <Routes>
          <Route path="conversor-nota-fiscal" element={<NFCeConverterPage />} />
          <Route path="nfc-e-converter" element={<NFCeConverterPage />} />
          <Route
            path="politica-de-dados"
            element={
              <div className="w-full max-w-4xl bg-white p-8 md:p-12 rounded-2xl shadow-xl border border-gray-100 animate-in fade-in zoom-in duration-300">
                <h1 className="text-3xl font-bold text-blue-900 mb-6">
                  {t("privacy_policy.title")}
                </h1>
                <div className="text-gray-600 leading-relaxed space-y-4 whitespace-pre-line">
                  {t("privacy_policy.content")}
                  <br /> <br />
                  {t("privacy_policy.contact")}
                </div>
                <div className="mt-10 pt-6 border-t border-gray-100">
                  <Link
                    to={l("/")}
                    className="text-blue-600 font-bold hover:underline flex items-center gap-2"
                  >
                    ← {isEnglish ? "Back to home" : "Voltar para o início"}
                  </Link>
                </div>
              </div>
            }
          />
          <Route
            path="analisador-de-gastos"
            element={
              <div className="w-full max-w-4xl bg-white p-8 md:p-16 rounded-3xl shadow-2xl border border-gray-100 text-center animate-in fade-in slide-in-from-bottom-8 duration-700">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-lg rotate-3 group-hover:rotate-0 transition-transform">
                  <svg
                    className="w-10 h-10 text-white animate-pulse"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1a1 1 0 112 0v1a1 1 0 11-2 0zM13.536 15.657a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM10 11a1 1 0 100-2 1 1 0 000 2z" />
                  </svg>
                </div>
                <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-900 via-purple-900 to-blue-900 mb-6 leading-tight">
                  {t("coming_soon.analyzer_title")}
                </h1>
                <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed mb-10">
                  {t("coming_soon.analyzer_description")}
                </p>
                <WaitlistForm />
                <div className="flex flex-col items-center gap-4">
                  <span className="px-8 py-3 bg-gray-100 text-gray-500 font-bold rounded-2xl border-2 border-dashed border-gray-200 uppercase tracking-widest text-sm">
                    {t("coming_soon.soon_badge")}
                  </span>
                  <Link
                    to={l("/")}
                    className="text-blue-600 font-bold hover:underline"
                  >
                    ← {t("nav.pdf_to_excel")}
                  </Link>
                </div>
              </div>
            }
          />
          <Route
            index
            element={
              <Home
                setLastResult={setLastResult}
                lastResult={lastResult}
                handleUploadStart={handleUploadStart}
                seoKey={seoKey}
              />
            }
          />
          {LANDING_SLUGS.map((slug) => (
            <Route
              key={slug}
              path={slug}
              element={
                <Home
                  setLastResult={setLastResult}
                  lastResult={lastResult}
                  handleUploadStart={handleUploadStart}
                  seoKey={seoKey}
                />
              }
            />
          ))}
          <Route path="*" element={<NotFound homePath={l("/")} />} />
        </Routes>
        <div
          id="footer"
          className="flex justify-center gap-4 mt-20 items-center text-gray-500 flex-col w-full max-w-4xl px-4 mx-auto"
        >
          <div className="w-full border-t border-gray-200 pt-10">
            <div
              id="text-seo"
              className="text-sm leading-relaxed text-center mb-8"
            >
              {t("footer_text")}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-sm text-center mb-6">
              <div className="flex flex-col gap-3">
                <h4 className="font-bold text-gray-800">{t("features")}</h4>
                <Link
                  to={l("/extrato-para-excel")}
                  className="hover:text-blue-600 transition-colors"
                >
                  {t("nav.extrato_para_excel")}
                </Link>
                <Link
                  to={l("/extrato-para-csv")}
                  className="hover:text-blue-600 transition-colors"
                >
                  {t("nav.extrato_para_csv")}
                </Link>
                <Link
                  to={l("/conversor-nota-fiscal")}
                  className="hover:text-blue-600 transition-colors"
                >
                  {t("nav.nfc_e")}
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                <span aria-hidden="true" className="block font-bold select-none">
                  &nbsp;
                </span>
                <Link
                  to={l("/fatura-de-cartao-pdf-para-excel")}
                  className="hover:text-blue-600 transition-colors"
                >
                  {t("nav.fatura_para_excel")}
                </Link>
                <Link
                  to={l("/fatura-de-cartao-pdf-para-csv")}
                  className="hover:text-blue-600 transition-colors"
                >
                  {t("nav.fatura_para_csv")}
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                <span aria-hidden="true" className="block font-bold select-none">
                  &nbsp;
                </span>
                <Link
                  to={l("/pdf-com-senha")}
                  className="hover:text-blue-600 transition-colors"
                >
                  {t(isEnglish ? "nav.pdf_with_password" : "nav.pdf_com_senha")}
                </Link>
                <Link
                  to={l("/analisador-de-gastos")}
                  className="hover:text-purple-600 transition-colors"
                >
                  {t("nav.analisador_de_gastos")}
                </Link>
              </div>
            </div>
          </div>
          <div className="text-xs mt-10 pb-10 border-t border-gray-100 w-full text-center pt-6 flex flex-col items-center gap-2">
            <div>
              {t("copyright", { year: new Date().getFullYear() })}
            </div>
            <Link
              to={l("/politica-de-dados")}
              className="hover:text-blue-600 transition-colors underline"
            >
              {t("cookie_banner.policy_link")}
            </Link>
          </div>
        </div>
      </main>
      <CookieBanner />
    </div>
  );
}

/** Pages about a specific output format open with that format selected. */
function defaultFormatFor(seoKey: string): string {
  if (seoKey.includes("csv")) return "csv";
  if (seoKey.includes("txt")) return "txt";
  return "xlsx";
}

function Home({ setLastResult, lastResult, handleUploadStart, seoKey }: any) {
  const { t, i18n } = useTranslation();
  return (
    <div className="w-full max-w-4xl flex flex-col items-center">
      <h1 className="text-3xl sm:text-5xl font-extrabold text-blue-900 mb-3 sm:mb-4 tracking-tight text-center">
        {t(`seo.${seoKey}.title`)}
      </h1>

      <p className="text-base sm:text-lg text-gray-600 mb-6 sm:mb-12 text-center max-w-2xl leading-relaxed">
        {t(`seo.${seoKey}.description`)}
      </p>

      <FileUpload
        // Remount per page so the default format follows the route.
        key={seoKey}
        defaultFormat={defaultFormatFor(seoKey)}
        onConversionComplete={setLastResult}
        onUploadStart={handleUploadStart}
      />

      {/* Prominent NFC-e CTA Card */}
      <div className="w-full rounded-2xl p-4 my-6 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6 border bg-gray-50 border-gray-200 text-gray-900 shadow-sm sm:bg-gradient-to-r sm:from-blue-900 sm:via-indigo-900 sm:to-slate-900 sm:text-white sm:rounded-3xl sm:p-8 sm:my-8 sm:shadow-xl sm:border-blue-800">
        <div className="flex items-center gap-3 sm:gap-4 text-left">
          <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-white sm:bg-white/10 flex items-center justify-center text-2xl sm:text-3xl shrink-0">
            🧾
          </div>
          <div className="min-w-0">
            <div className="hidden sm:inline-block px-2.5 py-0.5 bg-blue-500/20 text-blue-200 text-[10px] font-bold rounded-full border border-blue-400/30 uppercase tracking-wider mb-1">
              {t("nfce_card.badge")}
            </div>
            <h3 className="text-sm font-bold sm:text-xl sm:font-black">
              {t("nfce_card.title")}
            </h3>
            <p className="text-xs text-gray-500 sm:text-blue-200 mt-0.5 sm:mt-1 sm:max-w-lg">
              {t("nfce_card.description")}
            </p>
          </div>
        </div>
        <Link
          to={localizedPath("/conversor-nota-fiscal", i18n.language === "en" ? "en" : "pt-BR")}
          className="w-full sm:w-auto px-4 py-2.5 sm:px-6 sm:py-3.5 bg-white text-blue-700 border border-gray-300 font-semibold sm:font-bold text-xs rounded-xl sm:rounded-2xl sm:border-transparent sm:text-blue-900 sm:shadow-lg hover:bg-blue-50 transition-all text-center whitespace-nowrap active:scale-95"
        >
          {t("nfce_card.cta")}
        </Link>
      </div>

      {lastResult && (
        <div className="mt-12 p-8 bg-white rounded-2xl shadow-xl w-full border border-gray-100 animate-in fade-in slide-in-from-bottom duration-500">
          <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-50">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {t("conversion_success")}
              </h2>
              <p className="text-gray-500 mt-1">
                {t("found_transactions", {
                  count: lastResult.transactionsCount,
                })}
              </p>
            </div>
            <a
              href={lastResult.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-xl text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-all transform hover:-translate-y-0.5"
            >
              {t("download_file")}
            </a>
          </div>

          {lastResult.transactions && lastResult.transactions.length > 0 && (
            <div
              className="overflow-hidden border border-gray-100 rounded-xl shadow-sm overflow-y-auto max-h-[400px]"
              data-hj-suppress
              data-clarity-mask="True"
            >
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {lastResult.files && (
                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                          {t("table_file")}
                        </th>
                      )}
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                        {t("table_date")}
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                        {t("table_description")}
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-widest">
                        {t("table_amount")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {lastResult.transactions.map((tx: any, idx: number) => (
                      <tr
                        key={idx}
                        className="hover:bg-blue-50/30 transition-colors"
                      >
                        {lastResult.files && (
                          <td className="px-6 py-4 text-xs text-gray-500 max-w-[10rem] truncate">
                            {tx.file}
                          </td>
                        )}
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-500">
                          {tx.date}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {tx.description}
                        </td>
                        <td
                          className={`px-6 py-4 whitespace-nowrap text-sm text-right font-bold ${tx.amount < 0 ? "text-red-500" : "text-emerald-500"}`}
                        >
                          {new Intl.NumberFormat(i18n.language, {
                            style: "currency",
                            currency: i18n.language === "pt-BR" ? "BRL" : "USD",
                          }).format(tx.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {lastResult.filePath && lastResult.validUntil && (
            <DeletionControl
              filePath={lastResult.filePath}
              validUntil={lastResult.validUntil}
            />
          )}

          <div className="mt-8 border-t border-gray-100 pt-8">
            <TestimonialForm />
          </div>
        </div>
      )}

      <Faq seoKey={seoKey} />

      <RelatedLinks seoKey={seoKey} />

      <div className="max-w-4xl w-full mx-auto mt-8 flex justify-center">
        <LgpdBadge />
      </div>

      <FeedbackWidget />
    </div>
  );
}

function NotFound({ homePath }: { homePath: string }) {
  const { t } = useTranslation();
  return (
    <div className="w-full max-w-2xl bg-white p-8 md:p-12 rounded-2xl shadow-xl border border-gray-100 text-center">
      <p className="text-6xl font-black text-blue-900 mb-4">404</p>
      <h1 className="text-2xl font-bold text-gray-900 mb-3">{t("not_found.heading")}</h1>
      <p className="text-gray-600 mb-8">{t("not_found.message")}</p>
      <Link to={homePath} className="text-blue-600 font-bold hover:underline">
        ← {t("not_found.back_home")}
      </Link>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/en/*" element={<MainLayout />} />
      <Route path="/*" element={<MainLayout />} />
    </Routes>
  );
}

export default App;
