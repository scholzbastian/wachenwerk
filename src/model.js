// Projektmodell, Speicherung, Undo/Redo, Geometrie
import { ROOMS, ITEMS, OPENINGS, QUICK, VERSION } from './data.js';

export const SNAP = 0.25;
export const snap = (v, s = SNAP) => Math.round(v / s) * s;
export const r2 = (v) => Math.round(v * 100) / 100;
const LS = 'wachenwerk:v1:';

export function newProject(meta = {}) {
  return {
    schema: 2, app: VERSION, id: 'p' + Date.now().toString(36), nextId: 1, created: new Date().toISOString(),
    meta: Object.assign({ name: 'Unsere Rettungswache', group: '', rtw: 2, ktw: 1, nef: 1, staff: 6, plotW: 50, plotD: 40 }, meta),
    levels: [newLevel(0)], task: {}, baseline: null,
  };
}
export function newLevel(i) { return { id: 'L' + i + '_' + Math.random().toString(36).slice(2, 6), name: i === 0 ? 'Erdgeschoss' : i + '. Obergeschoss', h: i === 0 ? 4.0 : 3.2, rooms: [], items: [], doors: [] }; }
export const levelElev = (P, li) => P.levels.slice(0, li).reduce((s, l) => s + l.h, 0);
export const uid = (P) => 'o' + (P.nextId++);

// ---------- Zustand und Verlauf ----------
export const S = { P: null, li: 0, undo: [], redo: [], listeners: [] };
export const L = () => S.P.levels[S.li];
export function onChange(fn) { S.listeners.push(fn); }
export function commit(label, fn) {
  S.undo.push(JSON.stringify(S.P)); if (S.undo.length > 60) S.undo.shift(); S.redo = [];
  fn(); S.P.updated = new Date().toISOString(); persist(); emit(label);
}
export function undo() { if (!S.undo.length) return; S.redo.push(JSON.stringify(S.P)); S.P = JSON.parse(S.undo.pop()); clampLi(); persist(); emit('undo'); }
export function redo() { if (!S.redo.length) return; S.undo.push(JSON.stringify(S.P)); S.P = JSON.parse(S.redo.pop()); clampLi(); persist(); emit('redo'); }
function clampLi() { S.li = Math.min(S.li, S.P.levels.length - 1); }
export function emit(label) { for (const f of S.listeners) f(label); }

// ---------- Speicherung ----------
export let storageOk = true, lastSaveError = '';
export function persist() {
  if (!S.P) return;
  try {
    localStorage.setItem(LS + 'p:' + S.P.id, JSON.stringify(S.P));
    const idx = listProjects().filter((e) => e.id !== S.P.id);
    idx.unshift({ id: S.P.id, name: S.P.meta.name, group: S.P.meta.group, updated: S.P.updated || S.P.created });
    localStorage.setItem(LS + 'index', JSON.stringify(idx.slice(0, 30)));
    localStorage.setItem(LS + 'last', S.P.id); storageOk = true; lastSaveError = '';
  } catch (e) { storageOk = false; lastSaveError = e.message; }
}
export function listProjects() { try { return JSON.parse(localStorage.getItem(LS + 'index') || '[]'); } catch (e) { return []; } }
export function loadProject(id) { try { const s = localStorage.getItem(LS + 'p:' + id); return s ? validate(JSON.parse(s)) : null; } catch (e) { return null; } }
export function lastProjectId() { try { return localStorage.getItem(LS + 'last'); } catch (e) { return null; } }
export function deleteProject(id) {
  try { localStorage.removeItem(LS + 'p:' + id); localStorage.setItem(LS + 'index', JSON.stringify(listProjects().filter((e) => e.id !== id))); } catch (e) { /* ignorieren */ }
}
export function setProject(P) { S.P = P; S.li = 0; S.undo = []; S.redo = []; persist(); emit('load'); }

export function validate(P) {
  if (!P || typeof P !== 'object' || !Array.isArray(P.levels) || !P.levels.length) throw new Error('Keine gültige WachenWerk-Projektdatei.');
  if (P.schema !== 2) throw new Error('Diese Datei stammt aus einer anderen WachenWerk-Version (Schema ' + P.schema + ').');
  const num = (v) => typeof v === 'number' && isFinite(v);
  for (const l of P.levels) {
    l.rooms = (l.rooms || []).filter((r) => ROOMS[r.type] && num(r.x) && num(r.y) && r.w > 0 && r.d > 0);
    l.items = (l.items || []).filter((o) => ITEMS[o.type] && num(o.x) && num(o.y) && o.w > 0 && o.d > 0);
    l.doors = (l.doors || []).filter((o) => OPENINGS[o.type] && num(o.x) && num(o.y) && o.w > 0);
    if (!num(l.h)) l.h = 3.2;
    l.fp = Array.isArray(l.fp) ? l.fp.filter((r) => r && num(r.x) && num(r.y) && r.w > 0 && r.d > 0).map(({ x, y, w, d }) => ({ x, y, w, d })) : undefined;
  }
  P.meta = Object.assign(newProject().meta, P.meta || {}); P.task = P.task || {};
  if (!num(P.nextId)) P.nextId = 1000;
  return P;
}

