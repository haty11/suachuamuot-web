/* Mướt Mườn Mượt · suachuamuot.com — dữ liệu sống từ Google Sheet, giỏ hàng, đặt hàng, VietQR */
(function () {
  'use strict';
  var API = (window.MMM_CONFIG || {}).api || '';
  var D = window.MMM_D;                     // dữ liệu mặc định lúc dựng trang (thay ngay bằng dữ liệu Sheet)
  var GEO = window.MMM_GEO || { WARDS: [], STREETS: [], ALIASES: [] };
  var PAGE = document.body.dataset.page || '';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  /* Mỗi vị nhận ra bằng "Mã vị" cố định (cột E tab Menu & giá) – tên, mô tả đọc từ Sheet nên đổi tên không lệch */
  var FL = { 'khong-duong': '#FFFFFF', 'it-duong': '#F4E8DA', 'earl-grey': '#E4DEEA', 'me-den': '#E4E0DC', 'nhan-say': '#EEDDC0', 'dau-say': '#F5D3D8' };
  var ALIAS = { 'original không đường': 'khong-duong', 'mộc': 'khong-duong', 'original ít đường': 'it-duong', 'mộc ít ngọt': 'it-duong', 'trà earl grey': 'earl-grey', 'trà earl grey anh quốc': 'earl-grey', 'trà bá tước': 'earl-grey', 'mè đen': 'me-den', 'nhãn sấy': 'nhan-say', 'dâu sấy': 'dau-say' };
  function slugify(t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function normD(d) { (d.vi || []).forEach(function (v) { v.ma = v.ma || ALIAS[String(v.ten).toLowerCase()] || slugify(v.ten); }); Object.keys(d.gia || {}).forEach(function (c) { var g = d.gia[c]; if (g && g[110] == null && g[100] != null) g[110] = g[100]; }); return d; }
  /** mã vị từ mã hoặc tên (tên mới trong Sheet, tên cũ trong giỏ đã lưu) */
  function maOf(x) {
    x = String(x || ''); var v = (D.vi || []).filter(function (y) { return y.ma === x || y.ten === x; })[0];
    return v ? v.ma : ALIAS[x.toLowerCase()] || (FL[x] ? x : slugify(x));
  }
  function fl(x) { var m = maOf(x), v = viOf(m) || {}, t = v.ten || x; return { slug: m, ngan: t, full: t, bg: FL[m] || '#F4E8DA' }; }
  function img(x) { var m = maOf(x); return FL[m] ? '/img/' + m + '.webp' : '/logo.webp'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ'; }
  function k(n) { return Math.round(n / 1000) + 'k'; }
  function ls(key, v) { try { if (v === undefined) { var x = localStorage.getItem(key); return x ? JSON.parse(x) : null; } if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch (e) { return null; } }
  function set(sel, v, root) { $$('[data-o="' + sel + '"]', root).forEach(function (e) { e.textContent = v; }); }
  function track(ev, p) { try { if (window.gtag) gtag('event', ev, p || {}); } catch (e) {} }
  function say(msg) {
    var l = $('#sr-live'); if (!l) { l = document.createElement('div'); l.id = 'sr-live'; l.className = 'sr'; l.setAttribute('aria-live', 'polite'); document.body.appendChild(l); }
    clearTimeout(l._h); l._h = setTimeout(function () { l.textContent = msg; }, 250);
  }
  function toast(msg, sk) {
    var t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = (sk ? '<img class="stk" src="/img/stk/' + sk + '.webp" alt="" width="40" height="40">' : '') + '<span></span>'; t.lastChild.textContent = msg; t.style.opacity = '1'; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(function () { t.style.opacity = '0'; }, 2400);
  }

  /* ---------- giá ---------- */
  var COTS = ['Thanh trùng', 'A2'], S1 = 110, SIZES = [S1, 250, 450];
  function viOf(x) { var m = maOf(x); return D.vi.filter(function (v) { return v.ma === m; })[0]; }
  function isMix(ten) { var v = viOf(ten); return !v || v.nhom !== 'Original'; }
  function unit(ten, cot, size) { if (+size === 100) size = S1; return ((D.gia[cot] || {})[size] || 0) + (isMix(ten) ? D.mix : 0); }
  /* ---------- khuyến mại (Sheet › Cài đặt › KM · …): tự tắt sau ngày kết thúc ---------- */
  function today() { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); }
  function kmOn() { var k = D.km; if (!k || !k.den) return false; var d = today(); return (!k.tu || d >= k.tu) && d <= k.den; }
  function kmFs() { return kmOn() && D.km.fsKm > 0 ? D.km.fsKm : 0; }
  function kmQ() { return kmOn() && D.km.quaTu > 0 ? D.km.quaTu : 0; }
  function kmSize() { return (D.km && D.km.quaSize) || S1; }
  function kmDen() { var p = String(D.km.den).split('-'); return +p[2] + '/' + +p[1]; }
  function was(n) { return '<s class="was">' + fmt(n) + '</s>'; }
  function quaSel() { var q = ls('mmm-qua') || {}, ok = vis().filter(function (v) { return !off(v.ma); }), v = ok.filter(function (x) { return x.ma === maOf(q.vi); })[0] || ok[0]; return { vi: v ? v.ma : '', cot: q.cot === 'A2' ? 'A2' : 'Thanh trùng' }; }
  function quaRow(cls, sel, extra) { return '<div class="' + cls + ' qrow"><div class="th"><img src="' + img(sel.vi) + '" alt="" loading="lazy"></div><div><b>🎁 Quà ' + esc(D.km.ten.toLowerCase()) + '</b><small>1 hũ ' + kmSize() + 'g · ' + esc(fl(sel.vi).ngan) + ' · ' + esc(sel.cot) + '</small>' + (extra || '') + '</div><b class="pos">0đ</b></div>'; }
  function quaPick(sel) {
    return '<div class="qpick"><p class="qp-h">Chọn vị cho hũ quà ' + kmSize() + 'g</p><div class="qp-v">' + vis().filter(function (v) { return !off(v.ma); }).map(function (v) { var on = v.ma === sel.vi; return '<button type="button" class="qv' + (on ? ' on' : '') + '" data-qv="' + esc(v.ma) + '" aria-pressed="' + on + '"><img src="' + img(v.ma) + '" alt="" width="36" height="36" loading="lazy"><span>' + esc(v.ten) + '</span></button>'; }).join('') +
      '</div><div class="seg qp-c" role="group" aria-label="Cốt sữa hũ quà">' + COTS.map(function (c) { var on = c === sel.cot; return '<button type="button" class="' + (on ? 'on' : '') + '" data-qc="' + c + '" aria-pressed="' + on + '">Cốt ' + (c === 'A2' ? 'A2' : 'thanh trùng') + '</button>'; }).join('') + '</div></div>';
  }
  function cbKey(t) { t = String(t || '').toLowerCase(); return /thử/.test(t) ? 'thu' : /đủ/.test(t) ? 'du' : /kho[eẻ]|khỏe/.test(t) ? 'khoe' : t; }
  function cb(ten) { return D.combos.filter(function (c) { return cbKey(c.ten) === cbKey(ten); })[0] || {}; }
  function vis() { return D.vi.filter(function (v) { return v.ban && !v.an; }); }
  /* Tạm hết: Đang bán = Không/Hết → vẫn hiện nhưng không mua được; Ẩn → giấu khỏi web */
  function off(x) { var v = viOf(x); return !v || v.ban === false; }
  function duOff() { return D.vi.filter(function (v) { return !v.an && v.ban === false; }).map(function (v) { return v.ten; }); }
  function itemOff(it) {
    if (it.t !== 'combo') return off(it.vi) ? [fl(it.vi).ngan] : [];
    if (/đủ/i.test(it.combo)) return duOff();
    return (it.vis || []).concat((it.hu || []).map(function (h) { return h.vi; })).filter(off).map(function (x) { return fl(x).ngan; });
  }
  /** giá 1 món trong giỏ: {le (tổng giá lẻ), gia (thực trả), free} */
  function priceItem(it) {
    var le = 0, gia, c;
    if (it.t !== 'combo') { le = unit(it.vi, it.cot, it.size); return { le: le * it.sl, gia: le * it.sl, free: false }; }
    c = cb(it.combo);
    if (/thử/i.test(it.combo)) { (it.vis || []).forEach(function (v) { le += unit(v, it.cot, S1); }); gia = it.cot === 'A2' ? c.giaA2 : c.giaTT; }
    else if (/đủ/i.test(it.combo)) { D.vi.filter(function (v) { return !v.an; }).forEach(function (v) { le += unit(v.ma, it.cot, S1); }); gia = it.cot === 'A2' ? c.giaA2 : c.giaTT; }
    else { (it.hu || []).forEach(function (h) { le += unit(h.vi, h.cot, h.size); }); gia = le - (c.giam || 0); }
    return { le: le * it.sl, gia: Math.min(le, gia) * it.sl, free: !!c.freeship };
  }

  /* ---------- giỏ hàng ---------- */
  function cart() { var c = ls('mmm-cart') || []; c.forEach(function (it) { if (+it.size === 100) it.size = S1; (it.hu || []).forEach(function (h) { if (+h.size === 100) h.size = S1; }); }); return c; }   // hũ 100g cũ → 110g
  function saveCart(c) { ls('mmm-cart', c); badge(); }
  function key(it) { return JSON.stringify([it.t, it.vi && maOf(it.vi), it.cot, it.size, it.note || '', it.combo, (it.vis || []).map(maOf), (it.hu || []).map(function (h) { return [maOf(h.vi), h.cot, h.size]; })]); }
  function addCart(it) {
    var o = itemOff(it); if (o.length) { toast('Vị ' + o.join(', ') + ' đang tạm hết, bạn chọn vị khác nhé'); return false; }
    var c = cart(), same = c.filter(function (x) { return key(x) === key(it); })[0];
    if (same) same.sl += it.sl; else c.push(it);
    saveCart(c);
    var p = priceItem(it); track('add_to_cart', { currency: 'VND', value: p.gia, items: [{ item_name: it.vi || it.combo, quantity: it.sl }] });
    return true;
  }
  function totals(c) {
    var t = { le: 0, hang: 0, free: false, hu: 0 };
    (c || cart()).forEach(function (it) { var p = priceItem(it); t.le += p.le; t.hang += p.gia; t.free = t.free || p.free; t.hu += it.t === 'combo' ? it.sl * (/đủ/i.test(it.combo) ? vis().length : /thử/i.test(it.combo) ? 3 : 2) : it.sl; });
    t.giam = t.le - t.hang; return t;
  }
  function badge() { var n = totals().hu; $$('[data-o="cartn"]').forEach(function (e) { e.textContent = n; }); }
  function itemTitle(it) {
    if (it.t !== 'combo') return fl(it.vi).ngan;
    return 'Combo ' + it.combo;
  }
  function itemMeta(it) {
    if (it.t !== 'combo') return it.cot + ' · ' + it.size + 'g · ' + fmt(unit(it.vi, it.cot, it.size)) + '/hũ';
    if (/đủ/i.test(it.combo)) return it.cot + ' · 6 hũ ' + S1 + 'g, đủ 6 vị';
    if (/thử/i.test(it.combo)) return it.cot + ' · ' + S1 + 'g: ' + (it.vis || []).map(function (v) { return fl(v).ngan; }).join(', ');
    return (it.hu || []).map(function (h) { return h.size + 'g ' + fl(h.vi).ngan + ' (' + (h.cot === 'A2' ? 'A2' : h.cot.toLowerCase()) + ')'; }).join(' + ');
  }
  function itemImg(it) { return img(it.vi || (it.vis && it.vis[0]) || (it.hu && it.hu[0].vi) || 'it-duong'); }

  /* ---------- tải dữ liệu Sheet ---------- */
  var applyFns = [];
  function onData(fn) { applyFns.push(fn); fn(); }
  function apply() { applyFns.forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); badge(); }
  normD(D);
  (function loadLive() {
    var c = ls('mmm-data');
    if (c && c.d && c.d.vi && Date.now() - c.t < 6 * 3600e3) D = normD(c.d);
    if (!API) return;
    if (c && Date.now() - c.t < 120e3) return;
    fetch(API + '?action=data').then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) return; delete j.ok; delete j.now; D = normD(j); ls('mmm-data', { t: Date.now(), d: j }); apply(); analytics();
    }).catch(function () {});
  })();

  /* ---------- đo lường (GA4 / Clarity theo mã trong Sheet) ---------- */
  var anDone = false;
  function analytics() {
    if (anDone) return; anDone = true;
    if (D.ga4 && /^G-/.test(D.ga4)) { var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + D.ga4; document.head.appendChild(s); window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', D.ga4); }
    if (D.clarity) { (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i; y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(window, document, 'clarity', 'script', D.clarity); }
  }
  if (D.ga4 || D.clarity) analytics();

  /* ---------- đầu trang ---------- */
  var mb = $('.menu-btn'), dr = $('#drawer');
  if (mb && dr) {
    var dw = $('.dw', dr), y0 = 0;
    var shut = function (back) { if (dr.hidden) return; dr.classList.remove('on'); document.documentElement.classList.remove('dw-lock'); mb.setAttribute('aria-expanded', 'false'); setTimeout(function () { dr.hidden = true; }, 220); if (back !== false) mb.focus(); };
    mb.addEventListener('click', function () {
      var t = totals(); set('cartsum', t.hu ? t.hu + ' hũ · ' + fmt(t.hang) : 'Chưa có hũ nào');
      dr.hidden = false; void dr.offsetWidth; dr.classList.add('on'); document.documentElement.classList.add('dw-lock'); mb.setAttribute('aria-expanded', 'true');
      var x = $('.dw-x', dr); if (x) x.focus();
      var s = $('.dw-stk', dr); if (s) { s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); }
    });
    dr.addEventListener('click', function (e) { if (e.target === dr || e.target.closest('[data-dwclose]')) shut(); else if (e.target.closest('a')) shut(false); });
    document.addEventListener('keydown', function (e) {
      if (dr.hidden) return;
      if (e.key === 'Escape') { shut(); return; }
      if (e.key === 'Tab') { var f = $$('a,button', dw), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    // vuốt sang trái để đóng
    dw.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientX; }, { passive: true });
    dw.addEventListener('touchend', function (e) { if (y0 - e.changedTouches[0].clientX > 70) shut(false); }, { passive: true });
  }
  var ut = new URLSearchParams(location.search).get('utm_source'); if (ut) ls('mmm-utm', ut);

  /* ---------- tên, mô tả, thành phần… đọc thẳng từ Sheet (ô có data-vt="mã|trường") ---------- */
  onData(function () {
    $$('[data-vt]').forEach(function (e) { var p = e.dataset.vt.split('|'), v = viOf(p[0]); if (v && v[p[1]]) e.textContent = v[p[1]]; });
    $$('[data-valt]').forEach(function (e) { var v = viOf(e.dataset.valt); if (v) e.alt = 'Sữa chua Hy Lạp vị ' + v.ten; });
    var pm = document.body.dataset.ma, pv = pm && viOf(pm); if (pv) document.title = 'Sữa chua Hy Lạp vị ' + pv.ten + ' | Mướt Mườn Mượt';
    $$('[data-from]').forEach(function (e) {
      var card = e.closest('.vcard'), m = e.dataset.from, v = viOf(m), h = off(m); if (!card) return;
      card.hidden = !!(v && v.an); card.classList.toggle('het', h);
      var im = $('.img', card), bd = $('.hetb', card); if (h && !bd && im) { bd = document.createElement('span'); bd.className = 'hetb'; bd.textContent = 'Tạm hết'; im.appendChild(bd); } else if (!h && bd) bd.remove();
      $$('[data-quick]', card).forEach(function (b) { b.disabled = h; });
      $$('[data-choose]', card).forEach(function (b) { b.disabled = h; b.textContent = h ? 'Tạm hết' : 'Chọn hũ'; });
    });
    $$('[data-pick^="vi:"]').forEach(function (b) { var m = b.dataset.pick.slice(3), v = viOf(m), h = off(m); b.hidden = !!(v && v.an); b.disabled = h; b.classList.toggle('het', h); b.title = h ? 'Tạm hết' : ''; });
  });

  /* ---------- giá trên thẻ vị, bảng giá ---------- */
  onData(function () {
    $$('[data-from]').forEach(function (e) { var t = e.dataset.from; e.textContent = fmt(unit(t, 'Thanh trùng', S1)); });
    $$('[data-pt]').forEach(function (tb) {
      var mode = tb.dataset.pt; // 'cot:Thanh trùng' → Original|Mix ; 'vi:Trà Earl Grey' → Thanh trùng|A2
      $$('tbody tr', tb).forEach(function (tr) {
        var size = +tr.dataset.size, td = $$('td', tr);
        if (mode.indexOf('cot:') === 0) { var cot = mode.slice(4); td[1].textContent = fmt(D.gia[cot][size]); td[2].textContent = fmt(D.gia[cot][size] + D.mix); }
        else { var v = mode.slice(3); td[1].textContent = fmt(unit(v, 'Thanh trùng', size)); td[2].textContent = fmt(unit(v, 'A2', size)); }
      });
    });
    set('mix', k(D.mix)); set('phi', fmt(D.ship.phi)); set('free', fmt(D.ship.free)); set('bk', D.ship.bk + 'km');
  });
  onData(function () {
    var on = kmOn(); $$('[data-km]').forEach(function (e) { e.hidden = (e.dataset.km === 'on') !== on; });
    if (!on) return;
    set('kmten', D.km.ten); set('kmfs2', kmFs()); set('kmqk', k(kmQ()));
    $$('[data-o="kmtop"]').forEach(function (e) { e.innerHTML = '🎁 ' + esc(D.km.ten) + ' đến ' + kmDen() + ': ' + (kmFs() ? '<b>Free ship trong ' + kmFs() + 'km</b>' : '') + (kmFs() && kmQ() ? ' · ' : '') + (kmQ() ? '<b>Tặng 1 hũ ' + kmSize() + 'g</b> cho đơn từ ' + k(kmQ()) : ''); });
    set('kmfs', kmFs() + 'km'); set('kmden', kmDen()); set('kmq', fmt(kmQ())); set('kmsize', kmSize() + 'g');
  });

  /* ---------- nút nổi ưu đãi mở bán ---------- */
  var kmEl = $('[data-kmd]');
  if (kmEl) {
    var km0 = $('[data-kmd-mini]'), kmSh = $('[data-kmd-sheet]'), kLast = null, kY = scrollY, kDown = false;
    var kMin = function () { try { return sessionStorage.getItem('mmm-kmd') === '0'; } catch (x) { return false; } };
    var kSync = function () {
      var on = kmOn(), mini = kMin(), sb = $('.stickybuy'), bb = $('[data-bbar]');
      var lift = sb && getComputedStyle(sb).display !== 'none' ? sb.offsetHeight + 10 : 0;
      document.documentElement.style.setProperty('--kmd-b', lift + 'px');
      var away = kDown || !!(bb && !bb.classList.contains('off')) || document.body.classList.contains('gl-open');
      kmEl.hidden = !on || mini; km0.hidden = !on || !mini;
      kmEl.classList.toggle('away', away); km0.classList.toggle('away', away);
    };
    var kDraw = function () {
      var t = totals(), Q = kmQ(), pg = $('[data-o="kmdprog"]');
      if (pg) { pg.hidden = !t.hu || !Q; if (t.hu && Q) { set('kmdpt', t.hang >= Q ? 'Giỏ đã đủ ' + k(Q) + ': bạn được tặng 1 hũ ' + kmSize() + 'g 🎉' : 'Giỏ đang có ' + fmt(t.hang) + ' · thêm ' + fmt(Q - t.hang) + ' nữa là được tặng hũ'); $('[data-o="kmdbar"]').style.width = Math.min(100, t.hang / Q * 100) + '%'; } }
      var cb = $('[data-o="kmdcart"]'); if (cb) cb.hidden = !t.hu;
    };
    var kOpen = function (from) { kLast = from; kDraw(); kmSh.hidden = false; void kmSh.offsetWidth; kmSh.classList.add('on'); document.documentElement.classList.add('dw-lock'); var c = $('[data-kmd-close]', kmSh); if (c) c.focus(); track('km_open'); };
    var kShut = function () { kmSh.classList.remove('on'); document.documentElement.classList.remove('dw-lock'); setTimeout(function () { kmSh.hidden = true; }, 220); if (kLast) kLast.focus(); };
    kmEl.addEventListener('click', function (e) {
      if (e.target.closest('[data-kmd-x]')) { try { sessionStorage.setItem('mmm-kmd', '0'); } catch (x) {} kSync(); km0.focus(); return; }
      if (e.target.closest('[data-kmd-open]')) kOpen(e.target.closest('button'));
    });
    km0.addEventListener('click', function () { kOpen(km0); });
    kmSh.addEventListener('click', function (e) { if (e.target === kmSh || e.target.closest('[data-kmd-close]')) kShut(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !kmSh.hidden) kShut(); });
    onData(kSync); addEventListener('resize', kSync);
    var kTick = false; addEventListener('scroll', function () { if (kTick) return; kTick = true; requestAnimationFrame(function () { kTick = false; var y = scrollY, d = y - kY; if (Math.abs(d) > 8) { kDown = d > 0 && y > 240 && innerWidth < 901; kY = y; } kSync(); }); }, { passive: true });
    document.addEventListener('focusin', kSync); document.addEventListener('click', function () { setTimeout(kSync, 0); });
    setTimeout(function () { kmEl.classList.add('in'); }, 900);
  }

  /* ---------- bộ chọn hũ (trang chủ + trang vị) ---------- */
  $$('[data-calc]').forEach(function (root) {
    var st = { vi: root.dataset.vi || 'earl-grey', cot: 'Thanh trùng', size: 250, sl: 1 };
    var pre = ls('mmm-pick'); if (pre && !root.dataset.fixed) { st.vi = pre.vi || st.vi; }
    function draw() {
      st.vi = maOf(st.vi); if (!viOf(st.vi) || (off(st.vi) && !root.dataset.fixed)) st.vi = (vis().filter(function (v) { return v.ma === 'earl-grey'; })[0] || vis()[0] || D.vi[0]).ma;
      var hh = off(st.vi), hm = $('.hetmsg', root);
      if (root.dataset.fixed) {
        if (hh && !hm) { hm = document.createElement('p'); hm.className = 'hetmsg'; var pk = $('.pick', root); if (pk) pk.parentNode.insertBefore(hm, pk); }
        if (hm) { hm.hidden = !hh; hm.innerHTML = 'Vị này <b>tạm hết</b>, shop đang làm mẻ mới. Bạn xem <a href="/#vi">vị khác</a> hoặc nhắn Zalo để đặt trước nhé.'; }
        $$('[data-add-ext],[data-add]').forEach(function (b) { b.disabled = hh; });
        var gm = $('.gal .main'), gb = gm && $('.hetb', gm); if (gm) { gm.style.position = 'relative'; if (hh && !gb) { gb = document.createElement('span'); gb.className = 'hetb'; gb.textContent = 'Tạm hết'; gm.appendChild(gb); } else if (!hh && gb) gb.remove(); gm.classList.toggle('het', hh); }
      }
      var u = unit(st.vi, st.cot, st.size), tot = u * st.sl, f = fl(st.vi);
      $$('[data-pick]', root).forEach(function (b) { var p = b.dataset.pick.split(':'), on = p[0] === 'vi' ? maOf(p[1]) === st.vi : String(st[p[0]]) === p[1]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      SIZES.forEach(function (s) { set('p' + s, fmt(unit(st.vi, st.cot, s)), root); });
      set('a2add', '+' + k(D.gia.A2[st.size] - D.gia['Thanh trùng'][st.size]), root);
      set('a2p', fmt(unit(st.vi, 'A2', st.size)), root);
      set('name', f.full || st.vi, root); set('vname', f.ngan, root);
      set('meta', st.cot + ' · ' + st.size + 'g · ' + st.sl + ' hũ', root);
      set('unit', fmt(u), root); set('total', fmt(tot), root); set('qty', st.sl, root);
      set('formula', st.sl > 1 ? fmt(u) + ' / hũ × ' + st.sl : '/ hũ', root);
      $$('[data-o="btn"]', root).forEach(function (b) { b.textContent = hh ? 'Tạm hết' : 'Thêm vào giỏ · ' + fmt(tot); });
      $$('[data-o="btn"]').forEach(function (b) { if (!root.contains(b) && root.dataset.fixed) b.textContent = hh ? 'Tạm hết' : 'Thêm vào giỏ · ' + fmt(tot); });
      $$('[data-add-ext]').forEach(function (b) { if (root.dataset.fixed) b.textContent = hh ? 'Tạm hết' : 'Thêm vào giỏ'; });
      if (root.dataset.fixed) { var sb = $('.stickybuy'); if (sb) { set('meta', st.cot + ' · ' + st.size + 'g · ' + st.sl + ' hũ', sb); set('total', fmt(tot), sb); } }
      $$('[data-fimg]', root).forEach(function (e) { e.src = img(st.vi); e.alt = 'Sữa chua Hy Lạp vị ' + (f.full || f.ngan); });
      var Q = kmQ(), goal = Q || D.ship.free, gl = Q ? 'được tặng 1 hũ ' + kmSize() : 'freeship', gd = Q ? 'được tặng 1 hũ ' + kmSize() + ' + freeship ' + D.ship.bk + 'km' : 'được freeship ' + D.ship.bk + 'km';
      var t = totals(), after = t.hang + tot, need = goal - after, da = t.hang && (Q ? t.hang >= Q : (t.free || t.hang >= D.ship.free));
      if (da) need = 0;
      set('fsmsg', da ? 'Giỏ đã ' + gd : t.hang ? (need > 0 ? 'Giỏ đang có ' + fmt(t.hang) + ' · thêm hũ này còn ' + fmt(need) + ' nữa là ' + gl : 'Giỏ đang có ' + fmt(t.hang) + ' · thêm hũ này là ' + gd) : (need > 0 ? 'Thêm hũ này, đơn còn ' + fmt(need) + ' nữa là ' + gl : 'Riêng hũ này đã ' + gd), root);
      $$('[data-o="fsstk"]', root).forEach(function (e) { e.hidden = need > 0; });
      var b1 = $('[data-o="fsbar1"]', root), b2 = $('[data-o="fsbar2"]', root);
      if (b1) { var a = Math.min(100, t.hang / goal * 100); b1.style.width = a + '%'; b2.style.width = Math.min(100 - a, tot / goal * 100) + '%'; }
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pick) { var p = b.dataset.pick.split(':'); st[p[0]] = p[0] === 'size' ? +p[1] : p[1]; draw(); speak(); return; }
      if (b.dataset.qty) { st.sl = Math.max(1, Math.min(30, st.sl + +b.dataset.qty)); draw(); speak(); return; }
      if (b.dataset.note) { var ta = $('[data-note-in]', root); if (ta && ta.value.indexOf(b.dataset.note) < 0) ta.value = (ta.value.trim() ? ta.value.trim().replace(/[,.]$/, '') + ', ' : '') + b.dataset.note; return; }
      if (b.dataset.add !== undefined) { add(); }
    });
    function speak() { var f = fl(st.vi), u = unit(st.vi, st.cot, st.size); say((f.full || f.ngan) + ', cốt ' + (st.cot === 'A2' ? 'A2' : st.cot.toLowerCase()) + ', ' + st.size + 'g, ' + st.sl + ' hũ. Tạm tính ' + fmt(u * st.sl)); }
    function add() {
      var ta = $('[data-note-in]', root);
      if (!addCart({ t: 'le', vi: st.vi, cot: st.cot, size: st.size, sl: st.sl, note: ta ? ta.value.trim().slice(0, 150) : '' })) return;
      toast('Đã thêm ' + st.sl + ' hũ ' + fl(st.vi).ngan + ' vào giỏ', '03-ngon-cai'); if (ta) ta.value = ''; st.sl = 1; draw();
    }
    if (root.dataset.fixed) $$('[data-add-ext]').forEach(function (b) { b.addEventListener('click', add); });
    root._set = function (vi) { st.vi = vi; draw(); };
    onData(draw);
  });
  // thẻ vị trên trang chủ: "Chọn hũ" đưa xuống bộ chọn
  $$('[data-choose]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var c = $('[data-calc]:not([data-fixed])'); if (!c) return; e.preventDefault();
      c._set(a.dataset.choose); ls('mmm-pick', { vi: a.dataset.choose }); var t = $('#tu-chon'); if (t) t.scrollIntoView({ behavior: 'smooth' });
    });
  });
  $$('[data-quick]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); picker(b.dataset.quick, b); }); });

  /* ---------- bảng chọn nhanh (điện thoại): bấm + → chọn cốt, dung tích, số lượng → thêm vào giỏ ---------- */
  var PS = null;
  function picker(ma, from) {
    if (off(ma)) { toast(fl(ma).ngan + ' đang tạm hết, bạn chọn vị khác nhé'); return; }
    if (!PS) {
      var el = document.createElement('div'); el.className = 'psheet'; el.hidden = true;
      el.innerHTML = '<div class="ps" role="dialog" aria-modal="true" aria-labelledby="ps-t"><div class="ps-grab" aria-hidden="true"></div>' +
        '<div class="ps-hd"><img class="ps-img" alt="" width="64" height="64"><div><h3 id="ps-t" data-o="ps-name"></h3><p class="note" data-o="ps-mo"></p></div><button type="button" class="ps-x" data-psx aria-label="Đóng">×</button></div>' +
        '<p class="ps-lbl">Cốt sữa</p><div class="g2">' + COTS.map(function (c) { return '<button type="button" class="opt" data-ps="cot:' + c + '"><b>' + (c === 'A2' ? 'Cốt A2' : 'Cốt thanh trùng') + '</b><small data-o="ps-c-' + (c === 'A2' ? 'a2' : 'tt') + '"></small></button>'; }).join('') + '</div>' +
        '<p class="ps-lbl">Dung tích</p><div class="g3">' + SIZES.map(function (z) { return '<button type="button" class="opt" data-ps="size:' + z + '"><b>' + z + 'g</b><small data-o="ps-p' + z + '"></small></button>'; }).join('') + '</div>' +
        '<div class="ps-ft"><div class="qty"><button type="button" data-psq="-1" aria-label="Giảm số lượng">−</button><span data-o="ps-sl">1</span><button type="button" data-psq="1" aria-label="Tăng số lượng">+</button></div>' +
        '<button type="button" class="btn btn-p" data-psadd>Thêm vào giỏ</button></div></div>';
      document.body.appendChild(el);
      PS = { el: el, st: null, from: null };
      var shut = function () { el.classList.remove('on'); document.documentElement.classList.remove('dw-lock'); setTimeout(function () { el.hidden = true; }, 200); if (PS.from) try { PS.from.focus(); } catch (x) {} };
      PS.shut = shut;
      el.addEventListener('click', function (e) {
        var t = e.target; if (t === el || t.closest('[data-psx]')) { shut(); return; }
        var b = t.closest('button'); if (!b) return; var s = PS.st;
        if (b.dataset.ps) { var p = b.dataset.ps.split(':'); s[p[0]] = p[0] === 'size' ? +p[1] : p[1]; draw(); return; }
        if (b.dataset.psq) { s.sl = Math.max(1, Math.min(30, s.sl + +b.dataset.psq)); draw(); return; }
        if (b.dataset.psadd !== undefined) { if (!addCart({ t: 'le', vi: s.vi, cot: s.cot, size: s.size, sl: s.sl, note: '' })) return; shut(); if (PAGE === 'cart') drawCart(); toast('Đã thêm ' + s.sl + ' hũ ' + fl(s.vi).ngan + ' ' + s.size + 'g vào giỏ', '03-ngon-cai'); }
      });
      document.addEventListener('keydown', function (e) { if (!el.hidden && e.key === 'Escape') shut(); });
      var y0 = 0, ps = $('.ps', el); ps.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; }, { passive: true }); ps.addEventListener('touchend', function (e) { if (e.changedTouches[0].clientY - y0 > 80 && ps.scrollTop <= 0) shut(); }, { passive: true });
    }
    function draw() {
      var s = PS.st, el = PS.el, v = viOf(s.vi) || {}, u = unit(s.vi, s.cot, s.size);
      set('ps-name', v.ten || fl(s.vi).ngan, el); set('ps-mo', v.moTa || '', el); $('.ps-img', el).src = img(s.vi);
      $$('[data-ps]', el).forEach(function (b) { var p = b.dataset.ps.split(':'), on = String(s[p[0]]) === p[1]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      SIZES.forEach(function (z) { set('ps-p' + z, fmt(unit(s.vi, s.cot, z)), el); });
      set('ps-c-tt', 'Sữa tươi Mộc Châu · ' + fmt(unit(s.vi, 'Thanh trùng', s.size)), el); set('ps-c-a2', 'Sữa đạm A2A2 · ' + fmt(unit(s.vi, 'A2', s.size)), el);
      set('ps-sl', s.sl, el); $('[data-psadd]', el).textContent = 'Thêm vào giỏ · ' + fmt(u * s.sl);
    }
    PS.st = { vi: maOf(ma), cot: 'Thanh trùng', size: 250, sl: 1 }; PS.from = from; draw();
    PS.el.hidden = false; void PS.el.offsetWidth; PS.el.classList.add('on'); document.documentElement.classList.add('dw-lock');
    var f = $('[data-ps="cot:Thanh trùng"]', PS.el); if (f) f.focus();
  }

  /* ---------- combo ---------- */
  $$('[data-combo]').forEach(function (root) {
    var name = root.dataset.combo, st = { cot: 'Thanh trùng', set: 0, h250: { vi: 'dau-say', cot: 'Thanh trùng' }, h450: { vi: 'it-duong', cot: 'Thanh trùng' } };
    var SETS = [['it-duong', 'dau-say', 'earl-grey'], ['it-duong', 'me-den', 'nhan-say']];
    function item() {
      if (/thử/i.test(name)) return { t: 'combo', combo: name, cot: st.cot, vis: SETS[st.set], sl: 1 };
      if (/đủ/i.test(name)) return { t: 'combo', combo: name, cot: st.cot, sl: 1 };
      return { t: 'combo', combo: name, hu: [{ vi: st.h250.vi, cot: st.h250.cot, size: 250 }, { vi: st.h450.vi, cot: st.h450.cot, size: 450 }], sl: 1 };
    }
    function draw() {
      if (/thử/i.test(name) && SETS[st.set].some(off)) { var ok = SETS.map(function (s, i) { return s.some(off) ? -1 : i; }).filter(function (i) { return i >= 0; })[0]; if (ok != null) st.set = ok; }
      ['h250', 'h450'].forEach(function (g) { if (off(st[g].vi)) { var v = vis()[0]; if (v) st[g].vi = v.ma; } });
      var it = item(), p = priceItem(it), c = cb(name), ho = itemOff(it);
      root.hidden = c.ban === false;
      $$('[data-set]', root).forEach(function (b) { b.disabled = SETS[+b.dataset.set].some(off); });
      $$('[data-hv]', root).forEach(function (b) { var v = viOf(b.dataset.hv); b.hidden = !!(v && v.an); b.disabled = off(b.dataset.hv); });
      $$('.vlist li', root).forEach(function (li) { var v = viOf(li.dataset.m); li.hidden = !!(v && v.an); li.classList.toggle('het', !!(v && v.ban === false)); });
      $$('[data-addcombo]', root).forEach(function (b) { b.disabled = !!ho.length; b.textContent = ho.length ? 'Tạm hết' : 'Thêm combo ' + name; });
      var hn = $('.hetmsg', root); if (ho.length && !hn) { hn = document.createElement('p'); hn.className = 'hetmsg'; var ab = $('[data-addcombo]', root); ab.parentNode.insertBefore(hn, ab); }
      if (hn) { hn.hidden = !ho.length; hn.textContent = 'Tạm hết vì vị ' + ho.join(', ') + ' đang hết. Shop mở bán lại sớm nhé.'; }
      var tg = function (b, on) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
      $$('[data-cot]', root).forEach(function (b) { var g = b.dataset.g || 'cot', cur = g === 'cot' ? st.cot : st[g].cot; tg(b, b.dataset.cot === cur); });
      $$('[data-set]', root).forEach(function (b) { tg(b, +b.dataset.set === st.set); });
      $$('[data-hv]', root).forEach(function (b) { var g = b.dataset.g; tg(b, maOf(st[g].vi) === maOf(b.dataset.hv)); });
      set('h250', fl(st.h250.vi).ngan, root); set('h450', fl(st.h450.vi).ngan, root);
      set('desc', itemMeta(it), root);
      set('price', fmt(p.gia), root); set('le', fmt(p.le), root); set('save', fmt(p.le - p.gia), root);
      $$('[data-o="le"]', root).forEach(function (e) { e.hidden = p.le <= p.gia; });
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var cs = function () { draw(); var it = item(), p = priceItem(it); say(name + ': ' + itemMeta(it) + '. Giá ' + fmt(p.gia)); };
      if (b.dataset.cot) { var g = b.dataset.g || 'cot'; if (g === 'cot') st.cot = b.dataset.cot; else st[g].cot = b.dataset.cot; cs(); return; }
      if (b.dataset.set) { st.set = +b.dataset.set; cs(); return; }
      if (b.dataset.hv) { st[b.dataset.g].vi = b.dataset.hv; cs(); return; }
      if (b.dataset.addcombo !== undefined) { if (!addCart(item())) return; toast('Đã thêm combo ' + name + ' vào giỏ', '03-ngon-cai'); }
    });
    onData(draw);
  });

  /* ---------- vùng giao (dùng chung) ---------- */
  var SHOP = [21.0186, 105.8136];
  function hav(a, b) { var R = 6371, r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2), y = Math.sin((b[1] - a[1]) * r / 2); return 2 * R * Math.asin(Math.sqrt(x * x + Math.cos(a[0] * r) * Math.cos(b[0] * r) * y * y)); }
  function roadKm(ll) { return Math.round(Math.max(0.3, hav(SHOP, ll) * 1.3) * 10) / 10; }
  function norm(t) { return (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim(); }
  GEO.STREETS.forEach(function (s) { s.n = norm(s[0]); }); GEO.ALIASES.forEach(function (a) { a.n = norm(a[0]); }); GEO.WARDS.forEach(function (w) { w.n = norm(w[1]); });
  function ward(id) { return GEO.WARDS.filter(function (w) { return w[0] === id; })[0]; }
  function locate(txt) {
    var n = ' ' + norm(txt) + ' ', hit = null;
    GEO.STREETS.forEach(function (s) { if (!hit && n.indexOf(' ' + s.n + ' ') >= 0) hit = { w: s[1], ll: [s[2], s[3]] }; });
    GEO.ALIASES.forEach(function (a) { var w = ward(a[1]); if (!hit && w && n.indexOf(' ' + a.n + ' ') >= 0) hit = { w: a[1], ll: [w[2], w[3]], area: true }; });
    GEO.WARDS.forEach(function (w) { if (!hit && n.indexOf(' ' + w.n + ' ') >= 0) hit = { w: w[0], ll: [w[2], w[3]], area: true }; });
    return hit;
  }
  function wardOptions(sel, val) { sel.innerHTML = '<option value="">Chọn phường / xã</option>' + GEO.WARDS.map(function (w) { return '<option value="' + w[0] + '"' + (w[0] === val ? ' selected' : '') + '>Phường ' + w[1] + '</option>'; }).join(''); }
  var shipChk = $('[data-shipcheck]');
  if (shipChk) {
    var sel = $('select', shipChk); wardOptions(sel, 'giang-vo');
    var showZone = function () {
      var w = ward(sel.value), z = $('[data-o="zone"]', shipChk); if (!w) { z.hidden = true; return; }
      var km = roadKm([w[2], w[3]]), inZ = km <= D.ship.bk; z.hidden = false; z.className = 'zone ' + (inZ ? 'in' : 'out');
      var fs = kmFs(); z.innerHTML = fs && km <= fs ? '<b>Trong ' + fs + 'km: free ship mừng mở bán</b> (khoảng ' + String(km).replace('.', ',') + ' km). Miễn phí giao mọi đơn đến hết ' + kmDen() + '.' : inZ ? '<b>Trong vùng giao ' + D.ship.bk + 'km</b> (khoảng ' + String(km).replace('.', ',') + ' km). Phí ' + fmt(D.ship.phi) + ', miễn phí khi tiền hàng từ ' + fmt(D.ship.free) + '.' : '<b>Ngoài ' + D.ship.bk + 'km</b> (khoảng ' + String(km).replace('.', ',') + ' km). Bạn trả ship trực tiếp cho shipper khi nhận, hoặc tự đến lấy.';
    };
    sel.addEventListener('change', showZone); onData(showZone);
  }

  /* ---------- trang giỏ hàng ---------- */
  if (PAGE === 'cart') onData(drawCart);
  function drawCart() {
    var c = cart(), box = $('[data-o="lines"]'), t = totals(c);
    set('count', t.hu + ' hũ');
    $('[data-o="empty"]').hidden = !!c.length; $('[data-o="full"]').hidden = !c.length;
    box.innerHTML = c.map(function (it, i) {
      var p = priceItem(it);
      var ho = itemOff(it);
      return '<div class="ci' + (ho.length ? ' ci-off' : '') + '"><div class="th"><img src="' + itemImg(it) + '" alt="" loading="lazy"></div><div><h3>' + esc(itemTitle(it)) + '</h3><div class="meta">' + esc(itemMeta(it)) + '</div>' + (ho.length ? '<div class="meta neg"><b>Tạm hết: ' + esc(ho.join(', ')) + '</b> · bỏ khỏi giỏ để đặt hàng</div>' : '') + (it.note ? '<div class="meta">Lưu ý: ' + esc(it.note) + '</div>' : '') + (p.le > p.gia ? '<div class="meta pos">Tiết kiệm ' + fmt(p.le - p.gia) + (p.free ? ' + freeship 5km' : '') + '</div>' : '') + '</div>' +
        '<div class="ctl"><div class="qty"><button type="button" data-i="' + i + '" data-d="-1" aria-label="Giảm số lượng">−</button><span>' + it.sl + '</span><button type="button" data-i="' + i + '" data-d="1" aria-label="Tăng số lượng">+</button></div>' +
        '<div class="lt">' + fmt(p.gia) + '</div><button type="button" class="del" data-del="' + i + '" aria-label="Bỏ khỏi giỏ"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg></button></div></div>';
    }).join('');
    set('tien', fmt(t.hang));
    var bad = c.some(function (it) { return itemOff(it).length; }), go = $('[data-o="go"]'), gm = $('[data-o="gomsg"]');
    if (go) { go.classList.toggle('is-off', bad); go.setAttribute('aria-disabled', bad); } if (gm) gm.hidden = !bad;
    var need = D.ship.free - t.hang, fs = kmFs(), Q = kmQ(), qn = Q - t.hang, fsOk = t.free || need <= 0;
    var sl = $('[data-o="shipline"]'); if (sl) sl.innerHTML = fs ? was(D.ship.phi) + ' <b class="pos">0đ</b> trong ' + fs + 'km' : esc((fsOk ? 'Miễn phí' : fmt(D.ship.phi)) + ' nếu trong ' + D.ship.bk + 'km');
    set('shipnote', fs ? 'Free ship mừng mở bán: mọi đơn trong ' + fs + 'km, đến hết ' + kmDen() + '. Từ ' + fs + '–' + D.ship.bk + 'km: ' + (fsOk ? 'miễn phí (đơn từ ' + k(D.ship.free) + ')' : fmt(D.ship.phi)) + '. Ngoài ' + D.ship.bk + 'km: trả ship khi nhận hàng.' : 'Phí chính xác theo địa chỉ ở bước sau. Ngoài ' + D.ship.bk + 'km: trả ship khi nhận hàng.');
    set('grand', fmt(t.hang + (fs || fsOk ? 0 : D.ship.phi)));
    if (Q) {
      set('fshead', qn <= 0 ? 'Đơn được tặng 1 hũ ' + kmSize() + 'g' : 'Còn ' + fmt(qn) + ' nữa là được tặng 1 hũ ' + kmSize() + 'g');
      set('fsratio', fmt(Math.min(t.hang, Q)) + ' / ' + fmt(Q));
      $$('[data-o="fsstk"]').forEach(function (e) { e.hidden = qn > 0; });
      var bq = $('[data-o="fsbar1"]'); if (bq) bq.style.width = Math.min(100, t.hang / Q * 100) + '%';
      var qs = quaSel(), qb = $('[data-o="qua"]'); if (qb) { qb.hidden = qn > 0; qb.innerHTML = qn > 0 ? '' : quaPick(qs); }
      if (qn <= 0) box.insertAdjacentHTML('beforeend', quaRow('ci', qs));
    } else {
    var qb0 = $('[data-o="qua"]'); if (qb0) qb0.hidden = true;
    set('fshead', t.free || need <= 0 ? 'Đơn đã được freeship trong ' + D.ship.bk + 'km' : 'Còn ' + fmt(need) + ' nữa là freeship');
    set('fsratio', fmt(Math.min(t.hang, D.ship.free)) + ' / ' + fmt(D.ship.free));
    $$('[data-o="fsstk"]').forEach(function (e) { e.hidden = !(t.free || need <= 0); });
    var b = $('[data-o="fsbar1"]'); if (b) b.style.width = Math.min(100, (t.free ? 1 : t.hang / D.ship.free) * 100) + '%';
    }
    var have = {}; c.forEach(function (it) { if (it.vi) have[maOf(it.vi)] = 1; });
    var sug = vis().filter(function (v) { return !have[v.ma]; }).slice(0, 3);
    $('[data-o="sug"]').innerHTML = sug.map(function (v) { var u = unit(v.ma, 'Thanh trùng', S1); return '<div class="card" style="padding:14px;display:flex;flex-direction:column;gap:10px"><div class="row" style="flex-wrap:nowrap"><img src="' + img(v.ma) + '" alt="" style="width:52px;height:52px;border-radius:12px;object-fit:cover"><div><b>' + esc(v.ten) + '</b><div class="note">Thanh trùng · ' + S1 + 'g · ' + fmt(u) + '</div></div></div><button type="button" class="btn btn-o btn-sm" data-quick2="' + esc(v.ma) + '">+ Thêm</button></div>'; }).join('');
    $('[data-o="sugwrap"]').hidden = !sug.length || (Q ? qn <= 0 : t.free || need <= 0);
  }
  if (PAGE === 'cart') document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-o="go"]'); if (g && g.classList.contains('is-off')) { e.preventDefault(); toast('Giỏ có vị tạm hết, bạn bỏ ra rồi đặt hàng nhé'); return; }
    var b = e.target.closest('button'); if (!b) return; var c = cart();
    if (b.dataset.d) { var it = c[+b.dataset.i]; it.sl = Math.max(1, Math.min(30, it.sl + +b.dataset.d)); saveCart(c); drawCart(); }
    else if (b.dataset.del) { c.splice(+b.dataset.del, 1); saveCart(c); drawCart(); toast('Đã bỏ khỏi giỏ'); }
    else if (b.dataset.quick2) { picker(b.dataset.quick2, b); return; }
    else if (b.dataset.qv || b.dataset.qc) { var q = quaSel(); if (b.dataset.qv) q.vi = b.dataset.qv; else q.cot = b.dataset.qc; ls('mmm-qua', q); drawCart(); say('Hũ quà: ' + fl(q.vi).ngan + ', cốt ' + q.cot); }
  });

  /* ---------- trang đặt hàng ---------- */
  if (PAGE === 'checkout') checkout();
  function vnNow() { var d = new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + 420) * 60000); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function buildDays(mode) {
    var now = vnNow(), mins = now.getHours() * 60 + now.getMinutes(), out = [];
    var THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    for (var i = 0; i < D.soNgay; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), id = iso(d);
      var khung = D.khung.filter(function (x) { return mode === 'Giao' ? x.giao : x.lay; }).map(function (x) {
        // khung giờ còn nhận đơn tới GIỜ KẾT THÚC trừ "Khoá khung giờ trước (phút)" (VD 15:00 – 17:00, khoá 0 phút → nhận tới 17:00)
        var m = x.gio.match(/(\d{1,2}):(\d{2})(?:\D+(\d{1,2}):(\d{2}))?/), en = m ? (m[3] ? +m[3] * 60 + +m[4] : +m[1] * 60 + +m[2] + 120) : 0;
        var past = i === 0 && en - (D.khoaPhut || 0) <= mins;
        var het = (D.het || []).some(function (h) { return h.ngay === id && (!h.gio || h.gio === x.gio) && (!h.ap || /cả|hai/i.test(h.ap) || (mode === 'Giao' ? /giao/i : /lấy/i).test(h.ap)); });
        return { gio: x.gio, ok: !past && !het, past: past, het: het };
      });
      out.push({ id: id, top: i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : THU[d.getDay()], sub: (i < 2 ? THU[d.getDay()] + ' ' : '') + d.getDate() + '/' + (d.getMonth() + 1), khung: khung, ok: khung.some(function (x) { return x.ok; }) });
    }
    return out;
  }
  function checkout() {
    var form = $('#co-form'); if (!form) return;
    var c = cart(); if (!c.length) { $('[data-o="cempty"]').hidden = false; form.hidden = true; $('[data-o="side"]').hidden = true; return; }
    var t0 = Date.now(), st = { mode: 'Giao', day: null, slot: null, geo: null, g: null }, saved = ls('mmm-khach') || {};
    var F = function (n) { return form.elements[n]; };
    ['ten', 'sdt', 'diachi'].forEach(function (n) { if (saved[n]) F(n).value = saved[n]; });
    if (saved.mode) st.mode = saved.mode;
    var wsel = $('[name=ward]', form); wardOptions(wsel, saved.ward || '');
    track('begin_checkout', { currency: 'VND', value: totals().hang });
    if (window.MMMMaps && API) MMMMaps.init(API);
    var gOn = function () { return !!(window.MMMMaps && MMMMaps.on()); };
    function fld(n) { return n === 'slot' ? $('[data-o="slots"]') : n === 'ward' ? (wsel && !wsel.hidden ? wsel : $('[data-wardedit]')) : form.querySelector('[name="' + n + '"]'); }
    function err(n, m) {
      var e = $('[data-err="' + n + '"]', form), f = fld(n); if (e) { e.textContent = m || ''; e.hidden = !m; }
      if (f) { if (m) { f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', 'err-' + n); } else { f.removeAttribute('aria-invalid'); f.removeAttribute('aria-describedby'); } }
    }
    function goErr(n) { var f = fld(n); if (!f) return; if (n === 'slot') f = $('button:not([disabled])', f) || f; f.scrollIntoView({ behavior: 'smooth', block: 'center' }); try { f.focus({ preventScroll: true }); } catch (x) { f.focus(); } }
    function km() { if (st.mode !== 'Giao') return 0; if (st.g) return st.g.km; return st.geo ? roadKm(st.geo.ll) : null; }
    function zone() { var x = km(); return x == null ? null : x <= D.ship.bk ? 'in' : 'out'; }
    function calc() {
      var t = totals(), z = zone(), ship = 0, label = 'Phí giao', txt = 'Không tính phí';
      if (st.mode === 'Giao') {
        if (!z) txt = 'Nhập địa chỉ để tính';
        else if (z === 'in' && kmFs() && km() <= kmFs()) { label = 'Phí giao (trong ' + kmFs() + 'km)'; ship = 0; txt = 'Miễn phí'; var html = was(D.ship.phi) + ' <b class="pos">0đ</b>', kmf = true; }
        else if (z === 'in') { label = 'Phí giao (trong ' + D.ship.bk + 'km)'; ship = t.hang >= D.ship.free || t.free ? 0 : D.ship.phi; txt = ship ? fmt(ship) : 'Miễn phí'; }
        else { label = 'Phí giao (ngoài ' + D.ship.bk + 'km)'; txt = 'Trả ship khi nhận hàng'; }
      }
      return { t: t, ship: ship, label: label, txt: txt, html: html, kmf: !!kmf, z: z };
    }
    function drawSide() {
      var c = cart(), r = calc(), ho = [].concat.apply([], c.map(itemOff)), hb = $('[data-o="cohet"]');
      if (hb) { hb.hidden = !ho.length; hb.innerHTML = 'Giỏ có vị <b>tạm hết</b>: ' + esc(ho.filter(function (x, i) { return ho.indexOf(x) === i; }).join(', ')) + '. <a href="/gio-hang/">Quay lại giỏ hàng</a> để bỏ ra rồi đặt tiếp nhé.'; }
      $$('[data-o="submit"]').forEach(function (b) { b.disabled = !!ho.length; });
      $('[data-o="slines"]').innerHTML = c.map(function (it) { var p = priceItem(it); return '<div class="si"><div class="th"><img src="' + itemImg(it) + '" alt=""></div><div><b>' + esc(itemTitle(it)) + (it.sl > 1 ? ' × ' + it.sl : '') + '</b><small>' + esc(itemMeta(it)) + '</small>' + (it.note ? '<small>Lưu ý: ' + esc(it.note) + '</small>' : '') + '</div><b>' + fmt(p.gia) + '</b></div>'; }).join('');
      var Q = kmQ(), qs = quaSel(), qd = $('[data-o="squa"]');
      if (qd) qd.innerHTML = !Q ? '' : r.t.hang >= Q ? quaRow('si', qs, '<small><a class="lk" href="/gio-hang/">Đổi vị quà</a></small>') : '<p class="qnote">🎁 Thêm <b>' + fmt(Q - r.t.hang) + '</b> tiền hàng để được tặng 1 hũ ' + kmSize() + 'g. <a class="lk" href="/gio-hang/">Thêm hũ</a></p>';
      set('tien', fmt(r.t.hang)); set('shiplabel', r.label); $$('[data-o="ship"]').forEach(function (e) { e.innerHTML = r.html || esc(r.txt); }); set('grand', fmt(r.t.hang + r.ship));
      set('when', st.slot ? (st.mode === 'Giao' ? 'Giao ' : 'Lấy ') + st.dayLabel + ' · ' + st.slot : 'Chưa chọn giờ');
      var zm = $('[data-o="zonemsg"]'); zm.hidden = st.mode !== 'Giao' || !r.z;
      if (r.z === 'in' && r.kmf) { zm.className = 'zone in'; zm.innerHTML = '<b>Trong ' + kmFs() + 'km: free ship mừng mở bán.</b> Miễn phí giao mọi đơn đến hết ' + kmDen() + '.'; }
      else if (r.z === 'in') { zm.className = 'zone in'; zm.innerHTML = '<b>Trong vùng giao ' + D.ship.bk + 'km.</b> ' + (r.ship ? 'Phí ' + fmt(D.ship.phi) + ' — thêm ' + fmt(D.ship.free - r.t.hang) + ' tiền hàng để được miễn phí.' : 'Đơn của bạn được miễn phí giao.') + (kmFs() ? ' (Địa chỉ trong ' + kmFs() + 'km được free ship mọi đơn.)' : ''); }
      else if (r.z === 'out') { zm.className = 'zone out'; zm.innerHTML = '<b>Ngoài bán kính ' + D.ship.bk + 'km' + (r.t.free || r.t.hang >= D.ship.free ? ' — freeship không áp dụng.' : '.') + '</b> Phí ship tính theo quãng đường, bạn trả trực tiếp cho shipper khi nhận hàng. Chuyển khoản trước chỉ gồm tiền hàng. Có thể chọn "Tự đến lấy" để không mất phí.'; }
    }
    function drawWard() {
      var bx = $('[data-o="wardbox"]'), w = ward(wsel.value), x = km();
      if (st.g) { set('wardname', st.g.ward ? (/^(Phường|Xã) /.test(st.g.ward) ? st.g.ward : 'Phường ' + st.g.ward) : 'Theo Google Maps'); set('wardsub', 'Theo Google Maps · ' + String(st.g.km).replace('.', ',') + ' km đường xe máy' + (st.g.phut ? ' · khoảng ' + st.g.phut + ' phút' : '')); }
      else if (w) set('wardname', 'Phường ' + w[1]), set('wardsub', (st.geo && st.geo.auto ? 'Tự nhận từ địa chỉ · ' : 'Bạn tự chọn · ') + 'cách shop khoảng ' + String(x).replace('.', ',') + ' km');
      else if (F('diachi').value.trim().length >= 6) { set('wardname', 'Chưa nhận ra phường'); set('wardsub', 'Chọn địa chỉ trong gợi ý, hoặc bấm "Chọn tay"'); }
      else { set('wardname', 'Tự điền khi bạn nhập địa chỉ'); set('wardsub', 'Gõ số nhà và tên đường ở ô trên'); }
      bx.className = 'wardbox' + (x != null ? (x <= D.ship.bk ? ' ok' : ' far') : '');
      var mp = $('[data-o="map"]');
      if (st.mode === 'Giao' && st.g && gOn()) {
        var src = MMMMaps.embed(st.g.ll); mp.hidden = false;
        if (mp.dataset.src !== src) { mp.dataset.src = src; mp.innerHTML = '<iframe title="Đường từ shop đến bạn" src="' + src + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe><div class="mapbar"></div>'; }
        $('.mapbar', mp).innerHTML = '<div><div class="note">Từ shop (12 Nguyên Hồng) đến bạn</div><strong class="' + (st.g.km <= D.ship.bk ? 'pos' : 'neg') + '">' + String(st.g.km).replace('.', ',') + ' km · ' + (st.g.km <= D.ship.bk ? 'trong vùng ' + D.ship.bk + 'km' : 'ngoài vùng ' + D.ship.bk + 'km') + '</strong></div><a href="' + MMMMaps.link(st.g.ll) + '" target="_blank" rel="noopener">Xem đường trên Google Maps ↗</a>';
      } else { mp.hidden = true; }
      drawSide();
    }
    function detect() {
      var h = locate(F('diachi').value);
      if (h) { wsel.value = h.w; st.geo = { ll: h.ll, auto: true }; wsel.hidden = true; err('ward'); }
      else if (st.geo && st.geo.auto) { wsel.value = ''; st.geo = null; }
      drawWard();
    }
    // chế độ nhận
    function setMode(m) {
      st.mode = m; st.slot = null;
      $$('[data-mode]', form).forEach(function (b) { var on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      $$('[data-for]', form).forEach(function (s) { s.hidden = s.dataset.for !== m; });
      set('timetitle', m === 'Giao' ? 'Thời gian giao' : 'Thời gian lấy hàng'); set('daylabel', m === 'Giao' ? 'Ngày giao' : 'Ngày lấy'); set('slotlabel', m === 'Giao' ? 'Khung giờ giao' : 'Giờ lấy');
      drawSlots(); drawWard();
    }
    function drawSlots() {
      var days = buildDays(st.mode), cur = days.filter(function (d) { return d.id === st.day && d.ok; })[0] || days.filter(function (d) { return d.ok; })[0];
      st.day = cur ? cur.id : null; st.dayLabel = cur ? cur.top.toLowerCase() + ' ' + cur.sub.replace(/^.* /, '') : '';
      $('[data-o="days"]').innerHTML = days.map(function (d) { return '<button type="button" class="chip' + (d.id === st.day ? ' on' : '') + '" data-day="' + d.id + '"' + (d.ok ? '' : ' disabled') + ' role="radio" aria-checked="' + (d.id === st.day) + '"><b>' + d.top + '</b><small>' + d.sub + (d.ok ? '' : ' · hết giờ') + '</small></button>'; }).join('');
      var sl = $('[data-o="sleep"]'); if (sl) sl.hidden = days[0].ok;
      var kh = cur ? cur.khung : [];
      if (st.slot && !kh.some(function (x) { return x.gio === st.slot && x.ok; })) st.slot = null;
      $('[data-o="slots"]').innerHTML = kh.map(function (x) { return '<button type="button" class="chip' + (x.gio === st.slot ? ' on' : '') + '" data-slot="' + esc(x.gio) + '"' + (x.ok ? '' : ' disabled') + ' role="radio" aria-checked="' + (x.gio === st.slot) + '">' + esc(x.gio) + (x.ok ? '' : x.past ? ' · đã qua' : ' · hết hàng') + '</button>'; }).join('') || '<span class="note">Hiện chưa có khung giờ trống. Nhắn Zalo ' + esc(D.shop.sdt) + ' để shop sắp xếp nhé.</span>';
      drawSide();
    }
    form.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.mode) { setMode(b.dataset.mode); return; }
      if (b.dataset.day) { st.day = b.dataset.day; drawSlots(); return; }
      if (b.dataset.slot) { st.slot = b.dataset.slot; err('slot'); drawSlots(); return; }
      if (b.dataset.wardedit !== undefined) { wsel.hidden = !wsel.hidden; if (!wsel.hidden) wsel.focus(); return; }
    });
    wsel.addEventListener('change', function () { var w = ward(wsel.value); st.g = null; st.geo = w ? { ll: [w[2], w[3]], auto: false } : null; wsel.hidden = true; err('ward'); drawWard(); });
    // gợi ý địa chỉ
    var ai = F('diachi'), sg = $('[data-o="sug"]'), gT = 0, GS = [], dT = 0;
    ai.addEventListener('input', function () { st.g = null; err('diachi'); suggest(); clearTimeout(dT); dT = setTimeout(function () { if (!(st.geo && !st.geo.auto)) detect(); else drawWard(); }, 150); });
    ai.addEventListener('focus', suggest);
    ai.addEventListener('blur', function () { setTimeout(function () { sg.hidden = true; }, 180); });
    sg.addEventListener('mousedown', function (e) { e.preventDefault(); });
    function pinSvg() { return '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#B4405E" stroke-width="2" style="flex:none;margin-top:3px"><path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'; }
    function suggest() {
      var q = ai.value; clearTimeout(gT);
      if (gOn()) {
        if (q.trim().length < 3 || st.g) { sg.hidden = true; return; }
        gT = setTimeout(function () { MMMMaps.suggest(q).then(function (list) { if (ai.value !== q) return; GS = list; sg.innerHTML = list.map(function (x, i) { return '<button type="button" data-g="' + i + '">' + pinSvg() + '<span><strong>' + esc(x.main) + '</strong><small>' + esc(x.sub) + (x.km != null ? ' · khoảng ' + String(x.km).replace('.', ',') + ' km' : '') + '</small></span></button>'; }).join(''); sg.hidden = !list.length; }).catch(function () { sg.hidden = true; }); }, 250);
        return;
      }
      var tail = norm(q).replace(/^((so|ngo|ngach|hem|nha|toa|p|k|\d+[a-z]?)\s+)+/, '').replace(/^\d+[a-z]?\s*/, '');
      if (tail.length < 2 || (locate(q) && /,/.test(q))) { sg.hidden = true; return; }
      var pre = (q.match(/^\s*((?:(?:số|ngõ|ngách|hẻm|nhà|ngo|so)\s*)?[\d\/a-zA-Z]*\d[\d\/a-zA-Z]*\s*)+/i) || [''])[0].trim();
      var hits = GEO.STREETS.filter(function (s) { return s.n.indexOf(tail) === 0 || s.n.indexOf(' ' + tail) >= 0; }).sort(function (a, b) { return (b.n.indexOf(tail) === 0) - (a.n.indexOf(tail) === 0) || a.n.length - b.n.length; }).slice(0, 6);
      if (!hits.length) { sg.hidden = true; return; }
      sg.innerHTML = hits.map(function (s) { var w = ward(s[1]); return '<button type="button" data-s="' + GEO.STREETS.indexOf(s) + '" data-pre="' + esc(pre) + '">' + pinSvg() + '<span><strong>' + esc((pre ? pre + ' ' : '') + s[0]) + '</strong><small>Phường ' + esc(w ? w[1] : '') + ', Hà Nội · khoảng ' + String(roadKm([s[2], s[3]])).replace('.', ',') + ' km</small></span></button>'; }).join('');
      sg.hidden = false;
    }
    sg.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.g) {
        var x = GS[+b.dataset.g]; sg.innerHTML = '<div class="note" style="padding:12px 14px">Đang tính quãng đường…</div>';
        MMMMaps.pick(x).then(function (g) { st.g = g; ai.value = g.addr; sg.hidden = true; st.geo = { ll: [g.ll.lat, g.ll.lng], auto: true }; wsel.value = ''; wsel.hidden = true; err('diachi'); err('ward'); drawWard(); }).catch(function () { sg.hidden = true; });
        return;
      }
      var s = GEO.STREETS[+b.dataset.s], w = ward(s[1]);
      ai.value = (b.dataset.pre ? b.dataset.pre + ' ' : '') + s[0] + ', ' + (w ? w[1] : '') + ', Hà Nội'; sg.hidden = true; st.geo = null; detect(); err('diachi');
    });
    // gửi đơn
    var sending = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault(); if (sending) return;
      if (cart().some(function (it) { return itemOff(it).length; })) { drawSide(); var hb0 = $('[data-o="cohet"]'); if (hb0) hb0.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      var ten = F('ten').value.trim(), sdt = F('sdt').value.replace(/\D/g, ''), ok = true, first = null;
      var bad = function (n, m) { err(n, m); ok = false; first = first || n; };
      ['ten', 'sdt', 'diachi', 'ward', 'slot'].forEach(function (n) { err(n); });
      if (ten.length < 2) bad('ten', 'Cho shop xin họ tên người nhận nhé.');
      if (!/^0\d{9}$/.test(sdt)) bad('sdt', 'Số điện thoại cần 10 số, bắt đầu bằng 0.');
      if (st.mode === 'Giao') {
        if (F('diachi').value.trim().length < 5) bad('diachi', 'Cần số nhà và tên đường để giao.');
        else if (km() == null) { wsel.hidden = false; bad('ward', 'Chọn phường / xã để tính phí giao.'); }
      }
      if (!st.slot) bad('slot', 'Chọn khung giờ nhận hàng nhé.');
      if (!ok) { goErr(first); return; }
      var c = cart(), r = calc(), w = ward(wsel.value);
      if (F('nho').checked) ls('mmm-khach', { ten: ten, sdt: sdt, diachi: F('diachi').value.trim(), ward: wsel.value, mode: st.mode }); else ls('mmm-khach', null);
      var body = { form: 'order', hp: F('website').value, ms: Date.now() - t0, ref: document.referrer ? new URL(document.referrer).hostname : '', data: {
        ten: ten, sdt: sdt, nhan: st.mode, diachi: F('diachi').value.trim(), phuong: st.g ? st.g.ward : w ? w[1] : '', km: km() || 0, ngay: st.day, slot: st.slot, ghichu: F('ghichu').value.trim(), utm: ls('mmm-utm') || '', qua: kmQ() && r.t.hang >= kmQ() ? (function (q) { return { vi: fl(q.vi).ngan, cot: q.cot }; })(quaSel()) : null,
        items: c.map(function (it) { var nm = function (x) { return fl(x).ngan; }; return it.t === 'combo' ? { combo: it.combo, cot: it.cot, vis: (it.vis || []).map(nm), hu: it.hu && it.hu.map(function (h) { return { vi: nm(h.vi), cot: h.cot, size: h.size }; }), sl: it.sl, note: it.note } : { vi: nm(it.vi), cot: it.cot, size: it.size, sl: it.sl, note: it.note }; }) } };
      var bs = $$('[data-o="submit"]'), lab = function (on) { bs.forEach(function (b, i) { b.disabled = !on; b.textContent = on ? (i ? 'Thanh toán VietQR' : 'Tiếp tục · Thanh toán VietQR') : 'Đang gửi đơn…'; }); };
      sending = true; lab(false);
      var done = function (j) {
        ls('mmm-last', { ma: j.ma, sdt: sdt, ten: ten, tong: j.tong, hang: j.hang, ship: j.ship, kmFs: j.kmFs, phi: D.ship.phi, qua: j.qua, kmTen: D.km && D.km.ten, ngoai: j.ngoai, nd: j.nd, nhan: st.mode, diachi: body.data.diachi + (body.data.phuong ? ', ' + body.data.phuong : ''), ngay: st.day, slot: st.slot, dayLabel: st.dayLabel, ghichu: body.data.ghichu, items: c, t: Date.now() });
        ls('mmm-cart', null); track('purchase', { transaction_id: j.ma, currency: 'VND', value: j.tong });
        location.href = '/thanh-toan/?ma=' + encodeURIComponent(j.ma);
      };
      if (!API) { var dq = body.data.qua; done({ ma: 'MMMDEMO', tong: r.t.hang + r.ship, hang: r.t.hang, ship: r.ship, kmFs: r.kmf, qua: dq ? { vi: dq.vi, cot: dq.cot, size: kmSize() } : null, ngoai: r.z === 'out', nd: sdt + ' MMMDEMO' }); return; }
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(function (x) { return x.json(); }).then(function (j) {
        if (j.ok) return done(j);
        sending = false; lab(true);
        var m = j.msg || 'Chưa gửi được đơn, bạn thử lại nhé.';
        if (j.error === 'gio' || j.error === 'het') { err('slot', m); goErr('slot'); ls('mmm-data', null); } else if (j.error === 'sdt' || j.error === 'ten' || j.error === 'diachi') { err(j.error, m); goErr(j.error); } else toast(m);
      }).catch(function () { sending = false; lab(true); toast('Mạng chập chờn, bạn bấm gửi lại nhé. Hoặc nhắn Zalo ' + D.shop.sdt + '.'); });
    });
    setMode(st.mode);
    if (saved.ward && !locate(F('diachi').value)) { var w0 = ward(saved.ward); if (w0) st.geo = { ll: [w0[2], w0[3]], auto: false }; } else if (F('diachi').value) detect();
    onData(function () { drawSlots(); drawWard(); });
  }

  /* ---------- trang thanh toán ---------- */
  if (PAGE === 'pay') pay();
  function pay() {
    var ma = new URLSearchParams(location.search).get('ma') || '', L = ls('mmm-last');
    if (!L || L.ma !== ma) { $('[data-o="nolast"]').hidden = false; $('[data-o="paybox"]').hidden = true; return; }
    var B = D.bank, qr = 'https://img.vietqr.io/image/' + B.bin + '-' + B.stk + '-compact2.png?amount=' + L.tong + '&addInfo=' + encodeURIComponent(L.nd) + '&accountName=' + encodeURIComponent(B.chu);
    set('ma', L.ma); set('bank', B.ten); set('stk', B.stk.replace(/(\d{4})(?=\d)/g, '$1 ')); set('chu', B.chu); set('tong', fmt(L.tong)); set('nd', L.nd);
    var qi = $('[data-o="qr"]'), qe = $('[data-o="qrerr"]');
    qi.onerror = function () { qi.hidden = true; qe.hidden = false; }; qi.onload = function () { qi.hidden = false; qe.hidden = true; };
    $('[data-o="qrretry"]').onclick = function () { qe.hidden = true; qi.hidden = false; qi.src = qr + '&r=' + Date.now(); };
    qi.src = qr; $('[data-o="qrlink"]').href = qr;
    set('nguoi', L.ten + ' · ' + L.sdt); set('giao', L.nhan === 'Giao' ? 'Giao đến: ' + L.diachi : 'Tự đến lấy tại ' + D.shop.dc);
    set('when', (L.nhan === 'Giao' ? 'Giao ' : 'Lấy ') + (L.dayLabel || L.ngay) + ' · ' + L.slot);
    $('[data-o="gc"]').hidden = !L.ghichu; set('gcv', L.ghichu || '');
    $('[data-o="slines"]').innerHTML = (L.items || []).map(function (it) { var p = priceItem(it); return '<div class="si"><div class="th"><img src="' + itemImg(it) + '" alt=""></div><div><b>' + esc(itemTitle(it)) + (it.sl > 1 ? ' × ' + it.sl : '') + '</b><small>' + esc(itemMeta(it)) + '</small></div><b>' + fmt(p.gia) + '</b></div>'; }).join('');
    if (L.qua) $('[data-o="slines"]').insertAdjacentHTML('beforeend', '<div class="si qrow"><div class="th"><img src="' + img(L.qua.vi) + '" alt=""></div><div><b>🎁 Quà ' + esc(String(L.kmTen || 'mừng mở bán').toLowerCase()) + '</b><small>1 hũ ' + (L.qua.size || S1) + 'g · ' + esc(fl(L.qua.vi).ngan) + ' · ' + esc(L.qua.cot) + '</small></div><b class="pos">0đ</b></div>');
    set('hang', fmt(L.hang)); $$('[data-o="ship"]').forEach(function (e) { e.innerHTML = L.nhan !== 'Giao' ? 'Không tính phí' : L.ngoai ? 'Trả shipper khi nhận' : L.kmFs ? was(L.phi || D.ship.phi) + ' <b class="pos">0đ</b>' : L.ship ? fmt(L.ship) : 'Miễn phí'; });
    if (/FBAN|FBAV|Zalo|Instagram|Line\//i.test(navigator.userAgent)) set('saveqr', 'Nhấn giữ ảnh QR để lưu');
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-copy]'); if (!b) return;
      var v = b.dataset.copy === 'stk' ? B.stk : b.dataset.copy === 'tong' ? String(L.tong) : L.nd;
      (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { b.textContent = 'Đã chép'; b.classList.add('done'); setTimeout(function () { b.textContent = 'Chép'; b.classList.remove('done'); }, 1800); }, function () { toast(v); });
    });
    var paidBtn = $('[data-o="paid"]');
    paidBtn.addEventListener('click', function () { ls('mmm-paidclick-' + L.ma, 1); paidBtn.textContent = 'Shop đang kiểm tra…'; paidBtn.disabled = true; toast('Cảm ơn bạn! Shop kiểm tra tài khoản rồi nhắn Zalo / gọi xác nhận.'); poll(); });
    if (ls('mmm-paidclick-' + L.ma)) { paidBtn.textContent = 'Shop đang kiểm tra…'; paidBtn.disabled = true; }
    var tries = 0;
    function step(paid, xl) {
      var lis = $$('.track li'), n = xl === 'Hoàn tất' ? 4 : /Đang giao|Chờ lấy|Sẵn sàng|Đang làm/.test(xl || '') && paid ? 3 : paid ? 2 : 1;
      lis.forEach(function (li, i) { li.className = i < n ? 'done' : i === n ? 'cur' : ''; });
      if (paid) { var ok = $('[data-o="okstk"]'); if (ok && !/tim-ma/.test(ok.src)) { ok.src = '/img/stk/02-tim-ma.webp'; ok.classList.remove('pop'); void ok.offsetWidth; ok.classList.add('pop'); } set('payhead', 'Shop đã nhận tiền'); paidBtn.hidden = true; $('[data-o="qrcard"]').hidden = true; }
      set('recv', (L.nhan === 'Giao' ? 'Giao ' : 'Lấy ') + (L.dayLabel || L.ngay) + ' · ' + L.slot);
    }
    function poll() {
      if (!API || tries++ > 40) return;
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ form: 'status', ma: L.ma, sdt: L.sdt }) }).then(function (r) { return r.json(); }).then(function (j) {
        if (j.ok) { var paid = j.pay === 'Đã thanh toán'; step(paid, j.xl); if (paid) return; }
        setTimeout(poll, 20000);
      }).catch(function () { setTimeout(poll, 30000); });
    }
    step(false, ''); poll();
  }

  // Góc Mướt: lọc chủ đề + mục lục đang đọc
  var bch = $$('[data-bcat]');
  if (bch.length) {
    var setCat = function (c) {
      bch.forEach(function (b) { var on = b.dataset.bcat === c; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      $$('.bc[data-cat]').forEach(function (a) { a.hidden = !!c && a.dataset.cat !== c; });
    };
    bch.forEach(function (b) { b.addEventListener('click', function () { setCat(b.dataset.bcat); }); });
    var hc = location.hash.slice(1); if (hc && bch.some(function (b) { return b.dataset.bcat === hc; })) setCat(hc);
  }
  var tocA = $$('.bp-toc a');
  if (tocA.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) tocA.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + x.target.id); }); }); }, { rootMargin: '-20% 0px -70% 0px' });
    $$('.prose h2[id]').forEach(function (h) { io.observe(h); });
  }
  // Góc Mướt: tô sáng mục chủ đề đang xem
  var bnav = $$('.bl-navi a');
  if (bnav.length && 'IntersectionObserver' in window) {
    var bio = new IntersectionObserver(function (es) { es.forEach(function (x) { if (!x.isIntersecting) return; bnav.forEach(function (a) { var on = a.getAttribute('href') === '#' + x.target.id; a.classList.toggle('on', on); if (on && a.scrollIntoView) a.parentNode.scrollTo({ left: a.offsetLeft - 16, behavior: 'smooth' }); }); }); }, { rootMargin: '-30% 0px -60% 0px' });
    $$('.bl-sec[id]').forEach(function (s) { bio.observe(s); });
  }
  // Thẻ thuật ngữ: đánh dấu body khi đang mở để ẩn thanh nổi (trình duyệt cũ không có :has)
  if (document.querySelector('.gl')) {
    document.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('.gl')) document.body.classList.add('gl-open'); });
    // iPhone (Safari) không focus nút khi chạm → tự bật/tắt bằng click
    document.addEventListener('click', function (e) {
      var g = e.target.closest && e.target.closest('.gl'), b = e.target.closest && e.target.closest('.gl-b');
      $$('.gl.on').forEach(function (x) { if (x !== g) x.classList.remove('on'); });
      if (b) { g.classList.toggle('on'); }
      document.body.classList.toggle('gl-open', !!document.querySelector('.gl.on'));
    });
    document.addEventListener('focusout', function () { setTimeout(function () { if (!(document.activeElement && document.activeElement.closest && document.activeElement.closest('.gl'))) document.body.classList.remove('gl-open'); }, 0); });
  }
  // Chia sẻ bài viết
  var shn = document.querySelector('[data-share="native"]');
  if (shn && navigator.share) { shn.hidden = false; shn.addEventListener('click', function () { navigator.share({ title: shn.dataset.title, url: shn.dataset.url }).catch(function () {}); }); }
  var shc = document.querySelector('[data-share="copy"]');
  if (shc) shc.addEventListener('click', function () {
    var u = shc.dataset.url, done = function () { shc.textContent = 'Đã sao chép ✓'; setTimeout(function () { shc.textContent = 'Sao chép link'; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(u).then(done, function () { prompt('Sao chép link:', u); }); else prompt('Sao chép link:', u);
  });
  $$('.bp-tocm a').forEach(function (a) { a.addEventListener('click', function () { var d = a.closest('details'); if (d) d.open = false; }); });

  // Thanh nổi nhỏ (trang nội dung): cuộn lên → hiện, cuộn xuống → ẩn; ẩn ở đầu trang và khi khối mua hàng đang hiện
  var bb = document.querySelector('[data-bbar]');
  if (bb) {
    var bbOff = false; try { bbOff = sessionStorage.getItem('mmm-bbar') === '0'; } catch (x) {}
    var lastY = scrollY, shopIn = false, tick = false;
    var bbShow = function (on) { bb.classList.toggle('off', !on); };
    var bbCart = function () { var n = totals().hu; if (!n) return; bb.querySelector('[data-bb="t"]').textContent = 'Giỏ: ' + n + ' hũ'; bb.querySelector('[data-bb="s"]').textContent = 'Chọn giờ nhận'; var a = bb.querySelector('[data-bb="a"]'); a.textContent = 'Xem giỏ'; a.href = '/gio-hang/'; };
    // còn giao hôm nay không? (theo khung giờ + "Khoá khung giờ trước" trong Sheet)
    var bbTime = function () {
      if (totals().hu) return;
      var ds = buildDays('Giao'), t = bb.querySelector('[data-bb="t"]'), sb = bb.querySelector('[data-bb="s"]'), gia = sb.dataset.gia || '';
      var hh = function (m) { var h = Math.floor(m / 60), mm = m % 60; return h + 'h' + (mm ? String(mm).padStart(2, '0') : ''); };
      if (ds[0] && ds[0].ok) {
        var last = 0; D.khung.forEach(function (x) { if (!x.giao) return; var m = x.gio.match(/(\d{1,2}):(\d{2})(?:\D+(\d{1,2}):(\d{2}))?/); if (m) last = Math.max(last, m[3] ? +m[3] * 60 + +m[4] : +m[1] * 60 + +m[2] + 120); });
        t.innerHTML = '<i class="bbar-dot" aria-hidden="true"></i>Giao hôm nay'; sb.textContent = 'Đặt trước ' + hh(last - (D.khoaPhut || 0)) + (gia ? ' · từ ' + gia : '');
      } else {
        var n = ds.filter(function (d) { return d.ok; })[0];
        t.textContent = n ? 'Giao ' + n.top.toLowerCase().replace(/^thứ/, 'Thứ').replace(/^chủ/, 'Chủ') : 'Sữa chua Hy Lạp';
        sb.textContent = 'Giữ hũ trước' + (gia ? ' · từ ' + gia : '');
      }
    };
    try { onData(bbTime); setInterval(bbTime, 60000); } catch (x) {}
    bbCart();
    var shop = document.querySelector('.bp-shop');
    if (shop && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { shopIn = es[0].isIntersecting; if (shopIn) bbShow(false); }).observe(shop);
    addEventListener('scroll', function () {
      if (tick || bbOff) return; tick = true;
      requestAnimationFrame(function () {
        var y = scrollY, d = y - lastY;
        if (y < 300 || shopIn) bbShow(false);
        else if (d < -6) bbShow(true);
        else if (d > 6) bbShow(false);
        lastY = y; tick = false;
      });
    }, { passive: true });
    bb.querySelector('[data-bbar-x]').addEventListener('click', function () { bbOff = true; bbShow(false); try { sessionStorage.setItem('mmm-bbar', '0'); } catch (x) {} });
  }

  // Khách nói gì: bấm ảnh để phóng to
  var kd = document.querySelector('.kn-dlg');
  if (kd && kd.showModal) {
    var kback = null;
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-kn]');
      if (b) { kback = b; kd.querySelector('img').src = b.getAttribute('data-kn'); kd.showModal(); return; }
      if (e.target === kd || (e.target.closest && e.target.closest('.kn-x'))) kd.close();
    });
    kd.addEventListener('close', function () { if (kback) kback.focus(); });
  }

  badge();
  window.MMM = { cart: cart, totals: totals, priceItem: priceItem, data: function () { return D; } };
})();

/* Góc Mướt: xem tất cả / thu gọn bài trong chuyên mục */
document.querySelectorAll('.bl-more').forEach(function(b){b.addEventListener('click',function(){var s=b.closest('.bl-sec');var o=s.classList.toggle('open');b.setAttribute('aria-expanded',o);if(!o){var h=s.querySelector('.bl-sh');if(h&&h.getBoundingClientRect().top<0)s.scrollIntoView({behavior:'smooth',block:'start'});}});});
