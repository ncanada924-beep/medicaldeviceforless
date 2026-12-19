'use strict';
/* MedicalDevicesForLess.com - single page app (Supabase backend) */
const SB = 'https://ulezqhfgfoageytzpsfb.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVsZXpxaGZnZm9hZ2V5dHpwc2ZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2MDI2MjYsImV4cCI6MjExMzE3ODYyNn0.LC6ynuBj9vnsNSmTMTG4OHlyFYuH0nRJcoOBDy2rvAY';
const HDR = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
const SLOGAN = '30% OFF for All Devices Guaranteed and Free Delivery';
const MAX_IMAGES = 9, MAX_VIDEO_SEC = 90, MAX_VIDEO_MB = 50;

/* ---------- utils ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const money = (n, cur) => { const v = Number(n) || 0; try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur || 'USD', maximumFractionDigits: 0 }).format(v); } catch (e) { return '$' + v.toLocaleString(); } };
const fdate = d => d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '';
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
const sess = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) { } }
};
function uuid() { return (crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2800); }
async function rpc(fn, args) {
  const r = await fetch(SB + '/rest/v1/rpc/' + fn, { method: 'POST', headers: HDR, body: JSON.stringify(args || {}) });
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { }
  if (!r.ok) throw new Error((j && j.message) || 'Something went wrong. Please try again.');
  return j;
}
async function get(path) {
  const r = await fetch(SB + '/rest/v1/' + path, { headers: HDR });
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { }
  if (!r.ok) throw new Error((j && j.message) || 'Could not load data');
  return j;
}
const clean = s => String(s || '').replace(/[,()*%\\]/g, ' ').trim().slice(0, 80);

/* ---------- state ---------- */
let CATS = [], CATMAP = {};
const S = {
  session: store.get('mdl_session', null) || (() => { const s = uuid(); store.set('mdl_session', s); return s; })(),
  basket: store.get('mdl_basket', []),
  buyer: store.get('mdl_buyer', null),
  seller: store.get('mdl_seller', null),
  admin: sess.get('mdl_admin')
};
function saveBasket() { store.set('mdl_basket', S.basket); updateBadge(); rpc('sync_basket', { p_session: S.session, p_items: S.basket.map(i => ({ id: i.id, qty: i.qty })) }).catch(() => { }); }
function updateBadge() { const n = S.basket.reduce((a, i) => a + i.qty, 0); $$('.bcount').forEach(b => { b.textContent = n; b.style.display = n ? 'flex' : 'none'; }); }
function track(path, label, extra) {
  extra = extra || {};
  rpc('track_visit', { p_session: S.session, p_path: path, p_label: label, p_product: extra.product || null, p_category: extra.category || null, p_search: extra.search || null, p_ua: navigator.userAgent, p_ref: document.referrer || null }).catch(() => { });
}

/* ---------- layout ---------- */
function logoHTML() {
  return `<a class="brand" href="#/" aria-label="MedicalDevicesForLess home"><span class="logo-tile"><img src="logo.jpg" alt="MedicalDevicesForLess logo"></span><span class="wordmark"><span class="a">Medical</span><span class="b">Devices</span><span class="c">ForLess</span><span class="d">.com</span></span></a>`;
}
function promo(pos) { return `<div class="promo ${pos}"><b>30% OFF</b>for All Devices Guaranteed and Free Delivery</div>`; }
function shell(inner) {
  const q = (location.hash.startsWith('#/search/') ? decodeURIComponent(location.hash.slice(9)) : '');
  return `${promo('top')}
<header class="top"><div class="wrap hrow">
 ${logoHTML()}
 <form class="search" id="sform" role="search"><input id="sq" type="search" placeholder="Search any device, machine or keyword (MRI, dental chair, scrubs...)" value="${esc(q)}" aria-label="Search"><button>Search</button></form>
 <div class="hactions">
  <a class="btn ghost sm" href="#/sell">Sell / Manufacturers</a>
  <a class="btn red sm basket-btn" href="#/basket">Basket <span class="badge bcount" style="display:none">0</span></a>
 </div></div>
 <nav class="cats" aria-label="Categories"><div class="wrap">${CATS.map(c => `<a href="#/cat/${esc(c.slug)}">${esc(c.name)}</a>`).join('')}</div></nav>
</header>
<main><div class="wrap">${inner}</div></main>
${promo('bottom')}
<footer class="site"><div class="wrap fcols">
 <div><h4>MedicalDevicesForLess.com</h4><div>Global marketplace for medical devices, hospital and clinic equipment, from dental to MRI.</div></div>
 <div><h4>Buyers</h4><a href="#/">Browse devices</a><a href="#/basket">My basket</a><a href="#" data-chat>Ask the AI buying assistant</a></div>
 <div><h4>Sellers</h4><a href="#/sell">Seller portal</a><a href="#/sell">List your devices</a></div>
 <div><h4>Company</h4><a href="#/page/about">About</a><a href="#/page/contact">Contact us</a><a href="tel:${PHONE_TEL}">${PHONE_TXT}</a><a href="#/page/terms">Terms</a><a href="#/page/privacy">Privacy</a></div>
</div></footer>
<button class="chat-fab" id="chatfab" aria-label="Open AI buying assistant">AI Buying Assistant</button>
<div class="chat" id="chat" role="dialog" aria-label="AI buying assistant"></div>`;
}
function render(inner) {
  $('#app').innerHTML = shell(inner);
  $('#sform').onsubmit = e => { e.preventDefault(); const v = $('#sq').value.trim(); if (v) location.hash = '#/search/' + encodeURIComponent(v); };
  $('#chatfab').onclick = openChat;
  $$('[data-chat]').forEach(a => a.onclick = e => { e.preventDefault(); openChat(); });
  updateBadge(); renderChat();
}

/* ---------- product bits ---------- */
function catIcon(p) { const c = p.categories && CATMAP[p.categories.slug]; return c ? c.icon : '🩺'; }
function thumb(p) {
  const imgs = (p.product_images || []).slice().sort((a, b) => a.position - b.position);
  return imgs.length ? `<img loading="lazy" src="${esc(imgs[0].url)}" alt="${esc(p.title)}">` : art(p.categories && p.categories.slug);
}
function card(p) {
  return `<div class="card"><span class="ribbon">30% OFF</span>
 <a class="ph" href="#/p/${p.id}">${thumb(p)}</a>
 <div class="body"><a class="t" href="#/p/${p.id}">${esc(p.title)}</a>
 <div class="m">${esc([p.brand, p.model].filter(Boolean).join(' · '))}</div>
 <div class="flex"><span class="pill ${esc(p.condition)}">${esc(p.condition)}</span>${p.country ? `<span class="m">${esc(p.country)}</span>` : ''}</div>
 <div class="price">${money(p.price, p.currency)}</div>
 <div class="foot"><a class="btn ghost sm" href="#/p/${p.id}">Details</a><button class="btn red sm" data-add="${p.id}">Add to basket</button></div></div></div>`;
}
const PSEL = 'id,title,brand,model,condition,year,price,currency,country,quantity,views,created_at,categories(slug,name),product_images(url,position)';
function bindAdd(list) {
  $$('[data-add]').forEach(b => b.onclick = () => { const p = (list || []).find(x => x.id === b.dataset.add); if (p) addToBasket(p); });
}
function addToBasket(p) {
  const doAdd = () => {
    const ex = S.basket.find(i => i.id === p.id);
    if (ex) ex.qty = Math.min(ex.qty + 1, 999); else S.basket.push({ id: p.id, title: p.title, price: Number(p.price), currency: p.currency, qty: 1 });
    saveBasket(); toast('Added to your basket');
    track('/basket-add/' + p.id, 'Added to basket: ' + p.title, { product: p.id });
  };
  if (S.buyer) return doAdd();
  registerModal(doAdd);
}

