import * as THREE from 'three';
import { polygon2d, arrow, grid2d, label, put } from '../helpers.js';
import { fmt } from '../mathutil.js';

// Матрица 2×2 как линейное преобразование плоскости: (x, y) → (a x + b y, c x + d y).
const L = 6; // размер сетки: линии от −L до L

export default {
  id: 'matrix',
  title: 'Матрицы как преобразования плоскости',
  section: 'Линейная алгебра',
  latex: (p) => `M = \\begin{pmatrix} ${fmt(p.a, 1)} & ${fmt(p.b, 1)} \\\\ ${fmt(p.c, 1)} & ${fmt(p.d, 1)} \\end{pmatrix},\\quad \\det M = ${fmt(p.a * p.d - p.b * p.c, 2)}`,
  intro: 'Матрица переносит каждую точку плоскости. Серая сетка — исходная, голубая — после преобразования. Оранжевый квадрат — единичный; его площадь станет |det M|. Попробуйте a = 1, b = 1, c = 0, d = 1 (сдвиг).',
  view: { pos: [0, 0, 18], target: [0, 0, 0] },
  controls: [
    { type: 'slider', key: 'a', label: 'a (x → x-координата)', min: -2, max: 2, step: 0.1, value: 1 },
    { type: 'slider', key: 'b', label: 'b', min: -2, max: 2, step: 0.1, value: 0.5 },
    { type: 'slider', key: 'c', label: 'c', min: -2, max: 2, step: 0.1, value: 0 },
    { type: 'slider', key: 'd', label: 'd', min: -2, max: 2, step: 0.1, value: 1 },
  ],
  quiz: {
    q: 'Чему равен определитель матрицы [[2, 0], [0, 3]]?',
    options: ['5', '6', '1', '−6'],
    answer: 1,
    explain: 'det = 2·3 − 0·0 = 6. Это площадь, на которую растягивается единичный квадрат.',
  },
  build(p, { root }) {
    const { a, b, c, d } = p;
    const T = (x, y) => [a * x + b * y, c * x + d * y];
    const det = a * d - b * c;

    const group = new THREE.Group();
    root.add(group);
    group.add(grid2d(2 * L, 2 * L));

    // Преобразованная сетка: сегменты вдоль обеих осей.
    const seg = [];
    for (let k = -L; k <= L; k++) {
      const pairs = [
        [[k, -L], [k, L]],
        [[-L, k], [L, k]],
      ];
      for (const [p1, p2] of pairs) {
        const q1 = T(...p1);
        const q2 = T(...p2);
        seg.push(q1[0], q1[1], 0.02, q2[0], q2[1], 0.02);
      }
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    group.add(new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: 0x4cc9f0, transparent: true, opacity: 0.6 })));

    // Образ единичного квадрата.
    const sq = [T(0, 0), T(1, 0), T(1, 1), T(0, 1)];
    if (Math.abs(det) > 1e-9) group.add(polygon2d(sq, 0xff9f43, 0.5, 0.03));

    // Образы базисных векторов.
    const O = new THREE.Vector3(0, 0, 0.05);
    const e1 = T(1, 0);
    const e2 = T(0, 1);
    put(group, arrow(O, new THREE.Vector3(e1[0], e1[1], 0.05), 0xff6b6b));
    put(group, arrow(O, new THREE.Vector3(e2[0], e2[1], 0.05), 0x6bff8a));
    put(group, label('Me₁', new THREE.Vector3(e1[0] + 0.3, e1[1] + 0.3, 0.1), { size: 0.5, color: '#ff6b6b' }));
    put(group, label('Me₂', new THREE.Vector3(e2[0] - 0.3, e2[1] + 0.3, 0.1), { size: 0.5, color: '#6bff8a' }));

    let verdict;
    if (Math.abs(det) < 1e-9) verdict = '<span class="bad">det = 0: матрица вырожденная, плоскость сжимается в прямую (необратима)</span>';
    else if (det < 0) verdict = 'det < 0: преобразование переворачивает ориентацию (как зеркало)';
    else verdict = 'det > 0: ориентация сохраняется';
    return {
      html: `det M = a·d − b·c = <b>${fmt(det, 3)}</b><br>` +
        `Площадь единичного квадрата → <b>${fmt(Math.abs(det), 3)}</b><br>${verdict}`,
    };
  },
};
