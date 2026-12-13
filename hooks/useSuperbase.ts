import { useMemo, useRef } from "react";
import { createSupabaseClient } from "../lib/superbase";
import { useAuth } from "@clerk/expo";

export function useSuperbase() {
  const { getToken } = useAuth();
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  return useMemo(
    () => createSupabaseClient(() => getTokenRef.current()),
    [],
  );
}