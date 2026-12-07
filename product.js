const CONFIG = { whatsapp: "992XXXXXXXXX" };
const root = document.getElementById("productDetail");

const money = n => `${Number(n || 0).toLocaleString("tg-TJ")} сомонӣ`;

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
})[c]);

function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}

function saveLocal(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function icon(name) {
  const paths = {
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    cart: '<path d="M3 3h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.4L22 8H6"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>'
  };

  return `<svg class="neon-icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ""}</svg>`;
}

document.getElementById("year").textContent = new Date().getFullYear();

async function init() {
  try {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) throw new Error("Маҳсулот муайян нашуд.");

    const response = await fetch("./products.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Каталог дастрас нест.");

    const raw = await response.json();
    const products = Array.isArray(raw) ? raw : (raw.products || []);
    const p = products.find(x => String(x.id) === String(id));

    if (!p) throw new Error("Ин маҳсулот ёфт нашуд.");

    const images = (Array.isArray(p.images) ? p.images : []).filter(Boolean);
    const gallery = images.length ? images : (p.image ? [p.image] : []);
    const mainImage = gallery[0] || "https://placehold.co/900x700/1d1533/f8f5ff?text=OSONBUY";

    const likes = readLocal("osonbuy_local_likes");
    const views = readLocal("osonbuy_local_views");

    // Тамошо дар ҳамин браузер як бор ҳисоб мешавад.
    if (!views[id]) {
      views[id] = true;
      saveLocal("osonbuy_local_views", views);
    }

    let liked = !!likes[id];
    const likeCount = Number(p.likes || 0) + (liked ? 1 : 0);
    const viewCount = Number(p.views || 0) + (views[id] ? 1 : 0);

    document.title = `${p.name} — OSONBUY`;

    root.innerHTML = `
      <section class="detail-layout neon-card">

        <div class="detail-gallery">
          <img id="mainProductImage"
            class="detail-main-image"
            src="${esc(mainImage)}"
            alt="${esc(p.name)}">

          <div class="detail-thumbnails">
            ${gallery.map((src,i) => `
              <button class="thumb ${i === 0 ? "selected" : ""}"
                data-image="${esc(src)}"
                aria-label="Сурати ${i+1}">
                <img src="${esc(src)}" alt="">
              </button>
            `).join("")}
          </div>
        </div>

        <div class="detail-info">
          <span class="eyebrow">${esc(p.category || "МАҲСУЛОТ")}</span>

          <h1>${esc(p.name)}</h1>

          <div class="detail-stats">
            <button id="detailLike"
              class="stat-action ${liked ? "is-liked" : ""}">
              ${icon("heart")}
              <span id="likeCount">${likeCount}</span>
              <small>Лайк</small>
            </button>

            <span class="stat-display">
              ${icon("eye")}
              <span>${viewCount}</span>
              <small>Тамошо</small>
            </span>
          </div>

          <div class="detail-price">
            ${money(p.price)}
            ${p.oldPrice ? `<del>${money(p.oldPrice)}</del>` : ""}
          </div>

          <p class="detail-description">
            ${esc(p.description || "Маълумоти иловагӣ ҳоло дастрас нест.")}
          </p>

          <p class="detail-availability">
            ${p.available === false ? "Муваққатан дастрас нест" : "Барои фармоиш дастрас аст"}
          </p>

          ${p.available === false ? "" : `
            <button id="detailAddCart" class="primary-button detail-order">
              ${icon("cart")}
              Ба сабад илова кун
            </button>

            <a class="detail-button" href="./?cart=1">
              Дидани сабад
            </a>

            <a class="detail-button"
              target="_blank"
              rel="noopener"
              href="https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("Салом! Ман мехоҳам ин маҳсулотро фармоиш диҳам: " + p.name + " — " + p.price + " сомонӣ. " + location.href)}">
              Фармоиш тавассути WhatsApp
            </a>
          `}

          <p class="detail-note">
            Лайк ва тамошо танҳо дар ҳамин браузер сабт мешаванд.
            Барои ҷамъ кардани рақамҳо байни ҳамаи харидорон сервер лозим аст.
            Нархи ниҳоӣ ва муҳлати расонидан пеш аз тасдиқ мувофиқа мешаванд.
          </p>
        </div>
      </section>
    `;

    // Галереяи суратҳо
    root.querySelector(".detail-thumbnails").addEventListener("click", e => {
      const button = e.target.closest("[data-image]");
      if (!button) return;

      root.querySelector("#mainProductImage").src = button.dataset.image;

      root.querySelectorAll(".thumb").forEach(x =>
        x.classList.toggle("selected", x === button)
      );
    });

    // Лайк
    root.querySelector("#detailLike").addEventListener("click", () => {
      const current = readLocal("osonbuy_local_likes");

      if (current[id]) {
        delete current[id];
      } else {
        current[id] = true;
      }

      saveLocal("osonbuy_local_likes", current);

      const active = !!current[id];

      root.querySelector("#detailLike").classList.toggle("is-liked", active);

      root.querySelector("#likeCount").textContent =
        Number(p.likes || 0) + (active ? 1 : 0);
    });

    // Сабад
    const addButton = root.querySelector("#detailAddCart");

    if (addButton) {
      addButton.addEventListener("click", () => {
        const cart = readLocal("osonbuy_cart");

        cart[id] = (Number(cart[id]) || 0) + 1;

        saveLocal("osonbuy_cart", cart);

        addButton.classList.add("added");
        addButton.innerHTML = `${icon("cart")} Ба сабад илова шуд`;
      });
    }

  } catch (err) {
    root.innerHTML = `<p class="detail-loading">${esc(err.message)}</p>`;
  }
}

init();
