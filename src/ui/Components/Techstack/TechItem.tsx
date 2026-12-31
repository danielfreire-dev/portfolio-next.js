import type { ElementType } from "react";
import { useTranslations } from "next-intl";
import * as SVGs from "../svgs";
import Image from "next/image";

export type Tech = {
	id: string;
	link: string;
	logo: string;
	name: string;
	svgr: string;
	categories: string[];
};

/**
 * Renders a single technology item card linking to its official site.
 *
 * The logo is decorative (`aria-hidden` / empty `alt`); the visible technology
 * name below, plus a visually hidden new-tab notice, is the link's accessible
 * name.
 */
export function TechItem({ tech }: { tech: Tech }) {
	const t = useTranslations("portfolio");
	const SvgComponent = tech.svgr && tech.svgr in SVGs ? (SVGs as Record<string, ElementType>)[tech.svgr] : undefined;

	return (
		<li className="h-full list-none">
			<a
				href={tech.link}
				target="_blank"
				rel="noopener noreferrer"
				className="surface-cards flex flex-col items-center justify-center p-4 hover:scale-105 transition-transform duration-300 h-full text-center group">
				<div className="flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 mb-2">
					{SvgComponent ?
						<SvgComponent
							className="w-full h-full max-w-full max-h-full"
							aria-hidden="true"
						/>
					:	<Image
							src={tech.logo}
							alt=""
							width={80}
							height={80}
							unoptimized
							className="max-h-full max-w-full object-contain"
						/>
					}
				</div>
				<p className="capitalize text-sm sm:text-base font-medium mt-auto">{tech.name}</p>
				<span className="sr-only"> ({t("opensInNewTab")})</span>
			</a>
		</li>
	);
}