// ---------- Geometrie ----------
export const inRect = (p, o, pad = 0) => p.x >= o.x - pad && p.x <= o.x + o.w + pad && p.y >= o.y - pad && p.y <= o.y + o.d + pad;
export const overlap = (a, b, eps = 0.01) => a.x < b.x + b.w - eps && b.x < a.x + a.w - eps && a.y < b.y + b.d - eps && b.y < a.y + a.d - eps;
export const area = (o) => o.w * o.d;
export const isOut = (r) => !!ROOMS[r.type].out;
export const roomName = (r) => r.name || ROOMS[r.type].n;
export const itemName = (o) => ITEMS[o.type].n;
export function roomAt(level, p, indoorFirst = true) {
  const list = [...level.rooms].reverse();
  if (indoorFirst) { const r = list.find((r) => !isOut(r) && inRect(p, r)); if (r) return r; }
  return list.find((r) => inRect(p, r)) || null;
}
export function roomOfItem(level, o) {
  const c = { x: o.x + o.w / 2, y: o.y + o.d / 2 };
  return roomAt(level, c);
}
// Wandkanten eines Raums
export function edges(r) {
  return [
    { o: 'h', y: r.y, a: r.x, b: r.x + r.w, side: 'n' }, { o: 'h', y: r.y + r.d, a: r.x, b: r.x + r.w, side: 's' },
    { o: 'v', x: r.x, a: r.y, b: r.y + r.d, side: 'w' }, { o: 'v', x: r.x + r.w, a: r.y, b: r.y + r.d, side: 'e' },
  ];
}
export function doorOnRoom(d, r, eps = 0.02) {
  if (d.o === 'h') return (Math.abs(d.y - r.y) < eps || Math.abs(d.y - r.y - r.d) < eps) && d.x - d.w / 2 >= r.x - eps && d.x + d.w / 2 <= r.x + r.w + eps;
  return (Math.abs(d.x - r.x) < eps || Math.abs(d.x - r.x - r.w) < eps) && d.y - d.w / 2 >= r.y - eps && d.y + d.w / 2 <= r.y + r.d + eps;
}
// nächste Wandkante zu Punkt p (für Türplatzierung)
export function nearestEdge(level, p, w) {
  let best = null;
  for (const r of level.rooms) {
    if (isOut(r)) continue;
    for (const e of edges(r)) {
      const len = e.b - e.a; if (len < w + 0.1) continue;
      const along = e.o === 'h' ? p.x : p.y, perp = e.o === 'h' ? Math.abs(p.y - e.y) : Math.abs(p.x - e.x);
      if (along < e.a - 0.3 || along > e.b + 0.3 || perp > 0.9) continue;
      if (!best || perp < best.perp) {
        const c = Math.min(e.b - w / 2 - 0.05, Math.max(e.a + w / 2 + 0.05, snap(along)));
        best = { perp, d: e.o === 'h' ? { o: 'h', x: c, y: e.y } : { o: 'v', x: e.x, y: c } };
      }
    }
  }
  return best && best.d;
}
// angrenzende Räume (gemeinsame Wand mit Mindestlänge)
export function adjacent(a, b, min = 0.5) {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y);
  const touchX = Math.abs(a.x + a.w - b.x) < 0.02 || Math.abs(b.x + b.w - a.x) < 0.02;
  const touchY = Math.abs(a.y + a.d - b.y) < 0.02 || Math.abs(b.y + b.d - a.y) < 0.02;
  return (touchX && oy >= min) || (touchY && ox >= min);
}

