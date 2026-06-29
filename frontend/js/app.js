/* ============================================================
   ShopNest — Frontend App Logic
   Express.js + MongoDB E-commerce (CodeAlpha Task 1)
   ============================================================ */

const API = '/api';
let currentPage = 1;
let searchTimeout = null;
let isRegisterMode = false;

// ============ STATE ============
const state = {
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  token: localStorage.getItem('token') || null,
  cart: JSON.parse(localStorage.getItem('cart') || '[]'),
};

// ============ INIT ============
window.onload = () => {
  updateNavUI();
  navigate('home');
};

// ============ NAVIGATION ============
function navigate(page, data = null) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.getElementById(`page-${page}`)?.classList.remove('hidden');

  if (page === 'home') loadProducts();
  if (page === 'cart') renderCart();
  if (page === 'checkout') renderCheckout();
  if (page === 'orders') loadMyOrders();
  if (page === 'admin') { requireAuth(); loadAdminProducts(); }
  if (page === 'login') renderAuthPage();
  if (page === 'product' && data) loadProduct(data);
}

function requireAuth() {
  if (!state.token) { navigate('login'); return false; }
  return true;
}

// ============ NAV UI ============
function updateNavUI() {
  const u = state.user;
  document.getElementById('btn-login').classList.toggle('hidden', !!u);
  document.getElementById('user-menu').classList.toggle('hidden', !u);
  document.getElementById('nav-orders').classList.toggle('hidden', !u);
  document.getElementById('nav-admin').classList.toggle('hidden', !(u?.role === 'admin'));
  if (u) document.getElementById('user-name').textContent = `👤 ${u.name}`;
  updateCartBadge();
}

function updateCartBadge() {
  const total = state.cart.reduce((a, i) => a + i.quantity, 0);
  document.getElementById('cart-count').textContent = total;
}

// ============ AUTH ============
function renderAuthPage() {
  isRegisterMode = false;
  document.getElementById('auth-title').textContent = 'Login';
  document.getElementById('auth-submit').textContent = 'Login';
  document.getElementById('register-field').classList.add('hidden');
  document.getElementById('auth-toggle-text');
  document.querySelector('.auth-toggle').innerHTML = `Don't have an account? <a onclick="toggleAuthMode()">Register</a>`;
  clearAuthError();
}

function toggleAuthMode() {
  isRegisterMode = !isRegisterMode;
  document.getElementById('auth-title').textContent = isRegisterMode ? 'Register' : 'Login';
  document.getElementById('auth-submit').textContent = isRegisterMode ? 'Register' : 'Login';
  document.getElementById('register-field').classList.toggle('hidden', !isRegisterMode);
  document.querySelector('.auth-toggle').innerHTML = isRegisterMode
    ? `Already have an account? <a onclick="toggleAuthMode()">Login</a>`
    : `Don't have an account? <a onclick="toggleAuthMode()">Register</a>`;
  clearAuthError();
}

function clearAuthError() {
  const el = document.getElementById('auth-error');
  el.classList.add('hidden'); el.textContent = '';
}

async function handleAuth() {
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;

  if (!email || !password) return showAuthError('Please fill all fields');

  try {
    let endpoint = '/auth/login';
    let body = { email, password };

    if (isRegisterMode) {
      const name = document.getElementById('auth-name').value.trim();
      if (!name) return showAuthError('Name is required');
      endpoint = '/auth/register';
      body = { name, email, password };
    }

    const res = await apiFetch(endpoint, 'POST', body);
    state.user = res.user;
    state.token = res.token;
    localStorage.setItem('user', JSON.stringify(res.user));
    localStorage.setItem('token', res.token);
    updateNavUI();
    showToast(`Welcome, ${res.user.name}! 🎉`, 'success');
    navigate('home');
  } catch (err) {
    showAuthError(err.message);
  }
}

function showAuthError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg; el.classList.remove('hidden');
}

function logout() {
  state.user = null; state.token = null;
  localStorage.removeItem('user'); localStorage.removeItem('token');
  updateNavUI();
  showToast('Logged out successfully');
  navigate('home');
}

