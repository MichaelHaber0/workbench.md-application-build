import type { PartDef } from '../core/types';
import type { Val } from '../core/expr';
import { fmt } from '../core/units';
type Scr = NonNullable<PartDef['screen']>;
/** Draws a part's own little interface from its widget list. Pictures are original line drawings. */
export function drawScreen(cv: HTMLCanvasElement, s: Scr, v: { e: Val; on: Val }[] | null, p: Record<string, number>, on: boolean) {
  const x = cv.getContext('2d')!, k = cv.width / s.w; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, s.w, s.h); x.fillStyle = on ? s.bg ?? '#0d1417' : '#060708'; x.fillRect(0, 0, s.w, s.h); if (!on || !v) return;
  s.widgets.forEach((w, i) => { const q = v[i]; if (!q || (w.on && !q.on)) return; const W = w.w ?? 40, H = w.h ?? 12, c = w.color ?? '#dfe9ea', e = q.e; x.fillStyle = c; x.strokeStyle = c; x.lineWidth = 1.5; x.textBaseline = 'top'; x.textAlign = w.mid ? 'center' : 'left'; const T = (t: string, X: number, Y: number, z: number, b = false) => { x.font = `${b ? 600 : 400} ${z}px "Segoe UI", "Noto Sans", sans-serif`; x.fillText(t, X, Y); };
    switch (w.t) {
      case 'text': T(w.e ? `${w.label ? w.label + ' ' : ''}${e === null ? '?' : w.dim ? fmt(e, w.dim, undefined, 3) : String(+(+e).toPrecision(3))}` : w.label ?? '', w.x, w.y, w.size ?? 11, !!w.tap); if (w.tap) { x.globalAlpha = 0.35; x.beginPath(); x.roundRect(w.x - 6, w.y - 5, (w.w ?? x.measureText(w.label ?? '').width) + 12, (w.size ?? 11) + 11, 5); x.stroke(); x.globalAlpha = 1; } break;
      case 'bar': x.globalAlpha = 0.25; x.fillRect(w.x, w.y, W, H); x.globalAlpha = 1; if (e !== null) x.fillRect(w.x, w.y, W * Math.max(0, Math.min(1, e)), H); if (w.label) { x.fillStyle = '#9fb0b5'; T(w.label, w.x, w.y - 13, 9); } break;
      case 'fill': x.fillRect(w.x, w.y, W, H); break; case 'dot': x.beginPath(); x.arc(w.x, w.y, (w.size ?? 8) / 2, 0, 7); if (e) x.fill(); else x.stroke(); if (w.label) T(w.label, w.x + (w.size ?? 8), w.y - 5, 9); break;
      case 'digits': { const t = e === null ? '--' : String(Math.round(e)); x.font = `600 ${w.size ?? 28}px Consolas, "DejaVu Sans Mono", monospace`; x.fillText(t, w.x, w.y); break; }
      case 'arrow': if (e !== null) { x.save(); x.translate(w.x + W / 2, w.y + H / 2); x.rotate(-e); x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(-W / 3, -H / 3); x.lineTo(-W / 5, 0); x.lineTo(-W / 3, H / 3); x.closePath(); x.fill(); x.restore(); } break;
      case 'graph': { x.globalAlpha = 0.4; x.strokeRect(w.x, w.y, W, H); x.globalAlpha = 1; const y = Number(w.label && w.label in p ? p[w.label] : 0); if (e !== null) { x.beginPath(); x.arc(w.x + W / 2 + Math.max(-W / 2, Math.min(W / 2, e * 40)), w.y + H / 2 - y * 40, 3, 0, 7); x.fill(); } break; }
      case 'scene': scene(x, w.x, w.y, W, H, e); break;
    } });
}
/** The camera test scene: hills, a sun and a house. The value sets how sharp it is. */
function scene(x: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, e: Val) { x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); const blur = e === null ? 0 : Math.max(0, 1 - e) * 9; if (blur > 0.4) x.filter = `blur(${blur.toFixed(1)}px)`; const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#7fb2c9'); g.addColorStop(0.65, '#e6d9b8'); x.fillStyle = g; x.fillRect(X - 9, Y - 9, W + 18, H + 18); x.fillStyle = '#f7ecc8'; x.beginPath(); x.arc(X + W * 0.72, Y + H * 0.28, H * 0.08, 0, 7); x.fill(); const hill = (c: string, y: number, a: number, f: number) => { x.fillStyle = c; x.beginPath(); x.moveTo(X, Y + H); for (let i = 0; i <= 24; i++) x.lineTo(X + (W * i) / 24, Y + H * (y - a * Math.sin((i / 24) * f + f))); x.lineTo(X + W, Y + H); x.fill(); }; hill('#6b8b86', 0.58, 0.07, 6); hill('#4c6b58', 0.7, 0.06, 4.2); hill('#35503d', 0.84, 0.04, 5); x.fillStyle = '#c9a07a'; x.fillRect(X + W * 0.24, Y + H * 0.6, W * 0.13, H * 0.13); x.fillStyle = '#7c3f33'; x.beginPath(); x.moveTo(X + W * 0.22, Y + H * 0.6); x.lineTo(X + W * 0.305, Y + H * 0.51); x.lineTo(X + W * 0.39, Y + H * 0.6); x.fill(); x.restore(); }
