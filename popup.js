const DEFAULT_STRENGTH = 14;

const beacon = document.getElementById("beacon");
const status = document.getElementById("status");
const clearBtn = document.getElementById("clear");
const strength = document.getElementById("strength");
const strengthValue = document.getElementById("strengthValue");

// Chrome refuses to run content scripts on its own pages and on the Web Store,
// so the picker can never attach there. Say so instead of failing silently.
const BLOCKED = /^(chrome|chrome-extension|edge|about|devtools|view-source):|^https:\/\/(chrome\.google\.com\/webstore|chromewebstore\.google\.com)/;

function isSupported(url) {
  return typeof url === "string" && !BLOCKED.test(url);
}

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function send(type, extra) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type, ...extra }, (res) => {
      if (chrome.runtime.lastError) return resolve(null);
      resolve(res);
    });
  });
}

function renderStrength(px) {
  strength.value = String(px);
  strengthValue.textContent = `${px}px`;
  const pct = ((px - strength.min) / (strength.max - strength.min)) * 100;
  strength.style.setProperty("--fill", `${pct}%`);
}

function renderUnsupported() {
  document.body.classList.add("is-unsupported");
  clearBtn.disabled = true;
  strength.disabled = true;
  status.textContent = "Not available on this page";
}

clearBtn.addEventListener("click", async () => {
  const tab = await activeTab();
  if (tab?.id) await send("BLURCAST_CLEAR_ALL", { tabId: tab.id });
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
  if (!tab?.id || !isSupported(tab.url)) return renderUnsupported();

  // Opening the popup *is* the "turn it on" gesture — you didn't click BlurCast to
  // then click another button. Activating is idempotent, so reopening the popup
  // while it's already running is a no-op rather than a toggle-off.
  await send("BLURCAST_ACTIVATE", { tabId: tab.id });

  beacon.classList.add("is-on");
  status.classList.add("is-on");
  status.textContent = "Blur mode is on";
})();
