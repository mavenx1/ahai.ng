/* ============================================
   AHIA MARKETPLACE - script.js
   ============================================ */

// ── Constants ──
const STATES = ['Abia', 'Anambra', 'Ebonyi', 'Enugu', 'Imo'];
const CATEGORIES = [
  { id: 'vehicles',   label: 'Vehicles',        icon: '🚗' },
  { id: 'property',   label: 'Property',         icon: '🏠' },
  { id: 'phones',     label: 'Phones & Tablets', icon: '📱' },
  { id: 'electronics',label: 'Electronics',      icon: '💻' },
  { id: 'fashion',    label: 'Fashion',           icon: '👗' },
  { id: 'furniture',  label: 'Home & Furniture',  icon: '🛋️' },
  { id: 'jobs',       label: 'Jobs',              icon: '💼' },
  { id: 'services',   label: 'Services',          icon: '🔧' },
  { id: 'beauty',     label: 'Beauty',            icon: '💄' },
  { id: 'agriculture',label: 'Agriculture',       icon: '🌾' },
  { id: 'others',     label: 'Others',            icon: '📦' },
];

const PLACEHOLDER_IMAGES = {
  vehicles:    'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=400&q=80',
  property:    'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=400&q=80',
  phones:      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&q=80',
  electronics: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&q=80',
  fashion:     'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&q=80',
  furniture:   'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&q=80',
  jobs:        'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=400&q=80',
  services:    'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&q=80',
  beauty:      'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=400&q=80',
  agriculture: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=400&q=80',
  others:      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80',
};

// ── Storage Helpers ──
const Storage = {
  get: (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set: (key, val) => localStorage.setItem(key, JSON.stringify(val)),
  remove: (key) => localStorage.removeItem(key),
};

// ── Auth Helpers ──
const Auth = {
  getUsers: () => Storage.get('ahia_users') || [],
  saveUsers: (u) => Storage.set('ahia_users', u),
  getSession: () => Storage.get('ahia_session'),
  setSession: (u) => Storage.set('ahia_session', u),
  logout: () => { Storage.remove('ahia_session'); },
  register: (data) => {
    const users = Auth.getUsers();
    if (users.find(u => u.email === data.email)) return { ok: false, msg: 'Email already registered.' };
    const user = { id: Date.now(), ...data, createdAt: new Date().toISOString() };
    users.push(user);
    Auth.saveUsers(users);
    Auth.setSession(user);
    return { ok: true, user };
  },
  login: (emailOrPhone, password) => {
    const users = Auth.getUsers();
    const user = users.find(u => (u.email === emailOrPhone || u.phone === emailOrPhone) && u.password === password);
    if (!user) return { ok: false, msg: 'Invalid credentials. Please try again.' };
    Auth.setSession(user);
    return { ok: true, user };
  },
};

// ── Listings Helpers ──
const Listings = {
  getAll: () => Storage.get('ahia_listings') || [],
  save: (listings) => Storage.set('ahia_listings', listings),
  add: (listing) => {
    const all = Listings.getAll();
    const newListing = { id: Date.now(), ...listing, createdAt: new Date().toISOString(), views: 0 };
    all.unshift(newListing);
    Listings.save(all);
    return newListing;
  },
  getByCategory: (cat) => Listings.getAll().filter(l => l.category === cat),
  getSaved: () => Storage.get('ahia_saved') || [],
  toggleSave: (id) => {
    const saved = Listings.getSaved();
    const idx = saved.indexOf(id);
    if (idx >= 0) saved.splice(idx, 1); else saved.push(id);
    Storage.set('ahia_saved', saved);
    return idx < 0;
  },
  isSaved: (id) => Listings.getSaved().includes(id),
};

// ── Toast ──
function showToast(msg, type = 'success') {
  let t = document.getElementById('global-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'global-toast';
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.className = `toast ${type}`;
  t.innerHTML = `<span class="toast-icon">${type === 'success' ? '✅' : '❌'}</span><span>${msg}</span>`;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 3500);
}

// ── Format Price ──
function formatPrice(p) {
  const n = Number(String(p).replace(/[^0-9.]/g, ''));
  if (!n) return 'Negotiable';
  return '₦' + n.toLocaleString('en-NG');
}

// ── Time Ago ──
function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  return Math.floor(diff / 86400) + 'd ago';
}

