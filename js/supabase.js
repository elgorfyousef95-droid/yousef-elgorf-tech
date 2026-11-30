const SUPABASE_URL = "https://ejmraawueuvfjiwoxmgm.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_imzPFzby1Qvb7GsNmBxJoA_Yz2wztpX";
export const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_imzPFzby1Qvb7GsNmBxJoA_Yz2wztpX";
export const SUPABASE_FUNCTIONS_URL = SUPABASE_URL + "/functions/v1";