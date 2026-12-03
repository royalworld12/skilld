// src/components/SyncUserToSupabase.tsx

import { useSession, useUser } from "@clerk/tanstack-react-start";
import { useEffect, useRef } from "react";
import { createClerkSupabaseClient } from "../lib/supabase/client";

export function SyncUserToSupabase() {
	const { user, isLoaded } = useUser();
	const { session } = useSession();
	const lastSyncedRef = useRef<string | null>(null);

	const clerkId = user?.id;
	const email = user?.primaryEmailAddress?.emailAddress ?? "";
	const username = user?.username ?? user?.firstName ?? null;
	const imageUrl = user?.imageUrl ?? null;

	useEffect(() => {
		if (!isLoaded || !clerkId || !session) return;

		// Create a fingerprint of the user data
		const fingerprint = JSON.stringify({ clerkId, email, username, imageUrl });

		// Skip if we already synced this exact data during this browser session
		if (lastSyncedRef.current === fingerprint) return;

		const syncUser = async () => {
			const supabase = createClerkSupabaseClient(() => session.getToken());

			const { error } = await supabase.from("users").upsert(
				{
					clerk_id: clerkId,
					email,
					username,
					image_url: imageUrl,
				},
				{ onConflict: "clerk_id" },
			);

			if (!error) {
				lastSyncedRef.current = fingerprint;
			} else {
				console.error("Failed to sync user:", error.message);
			}
		};

		syncUser();
	}, [isLoaded, clerkId, email, username, imageUrl, session]);

	return null;
}
