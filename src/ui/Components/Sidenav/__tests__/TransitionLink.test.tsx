import { describe, it, expect, vi, beforeEach } from "vitest";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { TransitionLink } from "@/ui/Components/Sidenav/TransitionLink";

vi.mock("next-intl", () => ({ useLocale: () => "en" }));
vi.mock("next/navigation", () => ({ useParams: () => ({}) }));
vi.mock("@/i18n/navigation", () => ({
	Link: ({ children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props}>{children}</a>,
	getPathname: vi.fn(),
	usePathname: () => "/",
	useRouter: () => ({ push: vi.fn() }),
}));

describe("TransitionLink", () => {
	const onStart = vi.fn();

	beforeEach(() => {
		onStart.mockClear();
		document.addEventListener("transition:start", onStart, { once: true });
		render(<TransitionLink href="/about">About</TransitionLink>);
	});

	/** Clicks the link and reports whether the browser default was prevented. */
	const click = (init: MouseEventInit) => {
		const link = screen.getByRole("link");
		const event = createEvent.click(link, init);
		fireEvent(link, event);
		return event.defaultPrevented;
	};

	it("runs the page transition on a plain click", () => {
		expect(click({})).toBe(true);
		expect(onStart).toHaveBeenCalledOnce();
	});

	it.each(["ctrlKey", "metaKey", "shiftKey", "altKey"])("leaves %s+click to the browser", (key) => {
		expect(click({ [key]: true })).toBe(false);
		expect(onStart).not.toHaveBeenCalled();
		document.removeEventListener("transition:start", onStart);
	});
});