/* ---------- quick registration modal ---------- */
function openModal(html) { const r = $('#modal-root'); r.innerHTML = `<div class="modal-bg" id="mbg"><div class="modal" role="dialog" aria-modal="true"><button class="x" aria-label="Close" id="mclose">&times;</button>${html}</div></div>`; $('#mclose').onclick = closeModal; $('#mbg').onclick = e => { if (e.target.id === 'mbg') closeModal(); }; }
function closeModal() { $('#modal-root').innerHTML = ''; }
function registerModal(after) {
  openModal(`<h3>Quick registration</h3><p class="muted small">Just your email, phone and country, then keep browsing. No payment needed.</p>
 <form id="regf"><div class="field"><label>Email</label><input type="email" name="email" required autocomplete="email" placeholder="you@hospital.com"></div>
 <div class="field" style="margin-top:10px"><label>Phone number</label><input type="tel" name="phone" required autocomplete="tel" placeholder="+49 170 0000000"></div>
 ${countryField('', 10)}
 <label class="chk"><input type="checkbox" name="consent" required><span>I agree that MedicalDevicesForLess.com stores my contact details and the pages I view, and may contact me about my selected devices and offers. <a href="#/page/privacy" target="_blank">Privacy notice</a></span></label>
 <div id="regerr"></div><button class="btn red" style="width:100%" id="regbtn">Continue</button></form>`);
  $('#regf').onsubmit = async e => {
    e.preventDefault(); const f = e.target; const b = $('#regbtn'); b.disabled = true; b.textContent = 'Saving...';
    try {
      const r = await rpc('register_buyer', { p_session: S.session, p_email: f.email.value, p_phone: f.phone.value, p_country: f.country.value, p_consent: f.consent.checked });
      S.buyer = { id: r.buyer_id, email: r.email, phone: f.phone.value.trim(), country: f.country.value.trim() }; store.set('mdl_buyer', S.buyer);
      closeModal(); after && after();
    } catch (err) { $('#regerr').innerHTML = `<div class="err">${esc(err.message)}</div>`; b.disabled = false; b.textContent = 'Continue'; }
  };
}

