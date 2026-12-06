const CONFIG = {
  whatsapp: "992XXXXXXXXX",
  telegram: "https://t.me/share/url"
};

let products = [];
let cart = JSON.parse(localStorage.getItem("osonbuy_cart") || "{}");
let activeCategory = "Ҳама";

const $ = (id) => document.getElementById(id);
const money = (n) => `${Number(n || 0).toLocaleString("tg-TJ")} сомонӣ`;

async function loadProducts() {
  try {
    const response = await fetch("./products.json", { cache: "no-store" });
    if (!response.ok) throw new Error("products.json дастрас нест");
    const data = await response.json();
    products = Array.isArray(data) ? data : (Array.isArray(data.products) ? data.products : []);
    renderCategories();
    renderProducts();
    renderCart();
  } catch (error) {
    $("productsGrid").innerHTML = `<p class="loading">Каталоги маҳсулот бор нашуд. Баъдтар такрор кунед.</p>`;
    console.error(error);
  }
}

function renderCategories() {
  const categories = ["Ҳама", ...new Set(products.map(p => p.category).filter(Boolean))];
  $("categories").innerHTML = categories.map(c =>
    `<button class="category ${c === activeCategory ? "active" : ""}" data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`
  ).join("");
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

function productImage(p) {
  const images = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
  return images[0] || p.image || "";
}

function renderProducts() {
  const query = $("searchInput").value.trim().toLowerCase();
  const visible = products.filter(p =>
    p.available !== false &&
    (activeCategory === "Ҳама" || p.category === activeCategory) &&
    `${p.name || ""} ${p.description || ""} ${p.category || ""}`.toLowerCase().includes(query)
  );

  $("productsGrid").innerHTML = visible.length ? visible.map(p => `
    <article class="product-card">
      <a class="product-card-link" href="product.html?id=${encodeURIComponent(p.id)}" aria-label="Дидани ${escapeHtml(p.name)}">
        <img src="${escapeHtml(productImage(p))}" alt="${escapeHtml(p.name)}" loading="lazy"
             onerror="this.src='https://placehold.co/600x400/1d1533/f8f5ff?text=OSONBUY'">
      </a>
      <div class="product-info">
        <h3><a href="product.html?id=${encodeURIComponent(p.id)}">${escapeHtml(p.name)}</a></h3>
        <p>${escapeHtml(p.description || "")}</p>
        <div class="product-stats"><span>❤️ ${Number(p.likes || 0)}</span><span>👁 ${Number(p.views || 0)}</span></div>
        <span class="price">${money(p.price)}</span>
        ${p.oldPrice ? `<span class="old-price">${money(p.oldPrice)}</span>` : ""}
        <a class="detail-button" href="product.html?id=${encodeURIComponent(p.id)}">Тафсилоти маҳсулот</a>
        <button class="primary-button add-button" data-add="${escapeHtml(p.id)}">Ба сабад илова кун</button>
      </div>
    </article>`).join("") : `<p class="loading">Маҳсулот ёфт нашуд.</p>`;
}

function saveCart() {
  localStorage.setItem("osonbuy_cart", JSON.stringify(cart));
  renderCart();
}

function addToCart(id) {
  const product = products.find(p => String(p.id) === String(id));
  if (!product) return;
  cart[id] = (cart[id] || 0) + 1;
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
      <div><b>${escapeHtml(p.name)}</b><br><small>${money(p.price)} × ${p.qty}</small></div>
      <div>
        <button data-minus="${escapeHtml(p.id)}">−</button>
        <button data-plus="${escapeHtml(p.id)}">+</button>
        <button data-remove="${escapeHtml(p.id)}">×</button>
      </div>
    </div>`).join("") : "<p>Сабад холӣ аст.</p>";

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
    "🛍️ ФАРМОИШИ OSONBUY",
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
  const btn = e.target.closest("[data-add]");
  if (btn) {
    e.preventDefault();
    addToCart(btn.dataset.add);
  }
});

$("cartItems").addEventListener("click", e => {
  const id = e.target.dataset.plus || e.target.dataset.minus || e.target.dataset.remove;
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

  $("sendWhatsApp").href = `https://wa.me/${CONFIG.whatsapp}?text=${encoded}`;
  $("sendTelegram").href = `${CONFIG.telegram}?url=${encodeURIComponent(location.href)}&text=${encoded}`;
  $("sendOrder").classList.remove("hidden");
});

$("contactWhatsApp").href = `https://wa.me/${CONFIG.whatsapp}`;
$("contactTelegram").href = CONFIG.telegram;
$("year").textContent = new Date().getFullYear();

loadProducts();