// ── Build Listing Card HTML ──
function buildListingCard(listing) {
  const cat = CATEGORIES.find(c => c.id === listing.category) || CATEGORIES[10];
  const img = listing.image || PLACEHOLDER_IMAGES[listing.category] || PLACEHOLDER_IMAGES.others;
  const saved = Listings.isSaved(listing.id);
  return `
    <div class="listing-card reveal-scale" data-id="${listing.id}">
      <div class="listing-img">
        <img src="${img}" alt="${listing.title}" loading="lazy" onerror="this.src='${PLACEHOLDER_IMAGES.others}'">
        ${listing.featured ? '<span class="listing-badge">Featured</span>' : ''}
        <button class="listing-save ${saved ? 'saved' : ''}" onclick="event.stopPropagation();toggleSaveListing(${listing.id},this)" title="Save">
          ${saved ? '❤️' : '🤍'}
        </button>
      </div>
      <div class="listing-body">
        <div class="listing-title">${listing.title}</div>
        <div class="listing-price">${formatPrice(listing.price)}</div>
        <div class="listing-meta">
          <span class="listing-location">📍 ${listing.location}</span>
          <span>${timeAgo(listing.createdAt)}</span>
        </div>
      </div>
    </div>`;
}

function toggleSaveListing(id, btn) {
  const isSaved = Listings.toggleSave(id);
  btn.innerHTML = isSaved ? '❤️' : '🤍';
  btn.classList.toggle('saved', isSaved);
  showToast(isSaved ? 'Ad saved!' : 'Ad removed from saved');
}

// ── Intersection Observer for Reveal ──
function initReveal() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal, .reveal-scale, .stagger-children').forEach(el => io.observe(el));
}

// ── Count-Up Animation ──
function countUp(el, target, suffix = '') {
  const duration = 1800;
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(eased * target).toLocaleString() + suffix;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function initCountUp() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const el = e.target;
        const target = parseInt(el.dataset.target, 10);
        const suffix = el.dataset.suffix || '';
        countUp(el, target, suffix);
        io.unobserve(el);
      }
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-countup]').forEach(el => io.observe(el));
}

// ── Update Header Auth State ──
function updateHeaderAuth() {
  const session = Auth.getSession();
  const actionsEl = document.getElementById('header-auth-actions');
  if (!actionsEl) return;
  if (session) {
    const initials = session.name ? session.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'U';
    actionsEl.innerHTML = `
      <span style="font-size:13px;color:var(--gray-600);font-weight:500;display:none;" class="desktop-only">Hi, ${session.name?.split(' ')[0]}</span>
      <div class="user-avatar" onclick="showUserMenu(this)" title="${session.name}">${initials}</div>
      <a href="post-ad.html" class="btn-sell">
        <span>+</span> Sell
      </a>`;
  } else {
    actionsEl.innerHTML = `
      <a href="auth.html" class="btn-icon" title="Sign In" style="color:var(--gray-600);font-size:13px;font-weight:600;padding:8px 16px;border-radius:var(--radius-full);border:1.5px solid var(--gray-200);">Sign In</a>
      <a href="post-ad.html" class="btn-sell">
        <span>+</span> Sell
      </a>`;
  }
}

function showUserMenu(el) {
  let menu = document.getElementById('user-menu');
  if (menu) { menu.remove(); return; }
  const session = Auth.getSession();
  menu = document.createElement('div');
  menu.id = 'user-menu';
  menu.style.cssText = `position:fixed;top:68px;right:24px;background:white;border:1.5px solid var(--gray-100);border-radius:var(--radius-lg);box-shadow:var(--shadow-xl);min-width:200px;z-index:999;overflow:hidden;animation:scaleIn 0.2s ease;`;
  menu.innerHTML = `
    <div style="padding:16px 18px;border-bottom:1px solid var(--gray-100);">
      <div style="font-weight:700;color:var(--gray-900);font-size:14px;">${session?.name || 'User'}</div>
      <div style="font-size:12px;color:var(--gray-400);margin-top:2px;">${session?.email || ''}</div>
    </div>
    <a href="post-ad.html" style="display:flex;align-items:center;gap:10px;padding:12px 18px;font-size:14px;color:var(--gray-700);transition:background 0.15s;" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">📢 Post Ad</a>
    <a href="#" style="display:flex;align-items:center;gap:10px;padding:12px 18px;font-size:14px;color:var(--gray-700);transition:background 0.15s;" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">❤️ Saved Ads</a>
    <div style="height:1px;background:var(--gray-100);"></div>
    <button onclick="logoutUser()" style="display:flex;align-items:center;gap:10px;padding:12px 18px;font-size:14px;color:#ef4444;background:none;border:none;cursor:pointer;width:100%;transition:background 0.15s;" onmouseover="this.style.background='#fff5f5'" onmouseout="this.style.background=''">🚪 Sign Out</button>
  `;
  document.body.appendChild(menu);
  setTimeout(() => document.addEventListener('click', () => menu?.remove(), { once: true }), 10);
}

