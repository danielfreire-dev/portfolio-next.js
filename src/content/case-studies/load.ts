import type { CaseStudyContent } from "./types";
import type { CaseStudySlug } from "./registry";

/** Average adult silent-reading speed used for the reading-time estimate. */
const WORDS_PER_MINUTE = 220;

/**
 * Loads the localized content for one case study.
 *
 * Uses a dynamic import with a template path (same pattern as
 * `src/i18n/request.ts`) so the bundler includes every
 * `<slug>/<locale>.json` file without a hand-maintained import list.
 *
 * @param slug   - A known case study slug.
 * @param locale - A supported locale.
 * @returns The parsed content, or `null` if the file does not exist.
 */
export async function loadCaseStudy(slug: CaseStudySlug, locale: string): Promise<CaseStudyContent | null> {
	try {
		return (await import(`@/content/case-studies/${slug}/${locale}.json`)).default as CaseStudyContent;
	} catch {
		return null;
	}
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
