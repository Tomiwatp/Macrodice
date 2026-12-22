'use strict';
/* MACRODICE: DummyJSON catalogue, filters, cart, wishlist and Paystack checkout */
const CFG = Object.assign({ PAYSTACK_PUBLIC_KEY: '', USD_TO_NGN: 1500, VERIFY_URL: '' }, window.MACRODICE_CONFIG || {});
const API = 'https://dummyjson.com', PER = 12, FREE = 100, SHIP = 4.99, EXPRESS = 9.99;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = usd => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(usd * CFG.USD_TO_NGN);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
let hid = 0;
const heart = () => { const id = 'hc' + (++hid); return `<svg class="hsvg" width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><defs><clipPath id="${id}"><path d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.8-8 10.4-8 10.4z"/></clipPath></defs><g clip-path="url(#${id})"><g class="lq"><path class="wv" d="M-24 4q6-4 12 0t12 0 12 0 12 0 12 0 12 0 12 0V30H-24z"/></g></g><path d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.8-8 10.4-8 10.4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`; };
const DEPTS = [
  { k: 'phones', n: 'Phones & Tablets', c: ['smartphones', 'tablets', 'mobile-accessories'] },
  { k: 'computing', n: 'Computing', c: ['laptops'] },
  { k: 'fashion', n: 'Fashion', c: ['mens-shirts', 'mens-shoes', 'tops', 'womens-dresses', 'womens-shoes', 'womens-bags', 'womens-jewellery', 'sunglasses'] },
  { k: 'watches', n: 'Watches', c: ['mens-watches', 'womens-watches'] },
  { k: 'beauty', n: 'Health & Beauty', c: ['beauty', 'fragrances', 'skin-care'] },
  { k: 'home', n: 'Home & Kitchen', c: ['furniture', 'home-decoration', 'kitchen-accessories'] },
  { k: 'grocery', n: 'Groceries', c: ['groceries'] },
  { k: 'sports', n: 'Sports & Auto', c: ['sports-accessories', 'motorcycle', 'vehicle'] }];
const D = Object.fromEntries(DEPTS.map(d => [d.k, d]));
const PRICES = [['Any price', 0, 1e12], ['Under $25', 0, 25], ['$25 – $100', 25, 100], ['$100 – $500', 100, 500], ['Over $500', 500, 1e12]];
const S = { all: [], q: '', dept: '', cat: '', price: 0, min: 0, sort: '', page: 1, view: 'g', cache: {}, cart: read('md_cart', {}), wish: read('md_wish', {}) };

async function api(path) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(API + path, { signal: ctl.signal });
    if (!r.ok) throw new Error('Request failed (' + r.status + ')');
    return await r.json();
  } catch (e) { throw new Error(e.name === 'AbortError' ? 'The request timed out' : e.message); } finally { clearTimeout(t); }
}
function toast(msg) { $('#toastB').textContent = msg; bootstrap.Toast.getOrCreateInstance($('#toast'), { delay: 2400 }).show(); }
const wasP = p => (p.discountPercentage > 1 ? p.price / (1 - p.discountPercentage / 100) : 0);
const stars = r => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));
const stockCls = p => (p.stock === 0 ? 'out' : p.stock < 10 ? 'low' : '');
const stockTxt = p => (p.stock === 0 ? 'Out of stock' : p.stock < 10 ? 'Only ' + p.stock + ' left' : 'In stock');
const inDept = k => S.all.filter(p => D[k].c.includes(p.category));

/* ---------- Cards ---------- */
function card(p) {
  const was = wasP(p), off = Math.round(p.discountPercentage || 0);
  return `<div class="col"><article class="pc" data-open="${p.id}" tabindex="0" aria-label="${esc(p.title)}">
  <div class="pi"><img src="${p.thumbnail}" alt="${esc(p.title)}" loading="lazy" onload="this.classList.add('ld')"><button class="heart ${S.wish[p.id] ? 'on' : ''}" data-wish="${p.id}" aria-label="Save ${esc(p.title)}">${heart()}</button></div>
  <div class="pb"><small class="cg">${esc(p.category.replace(/-/g, ' '))}</small><h3>${esc(p.title)}</h3>
  <div class="rt"><i>★</i>${(p.rating || 0).toFixed(1)}<span class="stk ${stockCls(p)}">${stockTxt(p)}</span></div>
  <div class="prr"><div class="pr"><b>${money(p.price)}</b>${was ? `<div class="od"><s>${money(was)}</s>${off >= 5 ? `<u>-${off}%</u>` : ''}</div>` : ''}</div><button class="add" data-add="${p.id}" aria-label="Add ${esc(p.title)} to cart" ${p.stock ? '' : 'disabled'}>+</button></div>
  <div class="sl2"><span>${esc(p.brand || 'MACRODICE')}</span><span>30-day returns</span></div></div></article></div>`;
}

