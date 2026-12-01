import { describe, it, expect } from "vitest";
import {
	CASE_STUDIES,
	CASE_STUDY_SLUGS,
	getPublishedCaseStudySlugs,
	getVisibleCaseStudySlugs,
	isCaseStudySlug,
	isCaseStudyVisible,
} from "@/content/case-studies/registry";

describe("case study registry", () => {
	it("has unique slugs, each with a matching entry", () => {
		expect(new Set(CASE_STUDY_SLUGS).size).toBe(CASE_STUDY_SLUGS.length);
		for (const slug of CASE_STUDY_SLUGS) expect(CASE_STUDIES[slug].slug).toBe(slug);
	});

	it("uses valid ISO dates, modified on or after published", () => {
		for (const slug of CASE_STUDY_SLUGS) {
			const { datePublished, dateModified } = CASE_STUDIES[slug];
			expect(Number.isNaN(Date.parse(datePublished))).toBe(false);
			expect(Date.parse(dateModified)).toBeGreaterThanOrEqual(Date.parse(datePublished));
		}
	});

	it("uses absolute https live URLs", () => {
		for (const slug of CASE_STUDY_SLUGS) expect(CASE_STUDIES[slug].liveUrl).toMatch(/^https:\/\//);
	});
});

describe("isCaseStudySlug", () => {
	it("accepts known slugs and rejects anything else", () => {
		expect(isCaseStudySlug(CASE_STUDY_SLUGS[0])).toBe(true);
		expect(isCaseStudySlug("nope")).toBe(false);
		expect(isCaseStudySlug(undefined)).toBe(false);
		expect(isCaseStudySlug(42)).toBe(false);
	});
});

describe("isCaseStudyVisible", () => {
	const drafts = CASE_STUDY_SLUGS.filter((s) => CASE_STUDIES[s].status === "draft");
	const published = getPublishedCaseStudySlugs();

	it("shows drafts only in development", () => {
		const slug = CASE_STUDY_SLUGS[0];
		const asDraft = { ...CASE_STUDIES, [slug]: { status: "draft" as const } };
		expect(isCaseStudyVisible(slug, "development", asDraft)).toBe(true);
		expect(isCaseStudyVisible(slug, "production", asDraft)).toBe(false);
		expect(isCaseStudyVisible(slug, "test", asDraft)).toBe(false);
		for (const real of drafts) expect(isCaseStudyVisible(real, "production")).toBe(false);
	});

	it("always shows published studies", () => {
		for (const slug of published) {
			expect(isCaseStudyVisible(slug, "production")).toBe(true);
			expect(isCaseStudyVisible(slug, "development")).toBe(true);
		}
	});

	it("never shows unknown slugs", () => {
		expect(isCaseStudyVisible("nope", "development")).toBe(false);
	});

	it("lists every study in development and only published ones in production", () => {
		expect(getVisibleCaseStudySlugs("development")).toEqual([...CASE_STUDY_SLUGS]);
		expect(getVisibleCaseStudySlugs("production")).toEqual(published);
	});
});
