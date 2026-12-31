import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TransitionLink } from "@/ui/Components/Sidenav/TransitionLink";
import { generateArticleSchema, generateBreadcrumbSchema } from "@/ui/Components/StructuredData";
import { getCanonicalUrl } from "@/i18n/alternates";
import { buildPageMetadata } from "@/i18n/pageMetadata";
import { CASE_STUDIES, getVisibleCaseStudySlugs, isCaseStudyVisible } from "@/content/case-studies/registry";
import { loadCaseStudy, readingMinutes } from "@/content/case-studies/load";
import { CaseStudyHero } from "@/ui/Components/CaseStudy/CaseStudyHero";
import {
	CaseStudySection,
	Faq,
	ItemList,
	MetricsRow,
	NumberedCards,
	Prose,
	Screenshots,
	StackList,
} from "@/ui/Components/CaseStudy/parts";
import { MuraryuArchitecture, type MuraryuDiagramLabels } from "@/ui/Components/CaseStudy/diagrams/MuraryuArchitecture";

interface Props {
	params: Promise<{ locale: Locale; slug: string }>;
}

/** Only slugs returned by `generateStaticParams` exist; anything else 404s. */
export const dynamicParams = false;

/**
 * Generates static route params for every case study visible in this
 * environment.  Drafts are only visible in development, so a production
 * build never pre-renders an unpublished study.
 */
export function generateStaticParams() {
	return getVisibleCaseStudySlugs().map((slug) => ({ slug }));
}

/** Builds the localized href object for a case study route. */
const studyHref = (slug: string) => ({ pathname: "/portfolio/[slug]", params: { slug } }) as const;

/**
 * Loads the title and tagline of every other case study visible in this
 * environment, for the "more case studies" links at the end of the page.
 *
 * Without these links a study is reachable only from the portfolio page,
 * so each one had a single internal link pointing at it.
 */
async function loadOtherCaseStudies(slug: string, locale: Locale) {
	const others = await Promise.all(
		getVisibleCaseStudySlugs()
			.filter((other) => other !== slug)
			.map(async (other) => {
				const content = await loadCaseStudy(other, locale);
				return content ? { slug: other, title: content.title, tagline: content.tagline } : null;
			}),
	);
	return others.filter((study) => study !== null);
}

/**
 * Generates localized metadata for a case study page.
 *
 * Loads the study's content for the locale and builds title, description,
 * canonical and hreflang alternates (slugs are identical in every locale).
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale, slug } = await params;
	if (!isCaseStudyVisible(slug)) return { title: "Case study not found" };
	const content = await loadCaseStudy(slug, locale);
	if (!content) return { title: "Case study not found" };

	return buildPageMetadata({
		href: studyHref(slug),
		locale,
		title: content.seo.title,
		description: content.seo.description,
		keywords: ["case study", "web development", content.title, ...content.meta.stack],
	});
}

/**
 * Case study page — long-form write-up of one client website.
 *
 * Renders the fixed template from `plans/case-studies.md`: hero, optional
 * numbers row, brief, constraints, approach, optional build section (with an
 * optional diagram), outcome, lessons and optional FAQ.  The call to action
 * is the site-wide `<Cta />` the layout renders after every page.  Content comes
 * from `src/content/case-studies/<slug>/<locale>.json`; UI labels from the
 * `caseStudy` message namespace.  Emits breadcrumb and Article JSON-LD.
 *
 * Route: /[locale]/portfolio/[slug]
 */
