"use client";

import { useEffect, useState, useCallback, useRef } from "react";
// Use Next's raw pathname, not next-intl's: next-intl maps dynamic URLs back to
// their route template (e.g. "/services/[service]"), so navigating between two
// service pages would never change the value and the curtain would stay down.
import { usePathname } from "next/navigation";

type Phase = "idle" | "covering" | "uncovering";

/**
 * TransitionOverlay — A curtain that slides in to cover `<main>` and slides
 * out to reveal the new page underneath.
 *
 * ## How it works (event-driven + pathname watcher, no store)
 *
 * 1. **`transition:start`** → Phase = `"covering"` → overlay slides IN.
 * 2. **Animation ends** → dispatches `transition:covered` so TransitionLink
 *    knows it's safe to navigate.
 * 3. **Pathname changes** → The overlay detects the URL change directly
 *    (it lives in the layout and persists across navigations, surviving React
 *    reconciliation even when TransitionLink instances unmount). Initial mount
 *    is skipped via `isInitialMount` so it only reacts to actual navigation
 *    changes; if the curtain is covering, it auto-transitions to `"uncovering"`.
 * 4. **Animation ends** → Phase = `"idle"` → overlay unmounts (rendering
 *    nothing while idle to avoid an empty DOM node).
 *
 * `<main>` remains a server component — only this thin overlay is client-side.
 */
export function TransitionOverlay() {
	const [phase, setPhase] = useState<Phase>("idle");
	const pathname = usePathname();
	const isInitialMount = useRef(true);

	useEffect(() => {
		if (isInitialMount.current) {
			isInitialMount.current = false;
			return;
		}
		if (phase === "covering") {
			setPhase("uncovering");
		}
	}, [pathname]);

	/** Fires when the slide-in or slide-out CSS animation completes. */
	const onAnimationEnd = useCallback(() => {
		if (phase === "covering") {
			document.dispatchEvent(new CustomEvent("transition:covered"));
		} else if (phase === "uncovering") {
			setPhase("idle");
		}
	}, [phase]);

	useEffect(() => {
		const onStart = () => setPhase("covering");

		document.addEventListener("transition:start", onStart);

		return () => {
			document.removeEventListener("transition:start", onStart);
		};
	}, []);

	if (phase === "idle") return null;

	return (
		<div
			aria-hidden="true"
			className={`absolute inset-0 z-50 bg-(--background) ${
				phase === "covering" ? "animate-slide-in-cover" : "animate-slide-out-cover"
			}`}
			onAnimationEnd={onAnimationEnd}
		/>
	);
}
