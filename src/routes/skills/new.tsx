import { useSession, useUser } from "@clerk/tanstack-react-start";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	Code2,
	FileText,
	LogIn,
	Plus,
	Sparkles,
	Tag,
	Terminal,
	X,
} from "lucide-react";
import { useState } from "react";
import { createSeoMeta } from "#/lib/seo";
import { createSkill } from "#/lib/skills";
import { createClerkSupabaseClient } from "#/lib/supabase/client";
import type { CreateSkillInput } from "#/types/skill";

export const Route = createFileRoute("/skills/new")({
	component: NewSkillPage,
	head: () => ({
		meta: createSeoMeta({
			title: "Submit a Skill | Skilld",
			description:
				"Publish a reusable AI agent skill, prompt, or workflow to the Skilld registry.",
			noindex: true,
		}),
	}),
});

function NewSkillPage() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { user, isLoaded } = useUser();
	const { session } = useSession();

	const [tagInput, setTagInput] = useState("");
	const [formError, setFormError] = useState<string | null>(null);

	const createMutation = useMutation({
		mutationFn: async (input: CreateSkillInput) => {
			if (!user || !session) {
				throw new Error("You must be signed in to submit a skill.");
			}
			const supabase = createClerkSupabaseClient(() => session.getToken());
			return createSkill(supabase, user.id, input);
		},
		onSuccess: (createdSkill) => {
			queryClient.invalidateQueries({ queryKey: ["skills"] });
			navigate({
				to: "/skills/$skillId",
				params: { skillId: createdSkill.id },
			});
		},
	});

	const form = useForm({
		defaultValues: {
			title: "",
			description: "",
			tags: [] as string[],
			install_command: "",
			prompt_config: "",
			usage_example: "",
		},
		onSubmit: async ({ value }) => {
			setFormError(null);
			try {
				await createMutation.mutateAsync({
					title: value.title.trim(),
					description: value.description.trim(),
					tags: value.tags,
					install_command: value.install_command.trim(),
					prompt_config: value.prompt_config.trim(),
					usage_example: value.usage_example.trim(),
				});
			} catch (error) {
				setFormError(
					error instanceof Error
						? error.message
						: "Could not publish this skill. Please try again.",
				);
			}
		},
	});

	const addTag = (raw: string) => {
		const cleaned = raw.trim().toLowerCase().replace(/^#/, "");
		if (!cleaned) return;
		const currentTags = form.getFieldValue("tags");
		if (currentTags.includes(cleaned)) {
			setTagInput("");
			return;
		}
		if (currentTags.length >= 8) {
			setFormError("You can add up to 8 tags.");
			return;
		}
		form.setFieldValue("tags", [...currentTags, cleaned]);
		setTagInput("");
	};

	const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter" || e.key === ",") {
			e.preventDefault();
			addTag(tagInput);
		} else if (
			e.key === "Backspace" &&
			!tagInput &&
			form.getFieldValue("tags").length > 0
		) {
			form.setFieldValue("tags", (currentTags) => currentTags.slice(0, -1));
		}
	};

	const removeTag = (tagToRemove: string) => {
		form.setFieldValue("tags", (currentTags) =>
			currentTags.filter((tag) => tag !== tagToRemove),
		);
	};

	const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setFormError(null);

		const pendingTag = tagInput.trim().toLowerCase().replace(/^#/, "");
		if (pendingTag) {
			const currentTags = form.getFieldValue("tags");
			if (!currentTags.includes(pendingTag)) {
				if (currentTags.length >= 8) {
					setFormError("You can add up to 8 tags.");
					return;
				}
				form.setFieldValue("tags", [...currentTags, pendingTag]);
			}
			setTagInput("");
		}
		void form.handleSubmit();
	};

	if (!isLoaded) {
		return (
			<section id="new-skill" className="loading">
				<p>Checking authentication...</p>
			</section>
		);
	}

	if (!user) {
		return (
			<section className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-16 text-center">
				<div className="flex h-12 w-12 items-center justify-center rounded-full border border-border-subtle bg-card text-primary">
					<Sparkles size={20} />
				</div>
				<h1 className="text-2xl font-bold text-foreground">
					Sign in to submit a skill
				</h1>
				<p className="text-sm text-text-muted">
					Publish reusable AI prompts, CLI commands, and configurations to the
					registry.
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
		<section id="new-skill">
			<Link to="/skills" className="back">
				<ArrowLeft size={16} />
				<span>Back to explore</span>
			</Link>

			<div className="intro">
				<h1>
					Submit a <span className="text-primary">Skill</span>
				</h1>
				<p>
					Share a reusable AI workflow, prompt configuration, or CLI tool with
					the registry.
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

					{/* Title */}
					<div className="flex flex-col gap-2">
						<label
							htmlFor="skill-title"
							className="text-xs font-semibold uppercase tracking-wider text-foreground"
						>
							Title <span className="text-primary">*</span>
						</label>
						<form.Field
							name="title"
							validators={{
								onSubmit: ({ value }) =>
									value.trim() ? undefined : "Skill title is required.",
							}}
						>
							{(field) => (
								<>
									<input
										id="skill-title"
										type="text"
										value={field.state.value}
										onChange={(e) => field.handleChange(e.target.value)}
										onBlur={field.handleBlur}
										placeholder="e.g., TanStack Start + Clerk Auth"
										aria-invalid={field.state.meta.errors.length > 0}
										className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
									/>
									{field.state.meta.isTouched &&
										field.state.meta.errors.length > 0 && (
											<p className="text-xs text-destructive" role="alert">
												{String(field.state.meta.errors[0])}
											</p>
										)}
								</>
							)}
						</form.Field>
					</div>

					{/* Description */}
					<div className="flex flex-col gap-2">
						<label
							htmlFor="skill-description"
							className="text-xs font-semibold uppercase tracking-wider text-foreground"
						>
							Description <span className="text-primary">*</span>
						</label>
						<form.Field
							name="description"
							validators={{
								onSubmit: ({ value }) =>
									value.trim() ? undefined : "Description is required.",
							}}
						>
							{(field) => (
								<>
									<textarea
										id="skill-description"
										rows={3}
										value={field.state.value}
										onChange={(e) => field.handleChange(e.target.value)}
										onBlur={field.handleBlur}
										placeholder="Briefly explain what this skill does and when developers should use it..."
										aria-invalid={field.state.meta.errors.length > 0}
										className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
									/>
									{field.state.meta.isTouched &&
										field.state.meta.errors.length > 0 && (
											<p className="text-xs text-destructive" role="alert">
												{String(field.state.meta.errors[0])}
											</p>
										)}
								</>
							)}
						</form.Field>
					</div>

					{/* Interactive Tag Input */}
					<form.Field
						name="tags"
						validators={{
							onSubmit: ({ value }) => {
								if (value.length === 0) {
									return "Add at least one tag.";
								}
								if (value.length > 8) {
									return "You can add up to 8 tags.";
								}
								return undefined;
							},
						}}
					>
						{(field) => (
							<div className="flex flex-col gap-2">
								<label
									htmlFor="skill-tags"
									className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-foreground"
								>
									<span>
										Tags <span className="text-primary">*</span>
									</span>
									<span className="font-mono text-[11px] font-normal normal-case text-text-muted">
										Press Enter or comma to add ({field.state.value.length}/8)
									</span>
								</label>

								<div className="flex flex-wrap items-center gap-2 rounded-md border border-border-subtle bg-background px-3 py-2 focus-within:border-primary">
									<Tag size={14} className="shrink-0 text-text-muted" />
									{field.state.value.map((tag) => (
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
										id="skill-tags"
										type="text"
										value={tagInput}
										onChange={(e) => setTagInput(e.target.value)}
										onKeyDown={handleTagKeyDown}
										onBlur={() => {
											field.handleBlur();
											addTag(tagInput);
										}}
										placeholder={
											field.state.value.length === 0
												? "react, tanstack, supabase..."
												: "Add another tag..."
										}
										aria-invalid={field.state.meta.errors.length > 0}
										className="min-w-[140px] flex-1 bg-transparent py-0.5 text-sm text-foreground placeholder:text-text-muted focus:outline-none"
									/>
								</div>
								{field.state.meta.isTouched &&
									field.state.meta.errors.length > 0 && (
										<p className="text-xs text-destructive" role="alert">
											{String(field.state.meta.errors[0])}
										</p>
									)}
							</div>
						)}
					</form.Field>
				</div>

				{/* Card 2: Technical Specs */}
				<div className="flex flex-col gap-5 rounded-lg border border-border-subtle bg-card p-6">
					<div className="flex items-center gap-2 border-b border-border-subtle pb-3">
						<Terminal size={16} className="text-primary" />
						<h2 className="font-mono text-xs font-bold uppercase tracking-widest text-foreground">
							Technical Configuration
						</h2>
					</div>

					{/* Install Command */}
					<div className="flex flex-col gap-2">
						<label
							htmlFor="skill-install"
							className="text-xs font-semibold uppercase tracking-wider text-foreground"
						>
							Install Command <span className="text-primary">*</span>
						</label>
						<form.Field
							name="install_command"
							validators={{
								onSubmit: ({ value }) =>
									value.trim() ? undefined : "Install command is required.",
							}}
						>
							{(field) => (
								<>
									<div className="flex items-center gap-2 rounded-md border border-border-subtle bg-background px-3.5 py-2.5 font-mono text-sm focus-within:border-primary">
										<span className="select-none text-primary">{">_"}</span>
										<input
											id="skill-install"
											type="text"
											value={field.state.value}
											onChange={(e) => field.handleChange(e.target.value)}
											onBlur={field.handleBlur}
											placeholder="pnpm add @clerk/tanstack-react-start"
											aria-invalid={field.state.meta.errors.length > 0}
											className="w-full bg-transparent text-foreground placeholder:text-text-muted focus:outline-none"
										/>
									</div>
									{field.state.meta.isTouched &&
										field.state.meta.errors.length > 0 && (
											<p className="text-xs text-destructive" role="alert">
												{String(field.state.meta.errors[0])}
											</p>
										)}
								</>
							)}
						</form.Field>
					</div>

					{/* Prompt Config */}
					<div className="flex flex-col gap-2">
						<label
							htmlFor="skill-prompt-config"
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
						<form.Field
							name="prompt_config"
							validators={{
								onSubmit: ({ value }) =>
									value.trim()
										? undefined
										: "Prompt configuration is required.",
							}}
						>
							{(field) => (
								<>
									<textarea
										id="skill-prompt-config"
										rows={10}
										value={field.state.value}
										onChange={(e) => field.handleChange(e.target.value)}
										onBlur={field.handleBlur}
										placeholder={`# Instructions\n\nExplain the task this skill performs, its constraints, and the expected output.`}
										aria-invalid={field.state.meta.errors.length > 0}
										className="w-full resize-y rounded-md border border-border-subtle bg-background px-3.5 py-3 font-mono text-sm leading-relaxed text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
									/>
									{field.state.meta.isTouched &&
										field.state.meta.errors.length > 0 && (
											<p className="text-xs text-destructive" role="alert">
												{String(field.state.meta.errors[0])}
											</p>
										)}
								</>
							)}
						</form.Field>
					</div>

					{/* Optional Usage Example */}
					<div className="flex flex-col gap-2">
						<label
							htmlFor="skill-usage-example"
							className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground"
						>
							<Plus size={14} className="text-primary" />
							<span>
								Usage Example{" "}
								<span className="text-text-muted">(optional)</span>
							</span>
						</label>
						<p className="text-xs leading-relaxed text-text-muted">
							Add a sample request or workflow that shows how to use this skill.
						</p>
						<form.Field name="usage_example">
							{(field) => (
								<textarea
									id="skill-usage-example"
									rows={5}
									value={field.state.value}
									onChange={(e) => field.handleChange(e.target.value)}
									onBlur={field.handleBlur}
									placeholder={`Example:\n"Review this component for accessibility issues and suggest fixes."`}
									className="w-full resize-y rounded-md border border-border-subtle bg-background px-3.5 py-3 font-mono text-sm leading-relaxed text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
								/>
							)}
						</form.Field>
					</div>
				</div>

				<div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
					<Link
						to="/skills"
						className="inline-flex items-center justify-center gap-2 rounded-md border border-border-subtle bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
					>
						Cancel
					</Link>
					<button
						type="submit"
						disabled={createMutation.isPending}
						className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
					>
						{createMutation.isPending ? (
							<>
								<span
									className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
									aria-hidden="true"
								/>
								<span>Publishing...</span>
							</>
						) : (
							<>
								<Sparkles size={16} />
								<span>Publish Skill</span>
							</>
						)}
					</button>
				</div>
			</form>
		</section>
	);
}
