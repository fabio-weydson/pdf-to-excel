/**
 * Single source of truth for indexable pages.
 * Used by the app (head tags on client navigation), the build-time prerender
 * (one static HTML file per route) and the generated sitemap.xml.
 */

export const SITE_URL = "https://www.meugasto.app.br";
export const SITE_NAME = "MeuGasto";

export type Lang = "pt-BR" | "en";

export interface SeoRoute {
  /** Full path, e.g. "/extrato-para-excel" or "/en/extrato-para-excel". */
  path: string;
  lang: Lang;
  /** Key under `seo.<key>` in the translation files. */
  seoKey: string;
  /** Path of the same page in the other language, if a real translation exists. */
  alternate?: string;
  /** false → `noindex` and left out of the sitemap. */
  indexable: boolean;
  priority: number;
  changefreq: "weekly" | "monthly" | "yearly";
}

type PagePair = {
  pt: string;
  en?: string;
  seoKey: string;
  /** Some pages only have a Portuguese version of the content. */
  enSeoKey?: string;
  enIndexable?: boolean;
  indexable?: boolean;
  priority: number;
  changefreq?: SeoRoute["changefreq"];
};

const PAGES: PagePair[] = [
  { pt: "/", en: "/en", seoKey: "default", priority: 1.0 },
  { pt: "/extrato-para-excel", en: "/en/extrato-para-excel", seoKey: "extrato_para_excel", priority: 0.9 },
  { pt: "/extrato-para-csv", en: "/en/extrato-para-csv", seoKey: "extrato_para_csv", priority: 0.9 },
  { pt: "/fatura-de-cartao-pdf-para-excel", en: "/en/fatura-de-cartao-pdf-para-excel", seoKey: "fatura_para_excel", priority: 0.9 },
  { pt: "/fatura-de-cartao-pdf-para-csv", en: "/en/fatura-de-cartao-pdf-para-csv", seoKey: "fatura_para_csv", priority: 0.8 },
  { pt: "/fatura-de-cartao-pdf-para-txt", en: "/en/fatura-de-cartao-pdf-para-txt", seoKey: "fatura_para_txt", priority: 0.7 },
  { pt: "/pdf-para-excel", en: "/en/pdf-to-excel", seoKey: "pdf_to_excel", priority: 0.8 },
  { pt: "/pdf-para-csv", en: "/en/pdf-to-csv", seoKey: "pdf_to_csv", priority: 0.8 },
  { pt: "/pdf-com-senha", en: "/en/pdf-with-password", seoKey: "pdf_com_senha", enSeoKey: "pdf_with_password", priority: 0.8 },
  // The NFC-e page content is Portuguese only, so the /en URL is not indexed.
  { pt: "/conversor-nota-fiscal", en: "/en/nfc-e-converter", seoKey: "nfce", enIndexable: false, priority: 0.9 },
  // Bank pages: Portuguese content only, so the /en URL is not indexed.
  { pt: "/extrato-nubank-para-excel", en: "/en/extrato-nubank-para-excel", seoKey: "extrato_nubank", enIndexable: false, priority: 0.8 },
  { pt: "/extrato-itau-para-excel", en: "/en/extrato-itau-para-excel", seoKey: "extrato_itau", enIndexable: false, priority: 0.8 },
  { pt: "/extrato-bradesco-para-excel", en: "/en/extrato-bradesco-para-excel", seoKey: "extrato_bradesco", enIndexable: false, priority: 0.8 },
  { pt: "/extrato-banco-do-brasil-para-excel", en: "/en/extrato-banco-do-brasil-para-excel", seoKey: "extrato_banco_do_brasil", enIndexable: false, priority: 0.8 },
  { pt: "/fatura-santander-pdf-para-excel", en: "/en/fatura-santander-pdf-para-excel", seoKey: "fatura_santander", enIndexable: false, priority: 0.8 },
  { pt: "/fatura-bradesco-pdf-para-excel", en: "/en/fatura-bradesco-pdf-para-excel", seoKey: "fatura_bradesco", enIndexable: false, priority: 0.8 },
  { pt: "/fatura-itau-pdf-para-excel", en: "/en/fatura-itau-pdf-para-excel", seoKey: "fatura_itau", enIndexable: false, priority: 0.8 },
  // New bank pages: Portuguese only, so no /en URL.
  { pt: "/extrato-santander-para-excel", seoKey: "extrato_santander", priority: 0.8 },
  { pt: "/extrato-wise-para-excel", seoKey: "extrato_wise", priority: 0.8 },
  { pt: "/extrato-caixa-para-excel", seoKey: "extrato_caixa", priority: 0.8 },
  // "Coming soon" page: thin content, keep it out of the index until it ships.
  { pt: "/analisador-de-gastos", en: "/en/analisador-de-gastos", seoKey: "analisador_de_gastos", indexable: false, priority: 0.1 },
  { pt: "/politica-de-dados", en: "/en/politica-de-dados", seoKey: "privacy_policy", priority: 0.2, changefreq: "yearly" },
];

