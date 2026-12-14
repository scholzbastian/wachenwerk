// 2D-Grundriss (Canvas) – Zeichnen; auch für Präsentation und Druck verwendet
import { ROOMS, ITEMS, OPENINGS } from './data.js';
import { isOut, roomName, area, outline } from './model.js';

const PATHCOL = { alarm: '#f97316', unrein: '#9333ea', rein: '#16a34a' };

export function drawPlan(ctx, P, li, v, o = {}) {
  const { width: W, height: H } = o.size;
  const X = (x) => v.ox + x * v.s, Y = (y) => v.oy + y * v.s, s = v.s;
  ctx.fillStyle = '#eef2f5'; ctx.fillRect(0, 0, W, H);
  // Grundstück und Raster
  ctx.fillStyle = '#f8faf7'; ctx.fillRect(X(0), Y(0), P.meta.plotW * s, P.meta.plotD * s);
  if (o.grid !== false && s > 6) {
    const step = s >= 18 ? 1 : 5;
    ctx.lineWidth = 1;
    for (let x = 0; x <= P.meta.plotW; x += step) { ctx.strokeStyle = x % 5 === 0 ? '#d6dde4' : '#e8edf1'; ctx.beginPath(); ctx.moveTo(X(x), Y(0)); ctx.lineTo(X(x), Y(P.meta.plotD)); ctx.stroke(); }
    for (let y = 0; y <= P.meta.plotD; y += step) { ctx.strokeStyle = y % 5 === 0 ? '#d6dde4' : '#e8edf1'; ctx.beginPath(); ctx.moveTo(X(0), Y(y)); ctx.lineTo(X(P.meta.plotW), Y(y)); ctx.stroke(); }
  }
  ctx.setLineDash([8, 6]); ctx.strokeStyle = '#6b8f5e'; ctx.lineWidth = 2; ctx.strokeRect(X(0), Y(0), P.meta.plotW * s, P.meta.plotD * s); ctx.setLineDash([]);
  // Unterlage: Geschoss darunter
  if (o.underlay && li > 0) {
    ctx.globalAlpha = 0.28; const l0 = P.levels[li - 1];
    for (const r of l0.rooms) if (!isOut(r)) { ctx.fillStyle = '#94a3b8'; ctx.fillRect(X(r.x), Y(r.y), r.w * s, r.d * s); }
    for (const it of l0.items) if ((ITEMS[it.type].t || []).includes('vertikal')) { ctx.fillStyle = '#0f766e'; ctx.fillRect(X(it.x), Y(it.y), it.w * s, it.d * s); }
    ctx.globalAlpha = 1;
  }
  const L = P.levels[li], mk = o.marks || {};
  // Übernommener Grundriss (Obergeschoss): Geschossfläche und Außenwand
  if (li > 0 && L.fp && L.fp.length) {
    ctx.fillStyle = '#ece8e1'; for (const r of L.fp) ctx.fillRect(X(r.x), Y(r.y), r.w * s, r.d * s);
    ctx.strokeStyle = '#57534e'; ctx.lineWidth = Math.max(3, 0.3 * s); ctx.lineCap = 'square';
    for (const e of outline(L.fp)) { ctx.beginPath(); if (e.o === 'h') { ctx.moveTo(X(e.a), Y(e.line)); ctx.lineTo(X(e.b), Y(e.line)); } else { ctx.moveTo(X(e.line), Y(e.a)); ctx.lineTo(X(e.line), Y(e.b)); } ctx.stroke(); }
    ctx.lineCap = 'butt';
  }
  // Außenflächen zuerst, dann Innenräume
  const rooms = [...L.rooms.filter(isOut), ...L.rooms.filter((r) => !isOut(r))];
  for (const r of rooms) {
    const c = ROOMS[r.type]; ctx.fillStyle = c.c; ctx.fillRect(X(r.x), Y(r.y), r.w * s, r.d * s);
    if (isOut(r)) { ctx.strokeStyle = '#9aa5a0'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.strokeRect(X(r.x), Y(r.y), r.w * s, r.d * s); ctx.setLineDash([]); }
  }
  // Wände
  const wt = Math.max(2, 0.2 * s);
  ctx.strokeStyle = '#2f3b4a'; ctx.lineWidth = wt; ctx.lineJoin = 'miter';
  for (const r of L.rooms) if (!isOut(r)) ctx.strokeRect(X(r.x), Y(r.y), r.w * s, r.d * s);
  // Öffnungen
  for (const d of L.doors) {
    const op = OPENINGS[d.type], hl = (mk.doors || []).includes(d.id), half = d.w / 2;
    const a = d.o === 'h' ? [X(d.x - half), Y(d.y)] : [X(d.x), Y(d.y - half)], len = d.w * s;
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = wt + 1; ctx.beginPath();
    if (d.o === 'h') { ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + len, a[1]); } else { ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0], a[1] + len); } ctx.stroke();
    ctx.strokeStyle = hl ? '#dc2626' : d.type === 'fenster' ? '#38a3d8' : '#334155'; ctx.lineWidth = hl ? 3 : 1.5;
    if (d.type === 'fenster') { ctx.beginPath(); if (d.o === 'h') { ctx.moveTo(a[0], a[1] - 2); ctx.lineTo(a[0] + len, a[1] - 2); ctx.moveTo(a[0], a[1] + 2); ctx.lineTo(a[0] + len, a[1] + 2); } else { ctx.moveTo(a[0] - 2, a[1]); ctx.lineTo(a[0] - 2, a[1] + len); ctx.moveTo(a[0] + 2, a[1]); ctx.lineTo(a[0] + 2, a[1] + len); } ctx.stroke(); }
    else if (d.type === 'tor') { ctx.setLineDash([6, 4]); ctx.beginPath(); if (d.o === 'h') { ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + len, a[1]); } else { ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0], a[1] + len); } ctx.stroke(); ctx.setLineDash([]); }
    else { // Türflügel als Viertelkreis
      const leaves = d.type === 'doppeltuer' ? 2 : 1, lw = len / leaves;
      for (let k = 0; k < leaves; k++) {
        ctx.beginPath();
        if (d.o === 'h') { const hx = k === 0 ? a[0] : a[0] + len, sgn = k === 0 ? 1 : -1; ctx.moveTo(hx, a[1]); ctx.lineTo(hx, a[1] + lw); ctx.arc(hx, a[1], lw, Math.PI / 2, sgn > 0 ? 0 : Math.PI, sgn > 0); }
        else { const hy = k === 0 ? a[1] : a[1] + len, sgn = k === 0 ? 1 : -1; ctx.moveTo(a[0], hy); ctx.lineTo(a[0] + lw, hy); ctx.arc(a[0], hy, lw, 0, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, sgn < 0); }
        ctx.stroke();
      }
    }
    if (o.sel === d) { ctx.strokeStyle = '#0b7a75'; ctx.lineWidth = 3; ctx.strokeRect(a[0] - 6, a[1] - 6, (d.o === 'h' ? len : 0) + 12, (d.o === 'v' ? len : 0) + 12); }
  }
  // Objekte
  for (const it of L.items) drawItem(ctx, it, X, Y, s, o.sel === it, (mk.items || []).includes(it.id));
  // Raumbeschriftung
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const r of L.rooms) {
    if (r.w * s < 34 || r.d * s < 22) continue;
    const fs = Math.max(10, Math.min(15, s * 0.55)); ctx.font = `600 ${fs}px -apple-system, system-ui, sans-serif`;
    const name = fitText(ctx, roomName(r), r.w * s - 8), cx = X(r.x + r.w / 2), cy = Y(r.y + r.d / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; const tw = ctx.measureText(name).width; ctx.fillRect(cx - tw / 2 - 4, cy - fs, tw + 8, fs * 2 + 4);
    ctx.fillStyle = '#0f172a'; ctx.fillText(name, cx, cy - fs * 0.35);
    ctx.font = `${fs - 2}px -apple-system, system-ui, sans-serif`; ctx.fillStyle = '#334155'; ctx.fillText(`${fmt(area(r))} m²`, cx, cy + fs * 0.65);
  }
  // Markierungen
  for (const r of L.rooms) if ((mk.rooms || []).includes(r.id)) { ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4; ctx.setLineDash([10, 6]); ctx.strokeRect(X(r.x) + 3, Y(r.y) + 3, r.w * s - 6, r.d * s - 6); ctx.setLineDash([]); }
  const paths = o.paths || (mk.path ? [mk.path] : []);
  for (const p of paths) drawPath(ctx, p, li, X, Y);
  // Auswahl
  if (o.sel && o.sel.type && ROOMS[o.sel.type] && L.rooms.includes(o.sel)) {
    const r = o.sel; ctx.strokeStyle = '#0b7a75'; ctx.lineWidth = 3; ctx.strokeRect(X(r.x), Y(r.y), r.w * s, r.d * s);
    if (!o.locked) for (const [hx, hy] of handles(r)) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#0b7a75'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(hx), Y(hy), 9, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#0b7a75'; ctx.font = '600 12px -apple-system, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${fmt(r.w)} m`, X(r.x + r.w / 2), Y(r.y) - 12); ctx.save(); ctx.translate(X(r.x) - 12, Y(r.y + r.d / 2)); ctx.rotate(-Math.PI / 2); ctx.fillText(`${fmt(r.d)} m`, 0, 0); ctx.restore();
  }
  if (o.draft) { const d = o.draft; ctx.setLineDash([6, 4]); ctx.strokeStyle = '#0b7a75'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(11,122,117,0.12)'; ctx.fillRect(X(d.x), Y(d.y), d.w * s, d.d * s); ctx.strokeRect(X(d.x), Y(d.y), d.w * s, d.d * s); ctx.setLineDash([]); ctx.fillStyle = '#0b7a75'; ctx.font = '600 13px -apple-system, system-ui, sans-serif'; ctx.fillText(`${fmt(d.w)} × ${fmt(d.d)} m`, X(d.x + d.w / 2), Y(d.y + d.d / 2)); }
  // Maßstab
  if (o.scale !== false) { const m = s >= 18 ? 5 : 10; ctx.fillStyle = '#0f172a'; ctx.fillRect(14, H - 22, m * s, 4); ctx.font = '12px -apple-system, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`${m} m`, 14, H - 32); }
}
export const handles = (r) => [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.d], [r.x + r.w, r.y + r.d]];
export const fmt = (v) => (Math.round(v * 100) / 100).toLocaleString('de-DE');
function fitText(ctx, t, w) { if (ctx.measureText(t).width <= w) return t; while (t.length > 3 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
function drawPath(ctx, p, li, X, Y) {
  const pts = p.pts.filter((q) => q.li === li); if (pts.length < 2) return;
  ctx.strokeStyle = PATHCOL[p.kind] || '#0ea5e9'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.moveTo(X(pts[0].x), Y(pts[0].y)); for (const q of pts) ctx.lineTo(X(q.x), Y(q.y)); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(X(pts[0].x), Y(pts[0].y), 6, 0, 7); ctx.fill();
  const e = pts[pts.length - 1]; ctx.beginPath(); ctx.arc(X(e.x), Y(e.y), 6, 0, 7); ctx.fill();
}
function drawItem(ctx, it, X, Y, s, sel, hl) {
  const c = ITEMS[it.type], x = X(it.x), y = Y(it.y), w = it.w * s, h = it.d * s, long = it.d >= it.w;
  ctx.fillStyle = c.c; ctx.strokeStyle = sel ? '#0b7a75' : hl ? '#dc2626' : '#475569'; ctx.lineWidth = sel || hl ? 3 : 1;
  if (c.s === 'flat') ctx.globalAlpha = 0.6;
  ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.globalAlpha = 1;
  if (c.s === 'vehicle' || c.s === 'car') { // Kabine + Streifen
    ctx.fillStyle = c.s === 'vehicle' ? '#d62828' : it.type === 'nef' ? '#e8590c' : '#4b5563';
    if (long) { ctx.fillRect(x, y + h * 0.3, w, Math.max(2, h * 0.04)); ctx.fillStyle = '#7fa9c4'; ctx.fillRect(x + w * 0.1, y + 2, w * 0.8, h * 0.06); }
    else { ctx.fillRect(x + w * 0.3, y, Math.max(2, w * 0.04), h); ctx.fillStyle = '#7fa9c4'; ctx.fillRect(x + 2, y + h * 0.1, w * 0.06, h * 0.8); }
  } else if (c.s === 'bed') { ctx.fillStyle = '#fff'; if (long) ctx.fillRect(x + w * 0.1, y + 3, w * 0.8, h * 0.18); else ctx.fillRect(x + 3, y + h * 0.1, w * 0.18, h * 0.8); }
  else if (c.s === 'stairs') { ctx.strokeStyle = '#6b6457'; ctx.lineWidth = 1; const n = 10; for (let k = 1; k < n; k++) { ctx.beginPath(); if (long) { ctx.moveTo(x, y + k * h / n); ctx.lineTo(x + w, y + k * h / n); } else { ctx.moveTo(x + k * w / n, y); ctx.lineTo(x + k * w / n, y + h); } ctx.stroke(); } }
  else if (c.s === 'lift') { ctx.strokeStyle = '#475569'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.stroke(); }
  if (w > 40 && h > 16) { ctx.fillStyle = c.s === 'vehicle' || c.s === 'car' || ['#f5f5f5', '#ffffff', '#f0f0f0'].includes(c.c) ? '#0f172a' : luminance(c.c) < 0.45 ? '#fff' : '#0f172a'; ctx.font = `600 ${Math.max(9, Math.min(13, s * 0.4))}px -apple-system, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(fitText(ctx, shortName(c.n), w - 4), x + w / 2, y + h / 2 + (long && c.s === 'vehicle' ? h * 0.12 : 0)); }
}
const shortName = (n) => n.replace(/\s*\(.*\)/, '');
function luminance(hex) { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
