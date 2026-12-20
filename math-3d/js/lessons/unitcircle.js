import * as THREE from 'three';
import { rod, marker, tube, polyline, label, put } from '../helpers.js';
import { fmt } from '../mathutil.js';

// Центр единичной окружности (масштаб окружности — R) и начало графика синуса.
const CX = -4.5;
const R = 2.5;
const GX0 = -0.5; // сдвиг графика по X; θ откладывается как GX0 + θ (1 единица = 1 радиан)

export default {
  id: 'unitcircle',
  title: 'Единичная окружность, sin и cos',
  section: 'Тригонометрия',
  latex: () => '\\sin\\theta = y,\\quad \\cos\\theta = x,\\quad \\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}',
  intro: 'Точка движется по окружности. Её координаты — cos θ (по горизонтали) и sin θ (по вертикали). Справа тот же sin θ нарисован как график: каждая высота на окружности переносится в волну.',
  view: { pos: [-0.5, 0, 22], target: [-0.5, 0, 0] },
  controls: [
    { type: 'slider', key: 'angle', label: 'Угол θ, градусы', min: 0, max: 360, step: 1, value: 45 },
    { type: 'toggle', key: 'anim', label: 'Анимация (точка вращается)', value: false },
  ],
  quiz: {
    q: 'Чему равен sin 90°?',
    options: ['0', '1', '−1', '1/2'],
    answer: 1,
    explain: 'При θ = 90° точка находится на вершине окружности, её y-координата равна 1.',
  },
  build(p, { root }) {
    const staticG = new THREE.Group();
    const dyn = new THREE.Group();
    root.add(staticG, dyn);

    // Окружность и оси.
    const circ = [];
    for (let i = 0; i <= 160; i++) {
      const t = (i / 160) * Math.PI * 2;
      circ.push(new THREE.Vector3(CX + R * Math.cos(t), R * Math.sin(t), 0));
    }
    put(staticG, tube(circ, 0x58708f, 0.025));
    put(staticG, polyline([new THREE.Vector3(CX - R - 1, 0, 0), new THREE.Vector3(CX + R + 1, 0, 0)], 0x8b98a8));
    put(staticG, polyline([new THREE.Vector3(CX, -R - 0.8, 0), new THREE.Vector3(CX, R + 0.8, 0)], 0x8b98a8));
    put(staticG, label('x', new THREE.Vector3(CX + R + 1.3, -0.3, 0), { size: 0.45, color: '#ff6b6b' }));
    put(staticG, label('y', new THREE.Vector3(CX + 0.35, R + 1, 0), { size: 0.45, color: '#6bff8a' }));
    put(staticG, label('0', new THREE.Vector3(CX - 0.35, -0.35, 0), { size: 0.4, color: '#8b98a8' }));

    // График sin θ для θ ∈ [0, 2π].
    const wave = [];
    for (let i = 0; i <= 200; i++) {
      const th = (i / 200) * Math.PI * 2;
      wave.push(new THREE.Vector3(GX0 + th, R * Math.sin(th), 0));
    }
    put(staticG, tube(wave, 0x4cc9f0, 0.035));
    put(staticG, polyline([new THREE.Vector3(GX0, 0, 0), new THREE.Vector3(GX0 + Math.PI * 2 + 0.3, 0, 0)], 0x8b98a8));
    put(staticG, label('θ', new THREE.Vector3(GX0 + Math.PI * 2 + 0.5, -0.4, 0), { size: 0.45, color: '#8b98a8' }));
    put(staticG, label('sin θ', new THREE.Vector3(GX0 - 0.2, R + 0.8, 0), { size: 0.5, color: '#4cc9f0' }));

    const theta0 = (p.angle * Math.PI) / 180;
    const drawAt = (th) => {
      dyn.clear();
      const c = new THREE.Vector3(CX, 0, 0);
      const P = new THREE.Vector3(CX + R * Math.cos(th), R * Math.sin(th), 0);
      const Px = new THREE.Vector3(P.x, 0, 0);
      const Q = new THREE.Vector3(GX0 + th, R * Math.sin(th), 0);
      put(dyn, rod(c, P, 0.03, 0xffffff));
      put(dyn, rod(c, Px, 0.05, 0xff6b6b));        // cos θ — проекция на ось x
      put(dyn, rod(Px, P, 0.05, 0x6bff8a));        // sin θ — проекция на ось y
      put(dyn, rod(P, Q, 0.02, 0xffd166));         // перенос высоты на график
      put(dyn, marker(P, 0xffd166, 0.13));
      put(dyn, marker(Q, 0x4cc9f0, 0.11));
      put(dyn, label('cos', new THREE.Vector3((c.x + Px.x) / 2, -0.4, 0), { size: 0.4, color: '#ff6b6b' }));
      put(dyn, label('sin', new THREE.Vector3(P.x + 0.5, P.y / 2, 0), { size: 0.4, color: '#6bff8a' }));
    };

    const html = (th) => {
      const s = Math.sin(th);
      const co = Math.cos(th);
      const tanStr = Math.abs(co) < 1e-6 ? 'не определён' : fmt(s / co, 3);
      const deg = ((th * 180) / Math.PI) % 360;
      return `θ = <b>${fmt(deg, 1)}°</b> = ${fmt(th, 3)} рад<br>` +
        `cos θ = <b>${fmt(co, 3)}</b>, sin θ = <b>${fmt(s, 3)}</b><br>` +
        `tg θ = ${tanStr}`;
    };

    drawAt(theta0);
    return {
      html: html(theta0),
      update: (t) => {
        if (!p.anim) return undefined;
        const th = (theta0 + t * 0.8) % (Math.PI * 2);
        drawAt(th);
        return html(th);
      },
    };
  },
};
