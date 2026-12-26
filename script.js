(() => {
  "use strict";

  const client = window.jickpaySupabase;
  const $ = (id) => document.getElementById(id);
  const authView = $("authView");
  const appView = $("appView");
  let toastTimer;

  function setMessage(message, isError = false) {
    const el = $("authMessage");
    if (!el) return;
    el.textContent = message || "";
    el.style.color = isError ? "#b45309" : "#138568";
  }

  function toast(message) {
    const el = $("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function initials(nameOrEmail) {
    const value = String(nameOrEmail || "JickPay").trim();
    const parts = value.includes("@") ? value.split("@")[0].split(/[._-]/) : value.split(/\s+/);
    return parts.slice(0, 2).map(p => p.charAt(0)).join("").toUpperCase() || "JP";
  }

  function showAuth(mode = "login") {
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
    const login = mode === "login";
    $("loginPanel").classList.toggle("hidden", !login);
    $("signupPanel").classList.toggle("hidden", login);
    $("showLogin").classList.toggle("active", login);
    $("showSignup").classList.toggle("active", !login);
    setMessage("");
  }

  function showApp() {
    authView.classList.add("hidden");
    appView.classList.remove("hidden");
  }

  async function signInWithGoogle() {
    if (!client) return setMessage("Supabase did not load. Refresh and try again.", true);
    setMessage("Connecting to Google...");
    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin }
    });
    if (error) setMessage(error.message, true);
  }

  async function loadAccount(user) {
    const meta = user.user_metadata || {};
    let profile = null;
    const { data, error } = await client.from("profiles")
      .select("full_name,email,phone_number,kyc_status")
      .eq("id", user.id).maybeSingle();
    if (error) console.warn("Profile load:", error.message);
    profile = data || {};
    const name = profile.full_name || meta.full_name || meta.name || user.email?.split("@")[0] || "JickPay user";
    const email = profile.email || user.email || "";
    const phone = profile.phone_number || meta.phone_number || "Phone number not added";
    const badge = initials(name);
    $("welcomeName").textContent = name.split(" ")[0];
    $("sideName").textContent = name;
    $("sideEmail").textContent = email;
    $("profileName").textContent = name;
    $("profileEmail").textContent = email;
    $("profilePhone").textContent = phone;
    $("sideInitials").textContent = badge;
    $("topInitials").textContent = badge;
    $("profileInitials").textContent = badge;
    $("kycStatus").textContent = String(profile.kyc_status || "not_started").replaceAll("_", " ").toUpperCase();
  }

  const currencyInfo = {
    GHS: { symbol: "GH₵", name: "Ghanaian cedi", icon: "₵", cls: "", order: 0 },
    USD: { symbol: "$", name: "US dollar", icon: "$", cls: "usd", order: 1 },
    GBP: { symbol: "£", name: "British pound", icon: "£", cls: "gbp", order: 2 },
    EUR: { symbol: "€", name: "Euro", icon: "€", cls: "eur", order: 3 }
  };

  function money(amount, currency) {
    const info = currencyInfo[currency] || { symbol: currency + " ", name: currency, icon: currency, cls: "" };
    const number = Number(amount || 0);
    return `${info.symbol}${number.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function walletCard(wallet) {
    const currency = String(wallet.currency || "GHS").toUpperCase();
    const info = currencyInfo[currency] || { symbol: currency, name: currency, icon: currency, cls: "" };
    return `<article class="wallet-card ${currency === "GHS" ? "wallet-ghs" : ""}">
      <div class="wallet-card-top"><span class="currency-icon ${info.cls}">${info.icon}</span><span class="currency-code">${currency}</span></div>
      <p>${info.name}</p><h3>${money(wallet.balance, currency)}</h3><span class="wallet-status"><i></i> Account wallet</span>
    </article>`;
  }

  async function loadWallets(userId) {
    const { data, error } = await client.from("wallets").select("currency,balance").eq("user_id", userId);
    if (error) {
      console.error("Wallet load:", error.message);
      $("overviewWallets").innerHTML = '<p class="empty-note">Could not load wallets. Check your Supabase table permissions.</p>';
      $("allWallets").innerHTML = '<p class="empty-note">Could not load wallets.</p>';
      return;
    }
    const wallets = (data || []).sort((a, b) => (currencyInfo[a.currency]?.order ?? 9) - (currencyInfo[b.currency]?.order ?? 9));
    const html = wallets.length ? wallets.map(walletCard).join("") : '<p class="empty-note">No wallets found yet. The account setup trigger may need checking.</p>';
    $("overviewWallets").innerHTML = html;
    $("allWallets").innerHTML = html;
    const ghs = wallets.find(w => w.currency === "GHS");
    $("totalBalance").textContent = ghs ? money(ghs.balance, "GHS") : "GH₵ 0.00";
  }

  function transactionRow(tx) {
    const outgoing = ["send", "withdraw", "payment", "debit"].includes(String(tx.type || tx.transaction_type || "").toLowerCase());
    const label = tx.description || tx.type || tx.transaction_type || "Account activity";
    const currency = tx.currency || "GHS";
    const amount = Number(tx.amount || 0);
    const date = tx.created_at ? new Date(tx.created_at).toLocaleString() : "Date unavailable";
    const sign = outgoing ? "−" : "+";
    const symbolClass = outgoing ? "outgoing" : "incoming";
    return `<div class="transaction-row"><div class="transaction-symbol ${symbolClass}">${outgoing ? "↗" : "↙"}</div>
      <div class="transaction-info"><strong>${escapeHtml(label)}</strong><small>${escapeHtml(date)}</small></div>
      <div class="transaction-amount ${outgoing ? "" : "positive"}">${sign}${money(Math.abs(amount), currency)}<small>${escapeHtml(String(tx.status || "Recorded"))}</small></div></div>`;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  async function loadTransactions(userId) {
    const { data, error } = await client.from("transactions")
      .select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(20);
    if (error) {
      console.warn("Transactions load:", error.message);
      const msg = '<p class="empty-note">No transaction records available yet.</p>';
      $("recentTransactions").innerHTML = msg;
      $("allTransactions").innerHTML = msg;
      return;
    }
    const html = data?.length ? data.map(transactionRow).join("") : '<p class="empty-note">No transactions yet. Your activity will appear here when available.</p>';
    $("recentTransactions").innerHTML = html;
    $("allTransactions").innerHTML = html;
  }

  async function loadDashboard(user) {
    showApp();
    $("todayDate").textContent = new Date().toLocaleDateString("en-GH", { day: "numeric", month: "short", year: "numeric" });
    await loadAccount(user);
    await Promise.all([loadWallets(user.id), loadTransactions(user.id)]);
  }

  async function signOut() {
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) toast(error.message);
    else showAuth("login");
  }

  function openPage(page) {
    document.querySelectorAll(".page-section").forEach(section => section.classList.toggle("active", section.id === `page-${page}`));
    document.querySelectorAll("[data-page]").forEach(button => button.classList.toggle("active", button.dataset.page === page));
    $("breadcrumbPage").textContent = page.charAt(0).toUpperCase() + page.slice(1);
    $("sidebar").classList.remove("open");
  }

  function showModal(title, message) {
    $("modalTitle").textContent = title;
    $("modalText").textContent = message;
    $("modalBackdrop").classList.add("open");
  }

  function previewAction(action) {
    const descriptions = {
      add: ["Add money", "Adding money is not enabled in this development version. No deposits can be made."],
      send: ["Send money", "Transfers are not enabled. JickPay is not currently authorised to move real customer funds."],
      exchange: ["Currency exchange", "Currency conversion is a planned feature and is not available yet."],
      withdraw: ["Withdraw", "Withdrawals are not enabled in this development version."]
    };
    const item = descriptions[action] || ["Coming soon", "This feature is not available in the current demo."];
    showModal(item[0], item[1]);
  }

  $("showLogin").addEventListener("click", () => showAuth("login"));
  $("showSignup").addEventListener("click", () => showAuth("signup"));
  $("googleLogin").addEventListener("click", signInWithGoogle);
  $("googleSignup").addEventListener("click", signInWithGoogle);

  $("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client) return setMessage("Supabase did not load. Refresh the page.", true);
    const button = $("loginButton");
    button.disabled = true; button.textContent = "Logging in...";
    setMessage("");
    const { data, error } = await client.auth.signInWithPassword({
      email: $("loginEmail").value.trim(),
      password: $("loginPassword").value
    });
    button.disabled = false; button.textContent = "Log in";
    if (error) return setMessage(error.message, true);
    if (data.user) await loadDashboard(data.user);
  });

  $("signupForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client) return setMessage("Supabase did not load. Refresh the page.", true);
    const button = $("signupButton");
    button.disabled = true; button.textContent = "Creating account...";
    setMessage("");
    const fullName = $("signupName").value.trim();
    const phone = $("signupPhone").value.trim();
    const { data, error } = await client.auth.signUp({
      email: $("signupEmail").value.trim(),
      password: $("signupPassword").value,
      options: { data: { full_name: fullName, name: fullName, phone_number: phone }, emailRedirectTo: window.location.origin }
    });
    button.disabled = false; button.textContent = "Create account";
    if (error) return setMessage(error.message, true);
    if (data.session && data.user) {
      await loadDashboard(data.user);
    } else {
      setMessage("Account created. Check your email to confirm your account, then log in.");
      $("signupForm").reset();
    }
  });

  $("forgotPassword").addEventListener("click", async () => {
    if (!client) return setMessage("Supabase did not load.", true);
    const email = $("loginEmail").value.trim();
    if (!email) return setMessage("Enter your email address first.", true);
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    setMessage(error ? error.message : "Password reset instructions have been sent if that email exists.", !!error);
  });

  ["sideSignout", "topSignout"].forEach(id => $(id).addEventListener("click", signOut));
  document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => openPage(button.dataset.page)));
  document.querySelectorAll("[data-goto]").forEach(button => button.addEventListener("click", () => openPage(button.dataset.goto)));
  document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => previewAction(button.dataset.action)));
  $("mobileMenu").addEventListener("click", () => $("sidebar").classList.toggle("open"));
  $("modalClose").addEventListener("click", () => $("modalBackdrop").classList.remove("open"));
  $("modalConfirm").addEventListener("click", () => $("modalBackdrop").classList.remove("open"));
  $("modalBackdrop").addEventListener("click", event => { if (event.target === $("modalBackdrop")) $("modalBackdrop").classList.remove("open"); });

  if (!client) {
    setMessage("Supabase connection is missing. Check supabase.js and refresh.", true);
  } else {
    client.auth.getSession().then(({ data, error }) => {
      if (error) console.error(error);
      if (data.session?.user) loadDashboard(data.session.user);
      else showAuth("login");
    });
    client.auth.onAuthStateChange((event, session) => {
      if (session?.user && ["SIGNED_IN", "TOKEN_REFRESHED", "INITIAL_SESSION"].includes(event)) {
        loadDashboard(session.user);
      } else if (event === "SIGNED_OUT") {
        showAuth("login");
      }
    });
  }
})();