/* ---------- Load and build ---------- */
async function boot() {
  $('#state').innerHTML = ''; $('#grid').innerHTML = '<div class="col"><div class="pc skc"><div class="pi"></div><div class="pb"><div class="sk l1"></div><div class="sk l2"></div><div class="sk l3"></div></div></div></div>'.repeat(6);
  try {
    const d = await api('/products?limit=0&select=title,price,thumbnail,category,rating,discountPercentage,stock,brand');
    S.all = d.products; S.all.forEach(p => { S.cache[p.id] = p; });
    build(); render();
  } catch (e) {
    $('#grid').innerHTML = ''; $('#count').textContent = '';
    $('#state').innerHTML = `<div class="msg"><h3>We couldn’t load products</h3><p class="text-muted">${esc(e.message)}. Check your connection and try again.</p><button class="btn btn-y" id="retry">Try again</button></div>`;
  }
}
function build() {
  const dBtn = (d, cls = 'dl') => `<button class="${cls}" data-dept="${d.k}">${d.n}</button>`;
  $('#dnav').innerHTML = '<button data-dept="" class="on">All</button>' + DEPTS.map(d => `<button data-dept="${d.k}">${d.n}</button>`).join('');
  $('#ss').innerHTML = '<option value="">All departments</option>' + DEPTS.map(d => `<option value="${d.k}">${d.n}</option>`).join('');
  $('#fPrice').innerHTML = PRICES.map((p, i) => `<button class="fo" data-fprice="${i}">${i ? p[0].replace(/\$(\d+)/g, (_, n) => money(+n)) : p[0]}</button>`).join('');
  $('#fRate').innerHTML = [[0, 'Any rating'], [4, '★★★★☆ & up'], [3, '★★★☆☆ & up']].map(r => `<button class="fo" data-frate="${r[0]}">${r[1]}</button>`).join('');
  const best = (k, key) => [...inDept(k)].sort((a, b) => b[key] - a[key])[0];
  $('#stage').innerHTML = [...S.all].sort((a, b) => b.rating - a.rating).slice(0, 3).map(p => `<div class="fc"><img src="${p.thumbnail}" alt=""><b>${esc(p.title)}</b><small>${money(p.price)}</small></div>`).join('');
  const mq = DEPTS.map(d => `<span>${d.n}</span>`).join(''); $('#marq').innerHTML = mq + mq;
  $('#flashRow').innerHTML = [...S.all].sort((a, b) => b.discountPercentage - a.discountPercentage).slice(0, 12).map(card).join('');
  $('#pickRow').innerHTML = [...S.all].sort((a, b) => b.rating - a.rating).slice(0, 12).map(card).join('');
  $('#tiles').innerHTML = DEPTS.map(d => { const p = best(d.k, 'rating'); return `<div class="col"><button class="tile" data-dept="${d.k}"><div>${p ? `<img src="${p.thumbnail}" alt="">` : ''}</div>${d.n}</button></div>`; }).join('');
  $$('[data-free]').forEach(e => { e.textContent = money(FREE); });
  $('#fd').innerHTML = `<option value="0">Standard (3–5 days)</option><option value="${EXPRESS}">Express (1–2 days) +${money(EXPRESS)}</option>`;
  const hasKey = !!CFG.PAYSTACK_PUBLIC_KEY;
  $('#fy').innerHTML = `<option value="">Choose…</option><option value="pod">Pay on delivery</option><option value="online">Pay online: cards, bank transfer, USSD${hasKey ? '' : ' (demo)'}</option>`;
}

