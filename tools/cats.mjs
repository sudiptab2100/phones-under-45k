// The seven categories: how each one is scored, what its board leads with, and how a ranking row reads.
// Every category score is 0–10 = 10 × the weighted mean of the parts a phone has data for; a part that is
// missing is left out and the weights are re-spread over the parts that exist. Below half the weight: no score ("—").
// "÷ best" parts are relative to the best phone in the report (under the cap and stretch alike).
// Data convention: 0 means the phone has none (no telephoto, no wireless charging); null or missing means not known.

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const num = v => (v == null || v === '' || Number.isNaN(+v)) ? null : +v;
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const inr = v => v == null ? '—' : '₹' + Math.round(v).toLocaleString('en-IN');
export const thou = v => v == null ? '—' : Math.round(v).toLocaleString('en-US');
export const sc1 = v => v == null ? '—' : v.toFixed(1);
export const mil = v => v == null ? '—' : (v / 1e6).toFixed(2) + 'M';
export const MIN_COVER = 0.5;

// Update promises run from launch ("Sep 2024"), so a buyer gets only what is left on the day prices were checked.
const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const dateOf = s => { const m = /(?:(\d{1,2})\s+)?([a-z]{3})[a-z]*\.?\s+(\d{4})/i.exec(String(s ?? '')), mo = m && MON[m[2].toLowerCase()]; return mo == null ? null : new Date(Date.UTC(+m[3], mo, m[1] ? +m[1] : 15)); };
export const untilYear = (p, k) => { const d = dateOf(p.launched), y = num(p[k]); return d && y != null ? d.getUTCFullYear() + y : null; };
const left = (p, k) => { const y = num(p[k]); return y == null ? null : p.age_y == null ? y : Math.max(0, y - p.age_y); };

const rel = (v, max) => (num(v) == null || !max) ? null : clamp(num(v) / max);
const ex = (p, k) => { const v = num(p.expert?.[k]); return v == null ? null : clamp(v / 10); };
const bool = v => v == null ? null : (v === true || /^(y|yes|true|1)$/i.test(String(v)) ? 1 : 0);

// IP codes: "IP66 + IP68 + IP69 + IP69K" → each one scored; IPX (water tested, dust not rated) scores below any dust-tight rating
const IPS = { 69: 1, 68: .85, 67: .75, 66: .62, 65: .5, 64: .4, 54: .3, 53: .2, 52: .2 };
const IPX = { 9: .5, 8: .5, 7: .45, 6: .35, 5: .3, 4: .25 };
function ipCodes(ip) {
  if (ip == null) return [];
  return [...String(ip).matchAll(/IP\s*([0-6X])(\d)(K?)/gi)].map(m => {
    const d = m[1].toUpperCase(), w = +m[2], k = m[3].toUpperCase(), n = +(d + w);
    return { code: `IP${d}${w}${k}`, k: !!k, s: d === 'X' ? (IPX[w] ?? .2) : (IPS[n] ?? (n > 69 ? 1 : .1)) };
  });
}
export function ipScore(ip) {
  if (ip == null) return null;
  if (/^(none|no|-|—)$/i.test(String(ip).trim())) return 0;
  const c = ipCodes(ip); return c.length ? Math.max(...c.map(x => x.s)) : null;
}
export const ipLabel = ip => { if (ip == null) return '—'; const c = ipCodes(ip); return c.length ? c.map((x, i) => i ? x.code.slice(2) : x.code).join('/') : String(ip); };
export const ipTop = ip => { const c = ipCodes(ip); return c.length ? c.reduce((a, x) => (x.s > a.s || (x.s === a.s && x.k && !a.k)) ? x : a).code : null; };
export const metalFrame = f => f == null ? null : /alumin|metal|titan|steel/i.test(f) ? 1 : /plastic|polycarb/i.test(f) ? 0 : null;
export function resClass(res) {
  if (res == null) return null;
  const s = String(res); if (/qhd|1440p|2k\b/i.test(s)) return 1; if (/1\.5k/i.test(s)) return .85; if (/fhd|1080p/i.test(s)) return .7;
  const n = [...s.matchAll(/\d{3,4}/g)].map(m => +m[0]); if (n.length < 2) return null;
  const short = Math.min(...n); return short >= 1440 ? 1 : short >= 1200 ? .85 : short >= 1080 ? .7 : .5;
}
export function videoScore(v) {
  if (v == null) return null; const s = String(v);
  if (/8k/i.test(s) || /4k\s*@?\s*(60|120)/i.test(s)) return 1; if (/4k/i.test(s)) return .7; if (/1080|fhd/i.test(s)) return .4; return null;
}
const resLabel = r => ({ 1: 'QHD+', .85: '1.5K', .7: 'FHD+' })[resClass(r)] || null;
const sensorArea = den => num(den) ? 1 / num(den) : null;   // 1/1.56″ → 0.64 (the optical-format fraction; bigger is better)
export const sensorLabel = den => num(den) ? `1/${String(den).replace(/^1\//, '')}″` : null;

