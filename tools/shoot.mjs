// Screenshot and check the built report: desktop, phone and reduced-motion passes, console errors, overflow, a contact sheet,
// and poster.jpg. Usage: node tools/shoot.mjs [report.html] [outdir]   (LIB = the Lemo-Opuscar library, for its headless Chrome)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = process.env.LIB || path.join(process.env.HOME, 'lemo-opuscar');
const { chromium } = await import(pathToFileURL(path.join(LIB, 'node_modules/playwright-core/index.mjs')).href);
const { ARGS, EXE } = await import(pathToFileURL(path.join(LIB, 'core/render/browser.mjs')).href);
const FILE = path.resolve(ROOT, process.argv[2] || 'phones-under-45k.html');
const OUT = path.resolve(ROOT, process.argv[3] || 'out');
const POSTER = process.env.POSTER !== '0';
fs.mkdirSync(OUT, { recursive: true });
const URL_ = pathToFileURL(FILE).href;
const browser = await chromium.launch({ executablePath: EXE, args: ARGS });
const report = { errors: [], overflow: {}, clipped: {}, shots: [] };

async function open(name, opts) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') report.errors.push(`[${name}] ${m.text()}`); });
  page.on('pageerror', e => report.errors.push(`[${name}] ${e.message}`));
  await page.goto(URL_, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__reportReady === true, null, { timeout: 15000 });
  return { ctx, page };
}
const shot = async (page, name, opt = {}) => { const f = path.join(OUT, name + '.png'); await page.screenshot({ path: f, ...opt }); report.shots.push(name); return f; };
const toEl = (page, sel, off = 0) => page.evaluate(([sel, off]) => { const e = document.querySelector(sel); if (!e) return false; const b = document.querySelector('.bar')?.offsetHeight || 48; scrollTo(0, e.getBoundingClientRect().top + scrollY - b + off); return true; }, [sel, off]);
const toPin = (page, sel, p) => page.evaluate(([sel, p]) => { const e = document.querySelector(sel); const b = document.querySelector('.bar')?.offsetHeight || 48; const total = e.offsetHeight - (innerHeight - b); scrollTo(0, e.getBoundingClientRect().top + scrollY - b + p * total); }, [sel, p]);
async function scrollThrough(page) {
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 400) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(40); }
  await page.waitForTimeout(400);
}
// anything poking out past the viewport edges, outside the scrollable table and the dialog
const overflow = page => page.evaluate(() => {
  const W = document.documentElement.clientWidth, bad = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('.mx-wrap,dialog,template,.claims,svg,.bar-idx .lbl,.toast')) continue;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.position === 'fixed') continue;
    if (r.right > W + 1 || r.left < -1) bad.push(`${e.tagName.toLowerCase()}.${[...e.classList].join('.')} [${Math.round(r.left)}→${Math.round(r.right)} of ${W}] ${e.textContent.trim().slice(0, 40)}`);
  }
  return bad.slice(0, 12);
});
// text that does not fit its own box (one-line headings, giant numbers)
const clipped = page => page.evaluate(() => {
  const bad = [];
  for (const sel of ['.roll>span', '.lead .big', '.cap-num', '.ans-name', '.ans-big', '.finding', '.sec-h h2', '.v-line h2', '.mx-tools', '.r-sc', '.dt-name', '.dt-foot', '.v-tile .ft-name']) {
    for (const e of document.querySelectorAll(sel)) {
      const host = sel === '.lead .big' ? e.closest('.board-l') : e;
      const over = sel === '.lead .big' ? e.getBoundingClientRect().right - host.getBoundingClientRect().right : e.scrollWidth - e.clientWidth;
      if (over > 1) bad.push(`${sel} "${e.textContent.trim().slice(0, 36)}" over by ${Math.round(over)}px`);
    }
  }
  return bad;
});

