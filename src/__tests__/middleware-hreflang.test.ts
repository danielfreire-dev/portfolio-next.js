import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import middleware from "@/middleware";

/**
 * The real next-intl middleware (not mocked) must not add an hreflang
 * `Link` header: the pages' HTML hreflang tags are the single source, and
 * the header's URLs pointed at redirects (see `routing.alternateLinks`).
 */
const run = (path: string) => middleware(new NextRequest(new URL(path, "https://daniel-freire.com")));

describe("middleware hreflang Link header", () => {
	it.each(["/en", "/en/about", "/pt/sobre", "/pt/servicos/desenvolvimento-web", "/de/portfolio/muraryu"])(
		"is not sent for %s",
		(path) => {
			const res = run(path);
			expect(res.status).toBe(200);
			expect(res.headers.get("link")).toBeNull();
		},
	);
});