export const SEO_ROUTES: SeoRoute[] = PAGES.flatMap((p) => {
  const ptIndexable = p.indexable ?? true;
  const enIndexable = ptIndexable && (p.enIndexable ?? true);
  const bothIndexable = ptIndexable && enIndexable;
  const changefreq = p.changefreq ?? "monthly";

  const routes: SeoRoute[] = [
    {
      path: p.pt,
      lang: "pt-BR",
      seoKey: p.seoKey,
      alternate: bothIndexable ? p.en : undefined,
      indexable: ptIndexable,
      priority: p.priority,
      changefreq,
    },
  ];
  if (p.en) {
    routes.push({
      path: p.en,
      lang: "en",
      seoKey: p.enSeoKey ?? p.seoKey,
      alternate: bothIndexable ? p.pt : undefined,
      indexable: enIndexable,
      priority: p.priority,
      changefreq,
    });
  }
  return routes;
});

export const NOT_FOUND_SEO_KEY = "not_found";

export function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

export function langFromPath(pathname: string): Lang {
  return /^\/en(\/|$)/.test(pathname) ? "en" : "pt-BR";
}

export function findSeoRoute(pathname: string): SeoRoute | undefined {
  const path = normalizePath(pathname);
  return SEO_ROUTES.find((r) => r.path === path);
}

