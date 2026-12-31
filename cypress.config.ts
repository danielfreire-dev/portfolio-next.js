import { defineConfig } from "cypress";

/**
 * Cypress configuration for E2E testing.
 *
 * Accessibility audits (`cypress/e2e/accessibility.cy.ts`) use axe-core
 * directly, so they need no plugin here.
 */
export default defineConfig({
  e2e: {
    // Specs visit relative paths so they test the locally served build, not production.
    // Override with CYPRESS_BASE_URL when needed.
    baseUrl: "http://localhost:3000",
    // Desktop viewport: the default 1000px is under Tailwind's `lg` (1024px),
    // where the sidenav collapses into a hidden mobile drawer.
    viewportWidth: 1280,
    viewportHeight: 800,
  },
});
