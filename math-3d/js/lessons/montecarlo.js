import * as THREE from 'three';
import { tube, label, polyline, put } from '../helpers.js';
import { fmt, mulberry32 } from '../mathutil.js';

const S = 5; // размер квадрата в мировых единицах

export default {
  id: 'montecarlo',
  title: 'Метод Монте-Карло: оценка числа π',
  section: 'Вероятность и статистика',
  latex: () => '\\frac{S_{\\text{круга}}}{S_{\\text{квадрата}}} = \\frac{\\pi r^2}{(2r)^2} = \\frac{\\pi}{4} \\;\\Rightarrow\\; \\pi \\approx 4\\cdot\\frac{m}{n}',
  intro: 'Бросаем случайные точки в квадрат 1×1 и считаем, сколько попало внутрь четверти круга радиуса 1. Доля попаданий равна π/4. Значит π ≈ 4·m/n. Точность растёт с числом точек.',
  view: { pos: [2.5, 2.5, 13], target: [2.5, 2.5, 0] },
  controls: [
    { type: 'slider', key: 'n', label: 'Число точек n', min: 100, max: 5000, step: 100, value: 1500 },
    { type: 'slider', key: 'seed', label: 'Зерно случайности (seed)', min: 1, max: 100, step: 1, value: 3 },
    { type: 'toggle', key: 'anim', label: 'Анимация: точки появляются', value: true },
  ],
  quiz: {
    q: 'Почему метод Монте-Карло даёт оценку π?',
    options: [
      'Потому что площадь четверти круга относится к площади квадрата как π/4',
      'Потому что π — рациональное число',
      'Потому что все точки всегда попадают в круг',
      'Потому что используется формула Эйлера',
    ],
    answer: 0,
    explain: 'Доля точек, попавших в четверть круга, стремится к отношению площадей π/4.',
  },
  build(p, { root }) {
    const n = Math.round(p.n);
    const rng = mulberry32(p.seed);
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    // prefix[k] — число точек внутри круга среди первых k.
    const prefix = new Uint32Array(n + 1);
    const inside = new THREE.Color(0x3fb950);
    const outside = new THREE.Color(0xff6b6b);
    for (let i = 0; i < n; i++) {
      const x = rng();
      const y = rng();
      const inCircle = x * x + y * y <= 1;
      prefix[i + 1] = prefix[i] + (inCircle ? 1 : 0);
      pos.set([x * S, y * S, 0], i * 3);
      const c = inCircle ? inside : outside;
      col.set([c.r, c.g, c.b], i * 3);
    }

    const group = new THREE.Group();
    root.add(group);
    // Квадрат и дуга четверти круга.
    put(group, polyline([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(S, 0, 0), new THREE.Vector3(S, S, 0),
      new THREE.Vector3(0, S, 0), new THREE.Vector3(0, 0, 0),
    ], 0x8b98a8));
    const arc = [];
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * (Math.PI / 2);
      arc.push(new THREE.Vector3(S * Math.cos(t), S * Math.sin(t), 0));
    }
    put(group, tube(arc, 0xffd166, 0.04));
    put(group, label('(0;0)', new THREE.Vector3(-0.35, -0.35, 0), { size: 0.4, color: '#8b98a8' }));
    put(group, label('1', new THREE.Vector3(S + 0.3, -0.3, 0), { size: 0.4, color: '#8b98a8' }));

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, vertexColors: true }));
    group.add(points);

    const estimate = (k) => {
      const m = prefix[k];
      const piHat = k ? (4 * m) / k : NaN;
      return { m, piHat };
    };
    const html = (k) => {
      const { m, piHat } = estimate(k);
      const err = Math.abs(piHat - Math.PI);
      return `Точек брошено: <b>${k}</b> из ${n}, внутри круга: <b>${m}</b><br>` +
        `π ≈ 4·${m}/${k} = <b>${fmt(piHat, 4)}</b><br>` +
        `Истинное π = 3,14159…, ошибка ≈ ${fmt(err, 4)}`;
    };

    let revealed = n;
    geo.setDrawRange(0, n);
    return {
      html: html(n),
      update: (t) => {
        if (!p.anim) return undefined;
        revealed = Math.min(n, Math.floor(t * 300));
        geo.setDrawRange(0, revealed);
        return revealed > 0 ? html(revealed) : 'Точки появятся через мгновение…';
      },
    };
  },
};
