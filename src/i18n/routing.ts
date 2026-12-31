import { defineRouting } from "next-intl/routing";

/**
 * Internationalization routing configuration for the portfolio.
 *
 * Defines supported locales, the default fallback locale, and localized
 * pathname mappings for every route in the application.
 */
export const routing = defineRouting({
	/** All locales the application supports. */
	locales: ["pt", "en", "da", "pl", "de", "cs"],

	/** Default locale used when no locale matches the request. */
	defaultLocale: "en",

	/**
	 * Don't let the middleware send an hreflang `Link` response header.
	 *
	 * Every page already emits correct hreflang tags in its HTML via
	 * `getAlternates`.  next-intl's header duplicated them with different
	 * URLs: an unprefixed `x-default` (e.g. `/about`, which redirects to
	 * `/en/about`), the current locale's service slug in every other locale
	 * (e.g. `/en/services/desenvolvimento-web`, which 308-redirects) and the
	 * request's own protocol.  Crawlers then saw two URLs per language, many
	 * of them redirects.
	 */
	alternateLinks: false,

	/** Pathname-based routing with per-locale overrides. */
	pathnames: {
		"/": "/",
		"/about": {
			pt: "/sobre",
			da: "/om",
			pl: "/o-mnie",
			de: "/ueber-mich",
			cs: "/o-mne",
		},
		"/portfolio": {
			pt: "/portfolio",
			da: "/portfolio",
			pl: "/portfolio",
			de: "/portfolio",
			cs: "/portfolio",
		},
		"/portfolio/[slug]": {
			pt: "/portfolio/[slug]",
			da: "/portfolio/[slug]",
			pl: "/portfolio/[slug]",
			de: "/portfolio/[slug]",
			cs: "/portfolio/[slug]",
		},
		"/contact": {
			pt: "/contactos",
			da: "/kontakt",
			pl: "/kontakt",
			de: "/kontakt",
			cs: "/kontakt",
		},
		"/privacy-policy": {
			pt: "/politica-privacidade",
			da: "/privatlivspolitik",
			pl: "/polityka-prywatnosci",
			de: "/datenschutz",
			cs: "/ochrana-osobnich-udaju",
		},
		"/services": {
			pt: "/servicos",
			da: "/ydelser",
			pl: "/uslugi",
			de: "/dienstleistungen",
			cs: "/sluzby",
		},
		"/services/[service]": {
			pt: "/servicos/[service]",
			da: "/ydelser/[service]",
			pl: "/uslugi/[service]",
			de: "/dienstleistungen/[service]",
			cs: "/sluzby/[service]",
		},
		"/sitemap.xml": {
			pt: "/sitemap.xml",
			da: "/sitemap.xml",
			pl: "/sitemap.xml",
			de: "/sitemap.xml",
			cs: "/sitemap.xml",
		},
		"/robots.txt": {
			pt: "/robots.txt",
			da: "/robots.txt",
			pl: "/robots.txt",
			de: "/robots.txt",
			cs: "/robots.txt",
		},
		"/404": {
			pt: "/404",
			da: "/404",
			pl: "/404",
			de: "/404",
			cs: "/404",
		},
		"/prices": {
			pt: "/precos",
			da: "/priser",
			pl: "/cennik",
			de: "/preise",
			cs: "/ceny",
		},
	},
});