function logoutUser() {
  Auth.logout();
  showToast('You have been signed out.');
  setTimeout(() => location.reload(), 1000);
}

// ── Seed Demo Listings ──
function seedDemoListings() {
  if (Listings.getAll().length > 0) return;
  const demos = [
    { title: 'Toyota Camry 2019 – Tokunbo', category: 'vehicles', price: 12500000, location: 'Enugu', description: 'Very clean Tokunbo Toyota Camry, full option, leather seats.' },
    { title: '3 Bedroom Flat – Trans Ekulu', category: 'property', price: 2500000, location: 'Enugu', description: 'Spacious 3-bedroom flat, well tiled and plastered.' },
    { title: 'iPhone 14 Pro Max 256GB', category: 'phones', price: 750000, location: 'Onitsha, Anambra', description: 'Brand new iPhone 14 Pro Max, sealed box.' },
    { title: 'Samsung 55" 4K Smart TV', category: 'electronics', price: 380000, location: 'Aba, Abia', description: 'Samsung Crystal 4K UHD Smart TV, WiFi, Bluetooth.' },
    { title: 'Designer Ankara Gown – Custom Made', category: 'fashion', price: 45000, location: 'Owerri, Imo', description: 'Beautiful custom ankara gown, all sizes available.' },
    { title: 'Complete Bedroom Set – Mahogany', category: 'furniture', price: 320000, location: 'Enugu', description: 'Full bedroom set including bed, wardrobe, dressing table.' },
    { title: 'Software Developer Needed – Remote', category: 'jobs', price: 0, location: 'Anambra', description: 'Looking for experienced React/Node.js developer.' },
    { title: 'AC Repair & Installation Services', category: 'services', price: 15000, location: 'Abakaliki, Ebonyi', description: 'Professional AC repair, servicing and installation.' },
    { title: 'Professional Hair Braiding Salon', category: 'beauty', price: 8000, location: 'Enugu', description: 'All braiding styles, nails and make-up available.' },
    { title: 'Fresh Farm Produce – Yam & Cassava', category: 'agriculture', price: 50000, location: 'Abia', description: 'Fresh yam tubers and cassava direct from farm.' },
    { title: 'Honda Civic 2020 – Very Clean', category: 'vehicles', price: 9800000, location: 'Anambra', description: 'Tokunbo Honda Civic, accident-free, full option.' },
    { title: 'Land for Sale – 600sqm Plot', category: 'property', price: 8000000, location: 'Enugu', description: 'Dry land with C of O, off Ugwuaji road.' },
  ];
  demos.forEach((d, i) => {
    const listing = { ...d, image: PLACEHOLDER_IMAGES[d.category], featured: i < 3 };
    listing.createdAt = new Date(Date.now() - i * 3600000 * 8).toISOString();
    listing.id = Date.now() - i * 1000;
    const all = Listings.getAll();
    all.push(listing);
    Listings.save(all);
  });
}

/* ============================================================
   INDEX PAGE
   ============================================================ */
function initIndexPage() {
  seedDemoListings();
  updateHeaderAuth();
  renderCategoryNav();
  renderCategoriesGrid();
  renderListings();
  renderTrending();
  initReveal();
  initCountUp();
  initMobileNav();
  initSearch();
}

function renderCategoryNav() {
  const el = document.getElementById('cat-nav');
  if (!el) return;
  el.innerHTML = CATEGORIES.map((c, i) =>
    `<span class="cat-nav-item${i === 0 ? ' active' : ''}" onclick="filterByCategory('${c.id}',this)">${c.icon} ${c.label}</span>`
  ).join('');
}

