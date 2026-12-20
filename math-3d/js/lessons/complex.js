import * as THREE from 'three';
import { arrow, polyline, label, grid2d, tube, put } from '../helpers.js';
import { fmt, complexMul, complexArgDeg } from '../mathutil.js';

const toV = ([x, y], z = 0.05) => new THREE.Vector3(x, y, z);
const modulus = ([x, y]) => Math.hypot(x, y);

export default {
  id: 'complex',
  title: 'Комплексные числа: умножение как поворот и растяжение',
  section: 'Числа и арифметика',
  latex: (p) => `z\\cdot w = (${fmt(p.zr, 1)}${p.zi >= 0 ? '+' : '-'}${fmt(Math.abs(p.zi), 1)}i)(${fmt(p.wr, 1)}${p.wi >= 0 ? '+' : '-'}${fmt(Math.abs(p.wi), 1)}i)`,
  intro: 'Комплексное число — точка плоскости (Re; Im). Умножение на w поворачивает вектор на arg w и растягивает в |w| раз. Поэтому i·i = −1: поворот на 90° дважды даёт поворот на 180°.',
  view: { pos: [0, 0, 22], target: [0, 0, 0] },
  controls: [
    { type: 'slider', key: 'zr', label: 'z: Re', min: -3, max: 3, step: 0.1, value: 2 },
    { type: 'slider', key: 'zi', label: 'z: Im', min: -3, max: 3, step: 0.1, value: 1 },
    { type: 'slider', key: 'wr', label: 'w: Re', min: -3, max: 3, step: 0.1, value: 1 },
    { type: 'slider', key: 'wi', label: 'w: Im', min: -3, max: 3, step: 0.1, value: 1 },
  ],
  quiz: {
    q: 'Чему равно i · i?',
    options: ['1', '−1', 'i', '−i'],
    answer: 1,
    explain: 'По определению i² = −1. Геометрически: поворот на 90° дважды даёт поворот на 180°.',
  },
  build(p, { root }) {
    const z = [p.zr, p.zi];
    const w = [p.wr, p.wi];
    const zw = complexMul(z, w);
    const group = new THREE.Group();
    root.add(group);

    group.add(grid2d(12, 12));
    put(group, polyline([new THREE.Vector3(-6, 0, 0), new THREE.Vector3(6, 0, 0)], 0x8b98a8));
    put(group, polyline([new THREE.Vector3(0, -6, 0), new THREE.Vector3(0, 6, 0)], 0x8b98a8));
    put(group, label('Re', new THREE.Vector3(6.2, -0.4, 0), { size: 0.45, color: '#ff6b6b' }));
    put(group, label('Im', new THREE.Vector3(0.4, 6.2, 0), { size: 0.45, color: '#6bff8a' }));

    // Единичная окружность для наглядности модуля 1.
    const circle = [];
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * Math.PI * 2;
      circle.push(new THREE.Vector3(Math.cos(t), Math.sin(t), 0.01));
    }
    put(group, tube(circle, 0x30405a, 0.012));

    // Дуга, показывающая arg w, — угол поворота.
    const argW = Math.atan2(w[1], w[0]);
    const arc = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = (argW * i) / steps;
      arc.push(new THREE.Vector3(0.6 * Math.cos(t), 0.6 * Math.sin(t), 0.03));
    }
    if (Math.abs(argW) > 1e-6) put(group, tube(arc, 0xffd166, 0.03));

    put(group, arrow(new THREE.Vector3(), toV(z), 0x4cc9f0, 0.4));
    put(group, arrow(new THREE.Vector3(), toV(w), 0xffb070, 0.4));
    put(group, arrow(new THREE.Vector3(), toV(zw), 0xff5fd2, 0.5));
    put(group, label('z', toV(z, 0.1).multiplyScalar(1.12), { size: 0.5, color: '#4cc9f0' }));
    put(group, label('w', toV(w, 0.1).multiplyScalar(1.12), { size: 0.5, color: '#ffb070' }));
    put(group, label('z·w', toV(zw, 0.1).multiplyScalar(1.1), { size: 0.5, color: '#ff5fd2' }));

    const argZ = complexArgDeg(z);
    const argWd = complexArgDeg(w);
    const argZW = complexArgDeg(zw);
    const sumArg = ((argZ + argWd + 540) % 360) - 180;
    const modOk = Math.abs(modulus(zw) - modulus(z) * modulus(w)) < 1e-9;
    return {
      html: `z·w = <b>${fmt(zw[0], 2)} ${zw[1] >= 0 ? '+' : '−'} ${fmt(Math.abs(zw[1]), 2)} i</b><br>` +
        `|z·w| = |z|·|w| = ${fmt(modulus(zw), 3)} ${modOk ? '<span class="ok">✓</span>' : ''}<br>` +
        `arg(z·w) = ${fmt(argZW, 1)}°, а arg z + arg w = ${fmt(sumArg, 1)}°`,
    };
  },
};
