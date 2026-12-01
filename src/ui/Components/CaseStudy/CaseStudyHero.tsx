import { ThemedImage } from "./ThemedImage";
import type { CaseStudyContent } from "@/content/case-studies/types";

/** Localized labels the hero needs (resolved by the page). */
export interface CaseStudyHeroLabels {
	client: string;
	role: string;
	year: string;
	stack: string;
	liveSite: string;
	opensInNewTab: string;
	readTime: string;
}

/**
 * Case study hero: title, one-line outcome, project facts and screenshot.
 *
 * The facts render as a `<dl>` (client, role, year, stack) so each value is
 * announced with its label.  The live-site link opens in a new tab and says
 * so to assistive tech.  The hero image (with its dark variant, if any)
 * loads with high priority because it is the page's LCP element.
 */
export function CaseStudyHero({
	content,
	liveUrl,
	labels,
}: {
	content: CaseStudyContent;
	liveUrl: string;
	labels: CaseStudyHeroLabels;
}) {
	const facts = [
		{ label: labels.client, value: content.meta.client },
		{ label: labels.role, value: content.meta.role },
		{ label: labels.year, value: content.meta.year },
		{ label: labels.stack, value: content.meta.stack.join(" · ") },
	];

	return (
		<header className="mb-12">
			<h1 className="text-3xl sm:text-5xl font-bold mb-3">{content.title}</h1>
			<p className="text-lg sm:text-xl leading-snug mb-6">{content.tagline}</p>

			<dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6 text-sm">
				{facts.map((f) => (
					<div key={f.label}>
						<dt className="text-xs uppercase tracking-wide text-(--text-tertiary)">{f.label}</dt>
						<dd className="font-medium mt-1">{f.value}</dd>
					</div>
				))}
			</dl>

			<p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm mb-8">
				<a
					href={liveUrl}
					target="_blank"
					rel="noopener noreferrer"
					className="demo underline font-semibold"
					aria-label={`${labels.liveSite} - ${labels.opensInNewTab}`}>
					{labels.liveSite}
				</a>
				<span className="text-(--text-tertiary)">{labels.readTime}</span>
			</p>

			<ThemedImage
				image={content.hero}
				sizes="(min-width: 768px) 768px, 100vw"
				className="w-full h-auto rounded-md shadow-md"
				priority
			/>
		</header>
	);
}
