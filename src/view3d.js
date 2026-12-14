// 3D-Ansicht aus demselben Projektmodell (three.js, WebGL)
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ROOMS, ITEMS, OPENINGS } from './data.js';
import { isOut, roomName, levelElev, projectBounds, doorOnRoom, footprint, outline, strips } from './model.js';

let renderer, scene, cam, controls, root, canvas, running = false, needs = true;
// levels: 'cur' nur gewähltes Geschoss · 'upto' bis zum gewählten Geschoss · 'out' Außenansicht (alle Geschosse, Dach)
export const opt3 = { levels: 'cur', doll: true, labels: true };
export let webglError = '';

export function init3d(cv) {
  if (renderer) return true;
  canvas = cv;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  } catch (e) { webglError = e.message || 'WebGL nicht verfügbar'; return false; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#dde7ee');
  cam = new THREE.PerspectiveCamera(40, 1, 0.1, 800); cam.position.set(30, 35, 45);
  controls = new OrbitControls(cam, canvas); controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 3; controls.maxDistance = 250;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.addEventListener('change', () => { needs = true; });
  scene.add(new THREE.HemisphereLight('#ffffff', '#7d8f6e', 1.5));
  const sun = new THREE.DirectionalLight('#fff6e8', 2.0); sun.position.set(-30, 50, -20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 }); sun.shadow.bias = -0.0005; scene.add(sun); scene.add(sun.target);
  root = new THREE.Group(); scene.add(root);
  return true;
}
export function start3d() { running = true; needs = true; loop(); }
export function stop3d() { running = false; }
function loop() { if (!running) return; requestAnimationFrame(loop); if (controls.update() || needs) { renderer.render(scene, cam); needs = false; } }
export function resize3d(w, h) { if (!renderer) return; renderer.setSize(w, h, false); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); needs = true; }

const mats = new Map();
const mat = (c) => { if (!mats.has(c)) mats.set(c, new THREE.MeshLambertMaterial({ color: c })); return mats.get(c); };
const geoBox = new THREE.BoxGeometry(1, 1, 1), geoCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), geoCone = new THREE.ConeGeometry(0.5, 1, 8), geoSph = new THREE.SphereGeometry(0.5, 10, 8);
function B(g, w, h, d, c, x, y, z, shadow = true) { const m = new THREE.Mesh(geoBox, mat(c)); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m; }
function C(g, geo, sx, sy, sz, c, x, y, z) { const m = new THREE.Mesh(geo, mat(c)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }
function label(text, x, y, z, size = 1) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); const fs = 44; ctx.font = `600 ${fs}px -apple-system, system-ui, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + 24; cv.width = w; cv.height = fs + 20; ctx.font = `600 ${fs}px -apple-system, system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.fillRect(0, 0, w, cv.height); ctx.fillStyle = '#0f172a'; ctx.textBaseline = 'middle'; ctx.fillText(text, 12, cv.height / 2 + 2);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); s.renderOrder = 10;
  const k = 0.012 * size; s.scale.set(w * k, cv.height * k, 1); s.position.set(x, y, z); return s;
}