function renderCategoriesGrid() {
  const el = document.getElementById('categories-grid');
  if (!el) return;
  const counts = {};
  Listings.getAll().forEach(l => counts[l.category] = (counts[l.category] || 0) + 1);
  el.innerHTML = CATEGORIES.map(c =>
    `<div class="cat-card" onclick="filterByCategory('${c.id}')">
      <div class="cat-icon-wrap">${c.icon}</div>
      <div class="cat-name">${c.label}</div>
      <div class="cat-count">${counts[c.id] || 0} ads</div>
    </div>`
  ).join('');
}

function renderListings(filter = null) {
  const el = document.getElementById('listings-grid');
  if (!el) return;
  let all = Listings.getAll();
  if (filter) all = all.filter(l => l.category === filter);
  if (all.length === 0) {
    el.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <div class="empty-icon">🏷️</div>
      <p>No listings yet. <a href="post-ad.html" style="color:var(--green-light);font-weight:600;">Be the first to post!</a></p>
    </div>`;
    return;
  }
  el.innerHTML = all.slice(0, 12).map(buildListingCard).join('');
  setTimeout(initReveal, 50);
}

function renderTrending() {
  const el = document.getElementById('trending-scroll');
  if (!el) return;
  const all = Listings.getAll().slice(0, 8);
  if (all.length === 0) { el.innerHTML = '<p style="color:var(--gray-400);font-size:14px;">No listings yet.</p>'; return; }
  el.innerHTML = all.map(l => {
    const img = l.image || PLACEHOLDER_IMAGES[l.category] || PLACEHOLDER_IMAGES.others;
    return `<div class="trending-card" data-id="${l.id}">
      <div class="trending-img"><img src="${img}" alt="${l.title}" loading="lazy" onerror="this.src='${PLACEHOLDER_IMAGES.others}'"></div>
      <div class="trending-body">
        <div class="trending-title">${l.title}</div>
        <div class="trending-price">${formatPrice(l.price)}</div>
      </div>
    </div>`;
  }).join('');
}

function filterByCategory(catId, el) {
  document.querySelectorAll('.cat-nav-item').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');
  renderListings(catId);
  const section = document.getElementById('listings-section');
  if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function initSearch() {
  const forms = document.querySelectorAll('.search-form');
  forms.forEach(f => {
    f.addEventListener('submit', e => {
      e.preventDefault();
      const q = f.querySelector('input[type=text], input[type=search]')?.value?.trim().toLowerCase();
      const cat = f.querySelector('select')?.value;
      let all = Listings.getAll();
      if (q) all = all.filter(l => l.title.toLowerCase().includes(q) || l.description?.toLowerCase().includes(q));
      if (cat) all = all.filter(l => l.category === cat);
      const el = document.getElementById('listings-grid');
      if (!el) return;
      const section = document.getElementById('listings-section');
      if (section) section.scrollIntoView({ behavior: 'smooth' });
      if (all.length === 0) {
        el.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">🔍</div><p>No results found. <a href="#" onclick="renderListings();return false;" style="color:var(--green-light);font-weight:600;">Clear search</a></p></div>`;
        return;
      }
      el.innerHTML = all.slice(0, 12).map(buildListingCard).join('');
      setTimeout(initReveal, 50);
    });
  });
}

function initMobileNav() {
  const nav = document.getElementById('mobile-nav');
  if (!nav) return;
  const session = Auth.getSession();
  nav.querySelectorAll('.mobile-nav-item[data-page]').forEach(item => {
    const pg = item.dataset.page;
    if (pg === 'sell') {
      item.addEventListener('click', () => { window.location.href = 'post-ad.html'; });
    } else if (pg === 'profile') {
      item.addEventListener('click', () => {
        if (session) showUserMenu(item);
        else window.location.href = 'auth.html';
      });
    } else if (pg === 'home') {
      item.addEventListener('click', () => { window.location.href = 'index.html'; });
    }
  });
}

/* ============================================================
   AUTH PAGE
   ============================================================ */
function initAuthPage() {
  const session = Auth.getSession();
  if (session) { window.location.href = 'index.html'; return; }

  const params = new URLSearchParams(location.search);
  if (params.get('tab') === 'signup') switchTab('signup');

  document.getElementById('tab-signin')?.addEventListener('click', () => switchTab('signin'));
  document.getElementById('tab-signup')?.addEventListener('click', () => switchTab('signup'));

  document.getElementById('signin-form')?.addEventListener('submit', handleSignIn);
  document.getElementById('signup-form')?.addEventListener('submit', handleSignUp);

  populateStateSelects();
}

