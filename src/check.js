// Wachen-Check: Wegegraph auf 0,25-m-Raster und fachliche Prüfregeln
import { ROOMS, ITEMS, OPENINGS } from './data.js';
import { isOut, roomName, itemName, inRect, overlap, adjacent, roomOfItem, levelElev } from './model.js';

export const CS = 0.25; // Rastergröße in m
const G0 = 3; // Rand um das Grundstück (m), damit Außentüren an der Grundstücksgrenze funktionieren
export const RULES_VERSION = '1.0';

// ---------- Raster je Geschoss ----------
function buildGrid(P, lvl, li) {
  let W = Math.ceil((P.meta.plotW + 2 * G0) / CS), H = Math.ceil((P.meta.plotD + 2 * G0) / CS);
  for (const l of P.levels) for (const r of [...l.rooms, ...l.items]) { W = Math.max(W, Math.ceil((r.x + r.w + 2 * G0) / CS)); H = Math.max(H, Math.ceil((r.y + r.d + 2 * G0) / CS)); }
  const N = W * H, owner = new Int16Array(N).fill(-1), block = new Uint8Array(N), passE = new Uint8Array(N), passS = new Uint8Array(N), vert = new Uint8Array(N), veh = new Int16Array(N).fill(-1);
  const rooms = lvl.rooms;
  const fill = (o, fn) => { const x = o.x + G0, y = o.y + G0; const i0 = Math.max(0, Math.floor(x / CS + 1e-6)), i1 = Math.min(W - 1, Math.ceil((x + o.w) / CS - 1e-6) - 1), j0 = Math.max(0, Math.floor(y / CS + 1e-6)), j1 = Math.min(H - 1, Math.ceil((y + o.d) / CS - 1e-6) - 1); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * W + i); };
  // Innenräume belegen Zellen; Außenflächen bleiben "außen" (-1)
  rooms.forEach((r, k) => { if (!isOut(r)) fill(r, (c) => { if (owner[c] === -1) owner[c] = k; }); });
  lvl.items.forEach((o, k) => {
    const c = ITEMS[o.type];
    if (c.t && c.t.includes('vertikal')) fill(o, (x) => { vert[x] = 1; });
    if (c.t && c.t.includes('fahrzeug')) fill(o, (x) => { veh[x] = k; });
    if (!c.nb) fill(o, (x) => { block[x] = 1; });
  });
  // Öffnungen: Durchgang über die Wandlinie
  for (const d of lvl.doors) {
    if (!OPENINGS[d.type].walk) continue;
    const dx = d.x + G0, dy = d.y + G0;
    if (d.o === 'h') { const j = Math.round(dy / CS) - 1; if (j < 0 || j >= H - 1) continue; for (let i = Math.ceil((dx - d.w / 2) / CS - 1e-6); i < Math.floor((dx + d.w / 2) / CS + 1e-6); i++) if (i >= 0 && i < W) passS[j * W + i] = 1; }
    else { const i = Math.round(dx / CS) - 1; if (i < 0 || i >= W - 1) continue; for (let j = Math.ceil((dy - d.w / 2) / CS - 1e-6); j < Math.floor((dy + d.w / 2) / CS + 1e-6); j++) if (j >= 0 && j < H) passE[j * W + i] = 1; }
  }
  return { W, H, N, owner, block, passE, passS, vert, veh, li, lvl, elev: levelElev(P, li) };
}

export function buildGraph(P) {
  const grids = P.levels.map((l, i) => buildGrid(P, l, i));
  return { P, grids };
}
const canStep = (g, a, b, dir) => { // dir: 'E' oder 'S' von a nach b
  if (g.block[a] || g.block[b]) return false;
  if (g.owner[a] === g.owner[b]) return true;
  return dir === 'E' ? !!g.passE[a] : !!g.passS[a];
};

