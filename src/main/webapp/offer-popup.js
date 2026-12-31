// Storefront offers. Keep these codes in sync with the promotion system.
(function () {
  "use strict";

  const offers = [
    { code: "TECH40", title: "Save $40 on select tech", detail: "Studio Wireless Headphones are $149, down from $189." },
    { code: "TOTE30", title: "Save $30 on the Everyday Tote", detail: "The Everyday Leather Tote is $89, down from $119." },
    { code: "HOME18", title: "Save $18 on the Desk Lamp", detail: "The Sculpted Desk Lamp is $64, down from $82." }
  ];
  const intervalMs = 3000;
  const storageKey = "nexusshop-offers-dismissed";
  let dismissed = false;
  try { dismissed = sessionStorage.getItem(storageKey) === "1"; } catch (_) {}
  if (dismissed || !offers.length) return;

  const popup = document.createElement("aside");
  popup.className = "offer-popup";
  popup.setAttribute("aria-label", "Current offers");
  popup.hidden = true;
  popup.innerHTML =
    '<button type="button" class="offer-close" aria-label="Dismiss offers">×</button>' +
    '<div class="offer-kicker">NexusShop offers</div>' +
    '<h2 class="offer-title"></h2><p class="offer-detail"></p>' +
    '<label class="offer-code-label">Coupon code <input class="offer-code" readonly></label>' +
    '<div class="offer-actions"><button type="button" class="offer-copy">Copy code</button>' +
    '<button type="button" class="offer-next">Next offer</button></div>' +
    '<span class="offer-status" role="status"></span>';
  document.body.appendChild(popup);

  const title = popup.querySelector(".offer-title");
  const detail = popup.querySelector(".offer-detail");
  const code = popup.querySelector(".offer-code");
  const status = popup.querySelector(".offer-status");
  let index = 0;
  let timer = null;
  let hovered = false;
  let focused = false;

  function render() {
    const offer = offers[index];
    title.textContent = offer.title;
    detail.textContent = offer.detail;
    code.value = offer.code;
    status.textContent = "";
  }
  function stop() {
    if (timer !== null) window.clearInterval(timer);
    timer = null;
  }
  function start() {
    stop();
    if (dismissed || hovered || focused || document.hidden) return;
    timer = window.setInterval(function () {
      if (popup.hidden) {
        render();
        popup.hidden = false;
      } else {
        index = (index + 1) % offers.length;
        render();
      }
    }, intervalMs);
  }
  popup.addEventListener("mouseenter", function () { hovered = true; stop(); });
  popup.addEventListener("mouseleave", function () { hovered = false; start(); });
  popup.addEventListener("focusin", function () { focused = true; stop(); });
  popup.addEventListener("focusout", function (event) {
    if (!popup.contains(event.relatedTarget)) { focused = false; start(); }
  });
  document.addEventListener("visibilitychange", start);
  popup.querySelector(".offer-close").addEventListener("click", function () {
    dismissed = true;
    stop();
    popup.hidden = true;
    try { sessionStorage.setItem(storageKey, "1"); } catch (_) {}
  });
  popup.querySelector(".offer-next").addEventListener("click", function () {
    index = (index + 1) % offers.length;
    render();
    status.textContent = title.textContent;
  });
  popup.querySelector(".offer-copy").addEventListener("click", async function () {
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(code.value);
      status.textContent = "Code copied.";
    } catch (_) {
      code.focus();
      code.select();
      status.textContent = "Code selected. Copy it manually.";
    }
  });
  start();
})();
