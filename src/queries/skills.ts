import { queryOptions } from "@tanstack/react-query";
import { getAllSkills, getSkillById } from "../lib/skills";

export const skillsQueryOptions = queryOptions({
	queryKey: ["skills"],
	queryFn: () => getAllSkills(),
	staleTime: 1000 * 60, // 1 minute
});

export const skillDetailQueryOptions = (id: string) =>
	queryOptions({
		queryKey: ["skills", id],
		queryFn: () => getSkillById(id),
	});
