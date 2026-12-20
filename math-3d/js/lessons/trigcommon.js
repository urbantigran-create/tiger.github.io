// Общие помощники для тригонометрических уроков: единичная окружность, оси, графики.
// Единица измерения: радиус окружности U мировых единиц = 1 ед. (sin, cos, tg — безразмерные).
import * as THREE from 'three';
import { tube, polyline, label, put } from '../helpers.js';

export const TAU = Math.PI * 2;
export const CX = -4.5;   // центр «основной» окружности
export const U = 2.5;     // радиус окружности в мировых единицах
export const GX0 = -0.5;  // начало графика sin: x = GX0 + θ

export const P2 = (x, y, z = 0) => new THREE.Vector3(x, y, z);
export const normAngle = (a) => ((a % TAU) + TAU) % TAU;
export const sgn = (v) => (Math.abs(v) < 1e-9 ? '0' : v > 0 ? '+' : '−');

// Точка окружности с центром (cx, cy) радиуса r при угле th.
export function circleXY(th, cx = CX, cy = 0, r = U) {
  return [cx + r * Math.cos(th), cy + r * Math.sin(th)];
}

export function ring(group, cx = CX, cy = 0, r = U, color = 0x58708f, width = 0.025) {
  const pts = [];
  for (let i = 0; i <= 180; i++) {
    const t = (i / 180) * TAU;
    pts.push(P2(cx + r * Math.cos(t), cy + r * Math.sin(t)));
  }
  put(group, tube(pts, color, width));
}

export function axesThrough(group, cx = CX, cy = 0, half = U + 1.3) {
  put(group, polyline([P2(cx - half, cy), P2(cx + half, cy)], 0x8b98a8));
  put(group, polyline([P2(cx, cy - half), P2(cx, cy + half)], 0x8b98a8));
  put(group, label('x', P2(cx + half + 0.2, cy - 0.35), { size: 0.45, color: '#ff6b6b' }));
  put(group, label('y', P2(cx + 0.35, cy + half + 0.2), { size: 0.45, color: '#6bff8a' }));
  put(group, label('0', P2(cx - 0.35, cy - 0.35), { size: 0.4, color: '#8b98a8' }));
}

// График f(x) (в единицах) на [x0, x1] как набор трубок. Разрывы (|f| > maxAbs
// или скачок больше breakJump) разбивают кривую — так рисуются асимптоты tg и ctg.
export function graphTubes(group, fn, x0, x1, n, opts = {}) {
  const {
    color = 0x4cc9f0, width = 0.035, maxAbs = 3.5, yScale = U, xOffset = 0, breakJump = 1.5,
  } = opts;
  let seg = [];
  let prev = null;
  const flush = () => {
    if (seg.length > 1) put(group, tube(seg, color, width));
    seg = [];
  };
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = fn(x);
    if (!Number.isFinite(y) || Math.abs(y) > maxAbs) {
      flush();
      prev = null;
      continue;
    }
    if (prev !== null && Math.abs(y - prev) > breakJump) flush();
    seg.push(P2(xOffset + x, yScale * y));
    prev = y;
  }
  flush();
}

// Знаки значений для четверти: cos и sin.
export function quadrantText(th) {
  const t = normAngle(th);
  const eps = 1e-9;
  if (Math.abs(t) < eps || Math.abs(t - Math.PI / 2) < eps || Math.abs(t - Math.PI) < eps || Math.abs(t - 1.5 * Math.PI) < eps) {
    return 'угол на осях';
  }
  const q = t < Math.PI / 2 ? 'I' : t < Math.PI ? 'II' : t < 1.5 * Math.PI ? 'III' : 'IV';
  return `${q} четверть`;
}
