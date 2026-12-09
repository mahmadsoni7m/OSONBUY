/* OSONBUY — саҳифаи асосӣ */
(function () {
  "use strict";
  const S = window.OSB, { $, esc, icon } = S;
  const ALL = "Ҳама";
  const state = { category: ALL, q: "", sort: "new" };

  const pop = p => Number(p.likes || 0) + Number(p.views || 0);

  function featuredList(vis) {
    const flagged = vis.filter(p => p.featured === true);
    if (flagged.length) return flagged.slice(0, 4);
    return vis.length > 6 ? [...vis].sort((a, b) => pop(b) - pop(a)).slice(0, 4) : [];
  }

  function renderHero(vis) {
    const pick = featuredList(vis)[0] || [...vis].sort((a, b) => pop(b) - pop(a))[0];
    if (!pick) return;
    $("showcase").innerHTML = `
      <a class="showcase-frame" href="${S.detailUrl(pick.id)}" data-view="${esc(pick.id)}" aria-label="${esc(pick.name)}">
        <img src="${esc(S.cover(pick))}" alt="${esc(pick.name)}" width="600" height="750" fetchpriority="high"></a>
      <div class="showcase-tag"><small>${esc(pick.category || "")}</small><b>${esc(pick.name)}</b><span>${S.money(pick.price)}</span></div>`;
  }

  function renderCategoryTiles(vis) {
    const map = new Map();
    vis.forEach(p => { const c = p.category || "Дигар"; if (!map.has(c)) map.set(c, { n: 0, p }); map.get(c).n++; });
    $("catTiles").innerHTML = [...map].map(([c, v]) => `
      <button class="cat-tile" data-tile="${esc(c)}">
        <img src="${esc(S.cover(v.p))}" alt="" loading="lazy">
        <span><b>${esc(c)}</b><small>${v.n} маҳсулот</small></span>
      </button>`).join("");
    $("categoriesSection").classList.toggle("hidden", !map.size);
  }

  function renderChips(vis) {
    const cats = [ALL, ...new Set(vis.map(p => p.category).filter(Boolean))];
    if (!cats.includes(state.category)) state.category = ALL;
    $("chips").innerHTML = cats.map(c =>
      `<button class="chip ${c === state.category ? "on" : ""}" data-category="${esc(c)}" role="tab" aria-selected="${c === state.category}">${esc(c)}</button>`).join("");
  }

  function renderCatalog() {
    const q = state.q.trim().toLowerCase();
    let list = S.visible().filter(p =>
      (state.category === ALL || p.category === state.category) &&
      `${p.name || ""} ${p.description || ""} ${p.category || ""}`.toLowerCase().includes(q));
    const sorters = {
      new: null,
      popular: (a, b) => pop(b) - pop(a),
      cheap: (a, b) => Number(a.price) - Number(b.price),
      pricey: (a, b) => Number(b.price) - Number(a.price)
    };
    if (sorters[state.sort]) list = [...list].sort(sorters[state.sort]);
    $("productsGrid").innerHTML = list.length ? list.map(S.card).join("")
      : `<div class="empty">Маҳсулот ёфт нашуд. Ҷустуҷӯро тоза кунед ё категорияи дигарро интихоб намоед.</div>`;
    $("catalogInfo").textContent = list.length ? `${list.length} маҳсулот` : "";
  }

  function renderAll() {
    const vis = S.visible();
    renderHero(vis);
    renderCategoryTiles(vis);
    const feat = featuredList(vis);
    $("featuredSection").classList.toggle("hidden", !feat.length);
    $("featuredGrid").innerHTML = feat.map(S.card).join("");
    const latest = vis.slice(0, 4);
    $("latestSection").classList.toggle("hidden", vis.length <= 4);
    $("latestGrid").innerHTML = vis.length > 4 ? latest.map(S.card).join("") : "";
    renderChips(vis);
    renderCatalog();
  }

  function refreshCounts(id) {
    const p = S.find(id); if (!p) return;
    const on = S.likeOn(String(id));
    document.querySelectorAll(`[data-like="${CSS.escape(String(id))}"]`).forEach(b => {
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
      b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
    });
    document.querySelectorAll(`[data-likes-of="${CSS.escape(String(id))}"]`).forEach(n => { n.textContent = S.likeCount(p); });
  }

  /* Як шунавандаи умумӣ барои ҳамаи кортҳо */
  document.addEventListener("click", e => {
    const like = e.target.closest("[data-like]");
    if (like) { S.toggleLike(like.dataset.like); refreshCounts(like.dataset.like); return; }
    const add = e.target.closest("[data-add]");
    if (add) {
      if (S.addToCart(add.dataset.add)) {
        S.toast("Ба сабад илова шуд");
        add.classList.add("done"); add.innerHTML = `${icon("check")}Илова шуд`;
        setTimeout(() => { add.classList.remove("done"); add.innerHTML = `${icon("cart")}Ба сабад`; }, 1400);
      }
      return;
    }
    const view = e.target.closest("[data-view]");
    if (view) S.markView(view.dataset.view);
    const tile = e.target.closest("[data-tile]");
    if (tile) { state.category = tile.dataset.tile; renderChips(S.visible()); renderCatalog(); $("catalog").scrollIntoView({ behavior: "smooth" }); }
    const chip = e.target.closest("[data-category]");
    if (chip) { state.category = chip.dataset.category; renderChips(S.visible()); renderCatalog(); }
  });

  $("searchInput").addEventListener("input", e => { state.q = e.target.value; renderCatalog(); });
  $("searchForm").addEventListener("submit", e => { e.preventDefault(); $("catalog").scrollIntoView({ behavior: "smooth" }); $("searchInput").blur(); });
  $("sortSelect").addEventListener("change", e => { state.sort = e.target.value; renderCatalog(); });

  S.mountUI();
  $("contactWhatsApp").href = S.waLink("");
  $("contactTelegram").href = S.cfg.telegram;

  S.load().then(() => {
    const q = new URLSearchParams(location.search).get("q");
    if (q) { state.q = q.slice(0, 60); $("searchInput").value = state.q; }
    renderAll();
    S.renderCart();
    if (q) $("catalog").scrollIntoView();
    if (new URLSearchParams(location.search).get("cart") === "1") S.openCart();
  }).catch(err => {
    console.error(err);
    $("productsGrid").innerHTML = `<div class="empty">Каталоги маҳсулот бор нашуд. Баъдтар такрор кунед.</div>`;
    $("categoriesSection").classList.add("hidden");
    S.renderCart();
  });
})();
