import { describe, it, expect } from "vitest";
import { generateArticleSchema } from "@/ui/Components/StructuredData";

const input = {
	headline: "muraRyu case study",
	description: "How the site was built.",
	url: "https://daniel-freire.com/pt/portfolio/muraryu",
	image: "/images/screenshots/muraryu.webp",
	locale: "pt",
	datePublished: "2026-12-01T00:00:00.000Z",
	dateModified: "2026-12-02T00:00:00.000Z",
	subjectName: "muraRyu",
	subjectUrl: "https://muraryu.com",
};

describe("generateArticleSchema", () => {
	it("builds an Article authored and published by the site Person", () => {
		const schema = generateArticleSchema(input);
		expect(schema["@type"]).toBe("Article");
		expect(schema.headline).toBe(input.headline);
		expect(schema.mainEntityOfPage).toBe(input.url);
		expect(schema.inLanguage).toBe("pt");
		expect(schema.author["@id"]).toBe("https://daniel-freire.com/#person");
		expect(schema.publisher).toEqual(schema.author);
		expect(schema.about).toEqual({ "@type": "WebSite", name: "muraRyu", url: "https://muraryu.com" });
	});

	it("makes root-relative images absolute and keeps absolute ones", () => {
		expect(generateArticleSchema(input).image).toBe("https://daniel-freire.com/images/screenshots/muraryu.webp");
		expect(generateArticleSchema({ ...input, image: "https://cdn.example/x.webp" }).image).toBe("https://cdn.example/x.webp");
	});
});
