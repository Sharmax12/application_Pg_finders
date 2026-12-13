export type DiscoveryEvent =
  | "search_result_nonzero"
  | "search_result_zero"
  | "email_draft_tapped"
  | "guest_save_signin";

export async function trackDiscoveryEvent(event: DiscoveryEvent): Promise<void> {
  try {
    const { supabase } = await import("./superbase");
    const { error } = await supabase.rpc("record_discovery_event", {
      p_event: event,
    });
    if (error) throw error;
  } catch (error) {
    console.error("Could not record a privacy-safe discovery event:", error);
  }
}
