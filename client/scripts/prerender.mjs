/**
 * Build-time prerender: writes one static HTML file per route in src/seo/routes.ts,
 * a real 404.html and sitemap.xml into dist/.
 *
 * Cloudflare Pages serves "dist/foo.html" at "/foo", and "dist/404.html" with a
 * 404 status for unknown URLs (instead of the SPA fallback that returned 200).
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "dist");
const ssrDir = join(root, "dist-ssr");

const { render, SEO_ROUTES, absoluteUrl } = await import(
  pathToFileURL(join(ssrDir, "entry-server.js")).href
);

const template = await readFile(join(distDir, "index.html"), "utf-8");

function fillTemplate({ appHtml, lang, title, headTags }) {
  return template
    .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
    .replace(/<title>[\s\S]*?<\/title>/, title)
    .replace("<!--seo-head-->", headTags)
    .replace("<!--app-html-->", appHtml);
}

function outputFile(path) {
  return path === "/" ? "index.html" : `${path.slice(1)}.html`;
}

async function writePage(file, html) {
  const target = join(distDir, file);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, html);
}

for (const route of SEO_ROUTES) {
  const html = fillTemplate(await render(route.path));
  await writePage(outputFile(route.path), html);
  console.log(`prerendered ${route.path} -> ${outputFile(route.path)}`);
}

await writePage("404.html", fillTemplate(await render("/404")));
console.log("prerendered 404.html");

const today = new Date().toISOString().slice(0, 10);
const urls = SEO_ROUTES.filter((r) => r.indexable).map((r) => {
  const alternates = r.alternate
    ? [
        [r.lang, r.path],
        [r.lang === "en" ? "pt-BR" : "en", r.alternate],
        ["x-default", r.lang === "pt-BR" ? r.path : r.alternate],
      ]
        .map(
          ([hreflang, path]) =>
            `\n    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${absoluteUrl(path)}" />`,
        )
        .join("")
    : "";
  return `  <url>
    <loc>${absoluteUrl(r.path)}</loc>${alternates}
    <lastmod>${today}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority.toFixed(1)}</priority>
  </url>`;
});

await writeFile(
  join(distDir, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`,
);
console.log(`sitemap.xml with ${urls.length} urls`);

await rm(ssrDir, { recursive: true, force: true });
