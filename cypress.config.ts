import { createRequire } from "node:module";
import { defineConfig } from "cypress";

// package.json sets "type": "module", so Cypress loads this config as ESM where
// the global `require` is undefined. The accessibility plugin is CommonJS-only.
const require = createRequire(import.meta.url);

/**
 * Cypress configuration for E2E testing.
 *
 * Defines the E2E test runner settings, including a plugin event handler
 * that registers the `cypress-accessibility-checker` plugin for automated
 * accessibility audits during tests.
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
    /**
     * Registers Node event listeners for Cypress plugins.
     * @param on - Cypress event registration function
     * @param config - Cypress configuration object
     */
    setupNodeEvents(on, config) {
      on("task", {
        // Register the accessibility checker plugin as a Cypress task
        accessibilityChecker: require("cypress-accessibility-checker/plugin"),
      });
    },
  },
});