/* ---------- Filtering, sorting, pagination ---------- */
function filtered() {
  const q = S.q.toLowerCase(), lo = PRICES[S.price][1], hi = PRICES[S.price][2];
  const l = S.all.filter(p => (!q || (p.title + ' ' + (p.brand || '') + ' ' + p.category.replace(/-/g, ' ')).toLowerCase().includes(q))
    && (!S.dept || D[S.dept].c.includes(p.category)) && (!S.cat || p.category === S.cat) && p.price >= lo && p.price < hi && p.rating >= S.min);
  if (S.sort) { const [k, o] = S.sort.split(':'); l.sort((a, b) => (typeof a[k] === 'string' ? a[k].localeCompare(b[k]) : a[k] - b[k]) * (o === 'desc' ? -1 : 1)); }
  return l;
}
function render() {
  const list = filtered(), pages = Math.max(1, Math.ceil(list.length / PER)); S.page = Math.min(S.page, pages);
  const from = (S.page - 1) * PER, slice = list.slice(from, from + PER), grid = $('#grid');
  grid.className = 'row row-cols-2 row-cols-md-3 g-3' + (S.view === 'l' ? ' lv' : '');
  $('#state').innerHTML = slice.length ? '' : '<div class="msg"><h3>No products match</h3><p class="text-muted">Try a different search or loosen your filters.</p><button class="btn btn-y" id="clear2">Clear all filters</button></div>';
  grid.innerHTML = slice.map(card).join(''); $$('#grid>.col').forEach((c, i) => c.style.setProperty('--i', i));
  $('#count').textContent = list.length ? `Showing ${from + 1}–${from + slice.length} of ${list.length} products` : '0 products';
  $$('#dnav button').forEach(b => b.classList.toggle('on', b.dataset.dept === S.dept));
  $$('#fDept').length && ($('#fDept').innerHTML = '<button class="fo ' + (S.dept ? '' : 'on') + '" data-dept="">All departments</button>' + DEPTS.map(d => `<button class="fo ${S.dept === d.k ? 'on' : ''}" data-dept="${d.k}" data-stay>${d.n}</button>`).join(''));
  $$('#fPrice .fo').forEach((b, i) => b.classList.toggle('on', i === S.price));
  $$('#fRate .fo').forEach(b => b.classList.toggle('on', +b.dataset.frate === S.min));
  $('#subs').innerHTML = S.dept ? `<button data-sub="" class="${S.cat ? '' : 'on'}">All ${esc(D[S.dept].n)}</button>` + D[S.dept].c.map(c => `<button data-sub="${c}" class="${S.cat === c ? 'on' : ''}">${c.replace(/-/g, ' ')}</button>`).join('') : '';
  $('#ss').value = S.dept;
  let h = ''; if (pages > 1) {
    const nums = []; for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - S.page) <= 1) nums.push(i);
    h = `<li class="page-item ${S.page === 1 ? 'disabled' : ''}"><button class="page-link" data-page="${S.page - 1}">Previous</button></li>`;
    nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) h += '<li class="page-item disabled"><span class="page-link">…</span></li>'; h += `<li class="page-item ${n === S.page ? 'active' : ''}"><button class="page-link" data-page="${n}">${n}</button></li>`; });
    h += `<li class="page-item ${S.page === pages ? 'disabled' : ''}"><button class="page-link" data-page="${S.page + 1}">Next</button></li>`;
  }
  $('#pager').innerHTML = h; glideNav();
}
const toCatalogue = () => $('#catalogue').scrollIntoView({ behavior: 'smooth' });
function setDept(k, cat = '', scroll = true) { S.dept = k; S.cat = cat; S.page = 1; render(); if (scroll) toCatalogue(); }
function clearAll() { Object.assign(S, { q: '', dept: '', cat: '', price: 0, min: 0, sort: '', page: 1 }); $('#q').value = ''; $('#sortL').textContent = SORTS['']; render(); }

