import { useCallback, useEffect, useState } from "react";
import { ACTIVE_RENTAL_RELATION } from "../../lib/activeRentals";
import { cityFilter } from "../../lib/delhi";
import { queryProperties } from "../../lib/propertyData";
import { supabase } from "../../lib/superbase";
import type { Property } from "../../types/types";

export type ListingState = "loading" | "ready" | "error";

type Options = {
  isLoaded: boolean;
  isSignedIn: boolean | undefined;
  embedded: boolean;
};

export function useWelcomeListings({
  isLoaded,
  isSignedIn,
  embedded,
}: Options) {
  const [listings, setListings] = useState<Property[]>([]);
  const [state, setState] = useState<ListingState>("loading");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!isLoaded || (isSignedIn && !embedded)) return;
    let isCurrent = true;

    const fetchListings = async () => {
      setState("loading");
      try {
        const { data, error } = await queryProperties<Property[]>((columns) =>
          supabase
            .from(ACTIVE_RENTAL_RELATION)
            .select(columns)
            .or(cityFilter)
            .order("created_at", { ascending: false })
            .limit(4),
        );

        if (error) throw error;
        if (isCurrent) {
          setListings(data ?? []);
          setState("ready");
        }
      } catch (error) {
        console.error("Failed to load welcome listings:", error);
        if (isCurrent) setState("error");
      }
    };

    void fetchListings();
    return () => {
      isCurrent = false;
    };
  }, [embedded, isLoaded, isSignedIn, retryCount]);

  const retry = useCallback(() => setRetryCount((count) => count + 1), []);

  return { listings, state, retry };
}
