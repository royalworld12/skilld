import { useSession, useUser } from "@clerk/tanstack-react-start";
import {
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import {
	createFileRoute,
	Link,
	Outlet,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import {
	Activity,
	ArrowLeft,
	ArrowUp,
	Bookmark,
	Calendar,
	Check,
	Code2,
	Copy,
	Download,
	LogIn,
	MessageSquare,
	Pencil,
	Send,
	Star,
	Terminal,
	Trash2,
	UserCheck,
} from "lucide-react";
import { useState } from "react";
import { useBookmarks } from "#/hooks/useBookmarks";
import { useUpvotes } from "#/hooks/useUpvotes";
import { createSeoMeta } from "#/lib/seo";
import {
	createSkillComment,
	deleteSkill,
	deleteSkillComment,
	getCommentsBySkillId,
	getSkillById,
} from "#/lib/skills";
import { createClerkSupabaseClient } from "#/lib/supabase/client";

const skillDetailQueryOptions = (skillId: string) =>
	queryOptions({
		queryKey: ["skills", skillId],
		queryFn: () => getSkillById(skillId),
	});

const skillCommentsQueryOptions = (skillId: string) =>
	queryOptions({
		queryKey: ["skill-comments", skillId],
		queryFn: () => getCommentsBySkillId(skillId),
	});

export const Route = createFileRoute("/skills/$skillId")({
	loader: async ({ context, params }) => {
		const [skill] = await Promise.all([
			context.queryClient.ensureQueryData(
				skillDetailQueryOptions(params.skillId),
			),
			context.queryClient.ensureQueryData(
				skillCommentsQueryOptions(params.skillId),
			),
		]);
		return skill;
	},
	head: ({ loaderData }) => ({
		meta: createSeoMeta({
			title: loaderData
				? `${loaderData.title} | Skilld`
				: "Skill not found | Skilld",
			description:
				loaderData?.description ??
				"The requested skill could not be found in the Skilld registry.",
			type: "article",
			noindex: !loaderData,
		}),
	}),
	component: SkillDetailPage,
});

function SkillDetailPage() {
	const { skillId } = Route.useParams();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const isEditRoute = useRouterState({
		select: (state) =>
			state.matches.some((match) => match.routeId === "/skills/$skillId/edit"),
	});
	const { user } = useUser();
	const { session } = useSession();

	const { data: skill } = useSuspenseQuery(skillDetailQueryOptions(skillId));
	const {
		data: comments = [],
		isLoading: commentsLoading,
		isError: commentsIsError,
		error: commentsError,
	} = useQuery(skillCommentsQueryOptions(skillId));
	const commentsQueryError = commentsIsError
		? commentsError instanceof Error
			? commentsError.message
			: "An unexpected error occurred."
		: null;

	const { isUpvoted, toggleUpvote } = useUpvotes();
	const { isSaved, toggleBookmark } = useBookmarks();

	const [copiedKey, setCopiedKey] = useState<string | null>(null);
	const [commentText, setCommentText] = useState("");
	const [commentError, setCommentError] = useState<string | null>(null);

	const handleCopy = (key: string, text: string) => {
		navigator.clipboard.writeText(text);
		setCopiedKey(key);
		setTimeout(() => setCopiedKey(null), 2000);
	};

	const deleteSkillMutation = useMutation({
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

	const addCommentMutation = useMutation({
		mutationFn: async (content: string) => {
			if (!user || !session) throw new Error("Sign in to post a comment.");
			const supabase = createClerkSupabaseClient(() => session.getToken());
			return createSkillComment(supabase, skillId, user.id, content);
		},
		onSuccess: () => {
			setCommentText("");
			setCommentError(null);
			queryClient.invalidateQueries({ queryKey: ["skill-comments", skillId] });
			queryClient.invalidateQueries({ queryKey: ["skills", skillId] });
			queryClient.invalidateQueries({ queryKey: ["skills"] });
		},
		onError: (err: Error) => {
			setCommentError(err.message);
		},
	});

	const deleteCommentMutation = useMutation({
		mutationFn: async (commentId: string) => {
			if (!session) throw new Error("Not authenticated");
			const supabase = createClerkSupabaseClient(() => session.getToken());
			await deleteSkillComment(supabase, commentId);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["skill-comments", skillId] });
			queryClient.invalidateQueries({ queryKey: ["skills", skillId] });
			queryClient.invalidateQueries({ queryKey: ["skills"] });
		},
	});

	const handleCommentSubmit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setCommentError(null);
		if (!commentText.trim()) {
			setCommentError("Please enter a comment before posting.");
			return;
		}
		addCommentMutation.mutate(commentText);
	};

	if (isEditRoute) {
		return <Outlet />;
	}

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
	const upvoted = isUpvoted(skill.id);
	const bookmarked = isSaved(skill.id);
	const authorName = skill.author?.username || "anonymous";
	const authorAvatar = skill.author?.image_url || "/logo512.png";
	const formattedDate = new Date(skill.created_at).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});

	const handleRequireAuthAction = (action: () => void) => {
		if (!user) {
			navigate({ to: "/sign-in/$", params: { _splat: "" } });
			return;
		}
		action();
	};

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
				{/* LEFT COLUMN: Title, Description, Tags, Code Blocks, Comments */}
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
						<div className="mb-8 flex flex-col gap-3">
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

					{/* DISCUSSION / COMMENTS SECTION */}
					<section id="comments" className="mt-2 flex flex-col gap-5">
						<div className="flex items-center justify-between border-b border-border-subtle pb-3">
							<h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
								<MessageSquare size={19} className="text-primary" />
								Discussion
							</h2>
							<span className="rounded-full bg-secondary px-2.5 py-1 font-mono text-xs font-semibold text-text-muted">
								{comments.length}
							</span>
						</div>

						{user ? (
							<form
								onSubmit={handleCommentSubmit}
								className="rounded-lg border border-border-subtle bg-card p-4"
							>
								<div className="mb-3 flex items-center gap-2.5">
									<img
										src={user.imageUrl || "/logo512.png"}
										alt=""
										className="h-8 w-8 rounded-full border border-border-subtle object-cover"
									/>
									<span className="text-sm font-semibold text-foreground">
										{user.username || user.firstName || "You"}
									</span>
								</div>
								<label className="sr-only" htmlFor="skill-comment">
									Write a comment
								</label>
								<textarea
									id="skill-comment"
									rows={3}
									maxLength={2000}
									value={commentText}
									onChange={(event) => setCommentText(event.target.value)}
									placeholder="Share feedback, tips, or ask a question about this skill..."
									className="w-full resize-y rounded-md border border-border-subtle bg-background p-3 text-sm text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
								/>
								{commentError && (
									<p role="alert" className="mt-2 text-xs text-destructive">
										{commentError}
									</p>
								)}
								<div className="mt-3 flex justify-end">
									<button
										type="submit"
										disabled={addCommentMutation.isPending}
										className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
									>
										<Send size={14} />
										{addCommentMutation.isPending
											? "Posting..."
											: "Post Comment"}
									</button>
								</div>
							</form>
						) : (
							<div className="flex items-center justify-between gap-4 rounded-lg border border-border-subtle bg-card p-4">
								<p className="text-sm text-text-muted">
									Sign in to join the discussion.
								</p>
								<Link
									to="/sign-in/$"
									params={{ _splat: "" }}
									className="inline-flex shrink-0 items-center gap-2 rounded-md border border-border-subtle bg-secondary px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
								>
									<LogIn size={14} />
									Sign in
								</Link>
							</div>
						)}

						{commentsQueryError ? (
							<div
								role="alert"
								className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
							>
								Could not load comments: {commentsQueryError}
							</div>
						) : commentsLoading ? (
							<p className="py-6 text-center text-sm text-text-muted">
								Loading comments...
							</p>
						) : comments.length === 0 ? (
							<p className="rounded-lg border border-border-subtle bg-card py-8 text-center text-sm text-text-muted">
								No comments yet. Start the discussion!
							</p>
						) : (
							<div className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-card">
								{comments.map((comment) => {
									const commenterName = comment.author?.username || "anonymous";
									const commenterAvatar =
										comment.author?.image_url || "/logo512.png";
									const isCommentOwner = Boolean(
										user?.id && user.id === comment.author_id,
									);
									const commentDate = new Date(
										comment.created_at,
									).toLocaleDateString("en-US", {
										month: "short",
										day: "numeric",
										year: "numeric",
									});

									return (
										<article key={comment.id} className="flex gap-3 p-4">
											<img
												src={commenterAvatar}
												alt=""
												className="h-9 w-9 shrink-0 rounded-full border border-border-subtle object-cover"
											/>
											<div className="min-w-0 flex-1">
												<div className="mb-2 flex items-center justify-between gap-3">
													<div className="flex min-w-0 items-center gap-2">
														<span className="truncate text-sm font-semibold text-foreground">
															{commenterName}
														</span>
														<time
															dateTime={comment.created_at}
															className="shrink-0 text-xs text-text-muted"
														>
															{commentDate}
														</time>
													</div>
													{isCommentOwner && (
														<button
															type="button"
															disabled={deleteCommentMutation.isPending}
															onClick={() =>
																deleteCommentMutation.mutate(comment.id)
															}
															aria-label="Delete comment"
															title="Delete comment"
															className="rounded p-1 text-text-muted transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
														>
															<Trash2 size={14} />
														</button>
													)}
												</div>
												<p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/90">
													{comment.content}
												</p>
											</div>
										</article>
									);
								})}
							</div>
						)}
						{deleteCommentMutation.isError && (
							<p role="alert" className="text-xs text-destructive">
								{deleteCommentMutation.error.message}
							</p>
						)}
					</section>
				</div>

				{/* RIGHT COLUMN: Sticky Author & Actions Card */}
				<aside className="lg:sticky lg:top-24">
					<div className="rounded-lg border border-border-subtle bg-card p-5">
						<div className="flex items-center gap-3.5">
							<img
								src={authorAvatar}
								alt=""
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

						<button
							type="button"
							onClick={() => handleCopy("cta", skill.install_command)}
							className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
						>
							{copiedKey === "cta" ? (
								<>
									<Check size={15} />
									Copied Command!
								</>
							) : (
								<>
									<Terminal size={15} />
									Copy Install Command
								</>
							)}
						</button>

						<div className="mt-3 grid grid-cols-2 gap-2">
							<button
								type="button"
								onClick={() =>
									handleRequireAuthAction(() => toggleUpvote(skill.id))
								}
								aria-pressed={upvoted}
								aria-label={upvoted ? "Remove upvote" : "Upvote skill"}
								className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
									upvoted
										? "border-primary/40 bg-primary/15 text-primary"
										: "border-border-subtle bg-secondary text-secondary-foreground hover:bg-accent"
								}`}
							>
								<ArrowUp size={15} />
								Upvote
								<span className="font-mono text-xs">
									{skill.upvote_count ?? 0}
								</span>
							</button>
							<button
								type="button"
								onClick={() =>
									handleRequireAuthAction(() => toggleBookmark(skill.id))
								}
								aria-pressed={bookmarked}
								aria-label={bookmarked ? "Remove saved skill" : "Save skill"}
								className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
									bookmarked
										? "border-primary/40 bg-primary/15 text-primary"
										: "border-border-subtle bg-secondary text-secondary-foreground hover:bg-accent"
								}`}
							>
								<Bookmark
									size={15}
									className={bookmarked ? "fill-primary" : ""}
								/>
								{bookmarked ? "Saved" : "Save"}
							</button>
						</div>

						{isOwner && (
							<div className="mt-2 flex flex-col gap-2 border-t border-border-subtle pt-3">
								<Link
									to="/skills/$skillId/edit"
									params={{ skillId: skill.id }}
									className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-border-subtle bg-secondary px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
								>
									<Pencil size={14} />
									<span>Edit Skill</span>
								</Link>
								<button
									type="button"
									disabled={deleteSkillMutation.isPending}
									onClick={() => deleteSkillMutation.mutate()}
									className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/20 disabled:opacity-50"
								>
									<Trash2 size={14} />
									{deleteSkillMutation.isPending
										? "Deleting..."
										: "Delete Skill"}
								</button>
							</div>
						)}
						{deleteSkillMutation.isError && (
							<p role="alert" className="mt-3 text-xs text-destructive">
								{deleteSkillMutation.error.message}
							</p>
						)}
					</div>
				</aside>
			</div>
		</section>
	);
}
