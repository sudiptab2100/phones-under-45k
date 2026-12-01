// Build the report: data/phones.json (+ data/copy.json) → scores → one self-contained HTML file, data/scored.json and FACTS.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATS, scoreAll, LEAD, METRIC, lead as mkLead, esc, inr, thou, sc1, mil, num, ipLabel, ipScore, ipTop, sensorLabel, untilYear, MIN_COVER } from './cats.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = f => fs.readFileSync(path.resolve(ROOT, f), 'utf8');
const DATA = process.env.REPORT_DATA || 'data/phones.json', COPY = process.env.REPORT_COPY || 'data/copy.json';
const data = JSON.parse(rd(DATA));
const copy = fs.existsSync(path.resolve(ROOT, COPY)) ? JSON.parse(rd(COPY)) : {};
const OUT = process.env.REPORT_OUT || 'phones-under-45k.html';

/* ── check the data before anything is drawn ── */
const P = data.phones, CAP = data.cap || 45000, SM = data.stretch_margin ?? 2000, problems = [];
const ids = new Set();
for (const p of P) {
  for (const k of ['id', 'brand', 'name', 'short', 'price', 'status', 'store']) if (p[k] == null || p[k] === '') problems.push(`${p.id || p.name}: missing ${k}`);
  if (ids.has(p.id)) problems.push(`duplicate id ${p.id}`); ids.add(p.id);
  if (!['in', 'stretch'].includes(p.status)) problems.push(`${p.id}: status must be in|stretch`);
  if (p.status === 'in' && p.price > CAP) problems.push(`${p.id}: marked in but ₹${p.price} > cap`);
  if (p.status === 'stretch' && !(p.price > CAP && p.price <= CAP + SM)) problems.push(`${p.id}: stretch means over the cap by at most ₹${SM}, but the selling price is ₹${p.price}`);
}
if (problems.length) { console.error('data problems:\n  ' + problems.join('\n  ')); process.exit(1); }

const { sorted, bestRatioId } = scoreAll(P, { asOf: data.checked });
const IN = P.filter(p => p.status === 'in'), ST = P.filter(p => p.status !== 'in');
const brands = [...new Set(P.map(p => p.brand))];
const pick = sorted.overall[0];
const win = Object.fromEntries(CATS.map(c => [c.id, sorted[c.id][0]]));
const pad2 = n => String(n).padStart(2, '0');
const u = (v, suf = '', pre = '') => (v == null || v === '') ? '—' : `${pre}${v}${suf}`;
const upd = (p, k, unit) => num(p[k]) == null ? '—' : `${p[k]} ${unit}${untilYear(p, k) ? `, to ${untilYear(p, k)}` : ''}`;
// copy is raw HTML; a number never wraps away from its unit
const C = (k, d) => { const v = k.split('.').reduce((o, x) => o?.[x], copy) ?? d; return typeof v === 'string' ? v.replace(/(\d) (h|W|mAh|nits|Hz|g|mm|MP|GB|TB|min)(?![\w-])/g, '$1\u00a0$2') : v; };
const NUMW = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const words = n => NUMW[n] || String(n);
const Words = n => { const w = words(n); return w[0].toUpperCase() + w.slice(1); };
const byName = [...P].sort((a, b) => a.name.localeCompare(b.name));
// sources: a value may be one URL or a list; links are labelled by site
const SITE = { '91mobiles': '91mobiles', gadgets360: 'Gadgets 360', pricekeeda: 'Pricekeeda', nanoreview: 'nanoreview', beebom: 'Beebom', digit: 'Digit', smartprix: 'Smartprix', notebookcheck: 'NotebookCheck', oneplus: 'OnePlus.in', iqoo: 'iQOO', mymobileindia: 'MyMobileIndia', gizmochina: 'Gizmochina', paidfreedroid: 'PaidFreeDroid' };
const site = url => { try { const h = new URL(url).hostname.replace(/^(www|gadgets)\./, ''); const k = h.split('.')[0]; return SITE[k] || h; } catch { return url; } };
const urls = v => (Array.isArray(v) ? v : [v]).filter(Boolean);
const srcOf = (...vs) => { for (const v of vs) if (urls(v).length) return urls(v); return []; };
const outlets = p => p.expert?.by || [];
const notes = data.no_model_brands || [];
const slots = Math.ceil((P.length + notes.length) / 4) * 4;

/* ── 00 top bar ── */
const NAV = [['01', 'The cap', '#cap'], ['02', 'The field', '#field'], ['03', 'Short answer', '#answer'], ['04', 'Categories', '#cat-perf'], ['05', 'Value map', '#value-map'],
  ['06', 'Matrix', '#matrix'], ['07', 'Dossiers', '#dossiers'], ['08', 'Weights', '#weights'], ['09', 'Verdict', '#verdict'], ['10', 'Method', '#method']];
const bar = `<header class="bar"><a class="bar-k" href="#cap">Phones under ${esc(inr(CAP).replace(',000', 'K'))}<span class="hide-s"><span class="sep">/</span>India · ${esc(data.checked)}</span></a>
<nav class="bar-idx" aria-label="Sections">${NAV.map(([n, l, h]) => `<a href="${h}" data-n="${n}" data-label="${esc(l)}" aria-label="${n} · ${esc(l)}">${n}<span class="lbl" aria-hidden="true">${esc(l)}</span></a>`).join('')}<i class="bar-dot" aria-hidden="true"></i></nav>
<span class="bar-now" aria-hidden="true"></span></header>`;

/* ── 01 the cap ── */
const cap = `<section class="cap" id="cap" data-nav="01" aria-label="The price cap">
<h1 class="cap-h"><span class="cap-num sheen" data-text="${esc(inr(CAP))}">${esc(inr(CAP))}</span><span class="cap-sub lr">${C('cap_sub', 'The best phones on sale in India right now, without crossing it.')}</span></h1>
<p class="cap-status lr"><b>${P.length}</b> phones · <b>${brands.length}</b> brands · <b>7</b> categories · prices checked <b>${esc(data.checked)}</b></p>
<a class="cap-go" href="#field">Scroll ↓</a></section>`;

