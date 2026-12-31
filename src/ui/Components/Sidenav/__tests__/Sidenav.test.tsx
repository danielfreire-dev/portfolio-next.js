import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Sidenav from "@/ui/Components/Sidenav/Sidenav";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/ui/Components/Sidenav/TransitionLink", () => ({
	TransitionLink: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/ui/Components/Sidenav/NavigationList", () => ({ default: () => null }));
vi.mock("@/ui/Components/Sidenav/LocaleSwitcher", () => ({ default: () => null }));
vi.mock("@/ui/Components/Sidenav/LegalLinks", () => ({ default: () => null }));
vi.mock("@/ui/Components/svgs/github-square.svg", () => ({ default: () => null }));
vi.mock("@/ui/Components/svgs/linkedin-square.svg", () => ({ default: () => null }));
vi.mock("@/ui/Components/ThemeToggle", () => ({ default: () => null }));

describe("Sidenav mobile menu", () => {
	beforeEach(() => {
		vi.stubGlobal("matchMedia", () => ({
			matches: false,
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
		}));
		render(
			<>
				<Sidenav />
				<main>Page</main>
			</>,
		);
	});

	const toggle = () => screen.getByRole("button", { name: "a11y.menu" });

	it("puts the toggle before the menu, so Tab moves into it", () => {
		const nav = document.getElementById("sidenav")!;
		expect(toggle().compareDocumentPosition(nav)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	});

	it("makes the page inert only while the menu is open", () => {
		const main = document.querySelector("main");
		fireEvent.click(toggle());
		expect(main).toHaveAttribute("inert");
		fireEvent.click(toggle());
		expect(main).not.toHaveAttribute("inert");
	});

	it("closes on Escape and returns focus to the toggle", () => {
		fireEvent.click(toggle());
		fireEvent.keyDown(document, { key: "Escape" });
		expect(toggle()).toHaveAttribute("aria-expanded", "false");
		expect(toggle()).toHaveFocus();
	});
});
