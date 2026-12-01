import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { RELATED, routeForKey, type Lang } from "../seo/routes";

/**
 * Links from a landing page to related converters and bank pages, so visitors
 * and search engines can move between the pages. Rendered in the HTML at build
 * time, so the links are present without JavaScript.
 */
export const RelatedLinks = ({ seoKey }: { seoKey: string }) => {
  const { t, i18n } = useTranslation();
  const lang: Lang = i18n.language.startsWith("en") ? "en" : "pt-BR";
  const related = RELATED[seoKey];
  if (!related) return null;

  const groups = [
    { title: t("related.formats"), keys: related.formats ?? [] },
    { title: t("related.banks"), keys: related.banks ?? [] },
  ]
    .map((group) => ({
      title: group.title,
      routes: group.keys
        .map((key) => routeForKey(key, lang))
        .filter((route): route is NonNullable<typeof route> => Boolean(route)),
    }))
    .filter((group) => group.routes.length > 0);

  if (groups.length === 0) return null;

  return (
    <section className="w-full max-w-3xl mt-16" aria-labelledby="related-heading">
      <h2 id="related-heading" className="text-2xl font-bold text-gray-900 mb-6 text-center">
        {t("related.heading")}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {groups.map((group) => (
          <div key={group.title}>
            <h3 className="font-semibold text-gray-800 mb-3">{group.title}</h3>
            <ul className="flex flex-col gap-2 text-sm">
              {group.routes.map((route) => (
                <li key={route.path}>
                  <Link
                    to={route.path}
                    className="text-blue-700 hover:underline"
                  >
                    {t(`seo.${route.seoKey}.link`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};