/* ---------- pages ---------- */
async function pageHome() {
  render(`<section class="hero2"><div><span class="kicker">The global medical equipment marketplace</span>
 <h1>Buy your medical devices, products and machines <em>now</em> and pay later, only after <em>1 year</em>.</h1>
 <p class="sub">All together with <b>30% OFF on every product, guaranteed!</b></p>
 <div class="chips2"><span>Pay after 1 year</span><span>30% OFF guaranteed</span><span>Free delivery</span><span>No payment online</span></div>
 <div class="cta"><button class="btn red lg" data-chat>Equip my clinic with AI</button><a class="btn ghost lg" href="#/search/">Browse all devices</a><a class="btn ghost lg" href="#/sell">Sell your devices</a></div></div>
 <div class="art"><span class="logo-tile"><img src="logo.jpg" alt=""></span></div></section>
 <div class="trust"><div><b>30% off guaranteed</b>On every product</div><div><b>Pay after 1 year</b>Buy now, pay later</div><div><b>Free delivery</b>On every order</div><div><b>Sellers worldwide</b>All specialties</div></div>
 <h2 class="sec">Shop by specialty</h2><div class="catgrid">${CATS.map(c => `<a class="catcard" href="#/cat/${esc(c.slug)}"><span class="ic">${art(c.slug)}</span>${esc(c.name)}</a>`).join('')}</div>
 <h2 class="sec">Newest devices <a href="#/search/">See all</a></h2><div id="feat" class="grid"><div class="spinner">Loading devices...</div></div>
 <h2 class="sec" id="contact">Contact us</h2>${contactSection()}`);
  $$('[data-chat]').forEach(a => a.onclick = openChat); bindContactForm();
  track('/', 'Home page');
  try {
    const list = await get(`products?select=${PSEL}&status=eq.active&order=created_at.desc&limit=12`);
    $('#feat').innerHTML = list.length ? list.map(card).join('') : '<div class="empty">No devices yet. Be the first seller!</div>'; bindAdd(list);
  } catch (e) { $('#feat').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}

async function pageList(kind, arg) {
  const isCat = kind === 'cat'; const q = isCat ? '' : (arg || '');
  const cat = isCat ? CATMAP[arg] : null;
  const title = isCat ? (cat ? cat.name : 'Category') : (q ? `Results for "${q}"` : 'All devices');
  const f = Object.assign({ cond: '', min: '', max: '', country: '', sort: 'new' }, S.filters || {});
  const assist = (!isCat && q) ? assistantSuggest(q) : '';
  render(`<div class="crumbs"><a href="#/">Home</a> / ${esc(title)}</div>
 <div class="layout"><aside class="filters"><h3>Filters</h3>
 <label>Condition</label><select id="fc"><option value="">Any</option><option value="new">New</option><option value="refurbished">Refurbished</option><option value="used">Used</option></select>
 <label>Price (USD)</label><div class="row2"><input id="fmin" type="number" min="0" placeholder="Min"><input id="fmax" type="number" min="0" placeholder="Max"></div>
 <label>Country</label><input id="fcountry" placeholder="e.g. Germany">
 <label>Sort by</label><select id="fs"><option value="new">Newest</option><option value="plow">Price: low to high</option><option value="phigh">Price: high to low</option><option value="views">Most viewed</option></select>
 <button class="btn red" style="width:100%;margin-top:12px" id="fapply">Apply</button></aside>
 <section><div class="toolbar"><h1>${esc(title)}</h1><span class="muted small" id="rcount"></span></div>${assist}<div id="res" class="grid"><div class="spinner">Loading...</div></div></section></div>`);
  $('#fc').value = f.cond; $('#fmin').value = f.min; $('#fmax').value = f.max; $('#fcountry').value = f.country; $('#fs').value = f.sort;
  track(location.hash.slice(1), isCat ? 'Category: ' + title : 'Search: ' + (q || 'all'), { category: isCat ? arg : null, search: isCat ? null : q });
  const run = async () => {
    S.filters = { cond: $('#fc').value, min: $('#fmin').value, max: $('#fmax').value, country: $('#fcountry').value, sort: $('#fs').value };
    const x = S.filters; let p = `products?select=${isCat ? PSEL.replace('categories(', 'categories!inner(') : PSEL}&status=eq.active`;
    if (isCat) p += `&categories.slug=eq.${encodeURIComponent(arg)}`;
    if (q) { const c = clean(q); if (c) p += `&or=(title.ilike.*${encodeURIComponent(c)}*,brand.ilike.*${encodeURIComponent(c)}*,model.ilike.*${encodeURIComponent(c)}*,description.ilike.*${encodeURIComponent(c)}*)`; }
    if (x.cond) p += `&condition=eq.${x.cond}`;
    if (x.min !== '' && !isNaN(x.min)) p += `&price=gte.${Number(x.min)}`;
    if (x.max !== '' && !isNaN(x.max)) p += `&price=lte.${Number(x.max)}`;
    if (clean(x.country)) p += `&country=ilike.*${encodeURIComponent(clean(x.country))}*`;
    p += '&order=' + ({ new: 'created_at.desc', plow: 'price.asc', phigh: 'price.desc', views: 'views.desc' }[x.sort] || 'created_at.desc') + '&limit=60';
    try {
      const list = await get(p); $('#rcount').textContent = list.length + ' device' + (list.length === 1 ? '' : 's');
      $('#res').innerHTML = list.length ? list.map(card).join('') : `<div class="empty" style="grid-column:1/-1">No devices match. Try another keyword or ask the <a href="#" data-chat>AI buying assistant</a>.</div>`;
      bindAdd(list); $$('#res [data-chat]').forEach(a => a.onclick = e => { e.preventDefault(); openChat(); });
    } catch (e) { $('#res').innerHTML = `<div class="err" style="grid-column:1/-1">${esc(e.message)}</div>`; }
  };
  $('#fapply').onclick = run; run();
}

async function pageProduct(id) {
  render('<div class="spinner">Loading device...</div>');
  if (!/^[0-9a-f-]{36}$/i.test(id)) { render('<div class="empty">Device not found.</div>'); return; }
  let p;
  try { const r = await get(`products?id=eq.${id}&select=id,title,brand,model,condition,year,price,currency,description,quantity,country,video_url,views,created_at,categories(slug,name),product_images(url,position)`); p = r[0]; } catch (e) { render(`<div class="err">${esc(e.message)}</div>`); return; }
  if (!p) { render('<div class="empty">This device is no longer available. <a href="#/">Back to home</a></div>'); return; }
  track('/p/' + id, 'Device: ' + p.title, { product: id, category: p.categories && p.categories.slug });
  const imgs = (p.product_images || []).slice().sort((a, b) => a.position - b.position).map(i => ({ t: 'i', u: i.url }));
  if (p.video_url) imgs.push({ t: 'v', u: p.video_url });
  const show = i => {
    const m = imgs[i]; if (!m) return art(p.categories && p.categories.slug);
    return m.t === 'v' ? `<video src="${esc(m.u)}" controls playsinline preload="metadata"></video>` : `<img src="${esc(m.u)}" alt="${esc(p.title)}">`;
  };
  render(`<div class="crumbs"><a href="#/">Home</a> / ${p.categories ? `<a href="#/cat/${esc(p.categories.slug)}">${esc(p.categories.name)}</a> / ` : ''}${esc(p.title)}</div>
 <div class="panel pdetail"><div class="gallery"><div class="main" id="gmain">${show(0)}</div>
 <div class="thumbs">${imgs.map((m, i) => `<button data-i="${i}" class="${i === 0 ? 'on' : ''}" aria-label="Media ${i + 1}">${m.t === 'v' ? '<div class="vid">▶</div>' : `<img src="${esc(m.u)}" alt="">`}</button>`).join('')}</div></div>
 <div><h1>${esc(p.title)}</h1><div class="flex"><span class="pill ${esc(p.condition)}">${esc(p.condition)}</span></div>
 <div class="bigprice">${money(p.price, p.currency)}</div><div class="offnote">30% OFF guaranteed + Free Delivery</div>
 <table class="specs">${[['Brand', p.brand], ['Model', p.model], ['Year', p.year], ['Location', p.country], ['Available', p.quantity]].filter(r => r[1] !== null && r[1] !== '' && r[1] !== undefined).map(r => `<tr><td>${r[0]}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>
 <div class="flex"><button class="btn red" id="addb">Add to basket</button><button class="btn ghost" data-chat>Ask AI about this device</button></div>
 <p class="small muted">No online payment. Add devices to your basket and submit a purchase request; we will contact you with your final quote.</p></div></div>
 <div class="panel" style="margin-top:14px"><h2 style="margin-top:0">Description</h2><div class="desc">${esc(p.description || 'No description provided.')}</div></div>`);
  $$('.thumbs button').forEach(b => b.onclick = () => { $('#gmain').innerHTML = show(+b.dataset.i); $$('.thumbs button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#addb').onclick = () => addToBasket(p);
  $$('[data-chat]').forEach(a => a.onclick = () => openChat('Tell me about the ' + p.title));
}

function pageBasket(done) {
  if (done) {
    render(`<div class="panel"><h1 style="color:var(--blue-d)">Request received. Thank you!</h1><div class="ok">Your purchase request #${esc(done.id)} was submitted. We will contact you at <b>${esc(S.buyer ? S.buyer.email : '')}</b> with the full details, your 30% discount and delivery.</div>
 <div class="tblwrap"><table class="tbl"><tr><th>Device</th><th>Qty</th><th>Listed price</th></tr>${done.items.map(i => `<tr><td>${esc(i.title)}</td><td>${i.qty}</td><td>${money(i.line_total)}</td></tr>`).join('')}<tr><td colspan="2"><b>Listed total</b></td><td><b>${money(done.total)}</b></td></tr></table></div>
 <p class="muted small">30% discount and free delivery are applied in your final quote.</p><a class="btn red" href="#/">Continue browsing</a></div>`);
    return;
  }
  track('/basket', 'Basket page');
  const total = S.basket.reduce((a, i) => a + i.price * i.qty, 0);
  if (!S.basket.length) { render('<div class="panel empty"><h2>Your basket is empty</h2><a class="btn red" href="#/">Browse devices</a></div>'); return; }
  render(`<div class="toolbar"><h1>My basket</h1></div><div class="layout" style="grid-template-columns:1fr 360px">
 <div class="tblwrap"><table class="tbl"><tr><th>Device</th><th>Price</th><th>Qty</th><th></th></tr>${S.basket.map(i => `<tr><td><a href="#/p/${i.id}">${esc(i.title)}</a></td><td>${money(i.price, i.currency)}</td><td><input type="number" min="1" max="999" value="${i.qty}" data-q="${i.id}" style="width:80px"></td><td><button class="btn danger sm" data-rm="${i.id}">Remove</button></td></tr>`).join('')}</table></div>
 <div class="panel"><h3 style="margin-top:0">Submit purchase request</h3><div class="flex" style="justify-content:space-between"><span>Listed total</span><b style="font-size:22px">${money(total)}</b></div>
 <div class="offnote">30% OFF + free delivery applied in your final quote</div>
 <form id="cf"><div class="field"><label>Email</label><input type="email" name="email" required value="${esc(S.buyer ? S.buyer.email : '')}"></div>
 <div class="field" style="margin-top:8px"><label>Phone</label><input type="tel" name="phone" required value="${esc(S.buyer ? S.buyer.phone || '' : '')}"></div>
 ${countryField(S.buyer ? S.buyer.country : '', 8)}
 <div class="field" style="margin-top:8px"><label>Full name</label><input name="name" required></div>
 <div class="field" style="margin-top:8px"><label>Delivery address</label><textarea name="address" required style="min-height:80px"></textarea></div>
 <label class="chk"><input type="checkbox" name="consent" required><span>I agree to the <a href="#/page/privacy" target="_blank">privacy notice</a> and to be contacted about this request.</span></label>
 <div id="cerr"></div><button class="btn red" style="width:100%" id="cbtn">Send request (no payment)</button></form></div></div>`);
  $$('[data-q]').forEach(i => i.onchange = () => { const it = S.basket.find(x => x.id === i.dataset.q); it.qty = Math.max(1, Math.min(999, parseInt(i.value) || 1)); saveBasket(); pageBasket(); });
  $$('[data-rm]').forEach(b => b.onclick = () => { S.basket = S.basket.filter(x => x.id !== b.dataset.rm); saveBasket(); pageBasket(); });
  $('#cf').onsubmit = async e => {
    e.preventDefault(); const f = e.target, b = $('#cbtn'); b.disabled = true; b.textContent = 'Sending...';
    try {
      const r = await rpc('submit_enquiry', { p_session: S.session, p_email: f.email.value, p_phone: f.phone.value, p_name: f.name.value, p_address: f.address.value, p_country: f.country.value, p_items: S.basket.map(i => ({ id: i.id, qty: i.qty })), p_consent: f.consent.checked });
      S.buyer = Object.assign(S.buyer || {}, { email: f.email.value.trim().toLowerCase(), phone: f.phone.value.trim(), country: f.country.value.trim() }); store.set('mdl_buyer', S.buyer);
      S.basket = []; store.set('mdl_basket', []); updateBadge(); pageBasket(r);
    } catch (err) { $('#cerr').innerHTML = `<div class="err">${esc(err.message)}</div>`; b.disabled = false; b.textContent = 'Send request (no payment)'; }
  };
}

const PAGES = {
  about: ['About MedicalDevicesForLess.com', 'We connect manufacturers, distributors and sellers of medical devices with hospitals, clinics, doctors and buyers worldwide. Browse freely, build a basket and send a purchase request. No online payment is taken on this website.'],
  contact: ['Contact', 'For questions about a device or an order, submit a purchase request from your basket and our team will contact you using the email and phone number you provided.'],
  terms: ['Terms of use', 'Listings are provided by independent sellers. Sellers are not required to provide certifications or regulatory approvals to list a device, and none are verified by MedicalDevicesForLess.com. Buyers must check that a device meets the regulations and clinical requirements of their country before purchase. Payment terms (including paying one year after ordering) are confirmed in your written quote. Prices are listed by sellers; the 30% discount and free delivery are applied by MedicalDevicesForLess.com in the final quote.'],
  privacy: ['Privacy notice', 'When you register or send a request we store your email, phone number, name and delivery address, together with the pages and devices you viewed, so that we and the relevant sellers can follow up with offers and quotes. Your request details are also forwarded by email to our team through an email delivery service. Sellers never receive your contact details and buyers never receive the contact details of sellers. We do not take payments online or sell your data. You can ask us to delete your data at any time by contacting us.']
};
function pageStatic(k) { if (k === 'contact') { render(`<h1 style="color:var(--blue-d)">Contact us</h1>${contactSection()}`); bindContactForm(); track('/page/contact', 'Contact page'); return; } const p = PAGES[k] || PAGES.about; render(`<div class="panel"><h1 style="margin-top:0;color:var(--blue-d)">${esc(p[0])}</h1><p>${esc(p[1])}</p></div>`); track('/page/' + k, p[0]); }

/* ---------- AI buying assistant (rule based) ---------- */
const FAC = {
  'Dental clinic': { al: ['dental', 'dentist', 'teeth'], items: [['Dental chair unit with light', 'dental'], ['Intraoral X-ray sensor', 'dental'], ['Autoclave (Class B)', 'autoclave'], ['Dental handpieces and compressor', 'dental'], ['Scrubs and disposables', 'scrub'], ['Gloves and masks', 'gloves']] },
  'Surgery department': { al: ['surgery', 'surgical', 'operating', 'theatre', 'theater'], items: [['Operating table', 'operating table'], ['Surgical lights', 'surgical light'], ['Electrosurgical unit', 'electrosurgical'], ['Anesthesia workstation', 'anesthesia'], ['Patient monitors', 'monitor'], ['Sterilization and washer disinfector', 'sterilization'], ['Surgical scrubs', 'scrub']] },
  'Radiology / imaging center': { al: ['radiology', 'imaging', 'xray', 'x-ray'], items: [['Digital X-ray room', 'x-ray'], ['Mobile C-arm', 'c-arm'], ['Ultrasound systems', 'ultrasound'], ['CT scanner', 'ct'], ['MRI scanner', 'mri'], ['Contrast injector', 'injector']] },
  'MRI suite': { al: ['mri', 'irm', 'magnetic'], items: [['MRI scanner 1.5T / 3T', 'mri'], ['MRI coils', 'coil'], ['Contrast injector', 'injector'], ['Patient monitor (MRI)', 'monitor'], ['Hospital beds / stretchers', 'stretcher']] },
  'Medical laboratory': { al: ['laboratory', 'lab', 'analyzer', 'pathology'], items: [['Hematology analyzer', 'hematology'], ['Microscopes', 'microscope'], ['Centrifuges', 'centrifuge'], ['Lab consumables and gloves', 'gloves'], ['Sterilization / autoclave', 'autoclave']] },
  'ICU / intensive care': { al: ['icu', 'intensive', 'critical'], items: [['ICU ventilators', 'ventilator'], ['Multiparameter patient monitors', 'monitor'], ['Infusion and syringe pumps', 'pump'], ['Defibrillators', 'defibrillator'], ['ICU hospital beds', 'bed']] },
  'General practice / doctor office': { al: ['gp', 'doctor', 'general practice', 'practice', 'office', 'clinic'], items: [['ECG machine', 'ecg'], ['Portable ultrasound', 'ultrasound'], ['Examination couch and furniture', 'furniture'], ['Autoclave', 'autoclave'], ['Gloves and disposables', 'gloves'], ['Scrubs', 'scrub']] },
  'Cardiology clinic': { al: ['cardiology', 'cardiac', 'heart'], items: [['12-channel ECG', 'ecg'], ['Defibrillator', 'defibrillator'], ['Echo / cardiac ultrasound', 'ultrasound'], ['Patient monitors', 'monitor']] },
  'Ophthalmology clinic': { al: ['ophthalmology', 'eye', 'optic'], items: [['Slit lamp', 'slit lamp'], ['Autorefractor / tonometer', 'ophthalm'], ['Surgical microscope', 'microscope']] },
  'Physiotherapy / rehabilitation': { al: ['physio', 'rehabilitation', 'rehab'], items: [['Therapeutic ultrasound / TENS', 'tens'], ['Treatment tables', 'table'], ['Rehab equipment', 'rehabilitation']] },
  'Maternity / gynecology': { al: ['gynecology', 'maternity', 'obstetric', 'pregnan'], items: [['4D ultrasound', 'ultrasound'], ['CTG fetal monitors', 'monitor'], ['Examination chairs', 'chair'], ['Neonatal care items', 'neonatal']] },
  'Emergency / ambulance': { al: ['ambulance', 'emergency'], items: [['Ambulance stretcher', 'stretcher'], ['Defibrillator', 'defibrillator'], ['Portable ventilator', 'ventilator'], ['Patient monitor', 'monitor']] },
  'Veterinary clinic': { al: ['veterinary', 'vet', 'animal'], items: [['Veterinary X-ray', 'x-ray'], ['Ultrasound', 'ultrasound'], ['Anesthesia machine', 'anesthesia'], ['Autoclave', 'autoclave']] },
  'Dialysis center': { al: ['dialysis', 'kidney'], items: [['Dialysis machines', 'dialysis'], ['Water treatment', 'dialysis'], ['Dialysis chairs and beds', 'bed']] },
  'Complete hospital': { al: ['hospital', 'full hospital'], items: [['Hospital beds and furniture', 'bed'], ['Operating theatre equipment', 'operating'], ['Imaging: X-ray, CT, MRI, ultrasound', 'mri'], ['Laboratory analyzers', 'analyzer'], ['ICU and emergency equipment', 'ventilator'], ['Sterilization department', 'sterilization'], ['Medical clothing and disposables', 'scrub']] }
};
const KW = { mri: 'mri', irm: 'mri', ct: 'ct-scanners', scanner: 'ct-scanners', xray: 'radiology', 'x-ray': 'radiology', ultrasound: 'ultrasound', echo: 'ultrasound', dental: 'dental', surgical: 'surgery', scrubs: 'medical-clothing', scrub: 'medical-clothing', clothing: 'medical-clothing', gloves: 'disposables', disposable: 'disposables', bed: 'hospital-furniture', ventilator: 'anesthesia-respiratory', monitor: 'patient-monitoring', ecg: 'cardiology', defibrillator: 'cardiology', microscope: 'laboratory', analyzer: 'laboratory', autoclave: 'sterilization', sterilization: 'sterilization', ortho: 'orthopedics', eye: 'ophthalmology', dialysis: 'dialysis', physio: 'rehabilitation', ambulance: 'emergency', vet: 'veterinary', laser: 'aesthetics', endoscope: 'endoscopy', endoscopy: 'endoscopy' };
function findFacility(t) {
  t = t.toLowerCase(); let best = null, bl = 0;
  for (const [n, f] of Object.entries(FAC)) { if (t.includes(n.toLowerCase())) return n; for (const a of f.al) if (new RegExp('\\b' + a.replace(/[-]/g, '\\-')).test(t) && a.length > bl) { best = n; bl = a.length; } }
  return best;
}
function facList(n) {
  const f = FAC[n];
  return `For a <b>${esc(n)}</b> you will typically need:<ul>${f.items.map(i => `<li><a href="#/search/${encodeURIComponent(i[1])}" data-close>${esc(i[0])}</a></li>`).join('')}</ul>Tap an item to see matching listings, all with 30% off and free delivery.`;
}
function assistantSuggest(q) {
  const f = findFacility(q);
  if (f) return `<div class="sugg"><b>AI suggestion:</b> ${facList(f)}</div>`;
  const words = q.toLowerCase().split(/[^a-z0-9-]+/).filter(Boolean); const cats = [...new Set(words.map(w => KW[w]).filter(Boolean))];
  if (cats.length) return `<div class="sugg"><b>AI suggestion:</b> you may also need items from: ${cats.map(c => `<a href="#/cat/${c}">${esc((CATMAP[c] || {}).name || c)}</a>`).join(', ')}.</div>`;
  return '';
}
function botReply(text) {
  const f = findFacility(text);
  if (f) return facList(f);
  const words = text.toLowerCase().split(/[^a-z0-9-]+/).filter(Boolean); const cats = [...new Set(words.map(w => KW[w]).filter(Boolean))];
  if (cats.length) return `Here is what I found: ${cats.map(c => `<a href="#/cat/${c}" data-close>${esc((CATMAP[c] || {}).name || c)}</a>`).join(', ')}. You can also <a href="#/search/${encodeURIComponent(text)}" data-close>search listings for "${esc(text)}"</a>.`;
  return `I could not match that yet. <a href="#/search/${encodeURIComponent(text)}" data-close>Search listings for "${esc(text)}"</a>, or pick what you are equipping below.`;
}
let chatLog = [];
function openChat(seed) {
  $('#chat').classList.add('on'); $('#chatfab').style.display = 'none';
  if (!chatLog.length) chatLog.push({ b: 1, h: 'Hello! Which specialty or type of facility are you equipping? Pick one, or type what you need (e.g. "dental clinic", "MRI", "scrubs").', chips: true });
  renderChat();
  if (typeof seed === 'string' && seed) ask(seed);
}
function ask(t) { chatLog.push({ me: 1, h: esc(t) }); chatLog.push({ b: 1, h: botReply(t) }); track('/assistant', 'AI assistant: ' + t, { search: t }); renderChat(); }
function renderChat() {
  const c = $('#chat'); if (!c) return;
  c.innerHTML = `<div class="ch"><span>AI Buying Assistant</span><button id="chx" aria-label="Close">&times;</button></div>
 <div class="cb" id="cb">${chatLog.map(m => `<div class="msg ${m.me ? 'me' : 'bot'}">${m.h}${m.chips ? `<div class="chips">${Object.keys(FAC).map(k => `<button data-f="${esc(k)}">${esc(k)}</button>`).join('')}</div>` : ''}</div>`).join('')}</div>
 <form id="chf"><input id="chi" placeholder="Type a specialty or device..." autocomplete="off"><button>Send</button></form>`;
  $('#chx').onclick = () => { c.classList.remove('on'); $('#chatfab').style.display = ''; };
  $$('#chat [data-f]').forEach(b => b.onclick = () => ask(b.dataset.f));
  $$('#chat [data-close]').forEach(a => a.addEventListener('click', () => { if (innerWidth < 700) { c.classList.remove('on'); $('#chatfab').style.display = ''; } }));
  $('#chf').onsubmit = e => { e.preventDefault(); const v = $('#chi').value.trim(); if (v) ask(v); };
  const cb = $('#cb'); cb.scrollTop = cb.scrollHeight;
  if (!c.classList.contains('on')) $('#chatfab').style.display = '';
}

/* ---------- seller portal ---------- */
async function pageSell() {
  track('/sell', 'Seller portal');
  if (!S.seller) return sellerAuth();
  render('<div class="spinner">Loading your dashboard...</div>');
  try { await rpc('seller_me', { p_token: S.seller.token }); } catch (e) { S.seller = null; store.del('mdl_seller'); return sellerAuth('Please log in again.'); }
  sellerDash('listings');
}
function sellerAuth(msg) {
  render(`<div class="layout" style="grid-template-columns:1fr 1fr">
 <div class="panel"><h2 style="margin-top:0;color:var(--blue-d)">Seller / manufacturer login</h2>${msg ? `<div class="err">${esc(msg)}</div>` : ''}
 <form id="slf"><div class="field"><label>Email</label><input type="email" name="email" required></div><div class="field" style="margin-top:8px"><label>Password</label><input type="password" name="password" required></div><div id="sle"></div><button class="btn" style="width:100%;margin-top:10px">Log in</button></form></div>
 <div class="panel"><h2 style="margin-top:0;color:var(--blue-d)">Register as a seller</h2><p class="muted small">List unlimited devices. Free registration. No certification or approval is required. Buyers never see your contact details.</p>
 <form id="srf" class="formgrid"><div class="field full"><label>Company name *</label><input name="company" required></div>
 <div class="field"><label>Email *</label><input type="email" name="email" required></div><div class="field"><label>Phone *</label><input type="tel" name="phone" required></div>
 <div class="field full"><label>Company address *</label><textarea name="address" required style="min-height:70px" placeholder="Street, city, postal code, country"></textarea></div>
 <div class="field full"><label>Password * (min 8 characters)</label><input type="password" name="password" minlength="8" required></div>
 <div class="full" id="sre"></div><button class="btn red full">Create seller account</button></form></div></div>`);
  $('#slf').onsubmit = async e => { e.preventDefault(); const f = e.target; try { const r = await rpc('seller_login', { p_email: f.email.value, p_password: f.password.value }); S.seller = r; store.set('mdl_seller', r); sellerDash('listings'); } catch (er) { $('#sle').innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
  $('#srf').onsubmit = async e => { e.preventDefault(); const f = e.target; try { const r = await rpc('seller_register', { p_company: f.company.value, p_email: f.email.value, p_phone: f.phone.value, p_address: f.address.value, p_password: f.password.value }); S.seller = r; store.set('mdl_seller', r); toast('Account created'); sellerDash('listings'); } catch (er) { $('#sre').innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
}
async function sellerDash(tab, editing) {
  const tabs = `<div class="toolbar"><h1>${esc(S.seller.company)}</h1><button class="btn ghost sm" id="slo">Log out</button></div>
 <div class="tabs"><button data-t="listings" class="${tab === 'listings' ? 'on' : ''}">My listings</button><button data-t="form" class="${tab === 'form' ? 'on' : ''}">${editing ? 'Edit device' : 'Add device'}</button></div>`;
  render(tabs + '<div id="sbody"><div class="spinner">Loading...</div></div>');
  $('#slo').onclick = async () => { try { await rpc('seller_logout', { p_token: S.seller.token }); } catch (e) { } S.seller = null; store.del('mdl_seller'); sellerAuth(); };
  $$('.tabs [data-t]').forEach(b => b.onclick = () => sellerDash(b.dataset.t));
  const tk = S.seller.token;
  try {
    if (tab === 'listings') {
      const list = await rpc('seller_list_products', { p_token: tk });
      $('#sbody').innerHTML = list.length ? `<div class="tblwrap"><table class="tbl"><tr><th>Device</th><th>Price</th><th>Qty</th><th>Views</th><th>Status</th><th></th></tr>${list.map(p => `<tr><td><a href="#/p/${p.id}">${esc(p.title)}</a></td><td>${money(p.price, p.currency)}</td><td>${p.quantity}</td><td>${p.views}</td><td>${esc(p.status)}</td><td class="flex"><button class="btn ghost sm" data-e="${p.id}">Edit</button><button class="btn ghost sm" data-h="${p.id}" data-s="${p.status}">${p.status === 'active' ? 'Hide' : 'Show'}</button><button class="btn danger sm" data-d="${p.id}">Delete</button></td></tr>`).join('')}</table></div>` : '<div class="panel empty">No listings yet. Use "Add device" to post your first machine.</div>';
      $$('[data-e]').forEach(b => b.onclick = () => sellerDash('form', list.find(x => x.id === b.dataset.e)));
      $$('[data-h]').forEach(b => b.onclick = async () => { await rpc('seller_set_product_status', { p_token: tk, p_id: b.dataset.h, p_status: b.dataset.s === 'active' ? 'hidden' : 'active' }); sellerDash('listings'); });
      $$('[data-d]').forEach(b => b.onclick = async () => { if (confirm('Delete this listing permanently?')) { await rpc('seller_delete_product', { p_token: tk, p_id: b.dataset.d }); sellerDash('listings'); } });
    } else sellerForm(editing);
  } catch (e) { $('#sbody').innerHTML = `<div class="err">${esc(e.message)}</div>`; if (/log in/i.test(e.message)) { S.seller = null; store.del('mdl_seller'); sellerAuth('Session expired. Please log in again.'); } }
}
function compressImage(file) {
  return new Promise(res => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return res(null);
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const m = 1600, sc = Math.min(1, m / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => res(b), 'image/jpeg', .85); };
    img.onerror = () => { URL.revokeObjectURL(url); res(null); }; img.src = url;
  });
}
function videoDuration(file) {
  return new Promise(res => { const v = document.createElement('video'), u = URL.createObjectURL(file); v.preload = 'metadata'; v.onloadedmetadata = () => { URL.revokeObjectURL(u); res(v.duration); }; v.onerror = () => { URL.revokeObjectURL(u); res(NaN); }; v.src = u; });
}
async function upload(blob, ext, type) {
  const path = `${S.seller.upload_key}/${uuid()}.${ext}`;
  const r = await fetch(`${SB}/storage/v1/object/product-media/${path}`, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': type, 'x-upsert': 'false' }, body: blob });
  if (!r.ok) { let m = ''; try { m = (await r.json()).message; } catch (e) { } throw new Error('Upload failed. ' + (m || 'Check file type and size.')); }
  return `${SB}/storage/v1/object/public/product-media/${path}`;
}
function sellerForm(p) {
  p = p || {}; let images = (p.images || []).slice(); let video = p.video_url || null;
  const sel = (v, o) => o.map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${x}</option>`).join('');
  $('#sbody').innerHTML = `<form class="panel formgrid" id="pf"><div class="field full"><label>Device title *</label><input name="title" required maxlength="200" value="${esc(p.title)}"></div>
 <div class="field"><label>Category *</label><select name="category" required><option value="">Select...</option>${CATS.map(c => `<option value="${esc(c.slug)}" ${c.slug === p.category ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
 <div class="field"><label>Condition</label><select name="condition">${sel(p.condition || 'used', ['new', 'used', 'refurbished'])}</select></div>
 <div class="field"><label>Brand</label><input name="brand" value="${esc(p.brand)}"></div><div class="field"><label>Model</label><input name="model" value="${esc(p.model)}"></div>
 <div class="field"><label>Year</label><input name="year" type="number" min="1970" max="2100" value="${esc(p.year)}"></div><div class="field"><label>Price (USD) *</label><input name="price" type="number" min="0" step="0.01" required value="${esc(p.price)}"></div>
 <div class="field"><label>Quantity in stock</label><input name="quantity" type="number" min="0" value="${esc(p.quantity == null ? 1 : p.quantity)}"></div><div class="field"><label>Location (country)</label><input name="country" value="${esc(p.country || '')}"></div>
 <div class="field full"><label>Full description</label><textarea name="description" maxlength="6000">${esc(p.description)}</textarea></div>
 <div class="field full"><label>Photos (max ${MAX_IMAGES})</label><input type="file" id="imgs" accept="image/jpeg,image/png,image/webp" multiple><div class="thumbs" id="imgprev"></div><div class="hint">JPG, PNG or WebP. Images are resized automatically.</div></div>
 <div class="field full"><label>Short video (max ${MAX_VIDEO_SEC} seconds, ${MAX_VIDEO_MB} MB)</label><input type="file" id="vid" accept="video/mp4,video/webm,video/quicktime"><div id="vprev" class="hint"></div></div>
 <div class="full" id="pfe"></div><div class="full flex"><button class="btn red" id="pfb">${p.id ? 'Save changes' : 'Publish device'}</button></div></form>`;
  const prev = () => { $('#imgprev').innerHTML = images.map((u, i) => `<button type="button" data-rm="${i}" title="Remove"><img src="${esc(u.startsWith('blob:') || u.startsWith('http') ? u : '')}" alt=""></button>`).join(''); $$('#imgprev [data-rm]').forEach(b => b.onclick = () => { images.splice(+b.dataset.rm, 1); pending.splice(+b.dataset.rm, 1); prev(); }); $('#vprev').innerHTML = video ? (typeof video === 'string' ? 'Video attached. <a href="#" id="vrm">Remove</a>' : 'New video ready: ' + esc(video.name) + ' <a href="#" id="vrm">Remove</a>') : ''; const r = $('#vrm'); if (r) r.onclick = e => { e.preventDefault(); video = null; $('#vid').value = ''; prev(); }; };
  const pending = images.map(() => null); /* parallel array: null = existing URL, File = new */
  $('#imgs').onchange = async e => {
    for (const f of e.target.files) { if (images.length >= MAX_IMAGES) { toast('Maximum ' + MAX_IMAGES + ' photos'); break; } const b = await compressImage(f); if (!b) { toast('Unsupported image: ' + f.name); continue; } images.push(URL.createObjectURL(b)); pending.push(b); }
    e.target.value = ''; prev();
  };
  $('#vid').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > MAX_VIDEO_MB * 1048576) { toast('Video is larger than ' + MAX_VIDEO_MB + ' MB'); e.target.value = ''; return; }
    const d = await videoDuration(f); if (isNaN(d)) { toast('Could not read this video'); e.target.value = ''; return; }
    if (d > MAX_VIDEO_SEC + 0.5) { toast('Video is longer than ' + MAX_VIDEO_SEC + ' seconds'); e.target.value = ''; return; }
    video = f; prev();
  };
  prev();
  $('#pf').onsubmit = async e => {
    e.preventDefault(); const f = e.target, b = $('#pfb'); b.disabled = true; b.textContent = 'Uploading...'; $('#pfe').innerHTML = '';
    try {
      const urls = [];
      for (let i = 0; i < images.length; i++) urls.push(pending[i] ? await upload(pending[i], 'jpg', 'image/jpeg') : images[i]);
      let vurl = typeof video === 'string' ? video : null;
      if (video && typeof video !== 'string') { const ext = (video.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, ''); vurl = await upload(video, ext, video.type || 'video/mp4'); }
      const data = { title: f.title.value, category: f.category.value, condition: f.condition.value, brand: f.brand.value, model: f.model.value, year: f.year.value, price: f.price.value, quantity: f.quantity.value, country: f.country.value, description: f.description.value, images: urls, video_url: vurl };
      const r = await rpc('seller_save_product', { p_token: S.seller.token, p_id: p.id || null, p_data: data });
      toast('Device saved'); location.hash = '#/p/' + r.id;
    } catch (err) { $('#pfe').innerHTML = `<div class="err">${esc(err.message)}</div>`; b.disabled = false; b.textContent = p.id ? 'Save changes' : 'Publish device'; }
  };
}

/* ---------- admin ---------- */
function pageAdmin() {
  if (!S.admin) return adminLogin();
  adminDash('overview');
}
function adminLogin(msg) {
  $('#app').innerHTML = `<div class="wrap" style="max-width:420px;padding-top:60px"><div class="panel"><div style="text-align:center;margin-bottom:10px">${logoHTML()}</div><h2 style="color:var(--blue-d)">Administrator login</h2>${msg ? `<div class="err">${esc(msg)}</div>` : ''}
 <form id="alf"><div class="field"><label>Email</label><input type="email" name="email" required autocomplete="username"></div><div class="field" style="margin-top:8px"><label>Password</label><input type="password" name="password" required autocomplete="current-password"></div><div id="ale"></div><button class="btn red" style="width:100%;margin-top:10px">Log in</button></form><p class="small"><a href="#/">Back to website</a></p></div></div>`;
  $('#alf').onsubmit = async e => { e.preventDefault(); const f = e.target; try { const r = await rpc('admin_login', { p_email: f.email.value, p_password: f.password.value }); S.admin = r.token; sess.set('mdl_admin', r.token); adminDash('overview'); } catch (er) { $('#ale').innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
}
function csvCell(v) { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }
async function adminDash(tab) {
  const T = [['overview', 'Overview'], ['leads', 'Leads (registered)'], ['visitors', 'Anonymous visitors'], ['enq', 'Purchase requests'], ['messages', 'Messages'], ['sellers', 'Sellers'], ['products', 'Listings'], ['account', 'Account']];
  $('#app').innerHTML = `<div class="wrap" style="padding-top:14px"><div class="toolbar">${logoHTML()}<div class="flex"><span class="pill">Admin</span><a class="btn ghost sm" href="#/">Website</a><button class="btn danger sm" id="alo">Log out</button></div></div>
 <div class="tabs">${T.map(t => `<button data-t="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div><div id="abody"><div class="spinner">Loading...</div></div></div>`;
  $('#alo').onclick = async () => { try { await rpc('admin_logout', { p_token: S.admin }); } catch (e) { } S.admin = null; sess.del('mdl_admin'); adminLogin(); };
  $$('.tabs [data-t]').forEach(b => b.onclick = () => adminDash(b.dataset.t));
  rpc('admin_messages', { p_token: S.admin }).then(m => { const n = m.filter(x => x.status === 'new').length; const b = $('.tabs [data-t=messages]'); if (n && b) b.textContent = 'Messages (' + n + ' new)'; }).catch(() => { });
  const tk = S.admin, body = $('#abody');
  const pagesHTML = a => (a || []).length ? `<ul class="small" style="margin:6px 0;padding-left:18px">${a.map(p => `<li>${esc(p.label || p.path)} <span class="muted">${fdate(p.at)}</span></li>`).join('')}</ul>` : '<span class="muted small">No pages recorded</span>';
  const basketHTML = a => (a || []).length ? a.map(b => `${esc(b.title)} x${b.qty} (${money(b.price)})`).join('<br>') : '<span class="muted">empty</span>';
  try {
    if (tab === 'overview') {
      const s = await rpc('admin_stats', { p_token: tk }); const mx = Math.max(1, ...s.visits_by_day.map(d => d.visits));
      body.innerHTML = `<div class="stats">${[['Visitors', s.visitors], ['Registered leads', s.buyers], ['Purchase requests', s.enquiries], ['New requests', s.new_enquiries], ['Sellers', s.sellers], ['Listings', s.products], ['Page views today', s.visits_today], ['Visitors today', s.visitors_today]].map(x => `<div class="stat"><b>${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>
 <div class="panel"><b>Page views, last 14 days</b><div class="bars" style="margin-bottom:22px">${s.visits_by_day.map(d => `<div style="height:${Math.round(d.visits / mx * 100)}%" title="${d.visits} views"><small>${String(d.day).slice(5)}</small></div>`).join('') || '<span class="muted">No data yet</span>'}</div></div>
 <div class="layout" style="grid-template-columns:1fr 1fr;margin-top:14px"><div class="panel"><b>Top viewed devices</b><table class="tbl">${s.top_products.map(p => `<tr><td>${esc(p.title)}</td><td>${p.views}</td></tr>`).join('') || '<tr><td class="muted">No data</td></tr>'}</table></div>
 <div class="panel"><b>Top categories</b><table class="tbl">${s.top_categories.map(p => `<tr><td>${esc((CATMAP[p.category] || {}).name || p.category)}</td><td>${p.visits}</td></tr>`).join('') || '<tr><td class="muted">No data</td></tr>'}</table><br><b>Top searches</b><table class="tbl">${s.top_searches.map(p => `<tr><td>${esc(p.term)}</td><td>${p.count}</td></tr>`).join('') || '<tr><td class="muted">No data</td></tr>'}</table></div></div>`;
    } else if (tab === 'leads') {
      let rows = await rpc('admin_buyers', { p_token: tk, p_search: '' });
      const draw = list => {
        $('#ltbl').innerHTML = list.length ? `<table class="tbl"><tr><th>Registered</th><th>Email</th><th>Phone</th><th>Country</th><th>Name / address</th><th>Interests</th><th>Visits</th><th></th></tr>${list.map(b => `<tr><td>${fdate(b.created_at)}</td><td><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></td><td><a href="tel:${esc(b.phone)}">${esc(b.phone)}</a></td><td>${esc(b.country || '')}</td><td>${esc(b.name || '')}<br><span class="small muted">${esc(b.address || '')}</span></td><td class="small">${(b.interests || []).map(i => esc((CATMAP[i.category] || {}).name || i.category)).join(', ') || '-'}</td><td>${b.visits}</td><td><details><summary>Activity</summary><b class="small">Pages visited</b>${pagesHTML(b.pages)}<b class="small">Basket</b><div class="small">${basketHTML(b.basket)}</div><div class="small muted">Requests sent: ${b.enquiries}</div></details><button class="btn danger sm" data-del="${b.id}" style="margin-top:6px">Remove</button></td></tr>`).join('')}</table>` : '<div class="empty">No registered leads yet.</div>';
        $$('[data-del]').forEach(x => x.onclick = async () => { if (confirm('Remove this user and their data permanently?')) { await rpc('admin_delete_buyer', { p_token: tk, p_id: x.dataset.del }); toast('User removed'); adminDash('leads'); } });
      };
      body.innerHTML = `<div class="flex" style="margin-bottom:10px"><input id="lq" placeholder="Search email, phone or name" style="max-width:320px"><button class="btn ghost sm" id="lcsv">Export CSV</button></div><div class="tblwrap" id="ltbl"></div>`; draw(rows);
      $('#lq').oninput = async e => { rows = await rpc('admin_buyers', { p_token: tk, p_search: e.target.value }); draw(rows); };
      $('#lcsv').onclick = () => { const out = [['Registered', 'Email', 'Phone', 'Name', 'Address', 'Country', 'Visits', 'Interests', 'Basket'].map(csvCell).join(',')].concat(rows.map(b => [b.created_at, b.email, b.phone, b.name, b.address, b.country, b.visits, (b.interests || []).map(i => i.category).join('; '), (b.basket || []).map(x => x.title + ' x' + x.qty).join('; ')].map(csvCell).join(','))); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out.join('\n')], { type: 'text/csv' })); a.download = 'leads.csv'; a.click(); };
    } else if (tab === 'visitors') {
      const v = await rpc('admin_visitors', { p_token: tk, p_limit: 200 });
      body.innerHTML = `<p class="muted small">Visitors who browsed but have not registered yet (no contact details).</p>` + (v.length ? `<div class="tblwrap"><table class="tbl"><tr><th>Last seen</th><th>Views</th><th>Recent pages</th><th>Basket</th><th></th></tr>${v.map(x => `<tr><td>${fdate(x.last_seen)}</td><td>${x.visits}</td><td>${pagesHTML(x.pages)}</td><td class="small">${basketHTML(x.basket)}</td><td><button class="btn danger sm" data-vd="${esc(x.session_id)}">Delete</button></td></tr>`).join('')}</table></div>` : '<div class="empty">No anonymous visitors yet.</div>');
      $$('[data-vd]').forEach(x => x.onclick = async () => { await rpc('admin_delete_visitor', { p_token: tk, p_session: x.dataset.vd }); adminDash('visitors'); });
    } else if (tab === 'enq') {
      const e = await rpc('admin_enquiries', { p_token: tk });
      body.innerHTML = e.length ? `<div class="tblwrap"><table class="tbl"><tr><th>#</th><th>Date</th><th>Contact</th><th>Devices</th><th>Total</th><th>Status</th></tr>${e.map(x => `<tr><td>${x.id}</td><td>${fdate(x.created_at)}</td><td>${esc(x.name || '')}<br><a href="mailto:${esc(x.email)}">${esc(x.email)}</a><br><a href="tel:${esc(x.phone)}">${esc(x.phone)}</a><br><span class="small muted">${esc(x.address || '')}${x.country ? ', ' + esc(x.country) : ''}</span></td><td class="small">${(x.items || []).map(i => `${esc(i.title)} x${i.qty} (${esc(i.seller_name || '')})`).join('<br>')}</td><td>${money(x.total)}</td><td><select data-es="${x.id}">${['new', 'contacted', 'quoted', 'closed'].map(s => `<option ${s === x.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</table></div>` : '<div class="empty">No purchase requests yet.</div>';
      $$('[data-es]').forEach(s => s.onchange = async () => { await rpc('admin_set_enquiry', { p_token: tk, p_id: +s.dataset.es, p_status: s.value }); toast('Status updated'); });
    } else if (tab === 'messages') {
      const m = await rpc('admin_messages', { p_token: tk });
      body.innerHTML = m.length ? `<div class="tblwrap"><table class="tbl"><tr><th>Date</th><th>From</th><th>Message</th><th>Status</th><th></th></tr>${m.map(x => `<tr><td>${fdate(x.created_at)}</td><td><b>${esc(x.name)}</b><br><a href="mailto:${esc(x.email)}">${esc(x.email)}</a><br>${x.phone ? `<a href="tel:${esc(x.phone)}">${esc(x.phone)}</a><br>` : ''}<span class="small muted">${esc(x.address || '')}</span></td><td class="desc">${esc(x.message)}</td><td>${x.status === 'new' ? '<span class="pill new">new</span>' : 'read'}</td><td class="flex"><button class="btn ghost sm" data-mr="${x.id}" data-ms="${x.status}">${x.status === 'new' ? 'Mark read' : 'Mark new'}</button><button class="btn danger sm" data-md="${x.id}">Delete</button></td></tr>`).join('')}</table></div>` : '<div class="empty">No messages yet.</div>';
      $$('[data-mr]').forEach(b => b.onclick = async () => { await rpc('admin_set_message', { p_token: tk, p_id: +b.dataset.mr, p_status: b.dataset.ms === 'new' ? 'read' : 'new' }); adminDash('messages'); });
      $$('[data-md]').forEach(b => b.onclick = async () => { if (confirm('Delete this message?')) { await rpc('admin_delete_message', { p_token: tk, p_id: +b.dataset.md }); adminDash('messages'); } });
    } else if (tab === 'sellers') {
      const l = await rpc('admin_sellers', { p_token: tk });
      body.innerHTML = `<div class="tblwrap"><table class="tbl"><tr><th>Company</th><th>Contact</th><th>Address</th><th>Listings</th><th>Status</th><th></th></tr>${l.map(s => `<tr><td>${esc(s.company)} ${s.is_demo ? '<span class="pill">demo</span>' : ''} ${s.verified ? '<span class="pill new">verified</span>' : ''}</td><td><a href="mailto:${esc(s.email)}">${esc(s.email)}</a><br>${esc(s.phone || '')}</td><td>${esc(s.address || '')}</td><td>${s.products}</td><td>${esc(s.status)}</td><td class="flex"><button class="btn ghost sm" data-v="${s.id}" data-vv="${s.verified}">${s.verified ? 'Unverify' : 'Verify'}</button><button class="btn ghost sm" data-ss="${s.id}" data-st="${s.status}">${s.status === 'active' ? 'Suspend' : 'Reactivate'}</button><button class="btn danger sm" data-sd="${s.id}">Remove</button></td></tr>`).join('')}</table></div>`;
      $$('[data-v]').forEach(b => b.onclick = async () => { await rpc('admin_set_seller_verified', { p_token: tk, p_id: b.dataset.v, p_verified: b.dataset.vv !== 'true' }); adminDash('sellers'); });
      $$('[data-ss]').forEach(b => b.onclick = async () => { await rpc('admin_set_seller_status', { p_token: tk, p_id: b.dataset.ss, p_status: b.dataset.st === 'active' ? 'suspended' : 'active' }); adminDash('sellers'); });
      $$('[data-sd]').forEach(b => b.onclick = async () => { if (confirm('Remove this seller and all their listings permanently?')) { await rpc('admin_delete_seller', { p_token: tk, p_id: b.dataset.sd }); adminDash('sellers'); } });
    } else if (tab === 'products') {
      const l = await rpc('admin_products', { p_token: tk });
      body.innerHTML = `<div class="tblwrap"><table class="tbl"><tr><th>Device</th><th>Seller</th><th>Category</th><th>Price</th><th>Views</th><th>Status</th><th></th></tr>${l.map(p => `<tr><td><a href="#/p/${p.id}">${esc(p.title)}</a></td><td>${esc(p.seller_name || '')}</td><td>${esc(p.category || '')}</td><td>${money(p.price, p.currency)}</td><td>${p.views}</td><td>${esc(p.status)}</td><td class="flex"><button class="btn ghost sm" data-ph="${p.id}" data-ps="${p.status}">${p.status === 'active' ? 'Hide' : 'Show'}</button><button class="btn danger sm" data-pd="${p.id}">Delete</button></td></tr>`).join('')}</table></div>`;
      $$('[data-ph]').forEach(b => b.onclick = async () => { await rpc('admin_set_product_status', { p_token: tk, p_id: b.dataset.ph, p_status: b.dataset.ps === 'active' ? 'hidden' : 'active' }); adminDash('products'); });
      $$('[data-pd]').forEach(b => b.onclick = async () => { if (confirm('Delete this listing permanently?')) { await rpc('admin_delete_product', { p_token: tk, p_id: b.dataset.pd }); adminDash('products'); } });
    } else {
      body.innerHTML = `<div class="panel" style="max-width:420px"><h3 style="margin-top:0">Change admin password</h3><form id="cpf"><div class="field"><label>Current password</label><input type="password" name="o" required></div><div class="field" style="margin-top:8px"><label>New password (min 10 characters)</label><input type="password" name="n" minlength="10" required></div><div id="cpe"></div><button class="btn red" style="margin-top:10px">Change password</button></form></div>`;
      $('#cpf').onsubmit = async e => { e.preventDefault(); const f = e.target; try { await rpc('admin_change_password', { p_token: tk, p_old: f.o.value, p_new: f.n.value }); $('#cpe').innerHTML = '<div class="ok">Password changed.</div>'; f.reset(); } catch (er) { $('#cpe').innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
    }
  } catch (e) {
    if (/Not authorized/i.test(e.message)) { S.admin = null; sess.del('mdl_admin'); adminLogin('Session expired. Please log in again.'); }
    else body.innerHTML = `<div class="err">${esc(e.message)}</div>`;
  }
}

/* ---------- router ---------- */
function route() {
  window.scrollTo(0, 0);
  const h = location.hash.replace(/^#\/?/, ''); const [a, ...rest] = h.split('/'); const arg = decodeURIComponent(rest.join('/'));
  if (a === 'admin') return pageAdmin();
  if (a === 'cat') return pageList('cat', arg);
  if (a === 'search') return pageList('search', arg);
  if (a === 'p') return pageProduct(arg);
  if (a === 'basket') return pageBasket();
  if (a === 'sell') return pageSell();
  if (a === 'page') return pageStatic(arg);
  return pageHome();
}
async function boot() {
  try { CATS = await get('categories?select=id,slug,name,icon,sort&order=sort.asc'); } catch (e) { CATS = []; }
  CATS.forEach(c => CATMAP[c.slug] = c);
  window.addEventListener('hashchange', route);
  route();
}
boot();
