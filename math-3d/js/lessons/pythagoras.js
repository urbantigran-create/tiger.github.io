import * as THREE from 'three';
import { polyline, polygon2d, label, grid2d } from '../helpers.js';
import { fmt } from '../mathutil.js';

export default {
  id: 'pythagoras',
  title: 'Теорема Пифагора',
  section: 'Геометрия',
  latex: () => 'a^2 + b^2 = c^2',
  intro: 'На каждой стороне прямоугольного треугольника построен квадрат. Площадь квадрата на гипотенузе равна сумме площадей квадратов на катетах. Меняйте катеты и смотрите, что происходит.',
  view: { pos: [0, 0, 24], target: [0, 0, 0] },
  controls: [
    { type: 'slider', key: 'a', label: 'Катет a', min: 1, max: 6, step: 0.1, value: 3 },
    { type: 'slider', key: 'b', label: 'Катет b', min: 1, max: 6, step: 0.1, value: 4 },
  ],
  quiz: {
    q: 'В прямоугольном треугольнике катеты равны 3 и 4. Чему равна гипотенуза?',
    options: ['5', '6', '7', '12'],
    answer: 0,
    explain: '3² + 4² = 9 + 16 = 25, значит c = 5.',
  },
  build(p, { root }) {
    const a = p.a;
    const b = p.b;
    const c = Math.hypot(a, b);
    const group = new THREE.Group();
    root.add(group);

    // Вершины: прямой угол в начале координат, катет a — по оси X, катет b — по оси Y.
    // Квадраты: на a (вниз), на b (влево), на гипотенузе (наружу от треугольника).
    const sqA = [[0, 0], [a, 0], [a, -a], [0, -a]];
    const sqB = [[0, 0], [0, b], [-b, b], [-b, 0]];
    // Гипотенуза из A=(a,0) в B=(0,b); наружная нормаль, длина c: (b, a).
    const sqC = [[a, 0], [0, b], [b, a + b], [a + b, a]];
    const tri = [[0, 0], [a, 0], [0, b]];

    group.add(polygon2d(sqA, 0xff9f43, 0.45));
    group.add(polygon2d(sqB, 0x4cc9f0, 0.45));
    group.add(polygon2d(sqC, 0xb388ff, 0.45));
    group.add(polygon2d(tri, 0xffffff, 0.12, 0.01));

    const outline = [[0, 0], [a, 0], [0, b], [0, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0.02));
    group.add(polyline(outline, 0xffffff));
    const sqOutline = (pts) => [...pts, pts[0]].map(([x, y]) => new THREE.Vector3(x, y, 0.02));
    group.add(polyline(sqOutline(sqA), 0xffb070));
    group.add(polyline(sqOutline(sqB), 0x7fdcf5));
    group.add(polyline(sqOutline(sqC), 0xd0b0ff));

    group.add(label(`a² = ${fmt(a * a, 2)}`, new THREE.Vector3(a / 2, -a / 2, 0.05), { size: 0.7, color: '#ffb070' }));
    group.add(label(`b² = ${fmt(b * b, 2)}`, new THREE.Vector3(-b / 2, b / 2, 0.05), { size: 0.7, color: '#7fdcf5' }));
    group.add(label(`c² = ${fmt(c * c, 2)}`, new THREE.Vector3((a + b) / 2, (a + b) / 2, 0.05), { size: 0.7, color: '#d0b0ff' }));
    group.add(label('c', new THREE.Vector3(a + b * 0.5 + 0.9, a * 0.5 + b * 0.5 + 0.9, 0.05), { size: 0.5, color: '#ffffff' }));

    const sum = a * a + b * b;
    return {
      html: `a² + b² = <b>${fmt(sum, 2)}</b><br>c² = <b>${fmt(c * c, 2)}</b><br>` +
        `c = √(a² + b²) = <b>${fmt(c, 3)}</b><br>` +
        (Math.abs(sum - c * c) < 1e-9 ? '<span class="ok">Площади совпадают: a² + b² = c²</span>' : ''),
    };
  },
};
