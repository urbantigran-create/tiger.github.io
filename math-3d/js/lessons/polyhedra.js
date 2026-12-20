import * as THREE from 'three';
import { mat, put } from '../helpers.js';

// F — число граней (по определению правильного многогранника). V и E считаем по геометрии сцены.
const SOLIDS = {
  tetra: { name: 'Тетраэдр', F: 4, make: (r) => new THREE.TetrahedronGeometry(r), color: 0xff6b6b },
  cube: { name: 'Куб', F: 6, make: (r) => new THREE.BoxGeometry(r * 1.15, r * 1.15, r * 1.15), color: 0x4cc9f0 },
  octa: { name: 'Октаэдр', F: 8, make: (r) => new THREE.OctahedronGeometry(r), color: 0x3fb950 },
  dodeca: { name: 'Додекаэдр', F: 12, make: (r) => new THREE.DodecahedronGeometry(r), color: 0xffd166 },
  icosa: { name: 'Икосаэдр', F: 20, make: (r) => new THREE.IcosahedronGeometry(r), color: 0xb388ff },
};

// Число уникальных вершин по координатам (с округлением, чтобы склеить совпадающие точки).
function countVertices(geo) {
  const pos = geo.attributes.position;
  const set = new Set();
  for (let i = 0; i < pos.count; i++) {
    set.add(`${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`);
  }
  return set.size;
}

// Число рёбер: EdgesGeometry выделяет только «настоящие» рёбра (без диагоналей граней).
function countEdges(geo) {
  const edges = new THREE.EdgesGeometry(geo, 1);
  return edges.attributes.position.count / 2;
}

export default {
  id: 'polyhedra',
  title: 'Многогранники и формула Эйлера',
  section: 'Геометрия',
  latex: () => 'V - E + F = 2',
  intro: 'Для любого выпуклого многогранника: вершины минус рёбра плюс грани равно 2. Выберите тело, посчитайте V, E, F и проверьте формулу. Тела вращаются, чтобы было видно все грани.',
  view: { pos: [0, 2, 7], target: [0, 0, 0] },
  controls: [
    {
      type: 'select', key: 'solid', label: 'Правильный многогранник', value: 'cube',
      options: Object.entries(SOLIDS).map(([value, s]) => ({ value, label: s.name })),
    },
    { type: 'slider', key: 'r', label: 'Размер r', min: 0.6, max: 2.5, step: 0.1, value: 1.4 },
    { type: 'toggle', key: 'spin', label: 'Вращать', value: true },
  ],
  quiz: {
    q: 'Сколько рёбер у куба?',
    options: ['6', '8', '12', '24'],
    answer: 2,
    explain: 'У куба 8 вершин, 6 граней и по формуле Эйлера 8 − E + 6 = 2, значит E = 12.',
  },
  build(p, { root }) {
    const solid = SOLIDS[p.solid] || SOLIDS.cube;
    const geo = solid.make(p.r);
    const V = countVertices(geo);
    const E = countEdges(geo);
    const F = solid.F;

    const spinner = new THREE.Group();
    root.add(spinner);
    spinner.add(new THREE.Mesh(geo, mat(solid.color, { flatShading: true, roughness: 0.7 })));
    spinner.add(new THREE.LineSegments(
      new THREE.EdgesGeometry(geo, 1),
      new THREE.LineBasicMaterial({ color: 0x0d1117 }),
    ));
    spinner.add(new THREE.Points(
      geo.clone(),
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, sizeAttenuation: true }),
    ));

    const chi = V - E + F;
    const ok = chi === 2;
    return {
      update: (t) => {
        if (p.spin) spinner.rotation.y = t * 0.35;
      },
      html: `<b>${solid.name}</b><br>` +
        `V = ${V}, E = ${E}, F = ${F}<br>` +
        `V − E + F = ${V} − ${E} + ${F} = <b>${chi}</b> ` +
        (ok ? '<span class="ok">✓ формула Эйлера выполняется</span>' : '<span class="bad">✗ проверьте подсчёт</span>'),
    };
  },
};
