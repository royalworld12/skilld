interface SeoMetadata {
	title: string;
	description: string;
	type?: "website" | "article";
	noindex?: boolean;
}

export function createSeoMeta({
	title,
	description,
	type = "website",
	noindex = false,
}: SeoMetadata) {
	const normalizedDescription = description.replace(/\s+/g, " ").trim();
	const seoDescription =
		normalizedDescription.length > 160
			? `${normalizedDescription.slice(0, 157).trimEnd()}...`
			: normalizedDescription;

	return [
		{ title },
		{ name: "description", content: seoDescription },
		{ property: "og:site_name", content: "Skilld" },
		{ property: "og:type", content: type },
		{ property: "og:title", content: title },
		{ property: "og:description", content: seoDescription },
		{ name: "twitter:card", content: "summary" },
		{ name: "twitter:title", content: title },
		{ name: "twitter:description", content: seoDescription },
		...(noindex ? [{ name: "robots", content: "noindex, nofollow" }] : []),
	];
}
