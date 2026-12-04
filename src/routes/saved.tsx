import { useSession, useUser } from "@clerk/tanstack-react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	columnFilteringFeature,
	createColumnHelper,
	createFilteredRowModel,
	createSortedRowModel,
	globalFilteringFeature,
	rowSortingFeature,
	type SortingState,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
import {
	ArrowUpDown,
	ArrowUpRight,
	Bookmark,
	Check,
	Copy,
	LogIn,
	Search,
	Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { createSeoMeta } from "#/lib/seo";
import { getSavedSkillsList, toggleBookmarkSkill } from "#/lib/skills";
import { createClerkSupabaseClient } from "#/lib/supabase/client";
import type { SavedSkillRow } from "#/types/skill";

const savedTableFeatures = tableFeatures({
	columnFilteringFeature,
	globalFilteringFeature,
	rowSortingFeature,
	filteredRowModel: createFilteredRowModel(),
	sortedRowModel: createSortedRowModel(),
});

const savedColumnWidthClasses: Record<string, string> = {
	title: "w-[30%]",
	author: "w-[12%]",
	tags: "w-[15%]",
	install_command: "w-[22%]",
	saved_at: "w-[9%]",
	actions: "w-[14%]",
};

export const Route = createFileRoute("/saved")({
	component: SavedSkillsPage,
	head: () => ({
		meta: createSeoMeta({
			title: "Saved Skills | Skilld",
			description: "Your saved AI agent skills and install commands.",
			noindex: true,
		}),
	}),
});

function SavedSkillsPage() {
	const { user, isLoaded } = useUser();
	const { session } = useSession();
	const queryClient = useQueryClient();

	const [globalFilter, setGlobalFilter] = useState("");
	const [copiedId, setCopiedId] = useState<string | null>(null);
	const [sorting, setSorting] = useState<SortingState>([
		{ id: "saved_at", desc: true },
	]);

	const userId = user?.id;

	const {
		data: savedRows = [],
		isLoading,
		isError,
		error,
	} = useQuery({
		queryKey: ["saved-skills", userId],
		enabled: Boolean(userId && session),
		queryFn: async () => {
			if (!userId || !session) return [];
			const supabase = createClerkSupabaseClient(() => session.getToken());
			return getSavedSkillsList(supabase, userId);
		},
	});

	const unsaveMutation = useMutation({
		mutationFn: async (skillId: string) => {
			if (!userId || !session) throw new Error("Not authenticated");
			const supabase = createClerkSupabaseClient(() => session.getToken());
			await toggleBookmarkSkill(supabase, userId, skillId, true);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["saved-skills", userId] });
			queryClient.invalidateQueries({ queryKey: ["saved-skill-ids", userId] });
		},
	});

	const handleCopy = (id: string, command: string) => {
		navigator.clipboard.writeText(command);
		setCopiedId(id);
		setTimeout(() => setCopiedId(null), 2000);
	};

	const columnHelper = useMemo(
		() => createColumnHelper<typeof savedTableFeatures, SavedSkillRow>(),
		[],
	);

	const columns = useMemo(
		() =>
			columnHelper.columns([
				columnHelper.accessor((row) => row.skill.title, {
					id: "title",
					header: "Skill",
					enableSorting: true,
					cell: (context) => {
						const row = context.row.original;
						return (
							<div className="flex max-w-xs flex-col gap-1">
								<Link
									to="/skills/$skillId"
									params={{ skillId: row.skill.id }}
									className="max-w-[310px] truncate font-semibold text-foreground transition-colors hover:text-primary"
								>
									{row.skill.title}
								</Link>
								<p className="max-w-[310px] truncate text-xs text-text-muted">
									{row.skill.description}
								</p>
							</div>
						);
					},
				}),
				columnHelper.display({
					id: "author",
					header: "Author",
					enableSorting: false,
					cell: (context) => {
						const author = context.row.original.skill.author;
						const name = author?.username || "anonymous";
						const avatar = author?.image_url || "/logo512.png";
						return (
							<div className="flex items-center gap-2">
								<img
									src={avatar}
									alt={name}
									title={name}
									className="h-7 w-7 shrink-0 rounded-full border border-border-subtle object-cover"
								/>
								<span
									title={name}
									className="max-w-[82px] truncate text-xs font-medium text-foreground"
								>
									{name}
								</span>
							</div>
						);
					},
				}),
				columnHelper.display({
					id: "tags",
					header: "Tags",
					enableSorting: false,
					cell: (context) => (
						<div className="flex max-w-[150px] flex-wrap gap-1.5">
							{context.row.original.skill.tags.slice(0, 3).map((tag) => (
								<span
									key={tag}
									className="rounded-sm border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary"
								>
									{tag}
								</span>
							))}
						</div>
					),
				}),
				columnHelper.display({
					id: "install_command",
					header: "Install Command",
					enableSorting: false,
					cell: (context) => {
						const skill = context.row.original.skill;
						const isCopied = copiedId === skill.id;
						return (
							<div className="flex max-w-[230px] items-center justify-between gap-2 rounded-md border border-border-subtle bg-background px-2.5 py-1.5 font-mono text-xs">
								<code
									title={skill.install_command}
									className="max-w-[190px] truncate text-foreground/90"
								>
									{skill.install_command}
								</code>
								<button
									type="button"
									onClick={() => handleCopy(skill.id, skill.install_command)}
									aria-label="Copy install command"
									className="shrink-0 text-text-muted transition-colors hover:text-primary"
								>
									{isCopied ? (
										<Check size={13} className="text-primary" />
									) : (
										<Copy size={13} />
									)}
								</button>
							</div>
						);
					},
				}),
				columnHelper.accessor("created_at", {
					id: "saved_at",
					header: "Saved",
					enableSorting: true,
					cell: (context) => (
						<span className="whitespace-nowrap text-xs text-text-muted">
							{new Date(context.row.original.created_at).toLocaleDateString(
								"en-US",
								{ month: "short", day: "numeric", year: "numeric" },
							)}
						</span>
					),
				}),
				columnHelper.display({
					id: "actions",
					header: "",
					enableSorting: false,
					cell: (context) => {
						const skill = context.row.original.skill;
						return (
							<div className="flex items-center justify-end gap-2">
								<Link
									to="/skills/$skillId"
									params={{ skillId: skill.id }}
									title={`Open ${skill.title}`}
									className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-secondary px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
								>
									<span>Open</span>
									<ArrowUpRight size={13} />
								</Link>
								<button
									type="button"
									disabled={unsaveMutation.isPending}
									onClick={() => unsaveMutation.mutate(skill.id)}
									title="Remove from saved"
									aria-label="Remove from saved"
									className="rounded-md border border-border-subtle bg-secondary p-1.5 text-text-muted transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
								>
									<Trash2 size={14} />
								</button>
							</div>
						);
					},
				}),
			]),
		[columnHelper, copiedId, unsaveMutation.isPending],
	);

	const table = useTable({
		features: savedTableFeatures,
		columns,
		data: savedRows,
		getRowId: (row) => row.skill.id,
		state: { sorting, globalFilter },
		onSortingChange: setSorting,
		onGlobalFilterChange: setGlobalFilter,
		globalFilterFn: (row, _columnId, filterValue) => {
			const skill = row.original.skill;
			const haystack = [
				skill.title,
				skill.description,
				skill.author?.username ?? "",
				skill.install_command,
				skill.tags.join(" "),
			]
				.join(" ")
				.toLowerCase();
			return haystack.includes(String(filterValue).trim().toLowerCase());
		},
		initialState: { sorting: [{ id: "saved_at", desc: true }] },
	});

	if (isLoaded && !user) {
		return (
			<section className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-16 text-center">
				<div className="flex h-12 w-12 items-center justify-center rounded-full border border-border-subtle bg-card text-primary">
					<Bookmark size={20} />
				</div>
				<h1 className="text-2xl font-bold text-foreground">
					Sign in to view saved skills
				</h1>
				<p className="text-sm text-text-muted">
					Bookmark reusable skills across the registry to access them anytime in
					your workspace.
				</p>
				<Link
					to="/sign-in/$"
					params={{ _splat: "" }}
					className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
				>
					<LogIn size={16} />
					<span>Sign In</span>
				</Link>
			</section>
		);
	}

	return (
		<section id="saved-skills" className="px-4 md:px-12">
			{/* Header */}
			<div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
				<header className="flex flex-col gap-2">
					<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
						Saved <span className="text-primary">Skills</span>
					</h1>
					<p className="text-base text-text-muted">
						Your bookmarked AI capabilities and install snippets.
					</p>
				</header>

				{/* Table Search Filter */}
				<div className="relative w-full sm:w-72">
					<Search
						size={15}
						className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
					/>
					<input
						type="text"
						value={globalFilter ?? ""}
						onChange={(e) => setGlobalFilter(e.target.value)}
						placeholder="Filter saved skills..."
						className="w-full rounded-md border border-border-subtle bg-card py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
					/>
				</div>
			</div>

			{/* Table Container */}
			{isLoading ? (
				<div className="rounded-lg border border-border-subtle bg-card p-12 text-center text-sm text-text-muted">
					Loading your saved skills...
				</div>
			) : savedRows.length === 0 ? (
				<div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border-subtle bg-card py-16 text-center">
					<Bookmark size={22} className="text-text-muted" />
					<p className="text-sm font-semibold text-foreground">
						No saved skills yet
					</p>
					<p className="max-w-sm text-xs text-text-muted">
						Click the bookmark icon on any skill card in Explore to save it to
						this list.
					</p>
					<Link
						to="/skills"
						className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
					>
						Browse skills
						<ArrowUpRight size={15} />
					</Link>
				</div>
			) : isError ? (
				<div className="rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center">
					<p className="text-sm font-semibold text-destructive">
						Could not load saved skills
					</p>
					<p className="mt-2 text-xs text-text-muted">
						{error instanceof Error
							? error.message
							: "An unexpected error occurred."}
					</p>
				</div>
			) : (
				<div className="overflow-x-auto rounded-lg border border-border-subtle bg-card">
					<table className="w-full min-w-[1040px] table-fixed border-collapse text-left">
						<thead>
							<tr className="border-b border-border-subtle">
								{table.getHeaderGroups()[0]?.headers.map((header) => (
									<th
										key={header.id}
										className={`px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted ${savedColumnWidthClasses[header.id] ?? ""}`}
									>
										{header.column.getCanSort() ? (
											<button
												type="button"
												onClick={header.column.getToggleSortingHandler()}
												className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
											>
												<table.FlexRender header={header} />
												<ArrowUpDown size={12} />
											</button>
										) : (
											<table.FlexRender header={header} />
										)}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{table.getRowModel().rows.length === 0 ? (
								<tr>
									<td
										colSpan={6}
										className="px-4 py-12 text-center text-sm text-text-muted"
									>
										No saved skills match this filter.
									</td>
								</tr>
							) : (
								table.getRowModel().rows.map((row) => (
									<tr
										key={row.id}
										className="border-b border-border-subtle/70 last:border-0 transition-colors hover:bg-secondary/30"
									>
										{row.getAllCells().map((cell) => (
											<td
												key={cell.id}
												className={
													cell.column.id === "actions"
														? "px-3 py-4 text-right align-middle"
														: "px-4 py-4 align-middle"
												}
											>
												<table.FlexRender cell={cell} />
											</td>
										))}
									</tr>
								))
							)}
						</tbody>
					</table>
				</div>
			)}
		</section>
	);
}
