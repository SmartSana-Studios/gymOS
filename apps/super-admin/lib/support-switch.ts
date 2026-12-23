import { connection } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";

/** True when two-step sign-in is not switched on for Super Admins: every GymOS Support function then refuses, by design. */
export async function supportSwitchedOff(): Promise<boolean> {
  // Read per visit, never while the page is built: a preview build has no service key.
  await connection();
  const { data, error } = await createAdminClient().rpc("super_admin_aal2_required");
  return !error && data === false;
}
