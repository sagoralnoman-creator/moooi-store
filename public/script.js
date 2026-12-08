let cart = [];

// ১. কাস্টম কার্সর মুভমেন্ট
const cursor = document.querySelector('.cursor');
document.addEventListener('mousemove', (e) => {
  if (cursor) {
    cursor.style.left = e.clientX + 'px';
    cursor.style.top = e.clientY + 'px';
  }
});

// ২. পেজ লোড হলে অ্যানিমেশন ও প্রোডাক্ট ফেচ করা
window.addEventListener('DOMContentLoaded', () => {
  initAnimations();
  loadProducts();
});

function initAnimations() {
  if (typeof gsap !== 'undefined') {
    if (typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
    }

    // হিরো সেকশন অ্যানিমেশন
    gsap.from('.hero-title', { y: 50, opacity: 0, duration: 1.2, ease: 'power3.out' });
    gsap.to('.hero-bg', {
      scale: 1,
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true
      }
    });

    // স্টোরি সেকশন স্ক্রল অ্যানিমেশন
    gsap.from('.story-container', {
      y: 60,
      opacity: 0,
      duration: 1,
      scrollTrigger: {
        trigger: '.story-section',
        start: 'top 80%'
      }
    });
  }
}

// ৩. ব্যাকএন্ড API থেকে প্রোডাক্ট লোড করা (MongoDB _id সহ)
async function loadProducts() {
  try {
    const response = await fetch('/api/products');
    const products = await response.json();
    const grid = document.getElementById('product-grid');

    grid.innerHTML = products.map(product => `
      <div class="product-card">
        <div class="product-img-wrap">
          <img src="${product.image}" alt="${product.name}">
        </div>
        <div class="product-info">
          <span class="product-cat">${product.category}</span>
          <h3 class="product-title">${product.name}</h3>
          <p class="product-desc">${product.description}</p>
          <div class="product-bottom">
            <span class="product-price">$${product.price}</span>
            <button class="add-btn" onclick="addToCart('${product._id}', '${product.name}', ${product.price})">
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    `).join('');
  } catch (error) {
    console.error('প্রোডাক্ট লোড করতে সমস্যা হয়েছে:', error);
  }
}

// ৪. কার্টে প্রোডাক্ট যোগ করা
function addToCart(id, name, price) {
  const existing = cart.find(item => item.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id, name, price, qty: 1 });
  }
  updateCartUI();
  document.getElementById('cart-drawer').classList.add('open');
}

function updateCartUI() {
  const cartItemsEl = document.getElementById('cart-items');
  const cartCountEl = document.getElementById('cart-count');
  const cartTotalEl = document.getElementById('cart-total');

  let totalQty = 0;
  let totalPrice = 0;

  cartItemsEl.innerHTML = cart.map(item => {
    totalQty += item.qty;
    totalPrice += item.price * item.qty;
    return `
      <div class="cart-item">
        <div>
          <h4>${item.name}</h4>
          <small>$${item.price} x ${item.qty}</small>
        </div>
        <span>$${item.price * item.qty}</span>
      </div>
    `;
  }).join('');

  cartCountEl.innerText = totalQty;
  cartTotalEl.innerText = totalPrice;
}

// কার্ট ড্রয়ার খোলা ও বন্ধ করা
document.getElementById('cart-btn').addEventListener('click', () => {
  document.getElementById('cart-drawer').classList.add('open');
});
document.getElementById('close-cart').addEventListener('click', () => {
  document.getElementById('cart-drawer').classList.remove('open');
});

// ৫. ব্যাকএন্ডে অর্ডার পাঠানো (Checkout)
document.getElementById('checkout-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (cart.length === 0) return alert('আপনার কার্ট খালি!');

  const customerName = document.getElementById('customer-name').value;
  const address = document.getElementById('customer-address').value;
  const total = document.getElementById('cart-total').innerText;

  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName, address, items: cart, total })
  });

  const result = await response.json();
  document.getElementById('order-status').innerText = result.message;

  if (response.ok) {
    cart = [];
    updateCartUI();
    e.target.reset();
  }
});