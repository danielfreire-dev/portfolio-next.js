import { ThemedImage } from "./ThemedImage";
import type { ReactNode } from "react";
import type { CaseStudyItem, CaseStudyMetric, CaseStudyScreenshot } from "@/content/case-studies/types";

/**
 * A titled case study section with a stable anchor id.
 *
 * Renders a `<section>` labelled by its `<h2>` so each part of the template
 * is a landmark for screen readers, and `scroll-mt` keeps anchored headings
 * clear of the top edge when linked with `#id`.
 */
export function CaseStudySection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
	return (
		<section
			id={id}
			aria-labelledby={`${id}-heading`}
			className="mb-14 scroll-mt-24">
			<h2
				id={`${id}-heading`}
				className="text-2xl! sm:text-3xl! font-bold mb-5">
				{title}
			</h2>
			{children}
		</section>
	);
}

/**
 * Renders a list of paragraphs as body copy.
 *
 * Paragraphs are keyed by their text: content is static and a study never
 * repeats a paragraph verbatim.
 */
export function Prose({ paragraphs }: { paragraphs: string[] }) {
	return (
		<div className="space-y-4">
			{paragraphs.map((p) => (
				<p
					key={p}
					className="text-base leading-relaxed">
					{p}
				</p>
			))}
		</div>
	);
}

/**
 * Renders titled items as numbered cards (approach, lessons).
 *
 * Uses an ordered list so the numbering is semantic; the visible number is
 * decorative (`aria-hidden`) since screen readers already announce the list
 * position.  Neutral tokens only: `--primary` is reserved for emphasis.
 */
export function NumberedCards({ items }: { items: CaseStudyItem[] }) {
	return (
		<ol className="grid gap-4 sm:grid-cols-2">
			{items.map((item, i) => (
				<li
					key={item.title}
					className="surface-cards min-w-0 p-5 flex gap-4">
					<span
						aria-hidden="true"
						className="shrink-0 flex h-8 w-8 items-center justify-center rounded-full border border-(--text-tertiary) text-sm font-semibold tabular-nums">
						{i + 1}
					</span>
					<span className="min-w-0">
						<span className="block font-semibold mb-1">{item.title}</span>
						<span className="block text-sm leading-relaxed text-(--text-tertiary)">{item.text}</span>
					</span>
				</li>
			))}
		</ol>
	);
}

/**
 * Renders titled items as a plain bulleted list (constraints).
 *
 * Lighter than {@link NumberedCards} because constraints have no order.
 */
export function ItemList({ items }: { items: CaseStudyItem[] }) {
	return (
		<ul className="space-y-3">
			{items.map((item) => (
				<li
					key={item.title}
					className="border-l-2 border-(--text-tertiary) pl-4">
					<span className="block font-semibold">{item.title}</span>
					<span className="block text-sm leading-relaxed text-(--text-tertiary)">{item.text}</span>
				</li>
			))}
		</ul>
	);
}

/**
 * Renders the stack as a definition list: technology → its role.
 *
 * A `<dl>` pairs each name with what it does in this project, which reads
 * correctly in screen readers and collapses to one column on mobile.
 */
export function StackList({ stack }: { stack: { name: string; role: string }[] }) {
	return (
		<dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[max-content_1fr] mt-6">
			{stack.map((s) => (
				<div
					key={s.name}
					className="contents">
					<dt className="font-semibold">{s.name}</dt>
					<dd className="text-sm text-(--text-tertiary) mb-2 sm:mb-0 sm:self-center">{s.role}</dd>
				</div>
			))}
		</dl>
	);
}

/**
 * Renders the numbers row: large value over a short label.
 *
 * The heading is visually hidden (the row speaks for itself) but kept for
 * the document outline.  Labels hyphenate and wrap, since long compound
 * words (German "Layoutverschiebung") don't fit a quarter-width card.
 * Metric `source` is intentionally not rendered.
 */
export function MetricsRow({ metrics, heading }: { metrics: CaseStudyMetric[]; heading: string }) {
	return (
		<section
			aria-labelledby="metrics-heading"
			className="mb-14">
			<h2
				id="metrics-heading"
				className="sr-only">
				{heading}
			</h2>
			<dl className="grid grid-cols-2 sm:grid-cols-4 gap-4">
				{metrics.map((m) => (
					<div
						key={m.label}
						className="surface-cards p-4 text-center flex flex-col-reverse">
						<dt className="text-xs uppercase tracking-wide text-(--text-tertiary) mt-1 hyphens-auto wrap-break-word">{m.label}</dt>
						<dd className="text-2xl font-bold tabular-nums">{m.value}</dd>
					</div>
				))}
			</dl>
		</section>
	);
}

/**
 * Renders outcome screenshots as captioned figures.
 *
 * Desktop shots span the full width; mobile shots sit side by side in a
 * narrower grid so a phone screenshot is never blown up to desktop width.
 * Each image carries its intrinsic size so `next/image` reserves space, and
 * swaps to its dark variant in dark mode via {@link ThemedImage}.
 */
export function Screenshots({ screenshots }: { screenshots: CaseStudyScreenshot[] }) {
	return (
		<div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6">
			{screenshots.map((s) => (
				<figure
					key={s.src}
					className={s.device === "desktop" ? "col-span-2 sm:col-span-3" : ""}>
					<ThemedImage
						image={s}
						sizes={s.device === "desktop" ? "(min-width: 768px) 768px, 100vw" : "(min-width: 768px) 256px, 50vw"}
						className="w-full h-auto rounded-md shadow-md"
					/>
					<figcaption className="text-sm text-(--text-tertiary) mt-2 text-center">{s.caption}</figcaption>
				</figure>
			))}
		</div>
	);
}

/**
 * Renders the FAQ as native disclosure widgets.
 *
 * `<details>`/`<summary>` give keyboard and screen-reader support with no
 * client JavaScript.
 */
export function Faq({ faq }: { faq: { q: string; a: string }[] }) {
	return (
		<div className="space-y-3">
			{faq.map((f) => (
				<details
					key={f.q}
					className="surface-cards p-4">
					<summary className="cursor-pointer font-semibold">{f.q}</summary>
					<p className="mt-3 text-sm leading-relaxed">{f.a}</p>
				</details>
			))}
		</div>
	);
}