/* ── 02 the field: each phone's three loudest claims, and the plain line each one becomes ── */
function claimsOf(p) {
  if (Array.isArray(p.claims) && p.claims.length && typeof p.claims[0] === 'object') return p.claims.slice(0, 3);
  const L = [], add = (s, claim, line) => L.push({ s, claim, line });
  if (num(p.battery_mah) >= 5500) add(p.battery_mah / 7000, `${thou(p.battery_mah)} mAh`, `${thou(p.battery_mah)} mAh${num(p.wired_w) ? ` · ${p.wired_w} W wired` : ''}`);
  if (ipScore(p.ip) >= .85) add(.6 + ipScore(p.ip) * .4, ipTop(p.ip), `${ipLabel(p.ip)} rated`);
  if (num(p.main_mp) >= 100) add(.55 + p.main_mp / 400, `${p.main_mp} MP`, `${p.main_mp} MP main · ${sensorLabel(p.main_size_den) || ''} sensor`);
  if (num(p.tele_x) >= 2) add(.86, `${p.tele_x}× zoom`, `${u(p.tele_mp, ' MP')} ${p.tele_x}× telephoto`);
  if (num(p.wired_w) >= 65) add(p.wired_w / 125, `${p.wired_w} W`, `${p.wired_w} W wired charging`);
  if (num(p.peak_nits) >= 2500) add(p.peak_nits / 6500, `${thou(p.peak_nits)} nits`, `${thou(p.peak_nits)} nits peak, as published`);
  if (num(p.refresh_hz) > 120) add(.8, `${p.refresh_hz} Hz`, `${p.refresh_hz} Hz ${p.panel || 'display'}`);
  if (num(p.os_years) >= 5) add(.4 + p.os_years / 14, `${p.os_years} years of updates`, untilYear(p, 'sec_years') ? (untilYear(p, 'os_years') === untilYear(p, 'sec_years') ? `Android and security to ${untilYear(p, 'os_years')}` : `Android to ${untilYear(p, 'os_years')} · patches to ${untilYear(p, 'sec_years')}`) : `${p.os_years} yrs Android · ${u(p.sec_years)} yrs security`);
  if (p.soc) add(.45 + (num(p.antutu) || 0) / 8e6, p.soc, `${p.soc}${num(p.antutu) ? ` · ${mil(p.antutu)} AnTuTu` : ''}`);
  if (num(p.display_in)) add(.2, `${p.display_in}″ ${p.panel || ''}`.trim(), `${p.display_in}″ ${p.panel || ''} · ${u(p.refresh_hz, ' Hz')}`);
  if (num(p.main_mp)) add(.15, `${p.main_mp} MP`, `${p.main_mp} MP main${p.ois === true ? ' · OIS' : p.ois === false ? ' · no OIS' : ''}`);
  const seen = new Set();
  return L.sort((a, b) => b.s - a.s).filter(x => !seen.has(x.claim) && seen.add(x.claim)).slice(0, 3);
}
// "A · B": the runtime drops " · B" when the whole line is wider than its tile
const specLine = s => { const [a, ...b] = String(s).split(' · '); return esc(a) + (b.length ? `<span class="x"> · ${esc(b.join(' · '))}</span>` : ''); };
const ftile = p => `<li class="ftile s2" data-id="${p.id}"><span class="ft-name">${esc(p.name)}</span><span class="ft-meta">${inr(p.price)}${p.status !== 'in' ? ' · <span class="st">stretch</span>' : ''}</span><ul class="ft-specs">${claimsOf(p).map(c => `<li data-claim="${esc(c.claim)}">${specLine(c.line)}</li>`).join('')}</ul></li>`;
// brands with nothing in the band fill the last row, laid out like a phone tile; phones get one combined pad instead
const model = s => String(s).replace(/\s+\d+\s*GB(\s*\+\s*\d+\s*GB)?\s*$/i, '');
const fpad = i => { const n = notes[i]; return `<li class="ftile pad" aria-hidden="${n ? 'false' : 'true'}">${n ? `<span class="ft-name">${esc(n.brand)}</span><span class="ft-meta">${esc(n.tag || 'nothing under the cap')}</span><ul class="ft-specs"><li class="pc">closest: ${esc(model(n.closest))} · ${inr(n.price)}</li></ul>` : ''}</li>`; };
const fpadM = notes.length && P.length % 2 ? `<li class="ftile pad pm"><span class="ft-name">${esc(notes.map(n => n.brand).join(', '))}</span><span class="ft-meta">no phone in this band</span></li>` : '';
const field = `<section class="field" id="field" data-nav="02" aria-labelledby="h-field"><div class="stick">
<header class="field-head"><p class="kicker">02 · The field · <b>${P.length} phones, ${brands.length} brands</b></p><h2 class="roll" id="h-field"><span>${C('field.roll.0', 'Every box shouts a number.')}</span><span>${C('field.roll.1', 'Every number belongs to one phone.')}</span></h2></header>
<div class="field-stage"><ol class="field-grid">${byName.map(ftile).join('')}${Array.from({ length: slots - P.length }, (_, i) => fpad(i)).join('')}${fpadM}</ol><div class="claims"></div></div>
</div></section>`;

/* ── 03 the short answer: the overall pick and the seven category winners ── */
const why = (k, p) => C(`why.${k}`, esc(k === 'overall' ? `Top ${CATS.filter(c => p.rank[c.id] <= 3).length} of 7 categories; ${METRIC.value(p)}.` : METRIC[k](p)));
const answer = `<section class="sec" id="answer" data-nav="03" aria-labelledby="h-ans">
<div class="sec-h"><p class="kicker sp">03 · The short answer</p><h2 class="sp" id="h-ans">${C('answer.h', 'If you read nothing else.')}</h2>${C('answer.dek') ? `<p class="dek sp">${C('answer.dek')}</p>` : ''}</div>
<ol class="ans-grid">
<li class="ans ans-top s2 sp"><p class="kicker">Overall pick · best across all seven</p><div class="ans-top-row"><h3 class="ans-name">${esc(pick.name)}</h3><p class="ans-big"><span class="num" data-text="${sc1(pick.overall)}">${sc1(pick.overall)}</span><small>/ 10</small></p></div><p class="ans-why">${why('overall', pick)}</p><p class="ans-foot"><span>${inr(pick.price)} · ${esc(pick.store)}</span><span class="sc">#1 of ${IN.length}</span></p></li>
${CATS.map(c => { const p = win[c.id]; return `<li class="ans s2 sp"><p class="kicker">${esc(c.name)}</p><h3 class="ans-name">${esc(p.name)}</h3><p class="ans-why">${why(c.id, p)}</p><p class="ans-foot"><span>${inr(p.price)}</span><span class="sc">${sc1(p.scores[c.id])}</span></p></li>`; }).join('\n')}
</ol></section>`;

