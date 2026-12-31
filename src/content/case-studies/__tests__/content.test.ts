import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { routing } from "@/i18n/routing";
import { SITE_NAME } from "@/i18n/pageMetadata";
import { CASE_STUDY_SLUGS } from "@/content/case-studies/registry";
import type { CaseStudyContent } from "@/content/case-studies/types";

const CONTENT_DIR = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.resolve(__dirname, "../../../../public");

/**
 * Reads and parses one case study content file.
 *
 * Uses the filesystem rather than `import()` so a missing file fails with a
 * clear path in the assertion message.
 */
function read(slug: string, locale: string): CaseStudyContent {
	return JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, slug, `${locale}.json`), "utf8"));
}

/**
 * Reads a WebP file's intrinsic size from its RIFF header.
 *
 * Supports the three WebP bitstream formats: extended (`VP8X`, 24-bit
 * minus-one sizes), lossy (`VP8 `, 14-bit sizes after the frame tag) and
 * lossless (`VP8L`, 14-bit minus-one sizes packed into 4 bytes).
 */
function webpSize(file: string): { width: number; height: number } {
	const b = fs.readFileSync(file);
	const chunk = b.toString("ascii", 12, 16);
	if (chunk === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
	if (chunk === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
	if (chunk === "VP8L") {
		const bits = b.readUInt32LE(21);
		return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
	}
	throw new Error(`Unsupported WebP chunk ${chunk} in ${file}`);
}

/**
 * Describes a value's structure without its text: object keys (recursively),
 * array lengths and primitive types.
 *
 * Two locales of the same study must produce identical shapes, so a missing
 * section or an extra lesson in one translation fails the test.
 */
function shape(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(shape);
	if (value && typeof value === "object") {
		return Object.fromEntries(
			Object.keys(value)
				.sort()
				.map((k) => [k, shape((value as Record<string, unknown>)[k])]),
		);
	}
	return typeof value;
}

/**
 * Collects every string in a value, with its dotted path, recursively.
 *
 * Used to assert no string in a content file is empty.
 */
function strings(value: unknown, at = ""): Array<[string, string]> {
	if (typeof value === "string") return [[at, value]];
	if (Array.isArray(value)) return value.flatMap((v, i) => strings(v, `${at}[${i}]`));
	if (value && typeof value === "object") {
		return Object.entries(value).flatMap(([k, v]) => strings(v, at ? `${at}.${k}` : k));
	}
	return [];
}

describe.each(CASE_STUDY_SLUGS)("case study %s", (slug) => {
	it.each(routing.locales)("has a %s content file", (locale) => {
		expect(fs.existsSync(path.join(CONTENT_DIR, slug, `${locale}.json`)), `${slug}/${locale}.json`).toBe(true);
	});

	it("has the same structure in every locale", () => {
		const base = shape(read(slug, "en"));
		for (const locale of routing.locales) {
			expect(shape(read(slug, locale)), `${slug}/${locale}.json`).toEqual(base);
		}
	});

	describe.each(routing.locales)("%s", (locale) => {
		const content = read(slug, locale);

		it("has a search title and description within SEO length limits", () => {
			// The layout appends " | Daniel Freire" to the title; crawlers flag
			// titles over 70 characters and descriptions outside 100–160.
			expect(`${content.seo.title} | ${SITE_NAME}`.length).toBeLessThanOrEqual(70);
			expect(content.seo.description.length).toBeGreaterThanOrEqual(100);
			expect(content.seo.description.length).toBeLessThanOrEqual(160);
		});

		it("has no empty strings", () => {
			const empty = strings(content).filter(([, s]) => !s.trim());
			expect(empty.map(([p]) => p)).toEqual([]);
		});

		it("has all required sections", () => {
			expect(content.title).toBeTruthy();
			expect(content.tagline).toBeTruthy();
			expect(content.seo.title).toBeTruthy();
			expect(content.seo.description).toBeTruthy();
			expect(content.brief.length).toBeGreaterThan(0);
			expect(content.constraints.length).toBeGreaterThan(0);
			expect(content.approach.length).toBeGreaterThan(0);
			expect(content.outcome.body.length).toBeGreaterThan(0);
		});

		it("has 3–5 lessons", () => {
			expect(content.lessons.length).toBeGreaterThanOrEqual(3);
			expect(content.lessons.length).toBeLessThanOrEqual(5);
		});

		it("omits metrics or has at least 3, each with a source", () => {
			if (content.metrics === undefined) return;
			expect(content.metrics.length).toBeGreaterThanOrEqual(3);
			for (const m of content.metrics) expect(m.source.trim()).not.toBe("");
		});

		it("only references images (and dark variants) that exist under public/, with their real size", () => {
			const images = [content.hero, ...content.outcome.screenshots];
			for (const img of images) {
				const file = path.join(PUBLIC_DIR, img.src);
				expect(fs.existsSync(file), img.src).toBe(true);
				if (file.endsWith(".webp")) {
					expect(webpSize(file), img.src).toEqual({ width: img.width, height: img.height });
				}
				if (img.srcDark) {
					const dark = path.join(PUBLIC_DIR, img.srcDark);
					expect(fs.existsSync(dark), img.srcDark).toBe(true);
					if (dark.endsWith(".webp")) {
						expect(webpSize(dark), img.srcDark).toEqual({ width: img.width, height: img.height });
					}
				}
			}
		});

		it("never names the location (site-wide copy rule)", () => {
			const text = strings(content)
				.map(([, s]) => s)
				.join(" ");
			expect(text).not.toMatch(/portugal|lisbo[an]|lisabon|lissabon|lizbon|lisszabon/i);
		});
	});
});
