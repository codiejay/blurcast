// Which tabs have the picker switched on. Session-only, in memory:
// BlurCast never persists what you blurred, or which pages you blurred it on.
const activeTabs = new Set();

const BADGE_COLOR = "#4f83ff";

async function paintBadge(tabId, active) {
  try {
    await chrome.action.setBadgeText({ tabId, text: active ? "ON" : "" });
    await chrome.action.setBadgeBackgroundColor({ tabId, color: BADGE_COLOR });
  } catch {
    // Tab closed mid-flight. Nothing to paint.
  }
}

async function send(tabId, message) {
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch {
    // No content script in this tab (chrome://, the Web Store, a page that
    // hasn't finished loading). Expected — not an error worth surfacing.
  }
}

async function setActive(tabId, active) {
  if (active) activeTabs.add(tabId);
  else activeTabs.delete(tabId);
  await paintBadge(tabId, active);
  await send(tabId, { type: "BLURCAST_SET_ACTIVE", active });
  return active;
}

// Fires only if the popup is ever removed from the manifest. Cheap to keep.
chrome.action.onClicked.addListener((tab) => {
  if (tab?.id) setActive(tab.id, !activeTabs.has(tab.id));
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "toggle-blur-mode") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) setActive(tab.id, !activeTabs.has(tab.id));
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const tabId = msg?.tabId ?? sender.tab?.id;
  if (!tabId) return;

  switch (msg.type) {
    case "BLURCAST_GET_STATE":
      sendResponse({ active: activeTabs.has(tabId) });
      return true;

    // Opening the popup switches blur mode on. Idempotent on purpose: reopening the
    // popup while it's already running must not toggle it back off.
    case "BLURCAST_ACTIVATE":
      setActive(tabId, true);
      sendResponse({ active: true });
      return true;

    // Still needed for Esc (sent by the content script) and the keyboard shortcut.
    case "BLURCAST_TOGGLE": {
      const next = !activeTabs.has(tabId);
      setActive(tabId, next);
      sendResponse({ active: next });
      return true;
    }

    case "BLURCAST_CLEAR_ALL":
      // Leaves the picker's on/off state alone — this only drops the blurs.
      send(tabId, { type: "BLURCAST_CLEAR_ALL" });
      sendResponse({ ok: true });
      return true;

    default:
      return false;
  }
});

chrome.tabs.onRemoved.addListener((tabId) => activeTabs.delete(tabId));

// A real navigation tears down the content script and every blur with it, so the
// picker state has to reset too — otherwise the badge lies about what's on.
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status === "loading" && info.url && activeTabs.has(tabId)) {
    activeTabs.delete(tabId);
    paintBadge(tabId, false);
  }
});
