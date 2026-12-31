/**
 * Accessibility E2E tests for the portfolio site.
 *
 * Scans every page in the sitemap, plus the privacy and 404 pages (which are
 * not in it), with axe-core and fails on any WCAG 2.x A or AA violation, and on
 * AAA contrast outside brand fills. New pages are covered as soon as they are in
 * the sitemap. axe can't judge everything, so passing here doesn't replace
 * keyboard and screen reader checks.
 *
 * @module accessibility.cy
 */
import type { AxeResults, ElementContext, RunOptions } from "axe-core";

type Theme = "light" | "dark";
type Device = "desktop" | "mobile";
type View = { theme: Theme; device: Device };

/** Privacy policy path per locale. */
const PRIVACY_PATHS: Record<string, string> = {
	pt: "/pt/politica-privacidade",
	en: "/en/privacy-policy",
	da: "/da/privatlivspolitik",
	pl: "/pl/polityka-prywatnosci",
	de: "/de/datenschutz",
	cs: "/cs/ochrana-osobnich-udaju",
};

const SIZES: Record<Device, [number, number]> = { desktop: [1280, 800], mobile: [390, 844] };

/** Two views cover both themes and both layouts; English gets every combination. */
const VIEWS: View[] = [
	{ theme: "light", device: "desktop" },
	{ theme: "dark", device: "mobile" },
];
const ENGLISH_VIEWS: View[] = [...VIEWS, { theme: "light", device: "mobile" }, { theme: "dark", device: "desktop" }];

const AXE_OPTIONS: RunOptions = {
	runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
	// Text also meets the AAA contrast level (7:1), except on brand fills.
	rules: { "color-contrast-enhanced": { enabled: true } },
	resultTypes: ["violations"],
	elementRef: true,
	// Third-party frames (Turnstile) aren't ours to fix.
	iframes: false,
};

/**
 * Text on the brand's orange fill is held to AA (4.5:1), not AAA: the orange is
 * a fixed brand colour, and in light mode even black text only reaches 6:1 on it.
 */
const BRAND_FILL = "[data-brand-fill]";

/** The logo is exempt from contrast rules (WCAG 1.4.3, logotypes). */
const AXE_CONTEXT: ElementContext = { exclude: ["#logo"] };

