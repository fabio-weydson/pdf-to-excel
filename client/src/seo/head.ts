import {
  SITE_NAME,
  NOT_FOUND_SEO_KEY,
  absoluteUrl,
  findSeoRoute,
  langFromPath,
  type Lang,
} from "./routes";

type Translate = (key: string, options?: { lng?: string }) => string;

export interface HeadTag {
  tag: "meta" | "link";
  attrs: Record<string, string>;
}

export interface HeadData {
  lang: Lang;
  title: string;
  description: string;
  tags: HeadTag[];
}

/** Marks every tag we manage so client-side navigation can replace them. */
const MANAGED_ATTR = "data-seo";

const OG_LOCALE: Record<Lang, string> = { "pt-BR": "pt_BR", en: "en_US" };

/** Shared 1200x630 share image, served from client/public. */
const OG_IMAGE_URL = absoluteUrl("/og-image.png");

export function buildHead(pathname: string, t: Translate): HeadData {
  const route = findSeoRoute(pathname);
  const lang = route?.lang ?? langFromPath(pathname);
  const seoKey = route?.seoKey ?? NOT_FOUND_SEO_KEY;
  const title = t(`seo.${seoKey}.title`, { lng: lang });
  const description = t(`seo.${seoKey}.description`, { lng: lang });

  const tags: HeadTag[] = [
    { tag: "meta", attrs: { name: "description", content: description } },
  ];

  if (!route || !route.indexable) {
    tags.push({ tag: "meta", attrs: { name: "robots", content: "noindex, follow" } });
  }

  if (route) {
    const url = absoluteUrl(route.path);
    tags.push({ tag: "link", attrs: { rel: "canonical", href: url } });

    if (route.alternate) {
      const ptPath = route.lang === "pt-BR" ? route.path : route.alternate;
      const enPath = route.lang === "en" ? route.path : route.alternate;
      tags.push(
        { tag: "link", attrs: { rel: "alternate", hreflang: "pt-BR", href: absoluteUrl(ptPath) } },
        { tag: "link", attrs: { rel: "alternate", hreflang: "en", href: absoluteUrl(enPath) } },
        { tag: "link", attrs: { rel: "alternate", hreflang: "x-default", href: absoluteUrl(ptPath) } },
      );
    }

    tags.push(
      { tag: "meta", attrs: { property: "og:type", content: "website" } },
      { tag: "meta", attrs: { property: "og:site_name", content: SITE_NAME } },
      { tag: "meta", attrs: { property: "og:url", content: url } },
      { tag: "meta", attrs: { property: "og:title", content: title } },
      { tag: "meta", attrs: { property: "og:description", content: description } },
      { tag: "meta", attrs: { property: "og:locale", content: OG_LOCALE[route.lang] } },
      { tag: "meta", attrs: { property: "og:image", content: OG_IMAGE_URL } },
      { tag: "meta", attrs: { property: "og:image:width", content: "1200" } },
      { tag: "meta", attrs: { property: "og:image:height", content: "630" } },
      { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
      { tag: "meta", attrs: { name: "twitter:title", content: title } },
      { tag: "meta", attrs: { name: "twitter:description", content: description } },
      { tag: "meta", attrs: { name: "twitter:image", content: OG_IMAGE_URL } },
    );
  }

  return { lang, title, description, tags };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Serializes the managed tags for the build-time prerender. */
export function renderHeadTags(head: HeadData): string {
  return head.tags
    .map(({ tag, attrs }) => {
      const attrText = Object.entries(attrs)
        .map(([k, v]) => `${k}="${escapeHtml(v)}"`)
        .join(" ");
      return `<${tag} ${MANAGED_ATTR} ${attrText} />`;
    })
    .join("\n    ");
}

export function renderTitle(head: HeadData): string {
  return `<title>${escapeHtml(head.title)}</title>`;
}

/** Replaces the managed tags in the live document (client-side navigation). */
export function applyHead(head: HeadData): void {
  document.title = head.title;
  document.documentElement.lang = head.lang;

  document.head
    .querySelectorAll(`[${MANAGED_ATTR}], meta[name="description"]`)
    .forEach((el) => el.remove());

  for (const { tag, attrs } of head.tags) {
    const el = document.createElement(tag);
    el.setAttribute(MANAGED_ATTR, "");
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    document.head.appendChild(el);
  }
}
