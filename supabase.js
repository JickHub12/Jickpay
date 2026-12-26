
// JickPay Supabase configuration

const SUPABASE_URL = "https://ldjnbxbhvfsotsijknwq.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "PASTE_THE_COMPLETE_PUBLISHABLE_KEY_HERE";

if (!window.supabase || !window.supabase.createClient) {
  console.error("Supabase library failed to load.");
  window.jickpaySupabase = null;
} else {
  window.jickpaySupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );
}
