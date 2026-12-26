// JickPay browser-side Supabase client.
// The publishable key is intended for browser use. Never put a secret/service-role key here.
const SUPABASE_URL = "https://ldjnbxbhvfsotsijknwq.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_zIXUka4NlPwDoFkhkexjSA_QGJw5Q1Kldjnbxbhvfsotsijknwq";

if (!window.supabase || !window.supabase.createClient) {
  console.error("Supabase library did not load. Check your internet connection.");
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
