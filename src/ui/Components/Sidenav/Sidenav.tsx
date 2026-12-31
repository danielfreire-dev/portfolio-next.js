"use client";

import LocaleSwitcher from "./LocaleSwitcher";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import NavigationList from "./NavigationList";
// Import the icons directly — importing from the `../svgs` barrel pulls every
// tech-stack SVG into the layout bundle shipped on every page.
import GitHubIcon from "../svgs/github-square.svg";
import LinkedInIcon from "../svgs/linkedin-square.svg";
import { TransitionLink } from "./TransitionLink";
import LegalLinks from "./LegalLinks";
import ThemeToggle from "../ThemeToggle";
import { useEffect, useRef, useState } from "react";
import MobileSlideBtn from "./MobileSlideBtn";

/**
 * Sidenav - Main sidebar navigation component.
 *
 * Renders a fixed/sticky sidebar containing:
 * - Site logo (rendered as a `<p>` rather than a heading, since every page
 *   including home provides its own `<h1>`) and role title (linked to home)
 * - Navigation links via `NavigationList`
 * - Social icons (GitHub, LinkedIn)
 * - Locale switcher and theme toggle
 * - Footer blurb with attribution and legal links
 *
 * On mobile the sidenav slides in/out via `MobileSlideBtn`; pressing Escape
 * closes the mobile menu and returns focus to its toggle button.
 */
const Sidenav = () => {
	const [isOpen, setIsOpen] = useState<boolean>(false);
	const t = useTranslations("sidenav");
	const toggleRef = useRef<HTMLButtonElement>(null);
	const pathname = usePathname();

	// Close the mobile menu after navigating.
	useEffect(() => setIsOpen(false), [pathname]);

	// While the mobile menu is open, the page behind it is inert and does not scroll.
	useEffect(() => {
		if (!isOpen) return;
		const close = () => setIsOpen(false);
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				close();
				toggleRef.current?.focus();
			}
		};
		const onPointerDown = (e: PointerEvent) => {
			const target = e.target as Element;
			if (!target.closest("#sidenav, [aria-controls='sidenav'], [role='region'], [role='dialog']")) close();
		};
		const root = document.documentElement;
		const nav = document.getElementById("sidenav");
		const main = document.querySelector("main");
		const desktop = window.matchMedia("(min-width: 1024px)");

		main?.toggleAttribute("inert", true);
		root.style.overflow = "hidden";
		document.addEventListener("keydown", onKeyDown);
		document.addEventListener("pointerdown", onPointerDown);
		desktop.addEventListener("change", close);
		return () => {
			main?.removeAttribute("inert");
			root.style.overflow = "";
			document.removeEventListener("keydown", onKeyDown);
			document.removeEventListener("pointerdown", onPointerDown);
			desktop.removeEventListener("change", close);
			// Don't leave focus on a link that is about to be hidden.
			if (!desktop.matches && nav?.contains(document.activeElement)) toggleRef.current?.focus();
		};
	}, [isOpen]);

	return (
		<>
			{/* Before the menu, so Tab moves from the toggle into the menu (WCAG 2.4.3). */}
			<MobileSlideBtn
				ref={toggleRef}
				isOpen={isOpen}
				setIsOpen={setIsOpen}
			/>
			<nav
				id="sidenav"
				className={`fixed lg:sticky top-0 left-0 h-dvh w-64 max-w-[100dvw] z-50 shrink-0 grow-0 p-4 flex flex-col justify-between items-center
				bg-background lg:bg-transparent overflow-y-auto overflow-x-hidden
				max-lg:pb-[calc(var(--cookie-banner-height,0px)+1rem)] max-lg:scroll-pb-[calc(var(--cookie-banner-height,0px)+1rem)]
				transform transition-[translate,visibility] duration-500 ease-in-out
				${isOpen ? "translate-x-0" : "-translate-x-full max-lg:invisible"} lg:translate-x-0`}>
				<div>
					<TransitionLink
						href="/"
						isOpen={isOpen}
						setIsOpen={setIsOpen}>
						<p
							className="text-5xl capitalize flex justify-center max-w-full truncate text-(--primary) mt-5 transition delay-150 duration-900 ease-in-out"
							id="logo">
							{t("header.title")}
						</p>
					</TransitionLink>
					<p
						className="flex justify-center mb-2 capitalize text-lg font-semibold"
						role="doc-subtitle">
						{t("header.role")}
					</p>
				</div>
				<ul className="capitalize">
					<NavigationList
						isOpen={isOpen}
						setIsOpen={setIsOpen}
					/>
				</ul>
				<section className="flex flex-col justify-center">
					<div className="flex justify-center gap-2">
						<a
							href={t("footer.icons.github.link")}
							target="_blank"
							rel="noopener noreferrer"
							className="sidenav-icons hover:scale-140 delay-150 ease-in duration-400"
							aria-label={t("footer.icons.github.ariaLabel")}>
							<GitHubIcon title={t("footer.icons.github.title")} />
						</a>
						<a
							href={t("footer.icons.linkedin.link")}
							target="_blank"
							rel="noopener noreferrer"
							className="sidenav-icons hover:scale-140 delay-150 ease-in duration-400"
							aria-label={t("footer.icons.linkedin.ariaLabel")}>
							<LinkedInIcon title={t("footer.icons.linkedin.title")} />
						</a>
					</div>

					<div className="flex flex-nowrap justify-between">
						<LocaleSwitcher />
						<ThemeToggle />
					</div>

					<footer className="flex justify-center mt-2 whitespace-pre-wrap">
						{t("footer.blurb")}{" "}
						<a
							href="https://github.com/danielfreire-dev/"
							target="_blank"
							rel="noopener noreferrer"
							className="underline capitalize">
							{t("header.title")}
							<span className="sr-only"> (GitHub, {t("a11y.opensInNewTab")})</span>
						</a>
					</footer>
					<LegalLinks />
				</section>
			</nav>
		</>
	);
};

export default Sidenav;
