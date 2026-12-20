import * as THREE from 'three';
import { rod, marker, label, put, clear, polygon2d, polyline } from '../helpers.js';
import { fmt } from '../mathutil.js';
import {
  CX, U, TAU, P2, normAngle, circleXY, ring, axesThrough, graphTubes,
} from './trigcommon.js';

const FORMULAS = {
  pyth: { tex: '\\sin^2\\theta + \\cos^2\\theta = 1', name: 'Основное тождество' },
  tan: { tex: '\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}', name: 'Тангенс через синус и косинус' },
  double: { tex: '\\sin 2\\theta = 2\\sin\\theta\\cos\\theta', name: 'Синус двойного угла' },
  sum: { tex: '\\sin(\\alpha+\\beta) = \\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta', name: 'Синус суммы' },
};

// Квадрат, построенный на отрезке AB наружу от точки C (чтобы не накрывал треугольник).
function squareOn(A, B, C) {
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  let nx = -dy / len * len;
  let ny = dx / len * len;
  const mx = (A.x + B.x) / 2;
  const my = (A.y + B.y) / 2;
  if ((C.x - mx) * nx + (C.y - my) * ny > 0) { nx = -nx; ny = -ny; }
  return [[A.x, A.y], [B.x, B.y], [B.x + nx, B.y + ny], [A.x + nx, A.y + ny]];
}

const centroid = (pts) => {
  const x = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const y = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return P2(x, y, 0.1);
};

