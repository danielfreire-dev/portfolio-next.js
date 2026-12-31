import { Dictionary } from "@/types";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Suspense } from "react";
import { WebsiteCardSkeleton } from "./Skeletons";
import { TransitionLink } from "./Sidenav/TransitionLink";
import { isCaseStudyVisible } from "@/content/case-studies/registry";

/** A single website or project entry from the `portfolio` translations. */
type PortfolioItem = Dictionary["portfolio"]["websites" | "projects"][number];

/**
 * Portfolio cards section.
 *
 * Renders two collections ("websites" and "projects") from translation data.
 * Each item displays a title and screenshot (one shared link), demo/github
 * links, and a summary.  When an item has a case study visible in this
 * environment, the title + screenshot link opens the study (same tab) and a
 * third "Case study" link is added next to demo/github; otherwise the shared
 * link opens the live site in a new tab.
 * The internal `collectionMap` helper transforms a named translation key into
 * a list of card elements, keeping the JSX for both collections DRY.
 */
const WebsiteCards = () => {
	const t = useTranslations("portfolio");
	const c = useTranslations("caseStudy");

	/**
	 * Returns the internal href of an item's case study, or `undefined`.
	 *
	 * Reads the optional `caseStudy` slug from the translation item and only
	 * returns a route when that study is visible in this environment (drafts
	 * are dev-only), so production never links to an unpublished study.
	 */
	const caseStudyHref = (item: PortfolioItem) => {
		const slug = "caseStudy" in item ? item.caseStudy : undefined;
		return isCaseStudyVisible(slug) ? ({ pathname: "/portfolio/[slug]", params: { slug } } as const) : undefined;
	};

	/**
	 * Renders the title + screenshot shared by both link variants.
	 *
	 * The first card in each collection loads eagerly to improve LCP.  When
	 * the item has a `srcDark` screenshot, both are rendered and the global
	 * `.theme-img-light` / `.theme-img-dark` rules show the one matching the
	 * active theme (a hidden lazy image is never fetched).
	 */
	const cardFace = (item: PortfolioItem, index: number) => {
		const imageClass = "transition-transform delay-150 duration-500 group-hover:scale-110 website-card-image";
		const loading = index === 0 ? "eager" : "lazy";
		const srcDark = "srcDark" in item ? item.srcDark : undefined;
		return (
			<>
				<h3 className="capitalize text-xl mb-1 group-hover:underline font-semibold">{item.title}</h3>
				<Image
					src={item.src}
					alt=""
					width={1600}
					height={900}
					className={srcDark ? `theme-img-light ${imageClass}` : imageClass}
					loading={loading}
				/>
				{srcDark && (
					<Image
						src={srcDark}
						alt=""
						width={1600}
						height={900}
						className={`theme-img-dark ${imageClass}`}
						loading={loading}
					/>
				)}
			</>
		);
	};

	/**
	 * Maps a named translation collection ("websites" or "projects") to an
	 * array of portfolio card elements.
	 *
	 * Reads the raw translation array for the given key and renders each item
	 * as a card with an image, title (sharing one link so keyboard and
	 * screen-reader users meet each project once instead of twice), demo/GitHub
	 * links, and summary text. The first card in each collection is loaded
	 * eagerly to improve LCP; all subsequent cards use lazy loading. Each card
	 * is wrapped in Suspense with a `WebsiteCardSkeleton` fallback to avoid
	 * layout shift.
	 *
	 * @param items - The translation key identifying the collection.
	 * @returns An array of JSX card elements.
	 */
	const collectionMap = (items: "websites" | "projects") => {
		return t.raw(`${items}`).map((item: PortfolioItem, index: number) => {
			const studyHref = caseStudyHref(item);
			return (
				<Suspense
					fallback={<WebsiteCardSkeleton />}
					key={item.title}>
					<div className="w-full max-w-lg last:mr-0 mb-6 p-3 surface-cards">
						{studyHref ?
							<TransitionLink
								href={studyHref}
								className="group block overflow-hidden shadow-md">
								{cardFace(item, index)}
							</TransitionLink>
						:	<a
								href={item.link}
								target="_blank"
								rel="noopener noreferrer"
								className="group block overflow-hidden shadow-md"
								aria-label={`${item.title} - ${t("opensInNewTab")}`}>
								{cardFace(item, index)}
							</a>
						}

						<div className="mt-4 box-border">
							<div className="flex flex-wrap justify-center gap-1 mb-1">
								<a
									href={item.link}
									target="_blank"
									rel="noopener noreferrer"
									className={`${item.link ? "" : "hidden"} demo hover:underline`}
									aria-label={`${item.demo}: ${item.title} - ${t("opensInNewTab")}`}>
									{item.demo}
								</a>
								<a
									href={item.github}
									target="_blank"
									rel="noopener noreferrer"
									className={`${item.github ? "" : "hidden"} github hover:underline`}
									aria-label={`GitHub: ${item.title} - ${t("opensInNewTab")}`}
									// eslint-disable-next-line i18next/no-literal-string
								>
									GitHub
								</a>
								{studyHref && (
									<TransitionLink
										href={studyHref}
										className="case-study hover:underline"
										ariaLabel={`${c("link")}: ${item.title}`}>
										{c("link")}
									</TransitionLink>
								)}
							</div>
							<small className="block text-(--text-hover) text-sm wrap-break-word mt-1">{item.summary}</small>
						</div>
					</div>
				</Suspense>
			);
		});
	};

	return (
		<div className="mx-4 sm:mx-15 text-center flex flex-col justify-center">
			<h2>{t("websites-title")}</h2>
			<section className="flex flex-row flex-wrap justify-center gap-x-7 websites-title">
				{collectionMap("websites")}
			</section>
			<h2>{t("projects-title")}</h2>
			<section className="flex flex-row flex-wrap justify-center gap-x-7 projects-title">
				{collectionMap("projects")}
			</section>
		</div>
	);
};

export default WebsiteCards;
