let products=[], cart=[];
const grid=document.getElementById("productGrid"), empty=document.getElementById("emptyState");
function safe(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function money(n){return Number(n).toLocaleString("ar-EG",{maximumFractionDigits:2})+" ج.م"}
function toast(msg){const t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}
function renderProducts(){
 const q=(document.getElementById("searchInput").value||"").trim().toLocaleLowerCase("ar");
 const filtered=products.filter(p=>(`${p.name} ${p.description||""}`).toLocaleLowerCase("ar").includes(q));
 grid.innerHTML=filtered.map(p=>`<article class="product-card">
   <div class="product-photo">${p.image?`<button class="product-image-trigger" type="button" data-image="${safe(p.image)}" data-image-name="${safe(p.name)}" aria-label="تكبير صورة ${safe(p.name)}"><img src="${safe(p.image)}" alt="${safe(p.name)}" loading="lazy"></button>`:`<span class="product-fallback">✦</span>`}</div>
   <h3>${safe(p.name)}</h3><p>${safe(p.description||"")}</p>
   <div class="product-foot"><strong class="price">${money(p.price)}</strong></div>
   <div class="product-actions"><button class="btn btn-primary add-to-cart" data-add="${safe(p.id)}">إضافة إلى السلة</button><button class="btn btn-ghost buy-now" data-buy="${safe(p.id)}">شراء الآن</button></div>
 </article>`).join("");
 empty.classList.toggle("hidden",filtered.length!==0);
 grid.querySelectorAll(".product-card").forEach((card,index)=>{card.style.setProperty("--card-index",index);card.classList.add("reveal-card")});
}
async function loadProducts(){
 document.getElementById("loadingState").classList.remove("hidden");
 try{
  // على الجهاز: اقرأ المنتجات مباشرة من قاعدة البيانات المحلية عبر Express.
  // على GitHub Pages: مسار API غير موجود، فنقرأ نسخة المنتجات المنشورة.
  const r=await fetch("/api/products",{cache:"no-store"});
  if(!r.ok)throw new Error("Local API unavailable");
  products=await r.json();
  if(!Array.isArray(products))throw new Error("Invalid local products data");
 }catch(localError){
  try{
   const r=await fetch("products.json",{cache:"no-store"});
   if(!r.ok)throw new Error("تعذر تحميل المنتجات");
   products=await r.json();
   if(!Array.isArray(products))products=[];
  }catch(e){products=[];toast("تعذر تحميل المنتجات حاليًا");}
 }
 document.getElementById("loadingState").classList.add("hidden");renderProducts();
}
document.getElementById("searchInput").addEventListener("input",renderProducts);
const lightbox=document.getElementById("imageLightbox");
const lightboxImage=document.getElementById("lightboxImage");
const lightboxCaption=document.getElementById("lightboxCaption");
function openImage(src,name){
 lightboxImage.src=src;lightboxImage.alt=name||"صورة المنتج";lightboxCaption.textContent=name||"";
 lightbox.classList.add("show");lightbox.setAttribute("aria-hidden","false");document.body.classList.add("lightbox-open");
 document.getElementById("lightboxClose").focus();
}
function closeImage(){
 lightbox.classList.remove("show");lightbox.setAttribute("aria-hidden","true");document.body.classList.remove("lightbox-open");
 lightboxImage.src="";
}
document.getElementById("lightboxClose").addEventListener("click",closeImage);
lightbox.addEventListener("click",e=>{if(e.target===lightbox)closeImage()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&lightbox.classList.contains("show"))closeImage()});
grid.addEventListener("click",e=>{
 const image=e.target.closest("[data-image]");
 if(image){openImage(image.dataset.image,image.dataset.imageName);return}
 const add=e.target.closest("[data-add]"), buy=e.target.closest("[data-buy]");
 if(add){const p=products.find(x=>String(x.id)===add.dataset.add);if(p){cart.push(p);renderCart();toast("تمت إضافة المنتج للسلة")}}
 if(buy){const p=products.find(x=>String(x.id)===buy.dataset.buy);if(p)sendOrder([p])}
});
function renderCart(){
 document.getElementById("cartCount").textContent=cart.length;
 document.getElementById("cartItems").innerHTML=cart.length?cart.map((p,i)=>`<div class="cart-row"><div><b>${safe(p.name)}</b><small>${money(p.price)}</small></div><button class="remove-item" data-remove="${i}">حذف</button></div>`).join(""):'<div class="cart-empty">السلة لسه فاضية</div>';
 document.getElementById("cartTotal").textContent=money(cart.reduce((s,p)=>s+Number(p.price),0));
}
const drawer=document.getElementById("cartDrawer"),overlay=document.getElementById("cartOverlay");
function openCart(){drawer.classList.add("open");overlay.classList.add("show")}function closeCart(){drawer.classList.remove("open");overlay.classList.remove("show")}
document.getElementById("cartOpen").onclick=openCart;document.getElementById("cartClose").onclick=closeCart;overlay.onclick=closeCart;
document.getElementById("cartItems").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(!b)return;cart.splice(Number(b.dataset.remove),1);renderCart()});
function sendOrder(items){
 const number=window.VEGA_WHATSAPP_NUMBER||"";
 if(!number){toast("زر الطلب جاهز؛ أضف رقم واتساب المتجر في js/config.js");return}
 const lines=items.map(p=>`• ${p.name} — ${money(p.price)}`).join("\n");
 const total=items.reduce((s,p)=>s+Number(p.price),0);
 const msg=`مرحبًا VEGA SHOP، أريد طلب:\n${lines}\nالإجمالي: ${money(total)}`;
 window.open(`https://wa.me/${number}?text=${encodeURIComponent(msg)}`,"_blank","noopener");
}
document.getElementById("checkoutBtn").onclick=()=>{if(!cart.length){toast("السلة فارغة");return}sendOrder(cart)};
document.getElementById("menuToggle").onclick=()=>document.querySelector(".main-nav").classList.toggle("show");
document.querySelectorAll(".main-nav a").forEach(link=>link.addEventListener("click",()=>document.querySelector(".main-nav").classList.remove("show")));
renderCart();loadProducts();
