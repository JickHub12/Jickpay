// JickPay Supabase browser client.
// Keep your existing Supabase project URL and publishable key here.
// The publishable/anon key is intended for browser use. NEVER put a service-role key here.
const SUPABASE_URL = "https://ldjnbxbhvfsotsijknwq.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "PASTE_YOUR_COMPLETE_SUPABASE_PUBLISHABLE_KEY_HERE";

if (!window.supabase || !window.supabase.createClient) {
  console.error("Supabase library did not load. Check your internet connection.");
  window.jickpaySupabase = null;
} else if (!SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY.includes("PASTE_YOUR")) {
  console.error("Add your existing Supabase publishable key in supabase.js.");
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