const parts = {
  perf: [
    { w: .5, label: 'AnTuTu ÷ best', f: (p, m) => rel(p.antutu, m.antutu) },
    { w: .2, label: 'Geekbench 6 multi-core ÷ best', f: (p, m) => rel(p.gb6_multi, m.gb6_multi) },
    { w: .1, label: 'Geekbench 6 single-core ÷ best', f: (p, m) => rel(p.gb6_single, m.gb6_single) },
    { w: .2, label: 'expert performance rating ÷ 10', f: p => ex(p, 'performance') },
  ],
  camera: [
    { w: .2, label: 'main sensor size ÷ best', f: (p, m) => rel(sensorArea(p.main_size_den), m.sensor) },
    { w: .05, label: 'OIS on the main camera', f: p => bool(p.ois) },
    { w: .15, label: 'telephoto zoom (min(zoom, 5×) ÷ 5×; none = 0)', f: p => num(p.tele_x) == null ? null : clamp(num(p.tele_x) / 5) },
    { w: .05, label: 'ultra-wide camera', f: p => num(p.ultra_mp) == null ? null : num(p.ultra_mp) > 0 ? 1 : 0 },
    { w: .05, label: 'top video mode (4K 60 = 1, 4K 30 = .7, 1080p = .4)', f: p => videoScore(p.video_max) },
    { w: .5, label: 'expert camera rating ÷ 10', f: p => ex(p, 'camera') },
  ],
  battery: [
    { w: .45, label: 'capacity (mAh) ÷ best', f: (p, m) => rel(p.battery_mah, m.battery_mah) },
    { w: .2, label: 'wired charging (W) ÷ best', f: (p, m) => rel(p.wired_w, m.wired_w) },
    { w: .05, label: 'wireless charging', f: p => num(p.wireless_w) == null ? null : num(p.wireless_w) > 0 ? 1 : 0 },
    { w: .3, label: 'expert battery rating ÷ 10', f: p => ex(p, 'battery') },
  ],
  display: [
    { w: .3, label: 'peak brightness (nits) ÷ best', f: (p, m) => rel(p.peak_nits, m.peak_nits) },
    { w: .15, label: 'refresh rate ÷ best', f: (p, m) => rel(p.refresh_hz, m.refresh_hz) },
    { w: .1, label: 'resolution (QHD+ = 1, 1.5K = .85, FHD+ = .7)', f: p => resClass(p.resolution) },
    { w: .45, label: 'expert display rating ÷ 10', f: p => ex(p, 'display') },
  ],
  software: [
    { w: .45, label: 'years of Android upgrades still to come (promised − years since launch) ÷ 7', f: p => left(p, 'os_years') == null ? null : clamp(left(p, 'os_years') / 7) },
    { w: .35, label: 'years of security updates still to come (promised − years since launch) ÷ 7', f: p => left(p, 'sec_years') == null ? null : clamp(left(p, 'sec_years') / 7) },
    { w: .2, label: 'expert software rating ÷ 10', f: p => ex(p, 'software') },
  ],
  build: [
    { w: .4, label: 'IP rating (IP69 = 1, IP68 = .85, IP67 = .75, IP66 = .62, IP65 = .5, IP64 = .4, IP54 = .3, water-only IPX8/IPX9 = .5, none = 0)', f: p => ipScore(p.ip) },
    { w: .2, label: 'metal frame', f: p => metalFrame(p.frame) },
    { w: .4, label: 'expert design rating ÷ 10', f: p => ex(p, 'design') },
  ],
};

const formula = id => parts[id].map(x => `<b>${x.w.toFixed(2).replace(/^0/, '')}</b> × ${esc(x.label)}`).join(' + ');

