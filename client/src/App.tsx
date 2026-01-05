import { useState, useEffect } from 'react';
import { useLocation, Routes, Route, Link } from 'react-router-dom';
import { FileUpload } from './components/FileUpload';
import { CookieBanner } from './components/CookieBanner';
import './i18n';
import { useTranslation } from 'react-i18next';

function App() {
  const { t, i18n } = useTranslation();
  const [lastResult, setLastResult] = useState<any>(null);
  const location = useLocation();

  const getSeoKey = (pathname: string) => {
    switch (pathname) {
      case '/pdf-to-csv': return 'pdf_to_csv';
      case '/pdf-to-excel': return 'pdf_to_excel';
      case '/extrato-para-csv': return 'extrato_para_csv';
      case '/extrato-para-excel': return 'extrato_para_excel';
      case '/analisador-de-gastos': return 'analisador_de_gastos';
      case '/fatura-de-cartao-pdf-para-csv': return 'fatura_para_csv';
      case '/fatura-de-cartao-pdf-para-excel': return 'fatura_para_excel';
      case '/fatura-de-cartao-pdf-para-txt': return 'fatura_para_txt';
      case '/politica-de-dados': return 'privacy_policy';
      default: return 'default';
    }
  };

  const seoKey = getSeoKey(location.pathname);

  useEffect(() => {
    const title = t(`seo.${seoKey}.title`);
    const description = t(`seo.${seoKey}.description`);
    const keywords = t(`seo.${seoKey}.keywords`);
    
    document.title = title;
    
    // Update meta description
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.setAttribute('name', 'description');
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute('content', description);

    // Update meta keywords
    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (!metaKeywords) {
      metaKeywords = document.createElement('meta');
      metaKeywords.setAttribute('name', 'keywords');
      document.head.appendChild(metaKeywords);
    }
    metaKeywords.setAttribute('content', keywords);
  }, [seoKey, t, i18n.language]);

  const changeLanguage = (e: React.ChangeEvent<HTMLSelectElement>) => {
    i18n.changeLanguage(e.target.value);
  };
  const handleUploadStart = () => {
    setLastResult(null);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <header className="w-full bg-white shadow-sm px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-8">
          <Link to="/" className="font-bold text-xl text-blue-900 flex items-center gap-2 hover:opacity-80 transition-opacity">
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 2a2 2 0 00-2 2v8a2 2 0 002 2h6a2 2 0 002-2V6.414A2 2 0 0016.414 5L14 2.586A2 2 0 0012.586 2H9z" />
              <path d="M3 8a2 2 0 012-2v10h8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
            </svg>
            <span>{t('title')}</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6">
            <Link to="/fatura-de-cartao-pdf-para-csv" className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors">{t('nav.fatura_para_csv')}</Link>
            <Link to="/fatura-de-cartao-pdf-para-excel" className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors">{t('nav.fatura_para_excel')}</Link>
            <Link to="/extrato-para-excel" className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors">{t('nav.extrato_para_excel')}</Link>
            <Link to="/extrato-para-csv" className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors">{t('nav.extrato_para_csv')}</Link>
            <Link to="/analisador-de-gastos" className="flex items-center gap-1.5 text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-80 transition-all group">
              <svg className="w-4 h-4 text-purple-600 group-hover:animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                <path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1a1 1 0 112 0v1a1 1 0 11-2 0zM13.536 15.657a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM10 11a1 1 0 100-2 1 1 0 000 2z" />
              </svg>
              {t('nav.analisador_de_gastos')}
              <span className="text-[9px] uppercase px-1.5 py-0.5 bg-gradient-to-r from-purple-100 to-blue-100 text-purple-700 rounded-full border border-purple-200">
                {t('coming_soon.soon_badge')}
              </span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-full px-3 py-1">
            <label className="text-[10px] font-bold uppercase text-gray-400 mr-2" htmlFor="language-select">🌍</label>
            <select 
              id="language-select" 
              onChange={changeLanguage} 
              value={i18n.language.startsWith('pt') ? 'pt-BR' : 'en'} 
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
          <Route path="/politica-de-dados" element={
            <div className="w-full max-w-4xl bg-white p-8 md:p-12 rounded-2xl shadow-xl border border-gray-100 animate-in fade-in zoom-in duration-300">
              <h1 className="text-3xl font-bold text-blue-900 mb-6">{t('privacy_policy.title')}</h1>
              <div className="text-gray-600 leading-relaxed space-y-4 whitespace-pre-line">
                {t('privacy_policy.content')}
                <br /> <br />
                {t('privacy_policy.contact')}
              </div>
              <div className="mt-10 pt-6 border-t border-gray-100">
                <Link to="/" className="text-blue-600 font-bold hover:underline flex items-center gap-2">
                  ← Voltar para o início
                </Link>
              </div>
            </div>
          } />
          <Route path="/analisador-de-gastos" element={
            <div className="w-full max-w-4xl bg-white p-8 md:p-16 rounded-3xl shadow-2xl border border-gray-100 text-center animate-in fade-in slide-in-from-bottom-8 duration-700">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-lg rotate-3 group-hover:rotate-0 transition-transform">
                <svg className="w-10 h-10 text-white animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1a1 1 0 112 0v1a1 1 0 11-2 0zM13.536 15.657a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM10 11a1 1 0 100-2 1 1 0 000 2z" />
                </svg>
              </div>
              <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-900 via-purple-900 to-blue-900 mb-6 leading-tight">
                {t('coming_soon.analyzer_title')}
              </h1>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed mb-10">
                {t('coming_soon.analyzer_description')}
              </p>
              <div className="flex flex-col items-center gap-4">
                <span className="px-8 py-3 bg-gray-100 text-gray-500 font-bold rounded-2xl border-2 border-dashed border-gray-200 uppercase tracking-widest text-sm">
                  {t('coming_soon.soon_badge')}
                </span>
                <Link to="/" className="text-blue-600 font-bold hover:underline">
                  ← {t('nav.pdf_to_excel')}
                </Link>
              </div>
            </div>
          } />
          <Route path="*" element={
            <div className="w-full max-w-4xl flex flex-col items-center">
              <h1 className="text-5xl font-extrabold text-blue-900 mb-4 tracking-tight text-center">
                {t(`seo.${seoKey}.title`)}
              </h1>
              
              <p className="text-lg text-gray-600 mb-12 text-center max-w-2xl leading-relaxed">
                {t(`seo.${seoKey}.description`)}
              </p>

              <FileUpload onConversionComplete={setLastResult} onUploadStart={handleUploadStart} />

              {lastResult && (
                <div className="mt-12 p-8 bg-white rounded-2xl shadow-xl w-full border border-gray-100 animate-in fade-in slide-in-from-bottom duration-500">
                  <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-50">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">{t('conversion_success')}</h2>
                      <p className="text-gray-500 mt-1">{t('found_transactions', { count: lastResult.transactionsCount })}</p>
                    </div>
                    <a
                      href={lastResult.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-xl text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-all transform hover:-translate-y-0.5"
                    >
                      {t('download_file')}
                    </a>
                  </div>

                  {lastResult.transactions && lastResult.transactions.length > 0 && (
                    <div className="overflow-hidden border border-gray-100 rounded-xl shadow-sm overflow-y-auto max-h-[400px]">
                      <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">{t('table_date')}</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">{t('table_description')}</th>
                            <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-widest">{t('table_amount')}</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-100">
                          {lastResult.transactions.map((tx: any, idx: number) => (
                            <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-500">{tx.date}</td>
                              <td className="px-6 py-4 text-sm text-gray-700">{tx.description}</td>
                              <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-bold ${tx.amount < 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                                {new Intl.NumberFormat(i18n.language, { 
                                  style: 'currency', 
                                  currency: i18n.language === 'pt-BR' ? 'BRL' : 'USD' 
                                }).format(tx.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          } />
        </Routes>
        <div id="footer" className='flex justify-center gap-4 mt-20 items-center text-gray-500 flex-col w-full max-w-4xl px-4 mx-auto'>
          <div className="w-full border-t border-gray-200 pt-10">
            <div id="text-seo" className='text-sm leading-relaxed text-center'>
              {t('footer_text')}
            </div>
          </div>
          <div className='text-xs mt-10 pb-10 border-t border-gray-100 w-full text-center pt-6 flex flex-col items-center gap-2'>
            <div>© {new Date().getFullYear()} IA Doc Converter. Todos os direitos reservados.</div>
            <Link to="/politica-de-dados" className="hover:text-blue-600 transition-colors underline">
              {t('cookie_banner.policy_link')}
            </Link>
          </div>
        </div>
      </main>
      <CookieBanner />
    </div>
  );
}

export default App;
