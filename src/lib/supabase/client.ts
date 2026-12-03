import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_KEY;

// 1. Singleton public client for unauthenticated reads (SSR loaders, public feed)
export const publicSupabase = createClient(supabaseUrl, supabaseKey);

// 2. Authenticated client factory for Clerk users (inserts, updates, deletes)
export function createClerkSupabaseClient(
	getToken: () => Promise<string | null>,
) {
	return createClient(supabaseUrl, supabaseKey, {
		accessToken: async () => {
			return (await getToken()) ?? null;
		},
	});
}