// ============ PRODUCTS ============
async function loadProducts() {
  const keyword = document.getElementById('search-input')?.value || '';
  const category = document.getElementById('filter-category')?.value || '';
  const sort = document.getElementById('filter-sort')?.value || '';

  let url = `/products?page=${currentPage}&limit=8`;
  if (keyword) url += `&keyword=${encodeURIComponent(keyword)}`;
  if (category) url += `&category=${encodeURIComponent(category)}`;

  const grid = document.getElementById('product-grid');
  grid.innerHTML = '<div class="loading">Loading products...</div>';

  try {
    const data = await apiFetch(url);
    let products = data.products;

    // Client-side sort
    if (sort === 'price_asc') products.sort((a, b) => a.price - b.price);
    if (sort === 'price_desc') products.sort((a, b) => b.price - a.price);

    if (products.length === 0) {
      grid.innerHTML = '<div class="loading">No products found. Try a different search!</div>';
      document.getElementById('pagination').innerHTML = '';
      return;
    }

    grid.innerHTML = products.map(productCard).join('');
    renderPagination(data.pages);
  } catch (err) {
    grid.innerHTML = `<div class="loading">Failed to load products. Is the server running?</div>`;
  }
}

function productCard(p) {
  const emoji = categoryEmoji(p.category);
  const img = p.image && p.image !== 'default-product.jpg'
    ? `<img src="${p.image}" alt="${p.name}" onerror="this.parentElement.innerHTML='<div class=\\'card-img-placeholder\\'>${emoji}</div>'" />`
    : `<div class="card-img-placeholder">${emoji}</div>`;

  return `
    <div class="product-card" onclick="navigate('product', '${p._id}')">
      ${img}
      <div class="card-body">
        <div class="card-category">${p.category}</div>
        <div class="card-name">${p.name}</div>
        <div class="card-price">₹${p.price.toLocaleString()}</div>
        <div class="card-rating">${starRating(p.rating)} (${p.numReviews})</div>
        <div class="card-stock">${p.stock > 0 ? `${p.stock} in stock` : '<span style="color:#dc3545">Out of stock</span>'}</div>
      </div>
      <div class="card-footer">
        <button class="btn btn-primary" onclick="event.stopPropagation(); quickAddToCart('${p._id}', '${p.name}', ${p.price}, '${p.image}', ${p.stock})">
          ${p.stock > 0 ? '🛒 Add to Cart' : 'Out of Stock'}
        </button>
      </div>
    </div>`;
}

async function loadProduct(id) {
  const container = document.getElementById('product-detail');
  container.innerHTML = '<div class="loading">Loading...</div>';

  try {
    const { product: p } = await apiFetch(`/products/${id}`);
    const emoji = categoryEmoji(p.category);
    const img = p.image && p.image !== 'default-product.jpg'
      ? `<img src="${p.image}" alt="${p.name}" />`
      : `<div style="font-size:6rem;text-align:center;padding:2rem;">${emoji}</div>`;

    container.innerHTML = `
      <div class="product-detail-grid">
        <div class="product-detail-img">${img}</div>
        <div class="product-detail-info">
          <div class="detail-category">${p.category}</div>
          <div class="detail-name">${p.name}</div>
          <div class="detail-price">₹${p.price.toLocaleString()}</div>
          <div class="card-rating">${starRating(p.rating)} ${p.numReviews} reviews</div>
          <p class="detail-desc">${p.description}</p>
          <div class="detail-meta">
            <span><strong>Stock:</strong> ${p.stock > 0 ? `${p.stock} available` : '<span style="color:#dc3545">Out of stock</span>'}</span>
          </div>
          <div class="qty-control">
            <button onclick="changeQty(-1)">−</button>
            <span id="qty-display">1</span>
            <button onclick="changeQty(1, ${p.stock})">+</button>
          </div>
          <div class="detail-actions">
            <button class="btn btn-primary" onclick="addToCartFromDetail('${p._id}', '${p.name}', ${p.price}, '${p.image}')" ${p.stock === 0 ? 'disabled' : ''}>
              🛒 Add to Cart
            </button>
            <button class="btn btn-outline dark" onclick="navigate('home')">← Continue Shopping</button>
          </div>
        </div>
      </div>
      <div class="reviews-section">
        <h3>Customer Reviews</h3>
        ${state.user ? reviewForm(p._id) : '<p style="color:var(--muted);margin:1rem 0">Login to write a review.</p>'}
        <div id="reviews-list">
          ${p.reviews.length === 0
            ? '<p style="color:var(--muted)">No reviews yet. Be the first!</p>'
            : p.reviews.map(reviewCard).join('')}
        </div>
      </div>`;
  } catch (err) {
    container.innerHTML = '<div class="loading">Failed to load product.</div>';
  }
}

let currentQty = 1;
function changeQty(delta, maxStock = 99) {
  currentQty = Math.max(1, Math.min(maxStock, currentQty + delta));
  document.getElementById('qty-display').textContent = currentQty;
}

