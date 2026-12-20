import * as THREE from 'three';
import { mat, marker, put, label } from '../helpers.js';
import { fmt } from '../mathutil.js';

// Функции f(x, z) на квадрате [-5, 5]²; высота — y.
const FUNCS = {
  wave: { name: 'sin x · cos z', f: (x, z) => Math.sin(x) * Math.cos(z), tex: '\\sin x\\,\\cos z' },
  bowl: { name: 'x² + z² (чаша)', f: (x, z) => (x * x + z * z) / 10, tex: '\\frac{x^2+z^2}{10}' },
  saddle: { name: 'x² − z² (седло)', f: (x, z) => (x * x - z * z) / 10, tex: '\\frac{x^2-z^2}{10}' },
  ripple: { name: 'sin √(x²+z²) (круги на воде)', f: (x, z) => Math.sin(Math.sqrt(x * x + z * z)), tex: '\\sin\\sqrt{x^2+z^2}' },
  gauss: { name: 'колокол e^(−(x²+z²)/4)', f: (x, z) => 3 * Math.exp(-(x * x + z * z) / 4), tex: '3e^{-\\frac{x^2+z^2}{4}}' },
};

const N = 90;
const LO = new THREE.Color(0x2f6fd6);
const HI = new THREE.Color(0xff9f43);

export default {
  id: 'surface',
  title: 'Функция двух переменных: поверхность z = f(x, z)',
  section: 'Математический анализ',
  latex: (p) => `y = ${fmt(p.s, 1)}\\cdot ${FUNCS[p.fn].tex}`,
  intro: 'Функция двух переменных задаёт поверхность: для каждой точки (x, z) на полу высота — значение функции. Маркер показывает точку; частные производные ∂f/∂x и ∂f/∂z — наклоны поверхности вдоль осей.',
  view: { pos: [9, 9, 11], target: [0, 0, 0] },
  controls: [
    {
      type: 'select', key: 'fn', label: 'Функция', value: 'wave',
      options: Object.entries(FUNCS).map(([value, f]) => ({ value, label: f.name })),
    },
    { type: 'slider', key: 's', label: 'Масштаб высоты s', min: 0.2, max: 2, step: 0.1, value: 1 },
    { type: 'slider', key: 'px', label: 'Точка x', min: -4, max: 4, step: 0.5, value: 1 },
    { type: 'slider', key: 'pz', label: 'Точка z', min: -4, max: 4, step: 0.5, value: 1 },
    { type: 'toggle', key: 'wire', label: 'Показать сетку', value: false },
  ],
  quiz: {
    q: 'Что показывает частная производная ∂f/∂x?',
    options: [
      'Скорость изменения f при движении вдоль x, при фиксированном z',
      'Площадь под графиком',
      'Среднее значение f по всей области',
      'Значение f в начале координат',
    ],
    answer: 0,
    explain: 'Частная производная — это производная по одной переменной при остальных, зафиксированных.',
  },
  build(p, { root }) {
    const fn = FUNCS[p.fn] || FUNCS.wave;
    const s = p.s;
    const F = (x, z) => s * fn.f(x, z);

    const positions = [];
    const colors = [];
    const heights = [];
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const x = -5 + (10 * i) / N;
        const z = -5 + (10 * j) / N;
        heights.push(F(x, z));
      }
    }
    const hMin = Math.min(...heights);
    const hMax = Math.max(...heights);
    const span = hMax - hMin || 1;
    const col = new THREE.Color();
    let k = 0;
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const x = -5 + (10 * i) / N;
        const z = -5 + (10 * j) / N;
        const y = heights[k++];
        positions.push(x, y, z);
        col.copy(LO).lerp(HI, (y - hMin) / span);
        colors.push(col.r, col.g, col.b);
      }
    }
    const indices = [];
    const row = N + 1;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = j * row + i;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const group = new THREE.Group();
    root.add(group);
    const surface = new THREE.Mesh(geo, mat(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, wireframe: p.wire }));
    group.add(surface);

    const x0 = p.px;
    const z0 = p.pz;
    const h = 0.001;
    const f0 = F(x0, z0);
    const fx = (F(x0 + h, z0) - F(x0 - h, z0)) / (2 * h);
    const fz = (F(x0, z0 + h) - F(x0, z0 - h)) / (2 * h);
    group.add(marker(new THREE.Vector3(x0, f0, z0), 0xffffff, 0.14));
    put(group, label(`f = ${fmt(f0, 2)}`, new THREE.Vector3(x0, f0 + 0.6, z0), { size: 0.6, color: '#ffffff' }));

    return {
      html: `f(${fmt(x0, 1)}; ${fmt(z0, 1)}) = <b>${fmt(f0, 3)}</b><br>` +
        `∂f/∂x ≈ <b>${fmt(fx, 3)}</b> (наклон вдоль x)<br>` +
        `∂f/∂z ≈ <b>${fmt(fz, 3)}</b> (наклон вдоль z)<br>` +
        `<span style="color:#8b98a8">Производные считаются численно: (f(x+h) − f(x−h)) / 2h.</span>`,
    };
  },
};