/* ── 04 seven boards ── */
const row = (p, c, n, top) => {
  const v = c ? p.scores[c.id] : p.overall, st = p.status !== 'in';
  const meta = c ? METRIC[c.id](p) : `${inr(p.price)} · ${p.brand}`;
  return `<li class="row${top ? ' top' : ''}${v == null ? ' na' : ''}" data-id="${p.id}"><span class="r-n">${n}</span><span class="r-name"><b>${esc(p.name)}</b><span>${st && c ? `would be #${p.rank[c.id]} · ` : ''}${esc(meta || '—')}</span></span><span class="r-bar" aria-hidden="true"><i style="--w:${v == null ? 0 : (v / 10).toFixed(3)}"></i></span><span class="r-sc">${sc1(v)}</span></li>`;
};
const autoFinding = c => { const [a, b] = sorted[c.id]; return `${esc(a.name)} leads${b ? ` ${esc(b.name)} by ${(a.scores[c.id] - b.scores[c.id]).toFixed(1)}` : ''}.`; };
function board(c, i) {
  const S = sorted[c.id], top = S[0];
  const L = LEAD[c.id](top) || mkLead(sc1(top.scores[c.id]), '/10', `category score · <b>${esc(top.name)}</b>`);
  const stretch = [...ST].sort((a, b) => (b.scores[c.id] ?? -1) - (a.scores[c.id] ?? -1));
  return `<section class="board" id="cat-${c.id}" data-cat="${c.id}" data-hue="${c.hue}" data-nav="04" aria-labelledby="h-${c.id}">
<div class="board-l"><p class="kicker sp">04 · ${i + 1} / 7 · <b>${esc(c.name)}</b></p><h2 class="finding sp" id="h-${c.id}">${C(`boards.${c.id}.finding`, autoFinding(c))}</h2>
<div class="lead"><span class="big" style="--em:${L.em}"><span class="num" data-text="${esc(L.n)}">${esc(L.n)}</span>${L.u ? `<span class="u">${esc(L.u)}</span>` : ''}</span><span class="lead-unit">${L.line}</span></div>
${C(`boards.${c.id}.dek`) ? `<p class="dek sp">${C(`boards.${c.id}.dek`)}</p>` : ''}<p class="formula sp">${c.formula}</p></div>
<div class="board-r"><ol class="rank" aria-label="${esc(c.name)} ranking, phones under the cap">${S.map((p, j) => row(p, c, pad2(j + 1), j === 0)).join('')}</ol>
${stretch.length ? `<p class="stretch-h">Stretch · up to ${esc(inr(SM))} over ${esc(inr(CAP))} · shown, not ranked</p><ol class="rank stretch">${stretch.map(p => row(p, c, '—', false)).join('')}</ol>` : ''}</div>
</section>`;
}

/* ── 05 value map (drawn by the page script from the data block) ── */
const bestP = P.find(p => p.id === bestRatioId);
const vmap = `<section class="sec" id="value-map" data-nav="05" aria-labelledby="h-vm">
<div class="sec-h"><p class="kicker sp">05 · Value map</p><h2 class="sp" id="h-vm">${C('vmap.h', `Up and to the left is better. The ${esc(bestP.name)} sits furthest out.`)}</h2><p class="dek sp">${C('vmap.dek', `Price across, all-round score up. The dotted line shows the same score per rupee as the best-value phone: everything below it gives less for the money. Hollow dots are stretch phones, up to ${esc(inr(SM))} over the cap.`)}</p></div>
<div class="wrap"><div class="vmap-box s1"></div></div></section>`;