function reviewForm(productId) {
  return `
    <div class="review-form">
      <h4>Write a Review</h4>
      <select id="review-rating">
        <option value="5">⭐⭐⭐⭐⭐ Excellent</option>
        <option value="4">⭐⭐⭐⭐ Good</option>
        <option value="3">⭐⭐⭐ Average</option>
        <option value="2">⭐⭐ Poor</option>
        <option value="1">⭐ Terrible</option>
      </select>
      <textarea id="review-comment" placeholder="Share your experience..." rows="3"></textarea>
      <button class="btn btn-primary btn-sm" onclick="submitReview('${productId}')">Submit Review</button>
    </div>`;
}

async function submitReview(productId) {
  if (!requireAuth()) return;
  const rating = document.getElementById('review-rating').value;
  const comment = document.getElementById('review-comment').value.trim();
  if (!comment) return showToast('Please write a comment', 'error');
  try {
    await apiFetch(`/products/${productId}/reviews`, 'POST', { rating, comment });
    showToast('Review added! ✅', 'success');
    loadProduct(productId);
  } catch (err) { showToast(err.message, 'error'); }
}

function reviewCard(r) {
  return `
    <div class="review-card">
      <div class="review-header">
        <span class="review-author">${r.name}</span>
        <span class="review-date">${new Date(r.createdAt).toLocaleDateString()}</span>
      </div>
      <div class="card-rating">${starRating(r.rating)}</div>
      <p style="margin-top:0.5rem;color:var(--text)">${r.comment}</p>
    </div>`;
}

// ============ CART ============
function quickAddToCart(id, name, price, image, stock) {
  if (stock === 0) return showToast('Out of stock', 'error');
  addToCart(id, name, price, image, 1);
}

function addToCartFromDetail(id, name, price, image) {
  addToCart(id, name, price, image, currentQty);
  currentQty = 1;
}

function addToCart(id, name, price, image, qty) {
  const existing = state.cart.find(i => i.product === id);
  if (existing) existing.quantity += qty;
  else state.cart.push({ product: id, name, price, image, quantity: qty });
  saveCart();
  showToast(`${name} added to cart 🛒`, 'success');
}

function updateCartQty(id, delta) {
  const item = state.cart.find(i => i.product === id);
  if (!item) return;
  item.quantity = Math.max(1, item.quantity + delta);
  saveCart();
  renderCart();
}

function removeFromCart(id) {
  state.cart = state.cart.filter(i => i.product !== id);
  saveCart();
  renderCart();
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(state.cart));
  updateCartBadge();
}

function renderCart() {
  const container = document.getElementById('cart-content');
  if (state.cart.length === 0) {
    container.innerHTML = `<div class="empty-cart"><div class="icon">🛒</div><h3>Your cart is empty</h3><button class="btn btn-primary" onclick="navigate('home')">Start Shopping</button></div>`;
    return;
  }
  const subtotal = state.cart.reduce((a, i) => a + i.price * i.quantity, 0);
  const shipping = subtotal > 500 ? 0 : 50;
  const total = subtotal + shipping;

  container.innerHTML = `
    <div class="cart-grid">
      <div class="cart-items">
        ${state.cart.map(item => `
          <div class="cart-item">
            <div class="cart-item-placeholder">${categoryEmoji('Other')}</div>
            <div class="cart-item-info">
              <div class="cart-item-name">${item.name}</div>
              <div class="cart-item-price">₹${item.price.toLocaleString()}</div>
              <div class="cart-item-controls">
                <button onclick="updateCartQty('${item.product}', -1)">−</button>
                <span>${item.quantity}</span>
                <button onclick="updateCartQty('${item.product}', 1)">+</button>
              </div>
            </div>
            <div style="font-weight:700">₹${(item.price * item.quantity).toLocaleString()}</div>
            <button class="remove-btn" onclick="removeFromCart('${item.product}')">✕</button>
          </div>`).join('')}
      </div>
      <div class="cart-summary">
        <h3>Order Summary</h3>
        <div class="summary-row"><span>Subtotal</span><span>₹${subtotal.toLocaleString()}</span></div>
        <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? 'FREE' : '₹' + shipping}</span></div>
        ${subtotal > 0 && subtotal <= 500 ? '<p style="font-size:0.8rem;color:var(--muted)">Free shipping on orders above ₹500</p>' : ''}
        <div class="summary-row total"><span>Total</span><span>₹${total.toLocaleString()}</span></div>
        <button class="btn btn-primary" style="width:100%;margin-top:0.5rem" onclick="goCheckout()">Proceed to Checkout</button>
        <button class="btn btn-outline dark" style="width:100%;margin-top:0.5rem" onclick="navigate('home')">Continue Shopping</button>
      </div>
    </div>`;
}

