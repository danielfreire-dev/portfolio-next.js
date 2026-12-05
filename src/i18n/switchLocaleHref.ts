import { getLocalizedSlug, toEnglishSlug } from "./serviceSlugs";

/**
 * Builds the target for `router.replace()` when the visitor switches language
 * on the current page.
 *
 * `usePathname()` from next-intl returns the route template for dynamic pages
 * (e.g. `/services/[service]`, `/portfolio/[slug]`). Passing that template
 * alone makes next-intl throw "Insufficient params provided for localized
 * pathname", so the switch silently did nothing. For any template with
 * `[param]` segments, the current params are passed along with it:
 *
 * - `service` slugs are translated, since each locale has its own.
 * - Every other param (e.g. a case study `slug`, identical in every locale)
 *   is passed through unchanged.
 * - `locale` is dropped; next-intl takes the target locale from the options.
 *
 * Static paths are returned as-is.
 *
 * @param pathname - The route template from next-intl's `usePathname()`.
 * @param params - The current route params from `useParams()`.
 * @param nextLocale - The locale being switched to.
 */
export function switchLocaleHref(
	pathname: string,
	params: Record<string, string | string[] | undefined>,
	nextLocale: string,
): string | { pathname: string; params: Record<string, string> } {
	if (!pathname.includes("[")) return pathname;

	const routeParams: Record<string, string> = {};
	for (const [key, value] of Object.entries(params ?? {})) {
		if (key === "locale" || typeof value !== "string") continue;
		routeParams[key] = key === "service" ? getLocalizedSlug(toEnglishSlug(value), nextLocale) : value;
	}
	return { pathname, params: routeParams };
}