// Objektmodelle (stilisiert, Low-Poly). g ist zentriert am Objektmittelpunkt, Bodenhöhe 0.
function buildItem(o) {
  const c = ITEMS[o.type], g = new THREE.Group(), w = o.w, d = o.d, h = c.h, col = c.c, long = d >= w;
  const L = long ? d : w, Wd = long ? w : d; // Länge entlang der Längsachse
  const sub = new THREE.Group(); if (!long) sub.rotation.y = Math.PI / 2; g.add(sub);
  switch (c.s) {
    case 'vehicle': {
      const red = '#d62828', box = L * 0.68, cab = L * 0.27;
      B(sub, Wd * 0.98, h - 0.45, box, col, 0, 0.45, L / 2 - box / 2);
      B(sub, Wd * 1.0, 0.28, box, red, 0, 1.15, L / 2 - box / 2);
      B(sub, Wd * 0.92, 1.55, cab, col, 0, 0.45, -L / 2 + cab / 2 + 0.05);
      B(sub, Wd * 0.85, 0.55, 0.06, '#7fa9c4', 0, 1.35, -L / 2 + 0.06);
      B(sub, Wd * 0.5, 0.14, 0.3, '#2563eb', 0, h, L / 2 - box + 0.2);
      B(sub, Wd * 0.5, 0.14, 0.3, '#2563eb', 0, 2.0, -L / 2 + cab - 0.2);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const wh = C(sub, geoCyl, 0.75, 0.25, 0.75, '#1f2937', x * Wd * 0.42, 0.38, z * L * 0.32); wh.rotation.z = Math.PI / 2; }
      break;
    }
    case 'car': {
      B(sub, Wd * 0.95, h * 0.5, L, col, 0, 0.3, 0); B(sub, Wd * 0.85, h * 0.4, L * 0.55, o.type === 'nef' ? '#f5f5f5' : col, 0, 0.3 + h * 0.5, -L * 0.05);
      if (o.type === 'nef') { B(sub, Wd * 1.0, 0.2, L, '#e8590c', 0, 0.55, 0); B(sub, Wd * 0.5, 0.1, 0.25, '#2563eb', 0, h, -L * 0.05); }
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const wh = C(sub, geoCyl, 0.65, 0.22, 0.65, '#1f2937', x * Wd * 0.42, 0.33, z * L * 0.32); wh.rotation.z = Math.PI / 2; }
      break;
    }
    case 'bed': B(sub, Wd, 0.3, L, '#8b6b4a', 0, 0, 0); B(sub, Wd * 0.95, 0.18, L * 0.97, col, 0, 0.3, 0); B(sub, Wd * 0.8, 0.12, 0.45, '#ffffff', 0, 0.48, -L / 2 + 0.3); break;
    case 'sofa': B(sub, Wd, 0.42, L, col, 0, 0, 0); B(sub, 0.22, 0.45, L, col, -Wd / 2 + 0.11, 0.42, 0); B(sub, Wd, 0.25, 0.2, col, 0, 0.42, -L / 2 + 0.1); B(sub, Wd, 0.25, 0.2, col, 0, 0.42, L / 2 - 0.1); break;
    case 'table': case 'desk': B(sub, Wd, 0.05, L, col, 0, h - 0.05, 0); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(sub, 0.06, h - 0.05, 0.06, '#555', x * (Wd / 2 - 0.06), 0, z * (L / 2 - 0.06)); if (c.s === 'desk') { B(sub, 0.05, 0.4, 0.55, '#111827', -Wd / 4, h, 0); } break;
    case 'chair': B(sub, Wd, 0.06, L * 0.9, col, 0, 0.45, 0); B(sub, 0.06, 0.45, L * 0.9, col, -Wd / 2 + 0.03, 0.5, 0); B(sub, 0.05, 0.45, 0.05, '#444', 0, 0, 0); break;
    case 'cabinet': case 'locker': B(sub, Wd, h, L, col, 0, 0, 0); B(sub, 0.02, h * 0.9, 0.01, '#475569', Wd / 2, h * 0.05, 0); if (c.s === 'locker') B(sub, 0.02, 0.02, L * 0.9, '#334155', Wd / 2 + 0.01, h * 0.5, 0); break;
    case 'shelf': for (let k = 0; k < 5; k++) B(sub, Wd, 0.04, L, col, 0, k * h / 4.5, 0); B(sub, Wd, h, 0.04, '#64748b', 0, 0, -L / 2); B(sub, Wd, h, 0.04, '#64748b', 0, 0, L / 2); for (let k = 0; k < 4; k++) B(sub, Wd * 0.8, 0.22, L * 0.25, ['#e2e8f0', '#bfdbfe', '#fde68a', '#bbf7d0'][k], 0, k * h / 4.5 + 0.04, -L / 4 + (k % 2) * L / 2); break;
    case 'counter': B(sub, Wd, h - 0.05, L, col, 0, 0, 0); B(sub, Wd, 0.05, L, '#d1d5db', 0, h - 0.05, 0); B(sub, Wd * 0.6, 0.02, 0.5, '#94a3b8', 0, h, L / 4); break;
    case 'sink': B(sub, Wd, h - 0.15, L, '#e5e7eb', 0, 0, 0); B(sub, Wd, 0.15, L, col, 0, h - 0.15, 0); B(sub, Wd * 0.7, 0.02, L * 0.7, '#94a3b8', 0, h, 0); break;
    case 'toilet': B(sub, Wd, 0.42, L * 0.65, col, 0, 0, L * 0.15); B(sub, Wd, 0.6, L * 0.25, col, 0, 0.2, -L / 2 + L * 0.13); break;
    case 'shower': B(sub, Wd, 0.06, L, '#cbd5e1', 0, 0, 0); B(sub, 0.03, 2.0, L, '#bae6fd', Wd / 2, 0, 0); break;
    case 'plant': C(sub, geoCyl, 0.35 * Math.min(1, w), 0.35, 0.35 * Math.min(1, w), '#a16207', 0, 0.17, 0); C(sub, geoSph, w * 0.9, h * 0.8, d * 0.9, col, 0, 0.35 + h * 0.35, 0); break;
    case 'tree': C(sub, geoCyl, 0.35, h * 0.45, 0.35, '#7c5c3b', 0, h * 0.22, 0); C(sub, geoCone, w, h * 0.7, d, col, 0, h * 0.62, 0); break;
    case 'frame': B(sub, Wd, 0.08, L, col, 0, 0, 0); B(sub, 0.08, h, 0.08, col, 0, 0, -L / 2 + 0.1); B(sub, 0.08, h, 0.08, col, 0, 0, L / 2 - 0.1); B(sub, 0.08, 0.08, L, col, 0, h - 0.08, 0); break;
    case 'cylinders': for (let k = 0; k < 4; k++) C(sub, geoCyl, 0.2, h, 0.2, col, 0, h / 2, -L / 2 + 0.15 + k * (L - 0.3) / 3); break;
    case 'stairs': { const n = 12; for (let k = 0; k < n; k++) B(sub, Wd, (k + 1) * h / n, L / n, col, 0, 0, -L / 2 + (k + 0.5) * L / n); break; }
    case 'lift': B(sub, Wd, h, L, '#cbd5e1', 0, 0, 0); B(sub, 0.02, 2.1, L * 0.6, '#64748b', Wd / 2, 0, 0); break;
    case 'pole': C(sub, geoCyl, 0.08, h, 0.08, col, 0, h / 2, 0); break;
    case 'flat': B(sub, Wd, 0.02, L, col, 0, 0, 0, false); break;
    case 'wall': B(sub, Wd, h, L, col, 0, 1.3, 0); break;
    case 'ceiling': B(sub, Wd, 0.3, L, col, 0, 3.4, 0); C(sub, geoCyl, 0.15, 3.2, 0.15, '#64748b', 0, 1.8, 0); break;
    default: B(sub, Wd, h, L, col, 0, 0, 0);
  }
  return g;
}

