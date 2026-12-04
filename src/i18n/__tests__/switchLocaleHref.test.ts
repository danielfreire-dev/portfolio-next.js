import { describe, it, expect } from "vitest";
import { switchLocaleHref } from "@/i18n/switchLocaleHref";
import { getPathname } from "@/i18n/navigation";

describe("switchLocaleHref", () => {
	it("returns static paths unchanged", () => {
		expect(switchLocaleHref("/about", { locale: "en" }, "pt")).toBe("/about");
	});

	it("translates the service slug for the target locale", () => {
		expect(switchLocaleHref("/services/[service]", { locale: "en", service: "web-development" }, "pt")).toEqual({
			pathname: "/services/[service]",
			params: { service: "desenvolvimento-web" },
		});
	});

	it("passes the case study slug through unchanged", () => {
		expect(switchLocaleHref("/portfolio/[slug]", { locale: "en", slug: "victo" }, "de")).toEqual({
			pathname: "/portfolio/[slug]",
			params: { slug: "victo" },
		});
	});

	it("drops the locale param and non-string params", () => {
		const href = switchLocaleHref("/portfolio/[slug]", { locale: "en", slug: "muraryu", extra: ["a", "b"] }, "pl");
		expect(href).toEqual({ pathname: "/portfolio/[slug]", params: { slug: "muraryu" } });
	});

	// The bug this guards against: next-intl throws on a template without params.
	it.each([
		["/portfolio/[slug]", { locale: "en", slug: "insurbia" }, "cs", "/cs/portfolio/insurbia"],
		["/services/[service]", { locale: "en", service: "web-development" }, "de", "/de/dienstleistungen/webentwicklung"],
		["/about", { locale: "en" }, "pt", "/pt/sobre"],
	])("produces a href next-intl can resolve: %s → %s", (template, params, locale, expected) => {
		const href = switchLocaleHref(template, params, locale) as Parameters<typeof getPathname>[0]["href"];
		expect(getPathname({ href, locale })).toBe(expected);
	});
});
