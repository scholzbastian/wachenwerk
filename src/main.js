// WachenWerk 3D – Oberfläche und Steuerung
import { VERSION, ROOMS, ITEMS, OPENINGS, QUICK, FUNC, VEHICLE_TASK, NORM_OPTIONS, TYPE_OPTIONS, SRC, COMPASS, PRICES } from './data.js';
import * as M from './model.js';
import { S, L, commit, snap, r2, roomName, itemName, isOut, area } from './model.js';
import { drawPlan, handles, fmt } from './view2d.js';
import * as V3 from './view3d.js';
import { runChecks, summary, compare, STATUS } from './check.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const eur = (v) => Math.round(v).toLocaleString('de-DE') + ' €';

const U = { phase: 'fahrzeuge', mode: '2d', tool: 'select', sel: null, view: { s: 20, ox: 40, oy: 40 }, underlay: true, marks: null, result: null, showPaths: false, cat: 'quick', search: '', openIssue: null, filter: 'rg' };

// ---------- Hilfen ----------
function toast(t, ms = 2600) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms); }
function modal(html, opts = {}) {
  const m = $('#modal'); m.innerHTML = `<div class="dlg ${opts.wide ? 'wide' : ''}">${opts.close === false ? '' : '<button class="x" data-close aria-label="Schließen">×</button>'}${html}</div>`; m.classList.add('on');
  $$('[data-close]', m).forEach((b) => b.addEventListener('click', closeModal)); return m;
}
function closeModal() { $('#modal').classList.remove('on'); $('#modal').innerHTML = ''; }
const srcLinks = (ids) => (ids || []).filter((k) => SRC[k]).map((k) => SRC[k].u ? `<a href="${SRC[k].u}" target="_blank" rel="noopener">${esc(SRC[k].t)}</a>` : `<span>${esc(SRC[k].t)}</span>`).join('<br>');

// ---------- Kosten (Lehrmodell) ----------
const ITEM_CAT = { 'Fahrzeuge': 'Fahrzeuge', 'Medizin & Lager': 'Medizin & Hygiene', 'Hygiene': 'Medizin & Hygiene', 'Freizeit & Außen': 'Freizeit & Außen', 'Technik & Verbindung': 'Technik', 'Sanitär & Umkleide': 'Einrichtung', 'Aufenthalt & Küche': 'Einrichtung', 'Ruhe & Büro': 'Einrichtung' };
export function costs(P) {
  const c = { 'Gebäude': 0, 'Öffnungen': 0, 'Technik': 0, 'Einrichtung': 0, 'Medizin & Hygiene': 0, 'Freizeit & Außen': 0, 'Außenanlagen': 0, 'Fahrzeuge': 0 };
  let inA = 0, outA = 0;
  for (const l of P.levels) {
    for (const r of l.rooms) { const a = area(r); if (isOut(r)) { outA += a; c['Außenanlagen'] += a * (ROOMS[r.type].drive ? PRICES.driveway : PRICES.outside); } else { inA += a; c['Gebäude'] += a * (ROOMS[r.type].f === 'einsatz' ? PRICES.hall : PRICES.building); } }
    for (const d of l.doors) c['Öffnungen'] += OPENINGS[d.type].p;
    for (const o of l.items) { const it = ITEMS[o.type]; const k = it.t && it.t.includes('fahrzeug') ? 'Fahrzeuge' : ITEM_CAT[it.g] || 'Einrichtung'; c[k] += it.p; }
  }
  const total = Object.values(c).reduce((a, b) => a + b, 0);
  return { c, total, noVeh: total - c['Fahrzeuge'], inA, outA };
}

// ---------- Rendering ----------
const cv = () => $('#plan');
function draw() {
  if (U.mode !== '2d' || !S.P) return;
  const c = cv(), r = c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
  const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const paths = U.showPaths && U.result ? U.result.issues.filter((i) => i.mark && i.mark.path).map((i) => i.mark.path) : null;
  drawPlan(ctx, S.P, S.li, U.view, { size: { width: r.width, height: r.height }, underlay: U.underlay, locked: !!S.P.meta.lock, sel: U.sel, marks: U.marks, draft: U.draft, paths: paths || undefined });
}
let rafPending = false;
function redraw() { if (rafPending) return; rafPending = true; requestAnimationFrame(() => { rafPending = false; draw(); }); }
function refresh3d() { if (U.mode === '3d' && V3.has3d()) V3.build3d(S.P, S.li, U.marks); }
function fit() {
  const c = cv().getBoundingClientRect(), b = M.bounds(L()) || { x0: 0, y0: 0, x1: S.P.meta.plotW, y1: S.P.meta.plotD };
  const pad = 2, w = Math.max(8, b.x1 - b.x0 + pad * 2), h = Math.max(8, b.y1 - b.y0 + pad * 2);
  const s = Math.max(5, Math.min(60, Math.min(c.width / w, c.height / h)));
  U.view = { s, ox: (c.width - (b.x1 - b.x0) * s) / 2 - b.x0 * s, oy: (c.height - (b.y1 - b.y0) * s) / 2 - b.y0 * s }; redraw();
}
const toM = (px, py) => ({ x: (px - U.view.ox) / U.view.s, y: (py - U.view.oy) / U.view.s });

// ---------- Oberfläche ----------
function renderAll() { renderHeader(); renderSide(); renderStageBar(); renderProps(); redraw(); refresh3d(); }
function renderHeader() {
  $('#pname').textContent = S.P.meta.name + (S.P.meta.group ? ' · ' + S.P.meta.group : '');
  $$('#phases button').forEach((b) => b.classList.toggle('on', b.dataset.phase === U.phase));
  $('#undo').disabled = !S.undo.length; $('#redo').disabled = !S.redo.length;
  $('#save').textContent = M.storageOk ? 'Gespeichert' : 'Speicherfehler';
  $('#save').classList.toggle('bad', !M.storageOk);
}
function renderStageBar() {
  $('#lvl').innerHTML = S.P.levels.map((l, i) => `<option value="${i}" ${i === S.li ? 'selected' : ''}>${esc(l.name)}</option>`).join('');
  $('#m2d').classList.toggle('on', U.mode === '2d'); $('#m3d').classList.toggle('on', U.mode === '3d');
  $('#under').classList.toggle('on', U.underlay); $('#under').hidden = S.li === 0 || U.mode !== '2d';
  $('#bar3d').hidden = U.mode !== '3d'; $('#bar2d').style.display = U.mode === '2d' ? 'contents' : 'none';
  $('#o3lv').textContent = { cur: 'Nur dieses Geschoss', upto: 'Bis zu diesem Geschoss', out: 'Außenansicht mit Dach' }[V3.opt3.levels];
  $('#o3doll').classList.toggle('on', V3.opt3.doll); $('#o3lab').classList.toggle('on', V3.opt3.labels);
  $('#o3doll').hidden = $('#o3lab').hidden = V3.opt3.levels === 'out';
  $('#lock').hidden = U.mode !== '2d'; $('#lock').classList.toggle('on', !!S.P.meta.lock); $('#lock').textContent = S.P.meta.lock ? 'Grundriss fixiert' : 'Grundriss fixieren';
  $('#paths').classList.toggle('on', U.showPaths); $('#paths').hidden = !U.result;
  $$('#tools [data-t]').forEach((b) => b.classList.toggle('on', U.tool === b.dataset.t));
  const hint = U.tool === 'select' ? 'Antippen: auswählen · Ziehen: verschieben · leere Fläche ziehen: Ansicht verschieben · zwei Finger: zoomen' :
    U.tool.startsWith('room:') ? `${ROOMS[U.tool.slice(5)].n}: Rechteck mit dem Finger aufziehen oder antippen (4 × 4 m)` :
    U.tool.startsWith('item:') ? `${ITEMS[U.tool.slice(5)].n}: an die gewünschte Stelle tippen` :
    U.tool.startsWith('quick:') ? 'Schnellbau: Ecke oben links antippen' :
    U.tool.startsWith('door:') ? `${OPENINGS[U.tool.slice(5)].n}: auf eine Wand tippen` : '';
  $('#hint').textContent = U.mode === '3d' ? 'Ein Finger: drehen · zwei Finger: zoomen und verschieben' : hint;
}

