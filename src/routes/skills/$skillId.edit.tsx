import { useSession, useUser } from "@clerk/tanstack-react-start";
import {
	queryOptions,
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	Code2,
	FileText,
	LogIn,
	Save,
	ShieldAlert,
	Tag,
	Terminal,
	X,
} from "lucide-react";
import { useState } from "react";
import { createSeoMeta } from "#/lib/seo";
import { getSkillById, updateSkill } from "#/lib/skills";
import { createClerkSupabaseClient } from "#/lib/supabase/client";
import type { CreateSkillInput } from "#/types/skill";

const skillDetailQueryOptions = (skillId: string) =>
	queryOptions({
		queryKey: ["skills", skillId],
		queryFn: () => getSkillById(skillId),
	});

export const Route = createFileRoute("/skills/$skillId/edit")({
	head: () => ({
		meta: createSeoMeta({
			title: "Edit Skill | Skilld",
			description:
				"Update the details and configuration for your published skill.",
			noindex: true,
		}),
	}),
	loader: ({ context, params }) => {
		return context.queryClient.ensureQueryData(
			skillDetailQueryOptions(params.skillId),
		);
	},
	component: EditSkillPage,
});

function EditSkillPage() {
	const { skillId } = Route.useParams();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { user, isLoaded } = useUser();
	const { session } = useSession();

	const { data: skill } = useSuspenseQuery(skillDetailQueryOptions(skillId));

	const [title, setTitle] = useState(skill?.title ?? "");
	const [description, setDescription] = useState(skill?.description ?? "");
	const [tagInput, setTagInput] = useState("");
	const [tags, setTags] = useState<string[]>(skill?.tags ?? []);
	const [installCommand, setInstallCommand] = useState(
		skill?.install_command ?? "",
	);
	const [promptConfig, setPromptConfig] = useState(skill?.prompt_config ?? "");
	const [usageExample, setUsageExample] = useState(skill?.usage_example ?? "");
	const [formError, setFormError] = useState<string | null>(null);

	const updateMutation = useMutation({
		mutationFn: async (input: CreateSkillInput) => {
			if (!user || !session || !skill) {
				throw new Error("You must be signed in to update this skill.");
			}
			const supabase = createClerkSupabaseClient(() => session.getToken());
			return updateSkill(supabase, skill.id, input);
		},
		onSuccess: (updatedSkill) => {
			queryClient.setQueryData(["skills", updatedSkill.id], updatedSkill);
			queryClient.invalidateQueries({ queryKey: ["skills"] });
			queryClient.invalidateQueries({ queryKey: ["my-skills", user?.id] });
			navigate({
				to: "/skills/$skillId",
				params: { skillId: updatedSkill.id },
			});
		},
		onError: (err: Error) => {
			setFormError(err.message);
		},
	});

	if (!skill) {
		return (
			<section className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-16 text-center">
				<h2 className="text-2xl font-bold text-foreground">Skill not found</h2>
				<p className="text-text-muted">
					The skill you are trying to edit does not exist.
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

	if (!isLoaded) {
		return (
			<section id="new-skill" className="loading">
				<p>Verifying ownership...</p>
			</section>
		);
	}

	if (!user) {
		return (
			<section className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-16 text-center">
				<div className="flex h-12 w-12 items-center justify-center rounded-full border border-border-subtle bg-card text-primary">
					<LogIn size={20} />
				</div>
				<h1 className="text-2xl font-bold text-foreground">
					Sign in to edit this skill
				</h1>
				<p className="text-sm text-text-muted">
					Only the skill author can make changes.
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

	const isOwner = Boolean(user?.id && user.id === skill.author_id);

	if (!isOwner) {
		return (
			<section className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-16 text-center">
				<div className="flex h-12 w-12 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
					<ShieldAlert size={20} />
				</div>
				<h1 className="text-2xl font-bold text-foreground">Access denied</h1>
				<p className="text-sm text-text-muted">
					Only the author of this skill can edit its configuration.
				</p>
				<Link
					to="/skills/$skillId"
					params={{ skillId: skill.id }}
					className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
				>
					<ArrowLeft size={16} />
					<span>Back to Skill</span>
				</Link>
			</section>
		);
	}

	const addTag = (raw: string) => {
		const cleaned = raw.trim().toLowerCase().replace(/^#/, "");
		if (!cleaned) {
			setTagInput("");
			return;
		}
		if (tags.includes(cleaned)) {
			setTagInput("");
			return;
		}
		if (tags.length >= 8) {
			setFormError("You can add up to 8 tags.");
			return;
		}
		setTags((prev) => [...prev, cleaned]);
		setTagInput("");
	};

	const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter" || e.key === ",") {
			e.preventDefault();
			addTag(tagInput);
		} else if (e.key === "Backspace" && !tagInput && tags.length > 0) {
			setTags((prev) => prev.slice(0, -1));
		}
	};

	const removeTag = (tagToRemove: string) => {
		setTags((prev) => prev.filter((t) => t !== tagToRemove));
	};

	const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setFormError(null);

		const finalTags = [...tags];
		const pendingTag = tagInput.trim().toLowerCase().replace(/^#/, "");
		if (pendingTag && !finalTags.includes(pendingTag)) {
			finalTags.push(pendingTag);
		}
		if (finalTags.length > 8) {
			setFormError("You can add up to 8 tags.");
			return;
		}

		if (!title.trim()) {
			setFormError("Skill title is required.");
			return;
		}
		if (!description.trim()) {
			setFormError("Description is required.");
			return;
		}
		if (finalTags.length === 0) {
			setFormError("Add at least one tag.");
			return;
		}
		if (!installCommand.trim()) {
			setFormError("Install command is required.");
			return;
		}
		if (!promptConfig.trim()) {
			setFormError("Prompt configuration is required.");
			return;
		}

		updateMutation.mutate({
			title: title.trim(),
			description: description.trim(),
			tags: finalTags,
			install_command: installCommand.trim(),
			prompt_config: promptConfig.trim(),
			usage_example: usageExample.trim(),
		});
	};

	return (
		<section id="new-skill">
			<Link
				to="/skills/$skillId"
				params={{ skillId: skill.id }}
				className="back"
			>
				<ArrowLeft size={16} />
				<span>Back to skill</span>
			</Link>

			<div className="intro">
				<h1>
					Edit <span className="text-primary">Skill</span>
				</h1>
				<p>
					Update the metadata, install command, or prompt configuration for{" "}
					<span className="font-medium text-foreground">{skill.title}</span>.
				</p>
			</div>

			<form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
				{formError && (
					<div
						role="alert"
						className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
					>
						{formError}
					</div>
				)}

				{/* Card 1: General Info */}
				<div className="flex flex-col gap-5 rounded-lg border border-border-subtle bg-card p-6">
					<div className="flex items-center gap-2 border-b border-border-subtle pb-3">
						<FileText size={16} className="text-primary" />
						<h2 className="font-mono text-xs font-bold uppercase tracking-widest text-foreground">
							General Information
						</h2>
					</div>

					<div className="flex flex-col gap-2">
						<label
							htmlFor="edit-title"
							className="text-xs font-semibold uppercase tracking-wider text-foreground"
						>
							Title <span className="text-primary">*</span>
						</label>
						<input
							id="edit-title"
							type="text"
							required
							value={title}
							onChange={(e) => setTitle(e.target.value)}
							placeholder="e.g., TanStack Start + Clerk Auth"
							className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
						/>
					</div>

					<div className="flex flex-col gap-2">
						<label
							htmlFor="edit-description"
							className="text-xs font-semibold uppercase tracking-wider text-foreground"
						>
							Description <span className="text-primary">*</span>
						</label>
						<textarea
							id="edit-description"
							rows={3}
							required
							value={description}
							onChange={(e) => setDescription(e.target.value)}
							placeholder="Briefly explain what this skill does and when it is useful..."
							className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
						/>
					</div>

					<div className="flex flex-col gap-2">
						<label
							htmlFor="edit-tags"
							className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-foreground"
						>
							<span>
								Tags <span className="text-primary">*</span>
							</span>
							<span className="font-mono text-[11px] font-normal normal-case text-text-muted">
								Press Enter or comma to add ({tags.length}/8)
							</span>
						</label>

						<div className="flex flex-wrap items-center gap-2 rounded-md border border-border-subtle bg-background px-3 py-2 focus-within:border-primary">
							<Tag size={14} className="shrink-0 text-text-muted" />
							{tags.map((tag) => (
								<span
									key={tag}
									className="inline-flex items-center gap-1 rounded-sm border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary"
								>
									<span>{tag}</span>
									<button
										type="button"
										onClick={() => removeTag(tag)}
										aria-label={`Remove ${tag}`}
										className="text-primary/70 hover:text-primary"
									>
										<X size={12} />
									</button>
								</span>
							))}
							<input
								id="edit-tags"
								type="text"
								value={tagInput}
								onChange={(e) => setTagInput(e.target.value)}
								onKeyDown={handleTagKeyDown}
								onBlur={() => addTag(tagInput)}
								aria-label="Add a tag"
								placeholder={
									tags.length === 0 ? "react, tanstack..." : "Add tag..."
								}
								className="min-w-[140px] flex-1 bg-transparent py-0.5 text-sm text-foreground placeholder:text-text-muted focus:outline-none"
							/>
						</div>
					</div>
				</div>

				{/* Card 2: Technical Configuration */}
				<div className="flex flex-col gap-5 rounded-lg border border-border-subtle bg-card p-6">
					<div className="flex items-center gap-2 border-b border-border-subtle pb-3">
						<Terminal size={16} className="text-primary" />
						<h2 className="font-mono text-xs font-bold uppercase tracking-widest text-foreground">
							Technical Configuration
						</h2>
					</div>

					<div className="flex flex-col gap-2">
						<label
							htmlFor="edit-install-command"
							className="text-xs font-semibold uppercase tracking-wider text-foreground"
						>
							Install Command <span className="text-primary">*</span>
						</label>
						<div className="flex items-center gap-2 rounded-md border border-border-subtle bg-background px-3.5 py-2.5 font-mono text-sm focus-within:border-primary">
							<span className="select-none text-primary">{">_"}</span>
							<input
								id="edit-install-command"
								type="text"
								required
								value={installCommand}
								onChange={(e) => setInstallCommand(e.target.value)}
								placeholder="pnpm add @clerk/tanstack-react-start"
								className="w-full bg-transparent text-foreground placeholder:text-text-muted focus:outline-none"
							/>
						</div>
					</div>

					<div className="flex flex-col gap-2">
						<label
							htmlFor="edit-prompt-config"
							className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground"
						>
							<Code2 size={14} className="text-primary" />
							<span>
								Prompt Configuration <span className="text-primary">*</span>
							</span>
						</label>
						<p className="text-xs leading-relaxed text-text-muted">
							Describe the instructions, context, and expected behavior for this
							skill.
						</p>
						<textarea
							id="edit-prompt-config"
							rows={10}
							required
							value={promptConfig}
							onChange={(e) => setPromptConfig(e.target.value)}
							placeholder={`# Instructions\n\nExplain the task this skill performs, its constraints, and the expected output.`}
							className="w-full resize-y rounded-md border border-border-subtle bg-background px-3.5 py-3 font-mono text-sm leading-relaxed text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
						/>
					</div>

					<div className="flex flex-col gap-2">
						<label
							htmlFor="edit-usage-example"
							className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground"
						>
							<FileText size={14} className="text-primary" />
							<span>
								Usage Example{" "}
								<span className="text-text-muted">(optional)</span>
							</span>
						</label>
						<p className="text-xs leading-relaxed text-text-muted">
							Add a sample request or workflow that shows how to use this skill.
						</p>
						<textarea
							id="edit-usage-example"
							rows={5}
							value={usageExample}
							onChange={(e) => setUsageExample(e.target.value)}
							placeholder={`Example:\n"Review this component for accessibility issues and suggest fixes."`}
							className="w-full resize-y rounded-md border border-border-subtle bg-background px-3.5 py-3 font-mono text-sm leading-relaxed text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
						/>
					</div>
				</div>

				<div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
					<Link
						to="/skills/$skillId"
						params={{ skillId: skill.id }}
						className="inline-flex items-center justify-center gap-2 rounded-md border border-border-subtle bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
					>
						Cancel
					</Link>
					<button
						type="submit"
						disabled={updateMutation.isPending}
						className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
					>
						{updateMutation.isPending ? (
							<>
								<span
									className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
									aria-hidden="true"
								/>
								<span>Saving...</span>
							</>
						) : (
							<>
								<Save size={16} />
								<span>Save Changes</span>
							</>
						)}
					</button>
				</div>
			</form>
		</section>
	);
}
