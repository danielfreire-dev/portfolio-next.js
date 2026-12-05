import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { countWords, loadCaseStudy, readingMinutes } from "@/content/case-studies/load";
import { CASE_STUDY_SLUGS } from "@/content/case-studies/registry";
import { routing } from "@/i18n/routing";
import type { CaseStudyContent } from "@/content/case-studies/types";

/** Minimal content fixture: every prose field holds a known word count. */
const fixture: CaseStudyContent = {
	title: "Not counted",
	tagline: "one two",
	seo: { title: "Not counted", description: "Not counted" },
	meta: { client: "x", role: "x", year: "x", stack: ["x"] },
	hero: { src: "/x.webp", alt: "Not counted", width: 1, height: 1 },
	brief: ["three four five"],
	constraints: [{ title: "six", text: "seven" }],
	approach: [{ title: "eight", text: "nine" }],
	outcome: {
		body: ["ten"],
		screenshots: [{ src: "/x.webp", alt: "Not counted", width: 1, height: 1, caption: "eleven", device: "desktop" }],
	},
	lessons: [{ title: "twelve", text: "thirteen" }],
};

describe("countWords", () => {
	it("counts body copy and skips metadata, SEO and alt text", () => {
		expect(countWords(fixture)).toBe(13);
	});

	it("includes optional build and FAQ sections when present", () => {
		const withExtras = {
			...fixture,
			build: { body: ["a b"], stack: [{ name: "c", role: "d e" }] },
			faq: [{ q: "f", a: "g h" }],
		};
		expect(countWords(withExtras)).toBe(13 + 5 + 3);
	});
});

describe("readingMinutes", () => {
	it("is at least one minute", () => {
		expect(readingMinutes(fixture)).toBe(1);
	});

	it("rounds up at 220 words per minute", () => {
		const long = { ...fixture, brief: [Array(221 - 10).fill("w").join(" ")] };
		expect(countWords(long)).toBe(221);
		expect(readingMinutes(long)).toBe(2);
	});
});

describe("loadCaseStudy", () => {
	it("loads an existing study", async () => {
		const content = await loadCaseStudy("muraryu", "en");
		expect(content?.title).toBe("MuraRyu");
	});

	it("returns null for a missing locale file", async () => {
		expect(await loadCaseStudy("muraryu", "xx")).toBeNull();
	});

	it("returns null for an unknown slug from an untyped caller", async () => {
		expect(await loadCaseStudy("nope" as never, "en")).toBeNull();
	});

	// Every registered study must have a working loader for every locale, and
	// each loader must point at that study's own file (no copy-paste mix-ups).
	it.each(CASE_STUDY_SLUGS.flatMap((slug) => routing.locales.map((locale) => [slug, locale] as const)))(
		"loads %s/%s.json",
		async (slug, locale) => {
			const file = path.resolve(__dirname, "..", slug, `${locale}.json`);
			expect(await loadCaseStudy(slug, locale)).toEqual(JSON.parse(fs.readFileSync(file, "utf8")));
		},
	);
});
