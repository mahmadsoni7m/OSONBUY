const CONFIG = { whatsapp: "992XXXXXXXXX" };
const root = document.getElementById("productDetail");
const money = n => `${Number(n || 0).toLocaleString("tg-TJ")} сомонӣ`;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
})[c]);
document.getElementById("year").textContent = new Date().getFullYear();

async function init() {
  try {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) throw new Error("Маҳсулот муайян нашуд.");
    const response = await fetch("./products.json", {cache:"no-store"});
    if (!response.ok) throw new Error("Каталог дастрас нест.");
    const raw = await response.json();
    const products = Array.isArray(raw) ? raw : (raw.products || []);
    const p = products.find(x => String(x.id) === String(id));
    if (!p) throw new Error("Ин маҳсулот ёфт нашуд.");
    const images = (Array.isArray(p.images) ? p.images : []).filter(Boolean);
    const gallery = images.length ? images : (p.image ? [p.image] : []);
    const mainImage = gallery[0] || "https://placehold.co/900x700/1d1533/f8f5ff?text=OSONBUY";
    document.title = `${p.name} — OSONBUY`;
    root.innerHTML = `
      <section class="detail-layout">
        <div class="detail-gallery">
          <img id="mainProductImage" class="detail-main-image" src="${esc(mainImage)}" alt="${esc(p.name)}">
          <div class="detail-thumbnails">
            ${gallery.map((src,i)=>`<button class="thumb ${i===0?'selected':''}" data-image="${esc(src)}" aria-label="Сурати ${i+1}"><img src="${esc(src)}" alt=""></button>`).join("")}
          </div>
        </div>
        <div class="detail-info">
          <span class="eyebrow">${esc(p.category || "МАҲСУЛОТ")}</span>
          <h1>${esc(p.name)}</h1>
          <div class="detail-stats"><span>❤️ ${Number(p.likes || 0)}</span><span>👁 ${Number(p.views || 0)}</span></div>
          <div class="detail-price">${money(p.price)} ${p.oldPrice ? `<del>${money(p.oldPrice)}</del>` : ""}</div>
          <p class="detail-description">${esc(p.description || "Маълумоти иловагӣ ҳоло дастрас нест.")}</p>
          <p class="detail-availability">${p.available === false ? "Муваққатан дастрас нест" : "Барои фармоиш дастрас аст"}</p>
          ${p.available === false ? "" : `<a class="primary-button detail-order" href="https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("Салом! Ман мехоҳам ин маҳсулотро фармоиш диҳам: "+p.name+" — "+p.price+" сомонӣ. "+location.href)}" target="_blank" rel="noopener">Фармоиш тавассути WhatsApp</a>`}
          <p class="detail-note">Нархи ниҳоӣ ва муҳлати расонидан пеш аз тасдиқи фармоиш мувофиқа карда мешаванд.</p>
        </div>
      </section>`;
    root.querySelector(".detail-thumbnails").addEventListener("click", e => {
      const button = e.target.closest("[data-image]");
      if (!button) return;
      root.querySelector("#mainProductImage").src = button.dataset.image;
      root.querySelectorAll(".thumb").forEach(x=>x.classList.toggle("selected",x===button));
    });
  } catch (err) {
    root.innerHTML = `<p class="detail-loading">${esc(err.message)}</p>`;
  }
}
init();