export default async function CaseStudyPage({ params }: Props) {
	const { locale, slug } = await params;
	setRequestLocale(locale);

	if (!isCaseStudyVisible(slug)) notFound();
	const content = await loadCaseStudy(slug, locale);
	if (!content) notFound();

	const entry = CASE_STUDIES[slug];
	const t = await getTranslations({ locale, namespace: "caseStudy" });
	const tGlobal = await getTranslations({ locale });
	const canonicalUrl = getCanonicalUrl(studyHref(slug), locale);
	const otherStudies = await loadOtherCaseStudies(slug, locale);

	return (
		<>
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(
						generateBreadcrumbSchema([
							{ name: tGlobal("breadcrumbs.home"), href: getCanonicalUrl("/", locale) },
							{ name: tGlobal("metadata.title.portfolio"), href: getCanonicalUrl("/portfolio", locale) },
							{ name: content.title, href: canonicalUrl },
						]),
					),
				}}
			/>
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(
						generateArticleSchema({
							headline: content.seo.title,
							description: content.seo.description,
							url: canonicalUrl,
							image: content.hero.src,
							locale,
							datePublished: entry.datePublished,
							dateModified: entry.dateModified,
							subjectName: content.title,
							subjectUrl: entry.liveUrl,
						}),
					),
				}}
			/>
			<article className="mx-auto w-full max-w-3xl px-4 sm:px-6 text-left">
				<TransitionLink
					href="/portfolio"
					className="inline-flex items-center gap-1 text-sm text-(--text-hover) hover:text-(--text) transition-colors mb-8 whitespace-nowrap">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						className="h-4 w-4"
						fill="none"
						viewBox="0 0 24 24"
						stroke="currentColor"
						strokeWidth={2}
						aria-hidden="true">
						<path
							strokeLinecap="round"
							strokeLinejoin="round"
							d="M15 19l-7-7 7-7"
						/>
					</svg>
					{t("backToPortfolio")}
				</TransitionLink>

				<CaseStudyHero
					content={content}
					liveUrl={entry.liveUrl}
					labels={{
						client: t("client"),
						role: t("role"),
						year: t("year"),
						stack: t("stack"),
						liveSite: t("liveSite"),
						opensInNewTab: tGlobal("portfolio.opensInNewTab"),
						readTime: t("readTime", { minutes: readingMinutes(content) }),
					}}
				/>

				{content.metrics && content.metrics.length >= 3 && (
					<MetricsRow
						metrics={content.metrics}
						heading={t("metrics")}
					/>
				)}

				<CaseStudySection
					id="brief"
					title={t("brief")}>
					<Prose paragraphs={content.brief} />
				</CaseStudySection>

				<CaseStudySection
					id="constraints"
					title={t("constraints")}>
					<ItemList items={content.constraints} />
				</CaseStudySection>

				<CaseStudySection
					id="approach"
					title={t("approach")}>
					<NumberedCards items={content.approach} />
				</CaseStudySection>

				{content.build && (
					<CaseStudySection
						id="build"
						title={t("build")}>
						<Prose paragraphs={content.build.body} />
						{entry.diagram === "muraryu-architecture" && (
							<MuraryuArchitecture labels={t.raw("diagrams.muraryu") as MuraryuDiagramLabels} />
						)}
						<StackList stack={content.build.stack} />
					</CaseStudySection>
				)}

				<CaseStudySection
					id="outcome"
					title={t("outcome")}>
					<Prose paragraphs={content.outcome.body} />
					<Screenshots screenshots={content.outcome.screenshots} />
				</CaseStudySection>

				<CaseStudySection
					id="lessons"
					title={t("lessons")}>
					<NumberedCards items={content.lessons} />
				</CaseStudySection>

				{content.faq && content.faq.length > 0 && (
					<CaseStudySection
						id="faq"
						title={t("faq")}>
						<Faq faq={content.faq} />
					</CaseStudySection>
				)}

				{otherStudies.length > 0 && (
					<CaseStudySection
						id="more-case-studies"
						title={t("moreCaseStudies")}>
						<ul className="grid gap-4 sm:grid-cols-2">
							{otherStudies.map((study) => (
								<li
									key={study.slug}
									className="surface-cards min-w-0 p-5">
									<TransitionLink
										href={studyHref(study.slug)}
										className="block font-semibold mb-1 underline-offset-4 hover:underline">
										{study.title}
									</TransitionLink>
									<p className="text-sm leading-relaxed text-(--text-hover)">{study.tagline}</p>
								</li>
							))}
						</ul>
					</CaseStudySection>
				)}
			</article>
		</>
	);
}