function goCheckout() {
  if (!requireAuth()) return;
  navigate('checkout');
}

// ============ CHECKOUT ============
function renderCheckout() {
  const subtotal = state.cart.reduce((a, i) => a + i.price * i.quantity, 0);
  const shipping = subtotal > 500 ? 0 : 50;
  document.getElementById('checkout-summary').innerHTML = `
    <h3>Order Summary</h3>
    ${state.cart.map(i => `<div class="summary-row"><span>${i.name} × ${i.quantity}</span><span>₹${(i.price * i.quantity).toLocaleString()}</span></div>`).join('')}
    <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? 'FREE' : '₹' + shipping}</span></div>
    <div class="summary-row total"><span>Total</span><span>₹${(subtotal + shipping).toLocaleString()}</span></div>`;
}

async function placeOrder() {
  const fields = ['ship-street', 'ship-city', 'ship-state', 'ship-zip', 'ship-country'];
  for (const f of fields) {
    if (!document.getElementById(f).value.trim()) return showToast('Please fill all shipping fields', 'error');
  }

  const shippingAddress = {
    street: document.getElementById('ship-street').value,
    city: document.getElementById('ship-city').value,
    state: document.getElementById('ship-state').value,
    zip: document.getElementById('ship-zip').value,
    country: document.getElementById('ship-country').value,
  };

  const orderItems = state.cart.map(i => ({
    product: i.product, name: i.name, image: i.image || 'default-product.jpg', price: i.price, quantity: i.quantity,
  }));

  try {
    const { order } = await apiFetch('/orders', 'POST', {
      orderItems, shippingAddress, paymentMethod: document.getElementById('payment-method').value,
    });
    state.cart = [];
    saveCart();
    document.getElementById('success-msg').textContent = `Order #${order._id.slice(-8).toUpperCase()} placed successfully! Total: ₹${order.totalPrice}`;
    navigate('success');
  } catch (err) { showToast(err.message, 'error'); }
}

// ============ MY ORDERS ============
async function loadMyOrders() {
  if (!requireAuth()) return;
  const container = document.getElementById('orders-list');
  container.innerHTML = '<div class="loading">Loading orders...</div>';
  try {
    const { orders } = await apiFetch('/orders/my');
    if (orders.length === 0) {
      container.innerHTML = '<div class="loading">No orders yet. <a onclick="navigate(\'home\')">Start shopping!</a></div>';
      return;
    }
    container.innerHTML = orders.map(orderCard).join('');
  } catch (err) { container.innerHTML = '<div class="loading">Failed to load orders.</div>'; }
}

function orderCard(o) {
  return `
    <div class="order-card">
      <div class="order-header">
        <span class="order-id">Order #${o._id.slice(-8).toUpperCase()}</span>
        <span class="status-badge status-${o.status}">${o.status}</span>
        <span style="color:var(--muted);font-size:0.85rem">${new Date(o.createdAt).toLocaleDateString()}</span>
        <strong>₹${o.totalPrice.toLocaleString()}</strong>
      </div>
      <div>${o.orderItems.map(i => `<span style="font-size:0.9rem;color:var(--muted)">${i.name} × ${i.quantity}</span>`).join(' &bull; ')}</div>
      <div style="margin-top:0.5rem;font-size:0.85rem;color:var(--muted)">Payment: ${o.paymentMethod} &bull; Shipping to ${o.shippingAddress.city}, ${o.shippingAddress.country}</div>
    </div>`;
}

// ============ ADMIN ============
function adminTab(tab) {
  document.getElementById('admin-products').classList.toggle('hidden', tab !== 'products');
  document.getElementById('admin-orders').classList.toggle('hidden', tab !== 'orders');
  document.querySelectorAll('.tab-btn').forEach((btn, i) => {
    btn.classList.toggle('active', (i === 0 && tab === 'products') || (i === 1 && tab === 'orders'));
  });
  if (tab === 'orders') loadAdminOrders();
}