export function absoluteUrl(path: string): string {
  return path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

/** Same page in the other language, for the language switcher. */
export function switchLanguagePath(pathname: string, target: Lang): string {
  const path = normalizePath(pathname);
  const page = PAGES.find((p) => p.pt === path || p.en === path);
  if (page) return target === "en" ? page.en ?? "/en" : page.pt;
  const withoutLng = path.replace(/^\/en(?=\/|$)/, "") || "/";
  if (target === "pt-BR") return withoutLng;
  return withoutLng === "/" ? "/en" : `/en${withoutLng}`;
}

/** Path of a page in the given language (used by in-app links). */
export function localizedPath(ptPath: string, lang: Lang): string {
  if (lang === "pt-BR") return ptPath;
  const page = PAGES.find((p) => p.pt === ptPath);
  if (page?.en) return page.en;
  return ptPath === "/" ? "/en" : `/en${ptPath}`;
}

/**
 * Internal links between landing pages, keyed by the Portuguese seoKey. Each
 * page links to the same document type in other formats and to the banks
 * that have their own page. Only pages that exist in the current language
 * (and are indexable) are shown.
 */
export const RELATED: Record<string, { formats?: string[]; banks?: string[] }> = {
  default: {
    formats: ["extrato_para_excel", "extrato_para_csv", "fatura_para_excel", "pdf_com_senha", "nfce"],
    banks: ["extrato_nubank", "extrato_itau", "extrato_santander", "fatura_santander", "fatura_itau"],
  },
  extrato_para_excel: {
    formats: ["extrato_para_csv", "fatura_para_excel", "pdf_com_senha", "nfce"],
    banks: ["extrato_nubank", "extrato_itau", "extrato_bradesco", "extrato_banco_do_brasil", "extrato_santander", "extrato_wise", "extrato_caixa"],
  },
  extrato_para_csv: {
    formats: ["extrato_para_excel", "fatura_para_csv", "pdf_to_csv", "pdf_com_senha"],
    banks: ["extrato_nubank", "extrato_itau", "extrato_bradesco", "extrato_banco_do_brasil", "extrato_santander", "extrato_wise", "extrato_caixa"],
  },
  fatura_para_excel: {
    formats: ["fatura_para_csv", "fatura_para_txt", "extrato_para_excel", "pdf_com_senha"],
    banks: ["fatura_santander", "fatura_bradesco", "fatura_itau"],
  },
  fatura_para_csv: {
    formats: ["fatura_para_excel", "fatura_para_txt", "pdf_to_csv", "pdf_com_senha"],
    banks: ["fatura_santander", "fatura_bradesco", "fatura_itau"],
  },
  fatura_para_txt: {
    formats: ["fatura_para_excel", "fatura_para_csv", "pdf_com_senha"],
    banks: ["fatura_santander", "fatura_bradesco", "fatura_itau"],
  },
  pdf_to_excel: {
    formats: ["pdf_to_csv", "extrato_para_excel", "fatura_para_excel", "pdf_com_senha"],
    banks: ["extrato_nubank", "extrato_itau", "extrato_bradesco"],
  },
  pdf_to_csv: {
    formats: ["pdf_to_excel", "extrato_para_csv", "fatura_para_csv", "pdf_com_senha"],
    banks: ["extrato_nubank", "extrato_itau", "extrato_bradesco"],
  },
  pdf_com_senha: {
    formats: ["pdf_to_excel", "extrato_para_excel", "fatura_para_excel"],
    banks: ["extrato_nubank", "extrato_itau", "fatura_santander", "fatura_itau"],
  },
  extrato_nubank: { formats: ["extrato_para_excel", "extrato_para_csv", "pdf_com_senha"], banks: ["extrato_itau", "extrato_bradesco", "extrato_santander"] },
  extrato_itau: { formats: ["extrato_para_excel", "extrato_para_csv", "pdf_com_senha"], banks: ["fatura_itau", "extrato_nubank", "extrato_bradesco", "extrato_banco_do_brasil"] },
  extrato_bradesco: { formats: ["extrato_para_excel", "extrato_para_csv", "pdf_com_senha"], banks: ["fatura_bradesco", "extrato_nubank", "extrato_itau", "extrato_banco_do_brasil"] },
  extrato_banco_do_brasil: { formats: ["extrato_para_excel", "extrato_para_csv", "pdf_com_senha"], banks: ["extrato_itau", "extrato_bradesco", "extrato_caixa"] },
  extrato_santander: { formats: ["extrato_para_excel", "extrato_para_csv", "pdf_com_senha"], banks: ["fatura_santander", "extrato_itau", "extrato_nubank"] },
  extrato_wise: { formats: ["extrato_para_excel", "extrato_para_csv", "pdf_com_senha"], banks: ["extrato_nubank", "extrato_santander"] },
  extrato_caixa: { formats: ["extrato_para_excel", "extrato_para_csv", "pdf_com_senha"], banks: ["extrato_banco_do_brasil", "extrato_itau", "extrato_bradesco"] },
  fatura_santander: { formats: ["fatura_para_excel", "fatura_para_csv", "pdf_com_senha"], banks: ["extrato_santander", "fatura_itau", "fatura_bradesco"] },
  fatura_bradesco: { formats: ["fatura_para_excel", "fatura_para_csv", "pdf_com_senha"], banks: ["extrato_bradesco", "fatura_santander", "fatura_itau"] },
  fatura_itau: { formats: ["fatura_para_excel", "fatura_para_csv", "pdf_com_senha"], banks: ["extrato_itau", "fatura_santander", "fatura_bradesco"] },
};

/**
 * The route for a Portuguese seoKey in the given language, or undefined when
 * that page does not exist in the language or is not indexable.
 */
export function routeForKey(ptSeoKey: string, lang: Lang): SeoRoute | undefined {
  const pair = PAGES.find((p) => p.seoKey === ptSeoKey);
  if (!pair) return undefined;
  const path = lang === "en" ? pair.en : pair.pt;
  if (!path) return undefined;
  return SEO_ROUTES.find((r) => r.path === path && r.indexable);
}
