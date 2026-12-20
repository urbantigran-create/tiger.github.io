import * as THREE from 'three';
import { mat, ghostMat } from '../helpers.js';
import { fmt } from '../mathutil.js';

const FORMULAS = {
  cylinder: { tex: 'V = \\pi r^2 h', plain: 'V = πr²h', calc: (r, h) => Math.PI * r * r * h, name: 'Цилиндр' },
  cone: { tex: 'V = \\frac{1}{3}\\pi r^2 h', plain: 'V = (1/3)πr²h', calc: (r, h) => (Math.PI * r * r * h) / 3, name: 'Конус' },
  sphere: { tex: 'V = \\frac{4}{3}\\pi r^3', plain: 'V = (4/3)πr³', calc: (r) => (4 / 3) * Math.PI * r ** 3, name: 'Шар' },
};

export default {
  id: 'volumes',
  title: 'Объёмы тел вращения',
  section: 'Геометрия',
  latex: (p) => FORMULAS[p.shape].tex,
  intro: 'Сравните объём конуса, цилиндра и шара. Каркас показывает цилиндр с тем же радиусом r и высотой h. Конус занимает ровно треть этого цилиндра — проверьте сами.',
  view: { pos: [6, 4, 9], target: [0, 1, 0] },
  controls: [
    {
      type: 'select', key: 'shape', label: 'Тело', value: 'cone',
      options: [
        { value: 'cylinder', label: 'Цилиндр' },
        { value: 'cone', label: 'Конус' },
        { value: 'sphere', label: 'Шар' },
      ],
    },
    { type: 'slider', key: 'r', label: 'Радиус r', min: 0.5, max: 3, step: 0.1, value: 1.5 },
    { type: 'slider', key: 'h', label: 'Высота h (не для шара)', min: 0.5, max: 5, step: 0.1, value: 3 },
  ],
  quiz: {
    q: 'Конус и цилиндр имеют одинаковые радиус основания и высоту. Во сколько раз объём конуса меньше?',
    options: ['2', '3', 'π', '4'],
    answer: 1,
    explain: 'V_конуса = (1/3)πr²h, а V_цилиндра = πr²h. Значит конус в 3 раза меньше.',
  },
  build(p, { root }) {
    const r = p.r;
    const shape = p.shape;
    const h = shape === 'sphere' ? 2 * r : p.h;
    const group = new THREE.Group();
    root.add(group);
    // Пол: сетка в плоскости XZ (GridHelper по умолчанию именно там).
    group.add(new THREE.GridHelper(10, 10, 0x58708f, 0x30405a));

    // Каркас цилиндра с теми же r и h.
    const ghost = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, h, 48, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x6ba8ff, wireframe: true, transparent: true, opacity: 0.35 }),
    );
    ghost.position.y = h / 2;
    group.add(ghost);

    let body;
    if (shape === 'cylinder') {
      body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), mat(0xff9f43));
      body.position.y = h / 2;
    } else if (shape === 'cone') {
      body = new THREE.Mesh(new THREE.ConeGeometry(r, h, 64), mat(0x3fb950));
      body.position.y = h / 2;
    } else {
      body = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), mat(0xb388ff));
      body.position.y = r;
    }
    group.add(body);
    // Полупрозрачная «тень» объёма — помогает увидеть вложенность.
    const ghostBody = new THREE.Mesh(body.geometry, ghostMat(0xffffff, 0.08));
    ghostBody.position.copy(body.position);
    group.add(ghostBody);

    const info = FORMULAS[shape];
    const v = info.calc(r, h);
    const vCyl = Math.PI * r * r * h;
    const ratio = v / vCyl;
    const extra = shape === 'sphere'
      ? `Шар вписан в цилиндр высотой 2r: его объём составляет 2/3 объёма этого цилиндра.`
      : `Отношение к цилиндру с теми же r и h: <b>${fmt(ratio, 3)}</b>.`;
    return {
      html: `<b>${info.name}:</b> ${info.plain}<br>` +
        `r = ${fmt(r, 2)}${shape === 'sphere' ? '' : `, h = ${fmt(h, 2)}`}<br>` +
        `V ≈ <b>${fmt(v, 2)}</b> куб. ед.<br>${extra}`,
    };
  },
};
