"use client";

import React, { ComponentProps, useEffect } from "react";
import { useParams } from "next/navigation";
import { useRouter, usePathname, getPathname } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { useLocale } from "next-intl";

/** Identifies the origin of the click for analytics / transition handling. */
type onClickCmdProps = "CtA" | "NavLink" | "MobileNavLink" | "Logo";

/** Props for the TransitionLink component. */
interface TransitionLinkProps extends ComponentProps<typeof Link> {
	/** Optional identifier for the click origin (analytics / transition type). */
	inputdata?: onClickCmdProps;
	/** Whether the mobile sidenav is open (to close it after navigation). */
	isOpen?: boolean;
	/** State setter to close the mobile sidenav after navigation. */
	setIsOpen?: (value: boolean | ((prevVar: boolean) => boolean)) => void;
	/** Accessible label for the link. */
	ariaLabel?: string;
	/** Tooltip text for the link. */
	title?: string;
	/** Additional accessible details for the link. */
}

/**
 * TransitionLink — A navigation link with a page-transition animation.
 *
 * ## Curtain transition flow (event-driven, no timer, no store)
 *
 * 1. **Click** → dispatches `transition:start` so the overlay slides IN
 *    (covering the old `<main>` content).
 * 2. **Wait for `transition:covered`** → the overlay has finished sliding in;
 *    it's safe to navigate underneath the curtain.
 * 3. **`router.push()`** → URL changes, React renders the new page behind
 *    the overlay.
 * 4. **TransitionOverlay detects pathname change** → curtain slides OUT
 *    automatically, revealing the new page.
 * 5. **`useEffect` on `pathname`** → closes the mobile sidenav when the URL
 *    changes after navigation (surviving route changes where TransitionLink
 *    instances for dynamic routes like `/services/[slug]` may unmount).
 *
 * No timer (`sleep`) is used — timing is driven by CSS `animationend` events.
 * The reveal is handled by `TransitionOverlay` watching `pathname` directly
 * (it persists in the layout and survives React reconciliation).
 * No Zustand store.  `<main>` stays a server component.
 *
 * Same-page clicks are ignored to avoid unnecessary animation cycles.
 */
export const TransitionLink = ({
	children,
	href,
	isOpen,
	setIsOpen,
	ariaLabel,
	title,
	className,
	...props
}: TransitionLinkProps) => {
	const router = useRouter();
	const pathname = usePathname();
	const currentParams = useParams();
	const locale = useLocale();

	useEffect(() => {
		if (setIsOpen && isOpen) {
			setIsOpen((prev) => !prev);
		}
	}, [pathname, isOpen, setIsOpen]);

	/**
	 * Handles link click by resolving the target pathname, checking whether it
	 * points to the current page, and running the curtain transition before
	 * navigating.
	 *
	 * Resolves dynamic routes with `getPathname` (using the same API as
	 * `alternates.ts`) so `pathname === resolvedHrefPath` accurately detects
	 * same-page clicks. When navigating to a different page:
	 * 1. Dispatches `transition:start` to slide the curtain in.
	 * 2. Awaits `transition:covered` until the curtain covers old content.
	 * 3. Calls `router.push` with the original `href` object (including params
	 *    for dynamic routes) so next-intl generates the correct localized URL.
	 */
	const HandleTransition = async (e: React.MouseEvent<HTMLAnchorElement, MouseEvent>) => {
		// Let the browser open a new tab/window or download the link.
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
		e.preventDefault();

		const hrefPathname = typeof href === "string" ? href : href.pathname;
		const hrefParams =
			typeof href === "object" && "params" in href ? (href.params as Record<string, string | number>) : undefined;

		const resolvedHrefPath =
			hrefParams ?
				getPathname({ locale, href: { pathname: hrefPathname, params: hrefParams } } as Parameters<
					typeof getPathname
				>[0])
			:	hrefPathname;

		const isSamePage = pathname === resolvedHrefPath;

		if (!isSamePage) {
			document.dispatchEvent(new CustomEvent("transition:start"));

			await new Promise<void>((resolve) => {
				const onCovered = () => {
					document.removeEventListener("transition:covered", onCovered);
					resolve();
				};
				document.addEventListener("transition:covered", onCovered);
			});

			router.push(href as Parameters<typeof router.push>[0]);
		}
		setIsOpen && isOpen && setIsOpen((prev) => !prev);
	};

	return (
		<Link
			{...props}
			href={href}
			onClick={HandleTransition}
			aria-label={ariaLabel}
			title={title}
			className={className || "truncate"}>
			{children}
		</Link>
	);
};