/* ---------- Product modal ---------- */
async function openProduct(id) {
  const body = $('#pmB'); body.innerHTML = '<div class="row g-4"><div class="col-md-6"><div class="pi m-0" style="aspect-ratio:1;border-radius:18px"></div></div><div class="col-md-6"><div class="skc"><div class="sk l1"></div><div class="sk l2" style="height:26px"></div><div class="sk l3"></div><div class="sk l2"></div></div></div></div>';
  bootstrap.Modal.getOrCreateInstance($('#pm')).show();
  try {
    const p = await api('/products/' + id); S.cache[p.id] = { ...S.cache[p.id], ...p };
    const was = wasP(p), imgs = p.images && p.images.length ? p.images : [p.thumbnail];
    body.innerHTML = `<div class="row g-4 fadein"><div class="col-md-6"><div class="pd-img"><img id="mainImg" class="w-100" src="${imgs[0]}" alt="${esc(p.title)}"></div><div class="thumbs">${imgs.map((s, i) => `<img src="${s}" alt="Photo ${i + 1}" data-img="${s}" class="${i ? '' : 'on'}">`).join('')}</div></div>
    <div class="col-md-6"><span class="badge text-bg-warning text-capitalize">${esc(p.category.replace(/-/g, ' '))}</span><h3 class="h2 fw-bold mt-2">${esc(p.title)}</h3><p class="text-muted mb-2">${p.brand ? 'Brand: ' + esc(p.brand) + ' · ' : ''}<span class="stars">${stars(p.rating || 0)}<small>${(p.rating || 0).toFixed(1)}</small></span></p>
    <div class="d-flex align-items-baseline gap-2 mb-2"><span class="h2 fw-black m-0">${money(p.price)}</span>${was ? `<s class="text-muted">${money(was)}</s><span class="off position-static">-${Math.round(p.discountPercentage)}%</span>` : ''}</div>
    <div class="stk ${stockCls(p)} mb-3">${stockTxt(p)}</div><p>${esc(p.description)}</p><p class="small text-muted">${esc(p.shippingInformation || '')} ${p.returnPolicy ? '· ' + esc(p.returnPolicy) : ''}</p>
    <div class="d-flex flex-wrap align-items-center gap-3 my-3"><div class="qty"><button data-pq="-1" aria-label="Decrease">−</button><b id="pq">1</b><button data-pq="1" aria-label="Increase">+</button></div><button class="btn btn-y" data-addq="${p.id}" ${p.stock ? '' : 'disabled'}>Add to cart</button><button class="btn btn-outline-dark" data-wish="${p.id}">Save</button></div>
    ${(p.reviews || []).slice(0, 3).map(r => `<div class="rev mb-2"><b>${esc(r.reviewerName)}</b> · ★ ${r.rating}<br>${esc(r.comment)}</div>`).join('')}</div></div>`;
  } catch (e) { body.innerHTML = `<div class="msg"><h3>Couldn’t load this product</h3><p class="text-muted">${esc(e.message)}</p><button class="btn btn-y" data-open="${id}">Try again</button></div>`; }
}

