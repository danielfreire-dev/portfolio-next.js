// ***********************************************************
// This example support/e2e.ts is processed and
// loaded automatically before your test files.
//
// This is a great place to put global configuration and
// behavior that modifies Cypress.
//
// You can change the location of this file or turn off
// automatically serving support files with the
// 'supportFile' configuration option.
//
// You can read more here:
// https://on.cypress.io/configuration
// ***********************************************************

/**
 * Cypress E2E support entry point.
 *
 * Imports custom commands defined in `commands.ts` so they are
 * available globally across all test files. Additional global
 * setup (e.g. accessibility checker) can be uncommented below.
 */

// Import custom commands (metatag, etc.) so they are available in every test
import "./commands";

// Uncomment to enable the accessibility checker plugin globally:
// import "cypress-accessibility-checker";

/**
 * Ignores the head hydration mismatch that Cypress itself causes.
 *
 * Cypress's proxy injects a `<script>` (preceded by a whitespace text node)
 * at the top of every page's `<head>`, so React's hydration sees a `<head>`
 * that differs from the server render and throws "Hydration failed" (React
 * error #418 in production builds). Real browsers never get that markup.
 * Only that error is ignored; every other uncaught exception still fails.
 */
Cypress.on("uncaught:exception", (err) => {
	if (/Hydration failed|Minified React error #418/.test(err.message)) return false;
	return undefined;
});

/**
 * Pre-declines cookie consent before every page load.
 *
 * Writes a "declined everything" choice to the `cookie-consent` localStorage
 * key the CookieBanner reads, so the fixed bottom banner never appears and
 * cannot cover controls such as the sidenav language picker.
 */
Cypress.on("window:before:load", (win) => {
	win.localStorage.setItem(
		"cookie-consent",
		JSON.stringify({ prefs: { analytics: false, social: false, marketing: false }, timestamp: Date.now() }),
	);
});
