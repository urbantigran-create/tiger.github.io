import * as THREE from 'three';
import { arrow, axes, label, put } from '../helpers.js';
import { cross, dot, norm, fmt } from '../mathutil.js';

const toV = (v) => new THREE.Vector3(v[0], v[1], v[2]);

export default {
  id: 'cross',
  title: 'Векторы и векторное произведение',
  section: 'Геометрия',
  latex: (p) => {
    const a = [p.ax, p.ay, p.az];
    const b = [p.bx, p.by, p.bz];
    const c = cross(a, b).map((x) => fmt(x, 2));
    return `\\vec a\\times\\vec b = (${c[0]},\\ ${c[1]},\\ ${c[2]})`;
  },
  intro: 'Векторное произведение a × b — вектор, перпендикулярный обоим исходным. Его длина равна площади параллелограмма, построенного на a и b. Меняйте компоненты и смотрите, как направляется результат.',
  view: { pos: [7, 6, 9], target: [0.5, 1, 0.5] },
  controls: [
    { type: 'slider', key: 'ax', label: 'a: x', min: -3, max: 3, step: 0.5, value: 2 },
    { type: 'slider', key: 'ay', label: 'a: y', min: -3, max: 3, step: 0.5, value: 0 },
    { type: 'slider', key: 'az', label: 'a: z', min: -3, max: 3, step: 0.5, value: 1 },
    { type: 'slider', key: 'bx', label: 'b: x', min: -3, max: 3, step: 0.5, value: 1 },
    { type: 'slider', key: 'by', label: 'b: y', min: -3, max: 3, step: 0.5, value: 2 },
    { type: 'slider', key: 'bz', label: 'b: z', min: -3, max: 3, step: 0.5, value: 0 },
  ],
  quiz: {
    q: 'Чему равна площадь параллелограмма на векторах a = (1, 0, 0) и b = (0, 2, 0)?',
    options: ['1', '2', '3', '0'],
    answer: 1,
    explain: '|a × b| = |(0, 0, 2)| = 2 — это и есть площадь параллелограмма.',
  },
  build(p, { root }) {
    const a = [p.ax, p.ay, p.az];
    const b = [p.bx, p.by, p.bz];
    const c = cross(a, b);
    const group = new THREE.Group();
    root.add(group);
    put(group, axes(4.5, ['x', 'y', 'z']));

    const O = new THREE.Vector3();
    const A = toV(a);
    const B = toV(b);
    const AB = A.clone().add(B);
    put(group, arrow(O, A, 0xff6b6b, 0.35));
    put(group, arrow(O, B, 0x6bff8a, 0.35));
    put(group, arrow(O, toV(c), 0xb388ff, 0.45));
    put(group, label('a', A.clone().multiplyScalar(1.12), { size: 0.5, color: '#ff6b6b' }));
    put(group, label('b', B.clone().multiplyScalar(1.12), { size: 0.5, color: '#6bff8a' }));
    put(group, label('a×b', toV(c).multiplyScalar(1.1), { size: 0.5, color: '#b388ff' }));

    // Параллелограмм: два треугольника (O, A, A+B) и (O, A+B, B).
    const verts = new Float32Array([
      0, 0, 0, A.x, A.y, A.z, AB.x, AB.y, AB.z,
      0, 0, 0, AB.x, AB.y, AB.z, B.x, B.y, B.z,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    group.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: 0xffd166, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false,
    })));

    const na = norm(a);
    const nb = norm(b);
    const cosAng = na && nb ? dot(a, b) / (na * nb) : NaN;
    const angle = Number.isFinite(cosAng) ? (Math.acos(Math.max(-1, Math.min(1, cosAng))) * 180) / Math.PI : NaN;
    const area = norm(c);
    const perpCheck = Math.abs(dot(c, a)) < 1e-9 && Math.abs(dot(c, b)) < 1e-9;

    return {
      html: `a × b = <b>(${fmt(c[0], 2)}, ${fmt(c[1], 2)}, ${fmt(c[2], 2)})</b><br>` +
        `|a × b| = площадь = <b>${fmt(area, 3)}</b><br>` +
        `a · b = ${fmt(dot(a, b), 2)}, угол между a и b = ${fmt(angle, 1)}°<br>` +
        (perpCheck ? '<span class="ok">Результат перпендикулярен a и b</span>' : ''),
    };
  },
};