/* ---------- Cart ---------- */
const items = () => Object.values(S.cart);
const subtotal = () => items().reduce((s, i) => s + i.price * i.qty, 0);
const shipping = () => (subtotal() === 0 || subtotal() >= FREE ? 0 : SHIP);
function saveCart() { write('md_cart', S.cart); renderCart(); }
function addToCart(id, qty = 1) {
  const p = S.cache[id] || (S.wish[id] && { ...S.wish[id], stock: 99 }); if (!p || !p.stock) return;
  const cur = S.cart[id] ? S.cart[id].qty : 0;
  S.cart[id] = { id: p.id, title: p.title, price: p.price, thumbnail: p.thumbnail, qty: Math.min(cur + qty, p.stock) };
  saveCart(); toast('Added to cart'); const b = $('#cartBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
}
function renderCart() {
  const list = items(); $('#cartN').textContent = list.reduce((n, i) => n + i.qty, 0); $('#cartT').textContent = money(subtotal());
  const b = $('#cartB');
  if (!list.length) { b.innerHTML = '<div class="msg my-auto"><h3>Your cart is empty</h3><p class="text-muted">Add something you love and it will show up here.</p><button class="btn btn-y" data-bs-dismiss="offcanvas">Start shopping</button></div>'; return; }
  b.innerHTML = list.map(i => `<div class="ci"><img src="${i.thumbnail}" alt=""><div class="flex-grow-1"><b class="small">${esc(i.title)}</b><div class="text-muted small">${money(i.price)} each</div><div class="qty mt-1"><button data-cq="${i.id}" data-d="-1" aria-label="Decrease quantity">−</button><b>${i.qty}</b><button data-cq="${i.id}" data-d="1" aria-label="Increase quantity">+</button></div></div><div class="text-end"><b>${money(i.price * i.qty)}</b><br><button class="btn btn-link btn-sm text-danger p-0" data-rm="${i.id}">Remove</button></div></div>`).join('')
    + `<div class="sumbox mt-auto"><div><span>Subtotal</span><span>${money(subtotal())}</span></div><div><span>Shipping</span><span>${shipping() ? money(shipping()) : 'Free'}</span></div><div class="t"><span>Total</span><span>${money(subtotal() + shipping())}</span></div></div><button class="btn btn-y w-100 mt-3 mag" data-checkout>Proceed to checkout</button><button class="hold mt-2" data-hold aria-label="Hold to clear cart"><span class="hf"></span><span class="ht">Hold to clear cart</span></button>`;
}
function toggleWish(id) {
  const p = S.cache[id] || S.wish[id]; if (!p) return;
  if (S.wish[id]) { delete S.wish[id]; toast('Removed from saved items'); } else { S.wish[id] = { id: p.id, title: p.title, price: p.price, thumbnail: p.thumbnail }; toast('Saved for later'); }
  write('md_wish', S.wish); $$(`.heart[data-wish="${id}"]`).forEach(h => { h.classList.toggle('on', !!S.wish[id]); h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); }); renderWish();
}
function renderWish() {
  const list = Object.values(S.wish); $('#wishN').textContent = list.length;
  $('#wishB').innerHTML = list.length ? list.map(i => `<div class="ci"><img src="${i.thumbnail}" alt=""><div class="flex-grow-1"><b class="small">${esc(i.title)}</b><div class="text-muted small">${money(i.price)}</div></div><div class="d-grid gap-1"><button class="btn btn-y btn-sm" data-add="${i.id}">Add</button><button class="btn btn-link btn-sm text-danger p-0" data-wish="${i.id}">Remove</button></div></div>`).join('') : '<div class="msg"><h3>Nothing saved yet</h3><p class="text-muted mb-0">Tap the heart on any product.</p></div>';
}

