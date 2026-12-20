import * as THREE from 'three';
import { rod, marker, label, put, clear, polyline } from '../helpers.js';
import { fmt } from '../mathutil.js';
import {
  TAU, U, P2, normAngle, circleXY, ring, axesThrough, graphTubes, quadrantText,
} from './trigcommon.js';

const CX_CIRCLE = -11; // окружность слева, график справа
const FUNCS = {
  sin: { tex: '\\sin', f: Math.sin, period: TAU, name: 'sin' },
  cos: { tex: '\\cos', f: Math.cos, period: TAU, name: 'cos' },
  tan: { tex: '\\tan', f: Math.tan, period: Math.PI, name: 'tg' },
  cot: {
    tex: '\\cot', f: (x) => { const t = Math.tan(x); return Math.abs(t) < 1e-12 ? Infinity : 1 / t; },
    period: Math.PI, name: 'ctg',
  },
};

const sgnTex = (v) => (v < 0 ? '-' : '+');

export default {
  id: 'trigGraphs',
  title: 'Графики тригонометрических функций',
  section: 'Тригонометрия',
  latex: (p) => {
    const F = FUNCS[p.fn];
    const phi = p.phi === 0 ? '' : ` ${sgnTex(p.phi)} ${fmt(Math.abs(p.phi), 2)}`;
    const D = p.D === 0 ? '' : ` ${sgnTex(p.D)} ${fmt(Math.abs(p.D), 1)}`;
    return `y = ${fmt(p.A, 1)}\\,${F.tex}\\left(${fmt(p.w, 2)}\\,x${phi}\\right)${D}`;
  },
  intro: 'Синусоида и тангенс — это движение точки по окружности, развёрнутое во времени. Амплитуда A растягивает график, ω сжимает период, φ сдвигает по x, D поднимает или опускает. Точка на графике связана с точкой на окружности: угол θ = ωx + φ.',
  view: { pos: [-3, 1, 33], target: [-3, 0, 0] },
  controls: [
    {
      type: 'select', key: 'fn', label: 'Функция', value: 'sin',
      options: [
        { value: 'sin', label: 'sin' },
        { value: 'cos', label: 'cos' },
        { value: 'tan', label: 'tg' },
        { value: 'cot', label: 'ctg' },
      ],
    },
    { type: 'slider', key: 'A', label: 'Амплитуда A', min: 0.2, max: 2, step: 0.1, value: 1 },
    { type: 'slider', key: 'w', label: 'Частота ω (период 2π/ω)', min: 0.5, max: 3, step: 0.25, value: 1 },
    { type: 'slider', key: 'phi', label: 'Фаза φ, рад', min: -3.14, max: 3.14, step: 0.05, value: 0 },
    { type: 'slider', key: 'D', label: 'Сдвиг по вертикали D', min: -2, max: 2, step: 0.1, value: 0 },
    { type: 'slider', key: 'xm', label: 'Точка на графике x', min: -TAU, max: TAU, step: 0.05, value: 0 },
    { type: 'toggle', key: 'base', label: 'Показать sin x для сравнения', value: false },
    { type: 'toggle', key: 'anim', label: 'Анимация: точка едет по графику', value: false },
  ],
  quiz: {
    q: 'Чему равен период функции y = sin(2x)?',
    options: ['2π', 'π', 'π/2', '4π'],
    answer: 1,
    explain: 'Период sin(ωx) равен 2π/ω = 2π/2 = π.',
  },

  build(p, { root }) {
    const F = FUNCS[p.fn] || FUNCS.sin;
    const g = new THREE.Group();
    root.add(g);
    const staticG = new THREE.Group();
    const dyn = new THREE.Group();
    g.add(staticG, dyn);

    // Оси и окружность слева.
    ring(staticG, CX_CIRCLE, 0, U);
    axesThrough(staticG, CX_CIRCLE, 0, U + 1.2);
    // Оси графика.
    put(staticG, polyline([P2(-TAU - 0.4, 0), P2(TAU + 0.4, 0)], 0x8b98a8));
    put(staticG, polyline([P2(0, -3.5 * U), P2(0, 3.5 * U)], 0x3a4a5e));
    for (const k of [-2, -1, 1, 2]) {
      put(staticG, label(`${k}π`, P2(k * Math.PI, -0.5, 0), { size: 0.4, color: '#8b98a8' }));
    }

    if (p.base && p.fn !== 'sin') graphTubes(staticG, Math.sin, -TAU, TAU, 400, { color: 0x3a4a5e, width: 0.015 });
    if (p.base && p.fn === 'sin') graphTubes(staticG, (x) => Math.cos(x), -TAU, TAU, 400, { color: 0x3a4a5e, width: 0.015 });

    const A = p.A;
    const D = p.D;
    const phi = p.phi;
    const w = p.w;
    const y = (x) => A * F.f(w * x + phi) + D;
    graphTubes(staticG, y, -TAU, TAU, 700, { color: 0xffb703, width: 0.04, maxAbs: 3.2 });

    const draw = (x) => {
      clear(dyn);
      const th = w * x + phi;
      const yv = y(x);
      const [cx, cy] = circleXY(th, CX_CIRCLE, 0, U);
      const Pc = P2(cx, cy);
      put(dyn, rod(P2(CX_CIRCLE, 0), Pc, 0.03, 0xffffff));
      put(dyn, rod(Pc, P2(cx, 0), 0.03, 0x3a4a5e));
      put(dyn, marker(Pc, 0xffd166, 0.13));
      // В точке разрыва (ctg при x = 0) значения нет — точку на графике не рисуем.
      if (Number.isFinite(yv) && Math.abs(yv) <= 3.5) {
        const Gp = P2(x, U * yv);
        put(dyn, rod(Pc, Gp, 0.015, 0xffd166));
        put(dyn, marker(Gp, 0xffb703, 0.12));
      }
      put(dyn, label('θ = ωx+φ', P2(CX_CIRCLE + 0.2, -U - 0.6), { size: 0.4, color: '#ffd166' }));
    };

    // Текущая x: из ползунка или из анимации.
    const wrap = (t) => {
      const span = 2 * TAU;
      return ((((TAU + t * 1.2) % span) + span) % span) - TAU;
    };
    draw(p.xm);

    const period = F.period / w;
    const extra = p.fn === 'tan' || p.fn === 'cot'
      ? `Асимптоты — там, где функция стремится к ∞ (разрывы).`
      : `Максимум ${fmt(A + D, 2)}, минимум ${fmt(-A + D, 2)}, амплитуда ${fmt(A, 2)}.`;
    const html = (x) => {
      const th = w * x + phi;
      const yv = y(x);
      const out = Number.isFinite(yv) ? fmt(yv, 3) : '∞';
      return `y(${fmt(x, 2)}) = <b>${out}</b>, θ = ωx + φ = ${fmt(normAngle(th), 2)} рад<br>` +
        `Период T = ${fmt(period, 3)} (${fmt(period / Math.PI, 2)}π)<br>` +
        `Сдвиг фазы по x: ${fmt((-phi / w) || 0, 3)}<br>` +
        `<span style="color:#8b98a8">${extra} · ${quadrantText(th)}</span>`;
    };

    return {
      html: html(p.xm),
      update: (t) => {
        if (!p.anim) return undefined;
        const x = wrap(t);
        draw(x);
        return html(x);
      },
    };
  },
};
