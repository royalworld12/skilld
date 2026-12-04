import type { SupabaseClient } from "@supabase/supabase-js";
import type {
	CreateSkillInput,
	SavedSkillRow,
	Skill,
	SkillComment,
} from "../types/skill";
import { publicSupabase } from "./supabase/client";

const SKILL_WITH_AUTHOR_SELECT = `
	*,
	author:users!author_id (
		clerk_id,
		username,
		image_url
	),
	upvotes:skill_upvotes(count),
	comments:skill_comments(count)
`;

function normalizeSkill(raw: any): Skill {
	return {
		...raw,
		upvote_count: raw.upvotes?.[0]?.count ?? 0,
		comment_count: raw.comments?.[0]?.count ?? 0,
	};
}

export async function getAllSkills(): Promise<Skill[]> {
	const { data, error } = await publicSupabase
		.from("skills")
		.select(SKILL_WITH_AUTHOR_SELECT)
		.order("created_at", { ascending: false });

	if (error) throw new Error(error.message);
	return (data ?? []).map(normalizeSkill);
}

export async function getSkillById(id: string): Promise<Skill | null> {
	const { data, error } = await publicSupabase
		.from("skills")
		.select(SKILL_WITH_AUTHOR_SELECT)
		.eq("id", id)
		.single();

	if (error) {
		if (error.code === "PGRST116") return null;
		throw new Error(error.message);
	}
	return normalizeSkill(data);
}

export async function getSkillsByAuthor(authorId: string): Promise<Skill[]> {
	const { data, error } = await publicSupabase
		.from("skills")
		.select(SKILL_WITH_AUTHOR_SELECT)
		.eq("author_id", authorId)
		.order("created_at", { ascending: false });

	if (error) throw new Error(error.message);
	return (data ?? []).map(normalizeSkill);
}

export async function createSkill(
	supabase: SupabaseClient,
	userId: string,
	input: CreateSkillInput,
): Promise<Skill> {
	const { data, error } = await supabase
		.from("skills")
		.insert({
			author_id: userId,
			title: input.title,
			description: input.description,
			tags: input.tags,
			install_command: input.install_command,
			prompt_config: input.prompt_config,
			usage_example: input.usage_example,
		})
		.select(SKILL_WITH_AUTHOR_SELECT)
		.single();

	if (error) throw new Error(error.message);
	return normalizeSkill(data);
}

export async function deleteSkill(
	supabase: SupabaseClient,
	id: string,
): Promise<void> {
	const { error } = await supabase.from("skills").delete().eq("id", id);
	if (error) throw new Error(error.message);
}

export async function searchSkills(
	query?: string,
	tag?: string,
): Promise<Skill[]> {
	let req = publicSupabase
		.from("skills")
		.select(SKILL_WITH_AUTHOR_SELECT)
		.order("created_at", { ascending: false });

	if (tag) {
		req = req.contains("tags", [tag]);
	}

	if (query?.trim()) {
		req = req.or(`title.ilike.%${query}%,description.ilike.%${query}%`);
	}

	const { data, error } = await req;
	if (error) throw new Error(error.message);
	return (data ?? []).map(normalizeSkill);
}

// ==========================================
// BOOKMARKS
// ==========================================
export async function getSavedSkillIds(
	supabase: SupabaseClient,
	userId: string,
): Promise<string[]> {
	const { data, error } = await supabase
		.from("saved_skills")
		.select("skill_id")
		.eq("user_id", userId);

	if (error) throw new Error(error.message);
	return (data ?? []).map((row) => row.skill_id);
}

export async function getSavedSkillsList(
	supabase: SupabaseClient,
	userId: string,
): Promise<SavedSkillRow[]> {
	const { data, error } = await supabase
		.from("saved_skills")
		.select(`
			created_at,
			skill:skills (
				${SKILL_WITH_AUTHOR_SELECT}
			)
		`)
		.eq("user_id", userId)
		.order("created_at", { ascending: false });

	if (error) throw new Error(error.message);

	return ((data ?? []) as unknown as SavedSkillRow[])
		.filter((row) => row.skill !== null)
		.map((row) => ({
			...row,
			skill: normalizeSkill(row.skill),
		}));
}

export async function toggleBookmarkSkill(
	supabase: SupabaseClient,
	userId: string,
	skillId: string,
	isCurrentlySaved: boolean,
): Promise<boolean> {
	if (isCurrentlySaved) {
		const { error } = await supabase
			.from("saved_skills")
			.delete()
			.eq("user_id", userId)
			.eq("skill_id", skillId);

		if (error) throw new Error(error.message);
		return false;
	}

	const { error } = await supabase.from("saved_skills").insert({
		user_id: userId,
		skill_id: skillId,
	});

	if (error) throw new Error(error.message);
	return true;
}

// ==========================================
// UPVOTES
// ==========================================
export async function getUpvotedSkillIds(
	supabase: SupabaseClient,
	userId: string,
): Promise<string[]> {
	const { data, error } = await supabase
		.from("skill_upvotes")
		.select("skill_id")
		.eq("user_id", userId);

	if (error) throw new Error(error.message);
	return (data ?? []).map((row) => row.skill_id);
}

export async function toggleUpvoteSkill(
	supabase: SupabaseClient,
	userId: string,
	skillId: string,
	isCurrentlyUpvoted: boolean,
): Promise<boolean> {
	if (isCurrentlyUpvoted) {
		const { error } = await supabase
			.from("skill_upvotes")
			.delete()
			.eq("user_id", userId)
			.eq("skill_id", skillId);

		if (error) throw new Error(error.message);
		return false;
	}

	const { error } = await supabase.from("skill_upvotes").insert({
		user_id: userId,
		skill_id: skillId,
	});

	if (error) throw new Error(error.message);
	return true;
}

// ==========================================
// COMMENTS (Detail Page)
// ==========================================
export async function getCommentsBySkillId(
	skillId: string,
): Promise<SkillComment[]> {
	const { data, error } = await publicSupabase
		.from("skill_comments")
		.select(`
			*,
			author:users!skill_comments_author_id_fkey (
				clerk_id,
				username,
				image_url
			)
		`)
		.eq("skill_id", skillId)
		.order("created_at", { ascending: true });

	if (error) throw new Error(error.message);
	return (data ?? []) as SkillComment[];
}

export async function createSkillComment(
	supabase: SupabaseClient,
	skillId: string,
	authorId: string,
	content: string,
): Promise<SkillComment> {
	const { data, error } = await supabase
		.from("skill_comments")
		.insert({
			skill_id: skillId,
			author_id: authorId,
			content: content.trim(),
		})
		.select(`
			*,
			author:users!skill_comments_author_id_fkey (
				clerk_id,
				username,
				image_url
			)
		`)
		.single();

	if (error) throw new Error(error.message);
	return data as SkillComment;
}

export async function deleteSkillComment(
	supabase: SupabaseClient,
	commentId: string,
): Promise<void> {
	const { error } = await supabase
		.from("skill_comments")
		.delete()
		.eq("id", commentId);

	if (error) throw new Error(error.message);
}

export async function updateSkill(
	supabase: SupabaseClient,
	id: string,
	input: Partial<CreateSkillInput>,
): Promise<Skill> {
	const { data, error } = await supabase
		.from("skills")
		.update({
			title: input.title,
			description: input.description,
			tags: input.tags,
			install_command: input.install_command,
			prompt_config: input.prompt_config,
			usage_example: input.usage_example,
		})
		.eq("id", id)
		.select(SKILL_WITH_AUTHOR_SELECT)
		.single();

	if (error) throw new Error(error.message);
	return normalizeSkill(data);
}