function switchTab(tab) {
  document.getElementById('tab-signin')?.classList.toggle('active', tab === 'signin');
  document.getElementById('tab-signup')?.classList.toggle('active', tab === 'signup');
  document.getElementById('panel-signin')?.classList.toggle('hidden', tab !== 'signin');
  document.getElementById('panel-signup')?.classList.toggle('hidden', tab !== 'signup');
}

function populateStateSelects() {
  document.querySelectorAll('.state-select').forEach(sel => {
    sel.innerHTML = '<option value="">Select State</option>' +
      STATES.map(s => `<option value="${s}">${s}</option>`).join('');
  });
}

function handleSignIn(e) {
  e.preventDefault();
  clearErrors('signin');
  const emailOrPhone = document.getElementById('signin-email')?.value.trim();
  const password = document.getElementById('signin-password')?.value;
  if (!emailOrPhone || !password) { showFieldError('signin-email', 'Please fill in all fields.'); return; }
  const btn = e.target.querySelector('.form-btn');
  setLoading(btn, true);
  setTimeout(() => {
    const result = Auth.login(emailOrPhone, password);
    setLoading(btn, false);
    if (result.ok) {
      showSuccessMsg('signin', `Welcome back, ${result.user.name?.split(' ')[0]}! Redirecting...`);
      setTimeout(() => { window.location.href = 'index.html'; }, 1200);
    } else {
      showFieldError('signin-email', result.msg);
    }
  }, 700);
}

function handleSignUp(e) {
  e.preventDefault();
  clearErrors('signup');
  const name = document.getElementById('signup-name')?.value.trim();
  const email = document.getElementById('signup-email')?.value.trim();
  const phone = document.getElementById('signup-phone')?.value.trim();
  const password = document.getElementById('signup-password')?.value;
  const state = document.getElementById('signup-state')?.value;
  if (!name) { showFieldError('signup-name', 'Full name is required.'); return; }
  if (!email || !email.includes('@')) { showFieldError('signup-email', 'Enter a valid email address.'); return; }
  if (!phone || phone.length < 10) { showFieldError('signup-phone', 'Enter a valid phone number.'); return; }
  if (!password || password.length < 6) { showFieldError('signup-password', 'Password must be at least 6 characters.'); return; }
  if (!state) { showFieldError('signup-state', 'Please select your state.'); return; }
  const btn = e.target.querySelector('.form-btn');
  setLoading(btn, true);
  setTimeout(() => {
    const result = Auth.register({ name, email, phone, password, state });
    setLoading(btn, false);
    if (result.ok) {
      showSuccessMsg('signup', `Account created! Welcome, ${name.split(' ')[0]}! Redirecting...`);
      setTimeout(() => { window.location.href = 'index.html'; }, 1200);
    } else {
      showFieldError('signup-email', result.msg);
    }
  }, 700);
}

function showFieldError(fieldId, msg) {
  const field = document.getElementById(fieldId);
  if (!field) return;
  field.style.borderColor = '#ef4444';
  let err = field.parentElement.querySelector('.form-error');
  if (!err) { err = document.createElement('div'); err.className = 'form-error'; field.parentElement.appendChild(err); }
  err.textContent = msg;
  err.classList.add('show');
}

function showSuccessMsg(prefix, msg) {
  const el = document.getElementById(`${prefix}-success`);
  if (!el) return;
  el.textContent = '✅ ' + msg;
  el.classList.add('show');
}

function clearErrors(prefix) {
  document.querySelectorAll(`#panel-${prefix} .form-error`).forEach(e => { e.classList.remove('show'); });
  document.querySelectorAll(`#panel-${prefix} .form-input`).forEach(i => { i.style.borderColor = ''; });
  const s = document.getElementById(`${prefix}-success`);
  if (s) s.classList.remove('show');
}

function setLoading(btn, on) {
  if (!btn) return;
  btn.disabled = on;
  btn.innerHTML = on ? '<span class="spinner"></span> Please wait...' : btn.dataset.label || 'Continue';
}

