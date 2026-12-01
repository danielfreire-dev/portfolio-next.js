/**
 * Shape of a single case study's localized content file
 * (`src/content/case-studies/<slug>/<locale>.json`).
 *
 * Optional sections are omitted from the page when absent.  See
 * `plans/case-studies.md` §3 and §5.2 for the template and content rules.
 */

/** A titled item: constraints, approach cards and lessons. */
export interface CaseStudyItem {
	title: string;
	text: string;
}

/** A measured metric shown in the numbers row. */
export interface CaseStudyMetric {
	/** Display value, e.g. "100" or "0.4 s". */
	value: string;
	/** Short label under the value, e.g. "Lighthouse SEO". */
	label: string;
	/** Where the number came from (tool + date).  Not rendered; kept for honesty. */
	source: string;
}

/** An image with its intrinsic size, so the page reserves space (no CLS). */
export interface CaseStudyImage {
	src: string;
	alt: string;
	/** Intrinsic pixel width; the content test checks it against the file. */
	width: number;
	/** Intrinsic pixel height; the content test checks it against the file. */
	height: number;
	/** Optional dark-mode variant; must have the same intrinsic size as `src`. */
	srcDark?: string;
}

/** A screenshot shown in the outcome section. */
export interface CaseStudyScreenshot extends CaseStudyImage {
	caption: string;
	/** Desktop shots span the full width; mobile shots sit in a narrow column. */
	device: "desktop" | "mobile";
}

/** Localized content for one case study. */
export interface CaseStudyContent {
	title: string;
	/** One-line outcome shown under the title. */
	tagline: string;
	seo: { title: string; description: string };
	meta: { client: string; role: string; year: string; stack: string[] };
	hero: CaseStudyImage;
	/** Present only when there are at least 3 real, measured numbers. */
	metrics?: CaseStudyMetric[];
	brief: string[];
	constraints: CaseStudyItem[];
	approach: CaseStudyItem[];
	build?: { body: string[]; stack: { name: string; role: string }[] };
	outcome: { body: string[]; screenshots: CaseStudyScreenshot[] };
	/** 3–5 numbered lessons. */
	lessons: CaseStudyItem[];
	faq?: { q: string; a: string }[];
}