// Dijkstra über alle Geschosse. sources/targets: Arrays von [li, cell]
export function shortestPath(G, sources, isTarget) {
  const off = []; let tot = 0; for (const g of G.grids) { off.push(tot); tot += g.N; }
  const dist = new Float32Array(tot).fill(Infinity), prev = new Int32Array(tot).fill(-1);
  const heap = []; const push = (n, d) => { heap.push([d, n]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  for (const [li, c] of sources) { const n = off[li] + c; dist[n] = 0; push(n, 0); }
  while (heap.length) {
    const [d, n] = pop(); if (d > dist[n]) continue;
    let li = 0; while (li + 1 < off.length && n >= off[li + 1]) li++;
    const g = G.grids[li], c = n - off[li];
    if (isTarget(li, c)) { const path = []; let k = n; while (k !== -1) { let lk = 0; while (lk + 1 < off.length && k >= off[lk + 1]) lk++; path.push([lk, k - off[lk]]); k = prev[k]; } path.reverse(); return { len: d, path }; }
    const i = c % g.W, j = (c / g.W) | 0;
    const nb = [];
    if (i + 1 < g.W && canStep(g, c, c + 1, 'E')) nb.push([li, c + 1, CS]);
    if (i > 0 && canStep(g, c - 1, c, 'E')) nb.push([li, c - 1, CS]);
    if (j + 1 < g.H && canStep(g, c, c + g.W, 'S')) nb.push([li, c + g.W, CS]);
    if (j > 0 && canStep(g, c - g.W, c, 'S')) nb.push([li, c - g.W, CS]);
    if (g.vert[c]) for (const lj of [li - 1, li + 1]) { const h = G.grids[lj]; if (h && i < h.W && j < h.H) { const cc = j * h.W + i; if (h.vert[cc]) nb.push([lj, cc, Math.abs(G.grids[Math.max(li, lj)].elev - G.grids[Math.min(li, lj)].elev) * 2]); } }
    for (const [lj, cc, w] of nb) { const m = off[lj] + cc, nd = d + w; if (nd < dist[m]) { dist[m] = nd; prev[m] = n; push(m, nd); } }
  }
  return null;
}
// Startzellen: freie Zellen eines Raums nahe der Mitte
export function roomCells(G, li, r) {
  const g = G.grids[li], k = g.lvl.rooms.indexOf(r), out = [];
  for (let c = 0; c < g.N; c++) if (g.owner[c] === k && !g.block[c]) out.push(c);
  return out;
}
function centerCell(G, li, r) {
  const g = G.grids[li], cx = (r.x + G0 + r.w / 2) / CS, cy = (r.y + G0 + r.d / 2) / CS; let best = -1, bd = 1e9;
  for (const c of roomCells(G, li, r)) { const d = (c % g.W + 0.5 - cx) ** 2 + (((c / g.W) | 0) + 0.5 - cy) ** 2; if (d < bd) { bd = d; best = c; } }
  return best;
}
// Zellen neben Fahrzeugen (Standort der Besatzung beim Einsteigen)
function vehicleSideCells(G) {
  const out = new Set();
  G.grids.forEach((g, li) => { for (let c = 0; c < g.N; c++) { if (g.veh[c] < 0) continue; for (const n of [c + 1, c - 1, c + g.W, c - g.W]) if (n >= 0 && n < g.N && g.veh[n] < 0 && !g.block[n] && g.owner[n] === g.owner[c]) out.add(li + ':' + n); } });
  return out;
}
export function pathRooms(G, res) {
  const seq = []; for (const [li, c] of res.path) { const g = G.grids[li], k = g.owner[c]; const r = k >= 0 ? g.lvl.rooms[k] : null; const key = r ? r.id : 'out'; if (!seq.length || seq[seq.length - 1].key !== key) seq.push({ key, r, li }); }
  return seq;
}
export function pathPoints(G, res) { return res.path.map(([li, c]) => { const g = G.grids[li]; return { li, x: (c % g.W + 0.5) * CS - G0, y: (((c / g.W) | 0) + 0.5) * CS - G0 }; }); }

// ---------- Prüfregeln ----------
const ST = { r: 'Wesentliches Problem', y: 'Hinweis / mögliches Problem', g: 'Ohne erkennbares Problem', n: 'Nicht automatisch beurteilbar' };
export const STATUS = ST;

export function runChecks(P) {
  const G = buildGraph(P), out = [];
  const add = (o) => out.push(Object.assign({ src: [], mark: {} }, o));
  const all = (fn) => { const res = []; P.levels.forEach((l, li) => l.rooms.forEach((r) => { if (fn(r)) res.push({ r, li }); })); return res; };
  const itemsT = (tag) => { const res = []; P.levels.forEach((l, li) => l.items.forEach((o) => { const t = ITEMS[o.type].t || []; if (t.includes(tag) || o.type === tag) res.push({ o, li }); })); return res; };
  const byType = (...types) => all((r) => types.includes(r.type));
  const byFunc = (...f) => all((r) => f.includes(ROOMS[r.type].f));
  const itemRoom = (li, o) => roomOfItem(P.levels[li], o);
  const vside = vehicleSideCells(G);
  const toVehicle = (li, c) => vside.has(li + ':' + c);
  const walk = (src, li, target) => { const s = centerCell(G, li, src); if (s < 0) return null; return shortestPath(G, [[li, s]], target); };
  const toRoom = (dst) => { const set = new Set(); for (const { r, li } of dst) for (const c of roomCells(G, li, r)) set.add(li + ':' + c); return (li, c) => set.has(li + ':' + c); };
  const fmtWay = (seq) => seq.map((s) => s.r ? roomName(s.r) : 'außen').join(' → ');
  const indoor = all((r) => !isOut(r));
  const vehicles = itemsT('fahrzeug');

  // ===== Gebäudestruktur =====
  P.levels.forEach((l, li) => {
    const rs = l.rooms.filter((r) => !isOut(r));
    for (let a = 0; a < rs.length; a++) for (let b = a + 1; b < rs.length; b++) if (overlap(rs[a], rs[b])) add({ id: 'ov:' + rs[a].id + rs[b].id, cat: 'Gebäudestruktur', st: 'r', title: 'Räume überlappen', where: `${roomName(rs[a])} und ${roomName(rs[b])} (${l.name})`, why: 'Zwei Räume belegen dieselbe Fläche. Wände, Flächen und Wege sind dort nicht eindeutig.', cons: 'Flächen werden doppelt gezählt, Wege und 3D-Ansicht werden fehlerhaft.', q: 'Welcher der beiden Räume soll an dieser Stelle liegen?', hint: 'Einen Raum verschieben oder verkleinern, bis die Räume nur noch eine gemeinsame Wand haben.', mark: { rooms: [rs[a].id, rs[b].id] } });
    // Möbel außerhalb von Räumen bzw. übereinander
    const blockers = l.items.filter((o) => !ITEMS[o.type].nb);
    for (const o of l.items) { if (!roomOfItem(l, o) && !['baum', 'strauch', 'pkw', 'grill', 'gartentisch', 'liegestuhl', 'fahrrad'].includes(o.type)) { const anyOut = l.rooms.find((r) => isOut(r) && inRect({ x: o.x + o.w / 2, y: o.y + o.d / 2 }, r)); if (!anyOut) add({ id: 'io:' + o.id, cat: 'Gebäudestruktur', st: 'y', title: 'Objekt steht außerhalb eines Raums', where: `${itemName(o)} (${l.name})`, why: 'Das Objekt liegt auf keiner Raumfläche.', cons: 'Es wird keinem Raum zugeordnet und kann in der Prüfung nicht berücksichtigt werden.', q: 'Wohin gehört dieses Objekt?', hint: 'In einen Raum ziehen oder löschen.', mark: { items: [o.id] } }); } }
    for (let a = 0; a < blockers.length; a++) for (let b = a + 1; b < blockers.length; b++) if (overlap(blockers[a], blockers[b], 0.05)) add({ id: 'iov:' + blockers[a].id + blockers[b].id, cat: 'Gebäudestruktur', st: 'y', title: 'Objekte stehen übereinander', where: `${itemName(blockers[a])} und ${itemName(blockers[b])} (${l.name})`, why: 'Zwei Gegenstände belegen dieselbe Stellfläche.', cons: 'In der Realität nicht aufstellbar; Bewegungsflächen fehlen.', q: 'Wie viel Platz braucht man, um beide zu benutzen?', hint: 'Einen der Gegenstände verschieben.', mark: { items: [blockers[a].id, blockers[b].id] } });
    // Türen blockiert
    for (const d of l.doors) {
      if (!OPENINGS[d.type].walk) continue;
      const z = d.o === 'h' ? { x: d.x - d.w / 2, y: d.y - 0.9, w: d.w, d: 1.8 } : { x: d.x - 0.9, y: d.y - d.w / 2, w: 1.8, d: d.w };
      const hit = l.items.filter((o) => !ITEMS[o.type].nb && overlap(o, z, 0.02));
      if (hit.length) add({ id: 'db:' + d.id, cat: 'Arbeitssicherheit', st: 'r', title: `${OPENINGS[d.type].n} ist zugestellt`, where: `${hit.map(itemName).join(', ')} vor ${OPENINGS[d.type].n} (${l.name})`, why: 'Vor einer Tür oder einem Tor muss die Fläche zum Begehen bzw. Befahren frei bleiben. Verkehrs- und Fluchtwege dürfen nicht eingeengt werden.', cons: 'Der Durchgang ist versperrt; im Alarm- oder Brandfall verlieren Personen Zeit oder kommen nicht hinaus.', src: ['asr18', 'asr23'], q: 'Welcher Weg wäre ohne diese Öffnung im Notfall noch möglich?', hint: 'Das Objekt mit Abstand zur Öffnung aufstellen.', mark: { doors: [d.id], items: hit.map((o) => o.id) } });
    }
  });
  const exitTarget = (li, c) => li === 0 && G.grids[0].owner[c] === -1;
  let unreachable = 0;
  for (const { r, li } of indoor) {
    if (!roomCells(G, li, r).length) continue;
    const res = walk(r, li, exitTarget);
    if (!res) { unreachable++; add({ id: 'ur:' + r.id, cat: 'Gebäudestruktur', st: 'r', title: 'Raum ist nicht erreichbar', where: `${roomName(r)} (${P.levels[li].name})`, why: 'Vom Raum führt kein begehbarer Weg über Türen (bzw. Treppe/Aufzug) ins Freie. Mögliche Ursachen: fehlende Tür, zugestellte Tür, fehlende Geschossverbindung.', cons: 'Der Raum ist nicht nutzbar und hat keinen Flucht- oder Rettungsweg.', src: ['asr23'], q: 'Über welchen Weg verlassen Personen diesen Raum im Brandfall?', hint: 'Tür auf eine gemeinsame Wand setzen; im Obergeschoss Treppe in beiden Geschossen übereinander platzieren.', mark: { rooms: [r.id] } }); }
  }
  if (indoor.length && !unreachable) add({ id: 'ok:reach', cat: 'Gebäudestruktur', st: 'g', title: 'Alle Räume sind über Türen erreichbar', where: `${indoor.length} Innenräume`, why: 'Von jedem Raum gibt es im Modell einen begehbaren Weg ins Freie.', cons: '', src: ['asr23'], q: 'Gibt es für Räume mit mehreren Personen einen zweiten Weg nach draußen?', hint: '' });
  const entr = P.levels[0].doors.filter((d) => ['tuer', 'doppeltuer'].includes(d.type) && P.levels[0].rooms.filter((r) => !isOut(r) && doorTouches(d, r)).length === 1);
  if (indoor.length && !entr.length) add({ id: 'entr', cat: 'Gebäudestruktur', st: 'r', title: 'Kein Personaleingang', where: 'Erdgeschoss', why: 'Es gibt keine Tür, die von außen in das Gebäude führt. Personen müssten durch ein Hallentor gehen.', cons: 'Kein geschützter Zugang für Personal und Besucher; Hallentore sind kein regulärer Fußgängerweg.', src: ['asr18'], q: 'Wo betreten Personal, Besucher und Lieferanten Ihre Wache?', hint: 'Eine Tür in eine Außenwand setzen (z. B. Eingang/Windfang).', mark: {} });
  if (P.levels.length > 1 && !itemsT('vertikal').length) add({ id: 'vert', cat: 'Gebäudestruktur', st: 'r', title: 'Geschosse sind nicht verbunden', where: 'Treppe/Aufzug fehlt', why: 'Eine Treppe oder ein Aufzug verbindet Geschosse nur, wenn das Objekt in beiden Geschossen an derselben Stelle steht.', cons: 'Obergeschosse sind nicht erreichbar.', src: ['asr23'], q: 'Wo liegt Ihre Treppe, und wie lang wird dadurch der Weg zur Halle?', hint: 'Treppe in beiden Geschossen übereinander setzen („Untergeschoss einblenden“ hilft).', mark: {} });

  // ===== Fahrzeuge & Halle (B.02.05) =====
  const plan = { rtw: +P.meta.rtw || 0, ktw: +P.meta.ktw || 0, nef: +P.meta.nef || 0 };
  for (const t of ['rtw', 'ktw', 'nef']) {
    const n = vehicles.filter((v) => v.o.type === t).length;
    if (!plan[t] && !n) continue;
    add({ id: 'vc:' + t, cat: 'Fahrzeuge & Halle', st: n >= plan[t] ? 'g' : 'r', title: `${ITEMS[t].n}: ${n} von ${plan[t]} Stellplätzen belegt`, where: 'Projektangaben', why: n >= plan[t] ? 'Für jedes geplante Fahrzeug steht ein Fahrzeug im Plan.' : 'Nicht alle in den Projektangaben vorgesehenen Fahrzeuge haben einen Stellplatz.', cons: n >= plan[t] ? '' : 'Ein Fahrzeug müsste im Freien stehen – Material und Medikamente sind dann Frost und Hitze ausgesetzt.', src: ['din13049'], q: 'Wie viele Fahrzeuge braucht Ihre Wache, und wer legt das fest?', hint: 'Fahrzeuge aus dem Katalog in die Halle setzen.', mark: { items: vehicles.filter((v) => v.o.type === t).map((v) => v.o.id) } });
  }
  for (const { o, li } of vehicles) {
    const l = P.levels[li], r = itemRoom(li, o);
    if (!r || ROOMS[r.type].f !== 'einsatz') { add({ id: 'vh:' + o.id, cat: 'Fahrzeuge & Halle', st: 'y', title: `${itemName(o)} steht nicht in einer Halle`, where: r ? roomName(r) : 'im Freien', why: 'Einsatzfahrzeuge werden in einer Halle vorgehalten: Schutz der Ausrüstung und Medikamente vor Witterung, Strom für Geräte, Vor- und Nachbereitung.', cons: 'Temperaturempfindliches Material kann Schaden nehmen; Vorbereitung im Freien ist erschwert.', src: ['din13049'], q: 'Welche Ausrüstung im Fahrzeug verträgt keinen Frost?', hint: 'Fahrzeug in eine Fahrzeughalle stellen.', mark: { items: [o.id] } }); continue; }
    // Bewegungsfläche (Lehrannahme: 1,0 m seitlich, 2,0 m an einer Stirnseite)
    const long = o.d >= o.w, side = 1.0, end = 2.0;
    const zones = long ? [{ x: o.x - side, y: o.y, w: side, d: o.d }, { x: o.x + o.w, y: o.y, w: side, d: o.d }] : [{ x: o.x, y: o.y - side, w: o.w, d: side }, { x: o.x, y: o.y + o.d, w: o.w, d: side }];
    const ends = long ? [{ x: o.x, y: o.y - end, w: o.w, d: end }, { x: o.x, y: o.y + o.d, w: o.w, d: end }] : [{ x: o.x - end, y: o.y, w: end, d: o.d }, { x: o.x + o.w, y: o.y, w: end, d: o.d }];
    const free = (z) => z.x >= r.x - 0.01 && z.y >= r.y - 0.01 && z.x + z.w <= r.x + r.w + 0.01 && z.y + z.d <= r.y + r.d + 0.01 && !l.items.some((k) => k !== o && !ITEMS[k.type].nb && overlap(k, z, 0.02));
    const sidesOk = zones.every(free), endOk = ends.some(free);
    add({ id: 'vm:' + o.id, cat: 'Fahrzeuge & Halle', st: sidesOk && endOk ? 'g' : 'y', title: `Bewegungsfläche um ${itemName(o)}`, where: roomName(r), why: sidesOk && endOk ? 'Seitlich und an einer Stirnseite ist im Modell Platz, um Türen zu öffnen und die Trage zu entnehmen.' : `${!sidesOk ? 'Seitlich ist weniger als 1,0 m frei. ' : ''}${!endOk ? 'An keiner Stirnseite sind 2,0 m frei. ' : ''}Türen öffnen, Beladen und Entnahme der Trage brauchen Platz.`, cons: sidesOk && endOk ? '' : 'Gefahr von Quetschungen und Anstoßen; Ausrüsten und Desinfizieren des Fahrzeugs wird behindert.', src: ['modell', 'din13049'], q: 'Wie viel Platz brauchen Sie, um eine belegte Trage aus dem Fahrzeug zu holen?', hint: 'Die Abstände (1,0 m / 2,0 m) sind Lehrannahmen der App. Die verbindlichen Flächen stehen in den Tabellen der DIN 13049.', mark: { items: [o.id] } });
    // Ausfahrt
    const gates = l.doors.filter((d) => d.type === 'tor' && doorTouches(d, r));
    const fits = gates.find((d) => (long ? d.o === 'h' && d.x - d.w / 2 <= o.x + 0.05 && d.x + d.w / 2 >= o.x + o.w - 0.05 : d.o === 'v' && d.y - d.w / 2 <= o.y + 0.05 && d.y + d.w / 2 >= o.y + o.d - 0.05));
    if (!fits) { add({ id: 'vx:' + o.id, cat: 'Fahrzeuge & Halle', st: 'r', title: `${itemName(o)} hat keine gerade Ausfahrt`, where: roomName(r), why: 'Vor dem Fahrzeug liegt kein Hallentor, das breit genug ist und in Fahrtrichtung liegt.', cons: 'Das Fahrzeug muss rangieren oder kann die Halle nicht verlassen – Zeitverlust bei jeder Alarmierung.', src: ['din13049'], q: 'In welche Richtung fährt Ihr Fahrzeug bei Alarm hinaus?', hint: 'Hallentor (3,5 m) an die Stirnseite vor das Fahrzeug setzen.', mark: { items: [o.id] } }); continue; }
    const lane = fits.o === 'h' ? (fits.y <= o.y + 0.01 ? { x: o.x, y: fits.y, w: o.w, d: o.y - fits.y } : { x: o.x, y: o.y + o.d, w: o.w, d: fits.y - o.y - o.d }) : (fits.x <= o.x + 0.01 ? { x: fits.x, y: o.y, w: o.x - fits.x, d: o.d } : { x: o.x + o.w, y: o.y, w: fits.x - o.x - o.w, d: o.d });
    const outside = fits.o === 'h' ? (fits.y <= o.y + 0.01 ? { x: o.x, y: fits.y - 8, w: o.w, d: 8 } : { x: o.x, y: fits.y, w: o.w, d: 8 }) : (fits.x <= o.x + 0.01 ? { x: fits.x - 8, y: o.y, w: 8, d: o.d } : { x: fits.x, y: o.y, w: 8, d: o.d });
    const inLane = l.items.filter((k) => k !== o && !ITEMS[k.type].nb && overlap(k, lane, 0.02));
    const before = l.items.filter((k) => !ITEMS[k.type].nb && overlap(k, outside, 0.02));
    const roomBefore = l.rooms.filter((k) => overlap(k, outside, 0.05) && (!isOut(k) || !ROOMS[k.type].drive));
    if (inLane.length || before.length || roomBefore.length) add({ id: 'vb:' + o.id, cat: 'Fahrzeuge & Halle', st: 'r', title: `Ausfahrt von ${itemName(o)} ist blockiert`, where: [...inLane, ...before].map(itemName).concat(roomBefore.map(roomName)).join(', '), why: 'Zwischen Fahrzeug und Tor oder direkt vor dem Tor (8 m, Lehrannahme) liegt ein Hindernis bzw. eine Fläche, die nicht als Zufahrt geplant ist.', cons: 'Bei Alarm kann das Fahrzeug nicht sofort und gefahrlos ausfahren; Personen auf Terrasse, Parkplatz oder am Grill sind gefährdet.', src: ['din13049', 'modell'], q: 'Wer darf sich vor dem Hallentor aufhalten, und was passiert bei einer Alarmausfahrt?', hint: 'Vor das Tor eine „Alarmausfahrt/Zufahrt“ legen und Hindernisse entfernen.', mark: { items: [o.id, ...inLane.map((k) => k.id), ...before.map((k) => k.id)], rooms: roomBefore.map((k) => k.id), doors: [fits.id] } });
    else add({ id: 'vf:' + o.id, cat: 'Fahrzeuge & Halle', st: 'g', title: `${itemName(o)}: freie Ausfahrt`, where: roomName(r), why: 'Tor in Fahrtrichtung, Weg bis zum Tor und Fläche davor sind frei.', cons: '', src: ['din13049'], q: 'Kann ein Fahrzeug ausfahren, ohne dass ein anderes umgeparkt werden muss?', hint: '', mark: { items: [o.id], doors: [fits.id] } });
  }
  const halls = byFunc('einsatz').filter(({ r }) => P.levels[0].items.some((o) => (ITEMS[o.type].t || []).includes('fahrzeug') && roomOfItem(P.levels[0], o) === r));
  for (const { r, li } of halls) {
    const l = P.levels[li], inR = (tag) => l.items.filter((o) => (ITEMS[o.type].t || []).includes(tag) && inRect({ x: o.x + o.w / 2, y: o.y + o.d / 2 }, r));
    const nV = l.items.filter((o) => (ITEMS[o.type].t || []).includes('fahrzeug') && roomOfItem(l, o) === r).length;
    const nA = inR('abgas').length;
    add({ id: 'ab:' + r.id, cat: 'Fahrzeuge & Halle', st: nA >= nV ? 'g' : 'y', title: nA >= nV ? 'Abgasabsaugung vorhanden' : 'Abgasabsaugung fehlt', where: `${roomName(r)}: ${nA} Absaugungen für ${nV} Fahrzeuge`, why: 'Dieselmotoremissionen sind krebserzeugend. Beim Starten in der Halle müssen Abgase an der Quelle erfasst werden.', cons: nA >= nV ? '' : 'Beschäftigte atmen bei jeder Ausfahrt Abgase ein.', src: ['trgs554'], q: 'Wie oft startet ein Motor in Ihrer Halle pro Schicht?', hint: 'Je Stellplatz eine Abgasabsaugung platzieren.', mark: { rooms: [r.id] } });
    const hd = inR('hd').length;
    add({ id: 'hh:' + r.id, cat: 'Hygiene', st: hd ? 'g' : 'y', title: hd ? 'Händehygiene in der Halle möglich' : 'Keine Händedesinfektion in der Halle', where: roomName(r), why: 'Nach dem Patientenkontakt und vor dem Auffüllen sauberer Materialien ist Händedesinfektion direkt am Fahrzeug nötig.', cons: hd ? '' : 'Erreger werden von Händen auf Türgriffe, Material und in die Aufenthaltsbereiche übertragen.', src: ['trba250'], q: 'Wo desinfizieren Sie die Hände, nachdem Sie die Trage zurückgeschoben haben?', hint: 'Händedesinfektionsspender oder Handwaschbecken in die Halle setzen.', mark: { rooms: [r.id] } });
    if (!inR('laden').length) add({ id: 'ld:' + r.id, cat: 'Fahrzeuge & Halle', st: 'y', title: 'Keine Stromeinspeisung für Fahrzeuge', where: roomName(r), why: 'Medizingeräte, Kühlschrank und Fahrzeugbatterien werden während der Standzeit geladen.', cons: 'Akkus von Defibrillator, Absaugung oder Beatmungsgerät sind bei Alarm womöglich nicht voll.', src: ['din13049'], q: 'Welche Geräte im RTW müssen während der Standzeit geladen werden?', hint: 'Lade-/Stromeinspeisung neben die Stellplätze setzen.', mark: { rooms: [r.id] } });
  }

  // ===== Hygiene (B.02.06) =====
  const desinf = byType('desinfektion');
  const vehSources = []; for (const k of vside) { const [li, c] = k.split(':').map(Number); vehSources.push([li, c]); }
  const UNSAFE = ['sozial', 'ruhe', 'rein', 'verwaltung', 'freizeit', 'ausbildung'];
  if (!desinf.length) add({ id: 'de0', cat: 'Hygiene', st: 'r', title: 'Kein Desinfektionsraum', where: 'gesamte Wache', why: 'Benutztes, möglicherweise kontaminiertes Material und Fahrzeuge müssen aufbereitet werden. Dafür braucht es einen eigenen, leicht zu reinigenden Bereich.', cons: 'Kontaminiertes Material wird in Küche oder Sanitärraum gereinigt – Gefahr der Keimverschleppung.', src: ['trba250', 'srd_desinf'], q: 'Wo reinigen Sie eine Vakuummatratze nach einem Infektionstransport?', hint: 'Schnellbau „Desinfektionsraum“ direkt an die Halle legen.', mark: {} });
  for (const { r, li } of desinf) {
    const l = P.levels[li], has = (tag) => l.items.some((o) => (ITEMS[o.type].t || []).includes(tag) && inRect({ x: o.x + o.w / 2, y: o.y + o.d / 2 }, r));
    const miss = [['becken', 'Becken/Ausguss'], ['arbeitsflaeche', 'Arbeitsfläche'], ['hd', 'Händedesinfektion'], ['abfall', 'Abfallbehälter']].filter(([t]) => !has(t)).map(([, n]) => n);
    add({ id: 'dq:' + r.id, cat: 'Hygiene', st: miss.length ? 'y' : 'g', title: miss.length ? 'Desinfektionsraum unvollständig ausgestattet' : 'Desinfektionsraum ausgestattet', where: roomName(r) + (miss.length ? ': es fehlt ' + miss.join(', ') : ''), why: 'Für die Aufbereitung braucht es Becken bzw. Ausguss, eine abwischbare Arbeitsfläche, Händedesinfektion und Entsorgung.', cons: miss.length ? 'Die Aufbereitung findet improvisiert statt; Schritte werden ausgelassen.' : '', src: ['srd_desinf', 'trba250'], q: 'Welche Schritte hat die Aufbereitung eines Absauggeräts, und was brauchen Sie dafür?', hint: 'Die Ausstattung aus dem Katalog „Hygiene“ ergänzen.', mark: { rooms: [r.id] } });
  }
  if (desinf.length && vehSources.length) {
    const res = shortestPath(G, vehSources, toRoom(desinf));
    if (!res) add({ id: 'cw0', cat: 'Hygiene', st: 'r', title: 'Kein Weg von der Halle zur Desinfektion', where: 'Halle → Desinfektion', why: 'Es gibt keinen begehbaren Weg vom Fahrzeug zum Desinfektionsraum.', cons: 'Kontaminiertes Material kann nicht geordnet aufbereitet werden.', src: ['trba250'], q: 'Wie kommt benutztes Material vom Fahrzeug zur Aufbereitung?', hint: 'Tür zwischen Halle und Desinfektion setzen.', mark: { rooms: desinf.map((d) => d.r.id) } });
    else {
      const seq = pathRooms(G, res), bad = seq.filter((s) => s.r && UNSAFE.includes(ROOMS[s.r.type].f));
      const len = Math.round(res.len * 10) / 10;
      const st = bad.length ? 'r' : len > 15 ? 'y' : 'g';
      add({ id: 'cw', cat: 'Hygiene', st, title: bad.length ? 'Kontaminierter Weg führt durch saubere Bereiche' : len > 15 ? 'Langer Weg für kontaminiertes Material' : 'Kurzer, getrennter Weg zur Desinfektion', where: `${fmtWay(seq)} (${len} m)`, why: bad.length ? `Der Weg mit benutztem Material führt durch ${bad.map((s) => roomName(s.r)).join(', ')}. Diese Räume sind für Pausen, Lebensmittel, Ruhe oder saubere Materialien vorgesehen.` : 'Kontaminiertes Material soll auf kurzem Weg und ohne Berührung mit sauberen oder sozialen Bereichen zur Aufbereitung gelangen.' + (len > 15 ? ' Ab 15 m wertet die App den Weg als lang (Lehrannahme).' : ''), cons: bad.length ? 'Keimverschleppung in Küche, Ruhe- oder Lagerbereiche; Infektionsgefahr für Kolleginnen und Kollegen.' : '', src: ['trba250', 'srd_desinf'], q: 'Wie verhindern Sie, dass Erreger aus dem Fahrzeug in die Küche gelangen?', hint: 'Desinfektion direkt an die Halle legen und mit einer eigenen Tür verbinden.', mark: { rooms: bad.map((s) => s.r.id), path: { kind: 'unrein', pts: pathPoints(G, res) } } });
    }
  }
  const clean = byType('medlager', 'medikamente', 'waeschelager');
  if (!clean.length) add({ id: 'ml0', cat: 'Lager & Medikamente', st: 'y', title: 'Kein Lager für sauberes Material', where: 'gesamte Wache', why: 'Verbrauchsmaterial und saubere Wäsche werden getrennt von unreinen Bereichen gelagert.', cons: 'Nachschub wird improvisiert gelagert, etwa in Halle oder Aufenthaltsraum.', src: ['trba250'], q: 'Wo füllen Sie nach dem Einsatz Material auf?', hint: 'Schnellbau „Medizinisches Materiallager“ nahe der Halle.', mark: {} });
  else if (vehSources.length) {
    const res = shortestPath(G, vehSources, toRoom(clean));
    if (res) { const seq = pathRooms(G, res), bad = seq.filter((s) => s.r && ROOMS[s.r.type].f === 'unrein'); add({ id: 'cl', cat: 'Lager & Medikamente', st: bad.length ? 'y' : 'g', title: bad.length ? 'Sauberer Materialweg führt durch unreinen Bereich' : 'Sauberer Materialweg getrennt', where: `${fmtWay(seq)} (${Math.round(res.len * 10) / 10} m)`, why: bad.length ? 'Sauberes Material wird durch den Desinfektions- bzw. Unreinbereich getragen.' : 'Saubere Materialien erreichen das Fahrzeug ohne Durchquerung unreiner Bereiche.', cons: bad.length ? 'Saubere Materialien können kontaminiert werden.' : '', src: ['trba250'], q: 'Begegnen sich saubere und benutzte Materialien bei Ihnen irgendwo?', hint: 'Lager mit eigenem Zugang zur Halle oder zum Flur planen.', mark: { rooms: bad.map((s) => s.r.id), path: { kind: 'rein', pts: pathPoints(G, res) } } }); }
  }
  // Schwarz-Weiß
  const sw = itemsT('swspind'), black = byType('umk_schwarz'), white = byType('umk_weiss'), shower = [...byType('dusche', 'sanitaer'), ...itemsT('dusche').map((x) => ({ r: itemRoom(x.li, x.o), li: x.li })).filter((x) => x.r)];
  const swOk = (black.length && white.length) || sw.length;
  add({ id: 'sw', cat: 'Hygiene', st: swOk ? (shower.length ? 'g' : 'y') : 'r', title: swOk ? (shower.length ? 'Schwarz-Weiß-Trennung vorgesehen' : 'Schwarz-Weiß-Trennung ohne Dusche') : 'Keine Schwarz-Weiß-Trennung', where: swOk ? `${black.length ? 'getrennte Umkleiden' : sw.length + ' Schwarz-Weiß-Spinde'}${shower.length ? ', Dusche vorhanden' : ''}` : 'Umkleide', why: 'Getragene Einsatzkleidung und Privatkleidung werden getrennt aufbewahrt, damit Erreger nicht in Privat- und Sozialbereiche gelangen. Eine Duschmöglichkeit gehört dazu.', cons: swOk && shower.length ? '' : 'Erreger gelangen über Kleidung in den Aufenthaltsbereich oder nach Hause.', src: ['trba250', 'srd_sw'], q: 'In welcher Reihenfolge wechseln Sie nach einem Infektionstransport Kleidung und Raum?', hint: 'Umkleide Schwarz- und Weißbereich mit Dusche dazwischen oder Schwarz-Weiß-Spinde einplanen.', mark: { rooms: [...black, ...white].map((x) => x.r.id) } });
  const umk = black.length ? black : byType('umk_schwarz', 'umk_weiss');
  if (umk.length && vehSources.length) {
    const res = shortestPath(G, vehSources, toRoom(umk));
    if (res) { const seq = pathRooms(G, res), bad = seq.filter((s) => s.r && ['sozial', 'ruhe'].includes(ROOMS[s.r.type].f)); if (bad.length) add({ id: 'swp', cat: 'Hygiene', st: 'y', title: 'Weg zur Umkleide führt durch Sozialbereiche', where: fmtWay(seq), why: 'Mit getragener Einsatzkleidung sollen Pausen-, Küchen- und Ruheräume nicht betreten werden.', cons: 'Kontamination der Sozialbereiche.', src: ['trba250'], q: 'Wie kommen Sie in kontaminierter Kleidung zur Umkleide?', hint: 'Umkleide (Schwarzbereich) nahe der Halle bzw. Desinfektion anordnen.', mark: { rooms: bad.map((s) => s.r.id), path: { kind: 'unrein', pts: pathPoints(G, res) } } }); }
  }
  // Lebensmittel vs. Medizin
  for (const { o, li } of itemsT('lebensmittel')) { const r = itemRoom(li, o); if (r && ['rein', 'unrein', 'einsatz'].includes(ROOMS[r.type].f)) add({ id: 'lm:' + o.id, cat: 'Hygiene', st: 'y', title: 'Lebensmittel im Arbeits- oder Lagerbereich', where: `${itemName(o)} in ${roomName(r)}`, why: 'Lebensmittel gehören nicht in Bereiche, in denen mit Patientenmaterial gearbeitet wird oder Medizinprodukte lagern.', cons: 'Gefahr der Kontamination von Lebensmitteln bzw. der Verwechslung.', src: ['trba250'], q: 'Wo dürfen Sie im Dienst essen und trinken?', hint: 'Kühlschrank in Küche oder Aufenthaltsraum stellen.', mark: { items: [o.id] } }); }
  for (const { o, li } of itemsT('medikamente')) { const r = itemRoom(li, o); if (r && ['sozial', 'ruhe', 'freizeit'].includes(ROOMS[r.type].f)) add({ id: 'mk:' + o.id, cat: 'Lager & Medikamente', st: 'y', title: 'Medikamente im Sozialbereich', where: `${itemName(o)} in ${roomName(r)}`, why: 'Medikamente werden zugriffsgeschützt und getrennt von Lebensmitteln gelagert.', cons: 'Verwechslungs- und Zugriffsrisiko.', src: [], q: 'Wer darf auf Ihrer Wache an den Medikamentenvorrat?', hint: 'Medikamente in Medikamentenraum oder Lager gemäß lokaler Vorgabe/ÄLRD.', mark: { items: [o.id] } }); }
  if (!itemsT('abschliessbar').some(({ o }) => (ITEMS[o.type].t || []).includes('medikamente'))) add({ id: 'mk0', cat: 'Lager & Medikamente', st: 'y', title: 'Keine abschließbare Medikamentenlagerung', where: 'gesamte Wache', why: 'Medikamente – insbesondere Betäubungsmittel – werden gesichert gelagert. Art und Umfang regeln Gesetz und lokale Vorgaben.', cons: 'Unbefugter Zugriff möglich.', src: [], q: 'Welche Vorgaben macht Ihr ÄLRD zur Lagerung von Medikamenten?', hint: 'Abschließbaren Medikamentenschrank oder Tresor einplanen – Details gemäß lokaler Vorgabe/ÄLRD.', mark: {} });
  for (const { o, li } of itemsT('o2')) { const r = itemRoom(li, o); if (r && ['sozial', 'ruhe', 'freizeit', 'verwaltung'].includes(ROOMS[r.type].f)) add({ id: 'o2:' + o.id, cat: 'Arbeitssicherheit', st: 'y', title: 'Sauerstoff im Aufenthalts- oder Ruhebereich', where: `${itemName(o)} in ${roomName(r)}`, why: 'Sauerstoff fördert die Verbrennung stark. Druckgasflaschen werden gesichert in geeigneten, belüfteten Lagerbereichen aufbewahrt.', cons: 'Erhöhte Brandgefahr dort, wo sich Menschen aufhalten oder schlafen.', src: [], q: 'Warum gehört Sauerstoff nicht neben die Kaffeemaschine?', hint: 'Sauerstoff im Sauerstoff- oder Materiallager lagern.', mark: { items: [o.id] } }); }

  // ===== Alarmwege & Personal =====
  if (vehSources.length) {
    const starts = byFunc('ruhe', 'sozial', 'freizeit', 'ausbildung', 'verwaltung');
    for (const { r, li } of starts) {
      if (!roomCells(G, li, r).length) continue;
      const res = walk(r, li, toVehicle);
      if (!res) continue; // Unerreichbarkeit wird bereits gemeldet
      const seq = pathRooms(G, res), len = Math.round(res.len * 10) / 10, secs = Math.round(res.len / 1.5);
      const through = seq.slice(1, -1).filter((s) => s.r && ['ruhe', 'unrein'].includes(ROOMS[s.r.type].f));
      const st = through.length ? 'y' : len > 40 ? 'y' : 'g';
      add({ id: 'al:' + r.id, cat: 'Alarmwege', st, title: `Alarmweg ${roomName(r)} → Fahrzeug: ${len} m`, where: `${fmtWay(seq)} · ca. ${secs} s bei zügigem Gehen (Schätzung)`, why: (through.length ? `Der Weg führt durch ${through.map((s) => roomName(s.r)).join(', ')}. ` : '') + 'Der Alarmweg ist der Weg, den die Besatzung nach der Alarmierung zum Fahrzeug zurücklegt.' + (len > 40 ? ' Über 40 m wertet die App als lang (Lehrannahme zur Diskussion, kein Normwert).' : ''), cons: through.length ? 'Ruhende Kolleginnen und Kollegen werden geweckt bzw. der Unreinbereich wird gequert.' : len > 40 ? 'Zeitverlust bis zum Ausrücken.' : '', src: ['din13049', 'modell'], q: 'Wie viele Sekunden dürfen zwischen Alarm und Ausrücken vergehen, und wer legt das fest?', hint: 'Ruheräume nah an die Halle legen, ohne sie neben laute Bereiche zu setzen.', mark: { rooms: [r.id], path: { kind: 'alarm', pts: pathPoints(G, res) } } });
    }
  }
  // Ruhe
  const beds = itemsT('bett').length, staff = +P.meta.staff || 0, ruhe = byType('ruhe');
  if (staff) add({ id: 'rb', cat: 'Personal & Gesundheit', st: ruhe.length ? (beds >= staff ? 'g' : 'y') : 'y', title: `${beds} Ruheplätze für ${staff} gleichzeitig anwesende Personen`, where: `${ruhe.length} Ruheräume`, why: 'Bei Diensten mit Bereitschaftszeiten brauchen Beschäftigte Möglichkeiten zum Liegen und Ruhen. Wie viele Plätze nötig sind, hängt von Dienstmodell und Schichtlänge ab.', cons: beds >= staff ? '' : 'Erholung in Bereitschaftszeiten ist eingeschränkt.', src: ['asr42'], q: 'Braucht jede Person einen eigenen Ruheraum – und warum?', hint: 'Einzelruheräume ergänzen.', mark: { rooms: ruhe.map((x) => x.r.id) } });
  const loud = ['halle', 'fitness', 'gaming', 'werkstatt', 'waschhalle', 'vorbereitung'];
  P.levels.forEach((l, li) => { for (const r of l.rooms.filter((x) => x.type === 'ruhe')) { const n = l.rooms.filter((x) => loud.includes(x.type) && adjacent(r, x)); if (n.length) add({ id: 'ln:' + r.id, cat: 'Personal & Gesundheit', st: 'y', title: 'Möglicher Lärmkonflikt am Ruheraum', where: `${roomName(r)} grenzt an ${n.map(roomName).join(', ')}`, why: 'Neben Halle, Fitness- oder Gamingraum entstehen Geräusche durch Motoren, Tore und Freizeit.', cons: 'Gestörte Erholung, Übermüdung im Einsatz.', src: ['asr42'], q: 'Wie erholt sind Sie nach einer Nacht neben der Fahrzeughalle?', hint: 'Puffer (Flur, Lager) zwischen Ruhe- und lauten Räumen oder Ruhe ins Obergeschoss.', mark: { rooms: [r.id, ...n.map((x) => x.id)] } }); } });
  const wc = itemsT('wc').length; add({ id: 'wc', cat: 'Personal & Gesundheit', st: wc ? 'g' : 'r', title: wc ? `${wc} Toiletten vorhanden` : 'Keine Toilette', where: 'Sanitärräume', why: 'Arbeitsstätten brauchen Toiletten in ausreichender Zahl, abhängig von der Zahl der Beschäftigten.', cons: wc ? '' : 'Grundbedürfnis nicht erfüllt.', src: ['asr41'], q: 'Wie viele Toiletten braucht eine Wache mit Ihrem Personal?', hint: 'Sanitärraum aus dem Schnellbau ergänzen.', mark: {} });
  const soc = byFunc('sozial'); add({ id: 'pr', cat: 'Personal & Gesundheit', st: soc.length ? 'g' : 'y', title: soc.length ? 'Aufenthalts- und Pausenbereich vorhanden' : 'Kein Pausen- oder Aufenthaltsraum', where: soc.map((x) => roomName(x.r)).join(', ') || '–', why: 'Beschäftigte brauchen einen Raum für Pausen und Verpflegung, getrennt von Arbeitsbereichen.', cons: soc.length ? '' : 'Pausen finden in Halle oder Büro statt.', src: ['asr42'], q: 'Wo verbringen Sie die Zeit zwischen zwei Einsätzen?', hint: 'Aufenthaltsraum und Küche ergänzen.', mark: {} });
  add({ id: 'fl', cat: 'Arbeitssicherheit', st: itemsT('feuerloescher').length ? 'g' : 'y', title: itemsT('feuerloescher').length ? 'Feuerlöscher eingeplant' : 'Keine Feuerlöscher eingeplant', where: `${itemsT('feuerloescher').length} Feuerlöscher`, why: 'Feuerlöscher müssen gut erreichbar und gekennzeichnet bereitstehen; Art und Anzahl ergeben sich aus der Gefährdungsbeurteilung.', cons: '', src: ['asr22'], q: 'Wo greifen Sie zum Feuerlöscher, wenn es in der Halle brennt?', hint: 'Feuerlöscher an Flur, Halle und Küche setzen.', mark: {} });
  for (const { o, li } of itemsT('grill')) { const l = P.levels[li]; const near = l.doors.filter((d) => ['tor', 'tuer', 'doppeltuer'].includes(d.type) && Math.hypot(d.x - (o.x + o.w / 2), d.y - (o.y + o.d / 2)) < 5); if (near.length) add({ id: 'gr:' + o.id, cat: 'Freizeit & Außen', st: 'y', title: 'Grill nahe einem Eingang oder Tor', where: itemName(o), why: 'Rauch und offenes Feuer gehören nicht an Eingänge, Tore oder Ausfahrten.', cons: 'Rauch zieht ins Gebäude; Personen stehen im Ausfahrtsbereich.', src: [], q: 'Wo kann man grillen, ohne den Einsatzbetrieb zu stören?', hint: 'Grillplatz abseits von Toren und Eingängen.', mark: { items: [o.id], doors: near.map((d) => d.id) } }); }
  const fun = [...byFunc('freizeit'), ...byType('terrasse', 'grill', 'garten')];
  if (fun.length) add({ id: 'fz', cat: 'Freizeit & Außen', st: 'g', title: 'Freizeit- und Gesundheitsangebote', where: fun.map((x) => roomName(x.r)).join(', '), why: 'Freizeit- und Bewegungsangebote können Gesundheit und Zufriedenheit fördern, wenn sie den Einsatzbetrieb nicht behindern.', cons: '', src: [], q: 'Was trägt Ihre Ausstattung zur Gesundheit des Personals bei?', hint: '', mark: { rooms: fun.map((x) => x.r.id) } });

  // ===== Nicht automatisch beurteilbar =====
  add({ id: 'n1', cat: 'Normbezug', st: 'n', title: 'Raum- und Flächenbedarf nach DIN 13049', where: 'gesamte Wache', why: 'DIN 13049 enthält Tabellen zum Flächenbedarf je nach Fahrzeugart und Vorhaltezeit. Die Werte liegen der App nicht vor; sie prüft deshalb keine Mindestflächen.', cons: '', src: ['din13049'], q: 'Woher bekommt ein Träger die verbindlichen Flächenwerte für seine Wache?', hint: '' });
  add({ id: 'n2', cat: 'Normbezug', st: 'n', title: 'Barrierefreiheit, Brandschutz, Baurecht, Lüftung', where: 'gesamte Wache', why: 'Diese Fragen hängen von Landesbauordnung, Brandschutzkonzept und Fachplanung ab und werden nicht automatisch geprüft.', cons: '', src: ['asr23'], q: 'Welche Fachleute müssen eine reale Wachenplanung prüfen?', hint: '' });
  return { issues: out, at: new Date().toISOString(), rules: RULES_VERSION };
}
function doorTouches(d, r) {
  const eps = 0.02;
  if (d.o === 'h') return (Math.abs(d.y - r.y) < eps || Math.abs(d.y - r.y - r.d) < eps) && d.x > r.x && d.x < r.x + r.w;
  return (Math.abs(d.x - r.x) < eps || Math.abs(d.x - r.x - r.w) < eps) && d.y > r.y && d.y < r.y + r.d;
}
export function summary(issues) { const c = { r: 0, y: 0, g: 0, n: 0 }; for (const i of issues) c[i.st]++; return c; }
export function compare(base, now) {
  const b = new Map(base.map((i) => [i.id, i])), n = new Map(now.map((i) => [i.id, i]));
  const bad = (i) => i.st === 'r' || i.st === 'y';
  return {
    fixed: base.filter((i) => bad(i) && (!n.has(i.id) || !bad(n.get(i.id)))),
    open: now.filter((i) => bad(i) && b.has(i.id) && bad(b.get(i.id))),
    added: now.filter((i) => bad(i) && (!b.has(i.id) || !bad(b.get(i.id)))),
  };
}
