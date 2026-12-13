import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  fetchCampusInventory,
  sortCampusesByInventory,
  type CampusInventory,
} from "../lib/campusInventory";

export function useCampusInventory() {
  const [inventory, setInventory] = useState<CampusInventory[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;
      setLoading(true);
      setError(null);

      void fetchCampusInventory()
        .then((nextInventory) => {
          if (!isCurrent) return;
          setInventory((current) => {
            if (!current) return sortCampusesByInventory(nextInventory);
            const refreshed = new Map(
              nextInventory.map((item) => [item.name, item]),
            );
            return current.map((item) => {
              const next = refreshed.get(item.name);
              return next ? { ...next, initialIndex: item.initialIndex } : item;
            });
          });
        })
        .catch((loadError: unknown) => {
          console.error("Failed to refresh campus inventory:", loadError);
          if (isCurrent) {
            setError("Campus counts could not be refreshed.");
          }
        })
        .finally(() => {
          if (isCurrent) setLoading(false);
        });

      return () => {
        isCurrent = false;
      };
    }, [retryCount]),
  );

  return {
    inventory,
    loading,
    error,
    retry: () => setRetryCount((count) => count + 1),
  };
}
