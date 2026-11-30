/* eslint-disable react-refresh/only-export-components -- build-time server entry, not hot-reloaded */
/**
 * Server entry used only at build time (scripts/prerender.mjs) to render each
 * route to static HTML. The browser keeps using main.tsx.
 */
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App";
import i18n from "./i18n";
import { buildHead, renderHeadTags, renderTitle } from "./seo/head";
import { langFromPath } from "./seo/routes";

export { SEO_ROUTES, absoluteUrl } from "./seo/routes";

export async function render(url: string) {
  await i18n.changeLanguage(langFromPath(url));

  const appHtml = renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );

  const head = buildHead(url, i18n.t.bind(i18n));
  return {
    appHtml,
    lang: head.lang,
    title: renderTitle(head),
    headTags: renderHeadTags(head),
  };
}