async function pass(name, opts, mobile) {
  const { ctx, page } = await open(name, opts);
  const V = opts.viewport;
  await shot(page, `${name}-01-cap`);
  for (const p of [0.3, 0.62, 0.69, 0.75, 1]) { await toPin(page, '#field', p); await page.waitForTimeout(p === 0.69 ? 260 : 700); await shot(page, `${name}-02-field-${String(Math.round(p * 100)).padStart(3, '0')}`); }
  await toEl(page, '#cat-perf'); await page.waitForTimeout(380); await shot(page, `${name}-04-perf-mid`);
  await scrollThrough(page);
  report.overflow[name] = await overflow(page);
  report.clipped[name] = await clipped(page);
  await toEl(page, '#answer'); await page.waitForTimeout(500); await shot(page, `${name}-03-answer`);
  if (mobile) { await toEl(page, '#answer', V.height * 0.85); await page.waitForTimeout(300); await shot(page, `${name}-03-answer-b`); }
  for (const c of ['perf', 'camera', 'battery', 'display', 'software', 'build', 'value']) { await toEl(page, `#cat-${c}`, mobile ? 0 : -40); await page.waitForTimeout(250); await shot(page, `${name}-04-${c}`); }
  if (mobile) { await toEl(page, '#cat-perf .board-r'); await page.waitForTimeout(250); await shot(page, `${name}-04-perf-rows`); }
  await toEl(page, '#value-map'); await page.waitForTimeout(300); await shot(page, `${name}-05-vmap`);
  await toEl(page, '#value-map .vmap-box', -24); await page.waitForTimeout(300); await shot(page, `${name}-05-vmap-b`);
  await toEl(page, '#matrix .mx-tools', -24); await page.waitForTimeout(200);
  await page.click('#matrix thead th[data-c="2"] button'); await page.waitForTimeout(450); await shot(page, `${name}-06-matrix`);
  await page.evaluate(() => { const w = document.querySelector('.mx-wrap'); w.scrollTo(w.scrollWidth, 400); }); await page.waitForTimeout(200); await shot(page, `${name}-06-matrix-b`);
  await toEl(page, '#dossiers'); await page.waitForTimeout(300); await shot(page, `${name}-07-dossiers`);
  await page.click('.dtile'); await page.waitForTimeout(160); await shot(page, `${name}-07-dossier-mid`);
  await page.waitForTimeout(900); await shot(page, `${name}-07-dossier-open`);
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  report[`${name}-dialog-closed`] = await page.evaluate(() => !document.querySelector('dialog.dossier').open);
  await toEl(page, '#weights .w-box', -24); await page.waitForTimeout(300);
  await page.evaluate(() => { const i = document.querySelector('#w-battery'); i.value = 3; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(260); await shot(page, `${name}-08-weights-mid`);
  await page.waitForTimeout(700); await shot(page, `${name}-08-weights`);
  report[`${name}-weights-top`] = await page.evaluate(() => document.querySelector('.w-list .row.top b')?.textContent);
  for (const p of [0.3, 0.6, 1]) { await toPin(page, '#verdict', p); await page.waitForTimeout(450); await shot(page, `${name}-09-verdict-${String(Math.round(p * 100)).padStart(3, '0')}`); }
  await toEl(page, '.v-line'); await page.waitForTimeout(300); await shot(page, `${name}-09-vline`);
  await toEl(page, '#method'); await page.waitForTimeout(300); await shot(page, `${name}-10-method`);
  report[`${name}-nav`] = await page.evaluate(() => document.querySelector('.bar-now')?.textContent || document.querySelector('.bar-idx a[aria-current]')?.dataset.label);
  await ctx.close();
}

await pass('desk', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await pass('mob', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, true);
{ // reduced motion: every final state, one long page
  const { ctx, page } = await open('rm', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  report.overflow.rm = await overflow(page);
  const H = report.rmHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0, k = 1; y < H; y += 5400, k++) await shot(page, `rm-full-${k}`, { fullPage: true, clip: { x: 0, y, width: 1440, height: Math.min(5400, H - y) } });
  await ctx.close();
}
if (POSTER) { // poster: the turn, mid-flight, at 1920×1080
  const { ctx, page } = await open('poster', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const at = +(process.env.POSTER_AT || 0.69);
  await toPin(page, '#field', 0.62); await page.waitForTimeout(700);
  await toPin(page, '#field', at); await page.waitForTimeout(+(process.env.POSTER_MS || 250));
  await page.screenshot({ path: path.join(ROOT, 'poster.jpg'), type: 'jpeg', quality: 88 });
  await ctx.close();
}
{ // contact sheets: every shot of a pass on one page, for a quick look
  const ctx = await browser.newContext({ viewport: { width: 1800, height: 1000 } }); const page = await ctx.newPage();
  for (const [pfx, cols, w] of [['desk', 4, 440], ['mob', 8, 214]]) {
    const items = report.shots.filter(s => s.startsWith(pfx + '-'));
    const img = s => `data:image/png;base64,${fs.readFileSync(path.join(OUT, s + '.png')).toString('base64')}`;
    await page.setContent(`<body style="margin:0;background:#222;font:12px monospace;color:#ccc"><div style="display:grid;grid-template-columns:repeat(${cols},${w}px);gap:6px;padding:6px">${items.map(s => `<div><img src="${img(s)}" style="width:${w}px;display:block"><div>${s}</div></div>`).join('')}</div></body>`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, `sheet-${pfx}.png`), fullPage: true });
  }
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(OUT, 'check.json'), JSON.stringify(report, null, 1));
const { shots, ...rest } = report;
console.log(JSON.stringify(rest, null, 1));
console.log(`${shots.length} shots in ${path.relative(ROOT, OUT) || OUT}`);
process.exit(report.errors.length ? 1 : 0);
