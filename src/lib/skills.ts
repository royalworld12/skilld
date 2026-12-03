import type { CreateSkillInput, SavedSkillRow, Skill } from "../types/skill";
import { publicSupabase } from "./supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

const SKILL_WITH_AUTHOR_SELECT = `
	*,
	author:users!author_id (
		clerk_id,
		username,
		image_url
	)
`;

export async function getAllSkills(): Promise<Skill[]> {
	const { data, error } = await publicSupabase
		.from("skills")
		.select(SKILL_WITH_AUTHOR_SELECT)
		.order("created_at", { ascending: false });

	if (error) throw new Error(error.message);
	return data as Skill[];
}

export async function getSkillById(id: string): Promise<Skill | null> {
	const { data, error } = await publicSupabase
		.from("skills")
		.select(SKILL_WITH_AUTHOR_SELECT)
		.eq("id", id)
		.single();

	if (error) {
		if (error.code === "PGRST116") return null; // Row not found
		throw new Error(error.message);
	}
	return data as Skill;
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
	return data as Skill;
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

	// Filter where Postgres TEXT[] column contains `tag`
	if (tag) {
		req = req.contains("tags", [tag]);
	}

	// Case-insensitive search across title or description
	if (query?.trim()) {
		req = req.or(`title.ilike.%${query}%,description.ilike.%${query}%`);
	}

	const { data, error } = await req;
	if (error) throw new Error(error.message);
	return data as Skill[];
}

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

	return ((data ?? []) as unknown as SavedSkillRow[]).filter(
		(row) => row.skill !== null,
	);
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
