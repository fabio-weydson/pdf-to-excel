/**
 * Third-party analytics, loaded only after the visitor accepts cookies (LGPD).
 * Keeping them out of index.html also takes them off the critical rendering path.
 */

const GA_ID = "G-2RZ3C4Q0PV";
const ADS_ID = "AW-17952496889";
const HOTJAR_ID = 6613243;
const CLARITY_ID = "wkzdeul5j5";

export const CONSENT_KEY = "cookie-consent";

let loaded = false;

function addScript(src: string): void {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

export function hasAnalyticsConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === "true";
  } catch {
    return false;
  }
}

export function loadAnalytics(): void {
  if (loaded || typeof window === "undefined") return;
  loaded = true;

  // Third-party snippets attach untyped globals to window.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;

  // Google Analytics + Google Ads (one gtag.js serves both ids)
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("config", GA_ID);
  w.gtag("config", ADS_ID);
  addScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);

  // Hotjar
  w.hj = w.hj || function hj() {
    // eslint-disable-next-line prefer-rest-params
    (w.hj.q = w.hj.q || []).push(arguments);
  };
  w._hjSettings = { hjid: HOTJAR_ID, hjsv: 6 };
  addScript(`https://static.hotjar.com/c/hotjar-${HOTJAR_ID}.js?sv=6`);

  // Microsoft Clarity
  w.clarity = w.clarity || function clarity() {
    // eslint-disable-next-line prefer-rest-params
    (w.clarity.q = w.clarity.q || []).push(arguments);
  };
  addScript(`https://www.clarity.ms/tag/${CLARITY_ID}?ref=bwt`);
}
