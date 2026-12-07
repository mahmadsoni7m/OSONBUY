const CONFIG = {
  whatsapp: "992XXXXXXXXX",
  telegram: "https://t.me/share/url"
};

let products = [];
let cart = JSON.parse(localStorage.getItem("osonbuy_cart") || "{}");
let activeCategory = "Ҳама";

function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}

let localLikes = readLocal("osonbuy_local_likes");
let localViews = readLocal("osonbuy_local_views");

const $ = id => document.getElementById(id);
const money = n => `${Number(n || 0).toLocaleString("tg-TJ")} сомонӣ`;

function icon(name) {
  const paths = {
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    cart: '<path d="M3 3h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.4L22 8H6"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };

  return `<svg class="neon-icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ""}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function productImage(p) {
  const images = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
  return images[0] || p.image || "";
}

function saveLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

async function loadProducts() {
  try {
    const response = await fetch("./products.json", { cache: "no-store" });
    if (!response.ok) throw new Error("products.json дастрас нест");

    const data = await response.json();
    products = Array.isArray(data)
      ? data
      : (Array.isArray(data.products) ? data.products : []);

    renderCategories();
    renderProducts();
    renderCart();

    if (new URLSearchParams(location.search).get("cart") === "1") {
      $("cartModal").classList.add("show");
    }
  } catch (error) {
    $("productsGrid").innerHTML =
      `<p class="loading">Каталоги маҳсулот бор нашуд. Баъдтар такрор кунед.</p>`;
    console.error(error);
  }
}

function renderCategories() {
  const categories = ["Ҳама", ...new Set(products.map(p => p.category).filter(Boolean))];

  $("categories").innerHTML = categories.map(c => `
    <button class="category ${c === activeCategory ? "active" : ""}"
      data-category="${escapeHtml(c)}">
      ${escapeHtml(c)}
    </button>
  `).join("");
}

function renderProducts() {
  const query = $("searchInput").value.trim().toLowerCase();

  const visible = products.filter(p =>
    p.available !== false &&
    (activeCategory === "Ҳама" || p.category === activeCategory) &&
    `${p.name || ""} ${p.description || ""} ${p.category || ""}`
      .toLowerCase().includes(query)
  );

  $("productsGrid").innerHTML = visible.length ? visible.map(p => {
    const id = String(p.id);
    const liked = !!localLikes[id];
    const likes = Number(p.likes || 0) + (liked ? 1 : 0);
    const views = Number(p.views || 0) + (localViews[id] ? 1 : 0);

    return `
      <article class="product-card">
        <a class="product-card-link"
          href="product.html?id=${encodeURIComponent(id)}"
          data-view="${escapeHtml(id)}"
          aria-label="Дидани ${escapeHtml(p.name)}">
          <img src="${escapeHtml(productImage(p))}"
            alt="${escapeHtml(p.name)}"
            loading="lazy"
            onerror="this.src='https://placehold.co/600x400/1d1533/f8f5ff?text=OSONBUY'">
        </a>

        <div class="product-info">
          <h3>
            <a href="product.html?id=${encodeURIComponent(id)}"
              data-view="${escapeHtml(id)}">
              ${escapeHtml(p.name)}
            </a>
          </h3>

          <p>${escapeHtml(p.description || "")}</p>

          <div class="product-stats">
            <button class="stat-action ${liked ? "is-liked" : ""}"
              data-like="${escapeHtml(id)}"
              aria-label="Лайк">
              ${icon("heart")}
              <span>${likes}</span>
            </button>

            <span class="stat-display">
              ${icon("eye")}
              <span>${views}</span>
            </span>
          </div>

          <span class="price">${money(p.price)}</span>

          ${p.oldPrice ? `<span class="old-price">${money(p.oldPrice)}</span>` : ""}

          <a class="detail-button"
            href="product.html?id=${encodeURIComponent(id)}"
            data-view="${escapeHtml(id)}">
            Тафсилоти маҳсулот
          </a>

          <button class="primary-button add-button"
            data-add="${escapeHtml(id)}">
            ${icon("cart")}
            Ба сабад илова кун
          </button>
        </div>
      </article>
    `;
  }).join("") : `<p class="loading">Маҳсулот ёфт нашуд.</p>`;
}

function saveCart() {
  localStorage.setItem("osonbuy_cart", JSON.stringify(cart));
  renderCart();
}

function addToCart(id) {
  const product = products.find(p => String(p.id) === String(id));
  if (!product) return;

  cart[id] = (Number(cart[id]) || 0) + 1;
  saveCart();
}

function renderCart() {
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  $("cartCount").textContent = count;

  const items = Object.entries(cart).map(([id, qty]) => {
    const p = products.find(item => String(item.id) === String(id));
    return p ? { ...p, qty } : null;
  }).filter(Boolean);

  $("cartItems").innerHTML = items.length ? items.map(p => `
    <div class="cart-row">
      <div>
        <b>${escapeHtml(p.name)}</b><br>
        <small>${money(p.price)} × ${p.qty}</small>
      </div>
      <div>
        <button data-minus="${escapeHtml(p.id)}">−</button>
        <button data-plus="${escapeHtml(p.id)}">+</button>
        <button data-remove="${escapeHtml(p.id)}">×</button>
      </div>
    </div>
  `).join("") : "<p>Сабад холӣ аст.</p>";

  const total = items.reduce((sum, p) => sum + Number(p.price) * p.qty, 0);
  $("cartTotal").textContent = money(total);
}

function orderText(customer) {
  const items = Object.entries(cart).map(([id, qty]) => {
    const p = products.find(item => String(item.id) === String(id));
    return p ? `• ${p.name} — ${qty} дона × ${p.price} = ${p.price * qty} сомонӣ` : "";
  }).filter(Boolean);

  const total = Object.entries(cart).reduce((sum, [id, qty]) => {
    const p = products.find(item => String(item.id) === String(id));
    return sum + (p ? Number(p.price) * qty : 0);
  }, 0);

  return [
    "ФАРМОИШИ OSONBUY",
    `Ном: ${customer.name}`,
    `Телефон: ${customer.phone}`,
    `Суроға: ${customer.address}`,
    "",
    ...items,
    "",
    `Ҷамъ: ${total} сомонӣ`,
    "Лутфан нархи ниҳоӣ ва муҳлати расониданро тасдиқ кунед."
  ].join("\n");
}

$("categories").addEventListener("click", e => {
  const btn = e.target.closest("[data-category]");
  if (!btn) return;

  activeCategory = btn.dataset.category;
  renderCategories();
  renderProducts();
});

$("productsGrid").addEventListener("click", e => {
  const like = e.target.closest("[data-like]");

  if (like) {
    const id = like.dataset.like;

    if (localLikes[id]) {
      delete localLikes[id];
    } else {
      localLikes[id] = true;
    }

    saveLocal("osonbuy_local_likes", localLikes);
    renderProducts();
    return;
  }

  const view = e.target.closest("[data-view]");
  if (view) {
    const id = view.dataset.view;

    if (!localViews[id]) {
      localViews[id] = true;
      saveLocal("osonbuy_local_views", localViews);
    }
  }

  const btn = e.target.closest("[data-add]");
  if (btn) {
    e.preventDefault();
    addToCart(btn.dataset.add);

    btn.classList.add("added");
    btn.innerHTML = "Илова шуд";
  }
});

$("cartItems").addEventListener("click", e => {
  const id = e.target.dataset.plus ||
    e.target.dataset.minus ||
    e.target.dataset.remove;

  if (!id) return;

  if (e.target.dataset.plus) cart[id] = (cart[id] || 0) + 1;
  if (e.target.dataset.minus) cart[id] = Math.max(0, (cart[id] || 0) - 1);
  if (e.target.dataset.remove || cart[id] === 0) delete cart[id];

  saveCart();
});

$("searchInput").addEventListener("input", renderProducts);

$("openCart").onclick = () => $("cartModal").classList.add("show");
$("closeCart").onclick = () => $("cartModal").classList.remove("show");
$("closeCheckout").onclick = () => $("checkoutModal").classList.remove("show");

$("checkoutButton").onclick = () => {
  if (!Object.keys(cart).length) return alert("Сабади харид холӣ аст.");

  $("cartModal").classList.remove("show");
  $("checkoutModal").classList.add("show");
  $("sendOrder").classList.add("hidden");
};

$("checkoutForm").addEventListener("submit", e => {
  e.preventDefault();

  if (!Object.keys(cart).length) return alert("Сабади харид холӣ аст.");

  const customer = Object.fromEntries(new FormData(e.target).entries());
  const message = orderText(customer);
  const encoded = encodeURIComponent(message);

  $("sendWhatsApp").href =
    `https://wa.me/${CONFIG.whatsapp}?text=${encoded}`;

  $("sendTelegram").href =
    `${CONFIG.telegram}?url=${encodeURIComponent(location.href)}&text=${encoded}`;

  $("sendOrder").classList.remove("hidden");
});

$("contactWhatsApp").href = `https://wa.me/${CONFIG.whatsapp}`;
$("contactTelegram").href = CONFIG.telegram;
$("year").textContent = new Date().getFullYear();

loadProducts();
