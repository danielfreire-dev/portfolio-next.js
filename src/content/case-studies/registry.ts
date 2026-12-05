/**
 * Slugs of every case study that has content files.
 *
 * A slug is added here only once `<slug>/<locale>.json` exists for every
 * locale (the content test enforces this).  Slugs are proper names, so they
 * are identical in every locale.
 */
export const CASE_STUDY_SLUGS = ["muraryu", "insurbia", "victo"] as const;

/** Union type derived from the slug list. */
export type CaseStudySlug = (typeof CASE_STUDY_SLUGS)[number];

/** Diagram components available to case studies. */
export type CaseStudyDiagram = "muraryu-architecture";

/** Locale-independent facts about one case study. */
export interface CaseStudyEntry {
	slug: CaseStudySlug;
	/** `draft` studies are visible only in development. */
	status: "draft" | "published";
	liveUrl: string;
	/** ISO date; used by the Article schema and the sitemap. */
	datePublished: string;
	/** ISO date; bump only on meaningful content changes. */
	dateModified: string;
	diagram?: CaseStudyDiagram;
}

/** Registry of all case studies, keyed by slug. */
export const CASE_STUDIES: Record<CaseStudySlug, CaseStudyEntry> = {
	muraryu: {
		slug: "muraryu",
		status: "published",
		liveUrl: "https://muraryu.com",
		datePublished: "2026-12-01T00:00:00.000Z",
		dateModified: "2026-12-01T00:00:00.000Z",
		diagram: "muraryu-architecture",
	},
	insurbia: {
		slug: "insurbia",
		status: "published",
		liveUrl: "https://insurbia.com",
		datePublished: "2026-12-01T00:00:00.000Z",
		dateModified: "2026-12-01T00:00:00.000Z",
	},
	victo: {
		slug: "victo",
		status: "published",
		liveUrl: "https://victo.pages.dev",
		datePublished: "2026-12-04T00:00:00.000Z",
		dateModified: "2026-12-04T00:00:00.000Z",
	},
};

/**
 * Type guard: whether `value` is a known case study slug.
 *
 * Checks membership in {@link CASE_STUDY_SLUGS}, so it narrows untrusted
 * route params and translation values to {@link CaseStudySlug}.
 */
export function isCaseStudySlug(value: unknown): value is CaseStudySlug {
	return typeof value === "string" && (CASE_STUDY_SLUGS as readonly string[]).includes(value);
}

/**
 * Whether a case study may be shown in the current environment.
 *
 * Published studies are always visible.  Drafts are visible only when
 * `nodeEnv` is "development", so they can be previewed locally but never
 * reach production pages, links or the sitemap.
 *
 * @param slug    - Any value; non-slugs are never visible.
 * @param nodeEnv - Defaults to `process.env.NODE_ENV`; injectable for tests.
 * @param entries - Defaults to {@link CASE_STUDIES}; injectable so tests can
 *                  cover drafts even when every real study is published.
 */
export function isCaseStudyVisible(
	slug: unknown,
	nodeEnv: string | undefined = process.env.NODE_ENV,
	entries: Record<CaseStudySlug, Pick<CaseStudyEntry, "status">> = CASE_STUDIES,
): slug is CaseStudySlug {
	if (!isCaseStudySlug(slug)) return false;
	return entries[slug].status === "published" || nodeEnv === "development";
}

/**
 * Returns the slugs of every case study visible in the current environment.
 *
 * Filters {@link CASE_STUDY_SLUGS} through {@link isCaseStudyVisible}.
 */
export function getVisibleCaseStudySlugs(nodeEnv: string | undefined = process.env.NODE_ENV): CaseStudySlug[] {
	return CASE_STUDY_SLUGS.filter((slug) => isCaseStudyVisible(slug, nodeEnv));
}

/**
 * Returns the slugs of every published case study.
 *
 * Used by the sitemap, which must list only production pages regardless of
 * where it is generated.
 */
export function getPublishedCaseStudySlugs(): CaseStudySlug[] {
	return CASE_STUDY_SLUGS.filter((slug) => CASE_STUDIES[slug].status === "published");
}
