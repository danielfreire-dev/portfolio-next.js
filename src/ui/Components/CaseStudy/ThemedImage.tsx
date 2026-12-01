import Image from "next/image";
import type { CaseStudyImage } from "@/content/case-studies/types";

/** Props for {@link ThemedImage}: the image plus the `next/image` options it varies. */
interface ThemedImageProps {
	image: CaseStudyImage;
	sizes: string;
	className?: string;
	/** Preload as the LCP element (hero only). */
	priority?: boolean;
}

/**
 * Renders a case study image, swapping to its dark variant in dark mode.
 *
 * When `image.srcDark` exists, both variants are rendered and the global
 * `.theme-img-light` / `.theme-img-dark` rules (keyed on `html.dark` and the
 * theme toggle, like the rest of the site) hide the one that doesn't match.
 * A lazy image hidden with `display: none` is never fetched, so off-theme
 * screenshots cost nothing; only the `priority` hero preloads both.
 * Both variants share the same intrinsic size (enforced by the content test).
 */
export function ThemedImage({ image, sizes, className = "", priority = false }: ThemedImageProps) {
	const common = { alt: image.alt, width: image.width, height: image.height, sizes, priority };
	const loading = priority ? undefined : ("lazy" as const);

	if (!image.srcDark) {
		return (
			<Image
				src={image.src}
				{...common}
				loading={loading}
				className={className}
			/>
		);
	}

	return (
		<>
			<Image
				src={image.src}
				{...common}
				loading={loading}
				className={`theme-img-light ${className}`}
			/>
			<Image
				src={image.srcDark}
				{...common}
				loading={loading}
				className={`theme-img-dark ${className}`}
			/>
		</>
	);
}
