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
import { LiveStats } from "./components/LiveStats";
import { Testimonials } from "./components/Testimonials";
import { TestimonialForm } from "./components/TestimonialForm";
import { FeedbackWidget } from "./components/FeedbackWidget";
import { NFCeConverterPage } from "./pages/NFCeConverterPage";
import "./i18n";
import { useTranslation } from "react-i18next";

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
  const lngPrefix = isEnglish ? "/en" : "";

  const getSeoKey = (pathname: string) => {
    // Remove /en prefix if present to match keys
    const pathWithoutLng = pathname.replace(/^\/en/, "") || "/";

    switch (pathWithoutLng) {
      case "/pdf-to-csv":
        return "pdf_to_csv";
      case "/pdf-to-excel":
        return "pdf_to_excel";
      case "/extrato-para-csv":
        return "extrato_para_csv";
      case "/extrato-para-excel":
        return "extrato_para_excel";
      case "/analisador-de-gastos":
        return "analisador_de_gastos";
      case "/fatura-de-cartao-pdf-para-csv":
        return "fatura_para_csv";
      case "/fatura-de-cartao-pdf-para-excel":
        return "fatura_para_excel";
      case "/fatura-de-cartao-pdf-para-txt":
        return "fatura_para_txt";
      case "/pdf-com-senha":
      case "/pdf-with-password":
        return i18n.language === "en" ? "pdf_with_password" : "pdf_com_senha";
      case "/politica-de-dados":
        return "privacy_policy";
      default:
        return "default";
    }
  };

  const seoKey = getSeoKey(location.pathname);

  useEffect(() => {
    const title = t(`seo.${seoKey}.title`);
    const description = t(`seo.${seoKey}.description`);
    const keywords = t(`seo.${seoKey}.keywords`);

    document.title = title;

    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement("meta");
      metaDescription.setAttribute("name", "description");
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute("content", description);

    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (!metaKeywords) {
      metaKeywords = document.createElement("meta");
      metaKeywords.setAttribute("name", "keywords");
      document.head.appendChild(metaKeywords);
    }
    metaKeywords.setAttribute("content", keywords);
  }, [seoKey, t, i18n.language]);

  const changeLanguage = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLng = e.target.value; // 'en' or 'pt-BR'
    const pathWithoutLng = location.pathname.replace(/^\/en/, "") || "/";

    if (newLng === "en") {
      navigate(`/en${pathWithoutLng === "/" ? "" : pathWithoutLng}`);
    } else {
      navigate(`${pathWithoutLng}`);
    }
  };

  const handleUploadStart = () => {
    setLastResult(null);
  };

  const l = (path: string) => `${lngPrefix}${path}`;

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
              <span>🧾 Nota Fiscal (NFC-e)</span>
              <span className="text-[9px] uppercase px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full font-bold">
                NOVO
              </span>
            </Link>
            <Link
              to={l("/fatura-de-cartao-pdf-para-csv")}
              className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors"
            >
              {t("nav.fatura_para_csv")}
            </Link>
            <Link
              to={l("/fatura-de-cartao-pdf-para-excel")}
              className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors"
            >
              {t("nav.fatura_para_excel")}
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
          {/* Mirrors */}
          <Route
            path="fatura-de-cartao-pdf-para-csv"
            element={
              <Home
                setLastResult={setLastResult}
                lastResult={lastResult}
                handleUploadStart={handleUploadStart}
                seoKey="fatura_para_csv"
              />
            }
          />
          <Route
            path="fatura-de-cartao-pdf-para-excel"
            element={
              <Home
                setLastResult={setLastResult}
                lastResult={lastResult}
                handleUploadStart={handleUploadStart}
                seoKey="fatura_para_excel"
              />
            }
          />
          <Route
            path="extrato-para-excel"
            element={
              <Home
                setLastResult={setLastResult}
                lastResult={lastResult}
                handleUploadStart={handleUploadStart}
                seoKey="extrato_para_excel"
              />
            }
          />
          <Route
            path="extrato-para-csv"
            element={
              <Home
                setLastResult={setLastResult}
                lastResult={lastResult}
                handleUploadStart={handleUploadStart}
                seoKey="extrato_para_csv"
              />
            }
          />

          <Route
            path="pdf-com-senha"
            element={
              <Home
                setLastResult={setLastResult}
                lastResult={lastResult}
                handleUploadStart={handleUploadStart}
                seoKey="pdf_com_senha"
              />
            }
          />
          <Route
            path="pdf-with-password"
            element={
              <Home
                setLastResult={setLastResult}
                lastResult={lastResult}
                handleUploadStart={handleUploadStart}
                seoKey="pdf_with_password"
              />
            }
          />
          <Route
            path="*"
            element={
              <Home
                setLastResult={setLastResult}
                lastResult={lastResult}
                handleUploadStart={handleUploadStart}
                seoKey={seoKey}
              />
            }
          />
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
                  to={l("/nfc-e")}
                  className="hover:text-blue-600 transition-colors"
                >
                  {t("nav.nfc_e")}
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                <h4 className="font-bold text-transparent select-none opacity-0">
                  Hidden
                </h4>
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
                <h4 className="font-bold text-transparent select-none opacity-0">
                  Hidden
                </h4>
                <Link
                  to={l(isEnglish ? "/pdf-with-password" : "/pdf-com-senha")}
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
              © {new Date().getFullYear()} IA Doc Converter. Todos os direitos
              reservados.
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

function Home({ setLastResult, lastResult, handleUploadStart, seoKey }: any) {
  const { t, i18n } = useTranslation();
  return (
    <div className="w-full max-w-4xl flex flex-col items-center">
      <h1 className="text-5xl font-extrabold text-blue-900 mb-4 tracking-tight text-center">
        {t(`seo.${seoKey}.title`)}
      </h1>

      <p className="text-lg text-gray-600 mb-12 text-center max-w-2xl leading-relaxed">
        {t(`seo.${seoKey}.description`)}
      </p>

      <LiveStats />

      {/* Prominent NFC-e CTA Card */}
      <div className="w-full bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 my-8 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6 border border-blue-800">
        <div className="flex items-center gap-4 text-center sm:text-left">
          <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-3xl shrink-0">
            🧾
          </div>
          <div>
            <div className="inline-block px-2.5 py-0.5 bg-blue-500/20 text-blue-200 text-[10px] font-bold rounded-full border border-blue-400/30 uppercase tracking-wider mb-1">
              NOVA FUNCIONALIDADE
            </div>
            <h3 className="text-xl font-black">
              Conversor de Nota Fiscal (NFC-e)
            </h3>
            <p className="text-xs text-blue-200 mt-1 max-w-lg">
              Escaneie o QR Code com a câmera do celular ou digite a chave de 44
              dígitos para exportar seus cupons fiscais para Excel, CSV e TXT.
            </p>
          </div>
        </div>
        <Link
          to="/conversor-nota-fiscal"
          className="w-full sm:w-auto px-6 py-3.5 bg-white text-blue-900 font-bold text-xs rounded-2xl shadow-lg hover:bg-blue-50 transition-all text-center whitespace-nowrap active:scale-95"
        >
          Converter Nota Fiscal →
        </Link>
      </div>

      <FileUpload
        onConversionComplete={setLastResult}
        onUploadStart={handleUploadStart}
      />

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
            <div className="overflow-hidden border border-gray-100 rounded-xl shadow-sm overflow-y-auto max-h-[400px]">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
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

      <Testimonials />

      <div className="max-w-4xl w-full mx-auto mt-8 flex justify-center">
        <LgpdBadge />
      </div>

      <FeedbackWidget />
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
