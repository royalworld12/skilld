import type { Skill } from "../types/skill";
import { publicSupabase } from "./supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function getAllSkills(): Promise<Skill[]> {
	const { data, error } = await publicSupabase
		.from("skills")
		.select(`
			*,
			author:users (
				clerk_id,
				username,
				image_url
			)
		`)
		.order("created_at", { ascending: false });

	if (error) throw new Error(error.message);
	return data as Skill[];
}

export async function getSkillById(id: string): Promise<Skill | null> {
	const { data, error } = await publicSupabase
		.from("skills")
		.select(`
			*,
			author:users (
				clerk_id,
				username,
				image_url
			)
		`)
		.eq("id", id)
		.single();

	if (error) {
		if (error.code === "PGRST116") return null; // Row not found
		throw new Error(error.message);
	}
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
		.select(`
			*,
			author:users (
				clerk_id,
				username,
				image_url
			)
		`)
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