/* ---------- Checkout and payments ---------- */
const cfErr = m => { const e = $('#cfErr'); e.textContent = m || ''; e.classList.toggle('d-none', !m); };
function busy(on) { const b = $('#pay'); b.disabled = on; b.classList.remove('done'); b.classList.toggle('prog', on); b.innerHTML = on ? '<span class="pf"></span><span class="pt">Processing…</span>' : 'Place order'; }
function renderSummary() {
  const ex = +$('#fd').value;
  $('#cs').innerHTML = items().map(i => `<div><span>${esc(i.title)} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></div>`).join('') + `<div><span>Shipping</span><span>${money(shipping() + ex)}</span></div><div class="t"><span>Total</span><span>${money(subtotal() + shipping() + ex)}</span></div>`;
}
function startCheckout() {
  if (!items().length) return; cfErr(''); busy(false);
  bootstrap.Offcanvas.getInstance($('#cartC'))?.hide(); renderSummary(); bootstrap.Modal.getOrCreateInstance($('#cm')).show();
}
function finish(o, how, ref) {
  const b = $('#pay'); b.classList.add('done'); b.innerHTML = '<span class="pt">✓ Order placed</span>';
  setTimeout(() => finish2(o, how, ref), 650);
}
function finish2(o, how, ref) {
  $('#omB').innerHTML = `Thank you, <b>${esc(o.name)}</b>. Order <b>${esc(o.ref)}</b> for <b>${money(o.total)}</b> is confirmed (${esc(how)}).${ref ? ' Payment reference: <b>' + esc(ref) + '</b>.' : ''} A summary will be sent to <b>${esc(o.email)}</b>.`;
  S.cart = {}; saveCart(); const f = $('#cf'); f.reset(); f.classList.remove('was-validated'); busy(false);
  bootstrap.Modal.getInstance($('#cm'))?.hide(); bootstrap.Modal.getOrCreateInstance($('#om')).show();
}
function fail(msg) { busy(false); cfErr(msg); }
async function verify(o, reference) {
  if (!CFG.VERIFY_URL) return finish(o, 'online payment, verify on your server before shipping', reference);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(CFG.VERIFY_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reference, amount: Math.round(o.total * CFG.USD_TO_NGN * 100) }), signal: ctl.signal });
    const d = await r.json();
    if (r.ok && d.status === 'success') finish(o, 'paid online', reference); else fail('We could not confirm your payment. Reference: ' + reference);
  } catch { fail('Verification failed. Please do not pay again. Contact support with reference ' + reference); } finally { clearTimeout(t); }
}
function payOnline(o) {
  if (!CFG.PAYSTACK_PUBLIC_KEY) { toast('Demo mode: add a Paystack public key in js/config.js for real payments'); return setTimeout(() => finish(o, 'online payment, demo mode'), 900); }
  if (typeof PaystackPop === 'undefined') return fail('The payment service could not load. Check your connection and try again.');
  try {
    PaystackPop.setup({
      key: CFG.PAYSTACK_PUBLIC_KEY, email: o.email, amount: Math.round(o.total * CFG.USD_TO_NGN * 100), currency: 'NGN', ref: o.ref,
      channels: ['card', 'bank', 'ussd', 'bank_transfer', 'qr', 'mobile_money'],
      metadata: { custom_fields: [{ display_name: 'Customer', variable_name: 'customer', value: o.name }, { display_name: 'Phone', variable_name: 'phone', value: o.phone }] },
      callback: function (res) { verify(o, res.reference); },
      onClose: function () { fail('Payment window closed. Your cart is saved. Try again when ready.'); }
    }).openIframe();
  } catch (e) { fail('Could not start payment: ' + e.message); }
}
$('#fd').addEventListener('change', renderSummary);
$('#cf').addEventListener('submit', e => {
  e.preventDefault(); const f = e.target; f.classList.add('was-validated'); cfErr('');
  if (!f.checkValidity()) { f.querySelector(':invalid')?.focus(); return; }
  if ($('#pay').disabled) return; // block double submits
  busy(true);
  const o = { ref: 'MD-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(), name: $('#fn').value.trim(), email: $('#fe').value.trim(), phone: $('#fp').value.trim(), total: subtotal() + shipping() + +$('#fd').value };
  if ($('#fy').value === 'online') payOnline(o); else setTimeout(() => finish(o, 'pay on delivery'), 900);
});

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const t = e.target, g = a => t.closest(`[${a}]`); let el;
  if ((el = g('data-wish'))) { e.stopPropagation(); toggleWish(+el.dataset.wish); }
  else if ((el = g('data-add'))) { e.stopPropagation(); addToCart(+el.dataset.add); }
  else if ((el = g('data-addq'))) addToCart(+el.dataset.addq, +$('#pq').textContent);
  else if ((el = g('data-pq'))) $('#pq').textContent = Math.max(1, +$('#pq').textContent + +el.dataset.pq);
  else if ((el = g('data-img'))) { $('#mainImg').src = el.dataset.img; $$('.thumbs img').forEach(i => i.classList.toggle('on', i === el)); }
  else if ((el = g('data-open'))) openProduct(+el.dataset.open);
  else if ((el = g('data-sub'))) setDept(S.dept, el.dataset.sub, false);
  else if ((el = g('data-dept'))) { setDept(el.dataset.dept, '', !el.hasAttribute('data-stay')); if (el.closest('.carousel,.side,.tile')) toCatalogue(); }
  else if ((el = g('data-fprice'))) { S.price = +el.dataset.fprice; S.page = 1; render(); }
  else if ((el = g('data-frate'))) { S.min = +el.dataset.frate; S.page = 1; render(); }
  else if ((el = g('data-page'))) { S.page = +el.dataset.page; render(); toCatalogue(); }
  else if ((el = g('data-view'))) { S.view = el.dataset.view; $$('[data-view]').forEach(b => b.classList.toggle('on', b === el)); squash($('#viewTg')); render(); }
  else if ((el = g('data-sort'))) { S.sort = el.dataset.sort; $('#sortL').textContent = SORTS[S.sort] || SORTS['']; S.page = 1; render(); }
  else if ((el = g('data-cq'))) { const i = S.cart[el.dataset.cq], p = S.cache[i.id]; i.qty += +el.dataset.d; if (i.qty < 1) delete S.cart[i.id]; else if (p && p.stock && i.qty > p.stock) i.qty = p.stock; saveCart(); }
  else if ((el = g('data-rm'))) { delete S.cart[el.dataset.rm]; saveCart(); toast('Item removed'); }
  else if (g('data-checkout')) startCheckout();
  else if (t.id === 'retry') boot();
  else if (t.id === 'clear' || t.id === 'clear2') clearAll();
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.pc')) openProduct(+e.target.dataset.open); });
let timer; $('#q').addEventListener('input', e => { clearTimeout(timer); timer = setTimeout(() => { S.q = e.target.value.trim(); S.page = 1; render(); }, 300); });
$('#ss').addEventListener('change', e => { S.dept = e.target.value; S.cat = ''; S.page = 1; render(); });
$('#sf').addEventListener('submit', e => { e.preventDefault(); S.q = $('#q').value.trim(); S.page = 1; render(); toCatalogue(); });
$('#nf').addEventListener('submit', e => { e.preventDefault(); const i = $('#ne'); if (i.value && i.checkValidity()) { toast('Thanks! Check your inbox for 10% off.'); i.value = ''; $('#nm').textContent = ''; } else $('#nm').textContent = 'Please enter a valid email address.'; });

/* ---------- Countdown, reveal ---------- */
function tick() {
  const n = new Date(), end = new Date(n); end.setHours(23, 59, 59, 999);
  const s = Math.max(0, Math.floor((end - n) / 1000)), p = v => String(v).padStart(2, '0');
  $('#h').textContent = p(Math.floor(s / 3600)); $('#m').textContent = p(Math.floor(s % 3600 / 60)); $('#s').textContent = p(s % 60);
}
tick(); setInterval(tick, 1000);
const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('s'); io.unobserve(x.target); } }), { threshold: .1 });
$$('.rv').forEach(e => io.observe(e));


