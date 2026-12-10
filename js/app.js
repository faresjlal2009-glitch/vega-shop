let products = [];
let cart = [];
const CART_STORAGE_KEY = "vega_shop_cart_v1";
const grid = document.getElementById("productGrid");
const empty = document.getElementById("emptyState");

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}
function money(value) {
  return Number(value || 0).toLocaleString("ar-EG", { maximumFractionDigits: 2 }) + " ج.م";
}
function toast(message) {
  const element = document.getElementById("toast");
  element.textContent = message;
  element.classList.add("show");
  setTimeout(() => element.classList.remove("show"), 2400);
}
function getProductKey(product) {
  return String(product.id ?? product.name);
}
function saveCart() {
  try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart)); } catch (_) {}
}
function renderProducts() {
  const query = (document.getElementById("searchInput").value || "").trim().toLocaleLowerCase("ar");
  const filtered = products.filter(product =>
    (`${product.name} ${product.description || ""}`).toLocaleLowerCase("ar").includes(query)
  );
  grid.innerHTML = filtered.map(product => `<article class="product-card">
    <div class="product-photo">${product.image
      ? `<button class="product-image-trigger" type="button" data-image="${safe(product.image)}" data-image-name="${safe(product.name)}" aria-label="تكبير صورة ${safe(product.name)}"><img src="${safe(product.image)}" alt="${safe(product.name)}" loading="lazy"></button>`
      : `<span class="product-fallback">✦</span>`}</div>
    <h3>${safe(product.name)}</h3><p>${safe(product.description || "")}</p>
    <div class="product-foot"><strong class="price">${money(product.price)}</strong></div>
    <div class="product-actions">
      <button class="btn btn-primary add-to-cart" type="button" data-add="${safe(product.id)}">إضافة إلى السلة</button>
      <button class="btn btn-ghost buy-now" type="button" data-buy="${safe(product.id)}">شراء الآن</button>
    </div>
  </article>`).join("");
  empty.classList.toggle("hidden", filtered.length !== 0);
}
async function loadProducts() {
  document.getElementById("loadingState").classList.remove("hidden");
  try {
    const response = await fetch("/api/products", { cache: "no-store" });
    if (!response.ok) throw new Error("Local API unavailable");
    products = await response.json();
    if (!Array.isArray(products)) throw new Error("Invalid local products data");
  } catch (_) {
    try {
      const response = await fetch("products.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load products");
      products = await response.json();
      if (!Array.isArray(products)) products = [];
    } catch (_) {
      products = [];
      toast("تعذر تحميل المنتجات حاليًا");
    }
  }
  // استرجاع بيانات المنتجات الحالية فقط من السلة المحفوظة.
  cart = cart.map(item => {
    const current = products.find(product => getProductKey(product) === String(item.id));
    return current ? { id: getProductKey(current), name: current.name, price: Number(current.price) || 0 } : null;
  }).filter(Boolean);
  saveCart();
  document.getElementById("loadingState").classList.add("hidden");
  renderProducts();
  renderCart();
}
document.getElementById("searchInput").addEventListener("input", renderProducts);

// تكبير صورة المنتج.
const lightbox = document.getElementById("imageLightbox");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxCaption = document.getElementById("lightboxCaption");
function openImage(source, name) {
  lightboxImage.src = source;
  lightboxImage.alt = name || "صورة المنتج";
  lightboxCaption.textContent = name || "";
  lightbox.classList.add("show");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.classList.add("lightbox-open");
  document.getElementById("lightboxClose").focus();
}
function closeImage() {
  lightbox.classList.remove("show");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.classList.remove("lightbox-open");
  lightboxImage.src = "";
}
document.getElementById("lightboxClose").addEventListener("click", closeImage);
lightbox.addEventListener("click", event => { if (event.target === lightbox) closeImage(); });
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && lightbox.classList.contains("show")) closeImage();
});

