/* OSONBUY — саҳифаи алоҳидаи маҳсулот */
(function () {
  "use strict";
  const S = window.OSB, { $, esc, icon, money } = S;
  const root = $("productDetail");

  function setMeta(p, img) {
    document.title = `${p.name} — OSONBUY`;
    const set = (sel, attr, val) => { const el = document.querySelector(sel); if (el) el.setAttribute(attr, val); };
    const desc = String(p.description || `${p.name} — ${money(p.price)}`).replace(/\s+/g, " ").slice(0, 160);
    set('meta[name="description"]', "content", desc);
    set('meta[property="og:title"]', "content", `${p.name} — OSONBUY`);
    const head = document.head;
    [["og:description", desc], ["og:image", new URL(img, location.href).href], ["og:url", location.href]].forEach(([k, v]) => {
      const m = document.createElement("meta"); m.setAttribute("property", k); m.setAttribute("content", v); head.appendChild(m);
    });
  }

  function notFound(msg) {
    root.innerHTML = `<div class="state"><h2>${esc(msg)}</h2><p>Бозгашт ба мағоза ва маҳсулоти дигарро интихоб кунед.</p><p style="margin-top:22px"><a class="btn btn-gold" href="./#catalog">Ба каталог</a></p></div>`;
  }

  function render(p) {
    const id = String(p.id), gal = S.gallery(p), imgs = gal.length ? gal : [S.FALLBACK_IMG];
    const d = S.discount(p), unavailable = p.available === false;
    S.markView(id);
    setMeta(p, imgs[0]);
    $("crumbs").innerHTML = `<a href="./">Асосӣ</a><span>/</span><a href="./#catalog">Каталог</a><span>/</span><span>${esc(p.name)}</span>`;

    const waText = `Салом! Ман мехоҳам ин маҳсулотро фармоиш диҳам: ${p.name} — ${p.price} сомонӣ. ${location.href}`;
    root.innerHTML = `
<div class="detail">
  <div class="gal">
    <div class="gal-main" id="galMain">
      <img id="mainImg" src="${esc(imgs[0])}" alt="${esc(p.name)}" width="900" height="900" fetchpriority="high">
      ${imgs.length > 1 ? `<button class="gal-nav prev" id="galPrev" aria-label="Сурати қаблӣ">${icon("left")}</button><button class="gal-nav next" id="galNext" aria-label="Сурати оянда">${icon("right")}</button>` : ""}
      <span class="gal-count" id="galCount">1 / ${imgs.length}</span>
    </div>
    ${imgs.length > 1 ? `<div class="thumbs" id="thumbs">${imgs.map((s, i) => `<button class="thumb ${i ? "" : "on"}" data-i="${i}" aria-label="Сурати ${i + 1}"><img src="${esc(s)}" alt="" loading="lazy" width="120" height="120"></button>`).join("")}</div>` : ""}
  </div>

  <div class="info">
    <a class="cat-label" href="./?q=${encodeURIComponent(p.category || "")}#catalog">${esc(p.category || "Маҳсулот")}</a>
    <h1>${esc(p.name)}</h1>
    <div class="price-row"><span class="price">${money(p.price)}</span>${p.oldPrice ? `<span class="old">${money(p.oldPrice)}</span>` : ""}${d ? `<span class="save">−${d}%</span>` : ""}</div>
    <div class="meta-row">
      <span class="avail ${unavailable ? "no" : "yes"}">${unavailable ? "Муваққатан дастрас нест" : "Барои фармоиш дастрас аст"}</span>
      <button class="stat-btn ${S.likeOn(id) ? "on" : ""}" id="detailLike" aria-pressed="${S.likeOn(id)}">${icon("heart")}<span id="likeCount">${S.likeCount(p)}</span></button>
      <span class="stat-btn" style="cursor:default" title="Тамошо">${icon("eye")}<span>${S.viewCount(p)}</span></span>
      <button class="stat-btn" id="shareBtn" aria-label="Мубодила">${icon("share")}<span>Мубодила</span></button>
    </div>
    <div class="divider"></div>
    <p class="desc">${esc(p.description || "Маълумоти иловагӣ ҳоло дастрас нест.")}</p>
    <div class="buy">
      ${unavailable ? "" : `<button class="btn btn-gold full" id="detailAddCart">${icon("cart")}Ба сабад илова кун</button>
      <div class="buy-row">
        <a class="btn btn-wa" id="detailWa" target="_blank" rel="noopener" href="${esc(S.waLink(waText))}">${icon("whatsapp")}Фармоиш тавассути WhatsApp</a>
        <button class="btn btn-line" type="button" data-open-cart>${icon("bag")}Дидани сабад</button>
      </div>`}
      <a class="btn btn-line" href="./#catalog">${icon("left")}Бозгашт ба мағоза</a>
    </div>
    <p class="note">Нархи ниҳоӣ ва муҳлати расонидан пеш аз тасдиқ мувофиқа мешаванд.
      Лайк ва тамошои иловагӣ танҳо дар ҳамин браузер сабт мешаванд; рақами умумӣ аз products.json гирифта мешавад.</p>
  </div>
</div>`;

    /* Галерея */
    let cur = 0;
    const main = $("mainImg"), count = $("galCount");
    const show = i => {
      cur = (i + imgs.length) % imgs.length;
      main.classList.add("swap");
      setTimeout(() => { main.src = imgs[cur]; main.classList.remove("swap"); }, 120);
      count.textContent = `${cur + 1} / ${imgs.length}`;
      document.querySelectorAll(".thumb").forEach((t, k) => t.classList.toggle("on", k === cur));
    };
    if (imgs.length > 1) {
      $("galPrev").addEventListener("click", () => show(cur - 1));
      $("galNext").addEventListener("click", () => show(cur + 1));
      $("thumbs").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) show(Number(b.dataset.i)); });
      let x0 = null;
      const gm = $("galMain");
      gm.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
      gm.addEventListener("touchend", e => {
        if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
      });
      document.addEventListener("keydown", e => {
        if (document.querySelector(".overlay.show")) return;
        if (e.key === "ArrowLeft") show(cur - 1); else if (e.key === "ArrowRight") show(cur + 1);
      });
    }

    /* Лайк */
    $("detailLike").addEventListener("click", () => {
      const on = S.toggleLike(id), b = $("detailLike");
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
      $("likeCount").textContent = S.likeCount(p);
    });

    /* Мубодила */
    $("shareBtn").addEventListener("click", async () => {
      const data = { title: `${p.name} — OSONBUY`, text: p.name, url: location.href };
      try {
        if (navigator.share) { await navigator.share(data); return; }
        await navigator.clipboard.writeText(location.href); S.toast("Истинод нусха шуд");
      } catch (err) { if (err && err.name !== "AbortError") S.toast("Истинодро аз сатри браузер нусха кунед"); }
    });

    /* Сабад */
    const add = $("detailAddCart");
    if (add) add.addEventListener("click", () => {
      if (!S.addToCart(id)) return;
      S.toast("Ба сабад илова шуд");
      add.classList.add("done"); add.innerHTML = `${icon("check")}Илова шуд`;
      setTimeout(() => { add.classList.remove("done"); add.innerHTML = `${icon("cart")}Ба сабад илова кун`; }, 1400);
    });
  }

  S.mountUI();
  S.load().then(() => {
    S.renderCart();
    const id = new URLSearchParams(location.search).get("id");
    if (!id) return notFound("Маҳсулот муайян нашуд.");
    const p = S.find(id);
    if (!p) return notFound("Ин маҳсулот ёфт нашуд.");
    render(p);
  }).catch(err => { console.error(err); notFound("Каталог дастрас нест. Баъдтар такрор кунед."); S.renderCart(); });
})();
