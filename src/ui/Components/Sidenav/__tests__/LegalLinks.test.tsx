import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/test-utils";
import LegalLinks from "@/ui/Components/Sidenav/LegalLinks";

// Mock next-intl
vi.mock("next-intl", () => ({
	useTranslations: () => {
		const t = (key: string): string => {
			const map: Record<string, string> = {
				"legal.privacyLink": "/privacy-policy",
				"legal.privacyName": "Privacy",
			};
			return map[key] ?? key;
		};
		return t;
	},
	NextIntlClientProvider: ({ children }: { children: React.ReactNode }) => children as React.ReactElement,
}));

// Mock TransitionLink
vi.mock("@/ui/Components/Sidenav/TransitionLink", () => ({
	TransitionLink: ({
		href,
		children,
	}: {
		href: string;
		children: React.ReactNode;
	}) => (
		<a href={href}>{children}</a>
	),
}));

describe("LegalLinks", () => {
	it("should render the privacy policy link", () => {
		renderWithProviders(<LegalLinks />);
		const link = screen.getByRole("link");
		expect(link).toBeInTheDocument();
		expect(link).toHaveTextContent("Privacy");
	});

	it("should link to the privacy policy page", () => {
		renderWithProviders(<LegalLinks />);
		const link = screen.getByRole("link");
		expect(link).toHaveAttribute("href", "/privacy-policy");
	});

	it("should be named by its visible text (WCAG 2.5.3)", () => {
		renderWithProviders(<LegalLinks />);
		const link = screen.getByRole("link", { name: "Privacy" });
		expect(link).not.toHaveAttribute("aria-label");
		expect(link).not.toHaveAttribute("aria-details");
	});
});
