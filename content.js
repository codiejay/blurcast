(() => {
  if (window.__blurcastInstalled) return;
  window.__blurcastInstalled = true;

  const HOVER_CLASS = "blurcast-hover";
  const BLUR_CLASS = "blurcast-blurred";
  const ACTIVE_CLASS = "blurcast-active";
  const HUD_ID = "blurcast-hud";
  const STRENGTH_PROP = "--blurcast-strength";
  const DEFAULT_STRENGTH = 14;

  // The HUD is a fixed-position pill, so it must only exist once per tab —
  // not once per iframe, which is what `all_frames: true` would otherwise give us.
  const IS_TOP_FRAME = window.top === window;

  // Tags we treat as "meaningful blocks" when walking up from the hovered node.
  const BLOCK_TAGS = new Set([
    "IMG", "VIDEO", "PICTURE", "SVG", "CANVAS", "IFRAME",
    "FIGURE", "FIGCAPTION",
    "P", "BLOCKQUOTE", "PRE", "CODE",
    "H1", "H2", "H3", "H4", "H5", "H6",
    "LI", "TR", "TD", "TH",
    "ARTICLE", "SECTION", "ASIDE", "HEADER", "FOOTER", "NAV",
    "FORM", "LABEL", "BUTTON",
    "INPUT", "TEXTAREA", "SELECT",
  ]);

  const IGNORED_TAGS = new Set(["HTML", "BODY", "HEAD", "SCRIPT", "STYLE", "LINK", "META"]);

  let active = false;
  let currentHover = null;
  let hud = null;
  let hudDismissed = false;

  // Blurred elements, each mapped to a structural selector so we can find them
  // again when a framework re-renders and swaps the node out from under us.
  const blurred = new Map();
  let observer = null;
  let reconcileScheduled = false;

  // Inline SVG elements report a lowercase tagName ("svg", "path"), unlike HTML
  // elements which report uppercase. Normalise before any Set lookup.
  const tagOf = (el) => (el && el.tagName ? el.tagName.toUpperCase() : "");

  const isOurs = (el) => !!(el && el.closest && el.closest(`#${HUD_ID}`));

  // ─── Smart target resolution ────────────────────────────────────────────────
  // Walk from the hovered element up toward the nearest "meaningful" block, so
  // clicking a name inside a table row blurs the cell rather than a bare <span>.
  function resolveSmartTarget(el) {
    if (!el || el.nodeType !== 1) return null;
    if (IGNORED_TAGS.has(tagOf(el))) return null;
    if (isOurs(el)) return null;

    let node = el;
    let hops = 0;
    const MAX_HOPS = 6;

    while (node && node !== document.body && hops < MAX_HOPS) {
      const tag = tagOf(node);
      if (IGNORED_TAGS.has(tag)) break;
      if (BLOCK_TAGS.has(tag)) return node;

      // "Card-like" heuristic: reasonably sized, has a visible box, holds content.
      // Only after one hop, so we don't over-expand from a click on a plain span.
      if (hops > 0) {
        const rect = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        const hasBox =
          parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) > 6 ||
          style.borderTopWidth !== "0px" ||
          style.backgroundImage !== "none" ||
          (style.backgroundColor && style.backgroundColor !== "rgba(0, 0, 0, 0)");
        const bigEnough = rect.width >= 80 && rect.height >= 40;
        if (hasBox && bigEnough) return node;
      }

      node = node.parentElement;
      hops++;
    }

    if (tagOf(el) === "SPAN" && el.parentElement && !IGNORED_TAGS.has(tagOf(el.parentElement))) {
      return el.parentElement;
    }
    return el;
  }

  // ─── Surviving re-renders ───────────────────────────────────────────────────
  // A blur is just a class on a live node. React and friends throw that node away
  // on the next render and the blur silently vanishes — mid-screen-share, which is
  // the worst possible moment. So we remember where each blurred element sat in the
  // tree and put the blur back when an equivalent node reappears.
  function pathOf(el) {
    const parts = [];
    for (let node = el; node && node.parentElement; node = node.parentElement) {
      let index = 1;
      for (let sib = node.previousElementSibling; sib; sib = sib.previousElementSibling) {
        if (sib.tagName === node.tagName) index++;
      }
      parts.unshift(`${node.tagName.toLowerCase()}:nth-of-type(${index})`);
    }
    return parts.length ? parts.join(" > ") : null;
  }

  function reconcile() {
    reconcileScheduled = false;
    for (const [el, path] of blurred) {
      if (el.isConnected) {
        // Still here, but the framework may have rewritten className wholesale.
        if (!el.classList.contains(BLUR_CLASS)) el.classList.add(BLUR_CLASS);
        continue;
      }
      // The node was replaced. Try to re-find its position in the new tree.
      blurred.delete(el);
      if (!path) continue;
      let replacement = null;
      try {
        replacement = document.querySelector(path);
      } catch {
        // Malformed selector (exotic tag name) — nothing we can do.
      }
      if (replacement && !blurred.has(replacement)) {
        replacement.classList.add(BLUR_CLASS);
        blurred.set(replacement, path);
      }
    }
    if (!blurred.size) stopObserver();
  }

  function scheduleReconcile() {
    if (reconcileScheduled) return;
    reconcileScheduled = true;
    requestAnimationFrame(reconcile);
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver((records) => {
      if (!blurred.size) return;
      for (const record of records) {
        // Skip the class mutation we just caused ourselves, or we'd loop forever.
        if (record.type === "attributes" && record.target.classList.contains(BLUR_CLASS)) continue;
        scheduleReconcile();
        return;
      }
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class"],
    });
  }

  function stopObserver() {
    observer?.disconnect();
    observer = null;
  }

  // ─── Blur / unblur ──────────────────────────────────────────────────────────
  function blur(el) {
    if (!el || blurred.has(el)) return;
    el.classList.remove(HOVER_CLASS);
    el.classList.add(BLUR_CLASS);
    blurred.set(el, pathOf(el));
    startObserver();
  }

  function unblur(el) {
    if (!el) return;
    el.classList.remove(BLUR_CLASS);
    blurred.delete(el);
    if (!blurred.size) stopObserver();
  }

  function clearAll() {
    for (const el of document.querySelectorAll(`.${BLUR_CLASS}`)) {
      el.classList.remove(BLUR_CLASS);
    }
    blurred.clear();
    stopObserver();
    clearHover();
  }

  // ─── Blur strength ──────────────────────────────────────────────────────────
  function applyStrength(px) {
    const value = Number(px);
    if (!Number.isFinite(value)) return;
    document.documentElement.style.setProperty(STRENGTH_PROP, `${value}px`);
  }

  chrome.storage?.local.get({ strength: DEFAULT_STRENGTH }, ({ strength }) => applyStrength(strength));
  chrome.storage?.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.strength) applyStrength(changes.strength.newValue);
  });

  // ─── HUD ────────────────────────────────────────────────────────────────────
  // Built with createElement rather than innerHTML: sites that enforce Trusted
  // Types (GitHub, Google) throw on innerHTML assignment, even from a content script.
  function showHud() {
    if (!IS_TOP_FRAME || hudDismissed || hud) return;

    hud = document.createElement("div");
    hud.id = HUD_ID;
    hud.className = "blurcast-hud";
    hud.setAttribute("role", "status");

    const dot = document.createElement("span");
    dot.className = "blurcast-hud__dot";

    const text = document.createElement("span");
    text.className = "blurcast-hud__text";

    const label = document.createElement("span");
    label.className = "blurcast-hud__label";
    label.textContent = "Blur mode";

    const hint = document.createElement("span");
    hint.className = "blurcast-hud__hint";
    hint.textContent = "Click to blur · Esc to exit";

    text.append(label, hint);

    const close = document.createElement("button");
    close.className = "blurcast-hud__close";
    close.type = "button";
    close.setAttribute("aria-label", "Dismiss BlurCast indicator");
    close.title = "Dismiss (blur mode stays on)";
    close.textContent = "×";
    close.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      hudDismissed = true;
      hideHud();
    }, true);

    hud.append(dot, text, close);
    // Parented to <html>, not <body>: a transformed or filtered <body> would
    // become the containing block and break `position: fixed`.
    document.documentElement.appendChild(hud);
  }

  function hideHud() {
    hud?.remove();
    hud = null;
  }

  // ─── Interaction ────────────────────────────────────────────────────────────
  function clearHover() {
    currentHover?.classList.remove(HOVER_CLASS);
    currentHover = null;
  }

  function onMouseOver(e) {
    if (!active) return;
    const target = resolveSmartTarget(e.target);
    if (!target || target === currentHover) return;
    clearHover();
    // Don't outline something already blurred — it just reads as noise.
    if (!target.classList.contains(BLUR_CLASS)) {
      target.classList.add(HOVER_CLASS);
      currentHover = target;
    }
  }

  function onMouseOut(e) {
    if (!active) return;
    if (currentHover && !currentHover.contains(e.relatedTarget)) clearHover();
  }

  // Plenty of sites act on mousedown/pointerdown rather than click, so swallowing
  // only `click` would still let a nav happen under the picker.
  function swallow(e) {
    if (!active || isOurs(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }

  function onClickCapture(e) {
    if (!active || isOurs(e.target)) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    const alreadyBlurred = e.target.closest?.(`.${BLUR_CLASS}`);
    if (alreadyBlurred) {
      unblur(alreadyBlurred);
      return;
    }

    const target = resolveSmartTarget(e.target);
    if (target) {
      blur(target);
      currentHover = null;
    }
  }

  function onKeyDown(e) {
    if (!active || e.key !== "Escape") return;
    e.preventDefault();
    setActive(false);
    chrome.runtime.sendMessage({ type: "BLURCAST_TOGGLE" }).catch(() => {});
  }

  // ─── Active state ───────────────────────────────────────────────────────────
  function setActive(next) {
    if (next === active) return;
    active = next;

    const root = document.documentElement;
    if (active) {
      hudDismissed = false;
      root.classList.add(ACTIVE_CLASS);
      document.addEventListener("mouseover", onMouseOver, true);
      document.addEventListener("mouseout", onMouseOut, true);
      document.addEventListener("click", onClickCapture, true);
      document.addEventListener("mousedown", swallow, true);
      document.addEventListener("mouseup", swallow, true);
      document.addEventListener("pointerdown", swallow, true);
      document.addEventListener("keydown", onKeyDown, true);
      showHud();
    } else {
      root.classList.remove(ACTIVE_CLASS);
      document.removeEventListener("mouseover", onMouseOver, true);
      document.removeEventListener("mouseout", onMouseOut, true);
      document.removeEventListener("click", onClickCapture, true);
      document.removeEventListener("mousedown", swallow, true);
      document.removeEventListener("mouseup", swallow, true);
      document.removeEventListener("pointerdown", swallow, true);
      document.removeEventListener("keydown", onKeyDown, true);
      clearHover();
      hideHud();
      // Existing blurs deliberately survive: you turn the picker off and keep presenting.
    }
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === "BLURCAST_SET_ACTIVE") setActive(!!msg.active);
    if (msg?.type === "BLURCAST_CLEAR_ALL") clearAll();
  });

  // Ask the background worker for current state — handles frames that load late.
  chrome.runtime.sendMessage({ type: "BLURCAST_GET_STATE" }, (res) => {
    if (chrome.runtime.lastError) return;
    if (res?.active) setActive(true);
  });
})();
