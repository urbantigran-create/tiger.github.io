import * as THREE from 'three';
import { tube, marker, label, grid2d, rod, put } from '../helpers.js';
import { fmt, quadraticRoots } from '../mathutil.js';

const sgn = (x) => (x < 0 ? '−' : '+');

export default {
  id: 'quadratic',
  title: 'Квадратичная функция и парабола',
  section: 'Алгебра',
  latex: (p) => `y = ${fmt(p.a, 1)}x^2 ${sgn(p.b)} ${fmt(Math.abs(p.b), 1)}x ${sgn(p.c)} ${fmt(Math.abs(p.c), 1)}`,
  intro: 'График y = ax² + bx + c — парабола. Знак a задаёт направление ветвей, дискриминант D = b² − 4ac показывает число корней (точек пересечения с осью x), а вершина — экстремум.',
  view: { pos: [0, 0, 22], target: [0, 0, 0] },
  controls: [
    { type: 'slider', key: 'a', label: 'a', min: -2, max: 2, step: 0.1, value: 1 },
    { type: 'slider', key: 'b', label: 'b', min: -6, max: 6, step: 0.5, value: -2 },
    { type: 'slider', key: 'c', label: 'c', min: -6, max: 6, step: 0.5, value: -3 },
  ],
  quiz: {
    q: 'Если дискриминант D < 0, сколько действительных корней у квадратного уравнения?',
    options: ['2', '1', '0', 'бесконечно много'],
    answer: 2,
    explain: 'При D < 0 парабола не пересекает ось x, действительных корней нет.',
  },
  build(p, { root }) {
    // При a = 0 парабола вырождается в прямую; для наглядности берём малое a и честно пишем об этом.
    const degenerate = Math.abs(p.a) < 0.05;
    const a = degenerate ? (p.a < 0 ? -0.05 : 0.05) : p.a;
    const b = p.b;
    const c = p.c;

    const group = new THREE.Group();
    root.add(group);
    group.add(grid2d(12, 12));
    put(group, rod(new THREE.Vector3(-6, 0, 0), new THREE.Vector3(6, 0, 0), 0.02, 0x8b98a8));
    put(group, rod(new THREE.Vector3(0, -6, 0), new THREE.Vector3(0, 6, 0), 0.02, 0x8b98a8));
    put(group, label('x', new THREE.Vector3(6.3, -0.4, 0), { size: 0.5, color: '#ff6b6b' }));
    put(group, label('y', new THREE.Vector3(0.4, 6.3, 0), { size: 0.5, color: '#6bff8a' }));

    const pts = [];
    for (let i = 0; i <= 200; i++) {
      const x = -5 + (10 * i) / 200;
      const y = Math.max(-7.5, Math.min(7.5, a * x * x + b * x + c));
      pts.push(new THREE.Vector3(x, y, 0.02));
    }
    put(group, tube(pts, 0xffb703, 0.05));

    const { D, roots } = quadraticRoots(a, b, c);
    for (const x of roots) {
      put(group, marker(new THREE.Vector3(x, 0, 0.05), 0xff6b6b, 0.14));
      group.add(label(`x=${fmt(x, 2)}`, new THREE.Vector3(x, -0.6, 0.05), { size: 0.5, color: '#ff6b6b' }));
    }
    const xv = -b / (2 * a);
    const yv = c - (b * b) / (4 * a);
    if (Math.abs(xv) <= 6 && Math.abs(yv) <= 7.5) {
      put(group, marker(new THREE.Vector3(xv, yv, 0.05), 0x3fb950, 0.14));
    }

    let rootsText;
    if (roots.length === 0) rootsText = '<span class="bad">действительных корней нет</span>';
    else if (roots.length === 1) rootsText = `один корень x = ${fmt(roots[0], 3)} (касание)`;
    else rootsText = `x₁ = ${fmt(roots[0], 3)}, x₂ = ${fmt(roots[1], 3)}`;

    return {
      html: `D = b² − 4ac = <b>${fmt(D, 2)}</b> → ${rootsText}<br>` +
        `Вершина: (${fmt(xv, 2)}; ${fmt(yv, 2)}), ветви ${a > 0 ? 'вверх' : 'вниз'}` +
        (degenerate ? `<br><span class="bad">При a = 0 парабола стала бы прямой; показано a = ${a}.</span>` : ''),
    };
  },
};
