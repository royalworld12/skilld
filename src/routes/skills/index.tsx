import {
	queryOptions,
	useQuery,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Filter, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import SkillCard from "#/components/SkillCard";
import { createSeoMeta } from "#/lib/seo";
import { getAllSkills, searchSkills } from "#/lib/skills";

interface SkillsSearchParams {
	q?: string;
	tag?: string;
}

const allSkillsQueryOptions = queryOptions({
	queryKey: ["skills", "all"],
	queryFn: () => getAllSkills(),
});

const searchSkillsQueryOptions = (q?: string, tag?: string) =>
	queryOptions({
		queryKey: ["skills", "search", { q: q ?? "", tag: tag ?? "" }],
		queryFn: () => searchSkills(q, tag),
	});

export const Route = createFileRoute("/skills/")({
	head: () => ({
		meta: createSeoMeta({
			title: "Explore AI Agent Skills | Skilld",
			description:
				"Browse and search reusable AI agent skills, prompts, and workflows shared by the Skilld community.",
		}),
	}),
	validateSearch: (search: Record<string, unknown>): SkillsSearchParams => ({
		q: typeof search.q === "string" && search.q ? search.q : undefined,
		tag: typeof search.tag === "string" && search.tag ? search.tag : undefined,
	}),
	loaderDeps: ({ search }) => ({
		q: search.q,
		tag: search.tag,
	}),
	loader: async ({ context, deps }) => {
		await Promise.all([
			context.queryClient.ensureQueryData(allSkillsQueryOptions),
			context.queryClient.ensureQueryData(
				searchSkillsQueryOptions(deps.q, deps.tag),
			),
		]);
	},
	component: SkillsExplorePage,
});

function SkillsExplorePage() {
	const { q, tag } = Route.useSearch();
	const navigate = Route.useNavigate();

	const [inputValue, setInputValue] = useState(q ?? "");
	const [showFilters, setShowFilters] = useState(Boolean(tag));

	// Keep local input synced if URL search param changes externally (e.g., Back button)
	useEffect(() => {
		setInputValue(q ?? "");
	}, [q]);

	// Debounce updating the `q` URL param by 300ms
	useEffect(() => {
		const trimmed = inputValue.trim();
		if (trimmed === (q ?? "")) return;

		const timer = setTimeout(() => {
			navigate({
				search: (prev) => ({
					...prev,
					q: trimmed || undefined,
				}),
				replace: true,
			});
		}, 300);

		return () => clearTimeout(timer);
	}, [inputValue, q, navigate]);

	// 1. Used to populate the available tag pills even when filtered
	const { data: allSkills } = useSuspenseQuery(allSkillsQueryOptions);

	// 2. Runs your Supabase `searchSkills(q, tag)` query
	const { data: skills = [], isFetching } = useQuery({
		...searchSkillsQueryOptions(q, tag),
		placeholderData: (previousData) => previousData,
	});

	const allTags = useMemo(() => {
		const tagSet = new Set<string>();
		for (const skill of allSkills) {
			for (const t of skill.tags) {
				tagSet.add(t);
			}
		}
		return Array.from(tagSet).sort();
	}, [allSkills]);

	const handleTagSelect = (nextTag: string | undefined) => {
		navigate({
			search: (prev) => ({
				...prev,
				tag: nextTag,
			}),
		});
	};

	const handleReset = () => {
		setInputValue("");
		navigate({ search: {} });
	};

	return (
		<section id="skills-page">
			{/* Header & Search Controls */}
			<div className="flex flex-col gap-6 px-4 md:px-12">
				<header className="flex flex-col gap-2">
					<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
						Explore <span className="text-primary">Skills</span>
					</h1>
					<p className="text-base text-text-muted md:text-lg">
						Browse, filter, and inspect reusable AI capabilities from a single
						registry.
					</p>
				</header>

				{/* Search Input + Filters Button */}
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center">
					<div className="relative flex-1">
						<Search
							size={16}
							className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
						/>
						<input
							type="text"
							value={inputValue}
							onChange={(e) => setInputValue(e.target.value)}
							placeholder="Search skills by name or description..."
							className="w-full rounded-md border border-border-subtle bg-card py-2.5 pl-10 pr-9 text-sm text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
						/>
						{inputValue && (
							<button
								type="button"
								onClick={() => setInputValue("")}
								aria-label="Clear search"
								className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground"
							>
								<X size={14} />
							</button>
						)}
					</div>

					<button
						type="button"
						onClick={() => setShowFilters((prev) => !prev)}
						className={`inline-flex items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium transition-colors ${
							showFilters || tag
								? "border-primary/40 bg-primary/10 text-primary"
								: "border-border-subtle bg-card text-foreground hover:bg-secondary"
						}`}
					>
						<Filter size={15} />
						<span>Filters</span>
						{tag && (
							<span className="ml-1 rounded bg-primary px-1.5 py-0.2 text-[10px] font-bold text-primary-foreground">
								1
							</span>
						)}
					</button>
				</div>

				{/* Collapsible Tag Filter Bar */}
				{showFilters && allTags.length > 0 && (
					<div className="flex flex-wrap items-center gap-2 rounded-lg border border-border-subtle bg-card p-3.5">
						<button
							type="button"
							onClick={() => handleTagSelect(undefined)}
							className={`rounded-sm px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider transition-colors ${
								!tag
									? "bg-primary text-primary-foreground"
									: "bg-secondary text-text-muted hover:text-foreground"
							}`}
						>
							All
						</button>
						{allTags.map((t) => (
							<button
								key={t}
								type="button"
								onClick={() => handleTagSelect(tag === t ? undefined : t)}
								className={`rounded-sm px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider transition-colors ${
									tag === t
										? "bg-primary text-primary-foreground"
										: "bg-secondary text-text-muted hover:text-foreground"
								}`}
							>
								{t}
							</button>
						))}
					</div>
				)}
			</div>

			{/* Results Count & 3-Column Grid */}
			<div className="flex flex-col gap-6 px-4 pt-6 md:px-12">
				<p className="text-xs font-medium text-text-muted">
					{skills.length} {skills.length === 1 ? "skill" : "skills"} found
					{isFetching ? " • updating..." : ""}
				</p>

				{skills.length === 0 ? (
					<div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border-subtle bg-card py-16 text-center">
						<p className="text-sm font-medium text-foreground">
							No matching skills found
						</p>
						<p className="text-xs text-text-muted">
							Try adjusting your search query or clearing the active tag filter.
						</p>
						{(q || tag) && (
							<button
								type="button"
								onClick={handleReset}
								className="mt-1 rounded-md border border-border-subtle bg-secondary px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
							>
								Reset filters
							</button>
						)}
					</div>
				) : (
					<div className="skills-grid">
						{skills.map((skill) => (
							<SkillCard key={skill.id} {...skill} />
						))}
					</div>
				)}
			</div>
		</section>
	);
}