export function build3d(P, curLi, marks) {
  if (!renderer) return;
  root.traverse((m) => { if (m.material && m.material.map) { m.material.map.dispose(); m.material.dispose(); } });
  root.clear();
  const pb = projectBounds(P) || { x0: 0, y0: 0, x1: P.meta.plotW, y1: P.meta.plotD };
  const gw = Math.max(P.meta.plotW, pb.x1) + 20, gd = Math.max(P.meta.plotD, pb.y1) + 20;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), mat('#a9c99a')); ground.rotation.x = -Math.PI / 2; ground.position.set(gw / 2 - 10, -0.01, gd / 2 - 10); ground.receiveShadow = true; root.add(ground);
  const plot = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(P.meta.plotW, 0.01, P.meta.plotD)), new THREE.LineBasicMaterial({ color: '#567a4a' })); plot.position.set(P.meta.plotW / 2, 0.02, P.meta.plotD / 2); root.add(plot);
  const ext = opt3.levels === 'out', top = ext ? P.levels.length - 1 : curLi, T = 0.15;
  P.levels.forEach((l, li) => {
    if (opt3.levels === 'cur' && li !== curLi) return;
    if (opt3.levels === 'upto' && li > curLi) return;
    const y0 = levelElev(P, li);
    const wallH = !ext && opt3.doll && li === top ? Math.min(1.3, l.h) : l.h;
    const showLab = opt3.labels && !ext && (opt3.levels !== 'upto' || li === top);
    const fp = footprint(P, li);
    // Geschossdecke (Boden des Obergeschosses) über den ganzen Grundriss
    if (li > 0) for (const r of strips(fp)) B(root, r.w + T, 0.25, r.d + T, '#d9d4cc', r.x + r.w / 2, y0 - 0.25, r.y + r.d / 2);
    // Außenwände entlang des übernommenen Grundrisses (Obergeschosse)
    if (li > 0 && l.fp && l.fp.length) {
      for (const e of outline(l.fp)) {
        const at = e.line + e.out * T / 2;
        const ops = l.doors.filter((d) => d.o === e.o && Math.abs((e.o === 'h' ? d.y : d.x) - e.line) < 0.02).map((d) => [(e.o === 'h' ? d.x : d.y) - d.w / 2, (e.o === 'h' ? d.x : d.y) + d.w / 2]).sort((p, q) => p[0] - q[0]);
        let a = e.a;
        const seg = (x0, x1) => { if (x1 - x0 < 0.01) return; const len = x1 - x0 + (x0 === e.a ? T : 0) + (x1 === e.b ? T : 0), mid = (x0 - (x0 === e.a ? T : 0) + x1 + (x1 === e.b ? T : 0)) / 2; if (e.o === 'h') B(root, len, wallH, T, '#e4ded5', mid, y0, at); else B(root, T, wallH, len, '#e4ded5', at, y0, mid); };
        for (const [oa, ob] of ops) { if (ob <= e.a || oa >= e.b) continue; seg(a, Math.max(a, oa)); a = Math.max(a, ob); }
        seg(a, e.b);
      }
    }
    // Dach: Teile des Grundrisses, über denen kein weiteres Geschoss liegt
    if (ext) {
      const above = li < P.levels.length - 1 ? footprint(P, li + 1) : [];
      for (const r of strips(fp, above)) B(root, r.w + 2 * T, 0.3, r.d + 2 * T, '#6b7280', r.x + r.w / 2, y0 + l.h, r.y + r.d / 2);
    }
    for (const r of l.rooms) {
      const out = isOut(r), col = ROOMS[r.type].c, hl = marks && marks.rooms && marks.rooms.includes(r.id);
      B(root, r.w, out ? 0.03 : 0.12, r.d, hl ? '#f59e0b' : col, r.x + r.w / 2, y0 + (out ? 0 : -0.1), r.y + r.d / 2, false);
      if (showLab) root.add(label(roomName(r), r.x + r.w / 2, y0 + (out ? 0.6 : wallH + 0.5), r.y + r.d / 2, Math.min(1.2, Math.max(0.6, Math.sqrt(r.w * r.d) / 6))));
      if (out) continue;
      // Wände leicht nach innen versetzt (keine Überlagerung bei gemeinsamen Wänden)
      const doors = l.doors.filter((d) => doorOnRoom(d, r));
      const edgesL = [
        { o: 'h', at: r.y + T / 2, line: r.y, a: r.x, b: r.x + r.w }, { o: 'h', at: r.y + r.d - T / 2, line: r.y + r.d, a: r.x, b: r.x + r.w },
        { o: 'v', at: r.x + T / 2, line: r.x, a: r.y, b: r.y + r.d }, { o: 'v', at: r.x + r.w - T / 2, line: r.x + r.w, a: r.y, b: r.y + r.d },
      ];
      for (const e of edgesL) {
        const ops = doors.filter((d) => d.o === e.o && Math.abs((e.o === 'h' ? d.y : d.x) - e.line) < 0.02).map((d) => ({ a: (e.o === 'h' ? d.x : d.y) - d.w / 2, b: (e.o === 'h' ? d.x : d.y) + d.w / 2, d })).sort((p, q) => p.a - q.a);
        let s = e.a;
        const seg = (a, b, yb, hh) => { if (b - a < 0.01 || hh <= 0.01) return; const len = b - a, mid = (a + b) / 2; if (e.o === 'h') B(root, len, hh, T, '#ece8e1', mid, y0 + yb, e.at); else B(root, T, hh, len, '#ece8e1', e.at, y0 + yb, mid); };
        for (const op of ops) {
          seg(s, op.a, 0, wallH);
          const oh = OPENINGS[op.d.type];
          if (op.d.type === 'fenster') { seg(op.a, op.b, 0, Math.min(0.9, wallH)); if (wallH > 2.2) seg(op.a, op.b, 2.2, wallH - 2.2); const gl = (e.o === 'h') ? B(root, op.b - op.a, Math.min(1.3, wallH - 0.9), 0.04, '#9cc9e6', (op.a + op.b) / 2, y0 + 0.9, e.at) : B(root, 0.04, Math.min(1.3, wallH - 0.9), op.b - op.a, '#9cc9e6', e.at, y0 + 0.9, (op.a + op.b) / 2); gl.material = new THREE.MeshLambertMaterial({ color: '#9cc9e6', transparent: true, opacity: 0.5 }); }
          else if (wallH > oh.h) seg(op.a, op.b, oh.h, wallH - oh.h);
          if (marks && marks.doors && marks.doors.includes(op.d.id)) { if (e.o === 'h') B(root, op.b - op.a, 0.05, 0.6, '#ef4444', (op.a + op.b) / 2, y0 + 0.02, e.line, false); else B(root, 0.6, 0.05, op.b - op.a, '#ef4444', e.line, y0 + 0.02, (op.a + op.b) / 2, false); }
          s = Math.max(s, op.b);
        }
        seg(s, e.b, 0, wallH);
      }
    }
    for (const o of l.items) {
      const c = ITEMS[o.type]; if (c.s === 'ceiling' && !ext && opt3.doll && li === top) continue;
      const g = buildItem(o); g.position.set(o.x + o.w / 2, y0, o.y + o.d / 2);
      if (marks && marks.items && marks.items.includes(o.id)) B(g, o.w + 0.3, 0.04, o.d + 0.3, '#ef4444', 0, 0.01, 0, false);
      root.add(g);
    }
  });
  if (marks && marks.path && marks.path.pts && marks.path.pts.length > 1) {
    const col = { alarm: '#f97316', unrein: '#9333ea', rein: '#16a34a' }[marks.path.kind] || '#0ea5e9';
    const pts = marks.path.pts.map((p) => new THREE.Vector3(p.x, levelElev(P, p.li) + 0.25, p.y));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(simplify(pts)), Math.min(400, pts.length), 0.12, 6, false), new THREE.MeshBasicMaterial({ color: col }));
    root.add(tube);
  }
  needs = true;
}
function simplify(pts) { const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const a = out[out.length - 1], b = pts[i], c = pts[i + 1]; const d1 = b.clone().sub(a).normalize(), d2 = c.clone().sub(b).normalize(); if (d1.dot(d2) < 0.999) out.push(b); } out.push(pts[pts.length - 1]); return out.length < 2 ? pts : out; }

export function fit3d(P, li = 0) {
  const b = projectBounds(P) || { x0: 0, y0: 0, x1: P.meta.plotW, y1: P.meta.plotD };
  const cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2, s = Math.max(b.x1 - b.x0, b.y1 - b.y0, 10);
  const ty = opt3.levels === 'out' ? 0 : levelElev(P, li);
  controls.target.set(cx, ty, cz); cam.position.set(cx + s * 0.55, ty + s * 0.85, cz + s * 1.05); controls.update(); needs = true;
}
export function snapshot3d(w = 1280, h = 720) {
  if (!renderer) return null;
  const size = new THREE.Vector2(); renderer.getSize(size); const a = cam.aspect;
  renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/jpeg', 0.88);
  renderer.setSize(size.x, size.y, false); cam.aspect = a; cam.updateProjectionMatrix(); needs = true; renderer.render(scene, cam);
  return url;
}
export const has3d = () => !!renderer;