/* ===== High-craft interactions ===== */
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const SORTS = { '': 'Recommended', 'price:asc': 'Price: low to high', 'price:desc': 'Price: high to low', 'rating:desc': 'Top rated', 'discountPercentage:desc': 'Biggest discount', 'title:asc': 'Name: A to Z' };

/* 1. Toggle squash: the grid/list thumb stretches as it travels, then settles */
function squash(tg) { tg.dataset.v = S.view; tg.classList.remove('sq'); void tg.offsetWidth; tg.classList.add('sq'); }

/* 2. Hold to confirm: hold the button (or hold Space/Enter) to clear the cart */
let hold = null;
const holdStart = b => { if (hold) return; b.classList.add('holding'); hold = { b, t: setTimeout(() => { b.classList.add('done'); hold = null; S.cart = {}; saveCart(); toast('Cart cleared'); }, 900) }; };
const holdEnd = () => { if (!hold) return; clearTimeout(hold.t); hold.b.classList.remove('holding'); hold = null; };
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (b) holdStart(b); });
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, holdEnd));
document.addEventListener('pointerout', e => { if (hold && !hold.b.contains(e.relatedTarget)) holdEnd(); });
document.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && e.target.matches('[data-hold]') && !e.repeat) { e.preventDefault(); holdStart(e.target); } });
document.addEventListener('keyup', e => { if (e.target.matches('[data-hold]')) holdEnd(); });

/* 3. Magnetic buttons pull toward the cursor */
if (fine && !calm) {
  let raf = 0;
  document.addEventListener('pointermove', e => {
    if (raf) return; raf = requestAnimationFrame(() => {
      raf = 0;
      $$('.mag').forEach(m => {
        const r = m.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        if (Math.hypot(dx, dy) < r.width / 2 + 60) { m.style.transform = `translate(${dx * .3}px, ${dy * .4}px)`; m.classList.add('pull'); }
        else if (m.classList.contains('pull')) { m.style.transform = ''; m.classList.remove('pull'); }
      });
    });
  });
}