/* ── 06 the matrix: every spec, every phone ── */
const cols = [...sorted.overall, ...[...ST].sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1))];
const yn = v => v == null ? '—' : v ? 'yes' : 'no';
const MX = [
  ['Price', [
    ['Selling price', p => ({ t: inr(p.price), v: p.price }), 'min'],
    ['Variant', p => ({ t: u(p.variant) })],
    ['Where', p => ({ t: p.store ? `${p.store}${p.via ? ` · via ${p.via}` : ''}` : '—' })],
    ['With bank offer', p => ({ t: p.bank_price ? inr(p.bank_price) : '—' })],
    ['Launch price', p => ({ t: p.launch_price ? inr(p.launch_price) : '—' })],
    ['Launched', p => ({ t: u(p.launched) })],
  ]],
  ['Scores, out of 10', [
    ['Overall', p => ({ t: sc1(p.overall), v: p.overall }), 'max'],
    ...CATS.map(c => [c.name, p => ({ t: sc1(p.scores[c.id]), v: p.scores[c.id] }), 'max']),
  ]],
  ['Performance', [
    ['Chipset', p => ({ t: u(p.soc) })],
    [`AnTuTu${data.antutu_ver ? ' ' + data.antutu_ver : ''}`, p => ({ t: num(p.antutu) ? thou(p.antutu) : '—', v: num(p.antutu) }), 'max'],
    ['Geekbench 6 single', p => ({ t: num(p.gb6_single) ? thou(p.gb6_single) : '—', v: num(p.gb6_single) }), 'max'],
    ['Geekbench 6 multi', p => ({ t: num(p.gb6_multi) ? thou(p.gb6_multi) : '—', v: num(p.gb6_multi) }), 'max'],
    ['RAM (as priced)', p => ({ t: u(p.ram_gb, ' GB'), v: num(p.ram_gb) }), 'max'],
    ['Storage (as priced)', p => ({ t: num(p.storage_gb) ? `${p.storage_gb} GB${p.storage_type ? ' ' + p.storage_type : ''}` : '—', v: num(p.storage_gb) }), 'max'],
  ]],
  ['Display', [
    ['Size & panel', p => ({ t: num(p.display_in) ? `${p.display_in}″ ${p.panel || ''}` : '—' })],
    ['Resolution', p => ({ t: u(p.resolution) })],
    ['Refresh rate', p => ({ t: num(p.refresh_hz) ? `${p.refresh_hz} Hz${p.ltpo ? ' LTPO' : ''}` : '—', v: num(p.refresh_hz) }), 'max'],
    ['Peak brightness', p => ({ t: num(p.peak_nits) ? `${thou(p.peak_nits)} nits` : '—', v: num(p.peak_nits) }), 'max'],
    ['PWM dimming (not scored)', p => ({ t: num(p.pwm_hz) ? `${thou(p.pwm_hz)} Hz${p.pwm_basis ? ' · ' + p.pwm_basis : ''}` : '—' })],
    ['Glass', p => ({ t: u(p.glass) })],
  ]],
  ['Camera', [
    ['Main', p => ({ t: num(p.main_mp) ? `${p.main_mp} MP ${sensorLabel(p.main_size_den) || ''}${p.main_sensor ? ' · ' + p.main_sensor : ''}`.trim() : '—', v: num(p.main_size_den) ? 1 / p.main_size_den : null }), 'max'],
    ['OIS', p => ({ t: yn(p.ois) })],
    ['Ultra-wide', p => ({ t: num(p.ultra_mp) == null ? '—' : p.ultra_mp ? `${p.ultra_mp} MP` : 'none' })],
    ['Telephoto', p => ({ t: num(p.tele_x) == null ? '—' : p.tele_x ? `${u(p.tele_mp, ' MP')} · ${p.tele_x}× optical` : 'none', v: num(p.tele_x) }), 'max'],
    ['Front', p => ({ t: u(p.front_mp, ' MP') })],
    ['Top video mode', p => ({ t: u(p.video_max) })],
  ]],
  ['Battery', [
    ['Capacity', p => ({ t: num(p.battery_mah) ? `${thou(p.battery_mah)} mAh` : '—', v: num(p.battery_mah) }), 'max'],
    ['Wired charging', p => ({ t: u(p.wired_w, ' W'), v: num(p.wired_w) }), 'max'],
    ['Wireless charging', p => ({ t: num(p.wireless_w) == null ? '—' : p.wireless_w ? `${p.wireless_w} W` : 'none', v: num(p.wireless_w) }), 'max'],
    ['Charger in the box', p => ({ t: yn(p.charger_box) })],
    ['Battery test (PCMark Work)', p => ({ t: num(p.pcmark_h) ? `${p.pcmark_h} h${p.pcmark_note ? ' · ' + p.pcmark_note : ''}` : '—', v: p.pcmark_note ? null : num(p.pcmark_h) }), 'max'],
    ['Charge, 0–100%', p => ({ t: num(p.charge_min) ? `${p.charge_min} min` : '—', v: num(p.charge_min) }), 'min'],
  ]],
  ['Software', [
    ['Out of the box', p => ({ t: p.android ? `Android ${p.android}${p.skin ? ' · ' + p.skin : ''}` : '—' })],
    ['Android upgrades', p => ({ t: upd(p, 'os_years', 'years'), v: p.os_left }), 'max'],
    ['Security updates', p => ({ t: upd(p, 'sec_years', 'years'), v: p.sec_left }), 'max'],
  ]],
  ['Build', [
    ['Water & dust', p => ({ t: ipLabel(p.ip), v: ipScore(p.ip) }), 'max'],
    ['Frame', p => ({ t: u(p.frame) })],
    ['Back', p => ({ t: u(p.back) })],
    ['Weight', p => ({ t: u(p.weight_g, ' g'), v: num(p.weight_g) }), 'min'],
    ['Size', p => ({ t: num(p.h_mm) ? `${p.h_mm} × ${p.w_mm} × ${p.t_mm} mm` : '—' })],
  ]],
  ['Expert reviews, overall', (data.outlets || []).map(o => [o, p => { const r = outlets(p).find(x => x.source === o); return { t: num(r?.overall) == null ? '—' : `${r.overall} / 10`, v: num(r?.overall) }; }, 'max'])],
];
function matrix() {
  const stc = p => p.status !== 'in' ? ' stc' : '';
  let h = `<thead><tr><th scope="col">Spec</th>${cols.map((p, i) => `<th scope="col" class="${stc(p).trim()}" data-c="${i}" data-name="${esc(p.name)}"><button type="button" aria-pressed="false">${esc(p.name)}<small>${inr(p.price)} · ${p.status === 'in' ? '#' + p.rank.overall : 'stretch'}</small></button></th>`).join('')}</tr></thead><tbody>`;
  for (const [g, rows] of MX) {
    h += `<tr class="grp"><th scope="rowgroup">${esc(g)}</th>${cols.map((p, i) => `<td data-c="${i}" class="${stc(p).trim()}"></td>`).join('')}</tr>`;
    for (const [label, f, better] of rows) {
      const cells = cols.map(f);
      let best = null;
      if (better) {
        const vs = cols.map((p, i) => p.status === 'in' ? cells[i].v : null).filter(v => v != null);
        if (new Set(vs).size > 1) best = better === 'max' ? Math.max(...vs) : Math.min(...vs);
      }
      h += `<tr><th scope="row">${esc(label)}</th>${cols.map((p, i) => {
        const c = cells[i], cls = [best != null && p.status === 'in' && c.v === best && 'best', (c.t === '—') && 'na', p.status !== 'in' && 'stc'].filter(Boolean).join(' ');
        return `<td data-c="${i}"${cls ? ` class="${cls}"` : ''}>${esc(c.t)}</td>`;
      }).join('')}</tr>`;
    }
  }
  return `<table class="mx" data-sel="0">${h}</tbody></table>`;
}
const matrixSec = `<section class="sec" id="matrix" data-nav="06" aria-labelledby="h-mx">
<div class="sec-h"><p class="kicker sp">06 · The matrix</p><h2 class="sp" id="h-mx">${C('matrix.h', 'Every spec, every phone, one table.')}</h2><p class="dek sp">${C('matrix.dek', 'Columns run in overall order. ▲ marks the best value in a row among phones under the cap; a dash means the figure is not published, never a guess. Tap a phone’s name to light its column.')}</p></div>
<div class="mx-tools"><span>${cols.length} phones · ${MX.reduce((a, g) => a + g[1].length, 0)} rows</span><span>Scroll sideways →</span></div>
<div class="bleed"><div class="mx-wrap" tabindex="0" role="region" aria-labelledby="h-mx">${matrix()}</div></div></section>`;

