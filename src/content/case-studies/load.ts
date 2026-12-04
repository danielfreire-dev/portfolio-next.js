import type { CaseStudyContent } from "./types";
import type { CaseStudySlug } from "./registry";
import type { routing } from "@/i18n/routing";

/** Average adult silent-reading speed used for the reading-time estimate. */
const WORDS_PER_MINUTE = 220;

/** A locale the site is served in. */
type SiteLocale = (typeof routing.locales)[number];

/** Lazily imports one content file; each call site is a separate chunk. */
type ContentLoader = () => Promise<{ default: unknown }>;

/**
 * One explicit `import()` per study and locale.
 *
 * Deliberately not a template-path import (`${slug}/${locale}.json`): webpack
 * resolves those by scanning the folder at compile time, and Next's
 * persistent dev cache can keep a stale scan, so a newly added study folder
 * 404s until the cache is cleared.  Explicit imports are tracked file by
 * file, and the `Record` types make TypeScript reject a study or locale that
 * is missing here.
 */
const LOADERS: Record<CaseStudySlug, Record<SiteLocale, ContentLoader>> = {
	muraryu: {
		en: () => import("./muraryu/en.json"),
		pt: () => import("./muraryu/pt.json"),
		da: () => import("./muraryu/da.json"),
		pl: () => import("./muraryu/pl.json"),
		de: () => import("./muraryu/de.json"),
		cs: () => import("./muraryu/cs.json"),
	},
	insurbia: {
		en: () => import("./insurbia/en.json"),
		pt: () => import("./insurbia/pt.json"),
		da: () => import("./insurbia/da.json"),
		pl: () => import("./insurbia/pl.json"),
		de: () => import("./insurbia/de.json"),
		cs: () => import("./insurbia/cs.json"),
	},
	victo: {
		en: () => import("./victo/en.json"),
		pt: () => import("./victo/pt.json"),
		da: () => import("./victo/da.json"),
		pl: () => import("./victo/pl.json"),
		de: () => import("./victo/de.json"),
		cs: () => import("./victo/cs.json"),
	},
};

/**
 * Loads the localized content for one case study.
 *
 * Looks up the explicit loader for `slug` and `locale` in {@link LOADERS} and
 * awaits it.  An unknown locale (or slug, from untyped callers) has no loader
 * and resolves to `null`, which the page turns into a 404.
 *
 * @param slug   - A known case study slug.
 * @param locale - A supported locale.
 * @returns The parsed content, or `null` if there is no file for that pair.
 */
export async function loadCaseStudy(slug: CaseStudySlug, locale: string): Promise<CaseStudyContent | null> {
	const loader = (LOADERS[slug] as Partial<Record<string, ContentLoader>> | undefined)?.[locale];
	if (!loader) return null;
	return (await loader()).default as CaseStudyContent;
}

/**
 * Counts the words a reader actually reads in a case study.
 *
 * Collects every visible prose string (tagline, paragraphs, item titles and
 * texts, FAQ, screenshot captions) and splits on whitespace.  Metadata,
 * alt text and metric sources are excluded since they are not body copy.
 */
export function countWords(content: CaseStudyContent): number {
	const items = (list: { title: string; text: string }[] = []) => list.flatMap((i) => [i.title, i.text]);
	const strings = [
		content.tagline,
		...content.brief,
		...items(content.constraints),
		...items(content.approach),
		...(content.build?.body ?? []),
		...(content.build?.stack ?? []).flatMap((s) => [s.name, s.role]),
		...content.outcome.body,
		...content.outcome.screenshots.map((s) => s.caption),
		...items(content.lessons),
		...(content.faq ?? []).flatMap((f) => [f.q, f.a]),
	];
	return strings.join(" ").split(/\s+/).filter(Boolean).length;
}

/**
 * Estimated reading time in whole minutes (minimum 1).
 *
 * Divides {@link countWords} by {@link WORDS_PER_MINUTE} and rounds up.
 */
export function readingMinutes(content: CaseStudyContent): number {
	return Math.max(1, Math.ceil(countWords(content) / WORDS_PER_MINUTE));
}