async function loadAdminProducts() {
  if (!state.user || state.user.role !== 'admin') return;
  const container = document.getElementById('admin-product-list');
  container.innerHTML = '<div class="loading">Loading...</div>';
  try {
    const { products } = await apiFetch('/products?limit=100');
    container.innerHTML = `
      <table class="admin-table">
        <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
        <tbody>
          ${products.map(p => `
            <tr>
              <td>${p.name}</td>
              <td>${p.category}</td>
              <td>₹${p.price.toLocaleString()}</td>
              <td>${p.stock}</td>
              <td class="table-actions">
                <button class="btn btn-sm btn-outline dark" onclick="editProduct(${JSON.stringify(p).replace(/"/g, '&quot;')})">Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteProduct('${p._id}')">Delete</button>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>`;
  } catch (err) { container.innerHTML = '<div class="loading">Failed to load.</div>'; }
}

async function loadAdminOrders() {
  const container = document.getElementById('admin-orders-list');
  container.innerHTML = '<div class="loading">Loading...</div>';
  try {
    const { orders } = await apiFetch('/orders');
    container.innerHTML = `
      <table class="admin-table">
        <thead><tr><th>Order ID</th><th>User</th><th>Total</th><th>Status</th><th>Update</th></tr></thead>
        <tbody>
          ${orders.map(o => `
            <tr>
              <td>#${o._id.slice(-8).toUpperCase()}</td>
              <td>${o.user?.name || 'N/A'}</td>
              <td>₹${o.totalPrice.toLocaleString()}</td>
              <td><span class="status-badge status-${o.status}">${o.status}</span></td>
              <td>
                <select onchange="updateOrderStatus('${o._id}', this.value)">
                  ${['Pending','Processing','Shipped','Delivered','Cancelled'].map(s => `<option ${o.status===s?'selected':''}>${s}</option>`).join('')}
                </select>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>`;
  } catch (err) { container.innerHTML = '<div class="loading">Failed to load.</div>'; }
}

function showProductForm() {
  document.getElementById('product-form').classList.remove('hidden');
  document.getElementById('form-title').textContent = 'Add Product';
  document.getElementById('edit-id').value = '';
  ['p-name','p-desc','p-price','p-stock','p-image'].forEach(id => document.getElementById(id).value = '');
}

function editProduct(p) {
  document.getElementById('product-form').classList.remove('hidden');
  document.getElementById('form-title').textContent = 'Edit Product';
  document.getElementById('edit-id').value = p._id;
  document.getElementById('p-name').value = p.name;
  document.getElementById('p-desc').value = p.description;
  document.getElementById('p-price').value = p.price;
  document.getElementById('p-category').value = p.category;
  document.getElementById('p-stock').value = p.stock;
  document.getElementById('p-image').value = p.image || '';
  window.scrollTo(0, 0);
}

function cancelForm() { document.getElementById('product-form').classList.add('hidden'); }

async function saveProduct() {
  const id = document.getElementById('edit-id').value;
  const body = {
    name: document.getElementById('p-name').value,
    description: document.getElementById('p-desc').value,
    price: Number(document.getElementById('p-price').value),
    category: document.getElementById('p-category').value,
    stock: Number(document.getElementById('p-stock').value),
    image: document.getElementById('p-image').value || 'default-product.jpg',
  };
  try {
    if (id) await apiFetch(`/products/${id}`, 'PUT', body);
    else await apiFetch('/products', 'POST', body);
    showToast(id ? 'Product updated ✅' : 'Product added ✅', 'success');
    cancelForm();
    loadAdminProducts();
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  try {
    await apiFetch(`/products/${id}`, 'DELETE');
    showToast('Product deleted', 'success');
    loadAdminProducts();
  } catch (err) { showToast(err.message, 'error'); }
}

async function updateOrderStatus(id, status) {
  try {
    await apiFetch(`/orders/${id}/status`, 'PUT', { status });
    showToast('Order status updated ✅', 'success');
  } catch (err) { showToast(err.message, 'error'); }
}

// ============ PAGINATION ============
function renderPagination(totalPages) {
  const el = document.getElementById('pagination');
  if (totalPages <= 1) { el.innerHTML = ''; return; }
  el.innerHTML = Array.from({ length: totalPages }, (_, i) => i + 1)
    .map(p => `<button class="page-btn ${p === currentPage ? 'active' : ''}" onclick="goPage(${p})">${p}</button>`)
    .join('');
}

function goPage(p) { currentPage = p; loadProducts(); window.scrollTo(0, 0); }

function debounceSearch() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => { currentPage = 1; loadProducts(); }, 400);
}

// ============ UTILITIES ============
async function apiFetch(endpoint, method = 'GET', body = null) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (state.token) opts.headers['Authorization'] = `Bearer ${state.token}`;
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${API}${endpoint}`, opts);
  const data = await res.json();
  if (!data.success) throw new Error(data.message || 'Something went wrong');
  return data;
}

function showToast(msg, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type}`;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

function starRating(rating) {
  const full = Math.round(rating);
  return '⭐'.repeat(full) + '☆'.repeat(5 - full);
}

function categoryEmoji(cat) {
  const map = { Electronics: '📱', Clothing: '👕', Books: '📚', Home: '🏠', Sports: '⚽', Other: '🛍' };
  return map[cat] || '🛍';
}
