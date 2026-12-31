"use client";
import { useState, useCallback } from "react";
import Image from "next/image";
import "@/ui/styles/carousel.css";
import { useTranslations } from "next-intl";
import { TransitionLink } from "./Sidenav/TransitionLink";
import { NavLink } from "../../types";

/** A single slide item in the carousel. */
interface SliderItem {
	alt: string;
	cta: string;
	description: string;
	id: number;
	imageUrl: string;
	title: string;
	url: NavLink["link"];
	loading: "eager" | "lazy" | undefined;
}

/** Props for the carousel component. */
interface SliderProps {
	items: SliderItem[];
}

/** Props for an individual carousel item (mirrors SliderItem). */
interface CarouselItemProps {
	alt: string;
	cta: string;
	description: string;
	id: number;
	imageUrl: string;
	title: string;
	url: NavLink["link"];
	loading: "eager" | "lazy" | undefined;
}

/**
 * Image carousel component.
 *
 * Displays a horizontal sliding carousel with previous/next navigation.
 * Supports infinite looping by rotating the item order in state and creating
 * a unique key per slide using its version number.
 */
export default function Slider({ items }: SliderProps) {
	// The CSS shows the second position, so start with the last item in front to make the first item visible.
	const [slideOrder, setSlideOrder] = useState<number[]>(items.map((_, i) => (i + items.length - 1) % items.length));
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const [isPaused, setIsPaused] = useState(false);
	const [itemVersions, setItemVersions] = useState<Record<string, number>>({});

	/** Advances to the next slide and increments the version for the moved item. */
	const goNext = useCallback(() => {
		setSlideOrder((prev) => {
			const firstItemIndex = prev[0];
			const firstItem = items[firstItemIndex];

			setItemVersions((prevVersions) => ({
				...prevVersions,
				[firstItem.imageUrl]: (prevVersions[firstItem.imageUrl] || 0) + 1,
			}));

			return [...prev.slice(1), firstItemIndex];
		});
	}, [items]);

	/** Moves to the previous slide and increments the version for the moved item. */
	const goPrev = useCallback(() => {
		setSlideOrder((prev) => {
			const lastItemIndex = prev[prev.length - 1];
			const lastItem = items[lastItemIndex];

			setItemVersions((prevVersions) => ({
				...prevVersions,
				[lastItem.imageUrl]: (prevVersions[lastItem.imageUrl] || 0) + 1,
			}));

			return [lastItemIndex, ...prev.slice(0, -1)];
		});
	}, [items]);

	/* useEffect(() => {
		if (isPaused) return;
		// eslint-disable-next-line no-undef
		const timer = setInterval(goNext, 4000);
		// eslint-disable-next-line no-undef
		return () => clearInterval(timer);
	}, [goNext, isPaused]); */

	const i = useTranslations("icons");

	return (
		<section
			className="slider-container"
			aria-roledescription="carousel"
			aria-label={i("carouselLabel")}
			onMouseEnter={() => setIsPaused(true)}
			onMouseLeave={() => setIsPaused(false)}>
			<ul
				className="slider"
				aria-live="polite"
				aria-label={i("carouselSlidesLabel")}>
				{slideOrder.map((itemIndex, position) => {
					const itemSlice: CarouselItemProps = items[itemIndex];
					const uniqueKey = `${itemSlice.imageUrl}-${itemVersions[itemSlice.imageUrl] || 0}`;

					return (
						<li
							className="item"
							key={uniqueKey}>
							<Image
								src={itemSlice.imageUrl}
								alt={itemSlice.alt}
								fill
								// First two slides are full-screen; the third expands next, so it is fetched large ahead of time.
								sizes={position < 3 ? "100vw" : "200px"}
								objectPosition="center"
								style={{
									objectFit: "cover",
								}}
								// The second position covers the first, so it holds the LCP image. next/image rejects priority + lazy.
								priority={position === 1}
								loading={position === 1 ? undefined : itemSlice.loading}
							/>
							<div className="content">
								<h2 className="capitalize">{itemSlice.title}</h2>
								<p>{itemSlice.description}</p>
								<TransitionLink
									href={itemSlice.url}
									className="size-min">
									<button className="content-btn offset overflow-hidden text-ellipsis whitespace-nowrap hover:cursor-pointer">
										{itemSlice.cta}
									</button>
								</TransitionLink>
							</div>
						</li>
					);
				})}
			</ul>

			<div className="nav">
				<button
					onClick={goPrev}
					className="btn prev"
					aria-label={i("leftarrow.label")}>
					<Image
						src={i("leftarrow.src")}
						alt=""
						width={24}
						height={24}
						aria-hidden="true"
					/>
				</button>
				<button
					onClick={goNext}
					className="btn next"
					aria-label={i("rightarrow.label")}>
					<Image
						src={i("rightarrow.src")}
						alt=""
						width={24}
						height={24}
						aria-hidden="true"
					/>
				</button>
			</div>
		</section>
	);
}
