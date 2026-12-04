// src/types/skill.ts
export interface SkillAuthor {
	clerk_id: string;
	username: string | null;
	image_url: string | null;
	email: string | null;
}

export interface Skill {
	id: string;
	author_id: string;
	title: string;
	description: string;
	tags: string[];
	install_command: string;
	prompt_config: string;
	usage_example: string;
	created_at: string;
	// Joined relation from `users` table
	author?: SkillAuthor;
	upvote_count?: number;
	comment_count?: number;
}

export interface SkillComment {
	id: string;
	skill_id: string;
	author_id: string;
	content: string;
	created_at: string;
	author?: SkillAuthor;
}

export interface CreateSkillInput {
	title: string;
	description: string;
	tags: string[];
	install_command: string;
	prompt_config: string;
	usage_example: string;
}

export interface SavedSkillRow {
	created_at: string;
	skill: Skill;
}
