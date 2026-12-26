const pageNames = {
  home: "Overview", wallets: "My wallets", cards: "Cards",
  activity: "Activity", profile: "My profile", help: "Help & support"
};

const modalCopy = {
  "add-money": ["＋", "Add money", "Wallet top-ups are not connected yet. In a later stage, JickPay will connect to an authorised payment provider for secure deposits."],
  send: ["↗", "Send money", "Transfers are currently a visual preview only. Real transfers will require secure backend processing and an appropriately licensed payment partner."],
  withdraw: ["↙", "Withdraw money", "Cash withdrawals are not active in this demo. We will add supported Mobile Money and bank withdrawal methods after partner integration."],
  exchange: ["⇄", "Exchange currencies", "Currency exchange is planned for a later stage. Live rates, fees and conversion will come from an approved FX provider."],
  support: ["?", "Customer support", "Support channels will be configured before public launch. This preview does not yet send support requests."],
  notifications: ["♧", "Notifications", "You are all caught up. Transaction and security notifications will be added with the backend."],
  date: ["◷", "Activity date", "This dashboard is showing sample activity for the JickPay design preview."],
  "notify-cards": ["✓", "Card interest saved", "Thanks for your interest. This is a local demo interaction only; no notification has been sent or stored."]
};

const backdrop = document.getElementById("modalBackdrop");
const modalTitle = document.getElementById("modalTitle");
const modalMessage = document.getElementById("modalMessage");
const modalIcon = document.getElementById("modalIcon");

function showModal(key) {
  const item = modalCopy[key] || ["✦", "JickPay preview", "This feature will be available in a future development stage."];
  modalIcon.textContent = item[0];
  modalTitle.textContent = item[1];
  modalMessage.textContent = item[2];
  backdrop.classList.add("show");
  backdrop.setAttribute("aria-hidden", "false");
}

function closeModal() {
  backdrop.classList.remove("show");
  backdrop.setAttribute("aria-hidden", "true");
}

function showPage(page) {
  if (!pageNames[page]) return;
  document.querySelectorAll(".page-section").forEach(section => section.classList.remove("active"));
  const target = document.getElementById(`page-${page}`);
  if (target) target.classList.add("active");

  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });
  document.getElementById("pageCrumb").textContent = pageNames[page];
  document.getElementById("sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("click", event => {
  const pageButton = event.target.closest("[data-page]");
  const pageLink = event.target.closest("[data-page-link]");
  const actionButton = event.target.closest("[data-action]");

  if (pageButton) showPage(pageButton.dataset.page);
  if (pageLink) showPage(pageLink.dataset.pageLink);
  if (actionButton) showModal(actionButton.dataset.action);
});

document.getElementById("modalClose").addEventListener("click", closeModal);
document.getElementById("modalConfirm").addEventListener("click", closeModal);
backdrop.addEventListener("click", event => {
  if (event.target === backdrop) closeModal();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
});

document.getElementById("menuToggle").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});

let balanceVisible = true;
document.getElementById("toggleBalance").addEventListener("click", () => {
  balanceVisible = !balanceVisible;
  document.getElementById("totalBalance").textContent = balanceVisible ? "GH₵ 12,450.80" : "GH₵ ••••••••";
  document.getElementById("toggleBalance").textContent = balanceVisible ? "◉" : "◎";
  document.getElementById("toggleBalance").setAttribute("aria-label", balanceVisible ? "Hide balance" : "Show balance");
});

const now = new Date();
document.getElementById("dateText").textContent = new Intl.DateTimeFormat("en-GH", {
  weekday: "short", day: "numeric", month: "short"
}).format(now);
document.getElementById("todayLabel").textContent = new Intl.DateTimeFormat("en-GH", {
  weekday: "long", month: "long", day: "numeric"
}).format(now).toUpperCase();

showPage("home");
