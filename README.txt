JickPay Google login update

1. Upload index.html, style.css, script.js and supabase.js to the same folder served by your website.
2. Before committing supabase.js, replace PASTE_YOUR_COMPLETE_SUPABASE_PUBLISHABLE_KEY_HERE with the complete publishable key you already use in your current JickPay supabase.js.
3. In Supabase > Authentication > URL Configuration:
   Site URL: https://jickpay.onrender.com
   Redirect URL: https://jickpay.onrender.com
4. In Supabase > Authentication > Sign In / Providers > Google, make sure Google is enabled and the Google OAuth Client ID and Client Secret are saved.
5. In Google Cloud Console, use this authorised redirect URI:
   https://ldjnbxbhvfsotsijknwq.supabase.co/auth/v1/callback
6. Commit the files to GitHub and wait for Render to deploy.

Important:
- Do not put the Google Client Secret or Supabase service-role key in any frontend file.
- This app remains DEMO MODE. Wallet balances are account records only; real deposits, withdrawals, transfers, exchange and cards are not enabled.
- This update expects the existing Supabase tables: profiles(id, full_name, email, phone_number, kyc_status), wallets(user_id, currency, balance), transactions(user_id, created_at, amount, currency, type or transaction_type, description, status).
