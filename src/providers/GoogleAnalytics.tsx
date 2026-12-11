"use client";

import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { CONSENT_STORAGE_KEY } from "./CookieBanner";

declare global {
	interface Window {
		gtag: any;
	}
}

/**
 * Google Analytics 4 integration component.
 *
 * Injects the GA4 library script (loaded asynchronously after the page becomes
 * interactive) and the inline initialisation script that sets up `dataLayer`,
 * reads the consent default from the CookieBanner's localStorage entry (`denied`
 * unless analytics consent was previously granted, so returning visitors are
 * tracked without waiting for React to hydrate), and records the initial page
 * view.
 *
 * Tracks `lastTrackedUrl` (null until first render) so subsequent client-side
 * navigations via `usePathname`/`useSearchParams` only report actual URL
 * changes, avoiding duplicate hits from the inline init script or Strict Mode
 * effect re-runs.
 */
export default function GoogleAnalytics({ GA_MEASUREMENT_ID }: { GA_MEASUREMENT_ID: string }) {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const lastTrackedUrl = useRef<string | null>(null);

	useEffect(() => {
		const query = searchParams.toString();
		const url = query ? `${pathname}?${query}` : pathname;

		if (lastTrackedUrl.current === null || lastTrackedUrl.current === url) {
			lastTrackedUrl.current = url;
			return;
		}
		lastTrackedUrl.current = url;

		if (typeof window !== "undefined" && window.gtag) {
			window.gtag("config", GA_MEASUREMENT_ID, {
				page_path: url,
			});
		}
	}, [pathname, searchParams, GA_MEASUREMENT_ID]);

	return (
		<>
			<Script
				strategy="afterInteractive"
				src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
			/>

			<Script
				id="google-analytics"
				strategy="afterInteractive"
				dangerouslySetInnerHTML={{
					__html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                window.gtag = gtag;

                var analyticsGranted = false;
                try {
                    var stored = JSON.parse(localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)}) || 'null');
                    analyticsGranted = !!(stored && stored.prefs && stored.prefs.analytics);
                } catch (e) {}

                gtag('consent', 'default', {
                    'analytics_storage': analyticsGranted ? 'granted' : 'denied'
                });

                gtag('js', new Date());
                gtag('config', '${GA_MEASUREMENT_ID}', {
                    page_path: window.location.pathname + window.location.search,
                });
                `,
				}}
			/>
		</>
	);
}
