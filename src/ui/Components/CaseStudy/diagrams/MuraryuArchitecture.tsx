/** Localized labels for the muraRyu architecture diagram. */
export interface MuraryuDiagramLabels {
	title: string;
	visitor: string;
	pages: string;
	form: string;
	verify: string;
	lead: string;
	confirmation: string;
}

/** Product names: identical in every locale, so kept out of the translations. */
const TECH = {
	worker: "Cloudflare Worker · OpenNext",
	action: "Server action",
	turnstile: "Turnstile",
	resend: "Resend",
} as const;

/** A labelled box in the diagram. */
interface NodeProps {
	x: number;
	y: number;
	w: number;
	h: number;
	label: string;
	sub?: string;
}

/**
 * Draws one box with a centred label (and optional smaller sub-label).
 *
 * Uses theme tokens for fill, stroke and text so it reads in light and
 * dark mode without separate artwork.
 */
function Node({ x, y, w, h, label, sub }: NodeProps) {
	const cx = x + w / 2;
	return (
		<g>
			<rect
				x={x}
				y={y}
				width={w}
				height={h}
				rx={8}
				fill="var(--surface)"
				stroke="var(--text-tertiary)"
			/>
			<text
				x={cx}
				y={sub ? y + h / 2 - 4 : y + h / 2 + 5}
				textAnchor="middle"
				fontSize={14}
				fontWeight={600}
				fill="var(--text)">
				{label}
			</text>
			{sub && (
				<text
					x={cx}
					y={y + h / 2 + 14}
					textAnchor="middle"
					fontSize={12}
					fill="var(--text-tertiary)">
					{sub}
				</text>
			)}
		</g>
	);
}

/**
 * Draws a straight arrow between two points, with an optional edge label.
 *
 * The arrowhead comes from the shared `<marker>` defined in the diagram.
 * The label sits beside the line's midpoint, offset by `labelOffset` so it
 * never overlaps the stroke.
 */
function Edge({
	from,
	to,
	label,
	labelOffset = [0, -6],
}: {
	from: [number, number];
	to: [number, number];
	label?: string;
	labelOffset?: [number, number];
}) {
	const [x1, y1] = from;
	const [x2, y2] = to;
	return (
		<g>
			<line
				x1={x1}
				y1={y1}
				x2={x2}
				y2={y2}
				stroke="var(--text-tertiary)"
				strokeWidth={1.5}
				markerEnd="url(#muraryu-arrow)"
			/>
			{label && (
				<text
					x={(x1 + x2) / 2 + labelOffset[0]}
					y={(y1 + y2) / 2 + labelOffset[1]}
					textAnchor={labelOffset[0] > 0 ? "start" : "middle"}
					fontSize={11}
					fill="var(--text-tertiary)">
					{label}
				</text>
			)}
		</g>
	);
}

/**
 * Architecture of the muraRyu site: how pages and contact submissions flow.
 *
 * A visitor gets prerendered pages from a Cloudflare Worker (Next.js via
 * OpenNext), grouped inside a dashed Worker container in the diagram.  The
 * contact form posts to a server action, which checks the Turnstile token and
 * then sends two emails through Resend: a lead notification to the owner and a
 * confirmation to the visitor.  Facts verified against the `CondoManagement`
 * repo (`src/lib/sendContactForm.ts`, `wrangler.jsonc`).
 *
 * Rendered as inline SVG with `role="img"` + `<title>` for assistive tech.
 * The wrapper scrolls horizontally on narrow screens instead of shrinking
 * text below legibility.
 */
export function MuraryuArchitecture({ labels }: { labels: MuraryuDiagramLabels }) {
	return (
		<div
			role="region"
			aria-labelledby="muraryu-diagram-title"
			// Focusable so keyboard users can scroll it on narrow screens (WCAG 2.1.1).
			tabIndex={0}
			className="overflow-x-auto my-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary)">
			<svg
				viewBox="0 0 880 300"
				role="img"
				aria-labelledby="muraryu-diagram-title"
				className="min-w-[640px] w-full h-auto">
				<title id="muraryu-diagram-title">{labels.title}</title>
				<defs>
					<marker
						id="muraryu-arrow"
						viewBox="0 0 10 10"
						refX="9"
						refY="5"
						markerWidth="7"
						markerHeight="7"
						orient="auto-start-reverse">
						<path
							d="M0,0 L10,5 L0,10 z"
							fill="var(--text-tertiary)"
						/>
					</marker>
				</defs>

				<rect
					x={180}
					y={20}
					width={300}
					height={260}
					rx={12}
					fill="none"
					stroke="var(--text-tertiary)"
					strokeDasharray="6 4"
				/>
				<text
					x={330}
					y={44}
					textAnchor="middle"
					fontSize={12}
					fill="var(--text-tertiary)">
					{TECH.worker}
				</text>

				<Node
					x={20}
					y={125}
					w={120}
					h={50}
					label={labels.visitor}
				/>
				<Node
					x={220}
					y={65}
					w={220}
					h={50}
					label={labels.pages}
				/>
				<Node
					x={220}
					y={185}
					w={220}
					h={60}
					label={labels.form}
					sub={TECH.action}
				/>
				<Node
					x={540}
					y={40}
					w={130}
					h={50}
					label={TECH.turnstile}
				/>
				<Node
					x={540}
					y={190}
					w={130}
					h={50}
					label={TECH.resend}
				/>
				<Node
					x={710}
					y={140}
					w={160}
					h={50}
					label={labels.lead}
				/>
				<Node
					x={710}
					y={235}
					w={160}
					h={50}
					label={labels.confirmation}
				/>

				<Edge
					from={[140, 140]}
					to={[218, 92]}
				/>
				<Edge
					from={[140, 162]}
					to={[218, 212]}
				/>
				<Edge
					from={[440, 200]}
					to={[560, 92]}
					label={labels.verify}
					labelOffset={[14, 12]}
				/>
				<Edge
					from={[440, 215]}
					to={[538, 215]}
				/>
				<Edge
					from={[670, 205]}
					to={[708, 170]}
				/>
				<Edge
					from={[670, 225]}
					to={[708, 255]}
				/>
			</svg>
		</div>
	);
}
