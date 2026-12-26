(() => {
  "use strict";

  const client = window.jickpaySupabase;
  const $ = (id) => document.getElementById(id);
  const authView = $("authView");
  const appView = $("appView");
  let currentUser = null;
  let toastTimer = null;

  function toast(message) {
    const el = $("toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  function setAuthMessage(message, isError = false) {
    const el = $("authMessage");
    if (!el) return;
    el.textContent = message;
    el.style.color = isError ? "#b45309" : "#138568";
  }

  function setBusy(button, busy, label) {
    if (!button) return;
    button.disabled = busy;
    if (busy) {
      button.dataset.originalText = button.textContent;
      button.textContent = label || "Please wait…";
    } else if (button.dataset.originalText) {
      button.textContent = button.dataset.originalText;
      delete button.dataset.originalText;
    }
  }

  function initials(name) {
    return (name || "JickPay")
      .trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase() || "JP";
  }

  function showAuth() {
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
  }

  function showApp() {
    authView.classList.add("hidden");
    appView.classList.remove("hidden");
  }

  function switchAuth(mode) {
    const login = mode === "login";
    $("loginPanel").classList.toggle("hidden", !login);
    $("signupPanel").classList.toggle("hidden", login);
    $("loginTab").classList.toggle("active", login);
    $("signupTab").classList.toggle("active", !login);
    setAuthMessage("");
  }

  function money(value, currency) {
    const amount = Number(value || 0);
    const symbols = { GHS: "GH₵", USD: "$", GBP: "£", EUR: "€" };
    return `${symbols[currency] || currency} ${amount.toLocaleString("en-GH", {minimumFractionDigits:2, maximumFractionDigits:2})}`;
  }

  function showPage(page) {
    document.querySelectorAll(".page-section").forEach(section => section.classList.remove("active"));
    const target = $("page-" + page);
    if (target) target.classList.add("active");
    document.querySelectorAll("[data-page]").forEach(button => button.classList.toggle("active", button.dataset.page === page));
    const labels = {home:"Overview", wallets:"My wallets", activity:"Activity", profile:"My profile", help:"Help & support"};
    $("pageCrumb").textContent = labels[page] || "Overview";
    $("sidebar").classList.remove("open");
    window.scrollTo({top:0, behavior:"smooth"});
  }

  async function loadAccount(user) {
    currentUser = user;
    showApp();
    const meta = user.user_metadata || {};
    let profile = null;

    const { data: profileData, error: profileError } = await client
      .from("profiles")
      .select("full_name,email,phone_number,kyc_status")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) console.warn("Profile lookup:", profileError.message);
    profile = profileData || {};

    const displayName = profile.full_name || meta.full_name || user.email?.split("@")[0] || "JickPay customer";
    const avatar = initials(displayName);
    $("welcomeName").textContent = displayName.split(" ")[0];
    $("sideName").textContent = displayName;
    $("sideEmail").textContent = user.email || "Signed in";
    $("sideAvatar").textContent = avatar;
    $("topAvatar").textContent = avatar;
    $("profileAvatar").textContent = avatar;
    $("profileName").textContent = displayName;
    $("profileEmail").textContent = user.email || profile.email || "";
    $("profilePhone").textContent = profile.phone_number || meta.phone_number || "";
    $("kycStatus").textContent = (profile.kyc_status || "not_started").replaceAll("_", " ").toUpperCase();
    $("dateText").textContent = new Date().toLocaleDateString("en-GH", {day:"numeric", month:"short", year:"numeric"});

    await loadWallets(user.id);
    await loadTransactions(user.id);
  }

  async function loadWallets(userId) {
    const { data, error } = await client
      .from("wallets")
      .select("currency,balance")
      .eq("user_id", userId);

    if (error) {
      console.warn("Wallet lookup:", error.message);
      toast("Your wallet records could not be loaded yet.");
      return;
    }

    const balances = {GHS:0, USD:0, GBP:0, EUR:0};
    (data || []).forEach(row => {
      if (Object.prototype.hasOwnProperty.call(balances, row.currency)) balances[row.currency] = Number(row.balance || 0);
    });

    $("totalBalance").textContent = money(balances.GHS, "GHS");
    $("walletGhs").textContent = money(balances.GHS, "GHS");
    $("walletPageGhs").textContent = money(balances.GHS, "GHS");
    $("walletUsd").textContent = money(balances.USD, "USD");
    $("walletGbp").textContent = money(balances.GBP, "GBP");
    $("walletEur").textContent = money(balances.EUR, "EUR");
  }

  function transactionRow(tx) {
    const amount = Number(tx.amount || 0);
    const type = (tx.transaction_type || "transaction").toLowerCase();
    const incoming = ["deposit", "topup", "top_up", "credit"].includes(type);
    const symbol = incoming ? "↓" : (type.includes("exchange") ? "⇄" : "↗");
    const sign = incoming ? "+" : "−";
    const row = document.createElement("div");
    row.className = "transaction-row";
    const icon = document.createElement("div");
    icon.className = "transaction-symbol " + (incoming ? "incoming" : type.includes("exchange") ? "exchange" : "outgoing");
    icon.textContent = symbol;
    const info = document.createElement("div");
    info.className = "transaction-info";
    const title = document.createElement("strong");
    title.textContent = tx.description || type.replaceAll("_", " ");
    const date = document.createElement("small");
    date.textContent = tx.created_at ? new Date(tx.created_at).toLocaleString("en-GH") : "";
    info.append(title, date);
    const value = document.createElement("div");
    value.className = "transaction-amount" + (incoming ? " positive" : "");
    value.append(document.createTextNode(`${sign} ${money(amount, tx.currency)}`));
    const status = document.createElement("small");
    status.textContent = (tx.status || "pending").toUpperCase();
    value.append(status);
    row.append(icon, info, value);
    return row;
  }

  async function loadTransactions(userId) {
    const { data, error } = await client
      .from("transactions")
      .select("transaction_type,currency,amount,status,description,created_at")
      .eq("user_id", userId)
      .order("created_at", {ascending:false})
      .limit(30);

    if (error) {
      console.warn("Transaction lookup:", error.message);
      return;
    }
    const recent = $("recentTransactions");
    const all = $("allTransactions");
    recent.replaceChildren();
    all.replaceChildren();
    if (!data || data.length === 0) {
      const a = document.createElement("p");
      a.className = "empty-note";
      a.textContent = "No transactions have been recorded for your account.";
      const b = a.cloneNode(true);
      recent.append(a);
      all.append(b);
      return;
    }
    data.forEach((tx, index) => {
      const row = transactionRow(tx);
      all.append(row);
      if (index < 4) recent.append(transactionRow(tx));
    });
  }

  async function signOut() {
    const { error } = await client.auth.signOut();
    if (error) return toast(error.message);
    currentUser = null;
    showAuth();
    switchAuth("login");
    toast("You have signed out.");
  }

  async function initialise() {
    if (!client) {
      showAuth();
      setAuthMessage("Supabase did not load. Check the internet connection and supabase.js settings, then refresh.", true);
      return;
    }

    $("loginTab").addEventListener("click", () => switchAuth("login"));
    $("signupTab").addEventListener("click", () => switchAuth("signup"));

    $("loginForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      setAuthMessage("");
      const button = $("loginButton");
      setBusy(button, true, "Logging in…");
      const email = $("loginEmail").value.trim();
      const password = $("loginPassword").value;
      const { data, error } = await client.auth.signInWithPassword({email, password});
      setBusy(button, false);
      if (error) return setAuthMessage(error.message, true);
      if (data.user) await loadAccount(data.user);
    });

    $("signupForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      setAuthMessage("");
      const name = $("signupName").value.trim();
      const email = $("signupEmail").value.trim();
      const phone = $("signupPhone").value.trim();
      const password = $("signupPassword").value;
      const confirm = $("signupConfirm").value;
      if (password !== confirm) return setAuthMessage("Your passwords do not match.", true);
      if (password.length < 8) return setAuthMessage("Use a password with at least 8 characters.", true);

      const button = $("signupButton");
      setBusy(button, true, "Creating account…");
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name, phone_number: phone },
          emailRedirectTo: window.location.origin
        }
      });
      setBusy(button, false);
      if (error) return setAuthMessage(error.message, true);

      if (data.session && data.user) {
        await loadAccount(data.user);
      } else {
        setAuthMessage("Account created. Check your email for the confirmation link, then return here and log in.");
        switchAuth("login");
        setAuthMessage("Account created. Check your email for the confirmation link, then log in.");
      }
    });

    $("forgotPassword").addEventListener("click", async () => {
      const email = $("loginEmail").value.trim();
      if (!email) return setAuthMessage("Enter your email address first.", true);
      const { error } = await client.auth.resetPasswordForEmail(email, {redirectTo: window.location.origin});
      setAuthMessage(error ? error.message : "If an account exists for that email, a password reset link has been sent.");
    });

    $("sideSignOut").addEventListener("click", signOut);
    $("topSignOut").addEventListener("click", signOut);
    $("menuToggle").addEventListener("click", () => $("sidebar").classList.toggle("open"));

    document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => showPage(button.dataset.page)));
    document.querySelectorAll("[data-page-link]").forEach(button => button.addEventListener("click", () => showPage(button.dataset.pageLink)));

    document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => {
      const action = button.dataset.action;
      const messages = {
        "add-money":"Adding money is disabled in this preview. It will require a properly authorised payment partner and secure server-side verification.",
        "send":"Money transfers are not enabled. JickPay must complete its regulatory and partner arrangements first.",
        "withdraw":"Withdrawals are not enabled in this preview.",
        "exchange":"Currency exchange is not enabled. It requires an appropriately authorised provider.",
        "support":"Official customer support channels will be announced before launch."
      };
      $("modalTitle").textContent = action === "add-money" ? "Add money" : action === "send" ? "Send money" : action === "withdraw" ? "Withdraw" : action === "exchange" ? "Exchange currency" : "JickPay support";
      $("modalMessage").textContent = messages[action] || "This feature is not available yet.";
      $("modalBackdrop").classList.add("open");
      $("modalBackdrop").setAttribute("aria-hidden", "false");
    }));

    function closeModal() {
      $("modalBackdrop").classList.remove("open");
      $("modalBackdrop").setAttribute("aria-hidden", "true");
    }
    $("modalClose").addEventListener("click", closeModal);
    $("modalConfirm").addEventListener("click", closeModal);
    $("modalBackdrop").addEventListener("click", event => { if (event.target === $("modalBackdrop")) closeModal(); });

    const { data: { session }, error: sessionError } = await client.auth.getSession();
    if (sessionError) console.warn(sessionError.message);
    if (session?.user) await loadAccount(session.user);
    else showAuth();

    client.auth.onAuthStateChange((event, sessionNow) => {
      if (event === "SIGNED_OUT") {
        currentUser = null;
        showAuth();
      } else if (event === "SIGNED_IN" && sessionNow?.user && (!currentUser || currentUser.id !== sessionNow.user.id)) {
        setTimeout(() => loadAccount(sessionNow.user), 0);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", initialise);
})();