/* ── 07 dossiers: to-scale outline (front and side) from published mm dimensions ── */
function glyph(p, cls) {
  if (!num(p.h_mm) || !num(p.w_mm)) return `<svg class="${cls}" viewBox="0 0 120 176" aria-hidden="true"></svg>`;
  const t = num(p.t_mm) || 8, gap = 7, x0 = (120 - (p.w_mm + gap + t)) / 2, y0 = 174 - p.h_mm;
  const st = 'fill="none" stroke="#8A93A6" stroke-width="1" vector-effect="non-scaling-stroke"';
  return `<svg class="${cls}" viewBox="0 0 120 176" aria-hidden="true"><rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${p.w_mm}" height="${p.h_mm}" rx="9" ${st}/><rect x="${(x0 + p.w_mm + gap).toFixed(1)}" y="${y0.toFixed(1)}" width="${t}" height="${p.h_mm}" rx="${Math.min(t / 2, 3.5)}" ${st}/></svg>`;
}
const SPECS = p => [
  ['Price', `${inr(p.price)} · ${u(p.variant)} · ${u(p.store)}`],
  p.bank_price && ['With bank offer', inr(p.bank_price)],
  ['Chipset', `${u(p.soc)}${num(p.antutu) ? ` · ${thou(p.antutu)} AnTuTu` : ''}`],
  ['Display', `${u(p.display_in, '″')} ${p.panel || ''} · ${u(p.refresh_hz, ' Hz')} · ${num(p.peak_nits) ? thou(p.peak_nits) + ' nits' : '—'}`],
  ['Main camera', num(p.main_mp) ? `${p.main_mp} MP ${sensorLabel(p.main_size_den) || ''}${p.ois ? ' · OIS' : ''}` : '—'],
  ['Other cameras', [num(p.ultra_mp) ? `${p.ultra_mp} MP ultra-wide` : null, num(p.tele_x) ? `${u(p.tele_mp, ' MP')} ${p.tele_x}× tele` : null, num(p.front_mp) ? `${p.front_mp} MP front` : null].filter(Boolean).join(' · ') || '—'],
  ['Battery', `${num(p.battery_mah) ? thou(p.battery_mah) + ' mAh' : '—'} · ${u(p.wired_w, ' W')} wired${num(p.wireless_w) ? ` · ${p.wireless_w} W wireless` : ''}${p.charger_box === false ? ' · no charger in the box' : ''}`],
  (num(p.pcmark_h) || num(p.charge_min)) && ['Measured', [num(p.pcmark_h) && `${p.pcmark_h} h in PCMark Work${p.pcmark_note ? ' (' + p.pcmark_note + ')' : ''}`, num(p.charge_min) && `0–100% in ${p.charge_min} min`].filter(Boolean).join(' · ')],
  ['Software', `${p.android ? 'Android ' + p.android : '—'}${p.skin ? ' · ' + p.skin : ''}`],
  ['Updates', `${upd(p, 'os_years', 'yrs Android')} · ${upd(p, 'sec_years', 'yrs security')}`],
  ['Build', `${ipLabel(p.ip)} · ${u(p.frame)} frame · ${u(p.back)} back`],
  ['Size', `${num(p.h_mm) ? `${p.h_mm} × ${p.w_mm} × ${p.t_mm} mm` : '—'} · ${u(p.weight_g, ' g')}`],
  outlets(p).length && ['Expert reviews', outlets(p).map(o => `${o.source} ${u(o.overall)}/10`).join(' · ')],
  ['Launched', u(p.launched)],
].filter(Boolean);
const srcPairs = p => { const m = new Map(); for (const [k, v] of Object.entries(p.src || {})) for (const x of urls(v)) m.set(x, [...(m.get(x) || []), k]); for (const o of outlets(p)) if (o.url) m.set(o.url, [...(m.get(o.url) || []), `${o.source} review`]); return [...m].map(([x, ks]) => [ks.join(' · '), x]); };
const srcLinks = p => { const g = new Map(); for (const [k, v] of Object.entries(p.src || {})) if (urls(v).length) g.set(k, urls(v)); return [...[...g].map(([k, xs]) => `${esc(k)}: ${xs.map(x => `<a href="${esc(x)}" rel="noopener" target="_blank">${esc(site(x))}</a>`).join(', ')}`), ...outlets(p).filter(o => o.url).map(o => `<a href="${esc(o.url)}" rel="noopener" target="_blank">${esc(o.source)} review</a>`)].join(' · '); };
function dossier(p) {
  const st = p.status !== 'in';
  return `<template id="d-${p.id}"><div class="dg-head sp">${glyph(p, 'dg-glyph')}<div><p class="kicker">${esc(p.brand)} · ${st ? 'stretch · would be #' + p.rank.overall : '#' + p.rank.overall + ' of ' + IN.length + ' overall'}</p><h2 class="dg-name" id="dlg-title">${esc(p.name)}</h2><p class="dg-sub">${inr(p.price)} · ${esc(u(p.variant))} · ${esc(u(p.store))} · checked ${esc(data.checked)}</p></div><div class="dg-ov"><div class="n" data-text="${sc1(p.overall)}">${sc1(p.overall)}</div><div class="l">overall / 10</div></div></div>
<div class="dg-cols"><div class="sp"><h3 class="dg-h">Category scores · rank under the cap</h3><ul class="dg-sc">${CATS.map(c => `<li><span>${esc(c.name)}</span><span class="r-bar" aria-hidden="true"><i style="--w:${p.scores[c.id] == null ? 0 : (p.scores[c.id] / 10).toFixed(3)}"></i></span><b>${sc1(p.scores[c.id])}</b><em>${p.scores[c.id] == null ? '—' : (st ? '≈#' : '#') + p.rank[c.id]}</em></li>`).join('')}</ul></div>
<div class="sp"><h3 class="dg-h">Key specs</h3><dl class="dg-specs">${SPECS(p).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div></div>
${p.note ? `<p class="dg-note sp"><b>Note</b> ${esc(p.note)}</p>` : ''}
${(p.pros?.length || p.cons?.length) ? `<div class="dg-pc sp"><div><h3 class="dg-h">Good</h3><ul class="pros">${(p.pros || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3 class="dg-h">Watch for</h3><ul class="cons">${(p.cons || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` : ''}
<p class="dg-src sp">Sources · ${srcLinks(p) || '—'}</p></template>`;
}
const dtile = p => { const st = p.status !== 'in'; return `<li><button class="dtile s2" type="button" data-id="${p.id}" aria-haspopup="dialog"><span class="dt-top"><span><span class="dt-name">${esc(p.name)}</span><span class="dt-brand">${esc(p.brand)} · ${st ? 'stretch' : '#' + p.rank.overall + ' overall'}</span></span>${glyph(p, 'dt-glyph')}</span>${st ? '<span class="dt-st">Stretch</span>' : ''}<span class="dt-bars" aria-hidden="true">${CATS.map(c => `<i style="--v:${p.scores[c.id] == null ? 0 : (p.scores[c.id] / 10).toFixed(3)}"></i>`).join('')}</span><span class="dt-foot"><span>${inr(p.price)}</span><span class="ov">${sc1(p.overall)}</span></span></button></li>`; };
const dossiers = `<section class="sec" id="dossiers" data-nav="07" aria-labelledby="h-dz">
<div class="sec-h"><p class="kicker sp">07 · Dossiers</p><h2 class="sp" id="h-dz">${C('dossiers.h', 'Open any phone.')}</h2><p class="dek sp">${C('dossiers.dek', 'Each tile opens the full record: scores, specs, what it does well, what to watch for, and every source. The outline beside each name is drawn to scale from the published dimensions, front and side. The seven bars are the category scores in board order.')}</p></div>
<ol class="doss-grid">${cols.map(dtile).join('')}</ol>${cols.map(dossier).join('')}</section>`;

/* ── 08 your weights ── */
const weights = `<section class="sec" id="weights" data-nav="08" aria-labelledby="h-w">
<div class="sec-h"><p class="kicker sp">08 · Your weights</p><h2 class="sp" id="h-w">${C('weights.h', 'Rank them by what you care about.')}</h2><p class="dek sp">${C('weights.dek', 'Every category starts at ×1, the overall ranking above. Drag a slider to make a category count more, less or not at all; the list re-sorts. Only phones under the cap are ranked.')}</p></div>
<div class="wrap"><div class="w-box s2"><form class="w-sl" aria-label="Category weights">${CATS.map(c => `<div class="w-it"><label for="w-${c.id}">${esc(c.name)}</label><output for="w-${c.id}">×1</output><input type="range" id="w-${c.id}" data-cat="${c.id}" min="0" max="3" step="0.5" value="1"></div>`).join('')}<button class="w-reset" type="button">Reset to equal</button></form>
<ol class="w-list" aria-live="off">${sorted.overall.map((p, j) => row(p, null, pad2(j + 1), j === 0)).join('')}</ol></div></div></section>`;

/* ── 09 verdict: the field again, put away worst first ── */
const outOrder = [...[...ST].sort((a, b) => (a.overall ?? 0) - (b.overall ?? 0)), ...[...sorted.overall].reverse().filter(p => p !== pick)];
// the brand is its own span so phones can set it as a small line over the model
const brandModel = n => { const i = n.indexOf(' '); return i > 0 ? `<span class="br">${esc(n.slice(0, i))}</span> ${esc(n.slice(i + 1))}` : esc(n); };
const vtile = p => `<li class="v-slot"><div class="v-tile s2" ${p === pick ? 'data-win' : `data-out="${outOrder.indexOf(p)}"`}><span class="ft-name">${brandModel(p.name)}</span><span class="ft-meta">${inr(p.price)}<span class="rk"><span class="d"> · </span>${p.status === 'in' ? '#' + p.rank.overall : 'stretch'}</span></span><span class="v-sc">${sc1(p.overall)}</span></div></li>`;
const forList = CATS.map(c => { const p = win[c.id]; return `<li><span class="k">${esc(C(`verdict.for_k.${c.id}`, c.name + ' first'))}</span><span class="v"><b>${esc(p.name)}</b> · ${inr(p.price)}. ${C(`verdict.for.${c.id}`, esc(METRIC[c.id](p)))}</span></li>`; }).join('');
const verdict = `<section class="verdict" id="verdict" data-nav="09" aria-labelledby="h-v"><div class="stick">
<header class="field-head"><p class="kicker">09 · Verdict</p><h2 class="roll" id="h-v"><span>${C('verdict.roll.0', 'Put away the weakest, one at a time.')}</span><span>${C('verdict.roll.1', `One left lit: ${esc(pick.name)}.`)}</span></h2></header>
<ol class="v-grid">${byName.map(vtile).join('')}${'<li class="v-slot" aria-hidden="true"></li>'.repeat(slots - P.length)}</ol></div></section>
<div class="v-line" data-nav="09"><h2>${C('verdict.h', `Buy the ${esc(pick.name)} if you want one phone that does everything well.`)}</h2>${C('verdict.dek') ? `<p class="dek">${C('verdict.dek')}</p>` : ''}<ul class="v-for">${forList}</ul></div>`;

/* ── 10 method & sources ── */
const method = `<section class="sec" id="method" data-nav="10" aria-labelledby="h-m">
<div class="sec-h"><p class="kicker sp">10 · Method &amp; sources</p><h2 class="sp" id="h-m">${C('method.h', 'Every number, and where it came from.')}</h2></div>
<div class="bleed"><div class="method-log">
<h3>Price rule</h3><p>${C('method.price', `Base variant, selling price on Amazon.in, Flipkart or the brand’s own store, checked on ${esc(data.checked)}. Bank offers, exchange bonuses and coupons are not counted. A phone up to ${esc(inr(SM))} over the cap is marked <b>stretch</b>: it is shown in every ranking, below a dashed line, and cannot win.`)}</p>
${data.market ? `<h3>The market</h3><p>${esc(data.market)}</p>` : ''}
<h3>The field</h3><p>${P.length} phones from ${brands.length} brands: ${IN.length} under the cap, ${ST.length} stretch.${data.field?.note ? ' ' + esc(data.field.note) : ''}</p>
${(data.field?.rules || []).length ? `<ul>${data.field.rules.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
${notes.length ? `<h3>Brands not in the field</h3><ul>${notes.map(n => `<li>${esc(n.brand)}: closest is the ${esc(n.closest)} at ${inr(n.price)}${n.note ? `. ${esc(n.note)}.` : '.'}${urls(n.url).map(x => ` <a href="${esc(x)}" rel="noopener" target="_blank">${esc(site(x))}</a>`).join(' ·')}</li>`).join('')}</ul>` : ''}
${(data.also || []).length ? `<h3>Also considered, not scored</h3><ul>${data.also.map(a => `<li><b>${esc(a.name)}</b>${typeof a.price === 'number' ? ` · ${inr(a.price)}` : ''}: ${esc(a.why)}.</li>`).join('')}</ul>` : ''}
<h3>Scoring</h3><p>Each category is scored 0–10. Specs that are better when bigger are divided by the best phone in the report; expert ratings are divided by 10. A part with no data is left out and the weights are spread over the rest; a category needs data for at least ${Math.round(MIN_COVER * 100)}% of its weight, or it shows “—”. Overall is the mean of the seven category scores; the all-round score used for value is the mean of the other six. Update promises run from a phone’s launch, so software counts the years still to come on ${esc(data.checked)}, from the launch month shown. Ranks count phones under the cap only; ties go to the cheaper phone.</p>
<ul>${CATS.map(c => `<li><b>${esc(c.name)}</b>: ${c.formula}</li>`).join('')}</ul>
${C('method.bench') ? `<h3>Benchmarks and expert ratings</h3><p>${C('method.bench')}</p>` : ''}
${data.expert_cal ? `<h3>Two reviewers, one scale</h3><p>${C('method.expert', '')}</p><ul>${Object.entries(data.expert_cal.offsets).map(([k, d]) => `<li><b>${esc(k[0].toUpperCase() + k.slice(1))}</b>: ${esc(data.expert_cal.b)} ${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(2)} against ${esc(data.expert_cal.a)}</li>`).join('')}</ul>` : ''}
${(data.unverified || []).length ? `<h3>Not verified</h3><ul>${data.unverified.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<h3>Sources, phone by phone</h3>
${cols.map(p => { const L = srcPairs(p); return `<details><summary>${esc(p.name)} <span class="cmt">· ${L.length} sources</span></summary><ul>${L.map(([k, x]) => `<li><span class="cmt">${esc(k)}</span> <a href="${esc(x)}" rel="noopener" target="_blank">${esc(x)}</a></li>`).join('')}</ul></details>`; }).join('')}
</div></div></section>
<footer><p>An independent comparison compiled from public sources on ${esc(data.checked)}. Prices change daily and differ by store, colour and variant: check before you buy. Scores are computed from the published figures shown, with the formulas above; they are not lab measurements.</p><p>Product names are trademarks of their owners. This report has no affiliation with, or endorsement from, any brand or store. Typefaces: Inter, Inter Tight and JetBrains Mono, under the SIL Open Font License.</p></footer>`;

/* ── data block for the page script ── */
const r3 = v => v == null ? null : Math.round(v * 1000) / 1000;
const D = { cap: CAP, best_ratio_id: bestRatioId, cats: CATS.map(c => ({ id: c.id, name: c.name, short: c.short })),
  vmap_label: `Scatter plot of selling price against all-round score for ${P.length} phones. Best score per rupee: ${bestP.name} at ${inr(bestP.price)}, all-round ${sc1(bestP.q)}.`,
  phones: P.map(p => ({ id: p.id, name: p.name, short: p.short, price: p.price, status: p.status, q: r3(p.q), scores: Object.fromEntries(CATS.map(c => [c.id, r3(p.scores[c.id])])) })) };

/* ── assemble: fonts, styles, data and script inline, so the file works on its own ── */
let css = rd('src/report.css').replace(/url\("\.\.\/fonts\/([a-z-]+\.woff2)"\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.resolve(ROOT, 'fonts', f)).toString('base64')})`);
const js = rd('src/report.js');
const noscript = `<noscript><style>.sp,.ftile,.ftile.pad{opacity:1!important;transform:none!important}.ft-specs li{visibility:visible}.lr{-webkit-mask-image:none;mask-image:none}.field,.verdict{height:auto}.stick{position:static;height:auto}.field-grid,.v-grid{height:auto;grid-auto-rows:auto}.ftile{min-height:120px}.v-slot{min-height:96px}.v-tile{position:relative}.roll>span{transform:translateY(-100%)}.vmap-box{display:none}</style></noscript>`;
const title = `Best phones under ${inr(CAP)} in India · ${data.checked}`;
const html = `<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark">
<title>${esc(title)}</title><meta name="description" content="${esc(`${P.length} phones from ${brands.length} brands, ranked in seven categories at a selling price of ${inr(CAP)} or less. Overall pick: ${pick.name}.`)}">
<style>${css}</style>${noscript}</head>
<body><div class="light" aria-hidden="true"></div>
${bar}
<main>
${cap}
${field}
${answer}
${CATS.map(board).join('\n')}
${vmap}
${matrixSec}
${dossiers}
${weights}
${verdict}
${method}
</main>
<div class="vig" aria-hidden="true"></div>
<div class="toast" role="status" aria-live="polite"><i aria-hidden="true"></i><span></span></div>
<dialog class="dossier" aria-labelledby="dlg-title"><div class="dlg-in"><button class="dlg-x" type="button" aria-label="Close"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none"/></svg></button><div class="dlg-body"></div></div></dialog>
<script type="application/json" id="data">${JSON.stringify(D).replace(/</g, '\\u003c')}</script>
<script>${js}</script>
</body></html>
`;
fs.writeFileSync(path.resolve(ROOT, OUT), html);

/* ── characters the subset fonts do not cover (they would fall back to a system font) ── */
{
  const R = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'fonts/coverage.json'), 'utf8')).ranges;
  const text = html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(amp|lt|gt|quot);/g, ' ');
  const miss = [...new Set(text)].filter(ch => { const c = ch.codePointAt(0); return c > 31 && !R.some(([a, b]) => c >= a && c <= b); });
  if (miss.length) console.warn(`WARNING glyphs outside the subset fonts: ${miss.map(ch => `${ch} U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`).join(', ')}`);
}

/* ── scored data, for checking ── */
const scored = P.map(p => ({ id: p.id, name: p.name, status: p.status, price: p.price, overall: r3(p.overall), q: r3(p.q), scores: Object.fromEntries(Object.entries(p.scores).map(([k, v]) => [k, r3(v)])), cover: Object.fromEntries(Object.entries(p.cover).map(([k, v]) => [k, r3(v)])), rank: p.rank }));
fs.writeFileSync(path.resolve(ROOT, process.env.REPORT_SCORED || 'data/scored.json'), JSON.stringify({ best_ratio_id: bestRatioId, pick: pick.id, winners: Object.fromEntries(CATS.map(c => [c.id, win[c.id].id])), phones: scored }, null, 1));

/* ── FACTS.md: every figure the report states, with its source ── */
if (!process.env.REPORT_NO_FACTS) {
  const F = [];
  F.push(`# Facts and sources\n\nEvery figure in \`${OUT}\`, with where it came from. Prices checked ${data.checked}. Scores are not facts but calculations from these figures (\`tools/cats.mjs\`, formulas printed in the report under each board and in the Method section).\n`);
  F.push(`## Price rule\n\nBase variant (the next one up when the base is out of stock), at its selling price on Amazon.in, Flipkart or the brand store, without bank offers, exchange or coupons, at or under ${inr(CAP)}. A phone up to ${inr(SM)} over the cap is *stretch*: listed under each ranking, but it cannot win.${data.price_basis ? ' ' + data.price_basis : ''}\n`);
  if (notes.length) F.push(`## Brands not in the field\n\n${notes.map(n => `- **${n.brand}**: closest ${n.closest}, ${inr(n.price)}${n.note ? ` (${n.note})` : ''}${urls(n.url).length ? ` — ${urls(n.url).join(' · ')}` : ''}`).join('\n')}\n`);
  if (data.field) F.push(`## The field\n\n${P.length} phones from ${brands.length} brands: ${IN.length} under the cap, ${ST.length} stretch. ${data.field.note || ''}\n\n${(data.field.rules || []).map((x, i) => `${i + 1}. ${x}`).join('\n')}\n`);
  if (data.market) F.push(`## The market\n\nThe paragraph under “The market” in the Method section:\n\n> ${data.market}\n\n| Claim | Source |\n|---|---|\n${(data.market_src || []).map(m => `| ${m.claim.replace(/\|/g, '/')} | ${urls(m.url).length ? urls(m.url).join(' · ') : m.note || '—'}${m.quote ? ` · “${m.quote}”` : ''} |`).join('\n')}\n`);
  if ((data.also || []).length) F.push(`## Also considered, not scored\n\n${data.also.map(a => `- **${a.name}**${typeof a.price === 'number' ? `, ${inr(a.price)}` : ''}: ${a.why}${urls(a.url).length ? ` — ${urls(a.url).join(' · ')}` : ''}`).join('\n')}\n\nEntries without a link were checked on Amazon.in and Flipkart on ${data.checked}; those listing links were not kept.\n`);
  const row = (k, v, s, q) => `| ${k} | ${String(v).replace(/\|/g, '/')} | ${urls(s).length ? urls(s).join(' · ') : '—'}${q ? ` · “${q}”` : ''} |`;
  const XK = ['design', 'display', 'software', 'performance', 'battery', 'camera'];
  for (const p of cols) {
    const S = p.src || {}, Q = p.quotes || {};
    F.push(`## ${p.name} (${p.status === 'in' ? 'under the cap' : 'stretch'})\n\n| Figure | Value | Source |\n|---|---|---|`);
    F.push([
      row('Selling price (base variant in stock, no bank offer)', `${inr(p.price)} · ${u(p.variant)} · ${u(p.store)}${p.via ? ` (via ${p.via})` : ''}`, S.price, Q.price),
      p.bank_price && row('Effective price with bank offer', inr(p.bank_price), S.bank || S.price, Q.bank),
      p.launch_price && row('Launch price', inr(p.launch_price), S.launch || S.specs, Q.launch),
      row('Launched', u(p.launched), S.launch || S.specs),
      row('Chipset', u(p.soc), S.specs),
      num(p.antutu) && row(`AnTuTu ${p.antutu_ver || ''}`.trim(), thou(p.antutu), S.antutu, Q.antutu),
      num(p.gb6_single) && row('Geekbench 6 single / multi', `${thou(p.gb6_single)} / ${thou(p.gb6_multi)}`, S.gb6, Q.gb6),
      row('RAM / storage (as priced)', `${u(p.ram_gb, ' GB')} / ${u(p.storage_gb, ' GB')} ${p.storage_type || ''}`, S.specs),
      row('Display', `${u(p.display_in, '″')} ${u(p.panel)}, ${u(p.resolution)}, ${u(p.refresh_hz, ' Hz')}${p.ltpo ? ' LTPO' : ''}, ${num(p.peak_nits) ? thou(p.peak_nits) + ' nits peak' : '—'}`, S.display || S.specs, Q.display),
      num(p.pwm_hz) && row('PWM dimming (not scored)', `${thou(p.pwm_hz)} Hz${p.pwm_basis ? ' · ' + p.pwm_basis : ''}`, S.pwm || S.display || S.specs),
      row('Main camera', `${u(p.main_mp, ' MP')} ${sensorLabel(p.main_size_den) || ''} ${p.main_sensor || ''}, OIS ${yn(p.ois)}`, S.camera || S.specs),
      row('Ultra-wide / telephoto / front', `${num(p.ultra_mp) ? p.ultra_mp + ' MP' : 'none'} / ${num(p.tele_x) ? `${u(p.tele_mp, ' MP')} ${p.tele_x}×` : 'none'} / ${u(p.front_mp, ' MP')}`, S.camera || S.specs),
      row('Top video mode', u(p.video_max), S.camera || S.specs),
      row('Battery and charging', `${num(p.battery_mah) ? thou(p.battery_mah) + ' mAh' : '—'}, ${u(p.wired_w, ' W')} wired, ${num(p.wireless_w) ? p.wireless_w + ' W wireless' : num(p.wireless_w) === 0 ? 'no wireless' : 'wireless —'}, charger in the box: ${yn(p.charger_box)}`, S.battery || S.specs),
      num(p.pcmark_h) && row('Battery test, PCMark Work (measured)', `${p.pcmark_h} h${p.pcmark_note ? ' · ' + p.pcmark_note : ''}`, S.pcmark || S.measured),
      num(p.charge_min) && row('Charge 0–100% (measured)', `${p.charge_min} min`, S.charge || S.measured),
      row('Software and update promise', `Android ${u(p.android)} ${p.skin || ''}; ${upd(p, 'os_years', 'yrs OS')}, ${upd(p, 'sec_years', 'yrs security')} (counted from launch)`, S.updates || S.specs, Q.updates),
      row('Build', `${ipLabel(p.ip)}, ${u(p.frame)} frame, ${u(p.back)} back, ${u(p.weight_g, ' g')}, ${num(p.h_mm) ? `${p.h_mm} × ${p.w_mm} × ${p.t_mm} mm` : '—'}`, S.build || S.specs),
      num(p.h_mm) && S.dims && row('Dimensions (H × W × T)', `${p.h_mm} × ${p.w_mm} × ${p.t_mm} mm`, S.dims),
      ...outlets(p).map(o => row(`${o.source} ratings (design / display / software / performance / battery / camera / overall)${o.date ? `, ${o.date}` : ''}`, [...XK, 'overall'].map(k => u(o[k])).join(' / '), o.url)),
      p.expert && row(`Expert sub-scores used in scoring (${p.expert.basis})`, XK.map(k => u(p.expert[k])).join(' / '), null),
    ].filter(Boolean).join('\n'));
    if (p.note) F.push(`\n**Note.** ${p.note}`);
    if (p.claims_note) F.push(`\n${p.claims_note}`);
    F.push('');
  }
  if ((data.unverified || []).length) F.push(`## Not verified\n\n${data.unverified.map(x => `- ${x}`).join('\n')}\n`);
  fs.writeFileSync(path.resolve(ROOT, 'FACTS.md'), F.join('\n'));
}

/* ── summary ── */
const kb = (fs.statSync(path.resolve(ROOT, OUT)).size / 1024).toFixed(0);
console.log(`built ${OUT} (${kb} KB) · ${P.length} phones (${IN.length} in, ${ST.length} stretch) · pick ${pick.name} ${sc1(pick.overall)} · best value ${bestP.name}`);
for (const c of CATS) console.log(`  ${c.short.padEnd(12)} ${sorted[c.id].slice(0, 3).map(p => `${p.short} ${sc1(p.scores[c.id])}`).join('  ·  ')}`);
const thin = P.flatMap(p => CATS.filter(c => c.id !== 'value' && (p.cover[c.id] ?? 0) < 1).map(c => `${p.short}:${c.id} ${Math.round(p.cover[c.id] * 100)}%`));
if (thin.length) console.log(`  partial data: ${thin.join(', ')}`);
