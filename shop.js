/* OSONBUY — ядрои умумӣ: маҳсулот, сабад, фармоиш, лайк/тамошо.
   Ҳам index.html ва ҳам product.html истифода мебаранд. */
(function () {
  "use strict";
  const CFG = window.OSONBUY_CONFIG || { whatsapp: "", telegram: "https://t.me/share/url" };
  const KEYS = { cart: "osonbuy_cart", likes: "osonbuy_local_likes", views: "osonbuy_local_views" };
  const FALLBACK_IMG = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 660"><rect width="600" height="660" fill="#161310"/>' +
    '<circle cx="300" cy="320" r="70" fill="none" stroke="#8b6b24" stroke-width="3"/>' +
    '<text x="300" y="338" font-family="Georgia,serif" font-size="46" fill="#c9a24a" text-anchor="middle">O</text></svg>');

  const ICONS = {
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    cart: '<path d="M3 3h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.4L22 8H6"/><circle cx="10" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/>',
    bag: '<path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4v-9Z"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
    whatsapp: '<path d="M3 21l1.6-4.6A8.5 8.5 0 1 1 8 19.6L3 21Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-.8.8a3.5 3.5 0 0 1-1.8-1.8l.8-.8-1-2L9 9.5Z"/>',
    telegram: '<path d="M21 4 3 11l5 2 2 6 3-4 5 4 3-15Z"/><path d="m8 13 9-6"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
    left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
    shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/><path d="m9 12 2.2 2.2L15 10"/>',
    gem: '<path d="M6 4h12l3 5-9 11L3 9l3-5Z"/><path d="M3 9h18M9 4l3 5 3-5M12 9v11"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.5"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/>'
  };
  const icon = (n, cls) => `<svg class="ico ${cls || ""}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;

  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fmt = n => { const x = Number(n) || 0; try { return x.toLocaleString("ru-RU", { maximumFractionDigits: 2 }); } catch { return String(x); } };
  const money = n => `${fmt(n)} сомонӣ`;
  const $ = id => document.getElementById(id);

  function readLocal(key) {
    try { const v = JSON.parse(localStorage.getItem(key) || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; }
  }
  function saveLocal(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { console.warn("localStorage дастрас нест", e); } }

  const S = {
    cfg: CFG, icon, esc, money, fmt, $, FALLBACK_IMG, products: [],
    gallery(p) {
      const imgs = (Array.isArray(p.images) ? p.images : []).filter(Boolean);
      return imgs.length ? imgs : (p.image ? [p.image] : []);
    },
    cover(p) { return S.gallery(p)[0] || FALLBACK_IMG; },
    find(id) { return S.products.find(p => String(p.id) === String(id)); },
    discount(p) { return p.oldPrice && Number(p.oldPrice) > Number(p.price) ? Math.round((1 - Number(p.price) / Number(p.oldPrice)) * 100) : 0; },
    visible() { return S.products.filter(p => p.available !== false); },
    detailUrl(id) { return `product.html?id=${encodeURIComponent(id)}`; },

    /* Лайк ва тамошо: рақами асосӣ аз products.json + ҳиссаи ҳамин браузер */
    likeOn(id) { return !!readLocal(KEYS.likes)[id]; },
    likeCount(p) { return Number(p.likes || 0) + (S.likeOn(String(p.id)) ? 1 : 0); },
    viewCount(p) { return Number(p.views || 0) + (readLocal(KEYS.views)[String(p.id)] ? 1 : 0); },
    toggleLike(id) {
      const l = readLocal(KEYS.likes); if (l[id]) delete l[id]; else l[id] = true;
      saveLocal(KEYS.likes, l); return !!l[id];
    },
    markView(id) { const v = readLocal(KEYS.views); if (!v[id]) { v[id] = true; saveLocal(KEYS.views, v); } },

    /* Сабад: { id: миқдор } — калидҳои пештара нигоҳ дошта шудаанд */
    cart() {
      const raw = readLocal(KEYS.cart), out = {};
      for (const [id, q] of Object.entries(raw)) { const n = Math.floor(Number(q)); if (n > 0) out[id] = n; }
      return out;
    },
    cartLines() {
      const c = S.cart();
      return Object.entries(c).map(([id, qty]) => { const p = S.find(id); return p ? { p, qty } : null; }).filter(Boolean);
    },
    cartTotal() { return S.cartLines().reduce((s, { p, qty }) => s + Number(p.price) * qty, 0); },
    cartCount() { return Object.values(S.cart()).reduce((a, b) => a + b, 0); },
    setQty(id, qty) {
      const c = S.cart(); id = String(id);
      if (qty > 0) c[id] = Math.min(99, Math.floor(qty)); else delete c[id];
      saveLocal(KEYS.cart, c); S.renderCart();
    },
    addToCart(id) {
      const p = S.find(id); if (!p || p.available === false) return false;
      S.setQty(id, (S.cart()[String(id)] || 0) + 1);
      const b = document.querySelectorAll("[data-cart-badge]"); b.forEach(x => { x.classList.remove("bump"); void x.offsetWidth; x.classList.add("bump"); });
      return true;
    },
    toast(msg) {
      const t = $("toast"); if (!t) return;
      t.textContent = msg; t.classList.add("show");
      clearTimeout(S._tt); S._tt = setTimeout(() => t.classList.remove("show"), 2200);
    },

    orderText(customer) {
      const lines = S.cartLines().map(({ p, qty }) => `• ${p.name} — ${qty} дона × ${p.price} = ${Number(p.price) * qty} сомонӣ`);
      return [
        "ФАРМОИШИ OSONBUY",
        `Ном: ${customer.name}`, `Телефон: ${customer.phone}`, `Суроға: ${customer.address}`,
        "", ...lines, "", `Ҷамъ: ${S.cartTotal()} сомонӣ`,
        "Лутфан нархи ниҳоӣ ва муҳлати расониданро тасдиқ кунед."
      ].join("\n");
    },
    waLink(text) { return `https://wa.me/${CFG.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`; },
    tgLink(text, url) { return `${CFG.telegram}?url=${encodeURIComponent(url || location.href)}&text=${encodeURIComponent(text || "")}`; },

    /* Корти маҳсулот (барои саҳифаи асосӣ) */
    card(p) {
      const id = String(p.id), d = S.discount(p), liked = S.likeOn(id), href = S.detailUrl(id);
      return `<article class="card">
  <a class="card-img" href="${href}" data-view="${esc(id)}" aria-label="${esc(p.name)}">
    <img src="${esc(S.cover(p))}" alt="${esc(p.name)}" loading="lazy" decoding="async" width="600" height="660">
    ${d ? `<span class="tag">−${d}%</span>` : ""}
  </a>
  <button class="like ${liked ? "on" : ""}" data-like="${esc(id)}" aria-pressed="${liked}" aria-label="Лайк">${icon("heart")}</button>
  <div class="card-body">
    <span class="cat-label">${esc(p.category || "")}</span>
    <h3><a href="${href}" data-view="${esc(id)}">${esc(p.name)}</a></h3>
    <div class="stats"><span>${icon("heart")}<b data-likes-of="${esc(id)}">${S.likeCount(p)}</b></span><span>${icon("eye")}${S.viewCount(p)}</span></div>
    <div class="price-row"><span class="price">${money(p.price)}</span>${p.oldPrice ? `<span class="old">${money(p.oldPrice)}</span>` : ""}</div>
    <button class="btn btn-gold" data-add="${esc(id)}">${icon("cart")}Ба сабад</button>
  </div>
</article>`;
    },

    /* ---------- Сабад ва фармоиш (як маротиба сохта мешавад) ---------- */
    renderCart() {
      const count = S.cartCount();
      document.querySelectorAll("[data-cart-badge]").forEach(b => { b.textContent = count; b.classList.toggle("hidden", !count); });
      const box = $("cartItems"); if (!box) return;
      const lines = S.cartLines();
      box.innerHTML = lines.length ? lines.map(({ p, qty }) => `
        <div class="line">
          <a href="${S.detailUrl(p.id)}"><img src="${esc(S.cover(p))}" alt="" loading="lazy"></a>
          <div><b>${esc(p.name)}</b><small>${money(p.price)}</small>
            <div class="qty"><button data-minus="${esc(p.id)}" aria-label="Кам кардан">${icon("minus")}</button><span>${qty}</span><button data-plus="${esc(p.id)}" aria-label="Зиёд кардан">${icon("plus")}</button></div></div>
          <button class="rm" data-remove="${esc(p.id)}" aria-label="Нест кардан">${icon("trash")}</button>
        </div>`).join("")
        : `<div class="cart-empty">${icon("bag")}<p>Сабад холӣ аст.<br>Маҳсулоти дилхоҳатонро илова кунед.</p></div>`;
      $("cartTotal").textContent = money(S.cartTotal());
      $("checkoutButton").disabled = !lines.length;
    },
    openCart() { S.closeAll(); $("cartModal").classList.add("show"); S._lastFocus = document.activeElement; $("closeCart").focus(); },
    closeAll() { document.querySelectorAll(".overlay.show").forEach(o => o.classList.remove("show")); },

    mountUI() {
      if ($("cartModal")) return;
      const wrap = document.createElement("div");
      wrap.innerHTML = `
<div class="overlay" id="cartModal" role="dialog" aria-modal="true" aria-label="Сабади харид"><div class="sheet">
  <div class="sheet-head"><h2>Сабади харид</h2><button class="icon-btn" id="closeCart" aria-label="Пӯшидан">${icon("close")}</button></div>
  <div class="sheet-body" id="cartItems"></div>
  <div class="sheet-foot"><div class="total"><span>Ҳамагӣ</span><strong id="cartTotal">0 сомонӣ</strong></div>
    <button class="btn btn-gold full" id="checkoutButton">Идома додани фармоиш</button></div>
</div></div>
<div class="overlay" id="checkoutModal" role="dialog" aria-modal="true" aria-label="Маълумоти фармоиш"><div class="sheet">
  <div class="sheet-head"><h2>Маълумоти фармоиш</h2><button class="icon-btn" id="closeCheckout" aria-label="Пӯшидан">${icon("close")}</button></div>
  <div class="sheet-body">
    <form class="form" id="checkoutForm">
      <label>Ному насаб<input name="name" required maxlength="80" autocomplete="name" placeholder="Номи шумо"></label>
      <label>Рақами телефон<input name="phone" required maxlength="25" type="tel" autocomplete="tel" placeholder="+992..."></label>
      <label>Суроғаи расонидан<input name="address" required maxlength="180" autocomplete="street-address" placeholder="Шаҳр, кӯча..."></label>
      <button class="btn btn-gold full" type="submit">Тайёр кардани фармоиш</button>
    </form>
    <div class="sendbox hidden" id="sendOrder">
      <p>Фармоиш омода шуд. Акнун онро ба яке аз роҳҳои зерин фиристед:</p>
      <a class="btn btn-wa full" id="sendWhatsApp" target="_blank" rel="noopener">${icon("whatsapp")}Фиристодан ба WhatsApp</a>
      <a class="btn btn-tg full" id="sendTelegram" target="_blank" rel="noopener">${icon("telegram")}Фиристодан ба Telegram</a>
      <button class="btn btn-line full" id="clearCart" type="button">Тоза кардани сабад</button>
    </div>
  </div>
</div></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>`;
      while (wrap.firstChild) document.body.appendChild(wrap.firstChild);

      const on = (id, ev, fn) => $(id).addEventListener(ev, fn);
      on("closeCart", "click", S.closeAll);
      on("closeCheckout", "click", S.closeAll);
      document.querySelectorAll(".overlay").forEach(o => o.addEventListener("click", e => { if (e.target === o) S.closeAll(); }));
      document.addEventListener("keydown", e => { if (e.key === "Escape") S.closeAll(); });
      on("cartItems", "click", e => {
        const b = e.target.closest("button"); if (!b) return;
        const cart = S.cart();
        if (b.dataset.plus) S.setQty(b.dataset.plus, (cart[b.dataset.plus] || 0) + 1);
        else if (b.dataset.minus) S.setQty(b.dataset.minus, (cart[b.dataset.minus] || 0) - 1);
        else if (b.dataset.remove) S.setQty(b.dataset.remove, 0);
      });
      on("checkoutButton", "click", () => {
        if (!S.cartCount()) return S.toast("Сабади харид холӣ аст.");
        S.closeAll(); $("sendOrder").classList.add("hidden"); $("checkoutModal").classList.add("show");
      });
      on("checkoutForm", "submit", e => {
        e.preventDefault();
        if (!S.cartCount()) return S.toast("Сабади харид холӣ аст.");
        const customer = Object.fromEntries(new FormData(e.target).entries());
        const text = S.orderText(customer);
        $("sendWhatsApp").href = S.waLink(text);
        $("sendTelegram").href = S.tgLink(text);
        $("sendOrder").classList.remove("hidden");
        $("sendOrder").scrollIntoView({ behavior: "smooth", block: "center" });
      });
      on("clearCart", "click", () => { saveLocal(KEYS.cart, {}); S.renderCart(); S.closeAll(); S.toast("Сабад тоза шуд."); });

      /* Шунавандаи делегатсионӣ: тугмаҳое, ки баъдтар сохта мешаванд (масалан дар саҳифаи маҳсулот), низ кор мекунанд */
      document.addEventListener("click", e => { if (e.target.closest("[data-open-cart]")) S.openCart(); });
    },

    async load() {
      const r = await fetch("./products.json", { cache: "no-store" });
      if (!r.ok) throw new Error("products.json дастрас нест");
      const d = await r.json();
      const list = Array.isArray(d) ? d : (Array.isArray(d.products) ? d.products : []);
      S.products = list.filter(p => p && p.id != null);
      return S.products;
    }
  };

  /* Агар сурат нашавад, ҷойи холӣ нишон дода мешавад (як шунаванда барои тамоми сайт) */
  document.addEventListener("error", e => {
    const t = e.target;
    if (t && t.tagName === "IMG" && t.src !== FALLBACK_IMG && !t.dataset.fb) { t.dataset.fb = "1"; t.src = FALLBACK_IMG; }
  }, true);

  if (!/^\d{8,15}$/.test(String(CFG.whatsapp || ""))) {
    console.warn("OSONBUY: рақами WhatsApp дар config.js ҳоло танзим нашудааст.");
  }
  const y = $("year"); if (y) y.textContent = new Date().getFullYear();
  window.OSB = S;
})();