describe("Accessibility audits", () => {
	let axeSource: string;

	before(() => {
		cy.readFile("node_modules/axe-core/axe.min.js", { log: false }).then((source: string) => {
			axeSource = source;
		});
	});

	afterEach(() => {
		cy.wrap(null, { log: false }).then(() => emulate([]));
	});

	/** Sets emulated media features in Chromium browsers; an empty list resets them. */
	const emulate = (features: { name: string; value: string }[]) =>
		Cypress.automation("remote:debugger:protocol", {
			command: "Emulation.setEmulatedMedia",
			params: { features },
		});

	/**
	 * Applies a theme and viewport size. The theme goes through the visitor's
	 * system preference, which the site follows until a theme is picked. Reduced
	 * motion makes sure no text is scanned halfway through a fade.
	 */
	const setView = ({ theme, device }: View) => {
		cy.viewport(...SIZES[device]);
		cy.wrap(null, { log: false }).then(() =>
			emulate([
				{ name: "prefers-color-scheme", value: theme },
				{ name: "prefers-reduced-motion", value: "reduce" },
			]),
		);
	};

	/** Waits until the page shows the given theme. */
	const expectTheme = (theme: Theme) => {
		cy.get("html").should(theme === "dark" ? "have.class" : "not.have.class", "dark");
	};

	/**
	 * Runs axe on the current page and yields one line per failing element.
	 * `prepare` runs right before the scan, so React can't re-render in between.
	 */
	const scan = (label: string, prepare?: (doc: Document) => void) =>
		cy.window({ log: false }).then({ timeout: 60_000 }, async (win) => {
			const page = win as unknown as {
				eval: (code: string) => void;
				axe?: { run: (context: ElementContext, options: RunOptions) => Promise<AxeResults> };
			};
			if (!page.axe) page.eval(axeSource);
			prepare?.(win.document);
			const { violations, passes } = await page.axe!.run(AXE_CONTEXT, AXE_OPTIONS);
			expect(passes.length, `rules that ran on ${label}`).to.be.greaterThan(0);
			return violations.flatMap(({ id, help, nodes }) =>
				nodes
					.filter((node) => id !== "color-contrast-enhanced" || !node.element?.closest(BRAND_FILL))
					.map((node) => `${label}: ${id} (${help}) at ${node.target.join(" ")}`),
			);
		});

	/**
	 * Clicks once React has hydrated the element. A click that lands earlier
	 * does nothing on this site, which made the form check fail now and then.
	 */
	const clickWhenReady = (selector: string) => {
		cy.get(selector).should(($element) => {
			expect(
				Object.keys($element[0]).some((key) => key.startsWith("__reactProps")),
				`${selector} is ready`,
			).to.equal(true);
		});
		cy.get(selector).click();
	};

	/** Fails with the whole list, so one run shows everything there is to fix. */
	const expectNoProblems = (problems: string[]) => {
		if (problems.length > 0) throw new Error(`${problems.length} accessibility problems:\n${problems.join("\n")}`);
	};

	it("should report a problem that is really there", () => {
		cy.visit("/en");
		scan("/en", (doc) => doc.body.append(doc.createElement("button"))).then((problems) => {
			expect(problems.join("\n")).to.contain("button-name");
		});
	});

	describe("every page", () => {
		for (const [locale, privacyPath] of Object.entries(PRIVACY_PATHS)) {
			for (const view of locale === "en" ? ENGLISH_VIEWS : VIEWS) {
				it(`should have no violations in ${locale}, ${view.theme} ${view.device}`, () => {
					const problems: string[] = [];
					setView(view);

					cy.request("/sitemap.xml").then(({ body }) => {
						const paths = [...(body as string).matchAll(/<loc>([^<]+)<\/loc>/g)]
							.map(([, url]) => new URL(url).pathname)
							.filter((path) => path.split("/")[1] === locale);
						expect(paths.length, `${locale} pages in the sitemap`).to.be.greaterThan(5);

						for (const path of [...paths, privacyPath, `/${locale}/no-such-page`]) {
							cy.visit(path, { failOnStatusCode: false });
							cy.get("html").should("have.attr", "lang", locale);
							expectTheme(view.theme);
							scan(path).then((found) => {
								problems.push(...found);
							});
						}
					});

					cy.then(() => expectNoProblems(problems));
				});
			}
		}
	});

	describe("states that only appear after an action", () => {
		for (const view of ENGLISH_VIEWS) {
			it(`should have no violations with contact form errors showing, ${view.theme} ${view.device}`, () => {
				setView(view);
				cy.visit("/en/contact");
				expectTheme(view.theme);
				clickWhenReady("#contact-form");
				cy.get("#firstName").should("have.attr", "aria-invalid", "true");
				scan("contact form errors").then(expectNoProblems);
			});
		}

		for (const view of ENGLISH_VIEWS.filter(({ device }) => device === "mobile")) {
			it(`should have no violations with the mobile menu open, ${view.theme}`, () => {
				setView(view);
				cy.visit("/en");
				expectTheme(view.theme);
				clickWhenReady("[aria-controls='sidenav']");
				cy.get("[aria-controls='sidenav']").should("have.attr", "aria-expanded", "true");
				scan("mobile menu").then(expectNoProblems);
			});
		}
	});

	it("should have the main landmarks", () => {
		cy.visit("/en");
		cy.get("main").should("exist");
		cy.get("nav").should("exist");
		cy.get("header").should("exist");
	});

	it("should have labels associated with the contact form inputs", () => {
		cy.visit("/en/contact");
		for (const id of ["firstName", "email", "message"]) {
			cy.get(`label[for="${id}"]`).should("exist");
		}
	});
});
