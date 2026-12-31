"use client";

import { useTranslations } from "next-intl";
import { useState, useEffect, useCallback, useRef } from "react";
import styles from "@/ui/styles/CookieBanner.module.css";

/** Granular consent categories the user can toggle. */
type ConsentPrefs = {
	analytics: boolean;
	social: boolean;
	marketing: boolean;
};

/** localStorage key holding the consent choice (also read by GoogleAnalytics). */
export const CONSENT_STORAGE_KEY = "cookie-consent";
const STORAGE_KEY = CONSENT_STORAGE_KEY;

/**
 * Reads previously-saved cookie consent preferences from localStorage.
 *
 * Prevents the consent banner from re-appearing on subsequent visits by
 * hydrating the user's prior consent choices. Returns `null` when running
 * server-side (SSR) or when the stored JSON is malformed, so the component
 * treats the user as a first-time visitor.
 *
 * @returns The saved consent preferences or `null` if unavailable.
 */
function loadConsent(): { prefs: ConsentPrefs } | null {
	if (typeof window === "undefined") return null;
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as { prefs?: ConsentPrefs };
		if (!parsed.prefs) return null;
		return { prefs: parsed.prefs };
	} catch {
		return null;
	}
}

/**
 * Persists cookie consent preferences to localStorage.
 *
 * Saves the user's consent choices alongside a timestamp so the banner can
 * stay hidden on future visits. Silently ignores storage failures (quota
 * exceeded, private browsing restrictions) rather than blocking the UX.
 *
 * @param prefs - The consent preferences to persist.
 */
function saveConsent(prefs: ConsentPrefs) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify({ prefs, timestamp: Date.now() }));
	} catch {}
}

/**
 * Pushes the user's analytics choice to Google Analytics consent mode.
 *
 * Called whenever the user makes or changes a choice (Accept All, Decline
 * All, or the granular Manage modal), so revoking consent after granting it
 * takes effect immediately. Stored consent on later visits is applied by the
 * GoogleAnalytics init script itself, before any hit is sent.
 *
 * @param granted - Whether analytics storage is allowed.
 */
function updateAnalyticsConsent(granted: boolean) {
	if (typeof window !== "undefined" && window.gtag) {
		window.gtag("consent", "update", { analytics_storage: granted ? "granted" : "denied" });
	}
}

/**
 * Root providers wrapper that replaces the `react-cookie-manager` library.
 *
 * Renders a fixed bottom cookie-consent banner (message + Accept All / Decline
 * All / Manage / privacy-policy buttons). The Manage button opens a modal with a
 * backdrop, modal panel, category toggles for Essential (always enabled,
 * read-only), Analytics, Social, and Advertising cookies, and action buttons.
 *
 * Accessibility: sets `scrollPaddingBottom` while the banner is visible so
 * focus-driven scrolling stops above the fixed banner (WCAG 2.4.11), and
 * manages modal focus by moving focus into the dialog, trapping Tab inside it,
 * closing on Escape, and returning focus to the opener on close.
 *
 * Consent is persisted to `localStorage` so the banner stays hidden once the
 * user has made a choice. Granting analytics consent calls `window.gtag` to
 * update Google Analytics consent defaults. The banner
 * stays hidden until localStorage has been read, to avoid a flash.
 */
