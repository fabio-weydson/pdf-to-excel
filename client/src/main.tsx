import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import i18n from './i18n'
import { langFromPath } from './seo/routes'
import { hasAnalyticsConsent, loadAnalytics } from './analytics'

// The URL decides the language, so the first render matches the prerendered HTML.
i18n.changeLanguage(langFromPath(window.location.pathname))

if (hasAnalyticsConsent()) {
  loadAnalytics()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
