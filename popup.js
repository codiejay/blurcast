const DEFAULT_STRENGTH = 14;

const beacon = document.getElementById("beacon");
const status = document.getElementById("status");
const toggleBtn = document.getElementById("toggle");
const toggleLabel = document.getElementById("toggleLabel");
const clearBtn = document.getElementById("clear");
const strength = document.getElementById("strength");
const strengthValue = document.getElementById("strengthValue");

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function send(type, extra) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type, ...extra }, (res) => {
      // A tab with no content script (chrome://, the Web Store) has no receiver.
      if (chrome.runtime.lastError) return resolve(null);
      resolve(res);
    });
  });
}

function renderActive(active) {
  beacon.classList.toggle("is-on", active);
  status.classList.toggle("is-on", active);
  status.textContent = active ? "Blur mode is on" : "Blur mode is off";
  toggleLabel.textContent = active ? "Turn off blur mode" : "Turn on blur mode";
  toggleBtn.setAttribute("aria-pressed", String(active));
}

function renderStrength(px) {
  strength.value = String(px);
  strengthValue.textContent = `${px}px`;
  // Paint the filled portion of the track.
  const pct = ((px - strength.min) / (strength.max - strength.min)) * 100;
  strength.style.setProperty("--fill", `${pct}%`);
}

// Chrome refuses to run content scripts on its own pages and on the Web Store,
// so the picker can never attach there. Say so instead of failing silently.
const BLOCKED = /^(chrome|chrome-extension|edge|about|devtools|view-source):|^https:\/\/(chrome\.google\.com\/webstore|chromewebstore\.google\.com)/;

function isSupported(url) {
  return typeof url === "string" && !BLOCKED.test(url);
}

function disableForUnsupportedPage() {
  toggleBtn.disabled = true;
  clearBtn.disabled = true;
  strength.disabled = true;
  status.textContent = "Not available on this page";
}

toggleBtn.addEventListener("click", async () => {
  const tab = await activeTab();
  if (!tab?.id) return;
  const res = await send("BLURCAST_TOGGLE", { tabId: tab.id });
  if (res) renderActive(!!res.active);
});

clearBtn.addEventListener("click", async () => {
  const tab = await activeTab();
  if (!tab?.id) return;
  await send("BLURCAST_CLEAR_ALL", { tabId: tab.id });
});

strength.addEventListener("input", () => {
  const px = Number(strength.value);
  renderStrength(px);
  // Content scripts watch chrome.storage, so this lands live in every frame.
  chrome.storage.local.set({ strength: px });
});

(async function init() {
  const { strength: saved } = await chrome.storage.local.get({ strength: DEFAULT_STRENGTH });
  renderStrength(saved);

  const tab = await activeTab();
  if (!tab?.id || !isSupported(tab.url)) return disableForUnsupportedPage();

  const res = await send("BLURCAST_GET_STATE", { tabId: tab.id });
  renderActive(!!res?.active);
})();
