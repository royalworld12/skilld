import { useSession, useUser } from "@clerk/tanstack-react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	Activity,
	ArrowUpDown,
	ArrowUpRight,
	Bookmark,
	Check,
	Copy,
	Layers,
	LayoutDashboard,
	LogIn,
	Plus,
	Search,
	Tag,
	Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { createSeoMeta } from "#/lib/seo";
import { deleteSkill, getSavedSkillIds, getSkillsByAuthor } from "#/lib/skills";
import { createClerkSupabaseClient } from "#/lib/supabase/client";

export const Route = createFileRoute("/dashboard")({
	component: DashboardPage,
	head: () => ({
		meta: createSeoMeta({
			title: "Creator Dashboard | Skilld",
			description: "Manage your published skills and registry activity.",
			noindex: true,
		}),
	}),
});

function DashboardPage() {
	const { user, isLoaded } = useUser();
	const { session } = useSession();
	const queryClient = useQueryClient();

	const [sorting, setSorting] = useState<
		{ id: "title" | "created_at"; desc: boolean }[]
	>([]);
	const [globalFilter, setGlobalFilter] = useState("");
	const [copiedId, setCopiedId] = useState<string | null>(null);

	const userId = user?.id;

	// 1. Fetch skills published by the signed-in user
	const {
		data: mySkills = [],
		isLoading,
		isError,
		error,
	} = useQuery({
		queryKey: ["my-skills", userId],
		enabled: Boolean(userId),
		queryFn: () => getSkillsByAuthor(userId!),
	});

	// 2. Fetch saved skill IDs count for the stats row
	const { data: savedIds = [] } = useQuery({
		queryKey: ["saved-skill-ids", userId],
		enabled: Boolean(userId && session),
		queryFn: async () => {
			if (!userId || !session) return [];
			const supabase = createClerkSupabaseClient(() => session.getToken());
			return getSavedSkillIds(supabase, userId);
		},
	});

	// 3. Delete own skill mutation
	const deleteMutation = useMutation({
		mutationFn: async (skillId: string) => {
			if (!session) throw new Error("Not authenticated");
			const supabase = createClerkSupabaseClient(() => session.getToken());
			await deleteSkill(supabase, skillId);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["my-skills", userId] });
			queryClient.invalidateQueries({ queryKey: ["skills"] });
		},
	});

	const handleCopy = (id: string, command: string) => {
		navigator.clipboard.writeText(command);
		setCopiedId(id);
		setTimeout(() => setCopiedId(null), 2000);
	};

	const uniqueTagCount = useMemo(() => {
		const tags = new Set<string>();
		for (const skill of mySkills) {
			for (const t of skill.tags) {
				tags.add(t.toLowerCase());
			}
		}
		return tags.size;
	}, [mySkills]);

	const visibleSkills = useMemo(() => {
		const filter = globalFilter.trim().toLowerCase();
		const filtered = filter
			? mySkills.filter((skill) =>
					[
						skill.title,
						skill.description,
						skill.install_command,
						skill.tags.join(" "),
					]
						.join(" ")
						.toLowerCase()
						.includes(filter),
				)
			: [...mySkills];

		const sort = sorting[0];
		if (!sort) return filtered;

		return filtered.sort((a, b) => {
			const comparison =
				sort.id === "title"
					? a.title.localeCompare(b.title)
					: new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
			return sort.desc ? -comparison : comparison;
		});
	}, [globalFilter, mySkills, sorting]);

	const toggleSorting = (id: "title" | "created_at") => {
		setSorting((current) => {
			const existing = current[0];
			if (existing?.id !== id) return [{ id, desc: false }];
			return [{ id, desc: !existing.desc }];
		});
	};

	if (isLoaded && !user) {
		return (
			<section className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-16 text-center">
				<div className="flex h-12 w-12 items-center justify-center rounded-full border border-border-subtle bg-card text-primary">
					<LayoutDashboard size={20} />
				</div>
				<h1 className="text-2xl font-bold text-foreground">
					Sign in to access your Dashboard
				</h1>
				<p className="text-sm text-text-muted">
					Manage your published AI skills, view registry metrics, and publish
					new workflows.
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

	const displayName =
		user?.username ||
		user?.firstName ||
		user?.primaryEmailAddress?.emailAddress;

	return (
		<section id="dashboard" className="px-4 md:px-12">
			{/* Top Header */}
			<div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
				<header className="flex flex-col gap-2">
					<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
						Creator <span className="text-primary">Dashboard</span>
					</h1>
					<p className="text-base text-text-muted">
						Welcome back{displayName ? `, ${displayName}` : ""}. Manage your
						published skills and registry activity.
					</p>
				</header>

				<Link
					to="/skills/new"
					className="inline-flex w-fit items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
				>
					<Plus size={16} />
					<span>Submit Skill</span>
				</Link>
			</div>

			{/* Summary Metric Cards */}
			<div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<div className="rounded-lg border border-border-subtle bg-card p-5">
					<div className="mb-3 flex items-center justify-between text-text-muted">
						<span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
							Published Skills
						</span>
						<Layers size={15} className="text-primary" />
					</div>
					<p className="text-2xl font-bold text-foreground">
						{mySkills.length}
					</p>
				</div>

				<Link
					to="/saved"
					className="rounded-lg border border-border-subtle bg-card p-5 transition-colors hover:border-primary/40"
				>
					<div className="mb-3 flex items-center justify-between text-text-muted">
						<span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
							Saved Skills
						</span>
						<Bookmark size={15} className="text-primary" />
					</div>
					<p className="text-2xl font-bold text-foreground">
						{savedIds.length}
					</p>
				</Link>

				<div className="rounded-lg border border-border-subtle bg-card p-5">
					<div className="mb-3 flex items-center justify-between text-text-muted">
						<span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
							Unique Tags
						</span>
						<Tag size={15} className="text-primary" />
					</div>
					<p className="text-2xl font-bold text-foreground">{uniqueTagCount}</p>
				</div>

				<div className="rounded-lg border border-border-subtle bg-card p-5">
					<div className="mb-3 flex items-center justify-between text-text-muted">
						<span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
							Last Published
						</span>
						<Activity size={15} className="text-primary" />
					</div>
					<p className="text-lg font-bold text-foreground">
						{mySkills[0]
							? new Date(mySkills[0].created_at).toLocaleDateString("en-US", {
									month: "short",
									day: "numeric",
									year: "numeric",
								})
							: "No activity"}
					</p>
				</div>
			</div>

			{/* Published Skills Table */}
			<div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
				<div>
					<h2 className="text-xl font-bold text-foreground">
						Published Skills
					</h2>
					<p className="mt-1 text-xs text-text-muted">
						Manage the capabilities you have submitted to the registry.
					</p>
				</div>

				<div className="relative w-full sm:w-72">
					<Search
						size={15}
						className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
					/>
					<input
						type="text"
						value={globalFilter}
						onChange={(event) => setGlobalFilter(event.target.value)}
						placeholder="Filter published skills..."
						className="w-full rounded-md border border-border-subtle bg-card py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
					/>
				</div>
			</div>

			{isLoading ? (
				<div className="rounded-lg border border-border-subtle bg-card p-12 text-center text-sm text-text-muted">
					Loading your published skills...
				</div>
			) : isError ? (
				<div className="rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center">
					<p className="text-sm font-semibold text-destructive">
						Could not load published skills
					</p>
					<p className="mt-2 text-xs text-text-muted">
						{error instanceof Error
							? error.message
							: "An unexpected error occurred."}
					</p>
				</div>
			) : mySkills.length === 0 ? (
				<div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border-subtle bg-card py-16 text-center">
					<Layers size={22} className="text-text-muted" />
					<p className="text-sm font-semibold text-foreground">
						No published skills yet
					</p>
					<p className="max-w-sm text-xs text-text-muted">
						Submit your first reusable AI skill to make it available in the
						registry.
					</p>
					<Link
						to="/skills/new"
						className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
					>
						<Plus size={15} />
						Submit Skill
					</Link>
				</div>
			) : (
				<div className="overflow-x-auto rounded-lg border border-border-subtle bg-card">
					<table className="w-full min-w-[980px] border-collapse text-left">
						<thead>
							<tr className="border-b border-border-subtle">
								<th className="px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
									<button
										type="button"
										onClick={() => toggleSorting("title")}
										className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
									>
										Skill
										<ArrowUpDown size={12} />
									</button>
								</th>
								<th className="px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
									Tags
								</th>
								<th className="px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
									Install Command
								</th>
								<th className="px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
									<button
										type="button"
										onClick={() => toggleSorting("created_at")}
										className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
									>
										Published
										<ArrowUpDown size={12} />
									</button>
								</th>
								<th className="px-3 py-3">
									<span className="sr-only">Actions</span>
								</th>
							</tr>
						</thead>
						<tbody>
							{visibleSkills.length === 0 ? (
								<tr>
									<td
										colSpan={5}
										className="px-4 py-12 text-center text-sm text-text-muted"
									>
										No published skills match this filter.
									</td>
								</tr>
							) : (
								visibleSkills.map((skill) => (
									<tr
										key={skill.id}
										className="border-b border-border-subtle/70 transition-colors last:border-0 hover:bg-secondary/30"
									>
										<td className="px-4 py-4 align-middle">
											<div className="flex max-w-xs flex-col gap-1">
												<Link
													to="/skills/$skillId"
													params={{ skillId: skill.id }}
													className="font-semibold text-foreground transition-colors hover:text-primary"
												>
													{skill.title}
												</Link>
												<p className="line-clamp-1 text-xs text-text-muted">
													{skill.description}
												</p>
											</div>
										</td>
										<td className="px-4 py-4 align-middle">
											<div className="flex flex-wrap gap-1.5">
												{skill.tags.slice(0, 3).map((tag) => (
													<span
														key={tag}
														className="rounded-sm border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary"
													>
														{tag}
													</span>
												))}
												{skill.tags.length > 3 && (
													<span className="font-mono text-[10px] text-text-muted">
														+{skill.tags.length - 3}
													</span>
												)}
											</div>
										</td>
										<td className="px-4 py-4 align-middle">
											<div className="flex max-w-[240px] items-center justify-between gap-2 rounded-md border border-border-subtle bg-background px-2.5 py-1.5 font-mono text-xs">
												<code
													title={skill.install_command}
													className="truncate text-foreground/90"
												>
													{skill.install_command}
												</code>
												<button
													type="button"
													onClick={() =>
														handleCopy(skill.id, skill.install_command)
													}
													aria-label="Copy install command"
													className="shrink-0 text-text-muted transition-colors hover:text-primary"
												>
													{copiedId === skill.id ? (
														<Check size={13} className="text-primary" />
													) : (
														<Copy size={13} />
													)}
												</button>
											</div>
										</td>
										<td className="px-4 py-4 align-middle">
											<span className="whitespace-nowrap text-xs text-text-muted">
												{new Date(skill.created_at).toLocaleDateString(
													"en-US",
													{
														month: "short",
														day: "numeric",
														year: "numeric",
													},
												)}
											</span>
										</td>
										<td className="px-3 py-4 text-right align-middle">
											<div className="flex items-center justify-end gap-2">
												<Link
													to="/skills/$skillId"
													params={{ skillId: skill.id }}
													title={`Open ${skill.title}`}
													className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-secondary px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
												>
													<span>View</span>
													<ArrowUpRight size={13} />
												</Link>
												<button
													type="button"
													disabled={deleteMutation.isPending}
													onClick={() => {
														if (
															window.confirm(
																`Delete "${skill.title}" permanently?`,
															)
														) {
															deleteMutation.mutate(skill.id);
														}
													}}
													title="Delete skill"
													aria-label="Delete skill"
													className="rounded-md border border-border-subtle bg-secondary p-1.5 text-text-muted transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
												>
													<Trash2 size={14} />
												</button>
											</div>
										</td>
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
