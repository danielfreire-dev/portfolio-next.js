import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import en from "@/messages/en.json";

vi.mock("next/image", () => ({
	default: (props: Record<string, unknown>) =>
		React.createElement("img", {
			src: props.src as string,
			alt: (props.alt as string) ?? "",
			className: props.className as string,
		}),
}));

// Resolve typed hrefs to plain paths so assertions can read them.
vi.mock("@/ui/Components/Sidenav/TransitionLink", () => ({
	TransitionLink: ({
		href,
		children,
		className,
		ariaLabel,
	}: {
		href: string | { pathname: string; params: Record<string, string> };
		children: React.ReactNode;
		className?: string;
		ariaLabel?: string;
	}) => {
		const path =
			typeof href === "string" ? href : href.pathname.replace(/\[(\w+)\]/g, (_, key: string) => href.params[key]);
		return React.createElement("a", { href: path, className, "aria-label": ariaLabel, "data-internal": "" }, children);
	},
}));

const { default: WebsiteCards } = await import("@/ui/Components/WebsiteCards");

/** Renders the cards with the real English messages. */
function renderCards() {
	return render(
		<NextIntlClientProvider
			locale="en"
			messages={en}>
			<WebsiteCards />
		</NextIntlClientProvider>,
	);
}

/** The title + screenshot link of the card whose `<h3>` reads `title`. */
const cardLink = (title: string) => screen.getByRole("heading", { level: 3, name: title }).closest("a")!;

afterEach(() => {
	vi.unstubAllEnvs();
});

describe("WebsiteCards with a visible case study (development)", () => {
	it("links the muraRyu title + screenshot to its case study in the same tab", () => {
		vi.stubEnv("NODE_ENV", "development");
		renderCards();
		const link = cardLink("muraRyu");
		expect(link).toHaveAttribute("href", "/portfolio/muraryu");
		expect(link).not.toHaveAttribute("target");
	});

	it("adds a 'Case study' link next to Live, labelled with the project", () => {
		vi.stubEnv("NODE_ENV", "development");
		renderCards();
		const study = screen.getByRole("link", { name: `${en.caseStudy.link}: muraRyu` });
		expect(study).toHaveAttribute("href", "/portfolio/muraryu");
		expect(study).toHaveClass("case-study");
	});

	it("keeps the Live link pointing at the live site in a new tab", () => {
		vi.stubEnv("NODE_ENV", "development");
		renderCards();
		const live = screen
			.getAllByRole("link", { name: /^Live: .+ - opens in new tab$/ })
			.find((a) => a.getAttribute("href") === "https://muraryu.com");
		expect(live).toHaveAttribute("target", "_blank");
	});

	it("gives every link that leads somewhere its own name", () => {
		renderCards();
		const names = screen
			.getAllByRole("link")
			.filter((a) => a.getAttribute("href"))
			.map((a) => a.getAttribute("aria-label") ?? a.textContent);
		expect(new Set(names).size).toBe(names.length);
	});

	it("leaves cards without a case study linking to the live site", () => {
		vi.stubEnv("NODE_ENV", "development");
		renderCards();
		// Projects never get case studies, so the first one is a stable example.
		const project = en.portfolio.projects[0];
		const link = cardLink(project.title);
		expect(link).toHaveAttribute("href", project.link);
		expect(link).toHaveAttribute("target", "_blank");
		const withStudy = en.portfolio.websites.filter((w) => "caseStudy" in w).length;
		expect(screen.getAllByText(en.caseStudy.link)).toHaveLength(withStudy);
	});
});

describe("WebsiteCards with a published case study (production)", () => {
	// Draft gating itself is covered by isCaseStudyVisible's tests.
	it("links to the published study in production", () => {
		vi.stubEnv("NODE_ENV", "production");
		renderCards();
		expect(cardLink("muraRyu")).toHaveAttribute("href", "/portfolio/muraryu");
		expect(screen.getByRole("link", { name: `${en.caseStudy.link}: muraRyu` })).toBeInTheDocument();
	});
});

describe("WebsiteCards theme screenshots", () => {
	it("renders light and dark screenshots for items with srcDark", () => {
		renderCards();
		const imgs = cardLink("muraRyu").querySelectorAll("img");
		expect(imgs).toHaveLength(2);
		expect(imgs[0]).toHaveAttribute("src", "/images/screenshots/muraryu-card.webp");
		expect(imgs[0]).toHaveClass("theme-img-light");
		expect(imgs[1]).toHaveAttribute("src", "/images/screenshots/muraryu-card-dark.webp");
		expect(imgs[1]).toHaveClass("theme-img-dark");
	});

	it("renders a single, unclassed screenshot for items without srcDark", () => {
		renderCards();
		const imgs = cardLink(en.portfolio.projects[0].title).querySelectorAll("img");
		expect(imgs).toHaveLength(1);
		expect(imgs[0]).not.toHaveClass("theme-img-light");
	});
});