export default {
  id: 'trigIdentities',
  title: 'Тригонометрические тождества',
  section: 'Тригонометрия',
  latex: (p) => FORMULAS[p.mode].tex,
  intro: 'Тождество — равенство, верное при любом угле. Выберите тождество: треугольник на окружности показывает основное тождество через площади квадратов, подобные треугольники — tg θ = sin θ / cos θ, а графики двойного угла и суммы совпадают точка в точку.',
  view: { pos: [-1.5, 0, 21], target: [-1.5, 0, 0] },
  controls: [
    {
      type: 'select', key: 'mode', label: 'Тождество', value: 'pyth',
      options: [
        { value: 'pyth', label: 'sin²θ + cos²θ = 1' },
        { value: 'tan', label: 'tg θ = sin θ / cos θ' },
        { value: 'double', label: 'sin 2θ = 2 sin θ cos θ' },
        { value: 'sum', label: 'sin(α + β)' },
      ],
    },
    { type: 'slider', key: 'angle', label: 'Угол θ (α), градусы', min: 0, max: 360, step: 1, value: 40 },
    { type: 'slider', key: 'beta', label: 'Угол β, градусы (для суммы)', min: 0, max: 360, step: 1, value: 30 },
  ],
  quiz: {
    q: 'Чему равно sin²θ + cos²θ при любом θ?',
    options: ['0', '1', '2', 'зависит от θ'],
    answer: 1,
    explain: 'Это основное тригонометрическое тождество: по теореме Пифагора в треугольнике с гипотенузой 1.',
  },

  build(p, { root }) {
    const g = new THREE.Group();
    root.add(g);
    const staticG = new THREE.Group();
    const dyn = new THREE.Group();
    g.add(staticG, dyn);

    const th = (p.angle * Math.PI) / 180;
    const beta = (p.beta * Math.PI) / 180;
    const s = Math.sin(th);
    const c = Math.cos(th);
    let html = '';

    if (p.mode === 'double' || p.mode === 'sum') {
      // Графики справа, окружность слева.
      ring(staticG);
      axesThrough(staticG);
    }

    if (p.mode === 'pyth') {
      ring(staticG);
      axesThrough(staticG);
      const O = P2(CX, 0);
      const Px = P2(CX + U * c, 0);
      const Pp = P2(CX + U * c, U * s);
      const tri = [[O.x, O.y], [Px.x, Px.y], [Pp.x, Pp.y]];
      put(dyn, polygon2d(tri, 0xffffff, 0.15, 0.01));
      const sqs = [
        [squareOn(O, Px, Pp), 0xff9f43, `cos²θ = ${fmt(c * c, 3)}`],
        [squareOn(Px, Pp, O), 0x4cc9f0, `sin²θ = ${fmt(s * s, 3)}`],
        [squareOn(O, Pp, Px), 0xb388ff, `1`],
      ];
      for (const [pts, color, text] of sqs) {
        if (!pts) continue;
        put(dyn, polygon2d(pts, color, 0.45));
        put(dyn, label(text, centroid(pts), { size: 0.5, color: '#ffffff' }));
      }
      put(dyn, polyline([...tri, tri[0]].map(([x, y]) => P2(x, y, 0.03)), 0xffffff));
      put(dyn, rod(O, P2(CX + U * c, U * s), 0.03, 0xffffff));
      put(dyn, marker(Pp, 0xffd166, 0.13));
      html = `Площадь квадрата на радиусе = 1: <b>1</b><br>` +
        `cos²θ + sin²θ = ${fmt(c * c, 3)} + ${fmt(s * s, 3)} = <b>${fmt(c * c + s * s, 6)}</b> <span class="ok">✓</span><br>` +
        `<span style="color:#8b98a8">Квадраты на катетах, сумма которых равна квадрату на гипотенузе (r = 1).</span>`;
    }

    if (p.mode === 'tan') {
      ring(staticG);
      axesThrough(staticG);
      const O = P2(CX, 0);
      const Px = P2(CX + U * c, 0);
      const Pp = P2(CX + U * c, U * s);
      const B = P2(CX + U, 0);
      const tanV = Math.abs(c) < 1e-9 ? NaN : s / c;
      put(dyn, polyline([P2(CX + U, -2 * U, 0.02), P2(CX + U, 2 * U, 0.02)], 0x3a4a5e));
      put(dyn, polygon2d([[O.x, O.y], [Px.x, Px.y], [Pp.x, Pp.y]], 0xffffff, 0.15, 0.01));
      put(dyn, rod(O, Pp, 0.03, 0xffffff));
      if (Number.isFinite(tanV) && Math.abs(tanV) <= 4) {
        const T = P2(CX + U, U * tanV);
        put(dyn, polygon2d([[O.x, O.y], [B.x, B.y], [T.x, T.y]], 0xff9f43, 0.25, 0.01));
        put(dyn, rod(O, T, 0.03, 0xff9f43));
        put(dyn, marker(T, 0xff9f43, 0.11));
        put(dyn, label(`tg θ = ${fmt(tanV, 3)}`, P2(T.x + 0.8, T.y), { size: 0.45, color: '#ff9f43' }));
      }
      put(dyn, marker(Pp, 0xffd166, 0.13));
      put(dyn, label('sin θ / cos θ', P2(CX + U * c / 2, -0.5), { size: 0.4, color: '#ffffff' }));
      const ratio = Number.isFinite(tanV) ? fmt(s / c, 4) : 'не определён (cos θ = 0)';
      html = `sin θ = ${fmt(s, 3)}, cos θ = ${fmt(c, 3)}<br>` +
        `tg θ = sin θ / cos θ = <b>${ratio}</b><br>` +
        `<span style="color:#8b98a8">Оранжевый треугольник подобен маленькому: отношение катетов одинаково.</span>`;
    }

    if (p.mode === 'double') {
      const x0 = 0;
      const x1 = TAU;
      graphTubes(staticG, (x) => Math.sin(2 * x), x0, x1, 300, { color: 0x4cc9f0, width: 0.035, xOffset: 0, maxAbs: 4 });
      graphTubes(staticG, (x) => 2 * Math.sin(x) * Math.cos(x), x0, x1, 300, { color: 0xff9f43, width: 0.06, xOffset: 0, maxAbs: 4 });
      put(staticG, polyline([P2(-0.3, 0), P2(TAU + 0.3, 0)], 0x8b98a8));
      put(staticG, label('θ', P2(TAU + 0.5, -0.4), { size: 0.45, color: '#8b98a8' }));
      put(staticG, label('sin 2θ', P2(TAU - 0.8, U + 0.4), { size: 0.45, color: '#4cc9f0' }));
      put(staticG, label('2 sinθ cosθ', P2(TAU - 0.8, -U - 0.4), { size: 0.45, color: '#ff9f43' }));
      const t = th;
      put(dyn, marker(P2(t, U * Math.sin(2 * t)), 0x4cc9f0, 0.13));
      const [px, py] = circleXY(th);
      put(dyn, rod(P2(CX, 0), P2(px, py), 0.03, 0xffffff));
      put(dyn, marker(P2(px, py), 0xffd166, 0.12));
      const a = Math.sin(2 * th);
      const b = 2 * s * c;
      html = `θ = ${fmt(p.angle, 0)}°<br>` +
        `sin 2θ = <b>${fmt(a, 4)}</b><br>` +
        `2 sin θ cos θ = <b>${fmt(b, 4)}</b> ${Math.abs(a - b) < 1e-9 ? '<span class="ok">✓ совпадает</span>' : ''}<br>` +
        `<span style="color:#8b98a8">Графики накладываются: оранжевая линия толще, но это одна кривая.</span>`;
    }

    if (p.mode === 'sum') {
      ring(staticG);
      axesThrough(staticG);
      const O = P2(CX, 0);
      const ray = (ang, color, w = 0.04) => {
        const [x, y] = circleXY(ang);
        put(dyn, rod(O, P2(x, y), w, color));
        put(dyn, marker(P2(x, y), color, 0.1));
        return P2(x, y);
      };
      ray(th, 0xffffff);
      ray(beta, 0x8b98a8);
      const sumA = th + beta;
      const Ps = ray(sumA, 0xffd166, 0.05);
      put(dyn, rod(P2(Ps.x, 0), Ps, 0.03, 0x6bff8a));
      put(dyn, label('α+β', P2(Ps.x * 1.25, Ps.y * 1.25), { size: 0.45, color: '#ffd166' }));
      const lhs = Math.sin(sumA);
      const rhs = Math.sin(th) * Math.cos(beta) + Math.cos(th) * Math.sin(beta);
      html = `α = ${fmt(p.angle, 0)}°, β = ${fmt(p.beta, 0)}°, α + β = ${fmt(normAngle(sumA) * 180 / Math.PI, 0)}°<br>` +
        `sin(α+β) = <b>${fmt(lhs, 4)}</b><br>` +
        `sin α cos β + cos α sin β = <b>${fmt(rhs, 4)}</b> ${Math.abs(lhs - rhs) < 1e-9 ? '<span class="ok">✓</span>' : ''}`;
    }

    return { html };
  },
};