// ---------- Bearbeitungsoperationen ----------
export function addRoom(level, type, x, y, w, d) { const r = { id: uid(S.P), type, x: snap(x), y: snap(y), w: snap(w), d: snap(d) }; level.rooms.push(r); return r; }
export function addItem(level, type, x, y) { const c = ITEMS[type]; const o = { id: uid(S.P), type, x: snap(x, 0.05), y: snap(y, 0.05), w: c.w, d: c.d }; level.items.push(o); return o; }
export function addDoor(level, type, pos) { const d = { id: uid(S.P), type, x: pos.x, y: pos.y, o: pos.o, w: OPENINGS[type].w }; level.doors.push(d); return d; }
export function contentsOf(level, r) {
  return { items: level.items.filter((o) => inRect({ x: o.x + o.w / 2, y: o.y + o.d / 2 }, r)), doors: level.doors.filter((d) => doorOnRoom(d, r)) };
}
export function moveRoom(level, r, dx, dy, contents) {
  r.x = r2(r.x + dx); r.y = r2(r.y + dy);
  for (const o of contents.items) { o.x = r2(o.x + dx); o.y = r2(o.y + dy); }
  for (const d of contents.doors) { d.x = r2(d.x + dx); d.y = r2(d.y + dy); }
}
export function rotateRoom(level, r) { // 90° im Uhrzeigersinn um die linke obere Ecke, dann zurückversetzen
  const c = contentsOf(level, r), ox = r.x, oy = r.y, D = r.d;
  for (const o of c.items) { const nx = ox + (D - (o.y - oy) - o.d), ny = oy + (o.x - ox); [o.w, o.d] = [o.d, o.w]; o.x = r2(nx); o.y = r2(ny); }
  for (const d of c.doors) { const nx = ox + (D - (d.y - oy)), ny = oy + (d.x - ox); d.x = r2(nx); d.y = r2(ny); d.o = d.o === 'h' ? 'v' : 'h'; }
  [r.w, r.d] = [r.d, r.w];
}
export function rotateItem(o) { const cx = o.x + o.w / 2, cy = o.y + o.d / 2; [o.w, o.d] = [o.d, o.w]; o.x = r2(cx - o.w / 2); o.y = r2(cy - o.d / 2); }
export function placeQuick(level, q, x, y) {
  const r = addRoom(level, q.room, x, y, q.w, q.d);
  for (const [t, ix, iy] of q.items) addItem(level, t, r.x + ix, r.y + iy);
  for (const [t, side, off] of q.doors) {
    const w = OPENINGS[t].w;
    const pos = side === 'n' ? { o: 'h', x: r.x + off + w / 2, y: r.y } : side === 's' ? { o: 'h', x: r.x + off + w / 2, y: r.y + r.d } : side === 'w' ? { o: 'v', x: r.x, y: r.y + off + w / 2 } : { o: 'v', x: r.x + r.w, y: r.y + off + w / 2 };
    addDoor(level, t, pos);
  }
  return r;
}
export function bounds(level, outdoor = true) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const r of level.rooms) { if (!outdoor && isOut(r)) continue; x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.d); }
  for (const o of level.items) { x0 = Math.min(x0, o.x); y0 = Math.min(y0, o.y); x1 = Math.max(x1, o.x + o.w); y1 = Math.max(y1, o.y + o.d); }
  return x0 > x1 ? null : { x0, y0, x1, y1 };
}
// ---------- Grundriss (Geschossfläche) ----------
// Obergeschosse übernehmen beim Anlegen den Grundriss des Geschosses darunter (l.fp).
// Ohne fp gilt die Fläche der Innenräume des Geschosses.
export function footprint(P, li) {
  const l = P.levels[li]; if (!l) return [];
  if (l.fp && l.fp.length) return l.fp;
  return l.rooms.filter((r) => !isOut(r)).map((r) => ({ x: r.x, y: r.y, w: r.w, d: r.d }));
}
const G = 0.25;
function cellSet(rects) {
  const s = new Set();
  for (const r of rects) {
    const i0 = Math.round(r.x / G), j0 = Math.round(r.y / G), i1 = Math.round((r.x + r.w) / G), j1 = Math.round((r.y + r.d) / G);
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) s.add((i + 5000) * 100000 + j + 5000);
  }
  return s;
}
const ci = (k) => Math.floor(k / 100000) - 5000, cj = (k) => k - Math.floor(k / 100000) * 100000 - 5000;
// Außenkanten einer Rechteckvereinigung: [{o:'h'|'v', line, a, b, out:-1|1}] (out: Richtung nach außen)
export function outline(rects) {
  const s = cellSet(rects), runs = new Map();
  const add = (key, idx) => { if (!runs.has(key)) runs.set(key, []); runs.get(key).push(idx); };
  for (const k of s) {
    const i = ci(k), j = cj(k);
    if (!s.has(k - 1)) add(`h|${j}|-1`, i);
    if (!s.has(k + 1)) add(`h|${j + 1}|1`, i);
    if (!s.has(k - 100000)) add(`v|${i}|-1`, j);
    if (!s.has(k + 100000)) add(`v|${i + 1}|1`, j);
  }
  const out = [];
  for (const [key, arr] of runs) {
    const [o, line, side] = key.split('|'); arr.sort((a, b) => a - b);
    let a = arr[0], prev = arr[0];
    for (let n = 1; n <= arr.length; n++) {
      if (n < arr.length && arr[n] === prev + 1) { prev = arr[n]; continue; }
      out.push({ o, line: +line * G, a: a * G, b: (prev + 1) * G, out: +side });
      if (n < arr.length) { a = prev = arr[n]; }
    }
  }
  return out;
}
// Fläche von rects ohne minus als wenige Rechtecke (Zeilenstreifen, senkrecht zusammengefasst)
export function strips(rects, minus = []) {
  const s = cellSet(rects), m = cellSet(minus), rows = new Map();
  for (const k of s) if (!m.has(k)) { const j = cj(k); if (!rows.has(j)) rows.set(j, []); rows.get(j).push(ci(k)); }
  const open = new Map(), res = [];
  for (const j of [...rows.keys()].sort((a, b) => a - b)) {
    const arr = rows.get(j).sort((a, b) => a - b), segs = [];
    let a = arr[0], prev = arr[0];
    for (let n = 1; n <= arr.length; n++) { if (n < arr.length && arr[n] === prev + 1) { prev = arr[n]; continue; } segs.push([a, prev + 1]); if (n < arr.length) a = prev = arr[n]; }
    const next = new Map();
    for (const [a0, a1] of segs) { const key = a0 + ':' + a1, r = open.get(key); if (r && r.j1 === j) { r.j1 = j + 1; next.set(key, r); } else { const nr = { a0, a1, j0: j, j1: j + 1 }; res.push(nr); next.set(key, nr); } }
    open.clear(); for (const [k, v] of next) open.set(k, v);
  }
  return res.map((r) => ({ x: r.a0 * G, y: r.j0 * G, w: (r.a1 - r.a0) * G, d: (r.j1 - r.j0) * G }));
}

