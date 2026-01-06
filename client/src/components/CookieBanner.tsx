import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export const CookieBanner = () => {
  const { t, i18n } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  
  const lngPrefix = i18n.language.startsWith('en') ? '/en' : '';

  useEffect(() => {
    const consent = localStorage.getItem('cookie-consent');
    if (!consent) {
      setIsVisible(true);
    }
  }, []);

  const acceptCookies = () => {
    localStorage.setItem('cookie-consent', 'true');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-2xl z-[100] p-4 md:p-6 animate-in fade-in slide-in-from-bottom duration-500">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="text-sm text-gray-600 leading-relaxed text-center md:text-left">
          {t('cookie_banner.message')}{' '}
          <Link to={`${lngPrefix}/politica-de-dados`} className="text-blue-600 font-semibold hover:underline">
            {t('cookie_banner.policy_link')}
          </Link>.
        </div>
        <button
          onClick={acceptCookies}
          className="whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition-all shadow-md hover:shadow-lg active:scale-95"
        >
          {t('cookie_banner.accept')}
        </button>
      </div>
    </div>
  );
};
