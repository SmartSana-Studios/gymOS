import { supabase } from '@/lib/supabase';
import { getCurrentMember } from '@/services/progress';

/** The saved height and starting weight of the caller's current member row, or null when they could not be read. Never blanks for an unread row: the save that follows writes
 * both fields. */
export async function readSavedBody() {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return null;
  const current = await getCurrentMember(userId);
  if (!current) return null;
  const { data, error } = await supabase.from('members').select('height_cm, starting_weight_kg').eq('id', current.memberId).single();
  return error ? null : data;
}
