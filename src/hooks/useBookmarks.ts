import { getSavedSkillIds, toggleBookmarkSkill } from "#/lib/skills";
import { createClerkSupabaseClient } from "#/lib/supabase/client";
import { useSession, useUser } from "@clerk/tanstack-react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export function useBookmarks() {
	const { user } = useUser();
	const { session } = useSession();
	const queryClient = useQueryClient();

	const userId = user?.id;
	const queryKey = ["saved-skill-ids", userId];

	const { data: savedIds = [] } = useQuery({
		queryKey,
		enabled: Boolean(userId && session),
		queryFn: async () => {
			if (!userId || !session) return [];
			const supabase = createClerkSupabaseClient(() => session.getToken());
			return getSavedSkillIds(supabase, userId);
		},
	});

	const toggleMutation = useMutation({
		mutationFn: async (skillId: string) => {
			if (!userId || !session) {
				throw new Error("Sign in to bookmark skills");
			}
			const isCurrentlySaved = savedIds.includes(skillId);
			const supabase = createClerkSupabaseClient(() => session.getToken());
			return toggleBookmarkSkill(supabase, userId, skillId, isCurrentlySaved);
		},
		onMutate: async (skillId: string) => {
			await queryClient.cancelQueries({ queryKey });
			const previousIds = queryClient.getQueryData<string[]>(queryKey) ?? [];

			const nextIds = previousIds.includes(skillId)
				? previousIds.filter((id) => id !== skillId)
				: [...previousIds, skillId];

			queryClient.setQueryData<string[]>(queryKey, nextIds);
			return { previousIds };
		},
		onError: (_err, _skillId, context) => {
			if (context?.previousIds) {
				queryClient.setQueryData(queryKey, context.previousIds);
			}
		},
		onSettled: () => {
			queryClient.invalidateQueries({ queryKey });
			queryClient.invalidateQueries({ queryKey: ["saved-skills", userId] });
		},
	});

	return {
		savedIds,
		isSaved: (skillId: string) => savedIds.includes(skillId),
		toggleBookmark: (skillId: string) => toggleMutation.mutate(skillId),
		isSignedIn: Boolean(userId),
	};
}