export function Providers({ children }: { children: React.ReactNode }) {
	const t = useTranslations("cookies");

	const [showBanner, setShowBanner] = useState(false);
	const [showManage, setShowManage] = useState(false);
	const [consent, setConsent] = useState<ConsentPrefs>({
		analytics: false,
		social: false,
		marketing: false,
	});
	const bannerRef = useRef<HTMLDivElement>(null);
	const dialogRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const stored = loadConsent();
		if (stored) {
			setConsent(stored.prefs);
		} else {
			setShowBanner(true);
		}
	}, []);

	const grantAll = useCallback(() => {
		const prefs: ConsentPrefs = { analytics: true, social: true, marketing: true };
		setConsent(prefs);
		saveConsent(prefs);
		setShowBanner(false);
		updateAnalyticsConsent(true);
	}, []);

	const declineAll = useCallback(() => {
		const prefs: ConsentPrefs = { analytics: false, social: false, marketing: false };
		setConsent(prefs);
		saveConsent(prefs);
		setShowBanner(false);
		updateAnalyticsConsent(false);
	}, []);

	const handleManageSave = useCallback(() => {
		saveConsent(consent);
		setShowBanner(false);
		setShowManage(false);
		updateAnalyticsConsent(consent.analytics);
	}, [consent]);

	useEffect(() => {
		if (!showBanner || !bannerRef.current) return;
		const root = document.documentElement;
		const banner = bannerRef.current;
		// Kept in sync on resize and zoom; the mobile menu reads the CSS variable.
		const update = () => {
			const height = `${banner.offsetHeight + 24}px`;
			root.style.scrollPaddingBottom = height;
			root.style.setProperty("--cookie-banner-height", height);
		};
		update();
		window.addEventListener("resize", update);
		return () => {
			window.removeEventListener("resize", update);
			root.style.scrollPaddingBottom = "";
			root.style.removeProperty("--cookie-banner-height");
		};
	}, [showBanner]);

	useEffect(() => {
		if (!showManage || !dialogRef.current) return;
		const dialog = dialogRef.current;
		const opener = document.activeElement as HTMLElement | null;
		const focusables = () =>
			Array.from(dialog.querySelectorAll<HTMLElement>("button, a[href], input:not([disabled])"));
		focusables()[0]?.focus();

		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.preventDefault();
				setShowManage(false);
				return;
			}
			if (e.key !== "Tab") return;
			const items = focusables();
			const first = items[0];
			const last = items[items.length - 1];
			if (e.shiftKey && document.activeElement === first) {
				e.preventDefault();
				last?.focus();
			} else if (!e.shiftKey && document.activeElement === last) {
				e.preventDefault();
				first?.focus();
			}
		};
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("keydown", onKeyDown);
			if (opener?.isConnected) opener.focus();
		};
	}, [showManage]);

	return (
		<>
			{/* Before the page content, so keyboard users reach it first. */}
			{showBanner && (
					<div
						ref={bannerRef}
						className={`fixed bottom-4 inset-x-4 lg:left-[calc(var(--spacing)*64+1rem)] z-99999 mx-auto max-w-5xl max-h-[50dvh] overflow-y-auto rounded-xl sm:rounded-none ${styles?.banner ?? ""}`}
						style={{
							borderTop: "3px solid var(--primary)",
							boxShadow: "0 -4px 24px rgba(0, 0, 0, 0.18)",
						}}
						role="region"
						aria-label={t("title")}>
						<div
							className="px-4 py-3 sm:px-6 sm:py-4 mx-auto max-w-5xl flex flex-col gap-3 sm:gap-4"
							style={{ backgroundColor: "var(--surface)", color: "var(--text)" }}>
							<div className="flex-1 min-w-0">
								<h2
									className="text-[1.5rem]! font-semibold mb-0.5"
									style={{ color: "var(--text)" }}>
									{t("title")}
								</h2>
								<p
									className="text-xs sm:text-sm leading-relaxed"
									style={{ color: "var(--text)" }}>
									{t("message")}
								</p>
							</div>

							<div className="flex flex-wrap items-center gap-2 shrink-0">
								<button
									onClick={grantAll}
									type="button"
									data-brand-fill
									className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary)"
									style={{
										backgroundColor: "var(--primary)",
										color: "var(--on-primary)",
									}}>
									{t("buttonText")}
								</button>
								<button
									onClick={declineAll}
									type="button"
									className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary)"
									style={{
										backgroundColor: "var(--surface-hover)",
										color: "var(--text)",
									}}>
									{t("declineButtonText")}
								</button>
								<button
									onClick={() => setShowManage(true)}
									type="button"
									className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary)"
									style={{
										backgroundColor: "var(--surface-hover)",
										color: "var(--text)",
									}}>
									{t("manageButtonText")}
								</button>
								<a
									href={t("privacyurl")}
									className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary) underline underline-offset-2"
									style={{ color: "var(--text)" }}>
									{t("privacyPolicyText")}
								</a>
							</div>
						</div>
					</div>
				)
			}

			{children}

			{showManage && (
				<div
					ref={dialogRef}
					className="fixed inset-0 z-99999 flex items-center justify-center p-4"
					role="dialog"
					aria-modal="true"
					aria-labelledby="cookie-manage-title">
					<div
						className={`absolute inset-0 ${styles?.backdrop ?? ""}`}
						onClick={() => setShowManage(false)}
						aria-hidden="true"
					/>

					<div
						className="relative w-full max-w-lg rounded-xl shadow-lg p-5 sm:p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
						style={{
							backgroundColor: "var(--surface)",
							color: "var(--text)",
						}}>
						<h2
							id="cookie-manage-title"
							className="text-[1.5rem]! font-semibold"
							style={{ color: "var(--text)" }}>
							{t("manageTitle")}
						</h2>
						<p
							className="text-sm leading-relaxed"
							style={{ color: "var(--text)" }}>
							{t("manageMessage")}
						</p>

						<div className="flex items-center justify-between py-2 border-b border-black/10">
							<div>
								<h3
									className="text-[1.25rem]! font-medium"
									style={{ color: "var(--text)" }}>
									{t("manageEssentialTitle")}
								</h3>
								<p
									className="text-xs"
									style={{ color: "var(--text-hover)" }}>
									{t("manageEssentialSubtitle")}
								</p>
								<p
									className="text-xs mt-0.5"
									style={{ color: "var(--text-hover)" }}>
									{t("manageEssentialStatus")}
								</p>
							</div>
							<div className={`${styles?.toggle ?? ""} ${styles?.toggleChecked ?? ""} ${styles?.toggleDisabled ?? ""}`}>
								<input
									type="checkbox"
									checked
									disabled
									className={styles?.toggleInput ?? ""}
									aria-label={t("manageEssentialTitle")}
								/>
								<span className={styles?.toggleKnob ?? ""} />
							</div>
						</div>

						<div className="flex items-center justify-between py-2 border-b border-black/10">
							<div>
								<h3
									className="text-[1.25rem]! font-medium"
									style={{ color: "var(--text)" }}>
									{t("manageAnalyticsTitle")}
								</h3>
								<p
									className="text-xs"
									style={{ color: "var(--text-hover)" }}>
									{t("manageAnalyticsSubtitle")}
								</p>
							</div>
							<div className={`${styles?.toggle ?? ""} ${consent.analytics ? (styles?.toggleChecked ?? "") : ""}`}>
								<input
									type="checkbox"
									checked={consent.analytics}
									onChange={(e) => setConsent((c) => ({ ...c, analytics: e.target.checked }))}
									className={styles?.toggleInput ?? ""}
									aria-label={t("manageAnalyticsTitle")}
								/>
								<span className={styles?.toggleKnob ?? ""} />
							</div>
						</div>

						<div className="flex items-center justify-between py-2 border-b border-black/10">
							<div>
								<h3
									className="text-[1.25rem]! font-medium"
									style={{ color: "var(--text)" }}>
									{t("manageSocialTitle")}
								</h3>
								<p
									className="text-xs"
									style={{ color: "var(--text-hover)" }}>
									{t("manageSocialSubtitle")}
								</p>
							</div>
							<div className={`${styles?.toggle ?? ""} ${consent.social ? (styles?.toggleChecked ?? "") : ""}`}>
								<input
									type="checkbox"
									checked={consent.social}
									onChange={(e) => setConsent((c) => ({ ...c, social: e.target.checked }))}
									className={styles?.toggleInput ?? ""}
									aria-label={t("manageSocialTitle")}
								/>
								<span className={styles?.toggleKnob ?? ""} />
							</div>
						</div>

						<div className="flex items-center justify-between py-2 border-b border-black/10">
							<div>
								<h3
									className="text-[1.25rem]! font-medium"
									style={{ color: "var(--text)" }}>
									{t("manageAdvertTitle")}
								</h3>
								<p
									className="text-xs"
									style={{ color: "var(--text-hover)" }}>
									{t("manageAdvertSubtitle")}
								</p>
							</div>
							<div className={`${styles?.toggle ?? ""} ${consent.marketing ? (styles?.toggleChecked ?? "") : ""}`}>
								<input
									type="checkbox"
									checked={consent.marketing}
									onChange={(e) => setConsent((c) => ({ ...c, marketing: e.target.checked }))}
									className={styles?.toggleInput ?? ""}
									aria-label={t("manageAdvertTitle")}
								/>
								<span className={styles?.toggleKnob ?? ""} />
							</div>
						</div>

						<div className="flex flex-wrap justify-end gap-2 mt-2">
							<button
								onClick={() => setShowManage(false)}
								type="button"
								className="px-4 py-2 text-sm font-medium rounded-lg transition-colors hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary)"
								style={{
									backgroundColor: "var(--surface-hover)",
									color: "var(--text)",
								}}>
								{t("manageCancelButtonText")}
							</button>
							<button
								onClick={handleManageSave}
								type="button"
								data-brand-fill
								className="px-4 py-2 text-sm font-semibold rounded-lg transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary)"
								style={{
									backgroundColor: "var(--primary)",
									color: "var(--on-primary)",
								}}>
								{t("manageSaveButtonText")}
							</button>
						</div>
					</div>
				</div>
			)}
		</>
	);
}
