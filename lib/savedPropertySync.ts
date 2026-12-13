import type { SupabaseClient } from "@supabase/supabase-js";
import { ACTIVE_RENTAL_RELATION } from "./activeRentals";
import { queryProperties } from "./propertyData";
import {
  queueGuestSavedForUser,
  readLocalProductData,
  removePendingSavedForUser,
} from "./localProductStorage";
import type { Property } from "../types/types";

type SyncResult = {
  synced: number;
  added: number;
  failed: number;
};

export async function syncGuestSavedForUser(
  userId: string,
  client: SupabaseClient,
): Promise<SyncResult> {
  await queueGuestSavedForUser(userId);
  const { data: localData } = await readLocalProductData();
  const pending = localData.pendingSavedByUser[userId] ?? [];
  let synced = 0;
  let added = 0;
  let failed = 0;

  for (const candidate of pending) {
    try {
      const { data: property, error: propertyError } = await queryProperties<Property>(
        (columns) =>
          client
            .from(ACTIVE_RENTAL_RELATION)
            .select(columns)
            .eq("id", candidate.id)
            .maybeSingle(),
      );
      if (propertyError) throw propertyError;
      if (!property) throw new Error("The listing is no longer active.");

      const { data, error } = await client
        .from("saved_properties")
        .upsert(
          { user_clerk_id: userId, property_id: candidate.id },
          {
            onConflict: "user_clerk_id,property_id",
            ignoreDuplicates: true,
          },
        )
        .select("property_id");
      if (error) throw error;

      synced += 1;
      if (data?.length) added += 1;
      await removePendingSavedForUser(userId, candidate.id, property);
    } catch (error) {
      failed += 1;
      console.error(`Could not sync saved listing ${candidate.id}:`, error);
    }
  }

  return { synced, added, failed };
}
