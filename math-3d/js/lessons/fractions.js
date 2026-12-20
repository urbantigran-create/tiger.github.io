import * as THREE from 'three';
import { mat, label, put } from '../helpers.js';
import { fmt } from '../mathutil.js';

export default {
  id: 'fractions',
  title: 'Дроби: доли целого',
  section: 'Числа и арифметика',
  latex: (p) => `\\frac{${p.k}}{${p.n}} = ${fmt(p.k / p.n, 3)}`,
  intro: 'Торт разрезан на n равных частей, закрашено k из них. Дробь k/n — это доля закрашенного. Попробуйте n = 6 и k = 4: получится 4/6 = 2/3.',
  view: { pos: [0, 7, 6], target: [0, 0, 0] },
  controls: [
    { type: 'slider', key: 'n', label: 'Знаменатель n (частей)', min: 1, max: 12, step: 1, value: 4 },
    { type: 'slider', key: 'k', label: 'Числитель k (закрашено)', min: 0, max: 12, step: 1, value: 3 },
  ],
  quiz: {
    q: 'Торт разрезан на 8 равных частей, взяли 2. Какая это доля?',
    options: ['1/2', '1/4', '1/8', '1/6'],
    answer: 1,
    explain: '2/8 после сокращения на 2 даёт 1/4.',
  },
  build(p, { root }) {
    const n = Math.max(1, Math.round(p.n));
    const k = Math.min(n, Math.max(0, Math.round(p.k)));
    const group = new THREE.Group();
    root.add(group);
    const seg = Math.max(12, Math.ceil(120 / n));
    for (let i = 0; i < n; i++) {
      const start = (i * Math.PI * 2) / n;
      const len = (Math.PI * 2) / n;
      const geo = new THREE.CylinderGeometry(2, 2, 0.5, seg, 1, false, start, len);
      const mid = start + len / 2;
      const mesh = new THREE.Mesh(geo, mat(i < k ? 0xff9f43 : 0x3b4252, { roughness: 0.6 }));
      // Небольшой зазор между кусками, чтобы было видно границы долей.
      mesh.position.set(Math.sin(mid) * 0.12, 0, Math.cos(mid) * 0.12);
      group.add(mesh);
    }
    put(group, label(`${k}/${n}`, new THREE.Vector3(0, 2.2, 0), { size: 1.2, color: '#ffd166' }));
    const share = k / n;
    return {
      html: `<b>${k}/${n}</b> = ${fmt(share, 3)} ≈ ${fmt(share * 100, 1)}% торта.<br>` +
        `Закрашено ${k} из ${n} равных частей.`,
    };
  },
};
