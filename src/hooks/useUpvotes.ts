import { useSession, useUser } from "@clerk/tanstack-react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getUpvotedSkillIds, toggleUpvoteSkill } from "#/lib/skills";
import { createClerkSupabaseClient } from "#/lib/supabase/client";
import type { Skill } from "#/types/skill";

export function useUpvotes() {
	const { user } = useUser();
	const { session } = useSession();
	const queryClient = useQueryClient();

	const userId = user?.id;
	const queryKey = ["upvoted-skill-ids", userId];

	const { data: upvotedIds = [] } = useQuery({
		queryKey,
		enabled: Boolean(userId && session),
		queryFn: async () => {
			if (!userId || !session) return [];
			const supabase = createClerkSupabaseClient(() => session.getToken());
			return getUpvotedSkillIds(supabase, userId);
		},
	});

	const toggleMutation = useMutation({
		mutationFn: async (skillId: string) => {
			if (!userId || !session) {
				throw new Error("Sign in to upvote skills");
			}
			const isCurrentlyUpvoted = upvotedIds.includes(skillId);
			const supabase = createClerkSupabaseClient(() => session.getToken());
			return toggleUpvoteSkill(supabase, userId, skillId, isCurrentlyUpvoted);
		},
		onMutate: async (skillId: string) => {
			const skillQueryKey = ["skills", skillId];
			await Promise.all([
				queryClient.cancelQueries({ queryKey }),
				queryClient.cancelQueries({ queryKey: skillQueryKey, exact: true }),
			]);
			const previousIds = queryClient.getQueryData<string[]>(queryKey) ?? [];
			const previousSkill = queryClient.getQueryData<Skill | null>(
				skillQueryKey,
			);

			const nextIds = previousIds.includes(skillId)
				? previousIds.filter((id) => id !== skillId)
				: [...previousIds, skillId];

			queryClient.setQueryData<string[]>(queryKey, nextIds);
			queryClient.setQueryData<Skill | null>(skillQueryKey, (currentSkill) =>
				currentSkill
					? {
							...currentSkill,
							upvote_count: Math.max(
								0,
								(currentSkill.upvote_count ?? 0) +
									(previousIds.includes(skillId) ? -1 : 1),
							),
						}
					: currentSkill,
			);
			return { previousIds, previousSkill, skillQueryKey };
		},
		onError: (_err, _skillId, context) => {
			if (context?.previousIds) {
				queryClient.setQueryData(queryKey, context.previousIds);
			}
			if (context?.previousSkill !== undefined) {
				queryClient.setQueryData(context.skillQueryKey, context.previousSkill);
			}
		},
		onSettled: (_data, _err, skillId) => {
			queryClient.invalidateQueries({ queryKey });
			queryClient.invalidateQueries({ queryKey: ["skills"] });
			queryClient.invalidateQueries({ queryKey: ["skills", skillId] });
		},
	});

	return {
		upvotedIds,
		isUpvoted: (skillId: string) => upvotedIds.includes(skillId),
		toggleUpvote: (skillId: string) => toggleMutation.mutate(skillId),
		isSignedIn: Boolean(userId),
	};
}