export const CATS = [
  { id: 'perf', name: 'Performance & gaming', short: 'Performance', hue: '#7E9BC8' },
  { id: 'camera', name: 'Camera', short: 'Camera', hue: '#C9A27C' },
  { id: 'battery', name: 'Battery & charging', short: 'Battery', hue: '#7DB8A0' },
  { id: 'display', name: 'Display', short: 'Display', hue: '#C78FB3' },
  { id: 'software', name: 'Software & updates', short: 'Software', hue: '#7FB5BD' },
  { id: 'build', name: 'Build & durability', short: 'Build', hue: '#BFB37E' },
  { id: 'value', name: 'Value', short: 'Value', hue: '#9DBA80' },
].map(c => ({ ...c, parts: parts[c.id] || null,
  formula: c.id === 'value'
    ? 'score = 10 × (<b>all-round score ÷ selling price</b>) ÷ the best ratio in the report. All-round = the mean of the other six category scores.'
    : `score = 10 × ( ${formula(c.id)} ), over the parts with data` }));

export function maxima(P) {
  const mx = k => Math.max(0, ...P.map(p => num(p[k]) ?? 0)) || null;
  return { antutu: mx('antutu'), gb6_multi: mx('gb6_multi'), gb6_single: mx('gb6_single'), battery_mah: mx('battery_mah'), wired_w: mx('wired_w'),
    peak_nits: mx('peak_nits'), refresh_hz: mx('refresh_hz'), sensor: Math.max(0, ...P.map(p => sensorArea(p.main_size_den) ?? 0)) || null };
}

export function catScore(id, p, m) {
  const ps = parts[id]; let s = 0, w = 0; const got = [];
  for (const x of ps) { const v = x.f(p, m); got.push(v); if (v == null) continue; s += x.w * v; w += x.w; }
  const total = ps.reduce((a, x) => a + x.w, 0);
  return { score: w / total >= MIN_COVER ? 10 * s / w : null, cover: w / total, parts: got };
}

const rankOf = (list, key) => {
  const inn = list.filter(p => p.status === 'in');
  const cmp = (a, b) => (key(b) ?? -1) - (key(a) ?? -1) || a.price - b.price;
  const sorted = [...inn].sort(cmp);
  const rank = new Map(sorted.map((p, i) => [p.id, i + 1]));
  for (const p of list) if (p.status !== 'in') rank.set(p.id, 1 + inn.filter(q => cmp(q, p) < 0).length);
  return { sorted, rank };
};

// score every phone; ranks count phones under the cap only; a stretch phone gets the rank it would take.
// asOf ("1 Dec 2026"): the day update promises are counted from; without it the full promise is scored.
export function scoreAll(phones, { asOf } = {}) {
  const m = maxima(phones), ref = asOf ? dateOf(asOf) : null;
  if (asOf && !ref) throw new Error(`scoreAll: cannot read the date "${asOf}"`);
  for (const p of phones) {
    const d = dateOf(p.launched);
    p.age_y = ref && d ? Math.max(0, (ref - d) / (365.25 * 864e5)) : null;
    p.os_left = left(p, 'os_years'); p.sec_left = left(p, 'sec_years');
    p.scores = {}; p.cover = {}; p.partv = {};
    for (const c of CATS) if (c.id !== 'value') { const r = catScore(c.id, p, m); p.scores[c.id] = r.score; p.cover[c.id] = r.cover; p.partv[c.id] = r.parts; }
    const six = CATS.filter(c => c.id !== 'value').map(c => p.scores[c.id]).filter(v => v != null);
    p.q = six.length >= 4 ? six.reduce((a, b) => a + b, 0) / six.length : null;
  }
  const ratio = p => p.q != null && p.price ? p.q / p.price : null;
  const best = Math.max(...phones.map(p => ratio(p) ?? 0));
  for (const p of phones) p.scores.value = ratio(p) != null ? 10 * ratio(p) / best : null;
  for (const p of phones) { const v = Object.values(p.scores).filter(x => x != null); p.overall = v.length >= 5 ? v.reduce((a, b) => a + b, 0) / v.length : null; }
  const ranks = {}, sorted = {};
  for (const c of CATS) { const r = rankOf(phones, p => p.scores[c.id]); ranks[c.id] = r.rank; sorted[c.id] = r.sorted; }
  const o = rankOf(phones, p => p.overall); ranks.overall = o.rank; sorted.overall = o.sorted;
  for (const p of phones) { p.rank = {}; for (const k of Object.keys(ranks)) p.rank[k] = ranks[k].get(p.id); }
  const bestRatio = phones.filter(p => ratio(p) != null).sort((a, b) => ratio(b) - ratio(a))[0];
  return { m, sorted, bestRatioId: bestRatio?.id };
}