export function projectBounds(P) {
  let b = null;
  for (const l of P.levels) { const k = bounds(l); if (!k) continue; b = b ? { x0: Math.min(b.x0, k.x0), y0: Math.min(b.y0, k.y0), x1: Math.max(b.x1, k.x1), y1: Math.max(b.y1, k.y1) } : k; }
  return b;
}

// ---------- Beispielwache (bewusst mit einigen Planungsfehlern zum Ausprobieren) ----------
export function exampleProject() {
  const P = newProject({ name: 'Beispielwache Inntal', group: 'Lehrkraft', rtw: 2, ktw: 1, nef: 1, staff: 6 });
  S.P = P; const l = P.levels[0];
  const it = (t, x, y) => addItem(l, t, x, y), door = (t, o, x, y) => addDoor(l, t, { o, x, y });
  addRoom(l, 'ausfahrt', 6, 0, 22, 8);
  placeQuick(l, QUICK.find((x) => x.id === 'q_halle2'), 8, 8);
  addRoom(l, 'halle', 17, 8, 5, 12); it('nef', 18.5, 10.5); it('abgas', 19.2, 16); door('tor', 'h', 19.5, 8); door('tuer', 'h', 19.5, 20);
  addRoom(l, 'flur', 8, 20, 22, 2); it('regal', 14.2, 21.45); // Regal vor der Tür zum Aufenthaltsraum
  addRoom(l, 'kueche', 8, 22, 4.5, 4); it('kuechenzeile', 9.4, 25.25); it('kuehlschrank', 11.8, 22.2); it('esstisch', 9.2, 23.4); door('tuer', 'h', 10, 22);
  addRoom(l, 'desinfektion', 8, 26, 4.5, 3.5); it('spuele', 9.5, 28.8); it('ausguss', 11.8, 26.1); door('tuer', 'h', 8.6, 26); // nur über die Küche erreichbar
  addRoom(l, 'aufenthalt', 12.5, 22, 5, 4.5); it('sofa', 13.5, 25.4); it('couchtisch', 14, 24.4); it('tv', 14.2, 26.35); it('alarmmonitor', 16.0, 22.05); it('pflanze', 16.8, 22.2); door('tuer', 'h', 15, 22); door('tuer', 'v', 12.5, 24);
  addRoom(l, 'sanitaer', 17.5, 22, 3, 3); it('wc', 17.7, 24.2); it('waschbecken', 18.6, 24.5); it('dusche', 19.5, 24); door('tuer', 'h', 19, 22);
  for (const x0 of [20.5, 23.5]) { addRoom(l, 'ruhe', x0, 22, 3, 3.5); it('bett', x0 + 0.1, 23.3); it('nachttisch', x0 + 1.2, 25); it('kleiderschrank', x0 + 1.9, 24.8); door('tuer', 'h', x0 + 1.5, 22); }
  addRoom(l, 'medlager', 26.5, 22, 3.5, 3.5); it('regalmed', 26.6, 24.9); it('regalmed', 27.9, 24.9); it('medschrank', 28.9, 22.1); door('tuer', 'h', 28.2, 22);
  addRoom(l, 'eingang', 30, 18, 3, 4); door('tuer', 'v', 30, 21); door('doppeltuer', 'v', 33, 20);
  it('gartentisch', 18.6, 3); // Sitzgruppe vor dem NEF-Tor
  addRoom(l, 'terrasse', 22, 30, 7, 4); it('grill', 25, 31);
  return P;
}