/* ============================================================
   POST AD PAGE
   ============================================================ */
function initPostAdPage() {
  const session = Auth.getSession();
  if (!session) { window.location.href = 'auth.html?tab=signin'; return; }
  updateHeaderAuth();
  populatePostAdForm();
  initImageUpload();
  document.getElementById('post-ad-form')?.addEventListener('submit', handlePostAd);
  initCharCount();
}

function populatePostAdForm() {
  const catSel = document.getElementById('ad-category');
  if (catSel) {
    catSel.innerHTML = '<option value="">Select Category</option>' +
      CATEGORIES.map(c => `<option value="${c.id}">${c.icon} ${c.label}</option>`).join('');
  }
  const locSel = document.getElementById('ad-location');
  if (locSel) {
    const cities = [
      'Enugu', 'Onitsha, Anambra', 'Awka, Anambra', 'Aba, Abia',
      'Umuahia, Abia', 'Owerri, Imo', 'Orlu, Imo', 'Abakaliki, Ebonyi',
      'Onueke, Ebonyi', 'Nnewi, Anambra'
    ];
    locSel.innerHTML = '<option value="">Select Location</option>' +
      cities.map(c => `<option value="${c}">${c}</option>`).join('');
  }
}

let uploadedImages = [];

function initImageUpload() {
  const area = document.getElementById('upload-area');
  const input = document.getElementById('img-input');
  if (!area || !input) return;
  area.addEventListener('click', () => input.click());
  area.addEventListener('dragover', e => { e.preventDefault(); area.style.borderColor = 'var(--green-light)'; });
  area.addEventListener('dragleave', () => { area.style.borderColor = ''; });
  area.addEventListener('drop', e => {
    e.preventDefault();
    area.style.borderColor = '';
    handleFiles(e.dataTransfer.files);
  });
  input.addEventListener('change', () => handleFiles(input.files));
}

function handleFiles(files) {
  Array.from(files).slice(0, 4 - uploadedImages.length).forEach(file => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedImages.push(e.target.result);
      renderPreviews();
    };
    reader.readAsDataURL(file);
  });
}

function renderPreviews() {
  const grid = document.getElementById('preview-grid');
  if (!grid) return;
  grid.innerHTML = uploadedImages.map((src, i) =>
    `<div class="img-preview-item">
      <img src="${src}" alt="Preview ${i + 1}">
      <div class="img-preview-remove" onclick="removeImage(${i})">✕</div>
    </div>`
  ).join('');
}

function removeImage(idx) {
  uploadedImages.splice(idx, 1);
  renderPreviews();
}

function handlePostAd(e) {
  e.preventDefault();
  const title = document.getElementById('ad-title')?.value.trim();
  const category = document.getElementById('ad-category')?.value;
  const price = document.getElementById('ad-price')?.value.trim();
  const description = document.getElementById('ad-description')?.value.trim();
  const location = document.getElementById('ad-location')?.value;
  if (!title) { showToast('Please enter a title.', 'error'); return; }
  if (!category) { showToast('Please select a category.', 'error'); return; }
  if (!location) { showToast('Please select a location.', 'error'); return; }
  if (!description) { showToast('Please add a description.', 'error'); return; }
  const session = Auth.getSession();
  const btn = e.target.querySelector('.form-btn');
  setLoading(btn, true);
  setTimeout(() => {
    Listings.add({
      title, category, price: price || 0, description, location,
      image: uploadedImages[0] || PLACEHOLDER_IMAGES[category] || PLACEHOLDER_IMAGES.others,
      sellerId: session.id, sellerName: session.name,
    });
    setLoading(btn, false);
    showToast('🎉 Your ad has been posted!', 'success');
    setTimeout(() => { window.location.href = 'index.html'; }, 1400);
  }, 900);
}

function initCharCount() {
  const desc = document.getElementById('ad-description');
  const counter = document.getElementById('desc-count');
  if (!desc || !counter) return;
  desc.addEventListener('input', () => {
    counter.textContent = desc.value.length + ' / 1000';
    counter.style.color = desc.value.length > 900 ? '#ef4444' : 'var(--gray-400)';
  });
}

/* ── Page Router ── */
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  if (page === 'index') initIndexPage();
  else if (page === 'auth') initAuthPage();
  else if (page === 'post-ad') initPostAdPage();
});
