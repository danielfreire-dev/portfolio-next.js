import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { LineMdMoonFilledToSunnyFilledLoopTransition } from "./svgs/sun";
import { LineMdSunnyFilledLoopToMoonFilledLoopTransition } from "./svgs/moon";
import { useThemeStore } from "@/stores/theme-store";

/** Key used to store the theme preference in localStorage. */
const THEME_KEY = "theme";

/** A time, in seconds, by which both icon transitions have finished. */
const ICON_END_SECONDS = 5;

/**
 * Reads the persisted theme preference from localStorage.
 *
 * @returns The stored theme value, or `null` if no preference is saved
 *          or if `localStorage` is unavailable (e.g., during SSR).
 */
function getStoredTheme(): string | null {
	if (typeof window === "undefined") return null;
	try {
		return localStorage.getItem(THEME_KEY);
	} catch {
		return null;
	}
}

/**
 * Persists the theme preference to localStorage.
 *
 * Silently ignores storage errors (e.g., private mode or quota exceeded) so
 * the theme still applies for the current session.
 *
 * @param value - The theme value to store.
 */
function setStoredTheme(value: string): void {
	if (typeof window === "undefined") return;
	try {
		localStorage.setItem(THEME_KEY, value);
	} catch {}
}

/** Applies the theme to both the Zustand store and the `<html>` class list. */
function applyTheme(isDark: boolean, setValue: (value: boolean) => void): void {
	setValue(isDark);
	document.documentElement.classList.toggle("dark", isDark);
}

/**
 * Dark/light theme toggle component.
 *
 * Renders a visually hidden (but focusable per WCAG 2.1.1, since `hidden`
 * would remove it from the tab order) input with `role="switch"` (announced as
 * "Dark mode, switch, on/off") that controls the theme state via Zustand; the
 * visible sun/moon icon is its label.
 *
 * On mount, re-adds the `theme-ready` class to `<html>`: locale switches
 * remount the root `<html>` element and drop `theme-ready` set by the blocking
 * script, without which `html:not(.theme-ready) *` in `globals.css` disables
 * every animation (including the page-transition curtain). It then reads the
 * persisted preference from localStorage; if none exists, falls back to the
 * system `prefers-color-scheme` media query and listens for OS-level changes
 * so the theme stays in sync.
 *
 * The icons are SVG (SMIL) animations, which the CSS reduced-motion rule can't
 * reach, so under `prefers-reduced-motion` the icon is moved straight to its
 * final frame and paused.
 *
 * When toggled, the component immediately writes the choice to three
 * places to eliminate any flash of incorrect theme (FOUC):
 *   1. Zustand store (in-memory, instant)
 *   2. `document.documentElement.classList` (CSS selectors)
 *   3. `localStorage` + a `theme` cookie (survives page reloads and
 *      lets the blocking script in `layout.tsx` apply the correct
 *      class before the first paint)
 */
const ThemeToggle = () => {
	const { isDarkStore, setValue } = useThemeStore();
	const iconRef = useRef<HTMLDivElement>(null);
	const t = useTranslations("sidenav");

	useEffect(() => {
		document.documentElement.classList.add("theme-ready");

		const savedTheme = getStoredTheme();
		if (savedTheme) {
			applyTheme(savedTheme === "dark", setValue);
			return;
		}

		const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
		applyTheme(mediaQuery.matches, setValue);

		const handleChange = (e: MediaQueryListEvent) => {
			if (!getStoredTheme()) {
				applyTheme(e.matches, setValue);
			}
		};

		mediaQuery.addEventListener("change", handleChange);
		return () => mediaQuery.removeEventListener("change", handleChange);
	}, [setValue]);

	useEffect(() => {
		if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const icon = iconRef.current?.querySelector("svg");
		icon?.setCurrentTime?.(ICON_END_SECONDS);
		icon?.pauseAnimations?.();
	}, [isDarkStore]);

	/**
	 * Updates the theme from the toggle input and persists the user's
	 * preference across localStorage, a cookie, and the Zustand store.
	 *
	 * Writing to all three sinks simultaneously ensures the theme is
	 * applied instantly (CSS class toggle), survives page reloads
	 * (cookie for SSR + localStorage for client hydration), and stays
	 * consistent across concurrent tabs (localStorage is per-origin).
	 *
	 * @param e - Change event from the theme toggle checkbox; checked
	 *            means dark theme is active.
	 */
	function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
		const newTheme = e.target.checked;
		applyTheme(newTheme, setValue);

		setStoredTheme(newTheme ? "dark" : "light");

		document.cookie = `theme=${newTheme ? "dark" : "light"};path=/;max-age=31536000;SameSite=Lax`;
	}

	return (
		<>
			<input
				type="checkbox"
				role="switch"
				className="peer sr-only"
				id="theme-toggle"
				aria-label={t("a11y.darkMode")}
				checked={isDarkStore}
				onChange={handleChange}
			/>
			<label
				className="toggle hover:cursor-pointer py-3 px-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-(--primary)"
				htmlFor="theme-toggle">
				<div
					ref={iconRef}
					aria-hidden="true">
					{isDarkStore ?
						<LineMdSunnyFilledLoopToMoonFilledLoopTransition />
					:	<LineMdMoonFilledToSunnyFilledLoopTransition />}
				</div>
			</label>
		</>
	);
};

export default ThemeToggle;