// السلة: كل منتج يظهر مرة واحدة مع إمكانية زيادة وتقليل الكمية.
function addToCart(product) {
  const key = getProductKey(product);
  const existing = cart.find(item => item.id === key);
  if (existing) existing.quantity += 1;
  else cart.push({ id: key, name: product.name, price: Number(product.price) || 0, quantity: 1 });
  saveCart();
  renderCart();
  toast("تمت إضافة المنتج للسلة");
}
function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.getElementById("cartCount").textContent = count;
  document.getElementById("cartItems").innerHTML = cart.length ? cart.map(item => `
    <div class="cart-row">
      <div class="cart-product-info"><b>${safe(item.name)}</b><small>${money(item.price)} للقطعة</small>
        <div class="quantity-controls">
          <button type="button" data-quantity="-1" data-id="${safe(item.id)}" aria-label="تقليل الكمية">−</button>
          <span>${item.quantity}</span>
          <button type="button" data-quantity="1" data-id="${safe(item.id)}" aria-label="زيادة الكمية">+</button>
        </div>
      </div>
      <div class="cart-product-side"><strong>${money(item.price * item.quantity)}</strong>
        <button class="remove-item" type="button" data-remove="${safe(item.id)}">حذف</button>
      </div>
    </div>`).join("") : '<div class="cart-empty">السلة لسه فاضية</div>';
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  document.getElementById("cartTotal").textContent = money(total);
}
const drawer = document.getElementById("cartDrawer");
const overlay = document.getElementById("cartOverlay");
function openCart() { drawer.classList.add("open"); overlay.classList.add("show"); }
function closeCart() { drawer.classList.remove("open"); overlay.classList.remove("show"); }
document.getElementById("cartOpen").onclick = openCart;
document.getElementById("cartClose").onclick = closeCart;
overlay.onclick = closeCart;

document.getElementById("cartItems").addEventListener("click", event => {
  const removeButton = event.target.closest("[data-remove]");
  const quantityButton = event.target.closest("[data-quantity]");
  if (removeButton) {
    cart = cart.filter(item => item.id !== removeButton.dataset.remove);
  } else if (quantityButton) {
    const item = cart.find(entry => entry.id === quantityButton.dataset.id);
    if (item) {
      item.quantity += Number(quantityButton.dataset.quantity);
      if (item.quantity <= 0) cart = cart.filter(entry => entry.id !== item.id);
    }
  } else return;
  saveCart();
  renderCart();
});

function sendOrder(items) {
  const number = String(window.VEGA_WHATSAPP_NUMBER || "").replace(/\D/g, "");
  if (!number) {
    toast("رقم واتساب المتجر غير مضبوط في ملف js/config.js");
    return;
  }
  const lines = items.map(item =>
    `• ${item.name} × ${item.quantity || 1} — ${money(item.price * (item.quantity || 1))}`
  ).join("\n");
  const total = items.reduce((sum, item) => sum + Number(item.price) * (item.quantity || 1), 0);
  const message = `مرحبًا VEGA SHOP، أريد تأكيد الطلب:\n${lines}\nالإجمالي: ${money(total)}\n\nمن فضلكم أكدوا لي تفاصيل الاستلام والدفع.`;
  const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}
grid.addEventListener("click", event => {
  const imageButton = event.target.closest("[data-image]");
  if (imageButton) { openImage(imageButton.dataset.image, imageButton.dataset.imageName); return; }
  const addButton = event.target.closest("[data-add]");
  const buyButton = event.target.closest("[data-buy]");
  if (addButton) {
    const product = products.find(item => String(item.id) === addButton.dataset.add);
    if (product) addToCart(product);
  }
  if (buyButton) {
    const product = products.find(item => String(item.id) === buyButton.dataset.buy);
    if (product) sendOrder([{ id: getProductKey(product), name: product.name, price: Number(product.price) || 0, quantity: 1 }]);
  }
});
document.getElementById("checkoutBtn").onclick = () => {
  if (!cart.length) { toast("السلة فارغة"); return; }
  sendOrder(cart);
};
document.getElementById("menuToggle").onclick = () => document.querySelector(".main-nav").classList.toggle("show");

// تحميل السلة المحفوظة بعد فتح الصفحة.
try {
  const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
  if (Array.isArray(saved)) cart = saved.filter(item =>
    item && typeof item.id === "string" && Number.isFinite(Number(item.price)) &&
    Number.isFinite(Number(item.quantity)) && Number(item.quantity) > 0
  ).map(item => ({ id: item.id, name: String(item.name || ""), price: Number(item.price), quantity: Math.floor(Number(item.quantity)) }));
} catch (_) { cart = []; }
renderCart();
loadProducts();
