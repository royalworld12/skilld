import { deleteSkill, getSkillById } from "#/lib/skills";
import { createClerkSupabaseClient } from "#/lib/supabase/client";
import { useSession, useUser } from "@clerk/tanstack-react-start";
import {
	queryOptions,
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
	Activity,
	ArrowLeft,
	Bookmark,
	Calendar,
	Check,
	Code2,
	Copy,
	Download,
	Star,
	Terminal,
	Trash2,
	UserCheck,
} from "lucide-react";
import { useState } from "react";

const skillDetailQueryOptions = (skillId: string) =>
	queryOptions({
		queryKey: ["skills", skillId],
		queryFn: () => getSkillById(skillId),
	});

export const Route = createFileRoute("/skills/$skillId")({
	loader: ({ context, params }) => {
		return context.queryClient.ensureQueryData(
			skillDetailQueryOptions(params.skillId),
		);
	},
	component: SkillDetailPage,
});

function SkillDetailPage() {
	const { skillId } = Route.useParams();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { user } = useUser();
	const { session } = useSession();

	const { data: skill } = useSuspenseQuery(skillDetailQueryOptions(skillId));
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const handleCopy = (key: string, text: string) => {
		navigator.clipboard.writeText(text);
		setCopiedKey(key);
		setTimeout(() => setCopiedKey(null), 2000);
	};

	const deleteMutation = useMutation({
		mutationFn: async () => {
			if (!session || !skill) throw new Error("Not authenticated");
			const supabase = createClerkSupabaseClient(() => session.getToken());
			await deleteSkill(supabase, skill.id);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["skills"] });
			navigate({ to: "/skills" });
		},
	});

	if (!skill) {
		return (
			<section className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-16 text-center">
				<h2 className="text-2xl font-bold text-foreground">Skill not found</h2>
				<p className="text-text-muted">
					The skill you are looking for does not exist or was removed.
				</p>
				<Link
					to="/skills"
					className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
				>
					<ArrowLeft size={16} />
					<span>Back to explore</span>
				</Link>
			</section>
		);
	}

	const isOwner = Boolean(user?.id && user.id === skill.author_id);
	const authorName = skill.author?.username || "anonymous";
	const authorAvatar = skill.author?.image_url || "/logo512.png";
	const formattedDate = new Date(skill.created_at).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});

	return (
		<section id="skill-detail" className="px-4 md:px-12">
			<Link
				to="/skills"
				className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-text-muted transition-colors hover:text-foreground"
			>
				<ArrowLeft size={16} />
				<span>Back to explore</span>
			</Link>

			<div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_310px]">
				{/* LEFT COLUMN: Title, Description, Tags, Installation, Config, Usage */}
				<div className="flex flex-col">
					<header className="flex flex-col gap-4">
						<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
							{skill.title}
						</h1>
						<p className="max-w-2xl text-base leading-relaxed text-text-muted md:text-lg">
							{skill.description}
						</p>

						<div className="mt-2 flex flex-wrap gap-2">
							{skill.tags.map((tag) => (
								<span
									key={tag}
									className="rounded-sm border border-primary/25 bg-primary/10 px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-primary"
								>
									{tag}
								</span>
							))}
						</div>
					</header>

					<hr className="my-8 border-border-subtle" />

					{/* INSTALLATION */}
					<div className="mb-8 flex flex-col gap-3">
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-2">
								<Terminal size={16} className="text-primary" />
								<h2 className="font-mono text-xs font-bold uppercase tracking-widest text-foreground">
									Installation
								</h2>
							</div>
							<button
								type="button"
								onClick={() => handleCopy("install", skill.install_command)}
								className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-text-muted transition-colors hover:bg-secondary hover:text-foreground"
							>
								{copiedKey === "install" ? (
									<>
										<Check size={14} className="text-primary" />
										<span className="text-primary">Copied</span>
									</>
								) : (
									<>
										<Copy size={14} />
										<span>Copy</span>
									</>
								)}
							</button>
						</div>

						<div className="overflow-x-auto rounded-lg border border-border-subtle bg-card px-4 py-3.5 font-mono text-sm text-foreground">
							<code>{skill.install_command}</code>
						</div>
					</div>

					{/* CONFIGURATION */}
					<div className="mb-8 flex flex-col gap-3">
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-2">
								<Code2 size={16} className="text-primary" />
								<h2 className="font-mono text-xs font-bold uppercase tracking-widest text-foreground">
									Configuration
								</h2>
							</div>
							<button
								type="button"
								onClick={() => handleCopy("config", skill.prompt_config)}
								className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-text-muted transition-colors hover:bg-secondary hover:text-foreground"
							>
								{copiedKey === "config" ? (
									<>
										<Check size={14} className="text-primary" />
										<span className="text-primary">Copied</span>
									</>
								) : (
									<>
										<Copy size={14} />
										<span>Copy</span>
									</>
								)}
							</button>
						</div>

						<div className="overflow-hidden rounded-lg border border-border-subtle bg-card">
							<div className="border-b border-border-subtle px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
								PROMPT CONFIG
							</div>
							<pre className="overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-sm leading-relaxed text-foreground">
								<code>{skill.prompt_config}</code>
							</pre>
						</div>
					</div>

					{/* USAGE EXAMPLE */}
					{skill.usage_example && (
						<div className="flex flex-col gap-3">
							<div className="flex items-center justify-between">
								<div className="flex items-center gap-2">
									<Code2 size={16} className="text-primary" />
									<h2 className="font-mono text-xs font-bold uppercase tracking-widest text-foreground">
										Usage Example
									</h2>
								</div>
								<button
									type="button"
									onClick={() => handleCopy("usage", skill.usage_example)}
									className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-text-muted transition-colors hover:bg-secondary hover:text-foreground"
								>
									{copiedKey === "usage" ? (
										<>
											<Check size={14} className="text-primary" />
											<span className="text-primary">Copied</span>
										</>
									) : (
										<>
											<Copy size={14} />
											<span>Copy</span>
										</>
									)}
								</button>
							</div>

							<div className="overflow-hidden rounded-lg border border-border-subtle bg-card">
								<div className="border-b border-border-subtle px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
									SNIPPET
								</div>
								<pre className="overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-sm leading-relaxed text-foreground">
									<code>{skill.usage_example}</code>
								</pre>
							</div>
						</div>
					)}
				</div>

				{/* RIGHT COLUMN: Sticky Author & Actions Card */}
				<aside className="lg:sticky lg:top-24">
					<div className="rounded-lg border border-border-subtle bg-card p-5">
						<div className="flex items-center gap-3.5">
							<img
								src={authorAvatar}
								alt={authorName}
								className="h-11 w-11 rounded-full border border-border-subtle object-cover"
							/>
							<div className="min-w-0">
								<p className="truncate text-base font-semibold text-foreground">
									{authorName}
								</p>
								<span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
									<UserCheck size={12} />
									<span>Author</span>
								</span>
							</div>
						</div>

						<hr className="my-5 border-border-subtle" />

						<dl className="flex flex-col gap-3.5 text-sm">
							<div className="flex items-center justify-between">
								<dt className="inline-flex items-center gap-2 text-text-muted">
									<Calendar size={14} />
									<span>Published</span>
								</dt>
								<dd className="font-semibold text-foreground">
									{formattedDate}
								</dd>
							</div>
							<div className="flex items-center justify-between">
								<dt className="inline-flex items-center gap-2 text-text-muted">
									<Download size={14} />
									<span>Tags</span>
								</dt>
								<dd className="font-semibold text-foreground">
									{skill.tags.length}
								</dd>
							</div>
							<div className="flex items-center justify-between">
								<dt className="inline-flex items-center gap-2 text-text-muted">
									<Star size={14} />
									<span>Registry</span>
								</dt>
								<dd className="font-semibold text-foreground">Verified</dd>
							</div>
							<div className="flex items-center justify-between">
								<dt className="inline-flex items-center gap-2 text-text-muted">
									<Activity size={14} />
									<span>Activity</span>
								</dt>
								<dd className="font-semibold text-foreground">Active</dd>
							</div>
						</dl>

						<hr className="my-5 border-border-subtle" />

						<div className="grid grid-cols-2 gap-2">
							<button
								type="button"
								onClick={() => handleCopy("install", skill.install_command)}
								className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
							>
								{copiedKey === "install" ? (
									<>
										<Check size={15} />
										<span>Copied</span>
									</>
								) : (
									<>
										<Terminal size={15} />
										<span>Install</span>
									</>
								)}
							</button>
							<button
								type="button"
								disabled
								aria-label="Bookmark skill"
								className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border-subtle text-sm font-medium text-text-muted"
							>
								<Bookmark size={15} />
								<span>Save</span>
							</button>
						</div>

						{isOwner && (
							<button
								type="button"
								onClick={() => deleteMutation.mutate()}
								disabled={deleteMutation.isPending}
								className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-red-500/30 text-sm font-medium text-red-500 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-60"
							>
								<Trash2 size={15} />
								<span>{deleteMutation.isPending ? "Deleting..." : "Delete skill"}</span>
							</button>
						)}

						{deleteMutation.isError && (
							<p className="mt-3 text-xs text-red-500">
								{deleteMutation.error instanceof Error
									? deleteMutation.error.message
									: "Could not delete this skill."}
							</p>
						)}
					</div>
				</aside>
			</div>
		</section>
	);
}