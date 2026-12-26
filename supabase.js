
// JickPay Supabase configuration

const SUPABASE_URL = "https://ldjnbxbhvfsotsijknwq.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_zIXUka4NlPwDoFkhkexjSA_QGJw5Q1K";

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
