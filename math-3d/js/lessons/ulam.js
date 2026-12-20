import * as THREE from 'three';
import { mat, put, label } from '../helpers.js';
import { fmt, sieve, ulamCoords } from '../mathutil.js';

export default {
  id: 'ulam',
  title: 'Простые числа и спираль Улама',
  section: 'Теория чисел',
  latex: () => 'n^2 + n + 41',
  intro: 'Запишем числа 1, 2, 3… по спирали от центра. Простые числа (столбики) образуют заметные диагонали и линии, хотя никакого «простого» правила в их расположении нет. Включите подсветку n² + n + 41: это многочлен, который даёт много простых подряд.',
  view: { pos: [0, 34, 22], target: [0, 0, 0] },
  controls: [
    { type: 'slider', key: 'size', label: 'Размер спирали (нечётный)', min: 11, max: 61, step: 2, value: 31 },
    { type: 'slider', key: 'height', label: 'Высота столбиков', min: 0.2, max: 4, step: 0.1, value: 1.2 },
    { type: 'toggle', key: 'euler', label: 'Подсветить n² + n + 41', value: false },
  ],
  quiz: {
    q: 'Сколько простых чисел среди первых десяти натуральных чисел?',
    options: ['3', '4', '5', '6'],
    answer: 1,
    explain: 'Простые числа 2, 3, 5, 7 — их четыре (единица не простая).',
  },
  build(p, { root }) {
    const side = Math.max(3, Math.round(p.size) | 1);
    const M = side * side;
    const { xs, ys } = ulamCoords(M);
    const isPrime = sieve(M);

    // Множество значений n² + n + 41 ≤ M для подсветки.
    const eulerSet = new Set();
    if (p.euler) {
      for (let n = 0; n < 200; n++) {
        const v = n * n + n + 41;
        if (v <= M) eulerSet.add(v);
        else break;
      }
    }

    const primes = [];
    const others = [];
    for (let k = 1; k <= M; k++) {
      const i = k - 1;
      if (isPrime[k]) primes.push(i);
      else others.push(i);
    }
    const group = new THREE.Group();
    root.add(group);

    // Простые — столбики (InstancedMesh), остальные — точки на полу.
    const h = p.height;
    const colPrime = new THREE.Color(0xff9f43);
    const colEuler = new THREE.Color(0x3fb950);
    const colDim = new THREE.Color(0x3b4a5e);
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.85, 1, 0.85), mat(0xffffff, { roughness: 0.5 }), primes.length || 1);
    const dummy = new THREE.Object3D();
    primes.forEach((i, idx) => {
      const k = i + 1;
      dummy.position.set(xs[i], (h * 0.5 + 0.02), ys[i]);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      m.setMatrixAt(idx, dummy.matrix);
      m.setColorAt(idx, eulerSet.has(k) ? colEuler : colPrime);
    });
    m.count = primes.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    group.add(m);

    const pos = new Float32Array(others.length * 3);
    const col = new Float32Array(others.length * 3);
    others.forEach((i, idx) => {
      pos.set([xs[i], 0.01, ys[i]], idx * 3);
      const c = eulerSet.has(i + 1) ? colEuler : colDim;
      col.set([c.r, c.g, c.b], idx * 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    group.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, sizeAttenuation: true })));

    put(group, label('1', new THREE.Vector3(xs[0], 1.4 + h, ys[0]), { size: 0.7, color: '#ffffff' }));

    const count = primes.length;
    const pct = (count / M) * 100;
    const approx = M / Math.log(M);
    return {
      html: `Чисел от 1 до ${M}: простых <b>${count}</b> (${fmt(pct, 1)}%)<br>` +
        `Оценка π(N) ≈ N / ln N = ${fmt(approx, 0)} (реально ${count})<br>` +
        (p.euler ? `<span class="ok">Подсвечено значений n² + n + 41 ≤ ${M}: ${eulerSet.size}, все простые</span>` : `Подсветите n² + n + 41, чтобы увидеть диагональ.`),
    };
  },
};