// ----- Seitenleiste je Phase -----
function renderSide() {
  const el = $('#side'), keep = el.dataset.phase === U.phase ? el.scrollTop : 0; el.dataset.phase = U.phase;
  if (U.phase === 'fahrzeuge') el.innerHTML = sideVehicles();
  else if (U.phase === 'bauen') el.innerHTML = sideCatalog();
  else if (U.phase === 'check') el.innerHTML = sideCheck();
  else el.innerHTML = sidePresent();
  bindSide(); el.scrollTop = keep;
}
function sideVehicles() {
  const t = S.P.task;
  const rows = VEHICLE_TASK.map((v) => {
    const a = t[v.v] || {}, fb = a.checked ? feedback(v, a) : null;
    return `<div class="card veh">
      <h4>${esc(v.name)} <small>geplant: ${S.P.meta[v.v] || 0}</small></h4>
      <label>Norm <select data-task="${v.v}" data-k="norm">${NORM_OPTIONS.map(([k, n]) => `<option value="${k}" ${a.norm === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Typ <select data-task="${v.v}" data-k="type">${TYPE_OPTIONS.map(([k, n]) => `<option value="${k}" ${a.type === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="full">Begründung (für die Präsentation)<textarea data-task="${v.v}" data-k="why" rows="2" placeholder="Warum gilt diese Norm?">${esc(a.why || '')}</textarea></label>
      ${fb ? `<div class="fb ${fb.ok ? 'ok' : 'no'}">${fb.ok ? '✓ ' : '✗ '}${esc(fb.text)}</div>` : ''}
    </div>`;
  }).join('');
  return `<div class="sec"><h3>1 · Fahrzeuge und Normen</h3>
    <p class="lead"><b>Auftrag:</b> Ordnen Sie Ihren Fahrzeugen die passende Norm und den Typ zu. Nutzen Sie dafür den Normen-Kompass. Begründen Sie kurz – Sie präsentieren das später.</p>
    <div class="card"><h4>Projektangaben</h4><div class="grid3">
      <label>RTW<input type="number" min="0" max="12" data-meta="rtw" value="${S.P.meta.rtw}"></label>
      <label>KTW<input type="number" min="0" max="12" data-meta="ktw" value="${S.P.meta.ktw}"></label>
      <label>NEF<input type="number" min="0" max="12" data-meta="nef" value="${S.P.meta.nef}"></label></div>
      <label>Gleichzeitig anwesendes Personal<input type="number" min="1" max="60" data-meta="staff" value="${S.P.meta.staff}"></label></div>
    ${rows}
    <button class="primary wide" id="taskcheck">Zuordnung überprüfen</button>
    <p class="small">Neue Information: Die Fahrzeugmaße im Katalog sind typische Modellannahmen. Verbindliche Maße stehen in den Herstellerangaben, die Anforderungen in den Normen.</p>
    <h3>Normen-Kompass</h3>${compassHtml()}
    <button class="wide" data-phase-go="bauen">Weiter: Wache bauen →</button></div>`;
}
function feedback(v, a) {
  const normOk = a.norm === v.norm, typeOk = v.type === 'A|B' ? ['A1', 'A2', 'B'].includes(a.type) : a.type === v.type;
  return { ok: normOk && typeOk, text: normOk && typeOk ? v.explain : `${!normOk ? 'Die Norm passt noch nicht. ' : ''}${!typeOk ? 'Der Typ passt noch nicht. ' : ''}Tipp: Prüfen Sie im Normen-Kompass, ob das Fahrzeug Patienten transportiert.` };
}
const compassHtml = () => COMPASS.map((c, i) => `<details class="compass"><summary>${esc(c.h)}</summary><p>${esc(c.b)}</p><p class="q">Denkfrage: ${esc(c.q)}</p>${c.s.length ? `<p class="src">${srcLinks(c.s)}</p>` : ''}</details>`).join('');

function sideCatalog() {
  const tabs = [['quick', 'Schnellbau'], ['rooms', 'Räume'], ['items', 'Objekte'], ['open', 'Türen & Tore']];
  const q = U.search.trim().toLowerCase(), m = (n) => !q || n.toLowerCase().includes(q);
  let body = '';
  if (U.cat === 'quick') body = QUICK.filter((x) => m(x.n)).map((x) => `<button class="cat" data-tool="quick:${x.id}"><span class="sw" style="background:${ROOMS[x.room].c}"></span><b>${esc(x.n)}</b><small>${fmt(x.w)} × ${fmt(x.d)} m, möbliert</small></button>`).join('');
  if (U.cat === 'rooms') body = groupBy(Object.entries(ROOMS).filter(([, r]) => m(r.n)), ([, r]) => r.g).map(([g, list]) => `<h5>${esc(g)}</h5>` + list.map(([k, r]) => `<button class="cat" data-tool="room:${k}"><span class="sw" style="background:${r.c}"></span><b>${esc(r.n)}</b><small>${esc(FUNC[r.f])}</small></button>`).join('')).join('');
  if (U.cat === 'items') body = groupBy(Object.entries(ITEMS).filter(([, r]) => m(r.n)), ([, r]) => r.g).map(([g, list]) => `<h5>${esc(g)}</h5>` + list.map(([k, r]) => `<button class="cat" data-tool="item:${k}"><span class="sw" style="background:${r.c}"></span><b>${esc(r.n)}</b><small>${fmt(r.w)} × ${fmt(r.d)} m</small></button>`).join('')).join('');
  if (U.cat === 'open') body = Object.entries(OPENINGS).map(([k, o]) => `<button class="cat" data-tool="door:${k}"><span class="sw" style="background:#cbd5e1"></span><b>${esc(o.n)}</b><small>${fmt(o.w)} m breit${o.walk ? '' : ', nicht begehbar'}</small></button>`).join('') + '<p class="small">Tür auf eine Wand tippen. Liegt die Wand zwischen zwei Räumen, verbindet die Tür beide Räume.</p>';
  return `<div class="sec"><h3>2 · Wache bauen</h3>
    <p class="lead"><b>Auftrag:</b> Planen Sie eine funktionierende Wache für Ihre Fahrzeuge und Ihr Personal. Kreative Ideen sind ausdrücklich erwünscht. Starten Sie danach den Wachen-Check.</p>
    <div class="tabs">${tabs.map(([k, n]) => `<button data-cat="${k}" class="${U.cat === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <input type="search" id="search" placeholder="Suchen …" value="${esc(U.search)}">
    <div class="catlist">${body || '<p class="small">Keine Treffer.</p>'}</div></div>`;
}
const groupBy = (arr, fn) => { const m = new Map(); for (const x of arr) { const k = fn(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return [...m]; };

function sideCheck() {
  const R = U.result;
  let html = `<div class="sec"><h3>3 · Wachen-Check</h3>
    <p class="lead"><b>Auftrag:</b> Starten Sie den Check. Lesen Sie die Hinweise, diskutieren Sie die Fragen und verbessern Sie Ihre Planung. Danach erneut prüfen.</p>
    <button class="primary wide" id="runcheck">${R ? 'Erneut prüfen' : 'Wachen-Check starten'}</button>`;
  if (!R) return html + `<p class="small">Der erste Check wird als „erster Entwurf“ gespeichert. So sehen Sie später, was Sie verbessert haben.</p>${legend()}</div>`;
  const c = summary(R.issues);
  html += `<div class="sum"><span class="b r">${c.r}</span><span class="b y">${c.y}</span><span class="b g">${c.g}</span><span class="b n">${c.n}</span></div>`;
  if (S.P.baseline && S.P.baseline.at !== R.at) { const k = compare(S.P.baseline.issues, R.issues); html += `<div class="card cmp"><b>Vergleich mit dem ersten Entwurf</b><br>Behoben: ${k.fixed.length} · noch offen: ${k.open.length} · neu: ${k.added.length} <button class="mini" id="showcmp">Details</button></div>`; }
  html += `<div class="tabs">${[['rg', 'Probleme'], ['all', 'Alle'], ['n', 'Grau']].map(([k, n]) => `<button data-filter="${k}" class="${U.filter === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const list = R.issues.filter((i) => U.filter === 'all' || (U.filter === 'rg' ? ['r', 'y'].includes(i.st) : i.st === 'n'));
  html += groupBy(list.sort((a, b) => 'rygn'.indexOf(a.st) - 'rygn'.indexOf(b.st)), (i) => i.cat).map(([cat, items]) => `<h5>${esc(cat)}</h5>` + items.map((i) => `
    <div class="issue ${i.st} ${U.openIssue === i.id ? 'open' : ''}" data-issue="${esc(i.id)}">
      <div class="ih"><span class="dot ${i.st}" title="${STATUS[i.st]}"></span><b>${esc(i.title)}</b></div>
      ${U.openIssue === i.id ? `<div class="ib"><p><i>${esc(i.where)}</i></p><p><b>Warum?</b> ${esc(i.why)}</p>${i.cons ? `<p><b>Folge:</b> ${esc(i.cons)}</p>` : ''}<p class="q"><b>Diskutieren Sie:</b> ${esc(i.q)}</p>${i.hint ? `<details><summary>Lösungsidee</summary><p>${esc(i.hint)}</p></details>` : ''}${i.src.length ? `<p class="src">${srcLinks(i.src)}</p>` : ''}</div>` : ''}
    </div>`).join('')).join('') || '<p class="small">Keine Einträge in dieser Ansicht.</p>';
  return html + legend() + `<p class="small">Der Check arbeitet regelbasiert mit einem 0,25-m-Raster. Er ersetzt keine Fachplanung und bestätigt keine Normkonformität.</p></div>`;
}
const legend = () => `<p class="legend"><span class="dot r"></span>wesentliches Problem <span class="dot y"></span>Hinweis <span class="dot g"></span>ohne erkennbares Problem <span class="dot n"></span>nicht automatisch beurteilbar<br><span class="ln o"></span>Alarmweg <span class="ln v"></span>kontaminiert <span class="ln gr"></span>sauber</p>`;

function sidePresent() {
  const k = costs(S.P);
  return `<div class="sec"><h3>4 · Präsentieren</h3>
    <p class="lead"><b>Auftrag:</b> Stellen Sie Ihre Wache in 3–5 Minuten vor: Fahrzeuge und Normen, Hygienekonzept, Alarmwege, was Sie verbessert haben und was Sie noch offen sehen.</p>
    <button class="primary wide" data-pres="short">Präsentation kurz (ca. 3 Min.)</button>
    <button class="wide" data-pres="long">Präsentation ausführlich (ca. 5 Min.)</button>
    <h4>Kosten (Lehrmodell)</h4>${costTable(k)}
    <p class="small">${esc(PRICES.stand)}. Grobe Pauschalen je m² und Richtpreise je Objekt, keine Kostenermittlung nach DIN 276. Kein Budgetlimit.</p>
    <button class="wide" id="print">Projektmappe drucken / als PDF sichern</button>
    <button class="wide" id="png">Grundriss als Bild sichern</button></div>`;
}
const costTable = (k) => `<table class="cost">${Object.entries(k.c).filter(([, v]) => v).map(([n, v]) => `<tr><td>${n}</td><td>${eur(v)}</td></tr>`).join('')}<tr class="t"><td>Summe ohne Fahrzeuge</td><td>${eur(k.noVeh)}</td></tr><tr class="t"><td>Summe mit Fahrzeugen</td><td>${eur(k.total)}</td></tr></table><p class="small">Innenfläche ${fmt(k.inA)} m² · Außenflächen ${fmt(k.outA)} m²</p>`;

function bindSide() {
  $$('#side [data-tool]').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));
  $$('#side [data-cat]').forEach((b) => b.addEventListener('click', () => { U.cat = b.dataset.cat; renderSide(); }));
  const s = $('#search'); if (s) s.addEventListener('input', () => { U.search = s.value; const pos = s.selectionStart; renderSide(); const n = $('#search'); n.focus(); n.setSelectionRange(pos, pos); });
  $$('#side [data-phase-go]').forEach((b) => b.addEventListener('click', () => setPhase(b.dataset.phaseGo)));
  $$('#side [data-task]').forEach((el) => el.addEventListener('change', () => { const v = el.dataset.task; commit('task', () => { S.P.task[v] = Object.assign({}, S.P.task[v], { [el.dataset.k]: el.value, checked: false }); }); renderSide(); }));
  $$('#side [data-meta]').forEach((el) => el.addEventListener('change', () => { const v = Math.max(0, Math.round(+el.value || 0)); commit('meta', () => { S.P.meta[el.dataset.meta] = v; }); renderSide(); }));
  const tc = $('#taskcheck'); if (tc) tc.addEventListener('click', () => { commit('taskcheck', () => { for (const v of VEHICLE_TASK) S.P.task[v.v] = Object.assign({}, S.P.task[v.v], { checked: true }); }); renderSide(); });
  const rc = $('#runcheck'); if (rc) rc.addEventListener('click', doCheck);
  $$('#side [data-filter]').forEach((b) => b.addEventListener('click', () => { U.filter = b.dataset.filter; renderSide(); }));
  $$('#side [data-issue]').forEach((b) => b.querySelector('.ih').addEventListener('click', () => {
    const id = b.dataset.issue; U.openIssue = U.openIssue === id ? null : id;
    const i = U.result.issues.find((x) => x.id === id); U.marks = U.openIssue ? i.mark : null;
    if (U.openIssue && i.mark) { const lv = markLevel(i.mark); if (lv !== null && lv !== S.li) S.li = lv; }
    renderAll();
  }));
  const sc = $('#showcmp'); if (sc) sc.addEventListener('click', showCompare);
  $$('#side [data-pres]').forEach((b) => b.addEventListener('click', () => present(b.dataset.pres)));
  const pr = $('#print'); if (pr) pr.addEventListener('click', printBook);
  const pn = $('#png'); if (pn) pn.addEventListener('click', exportPng);
}
function markLevel(mk) {
  const ids = [...(mk.rooms || []), ...(mk.items || []), ...(mk.doors || [])];
  for (let i = 0; i < S.P.levels.length; i++) { const l = S.P.levels[i]; if (ids.some((id) => l.rooms.some((r) => r.id === id) || l.items.some((o) => o.id === id) || l.doors.some((d) => d.id === id))) return i; }
  if (mk.path && mk.path.pts.length) return mk.path.pts[0].li;
  return null;
}
function doCheck() {
  const t0 = performance.now(); let R;
  try { R = runChecks(S.P); } catch (e) { toast('Check-Fehler: ' + e.message, 6000); console.error(e); return; }
  U.result = R; U.openIssue = null; U.marks = null;
  if (!S.P.baseline) { commit('baseline', () => { S.P.baseline = { at: R.at, issues: R.issues.map(({ id, st, title, cat }) => ({ id, st, title, cat })), snap: JSON.parse(JSON.stringify(S.P.levels)), cost: costs(S.P).total }; }); toast('Erster Entwurf gespeichert – verbessern Sie nun Ihre Planung.'); }
  else toast(`Check abgeschlossen (${Math.round(performance.now() - t0)} ms)`);
  renderAll();
}
function showCompare() {
  const k = compare(S.P.baseline.issues, U.result.issues), li = (a) => a.map((i) => `<li><span class="dot ${i.st}"></span>${esc(i.title)}</li>`).join('') || '<li>–</li>';
  modal(`<h2>Vergleich: erster Entwurf und aktuelle Planung</h2>
    <div class="cmpimg"><figure><canvas id="cmpA"></canvas><figcaption>Erster Entwurf (${new Date(S.P.baseline.at).toLocaleString('de-DE')})</figcaption></figure><figure><canvas id="cmpB"></canvas><figcaption>Aktuelle Planung</figcaption></figure></div>
    <div class="cols3"><div><h4>Behoben (${k.fixed.length})</h4><ul>${li(k.fixed)}</ul></div><div><h4>Noch offen (${k.open.length})</h4><ul>${li(k.open)}</ul></div><div><h4>Neu (${k.added.length})</h4><ul>${li(k.added)}</ul></div></div>
    <p class="small">Kosten (Lehrmodell): vorher ${eur(S.P.baseline.cost)}, jetzt ${eur(costs(S.P).total)}</p>`, { wide: true });
  renderMini($('#cmpA'), Object.assign({}, S.P, { levels: S.P.baseline.snap }), 0, 520, 320); renderMini($('#cmpB'), S.P, 0, 520, 320);
}
function renderMini(canvas, P, li, w, h, opts = {}) {
  const dpr = 2; canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = '100%'; canvas.style.maxWidth = w + 'px';
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const b = M.bounds(P.levels[li]) || { x0: 0, y0: 0, x1: P.meta.plotW, y1: P.meta.plotD };
  const s = Math.min(w / (b.x1 - b.x0 + 4), h / (b.y1 - b.y0 + 4));
  drawPlan(ctx, P, li, { s, ox: (w - (b.x1 - b.x0) * s) / 2 - b.x0 * s, oy: (h - (b.y1 - b.y0) * s) / 2 - b.y0 * s }, Object.assign({ size: { width: w, height: h }, grid: false }, opts));
}

// ---------- Eigenschaften der Auswahl ----------
function renderProps() {
  const el = $('#props'), o = U.sel;
  if (!o || U.mode !== '2d') { el.hidden = true; return; }
  el.hidden = false;
  const lv = L();
  if (lv.rooms.includes(o)) {
    el.innerHTML = `<div class="ph"><b>Raum</b><button class="x" id="pclose">×</button></div>
      <label>Raumtyp<select id="ptype">${groupBy(Object.entries(ROOMS), ([, r]) => r.g).map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(([k, r]) => `<option value="${k}" ${o.type === k ? 'selected' : ''}>${esc(r.n)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <label>Eigener Name<input id="pname2" value="${esc(o.name || '')}" placeholder="${esc(ROOMS[o.type].n)}"></label>
      <div class="grid2"><label>Breite (m)<input type="number" step="0.25" min="1" id="pw" value="${o.w}"></label><label>Tiefe (m)<input type="number" step="0.25" min="1" id="pd" value="${o.d}"></label></div>
      <p class="small">${fmt(area(o))} m² · ${esc(FUNC[ROOMS[o.type].f])}</p>
      ${S.P.meta.lock ? '<p class="small">Der Grundriss ist fixiert. Lage und Größe sind gesperrt; lösen Sie die Fixierung oben, um Räume zu verändern.</p>' : '<div class="row"><button id="prot">Drehen</button><button id="pdup">Kopieren</button><button class="danger" id="pdel">Löschen</button></div>'}`;
    if (S.P.meta.lock) { $('#pw').disabled = true; $('#pd').disabled = true; }
    $('#ptype').addEventListener('change', (e) => commit('type', () => { o.type = e.target.value; }));
    $('#pname2').addEventListener('change', (e) => commit('name', () => { o.name = e.target.value.trim().slice(0, 40); }));
    const dim = (k) => (e) => { const v = Math.max(1, snap(+e.target.value || 1)); commit('dim', () => { o[k] = v; }); };
    $('#pw').addEventListener('change', dim('w')); $('#pd').addEventListener('change', dim('d'));
    if (!S.P.meta.lock) $('#prot').addEventListener('click', () => commit('rot', () => M.rotateRoom(lv, o)));
    if (!S.P.meta.lock) $('#pdup').addEventListener('click', () => { let n; commit('dup', () => { n = M.addRoom(lv, o.type, o.x + o.w + 0.5, o.y, o.w, o.d); n.name = o.name; }); U.sel = n; renderAll(); });
    if (!S.P.meta.lock) $('#pdel').addEventListener('click', () => { const c = M.contentsOf(lv, o); commit('del', () => { lv.rooms.splice(lv.rooms.indexOf(o), 1); lv.items = lv.items.filter((x) => !c.items.includes(x)); lv.doors = lv.doors.filter((x) => !c.doors.includes(x) || lv.rooms.some((r) => M.doorOnRoom(x, r) && !isOut(r))); }); U.sel = null; renderAll(); });
  } else if (lv.items.includes(o)) {
    const c = ITEMS[o.type];
    el.innerHTML = `<div class="ph"><b>${esc(c.n)}</b><button class="x" id="pclose">×</button></div>
      <p class="small">${fmt(o.w)} × ${fmt(o.d)} m · Höhe ${fmt(c.h)} m · ca. ${eur(c.p)} (Lehrannahme)</p>
      ${c.t && c.t.includes('fahrzeug') ? '<p class="small">Maße: typische Modellannahme, keine Normangabe.</p>' : ''}
      <div class="row"><button id="prot">Drehen</button><button id="pdup">Kopieren</button><button class="danger" id="pdel">Löschen</button></div>`;
    $('#prot').addEventListener('click', () => commit('rot', () => M.rotateItem(o)));
    $('#pdup').addEventListener('click', () => { let n; commit('dup', () => { n = M.addItem(lv, o.type, o.x + 0.3, o.y + 0.3); n.w = o.w; n.d = o.d; }); U.sel = n; renderAll(); });
    $('#pdel').addEventListener('click', () => { commit('del', () => { lv.items.splice(lv.items.indexOf(o), 1); }); U.sel = null; renderAll(); });
  } else if (lv.doors.includes(o)) {
    el.innerHTML = `<div class="ph"><b>${esc(OPENINGS[o.type].n)}</b><button class="x" id="pclose">×</button></div>
      <label>Art<select id="ptype">${Object.entries(OPENINGS).map(([k, d]) => `<option value="${k}" ${o.type === k ? 'selected' : ''}>${esc(d.n)}</option>`).join('')}</select></label>
      <label>Breite (m)<input type="number" step="0.1" min="0.6" max="6" id="pw" value="${o.w}"></label>
      <div class="row"><button class="danger" id="pdel">Löschen</button></div>`;
    $('#ptype').addEventListener('change', (e) => commit('type', () => { o.type = e.target.value; o.w = OPENINGS[o.type].w; }));
    $('#pw').addEventListener('change', (e) => commit('w', () => { o.w = Math.max(0.6, Math.min(6, Math.round((+e.target.value || 1) * 10) / 10)); }));
    $('#pdel').addEventListener('click', () => { commit('del', () => { lv.doors.splice(lv.doors.indexOf(o), 1); }); U.sel = null; renderAll(); });
  } else { U.sel = null; el.hidden = true; return; }
  $('#pclose').addEventListener('click', () => { U.sel = null; renderAll(); });
}

// ---------- Werkzeuge und Zeigerbedienung ----------
function setTool(t) {
  if (S.P.meta.lock && (t.startsWith('room:') || t.startsWith('quick:'))) { toast('Der Grundriss ist fixiert. Lösen Sie die Fixierung oben, um Räume anzulegen.'); return; }
  U.tool = t; if (t !== 'select') U.sel = null;
  if (U.mode !== '2d') setMode('2d');
  renderStageBar(); renderProps(); redraw();
  if (t !== 'select' && window.innerWidth < 900) $('#side').classList.remove('open');
}
const pts = new Map(); let drag = null, pinch = null;
function hitItem(p) { return [...L().items].reverse().find((o) => M.inRect(p, o, 0.05)) || null; }
function hitDoor(p) { return L().doors.find((d) => d.o === 'h' ? Math.abs(p.y - d.y) < 0.4 && Math.abs(p.x - d.x) <= d.w / 2 : Math.abs(p.x - d.x) < 0.4 && Math.abs(p.y - d.y) <= d.w / 2) || null; }
function onDown(e) {
  const c = cv(); c.setPointerCapture(e.pointerId);
  const rect = c.getBoundingClientRect(), px = e.clientX - rect.left, py = e.clientY - rect.top;
  pts.set(e.pointerId, { x: px, y: py });
  if (pts.size === 2) { if (drag && drag.undoPushed) { /* Verschieben abbrechen */ M.undo(); } drag = null; U.draft = null; const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, v: { ...U.view } }; return; }
  if (pts.size > 2) return;
  const m = toM(px, py), lv = L(), t = U.tool;
  if (t.startsWith('room:')) { drag = { kind: 'new', a: { x: snap(m.x, 0.5), y: snap(m.y, 0.5) }, b: null, px, py }; return; }
  if (t.startsWith('item:')) { const type = t.slice(5), c = ITEMS[type]; let o; commit('item', () => { o = M.addItem(lv, type, m.x - c.w / 2, m.y - c.d / 2); }); U.sel = o; U.tool = 'select'; renderAll(); return; }
  if (t.startsWith('quick:')) { const q = QUICK.find((x) => x.id === t.slice(6)); let r; commit('quick', () => { r = M.placeQuick(lv, q, snap(m.x, 0.5), snap(m.y, 0.5)); }); U.sel = r; U.tool = 'select'; renderAll(); return; }
  if (t.startsWith('door:')) {
    const type = t.slice(5), pos = M.nearestEdge(lv, m, OPENINGS[type].w);
    if (!pos) { toast('Bitte näher an eine Raumwand tippen.'); return; }
    let d; commit('door', () => { d = M.addDoor(lv, type, pos); }); U.sel = d; U.tool = 'select'; renderAll(); return;
  }
  // Auswahl
  if (U.sel && lv.rooms.includes(U.sel) && !S.P.meta.lock) { const hi = handles(U.sel).findIndex(([hx, hy]) => Math.hypot((hx - m.x) * U.view.s, (hy - m.y) * U.view.s) < 22); if (hi >= 0) { drag = { kind: 'resize', o: U.sel, hi, start: { ...U.sel } }; return; } }
  const it = hitItem(m), dr = !it && hitDoor(m), rm = !it && !dr && M.roomAt(lv, m);
  const target = it || dr || rm || null;
  if (target !== U.sel) { U.sel = target; renderProps(); }
  if (rm && S.P.meta.lock) drag = { kind: 'pan', px, py, v: { ...U.view } };
  else if (target) drag = { kind: it ? 'item' : dr ? 'door' : 'room', o: target, m0: m, start: { x: target.x, y: target.y }, contents: rm ? M.contentsOf(lv, rm) : null, moved: false };
  else drag = { kind: 'pan', px, py, v: { ...U.view } };
  redraw();
}
function onMove(e) {
  if (!pts.has(e.pointerId)) return;
  const rect = cv().getBoundingClientRect(), px = e.clientX - rect.left, py = e.clientY - rect.top; pts.set(e.pointerId, { x: px, y: py });
  if (pinch && pts.size >= 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; const s = Math.max(4, Math.min(80, pinch.v.s * d / pinch.d)); U.view = { s, ox: cx - (pinch.cx - pinch.v.ox) * s / pinch.v.s, oy: cy - (pinch.cy - pinch.v.oy) * s / pinch.v.s }; redraw(); return; }
  if (!drag) return;
  const m = toM(px, py), lv = L();
  if (drag.kind === 'pan') { U.view.ox = drag.v.ox + px - drag.px; U.view.oy = drag.v.oy + py - drag.py; redraw(); return; }
  if (drag.kind === 'new') { if (Math.hypot(px - drag.px, py - drag.py) < 8 && !drag.b) return; const b = { x: snap(m.x, 0.5), y: snap(m.y, 0.5) }; drag.b = b; U.draft = { x: Math.min(drag.a.x, b.x), y: Math.min(drag.a.y, b.y), w: Math.abs(b.x - drag.a.x), d: Math.abs(b.y - drag.a.y) }; redraw(); return; }
  if (!drag.undoPushed) { if (Math.hypot((m.x - (drag.m0 ? drag.m0.x : m.x)) * U.view.s, (m.y - (drag.m0 ? drag.m0.y : m.y)) * U.view.s) < 6 && drag.kind !== 'resize') return; S.undo.push(JSON.stringify(S.P)); S.redo = []; drag.undoPushed = true; }
  const o = drag.o;
  if (drag.kind === 'item') { o.x = r2(snap(drag.start.x + m.x - drag.m0.x, 0.05)); o.y = r2(snap(drag.start.y + m.y - drag.m0.y, 0.05)); }
  else if (drag.kind === 'room') { const nx = snap(drag.start.x + m.x - drag.m0.x), ny = snap(drag.start.y + m.y - drag.m0.y); M.moveRoom(lv, o, nx - o.x, ny - o.y, drag.contents); }
  else if (drag.kind === 'door') { const pos = M.nearestEdge(lv, m, o.w); if (pos) { o.x = pos.x; o.y = pos.y; o.o = pos.o; } }
  else if (drag.kind === 'resize') {
    const s0 = drag.start, x1 = s0.x + s0.w, y1 = s0.y + s0.d, sx = snap(m.x), sy = snap(m.y);
    let nx = s0.x, ny = s0.y, nx1 = x1, ny1 = y1;
    if (drag.hi === 0 || drag.hi === 2) nx = Math.min(sx, x1 - 1); else nx1 = Math.max(sx, s0.x + 1);
    if (drag.hi === 0 || drag.hi === 1) ny = Math.min(sy, y1 - 1); else ny1 = Math.max(sy, s0.y + 1);
    o.x = nx; o.y = ny; o.w = r2(nx1 - nx); o.d = r2(ny1 - ny);
  }
  drag.moved = true; redraw();
}
function onUp(e) {
  pts.delete(e.pointerId);
  if (pinch) { if (pts.size < 2) pinch = null; return; }
  if (!drag) return;
  const d = drag; drag = null;
  if (d.kind === 'new') {
    const lv = L(), type = U.tool.slice(5); let r;
    const box = U.draft && U.draft.w >= 1 && U.draft.d >= 1 ? U.draft : !d.b ? { x: d.a.x, y: d.a.y, w: 4, d: 4 } : null;
    U.draft = null;
    if (box) { commit('room', () => { r = M.addRoom(lv, type, box.x, box.y, box.w, box.d); }); U.sel = r; U.tool = 'select'; renderAll(); } else redraw();
    return;
  }
  if (d.undoPushed && d.moved) { S.P.updated = new Date().toISOString(); M.persist(); M.emit('move'); }
  renderAll();
}

// ---------- Modus und Phasen ----------
function setMode(m) {
  if (m === '3d') {
    if (!V3.init3d($('#three'))) { toast('3D nicht verfügbar: ' + V3.webglError, 5000); return; }
    U.mode = '3d'; $('#plan').hidden = true; $('#three').hidden = false; resize(); V3.build3d(S.P, S.li, U.marks); if (!setMode.fitted) { V3.fit3d(S.P, S.li); setMode.fitted = true; } V3.start3d();
  } else { U.mode = '2d'; V3.stop3d(); $('#plan').hidden = false; $('#three').hidden = true; resize(); }
  renderStageBar(); renderProps();
}
function setPhase(p) { U.phase = p; if (p !== 'check') { U.marks = null; U.openIssue = null; } if (p !== 'bauen' && U.tool !== 'select') U.tool = 'select'; $('#side').classList.add('open'); renderAll(); }
function resize() { const st = $('#stage').getBoundingClientRect(); if (U.mode === '3d') V3.resize3d(st.width, st.height); redraw(); }

// ---------- Projektverwaltung ----------
function startDialog(first) {
  const list = M.listProjects();
  modal(`<h2>WachenWerk 3D</h2><p class="lead">Planen · Bauen · Prüfen · Präsentieren. Entwerfen Sie als Gruppe eine Rettungswache – mit Fahrzeugen nach Norm, Hygienekonzept und Alarmwegen.</p>
    <div class="cols2"><form id="newp" class="card"><h4>Neues Projekt</h4>
      <label>Name der Wache<input name="name" required maxlength="40" value="Rettungswache "></label>
      <label>Gruppe (Namen oder Nummer, freiwillig)<input name="group" maxlength="40"></label>
      <div class="grid3"><label>RTW<input type="number" name="rtw" min="0" max="12" value="2"></label><label>KTW<input type="number" name="ktw" min="0" max="12" value="1"></label><label>NEF<input type="number" name="nef" min="0" max="12" value="1"></label></div>
      <div class="grid3"><label>Personal gleichzeitig<input type="number" name="staff" min="1" max="60" value="6"></label><label>Grundstück Breite (m)<input type="number" name="plotW" min="20" max="200" value="50"></label><label>Tiefe (m)<input type="number" name="plotD" min="20" max="200" value="40"></label></div>
      <button class="primary wide">Projekt anlegen</button></form>
      <div class="card"><h4>Weiterarbeiten</h4>${list.length ? list.map((p) => `<div class="prow"><button class="wide left" data-open="${p.id}"><b>${esc(p.name)}</b><small>${esc(p.group || '')} · ${new Date(p.updated).toLocaleString('de-DE')}</small></button><button class="mini danger" data-delp="${p.id}" aria-label="Löschen">×</button></div>`).join('') : '<p class="small">Noch keine Projekte auf diesem Gerät.</p>'}
      <label class="btn wide">Projektdatei importieren<input type="file" id="imp" accept=".json,application/json"></label>
      <button class="wide" id="example">Beispielwache ansehen</button>
      <p class="small">Projekte werden nur auf diesem Gerät im Browser gespeichert. Sichern Sie wichtige Stände über „Exportieren“.</p></div></div>
    <p class="small">Version ${VERSION} · Lernprogramm für die Notfallsanitäter-Ausbildung. Ersetzt keine Fachplanung.</p>`, { wide: true, close: !first });
  $('#newp').addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(e.target), meta = {}; for (const [k, v] of f) meta[k] = ['name', 'group'].includes(k) ? String(v).trim() : Math.max(0, +v || 0); M.setProject(M.newProject(meta)); closeModal(); U.result = null; U.phase = 'fahrzeuge'; U.sel = null; renderAll(); fit(); });
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => { const P = M.loadProject(b.dataset.open); if (!P) { toast('Projekt konnte nicht geladen werden.'); return; } M.setProject(P); closeModal(); U.result = null; U.sel = null; renderAll(); fit(); }));
  $$('[data-delp]').forEach((b) => b.addEventListener('click', () => { if (S.P && S.P.id === b.dataset.delp) { toast('Das geöffnete Projekt kann hier nicht gelöscht werden.'); return; } if (b.dataset.confirm) { M.deleteProject(b.dataset.delp); startDialog(first); } else { b.dataset.confirm = '1'; b.textContent = 'Löschen?'; } }));
  $('#imp').addEventListener('change', importFile);
  $('#example').addEventListener('click', () => { const P = M.exampleProject(); M.setProject(P); closeModal(); U.result = null; U.sel = null; U.phase = 'check'; renderAll(); fit(); });
}
async function importFile(e) {
  const f = e.target.files[0]; if (!f) return;
  try { const P = M.validate(JSON.parse(await f.text())); P.id = P.id || 'p' + Date.now().toString(36); M.setProject(P); closeModal(); U.result = null; U.sel = null; renderAll(); fit(); toast('Projekt importiert: ' + P.meta.name); }
  catch (err) { toast('Import fehlgeschlagen: ' + err.message, 5000); }
  e.target.value = '';
}
async function exportFile() {
  const name = (S.P.meta.name || 'wache').replace(/[^\wäöüÄÖÜß-]+/g, '_') + '.json', blob = new Blob([JSON.stringify(S.P)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: S.P.meta.name }); return; } } catch (err) { if (err.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function menu() {
  modal(`<h2>Projekt</h2><div class="menu">
    <button id="mm-meta">Projektangaben ändern</button><button id="mm-start">Neues Projekt / anderes öffnen</button>
    <button id="mm-exp">Exportieren (Datei sichern, AirDrop)</button><label class="btn">Importieren<input type="file" id="imp2" accept=".json,application/json"></label>
    <button id="mm-lvl">Geschosse verwalten</button><button id="mm-help">Bedienung</button><button id="mm-about">Über WachenWerk und Quellen</button></div>`);
  $('#mm-meta').addEventListener('click', metaDialog); $('#mm-start').addEventListener('click', () => startDialog(false));
  $('#mm-exp').addEventListener('click', () => { closeModal(); exportFile(); }); $('#imp2').addEventListener('change', importFile);
  $('#mm-lvl').addEventListener('click', levelDialog); $('#mm-help').addEventListener('click', helpDialog); $('#mm-about').addEventListener('click', aboutDialog);
}
function metaDialog() {
  const m = S.P.meta;
  modal(`<h2>Projektangaben</h2><form id="mf">
    <label>Name der Wache<input name="name" value="${esc(m.name)}" maxlength="40"></label><label>Gruppe<input name="group" value="${esc(m.group)}" maxlength="40"></label>
    <div class="grid3"><label>RTW<input type="number" name="rtw" value="${m.rtw}" min="0"></label><label>KTW<input type="number" name="ktw" value="${m.ktw}" min="0"></label><label>NEF<input type="number" name="nef" value="${m.nef}" min="0"></label></div>
    <div class="grid3"><label>Personal gleichzeitig<input type="number" name="staff" value="${m.staff}" min="1"></label><label>Grundstück Breite (m)<input type="number" name="plotW" value="${m.plotW}" min="20"></label><label>Tiefe (m)<input type="number" name="plotD" value="${m.plotD}" min="20"></label></div>
    <button class="primary wide">Übernehmen</button></form>`);
  $('#mf').addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(e.target); commit('meta', () => { for (const [k, v] of f) S.P.meta[k] = ['name', 'group'].includes(k) ? String(v).trim() : Math.max(0, +v || 0); }); closeModal(); renderAll(); });
}
function levelDialog() {
  modal(`<h2>Geschosse</h2>${S.P.levels.map((l, i) => `<div class="prow"><input data-ln="${i}" value="${esc(l.name)}"><label class="inl">Höhe <input type="number" step="0.1" min="2.5" max="8" data-lh="${i}" value="${l.h}"> m</label>${i > 0 ? `<button class="mini" data-lfp="${i}">Grundriss von unten übernehmen</button>` : ''}${i === S.P.levels.length - 1 && i > 0 ? `<button class="mini danger" data-ldel="${i}">Löschen</button>` : ''}</div>`).join('')}
    <button class="wide" id="ladd">+ Obergeschoss hinzufügen</button><p class="small">Treppe oder Aufzug verbinden zwei Geschosse nur, wenn sie in beiden an derselben Stelle stehen. Blenden Sie dafür das Untergeschoss ein.</p>`);
  $$('[data-ln]').forEach((el) => el.addEventListener('change', () => { commit('ln', () => { S.P.levels[+el.dataset.ln].name = el.value.slice(0, 30); }); renderStageBar(); }));
  $$('[data-lh]').forEach((el) => el.addEventListener('change', () => { commit('lh', () => { S.P.levels[+el.dataset.lh].h = Math.max(2.5, Math.min(8, +el.value || 3)); }); }));
  $$('[data-ldel]').forEach((b) => b.addEventListener('click', () => { if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Wirklich?'; return; } commit('ldel', () => { S.P.levels.pop(); }); S.li = Math.min(S.li, S.P.levels.length - 1); closeModal(); renderAll(); }));
  $('#ladd').addEventListener('click', addLevel);
  $$('[data-lfp]').forEach((b) => b.addEventListener('click', () => { copyFp(+b.dataset.lfp); }));
}
function addLevel() {
  const below = S.P.levels.length - 1, fp = M.strips(M.footprint(S.P, below));
  commit('ladd', () => { const l = M.newLevel(S.P.levels.length); if (fp.length) l.fp = fp; S.P.levels.push(l); });
  S.li = S.P.levels.length - 1; U.underlay = true; closeModal(); renderAll();
  toast(fp.length ? 'Obergeschoss angelegt. Der Grundriss des Geschosses darunter wurde übernommen.' : 'Obergeschoss angelegt.');
}
function copyFp(i) { const fp = M.strips(M.footprint(S.P, i - 1)); commit('fp', () => { S.P.levels[i].fp = fp.length ? fp : undefined; }); closeModal(); renderAll(); toast('Grundriss übernommen.'); }
function helpDialog() {
  modal(`<h2>Bedienung</h2><ul class="help">
    <li><b>Bauen:</b> Links Schnellbau, Raum, Objekt oder Tür wählen, dann in den Plan tippen. Räume mit einem Finger aufziehen.</li>
    <li><b>Auswählen und verschieben:</b> Antippen und ziehen. Runde Griffe an den Ecken ändern die Raumgröße. Unten rechts erscheinen Eigenschaften (Maße, Drehen, Kopieren, Löschen).</li>
    <li><b>Ansicht:</b> Leere Fläche ziehen verschiebt, zwei Finger zoomen. „Einpassen“ zeigt alles.</li>
    <li><b>Türen:</b> Auf eine Wand tippen. Zwischen zwei Räumen verbindet die Tür beide. Fahrzeuge brauchen ein Hallentor vor der Fahrzeugfront.</li>
    <li><b>Geschosse:</b> Oben „+ Geschoss“. Das neue Geschoss übernimmt den Grundriss des Geschosses darunter. Treppe in beiden Geschossen an derselben Stelle platzieren.</li>
    <li><b>3D:</b> Ein Finger dreht, zwei Finger zoomen und verschieben. Standard ist das gewählte Geschoss; „Außenansicht mit Dach“ zeigt das ganze Gebäude. Puppenhaus kürzt die Wände.</li><li><b>Grundriss fixieren:</b> Sperrt Lage und Größe aller Räume, damit beim Einrichten nichts verrutscht.</li>
    <li><b>Check:</b> Ampeln mit Begründung, Quelle und Diskussionsfrage. Tippen Sie einen Hinweis an, um die Stelle im Plan zu sehen.</li>
    <li><b>Rückgängig:</b> Pfeile oben rechts. Gespeichert wird automatisch auf diesem Gerät.</li></ul>`);
}
function aboutDialog() {
  modal(`<h2>Über WachenWerk 3D</h2><p>Version ${VERSION}. Lernprogramm zu den Curriculumsinhalten „DIN/EN-Normen der Fahrzeuge“ und „Einrichtung der Rettungswache“.</p>
    <p><b>Fachliche Grenzen:</b> Der Wachen-Check ist regelbasiert und didaktisch. Abstände, Weglängen-Schwellen, Fahrzeugmaße und Preise sind gekennzeichnete Lehrannahmen, keine Normwerte. Die Normtexte selbst sind urheberrechtlich geschützt und liegen der App nicht vor. Lokale Vorgaben (z. B. ÄLRD) werden nicht inhaltlich vorgegeben.</p>
    <h4>Quellen</h4><p class="src">${srcLinks(Object.keys(SRC).filter((k) => k !== 'modell'))}</p>
    <p class="small">3D-Darstellung: three.js (MIT-Lizenz, © three.js authors). Keine Datenübertragung, keine Konten, keine Werbung.</p>`);
}

// ---------- Präsentation ----------
function present(kind) {
  const P = S.P, k = costs(P), R = U.result || (() => { try { return runChecks(P); } catch (e) { return { issues: [] }; } })();
  const was3d = U.mode === '3d'; if (!V3.has3d()) V3.init3d($('#three'));
  let img3d = null; if (V3.has3d()) { V3.build3d(P, S.li, null); V3.fit3d(P); img3d = V3.snapshot3d(1280, 720); if (!was3d) V3.stop3d(); }
  const beds = P.levels.reduce((s, l) => s + l.items.filter((o) => o.type === 'bett').length, 0);
  const veh = ['rtw', 'ktw', 'nef'].map((t) => `${P.levels.reduce((s, l) => s + l.items.filter((o) => o.type === t).length, 0)} ${ITEMS[t].n}`).join(' · ');
  const nRooms = P.levels.reduce((s, l) => s + l.rooms.filter((r) => !isOut(r)).length, 0);
  const hyg = R.issues.filter((i) => i.cat === 'Hygiene'), alarm = R.issues.filter((i) => i.cat === 'Alarmwege' || i.cat === 'Fahrzeuge & Halle');
  const ideas = []; P.levels.forEach((l) => { l.rooms.filter((r) => ['freizeit', 'ausbildung'].includes(ROOMS[r.type].f) || ['terrasse', 'grill', 'garten'].includes(r.type)).forEach((r) => ideas.push(roomName(r))); l.items.filter((o) => ['billard', 'kicker', 'konsole', 'kraftstation', 'laufband', 'grill', 'rutschstange', 'sauna'].includes(o.type)).forEach((o) => ideas.push(itemName(o))); });
  const cmp = P.baseline && U.result ? compare(P.baseline.issues, U.result.issues) : null;
  const qs = [...new Set(R.issues.filter((i) => i.st === 'r' || i.st === 'y').map((i) => i.q))].slice(0, kind === 'short' ? 2 : 4);
  if (!qs.length) qs.push('Welche Regeln haben Ihre Planung am stärksten beeinflusst?', 'Was müsste ein Fachplaner an Ihrer Wache noch prüfen?');
  const li = (arr) => arr.map((i) => `<li><span class="dot ${i.st}"></span>${esc(i.title)}<small>${esc(i.where)}</small></li>`).join('');
  const task = VEHICLE_TASK.map((v) => { const a = P.task[v.v] || {}; const n = NORM_OPTIONS.find((x) => x[0] === a.norm); const t = TYPE_OPTIONS.find((x) => x[0] === a.type); return `<tr><td><b>${esc(v.name)}</b></td><td>${esc(n && a.norm ? n[1] : '–')}</td><td>${esc(t && a.type ? t[1] : '–')}</td><td>${esc(a.why || '')}</td></tr>`; }).join('');
  const slides = [
    { id: 1, h: P.meta.name, html: `<p class="sub">${esc(P.meta.group || '')}</p>${img3d ? `<img src="${img3d}" alt="3D-Ansicht">` : ''}` },
    { id: 2, h: 'Unsere Wache in Zahlen', html: `<div class="kpis"><div><b>${fmt(k.inA)} m²</b>Innenfläche</div><div><b>${nRooms}</b>Räume</div><div><b>${P.levels.length}</b>Geschosse</div><div><b>${P.meta.staff}</b>Personal gleichzeitig</div><div><b>${beds}</b>Ruheplätze</div><div><b>${esc(veh)}</b>Fahrzeuge</div></div>` },
    { id: 3, h: 'Fahrzeuge und Normen', html: `<table class="pt"><tr><th>Fahrzeug</th><th>Norm</th><th>Typ</th><th>Unsere Begründung</th></tr>${task}</table>` },
    { id: 4, h: 'Unsere Grundrisse', html: `<div class="plans">${P.levels.map((l, i) => `<figure><canvas data-plan="${i}"></canvas><figcaption>${esc(l.name)}</figcaption></figure>`).join('')}</div>` },
    { id: 5, h: 'Hygienekonzept', html: `<div class="two"><canvas data-plan="0" data-path="unrein"></canvas><ul class="il">${li(hyg)}</ul></div>` },
    { id: 6, h: 'Alarmwege, Fahrzeuge und Sicherheit', html: `<div class="two"><canvas data-plan="0" data-path="alarm"></canvas><ul class="il">${li(alarm.slice(0, 9))}</ul></div>` },
    { id: 7, h: 'Besondere Ideen', html: ideas.length ? `<ul class="big">${[...new Set(ideas)].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="sub">Keine Freizeit- oder Sonderbereiche geplant – warum?</p>' },
    { id: 8, h: 'Was haben wir verbessert?', html: cmp ? `<div class="cols3"><div><h4>Behoben (${cmp.fixed.length})</h4><ul class="il">${li(cmp.fixed)}</ul></div><div><h4>Noch offen (${cmp.open.length})</h4><ul class="il">${li(cmp.open)}</ul></div><div><h4>Neu entstanden (${cmp.added.length})</h4><ul class="il">${li(cmp.added)}</ul></div></div>` : '<p class="sub">Noch kein Vergleich: Führen Sie den Wachen-Check vor und nach Ihrer Überarbeitung durch.</p>' },
    { id: 9, h: 'Was kostet unsere Wache?', html: costTable(k) + `<p class="small">${esc(PRICES.stand)}</p>` },
    { id: 10, h: 'Zur Diskussion', html: `<ol class="big">${qs.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>` },
  ];
  const list = kind === 'short' ? slides.filter((s) => [1, 3, 5, 8, 10].includes(s.id)) : slides;
  let i = 0;
  const el = $('#pres'); el.classList.add('on');
  const show = () => {
    const s = list[i];
    el.innerHTML = `<div class="slide"><h1>${esc(s.h)}</h1><div class="sc">${s.html}</div></div>
      <div class="pnav"><button id="pp">‹</button><span>${i + 1} / ${list.length}</span><button id="pn">›</button><button id="px">Beenden</button></div>`;
    $$('canvas[data-plan]', el).forEach((c) => { const lv = +c.dataset.plan, kindP = c.dataset.path; const paths = kindP ? R.issues.filter((x) => x.mark && x.mark.path && x.mark.path.kind === kindP).map((x) => x.mark.path) : undefined; renderMini(c, P, lv, kindP ? 640 : (P.levels.length > 1 ? 560 : 1000), kindP ? 420 : (P.levels.length > 1 ? 380 : 520), { paths }); });
    $('#pp').onclick = () => { if (i > 0) { i--; show(); } }; $('#pn').onclick = () => { if (i < list.length - 1) { i++; show(); } };
    $('#px').onclick = () => { el.classList.remove('on'); el.innerHTML = ''; if (was3d) refresh3d(); };
  };
  show();
  let sx = null; el.onpointerdown = (e) => { sx = e.clientX; }; el.onpointerup = (e) => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 60) { if (dx < 0 && i < list.length - 1) i++; else if (dx > 0 && i > 0) i--; show(); } };
  if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
}
function printBook() {
  const P = S.P, k = costs(P), R = U.result || runChecks(P);
  const win = $('#printarea'); const imgs = P.levels.map((l, i) => { const c = document.createElement('canvas'); renderMini(c, P, i, 900, 600); return `<h3>${esc(l.name)}</h3><img src="${c.toDataURL('image/png')}" style="width:100%">`; }).join('');
  const rooms = P.levels.map((l) => l.rooms.map((r) => `<tr><td>${esc(l.name)}</td><td>${esc(roomName(r))}</td><td>${fmt(r.w)} × ${fmt(r.d)} m</td><td>${fmt(area(r))} m²</td></tr>`).join('')).join('');
  win.innerHTML = `<h1>${esc(P.meta.name)}</h1><p>${esc(P.meta.group || '')} · Stand ${new Date().toLocaleString('de-DE')} · WachenWerk ${VERSION}</p>${imgs}
    <h2>Raumverzeichnis</h2><table>${rooms}</table><h2>Kosten (Lehrmodell)</h2>${costTable(k)}
    <h2>Wachen-Check</h2><ul>${R.issues.map((i) => `<li><b>[${STATUS[i.st]}]</b> ${esc(i.title)} – ${esc(i.where)}<br><i>${esc(i.q)}</i></li>`).join('')}</ul>`;
  setTimeout(() => window.print(), 100);
}
function exportPng() {
  const c = document.createElement('canvas'); renderMini(c, S.P, S.li, 1600, 1100);
  c.toBlob(async (blob) => {
    const file = new File([blob], 'grundriss.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'grundriss.png'; a.click();
  });
}

// ---------- Start ----------
function bind() {
  $$('#phases button').forEach((b) => b.addEventListener('click', () => setPhase(b.dataset.phase)));
  $('#undo').addEventListener('click', () => { M.undo(); U.sel = null; renderAll(); });
  $('#redo').addEventListener('click', () => { M.redo(); U.sel = null; renderAll(); });
  $('#menu').addEventListener('click', menu); $('#pname').addEventListener('click', metaDialog);
  $('#m2d').addEventListener('click', () => setMode('2d')); $('#m3d').addEventListener('click', () => setMode('3d'));
  $('#lvl').addEventListener('change', (e) => { S.li = +e.target.value; U.sel = null; renderAll(); if (U.mode === '3d') V3.fit3d(S.P, S.li); });
  $('#lock').addEventListener('click', () => { commit('meta', () => { S.P.meta.lock = !S.P.meta.lock; }); if (S.P.meta.lock && (U.tool.startsWith('room:') || U.tool.startsWith('quick:'))) U.tool = 'select'; renderAll(); toast(S.P.meta.lock ? 'Grundriss fixiert: Räume lassen sich nicht mehr verschieben. Einrichtung, Türen und Fenster bleiben bearbeitbar.' : 'Fixierung gelöst: Räume lassen sich wieder verändern.'); });
  $('#addlvl').addEventListener('click', addLevel);
  $('#under').addEventListener('click', () => { U.underlay = !U.underlay; renderStageBar(); redraw(); });
  $('#paths').addEventListener('click', () => { U.showPaths = !U.showPaths; renderStageBar(); redraw(); });
  $('#fit').addEventListener('click', fit); $('#zin').addEventListener('click', () => zoom(1.25)); $('#zout').addEventListener('click', () => zoom(0.8));
  $$('#tools [data-t]').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.t)));
  $('#o3lv').addEventListener('click', () => { V3.opt3.levels = { cur: 'upto', upto: 'out', out: 'cur' }[V3.opt3.levels]; renderStageBar(); refresh3d(); V3.fit3d(S.P, S.li); });
  for (const [id, k] of [['o3doll', 'doll'], ['o3lab', 'labels']]) $('#' + id).addEventListener('click', () => { V3.opt3[k] = !V3.opt3[k]; renderStageBar(); refresh3d(); });
  $('#o3fit').addEventListener('click', () => V3.fit3d(S.P, S.li));
  $('#sidebtn').addEventListener('click', () => { $('#side').classList.toggle('open'); setTimeout(resize, 220); });
  const c = cv(); c.addEventListener('pointerdown', onDown); c.addEventListener('pointermove', onMove); c.addEventListener('pointerup', onUp); c.addEventListener('pointercancel', onUp);
  c.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : 0.9, e.offsetX, e.offsetY); }, { passive: false });
  window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 300));
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.target.matches('input,textarea,select')) return;
    if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); e.shiftKey ? M.redo() : M.undo(); U.sel = null; renderAll(); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && U.sel) { const b = $('#pdel'); if (b) b.click(); }
    if (e.key === 'Escape') { U.tool = 'select'; U.sel = null; renderAll(); }
  });
  M.onChange((label) => { renderHeader(); if (!['move'].includes(label)) { /* Seitenleiste bleibt stabil */ } if (label !== 'task' && label !== 'meta' && label !== 'taskcheck') { renderProps(); redraw(); refresh3d(); } });
}
function zoom(f, cx, cy) { const r = cv().getBoundingClientRect(); cx = cx ?? r.width / 2; cy = cy ?? r.height / 2; const s = Math.max(4, Math.min(80, U.view.s * f)); U.view = { s, ox: cx - (cx - U.view.ox) * s / U.view.s, oy: cy - (cy - U.view.oy) * s / U.view.s }; redraw(); }

function boot() {
  bind();
  const id = M.lastProjectId(), P = id && M.loadProject(id);
  if (P) { M.setProject(P); renderAll(); requestAnimationFrame(fit); }
  else { M.setProject(M.newProject()); renderAll(); requestAnimationFrame(fit); startDialog(true); }
  try { localStorage.setItem('wachenwerk:v1:probe', '1'); localStorage.removeItem('wachenwerk:v1:probe'); } catch (e) { toast('Achtung: Dieser Browser erlaubt kein Speichern (privater Modus?). Bitte regelmäßig exportieren.', 8000); }
  if (location.protocol === 'file:') toast('Hinweis: Bitte über die Internetadresse in Safari öffnen, nicht aus der Dateien-App.', 8000);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.__ww = { S, U, runChecks, costs, M, QUICK };
boot();
