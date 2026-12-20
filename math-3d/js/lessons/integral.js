import * as THREE from 'three';
import { tube, polygon2d, polyline, label, put } from '../helpers.js';
import { fmt, riemann } from '../mathutil.js';

const FUNCS = {
  x2: { name: 'x²', f: (x) => x * x, a: 0, b: 2, exact: 8 / 3, tex: 'x^2', lim: '[0;\\,2]' },
  sin: { name: 'sin x', f: Math.sin, a: 0, b: Math.PI, exact: 2, tex: '\\sin x', lim: '[0;\\,\\pi]' },
  sqrt: { name: '√x', f: Math.sqrt, a: 0, b: 4, exact: 16 / 3, tex: '\\sqrt{x}', lim: '[0;\\,4]' },
};

const METHODS = {
  left: 'левые прямоугольники',
  right: 'правые прямоугольники',
  mid: 'средние точки',
  trap: 'трапеции',
};

export default {
  id: 'integral',
  title: 'Определённый интеграл и площадь',
  section: 'Математический анализ',
  latex: (p) => {
    const F = FUNCS[p.fn];
    return `\\int_{${fmt(F.a, 2)}}^{${F.b === Math.PI ? '\\pi' : F.b}} ${F.tex}\\,dx`;
  },
  intro: 'Интеграл — площадь под графиком. Разобьём отрезок на n полосок и сложим их площади. Чем больше полосок, тем точнее приближение к точному значению.',
  view: { pos: [2, 2, 14], target: [1.5, 1.5, 0] },
  controls: [
    {
      type: 'select', key: 'fn', label: 'Функция', value: 'x2',
      options: Object.entries(FUNCS).map(([value, f]) => ({ value, label: f.name })),
    },
    { type: 'slider', key: 'n', label: 'Число полосок n', min: 1, max: 200, step: 1, value: 8 },
    {
      type: 'select', key: 'method', label: 'Способ', value: 'left',
      options: Object.entries(METHODS).map(([value, label]) => ({ value, label })),
    },
  ],
  quiz: {
    q: 'Чему равен интеграл ∫₀¹ x dx?',
    options: ['1', '1/2', '2', '0'],
    answer: 1,
    explain: 'Площадь треугольника с катетами 1 и 1 равна 1/2.',
  },
  build(p, { root }) {
    const F = FUNCS[p.fn] || FUNCS.x2;
    const n = Math.max(1, Math.round(p.n));
    const dx = (F.b - F.a) / n;
    const group = new THREE.Group();
    root.add(group);

    // Полоски.
    for (let i = 0; i < n; i++) {
      const x0 = F.a + i * dx;
      const x1 = x0 + dx;
      let pts;
      if (p.method === 'trap') {
        pts = [[x0, 0], [x0, F.f(x0)], [x1, F.f(x1)], [x1, 0]];
      } else {
        const xs = p.method === 'left' ? x0 : p.method === 'right' ? x1 : (x0 + x1) / 2;
        const y = F.f(xs);
        pts = [[x0, 0], [x0, y], [x1, y], [x1, 0]];
      }
      const bar = polygon2d(pts, 0xff9f43, 0.55);
      group.add(bar);
      // Тонкая граница полоски, чтобы при большом n их было видно.
      group.add(polyline([...pts, pts[0]].map(([x, y]) => new THREE.Vector3(x, y, 0.02)), 0x1b1f27));
    }

    // Кривая.
    const curve = [];
    for (let i = 0; i <= 200; i++) {
      const x = F.a + ((F.b - F.a) * i) / 200;
      curve.push(new THREE.Vector3(x, F.f(x), 0.04));
    }
    put(group, tube(curve, 0x4cc9f0, 0.04));
    put(group, polyline([new THREE.Vector3(F.a - 0.5, 0, 0), new THREE.Vector3(F.b + 0.5, 0, 0)], 0x8b98a8));
    put(group, polyline([new THREE.Vector3(F.a, -0.2, 0), new THREE.Vector3(F.a, 2.5, 0)], 0x30405a));
    put(group, label(`f(x) = ${F.name}`, new THREE.Vector3(F.b, F.f(F.b) + 0.5, 0.1), { size: 0.55, color: '#4cc9f0' }));

    const approx = riemann(F.f, F.a, F.b, n, p.method);
    const err = Math.abs(approx - F.exact);
    return {
      html: `n = <b>${n}</b>, способ: ${METHODS[p.method]}<br>` +
        `Сумма полосок: <b>${fmt(approx, 4)}</b><br>` +
        `Точное значение: ${fmt(F.exact, 4)}<br>` +
        `Погрешность: ${fmt(err, 4)} ${err < 1e-3 ? '<span class="ok">— почти точно</span>' : ''}`,
    };
  },
};