/* 4. Tap pill glide: one yellow pill slides between tabs (mobile bar and department nav) */
const bn = $('.bn');
function glide(a) { if (!a) return; $$('a', bn).forEach(x => x.classList.toggle('on', x === a)); requestAnimationFrame(() => { const g = $('.gl', bn); g.style.width = a.offsetWidth + 'px'; g.style.transform = `translateX(${a.offsetLeft}px)`; }); }
bn.addEventListener('click', e => { const a = e.target.closest('a'); if (a && !a.hasAttribute('data-bs-toggle')) glide(a); });
addEventListener('load', () => glide($('a.on', bn))); addEventListener('resize', () => glide($('a.on', bn)));
const spy = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) glide($$('a', bn)[x.target.dataset.tab]); }), { rootMargin: '-45% 0px -45% 0px' });
[['.hero2', 0], ['#catalogue', 1], ['#flash', 2]].forEach(([s, i]) => { const el = $(s); if (el) { el.dataset.tab = i; spy.observe(el); } });
function glideNav() {
  const nav = $('#dnav'), a = $('#dnav button.on'); if (!nav || !a) return;
  let g = $('#dg'); if (!g) { g = document.createElement('i'); g.id = 'dg'; g.className = 'dg'; nav.prepend(g); }
  g.style.width = a.offsetWidth + 'px'; g.style.transform = `translateX(${a.offsetLeft}px)`;
}

/* 6/7. Origin-aware sort menu: scales out from the button it came from */
const sortM = $('#sortM'), sortB = $('#sortB');
sortM.innerHTML = Object.entries(SORTS).map(([v, l]) => `<button role="menuitem" data-sv="${v}">${l}</button>`).join('');
function sortOpen(o) {
  if (o) { sortM.hidden = false; const b = sortB.getBoundingClientRect(), m = sortM.getBoundingClientRect(); sortM.style.transformOrigin = `${b.left + b.width / 2 - m.left}px 0`; requestAnimationFrame(() => sortM.classList.add('show')); }
  else { sortM.classList.remove('show'); setTimeout(() => { if (!sortM.classList.contains('show')) sortM.hidden = true; }, 200); }
  sortB.setAttribute('aria-expanded', o);
}
sortB.addEventListener('click', () => sortOpen(!sortM.classList.contains('show')));
sortM.addEventListener('click', e => { const b = e.target.closest('[data-sv]'); if (b) { S.sort = b.dataset.sv; S.page = 1; $('#sortL').textContent = SORTS[S.sort]; sortOpen(false); render(); } });
document.addEventListener('click', e => { if (sortM.classList.contains('show') && !e.target.closest('.sortw')) sortOpen(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { sortOpen(false); setSearch(false); } });

/* 8. Search expand: collapses to an icon on phones and opens into a full bar */
const sf = $('#sf'), small = () => matchMedia('(max-width:575px)').matches;
function setSearch(o) { sf.classList.toggle('open', o); $('#hd').classList.toggle('searching', o); }
$('.sbtn', sf).addEventListener('pointerdown', e => { if (small()) e.preventDefault(); });
$('.sbtn', sf).addEventListener('click', e => { if (small() && !sf.classList.contains('open')) { e.preventDefault(); setSearch(true); $('#q').focus(); } });
$('#q').addEventListener('blur', () => { if (small() && !$('#q').value) setSearch(false); });

/* 9. Velocity tilt: cards lean with pointer speed on desktop and with scroll speed on touch */
if (fine && !calm) {
  document.addEventListener('pointermove', e => {
    const c = e.target.closest('.pc'); if (!c) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5, v = Math.min(1, Math.hypot(e.movementX, e.movementY) / 30);
    c.style.transform = `perspective(700px) rotateY(${x * 10 * (.4 + v)}deg) rotateX(${-y * 10 * (.4 + v)}deg) translateY(-4px)`;
  });
  document.addEventListener('pointerout', e => { const c = e.target.closest && e.target.closest('.pc'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
}
if (!calm) {
  let ly = scrollY, v = 0, run = false;
  const loop = () => { const d = scrollY - ly; ly = scrollY; v += (Math.max(-1, Math.min(1, d / 40)) - v) * .15; document.documentElement.style.setProperty('--v', v.toFixed(3)); if (Math.abs(v) > .01 || d) requestAnimationFrame(loop); else { run = false; document.documentElement.style.setProperty('--v', 0); } };
  addEventListener('scroll', () => { if (!run) { run = true; requestAnimationFrame(loop); } }, { passive: true });
}

renderCart(); renderWish(); boot();