// The giant number on each board: the leader's most telling measured figure. em = rough text width, so CSS can fit it.
const W = { d: .56, ',': .26, '.': .26, '₹': .62, '×': .52, '/': .38, '″': .3, ' ': .26, A: .64, a: .54, H: .7, h: .56, I: .28, M: .84, P: .62, m: .84, n: .56, i: .24, t: .34, s: .5, y: .5, e: .54, r: .36, x: .52, o: .56, z: .48, K: .62 };
const emOf = (t, scale = 1) => [...String(t)].reduce((a, ch) => a + (W[/\d/.test(ch) ? 'd' : ch] ?? .58) * scale, 0);
export const lead = (n, u = '', line = '') => ({ n, u, line, em: +(emOf(n) + (u ? emOf(u, .42) + .1 : 0) + .04).toFixed(2) });

export const LEAD = {
  perf: p => num(p.antutu) ? lead((p.antutu / 1e6).toFixed(2), 'M', `AnTuTu ${esc(p.antutu_ver || '')} · <b>${esc(p.name)}</b> · ${esc(p.soc)}`) : null,
  camera: p => num(p.tele_x) ? lead(String(p.tele_x), '×', `optical telephoto · ${esc(p.main_mp)} MP ${esc(sensorLabel(p.main_size_den) || '')} main · <b>${esc(p.name)}</b>`)
    : sensorLabel(p.main_size_den) ? lead(sensorLabel(p.main_size_den), '', `main sensor · ${esc(p.main_sensor || p.main_mp + ' MP')} · <b>${esc(p.name)}</b>`) : null,
  battery: p => num(p.battery_mah) ? lead(thou(p.battery_mah), 'mAh', `${num(p.wired_w) ? esc(p.wired_w) + ' W wired · ' : ''}<b>${esc(p.name)}</b>`) : null,
  display: p => num(p.peak_nits) ? lead(thou(p.peak_nits), 'nits', `peak, as published · ${esc(p.refresh_hz)} Hz ${esc(p.panel || '')} · <b>${esc(p.name)}</b>`) : null,
  software: p => untilYear(p, 'sec_years') ? lead(String(untilYear(p, 'sec_years')), '', `the final year of promised security patches · Android upgrades to ${esc(untilYear(p, 'os_years') ?? '—')} · <b>${esc(p.name)}</b>`) : null,
  build: p => ipTop(p.ip) ? lead(ipTop(p.ip), '', `${esc(ipLabel(p.ip))} · ${esc(p.frame || '')} frame · ${esc(p.weight_g)} g · <b>${esc(p.name)}</b>`) : null,
  value: p => lead(inr(p.price), '', `for an all-round <b>${sc1(p.q)}</b> · the most score per rupee · <b>${esc(p.name)}</b>`),
};

// the mono line under each name in a ranking
export const METRIC = {
  perf: p => [p.soc, num(p.antutu) && `${mil(p.antutu)} AnTuTu`].filter(Boolean).join(' · '),
  camera: p => [num(p.main_mp) && `${p.main_mp} MP ${sensorLabel(p.main_size_den) || ''}`.trim(), num(p.tele_x) && `${p.tele_x}× tele`, bool(p.ois) === 1 && 'OIS'].filter(Boolean).join(' · '),
  battery: p => [num(p.battery_mah) && `${thou(p.battery_mah)} mAh`, num(p.wired_w) && `${p.wired_w} W`, num(p.wireless_w) && `${p.wireless_w} W wireless`].filter(Boolean).join(' · '),
  display: p => [num(p.peak_nits) && `${thou(p.peak_nits)} nits`, num(p.refresh_hz) && `${p.refresh_hz} Hz`, resLabel(p.resolution)].filter(Boolean).join(' · '),
  software: p => [untilYear(p, 'os_years') && `Android to ${untilYear(p, 'os_years')}`, untilYear(p, 'sec_years') && `security to ${untilYear(p, 'sec_years')}`, p.launched && `launched ${p.launched}`].filter(Boolean).join(' · '),
  build: p => [p.ip && ipLabel(p.ip), p.frame, num(p.weight_g) && `${p.weight_g} g`].filter(Boolean).join(' · '),
  value: p => [inr(p.price), p.q != null && `all-round ${sc1(p.q)}`].filter(Boolean).join(' · '),
};
