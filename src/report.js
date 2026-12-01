(() => {
'use strict';
const D = JSON.parse(document.getElementById('data').textContent);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S16 = 125, BEAT = 500, S32 = 62.5;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const back = (t, s = 1.3) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); };
const eo = t => 1 - Math.pow(1 - clamp(t), 3);
const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const mulberry = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
const qb = (a, c, b, t) => ({ x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });
// control point on the same side of every chord, so paths of one kind all bend the same way
const ctrl = (a, b, k = 0.24) => ({ x: (a.x + b.x) / 2 + (b.y - a.y) * k, y: (a.y + b.y) / 2 - (b.x - a.x) * k });
const BACK = getComputedStyle(document.documentElement).getPropertyValue('--back').trim() || 'cubic-bezier(.34,1.4,.64,1)';
const barH = () => ($('.bar')?.offsetHeight || 48);
const byId = Object.fromEntries(D.phones.map(p => [p.id, p]));

/* ── toast ── */
const toastEl = $('.toast'); let toastT = 0;
function toast(msg) {
  if (!toastEl) return;
  toastEl.querySelector('span').textContent = msg;
  toastEl.classList.remove('on'); void toastEl.offsetWidth; toastEl.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600);
}

/* ── a number out of glyph noise: digits lock right to left, one per sixteenth ── */
const GLYPH = '0123456789#%/*+=<>?$&@ABCDEFXZ';
function scramble(el, lead = BEAT) {
  return new Promise(done => {
    if (!el || RM) { done(); return; }
    const text = el.dataset.text || el.textContent, chars = [...text];
    el.textContent = '';
    const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text;
    const box = document.createElement('span'); box.setAttribute('aria-hidden', 'true');
    el.append(sr, box);
    const cs = chars.map(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; box.appendChild(s); return s; });
    const ws = cs.map(s => s.getBoundingClientRect().width);
    cs.forEach((s, i) => { s.style.width = ws[i] + 'px'; });
    const n = cs.length, digit = chars.map(c => /[0-9]/.test(c));
    const locks = cs.map((_, i) => lead + (n - 1 - i) * S16), locked = new Array(n).fill(false);
    const t0 = performance.now();
    const tick = now => {
      const t = now - t0, f = Math.floor(t * 24 / 1000); let all = true;
      cs.forEach((s, i) => {
        if (locked[i]) return;
        if (t < locks[i]) {
          all = false;
          if (digit[i]) { s.classList.add('nz'); s.classList.remove('pre'); s.textContent = GLYPH[Math.floor(hash(f * 13.7 + i * 91.3) * GLYPH.length)]; }
          else s.classList.add('pre');
        } else {
          locked[i] = true; s.classList.remove('nz', 'pre'); s.textContent = chars[i];
          s.animate([{ transform: 'translateY(-.12em)' }, { transform: 'translateY(.035em)', offset: .45 }, { transform: 'translateY(-.012em)', offset: .75 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
        }
      });
      if (all) done(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
function spawnIn(root) {
  $$('.sp', root).forEach((el, i) => { el.style.transitionDelay = (i * S32) + 'ms'; el.classList.add('on'); });
}

/* ── enter triggers ── */
const enterFns = new Map();
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  for (const e of es) if (e.isIntersecting) { const f = enterFns.get(e.target); io.unobserve(e.target); enterFns.delete(e.target); f && f(); }
}, { rootMargin: '0px 0px -22% 0px' }) : null;
function onEnter(el, f) { if (!el) return; if (RM || !io) { f(); return; } enterFns.set(el, f); io.observe(el); }

/* ── top bar: the status dot slides to the section in view ── */
const links = $$('.bar-idx a'), dot = $('.bar-dot'), nowEl = $('.bar-now'), navSecs = $$('main [data-nav]');
let curNav = '';
function navUpdate() {
  const y = innerHeight * 0.4; let n = navSecs[0]?.dataset.nav || '';
  for (const s of navSecs) if (s.getBoundingClientRect().top < y) n = s.dataset.nav;
  if (n === curNav) return; curNav = n;
  links.forEach(a => {
    if (a.dataset.n === n) { a.setAttribute('aria-current', 'true'); if (dot) dot.style.transform = `translateX(${a.offsetLeft + a.offsetWidth / 2 - 2}px)`; }
    else a.removeAttribute('aria-current');
  });
  if (nowEl) { const a = links.find(a => a.dataset.n === n); nowEl.textContent = `${n} / ${String(links.length).padStart(2, '0')}${a ? ' · ' + a.dataset.label : ''}`; }
}

function pinProgress(sec) {
  const r = sec.getBoundingClientRect(), b = barH(), total = Math.max(1, r.height - (innerHeight - b));
  return { p: clamp((b - r.top) / total), vis: r.bottom > 0 && r.top < innerHeight };
}

/* ── 02 the noise → the field ── */
// an "A · B" spec line wider than its tile drops " · B"
const wide = li => !!li.querySelector('.x') && li.scrollWidth > li.clientWidth + 1;
function trimSpecs(root) {
  const lis = $$('.ft-specs li', root); lis.forEach(li => li.classList.remove('trim'));
  lis.filter(wide).forEach(li => li.classList.add('trim'));
}

function setupField() {
  const sec = $('#field'); if (!sec) return null;
  if (RM) { const t = () => trimSpecs(sec); t(); return { tick() {}, resize: t }; }
  const stage = $('.field-stage', sec), layer = $('.claims', sec), roll = $('.roll', sec), tiles = $$('.ftile', sec);
  let C = [], snapped = false, lastP = -1;
  // a line whose bottom would pass the tile's bottom padding (it may use up to half of it, 6 px at most) is cut, with every line after it
  function fit() {
    $$('.cut, .trim', sec).forEach(e => e.classList.remove('cut', 'trim'));
    const cut = [], trim = [];
    for (const t of tiles) {
      const cs = getComputedStyle(t); if (cs.display === 'none') continue;
      const pb = parseFloat(cs.paddingBottom), lim = t.getBoundingClientRect().bottom - parseFloat(cs.borderBottomWidth) - pb + Math.min(6, pb / 2) + 0.5;
      const lines = $$('.ft-meta, .ft-specs li', t).filter(e => getComputedStyle(e).display !== 'none');
      const k = lines.findIndex(e => e.getBoundingClientRect().bottom > lim);
      if (k >= 0) cut.push(...lines.slice(k));
      trim.push(...lines.filter(wide));
    }
    cut.forEach(e => e.classList.add('cut'));
    trim.forEach(e => e.classList.add('trim'));
  }
  function build() {
    C.forEach(c => c.anim && c.anim.cancel());
    layer.textContent = ''; C = [];
    fit();
    const W = stage.clientWidth, H = stage.clientHeight, small = W < 640;
    const lis = $$('.ftile:not(.pad) .ft-specs li', sec).filter(li => getComputedStyle(li).display !== 'none');
    const rnd = mulberry(45000);
    const order = lis.map(li => ({ li, r: rnd() })).sort((a, b) => a.r - b.r).map(o => o.li);
    const M = order.length, placed = [];
    order.forEach((li, k) => {
      const el = document.createElement('span'); el.className = 'claim'; el.setAttribute('aria-hidden', 'true');
      el.textContent = li.dataset.claim || li.textContent;
      const b = rnd(), fs = small ? 11 + Math.round(b * b * 8) : 13 + Math.round(b * b * 15);
      el.style.setProperty('--fs', fs + 'px');
      layer.appendChild(el);
      const w = el.offsetWidth, h = el.offsetHeight;
      let best = null, bestD = -1;
      for (let c = 0; c < 16; c++) {
        const x = rnd() * Math.max(1, W - w), y = rnd() * Math.max(1, H - h), cx = x + w / 2, cy = y + h / 2;
        let d = 1e9; for (const p of placed) d = Math.min(d, Math.hypot((cx - p.x) * 0.7, cy - p.y));
        if (d > bestD) { bestD = d; best = { x, y, cx, cy }; }
      }
      placed.push({ x: best.cx, y: best.cy });
      C.push({ el, li, k, x: best.x, y: best.y, w, h, fs, rot: (rnd() * 2 - 1) * 9, p0: -0.03 + 0.5 * Math.sqrt(k / M), anim: null });
    });
    $$('.ft-specs li', sec).forEach(li => li.classList.toggle('on', snapped));
    if (snapped) C.forEach(c => c.el.classList.add('gone'));
    lastP = -1;
  }
  function snap(on) {
    snapped = on; roll.classList.toggle('flip', on);
    const sr = stage.getBoundingClientRect();
    C.forEach(c => {
      if (on) {
        // a cut line's claim flies to the last line still showing in its tile and fades there
        const cut = c.li.classList.contains('cut');
        const to = cut ? $$('.ft-name, .ft-meta:not(.cut), .ft-specs li:not(.cut)', c.li.closest('.ftile')).filter(e => getComputedStyle(e).display !== 'none').pop() : c.li;
        const range = document.createRange(); range.selectNodeContents(to);
        const tr = range.getBoundingClientRect(), lr = to.getBoundingClientRect();
        const s = parseFloat(getComputedStyle(to).fontSize) / c.fs;
        const P0 = { x: c.x, y: c.y };
        const P1 = { x: tr.left - sr.left - (0.68 * c.fs + 1) * s, y: lr.top - sr.top + lr.height / 2 - c.h * s / 2 };
        const K = ctrl(P0, P1, 0.2), kf = [];
        for (let i = 0; i <= 14; i++) {
          const u = i / 14, P = qb(P0, K, P1, back(u)), calm = u >= 0.8;
          kf.push({ offset: u, opacity: cut ? Math.min(1, (1 - u) / 0.3) : 1,
            transform: `translate(${P.x.toFixed(1)}px,${P.y.toFixed(1)}px) rotate(${lerp(c.rot, 0, eo(u * 1.35)).toFixed(2)}deg) scale(${lerp(1, s, eo(u)).toFixed(4)})`,
            color: u < 0.5 ? '#FF4D4D' : calm ? '#A7AFBF' : '#C98F8F',
            borderColor: calm ? 'rgba(255,77,77,0)' : 'rgba(255,77,77,.4)',
            backgroundColor: calm ? 'rgba(36,10,12,0)' : 'rgba(36,10,12,.78)',
            boxShadow: calm ? '0 0 22px rgba(255,77,77,0)' : '0 0 22px rgba(255,77,77,.13)' });
        }
        c.el.classList.remove('gone');
        c.anim = c.el.animate(kf, { duration: BEAT, delay: hash(c.k * 3.7) * S16, easing: 'linear', fill: 'both' });
        c.anim.onfinish = () => { if (!snapped) return; c.el.classList.add('gone'); c.li.classList.add('on'); };
      } else {
        c.li.classList.remove('on'); c.el.classList.remove('gone');
        if (c.anim) { const a = c.anim; a.onfinish = () => a.cancel(); a.playbackRate = 1.33; a.reverse(); c.anim = null; }
      }
    });
  }
  function update(p) {
    if (p === lastP) return; lastP = p;
    if (!snapped) for (const c of C) {
      const s = seg(p, c.p0, c.p0 + 0.035);
      c.el.style.opacity = s > 0 ? Math.min(1, s * 5) : 0;
      c.el.style.transform = `translate(${c.x.toFixed(1)}px,${(c.y + (1 - back(s)) * -18).toFixed(1)}px) rotate(${c.rot.toFixed(2)}deg)`;
    }
    tiles.forEach((t, j) => {
      const a = 0.48 + j * 0.008, q = seg(p, a, a + 0.05);
      t.style.opacity = q > 0 ? Math.min(1, q * 3) : 0;
      t.style.transform = q > 0 && q < 1 ? `translateY(${((1 - back(q)) * -30).toFixed(1)}px)` : '';
    });
    if (!snapped && p >= 0.68) snap(true); else if (snapped && p < 0.6) snap(false);
  }
  build();
  return {
    tick() { const { p, vis } = pinProgress(sec); if (vis || lastP < 0) update(p); },
    resize() { build(); update(pinProgress(sec).p); },
  };
}

/* ── 04 boards: the leader's number locks, rows stream out of it along curved trails ── */
function streamRows(host, rows, src, hue) {
  if (RM || !rows.length) return;
  const hr = host.getBoundingClientRect(), sr = (src || host).getBoundingClientRect();
  const S = { x: sr.left - hr.left + Math.min(sr.width * 0.85, sr.width - 8), y: sr.top - hr.top + sr.height * 0.55 };
  const cv = document.createElement('canvas'); cv.className = 'trails'; cv.setAttribute('aria-hidden', 'true');
  cv.width = host.offsetWidth; cv.height = host.offsetHeight; cv.style.width = cv.width + 'px'; cv.style.height = cv.height + 'px';
  host.appendChild(cv);
  const g = cv.getContext('2d'); g.lineCap = 'round';
  const items = rows.map((row, i) => {
    const rr = row.getBoundingClientRect();
    const A = { x: rr.left - hr.left + 16, y: rr.top - hr.top + rr.height / 2 }, K = ctrl(S, A, 0.16), delay = i * S32;
    const kf = [];
    for (let j = 0; j <= 12; j++) { const u = j / 12, P = qb(S, K, A, back(u)); kf.push({ offset: u, transform: `translate(${(P.x - A.x).toFixed(1)}px,${(P.y - A.y).toFixed(1)}px)`, opacity: Math.min(1, u * 5) }); }
    row.animate(kf, { duration: BEAT, delay, easing: 'linear', fill: 'backwards' });
    return { A, K, delay };
  });
  const t0 = performance.now(), end = items[items.length - 1].delay + BEAT + 300;
  const draw = now => {
    const t = now - t0; g.clearRect(0, 0, cv.width, cv.height);
    for (const it of items) {
      const u = (t - it.delay) / BEAT; if (u <= 0) continue;
      const head = back(Math.min(1, u)), tail = u < 1 ? clamp(head - 0.55) : lerp(0.45, 1, clamp((t - it.delay - BEAT) / 250));
      if (head - tail < 0.01) continue;
      let prev = qb(S, it.K, it.A, tail);
      for (let j = 1; j <= 14; j++) {
        const a = j / 14, P = qb(S, it.K, it.A, lerp(tail, head, a));
        g.strokeStyle = rgba(hue, 0.16 * a); g.lineWidth = 7 * a; g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(P.x, P.y); g.stroke();
        g.strokeStyle = rgba(hue, 0.85 * a * a); g.lineWidth = 0.8 + 2 * a; g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(P.x, P.y); g.stroke();
        prev = P;
      }
    }
    if (t < end) requestAnimationFrame(draw); else cv.remove();
  };
  requestAnimationFrame(draw);
}
function setupBoard(sec) {
  const L = $('.board-l', sec), R = $('.board-r', sec), num = $('.lead .num', sec), hue = sec.dataset.hue || '#7E9BC8';
  if (!RM) { L.classList.add('pre-num'); R.classList.add('pre-rows'); }
  onEnter(L, () => { L.classList.remove('pre-num'); spawnIn(L); scramble(num); });
  onEnter(R, () => { const rows = $$('.row', R); streamRows(sec, rows, num, hue); R.classList.remove('pre-rows'); });
}

/* ── 05 value map ── */
function renderVMap(animate) {
  const box = $('.vmap-box'); if (!box) return;
  const W = Math.max(280, box.clientWidth - 24), small = W < 620;
  const H = Math.round(small ? W * 1.2 : W * 0.5);
  const m = { l: small ? 38 : 56, r: small ? 10 : 28, t: 28, b: 44 };
  const P = D.phones.filter(p => p.price && p.q != null);
  const xs = P.map(p => p.price), ys = P.map(p => p.q);
  const x0 = Math.floor((Math.min(...xs) - 1000) / 5000) * 5000, x1 = Math.ceil((Math.max(...xs, D.cap) + 1000) / 5000) * 5000;
  const y0 = Math.floor(Math.min(...ys) * 2 - 0.6) / 2, y1 = Math.ceil(Math.max(...ys) * 2 + 0.4) / 2;
  const X = v => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r), Y = v => m.t + (1 - (v - y0) / (y1 - y0)) * (H - m.t - m.b);
  const best = byId[D.best_ratio_id];
  const meas = document.createElement('canvas').getContext('2d'); meas.font = `500 ${small ? 11 : 12}px Inter`;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(D.vmap_label)}">`;
  const ystep = (y1 - y0) > 3 ? 1 : 0.5;
  for (let v = Math.ceil(y0 / ystep) * ystep; v <= y1 + 1e-9; v += ystep) s += `<line class="vm-gl" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="vm-t" x="${m.l - 10}" y="${Y(v) + 4}" text-anchor="end">${v.toFixed(1)}</text>`;
  const xstep = small ? 10000 : 5000;
  for (let v = Math.ceil(x0 / xstep) * xstep; v <= x1; v += xstep) s += `<line class="vm-gl" y1="${m.t}" y2="${H - m.b}" x1="${X(v)}" x2="${X(v)}"/><text class="vm-t" x="${X(v)}" y="${H - m.b + 22}" text-anchor="middle">₹${v / 1000}K</text>`;
  s += `<line class="vm-ax" x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}"/>`;
  s += `<text class="vm-t" x="${W - m.r}" y="${H - 6}" text-anchor="end">PRICE →</text><text class="vm-t" x="${m.l - 10}" y="${m.t - 14}" text-anchor="start">ALL-ROUND SCORE ↑</text>`;
  s += `<line class="vm-cap" x1="${X(D.cap)}" x2="${X(D.cap)}" y1="${m.t}" y2="${H - m.b}"/><text class="vm-t" x="${X(D.cap) - 6}" y="${m.t + 12}" text-anchor="end">CAP ₹45,000</text>`;
  const boxes = [];
  if (best) {
    const k = best.q / best.price, xa = Math.max(x0, y0 / k), xb = Math.min(x1, y1 / k);
    if (xb > xa) {
      s += `<line class="vm-iso" x1="${X(xa)}" y1="${Y(k * xa)}" x2="${X(xb)}" y2="${Y(k * xb)}"/>`;
      if (!small) { const lx = X(xa) + 8, ly = Y(k * xa) - 8; s += `<text class="vm-t" x="${lx}" y="${ly}">SAME SCORE PER ₹ AS THE ${esc(best.short.toUpperCase())}</text>`; boxes.push({ x: lx, y: ly - 11, w: 330, h: 14 }); }
    }
  }
  const pts = P.map(p => ({ p, x: X(p.price), y: Y(p.q) }));
  pts.forEach(o => boxes.push({ x: o.x - 7, y: o.y - 7, w: 14, h: 14 }));
  const hit = (a) => boxes.some(b => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y);
  const order = [...pts].sort((a, b) => (b.p.id === D.best_ratio_id) - (a.p.id === D.best_ratio_id) || b.p.q - a.p.q);
  const lab = new Map();
  for (const o of order) {
    const t = small ? o.p.short : o.p.name, tw = meas.measureText(t).width, th = 13, d = 10;
    const cand = [[d, -th / 2], [-d - tw, -th / 2], [-tw / 2, -d - th], [-tw / 2, d], [d, -th - 4], [d, 4], [-d - tw, -th - 4], [-d - tw, 4]];
    let pick = null;
    for (const [dx, dy] of cand) { const b = { x: o.x + dx, y: o.y + dy, w: tw, h: th }; if (b.x < 2 || b.x + b.w > W - 2 || b.y < 2 || b.y + b.h > H - m.b - 2) continue; if (!hit(b)) { pick = b; break; } }
    if (pick) { boxes.push(pick); lab.set(o.p.id, { ...pick, t }); }
  }
  pts.forEach((o, i) => {
    const isBest = o.p.id === D.best_ratio_id, st = o.p.status !== 'in', L = lab.get(o.p.id);
    s += `<g class="vm-g${animate ? ' pre' : ''}" style="transition-delay:${animate ? i * S32 : 0}ms"><title>${esc(o.p.name)} · ₹${o.p.price.toLocaleString('en-IN')} · all-round ${o.p.q.toFixed(2)}${st ? ' · stretch' : ''}</title>`;
    s += `<circle class="vm-dot${st ? ' st' : ''}${isBest ? ' best' : ''}" cx="${o.x.toFixed(1)}" cy="${o.y.toFixed(1)}" r="${small ? 5 : 6}"/>`;
    if (L) s += `<text class="vm-lbl${st ? ' st' : ''}${isBest ? ' best' : ''}" x="${L.x.toFixed(1)}" y="${(L.y + 10.5).toFixed(1)}" style="font-size:${small ? 11 : 12}px">${esc(L.t)}</text>`;
    s += `</g>`;
  });
  s += `</svg>`;
  box.innerHTML = s;
}
function setupVMap() {
  const box = $('.vmap-box'); if (!box) return;
  renderVMap(!RM);
  onEnter(box, () => $$('.vm-g.pre', box).forEach(g => g.classList.remove('pre')));
}

/* ── 06 matrix: one selected column, the only accent on that screen ── */
function setupMatrix() {
  const mx = $('.mx'); if (!mx) return;
  const sel = (c, say) => {
    $$('.sel', mx).forEach(e => e.classList.remove('sel'));
    $$(`[data-c="${c}"]`, mx).forEach(e => e.classList.add('sel'));
    $$('thead button', mx).forEach(b => b.setAttribute('aria-pressed', String(b.closest('th').dataset.c === String(c))));
    if (say) toast(`Column highlighted · ${$(`thead th[data-c="${c}"]`, mx).dataset.name}`);
  };
  $$('thead th[data-c] button', mx).forEach(b => b.addEventListener('click', () => sel(b.closest('th').dataset.c, true)));
  sel(mx.dataset.sel, false);
}

/* ── 07 dossiers: a tile expands into a panel and collapses back into its own slot ── */
function setupDossiers() {
  const dlg = $('dialog.dossier'); if (!dlg || !dlg.showModal) return;
  const inner = $('.dlg-in', dlg), body = $('.dlg-body', dlg);
  let from = null, closing = false;
  const rectClip = (r, R) => `inset(${(r.top - R.top).toFixed(1)}px ${(R.right - r.right).toFixed(1)}px ${(R.bottom - r.bottom).toFixed(1)}px ${(r.left - R.left).toFixed(1)}px round 14px)`;
  function open(btn) {
    const tpl = document.getElementById('d-' + btn.dataset.id); if (!tpl) return;
    from = btn; body.replaceChildren(tpl.content.cloneNode(true));
    dlg.showModal(); inner.scrollTop = 0;
    if (RM) return;
    const r = btn.getBoundingClientRect(), R = inner.getBoundingClientRect();
    inner.animate([{ clipPath: rectClip(r, R) }, { clipPath: 'inset(0px 0px 0px 0px round 14px)' }], { duration: 375, easing: BACK });
    try { dlg.animate({ opacity: [0, 1] }, { duration: 160, pseudoElement: '::backdrop' }); } catch {}
    $$('.sp', body).forEach((el, i) => { el.style.transitionDelay = (180 + i * S32) + 'ms'; requestAnimationFrame(() => el.classList.add('on')); });
    scramble($('.dg-ov .n', body), 300);
  }
  function close() {
    if (closing || !dlg.open) return;
    const done = () => { closing = false; dlg.close(); body.replaceChildren(); from && from.focus({ preventScroll: true }); };
    if (RM || !from) { done(); return; }
    closing = true;
    const r = from.getBoundingClientRect(), R = inner.getBoundingClientRect();
    try { dlg.animate({ opacity: [1, 0] }, { duration: 250, pseudoElement: '::backdrop', fill: 'forwards' }); } catch {}
    const a = inner.animate([{ clipPath: 'inset(0px 0px 0px 0px round 14px)' }, { clipPath: rectClip(r, R) }], { duration: 300, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    a.onfinish = () => { done(); a.cancel(); };
  }
  $$('.dtile').forEach(b => b.addEventListener('click', () => open(b)));
  $('.dlg-x', dlg).addEventListener('click', close);
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
}

/* ── 08 weights ── */
function setupWeights() {
  const box = $('#weights'); if (!box) return;
  const inputs = $$('input[type=range]', box), list = $('.w-list', box), reset = $('.w-reset', box);
  const rows = new Map($$('.row', list).map(r => [r.dataset.id, r]));
  let lead = rows.keys().next().value;
  const Wt = {};
  const label = id => D.cats.find(c => c.id === id).short;
  const paint = i => { const v = +i.value; Wt[i.dataset.cat] = v; i.style.setProperty('--p', (v / +i.max * 100) + '%'); i.closest('.w-it').querySelector('output').textContent = '×' + (v % 1 ? v.toFixed(1) : v); };
  inputs.forEach(paint);
  const score = p => { let s = 0, w = 0; for (const c of D.cats) { const v = p.scores[c.id]; if (v == null || !Wt[c.id]) continue; s += Wt[c.id] * v; w += Wt[c.id]; } return w ? s / w : null; };
  function apply(msg) {
    if (!Object.values(Wt).some(v => v > 0)) { toast('Give at least one category some weight'); return; }
    const P = D.phones.filter(p => p.status === 'in').map(p => ({ p, s: score(p) })).sort((a, b) => (b.s ?? -1) - (a.s ?? -1) || a.p.price - b.p.price);
    const first = new Map([...rows].map(([id, r]) => [id, r.getBoundingClientRect().top]));
    P.forEach((o, i) => {
      const r = rows.get(o.p.id); if (!r) return;
      r.querySelector('.r-n').textContent = String(i + 1).padStart(2, '0');
      r.querySelector('.r-sc').textContent = o.s == null ? '—' : o.s.toFixed(1);
      r.querySelector('.r-bar i').style.setProperty('--w', o.s == null ? 0 : (o.s / 10).toFixed(3));
      r.classList.toggle('top', i === 0);
      list.appendChild(r);
    });
    if (!RM) rows.forEach((r, id) => {
      const dy = first.get(id) - r.getBoundingClientRect().top; if (Math.abs(dy) < 1) return;
      const A = { x: 0, y: dy }, B = { x: 0, y: 0 }, K = { x: Math.min(140, 24 + Math.abs(dy) * 0.3), y: dy / 2 }, kf = [];
      for (let j = 0; j <= 12; j++) { const u = j / 12, P = qb(A, K, B, back(u)); kf.push({ offset: u, transform: `translate(${P.x.toFixed(1)}px,${P.y.toFixed(1)}px)` }); }
      r.animate(kf, { duration: BEAT, easing: 'linear' });
    });
    const top = P[0].p;
    if (msg) toast(`${msg} · ${top.id === lead ? top.name + ' stays #1' : '#1 is now ' + top.name}`);
    lead = top.id;
  }
  inputs.forEach(i => i.addEventListener('input', () => { paint(i); apply(`${label(i.dataset.cat)} ×${+i.value % 1 ? (+i.value).toFixed(1) : +i.value}`); }));
  reset && reset.addEventListener('click', () => { inputs.forEach(i => { i.value = 1; paint(i); }); apply('Equal weights'); });
  if (!RM) { list.classList.add('pre-rows'); onEnter(list, () => { streamRows(box, $$('.row', list), $('.w-sl', box), '#8DB4C4'); list.classList.remove('pre-rows'); }); }
}

/* ── 09 verdict: put away one tile per step, worst first, until one is left lit ── */
function setupVerdict() {
  const sec = $('#verdict'); if (!sec) return null;
  const tiles = $$('.v-tile', sec), win = tiles.find(t => t.hasAttribute('data-win')), roll = $('.roll', sec);
  const order = tiles.filter(t => t !== win).sort((a, b) => +a.dataset.out - +b.dataset.out);
  // a tile too short for its bottom row (price, score) loses it, then on phones the brand line; every tile alike, so the grid stays even
  function fitV() {
    $$('.cut', sec).forEach(e => e.classList.remove('cut'));
    if (!tiles.length) return;
    const pb = parseFloat(getComputedStyle(tiles[0]).paddingBottom);
    const short = t => { let b = 0; for (const e of t.children) if (e.offsetParent) b = Math.max(b, e.offsetTop + e.offsetHeight); return b > t.clientHeight - pb + Math.min(4, pb / 2); };
    for (const sel of ['.ft-meta, .v-sc', '.br']) {
      if (!tiles.some(short)) break;
      tiles.forEach(t => $$(sel, t).forEach(e => e.classList.add('cut')));
    }
  }
  fitV();
  if (RM) { win && win.classList.add('win'); roll && roll.classList.add('flip'); return { tick() {}, resize: fitV }; }
  const M = Math.max(1, order.length), span = 0.78;
  let lastP = -1;
  function update(p) {
    if (p === lastP) return; lastP = p;
    order.forEach((t, k) => {
      const a = 0.05 + k * span / M, q = seg(p, a, a + span / M * 1.5);
      t.style.transform = q > 0 ? `scaleY(${(1 - eo(seg(q, 0, 0.8)) * 0.985).toFixed(4)})` : '';
      t.style.opacity = q >= 1 ? 0 : 1 - seg(q, 0.8, 1);
    });
    const done = p >= 0.86;
    win && win.classList.toggle('win', done);
    roll && roll.classList.toggle('flip', done);
  }
  return { tick() { const { p, vis } = pinProgress(sec); if (vis || lastP < 0) update(p); }, resize() { lastP = -1; fitV(); update(pinProgress(sec).p); } };
}

/* ── boot ── */
async function boot() {
  try { await document.fonts.ready; } catch {}
  document.documentElement.classList.add('js');
  const pins = [setupField(), setupVerdict()].filter(Boolean);
  $$('.board').forEach(setupBoard);
  const ans = $('#answer');
  if (ans) { if (!RM) ans.classList.add('pre-num'); onEnter($('.ans-grid', ans), () => { ans.classList.remove('pre-num'); spawnIn(ans); scramble($('.ans-big .num', ans), 375); }); }
  onEnter($('#value-map .sec-h'), () => spawnIn($('#value-map .sec-h')));
  setupVMap(); setupMatrix(); setupDossiers(); setupWeights();
  $$('.sec-h').forEach(h => onEnter(h, () => spawnIn(h)));
  let ticking = false;
  const frame = () => { ticking = false; navUpdate(); pins.forEach(p => p.tick()); };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  let rz = 0, lastW = innerWidth;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const wch = innerWidth !== lastW; lastW = innerWidth; pins.forEach(p => p.resize()); if (wch) renderVMap(false); curNav = ''; navUpdate(); }, 150); });
  frame();
  const capNum = $('.cap-num');
  if (!RM && capNum) {
    await wait(120);
    await scramble(capNum);
    capNum.classList.add('go');
    $$('.cap .lr').forEach(e => e.classList.add('go'));
  }
  window.__reportReady = true;
}
boot();
})();
