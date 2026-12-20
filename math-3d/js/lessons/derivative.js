import * as THREE from 'three';
import { tube, polyline, marker, label, rod, put } from '../helpers.js';
import { fmt } from '../mathutil.js';

// Вертикальный масштаб sy нужен, чтобы крутые функции помещались в кадр; наклоны считаются по исходной f.
const FUNCS = {
  cubic: { name: 'x³ − 3x', f: (x) => x ** 3 - 3 * x, df: (x) => 3 * x * x - 3, sy: 0.3, tex: 'x^3 - 3x', dtex: '3x^2 - 3', xr: [-3, 3] },
  sin: { name: 'sin x', f: Math.sin, df: Math.cos, sy: 1, tex: '\\sin x', dtex: '\\cos x', xr: [-3.2, 3.2] },
  parab: { name: 'x²/2', f: (x) => (x * x) / 2, df: (x) => x, sy: 0.5, tex: '\\tfrac{1}{2}x^2', dtex: 'x', xr: [-3, 3] },
};

export default {
  id: 'derivative',
  title: 'Производная и касательная',
  section: 'Математический анализ',
  latex: (p) => {
    const F = FUNCS[p.fn];
    return `f(x) = ${F.tex},\\quad f'(x) = ${F.dtex}`;
  },
  intro: 'Производная — наклон графика в точке. Секущая через x₀ и x₀ + h при уменьшении h превращается в касательную. Двигайте точку и уменьшайте h, чтобы увидеть предел.',
  view: { pos: [0, 0, 24], target: [0, 0, 0] },
  controls: [
    {
      type: 'select', key: 'fn', label: 'Функция', value: 'cubic',
      options: [
        { value: 'cubic', label: 'x³ − 3x' },
        { value: 'sin', label: 'sin x' },
        { value: 'parab', label: 'x²/2' },
      ],
    },
    { type: 'slider', key: 'x0', label: 'Точка x₀', min: -2.5, max: 2.5, step: 0.05, value: -1 },
    { type: 'slider', key: 'h', label: 'Шаг h (секущая)', min: 0.02, max: 1.5, step: 0.02, value: 0.8 },
    { type: 'toggle', key: 'anim', label: 'Анимация: точка движется', value: false },
  ],
  quiz: {
    q: 'Чему равна производная x² в точке x = 3?',
    options: ['3', '6', '9', '2'],
    answer: 1,
    explain: 'Производная x² равна 2x, при x = 3 получаем 6.',
  },
  build(p, { root }) {
    const F = FUNCS[p.fn] || FUNCS.cubic;
    const sy = F.sy;
    const staticG = new THREE.Group();
    const dyn = new THREE.Group();
    root.add(staticG, dyn);

    // Оси.
    put(staticG, polyline([new THREE.Vector3(-4, 0, 0), new THREE.Vector3(4, 0, 0)], 0x8b98a8));
    put(staticG, polyline([new THREE.Vector3(0, -8, 0), new THREE.Vector3(0, 8, 0)], 0x8b98a8));
    put(staticG, label('x', new THREE.Vector3(4.2, -0.4, 0), { size: 0.5, color: '#ff6b6b' }));

    // График.
    const [a, b] = F.xr;
    const pts = [];
    for (let i = 0; i <= 240; i++) {
      const x = a + ((b - a) * i) / 240;
      pts.push(new THREE.Vector3(x, sy * F.f(x), 0));
    }
    put(staticG, tube(pts, 0x4cc9f0, 0.04));
    put(staticG, label(`f(x) = ${F.name}`, new THREE.Vector3(b - 0.2, sy * F.f(b) + 0.6, 0), { size: 0.55, color: '#4cc9f0' }));

    const x0 = p.x0;

    const draw = (x) => {
      dyn.clear();
      const y0 = sy * F.f(x);
      const slope = F.df(x);
      // Касательная: y − y0 = f'(x0)(x − x0), в масштабе графика наклон умножаем на sy.
      const t1 = x - 1.6;
      const t2 = x + 1.6;
      put(dyn, polyline([
        new THREE.Vector3(t1, y0 + sy * slope * (t1 - x), 0),
        new THREE.Vector3(t2, y0 + sy * slope * (t2 - x), 0),
      ], 0xff9f43));
      // Секущая через x и x + h.
      const hh = p.h;
      const x1 = x + hh;
      const y1 = sy * F.f(x1);
      put(dyn, rod(new THREE.Vector3(x, y0, 0.02), new THREE.Vector3(x1, y1, 0.02), 0.03, 0xb388ff));
      put(dyn, marker(new THREE.Vector3(x1, y1, 0.02), 0xb388ff, 0.09));
      put(dyn, marker(new THREE.Vector3(x, y0, 0.02), 0xffffff, 0.12));
      const secant = (F.f(x1) - F.f(x)) / hh;
      return { slope, secant };
    };

    const html = (x, res) => {
      const diff = Math.abs(res.secant - res.slope);
      return `x₀ = <b>${fmt(x, 2)}</b>, f(x₀) = ${fmt(F.f(x), 3)}<br>` +
        `Касательная (точная производная): <b style="color:#ff9f43">f'(x₀) = ${fmt(res.slope, 3)}</b><br>` +
        `Секущая при h = ${fmt(p.h, 2)}: <b style="color:#b388ff">${fmt(res.secant, 3)}</b><br>` +
        `Разница: ${fmt(diff, 3)} ${diff < 0.05 ? '<span class="ok">— почти совпадает</span>' : '— уменьшите h'}`;
    };

    const res0 = draw(x0);
    return {
      html: html(x0, res0),
      update: (t) => {
        if (!p.anim) return undefined;
        const x = 2.2 * Math.sin(t * 0.6) * (F.xr[1] / 3);
        return html(x, draw(x));
      },
    };
  },
};
