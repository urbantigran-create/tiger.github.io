import * as THREE from 'three';
import { rod, marker, label, put, clear, polyline } from '../helpers.js';
import { fmt } from '../mathutil.js';
import { CX, U, TAU, P2, ring, axesThrough, circleXY } from './trigcommon.js';

const DEG = 180 / Math.PI;

export default {
  id: 'inverse',
  title: 'Обратные тригонометрические функции',
  section: 'Тригонометрия',
  latex: (p) => {
    if (p.fn === 'arcsin') return `\\arcsin\\,${fmt(p.v, 2)}`;
    if (p.fn === 'arccos') return `\\arccos\\,${fmt(p.v, 2)}`;
    return `\\arctan\\,${fmt(p.v * 3, 2)}`;
  },
  intro: 'Обратная функция отвечает на вопрос «какой угол?». Например, arcsin 0,5 — это угол, у которого синус равен 0,5. На окружности ищем точки пересечения прямой с окружностью и выбираем главное значение.',
  view: { pos: [-0.5, 0, 22], target: [-0.5, 0, 0] },
  controls: [
    {
      type: 'select', key: 'fn', label: 'Функция', value: 'arcsin',
      options: [
        { value: 'arcsin', label: 'arcsin' },
        { value: 'arccos', label: 'arccos' },
        { value: 'arctan', label: 'arctg' },
      ],
    },
    { type: 'slider', key: 'v', label: 'Значение аргумента v (для arctg: v·3)', min: -1, max: 1, step: 0.01, value: 0.5 },
  ],
  quiz: {
    q: 'Чему равен arccos 0?',
    options: ['0', 'π/2', 'π', '−π/2'],
    answer: 1,
    explain: 'Угол, косинус которого равен 0, — это π/2 (90°). Главное значение arccos лежит в [0, π].',
  },

  build(p, { root }) {
    const g = new THREE.Group();
    root.add(g);
    const staticG = new THREE.Group();
    const dyn = new THREE.Group();
    g.add(staticG, dyn);

    ring(staticG);
    axesThrough(staticG);
    put(staticG, label('r = 1', P2(CX + U + 0.1, 0.35), { size: 0.4, color: '#8b98a8' }));

    const O = P2(CX, 0);
    const v = p.v;
    let html = '';

    if (p.fn === 'arcsin' || p.fn === 'arccos') {
      // arcsin: горизонтальная прямая y = v; arccos: вертикальная x = v.
      const horiz = p.fn === 'arcsin';
      const lineFrom = horiz ? P2(CX - U - 1, v * U) : P2(CX + v * U, -U - 1);
      const lineTo = horiz ? P2(CX + U + 1, v * U) : P2(CX + v * U, U + 1);
      put(dyn, polyline([lineFrom, lineTo], 0xffd166));
      const inRange = Math.abs(v) <= 1;
      if (inRange) {
        const r = Math.sqrt(1 - v * v);
        // На окружности два угла с одинаковым значением; при |v| = 1 они совпадают.
        const edge = Math.abs(Math.abs(v) - 1) < 1e-9;
        const sols = edge
          ? [horiz ? Math.asin(v) : Math.acos(v)]
          : horiz
            ? [Math.asin(v), Math.PI - Math.asin(v)]
            : [Math.acos(v), -Math.acos(v)];
        const main = horiz ? Math.asin(v) : Math.acos(v);
        // Точки пересечения прямой с окружностью.
        for (const t of sols) {
          const [x, y] = circleXY(t);
          const isMain = Math.abs(t - main) < 1e-9;
          put(dyn, rod(O, P2(x, y), isMain ? 0.05 : 0.02, isMain ? 0xffd166 : 0x8b98a8));
          put(dyn, marker(P2(x, y), isMain ? 0xffd166 : 0x8b98a8, isMain ? 0.13 : 0.09));
        }
        // Дуга главного значения от 0.
        const arc = [];
        const steps = 60;
        for (let i = 0; i <= steps; i++) {
          const t = (main * i) / steps;
          arc.push(P2(CX + 0.7 * Math.cos(t), 0.7 * Math.sin(t)));
        }
        if (Math.abs(main) > 1e-6) {
          for (let i = 0; i < arc.length - 1; i++) {
            put(dyn, rod(arc[i], arc[i + 1], 0.03, 0xffd166));
          }
        }
        put(dyn, label(horiz ? 'arcsin v' : 'arccos v', P2(CX + 1.05, 0.9), { size: 0.45, color: '#ffd166' }));
        html = `${horiz ? 'arcsin' : 'arccos'}(${fmt(v, 2)}) = <b>${fmt(main, 4)}</b> рад = <b>${fmt(main * DEG, 2)}°</b><br>` +
          `Углы на окружности с тем же значением: ${sols.map((t) => `${fmt(t * DEG, 1)}°`).join(' и ')}.<br>` +
          `<span style="color:#8b98a8">Главное значение: ${horiz ? '[−90°; 90°]' : '[0°; 180°]'}.</span>`;
        if (r < 1e-9) html += '<br><span class="ok">Касание: одна точка.</span>';
      } else {
        html = `<span class="bad">${horiz ? 'arcsin' : 'arccos'} определён только на [−1; 1]</span>. Прямая не пересекает окружность.`;
      }
    } else {
      // arctg: касательная x = 1; значение t = v·3.
      const t = v * 3;
      put(dyn, polyline([P2(CX + U, -2.2 * U), P2(CX + U, 2.2 * U)], 0xffd166));
      const T = P2(CX + U, U * t);
      const angle = Math.atan(t);
      put(dyn, rod(O, T, 0.04, 0xffd166));
      put(dyn, marker(T, 0xffd166, 0.12));
      const arc = [];
      for (let i = 0; i <= 60; i++) {
        const a = (angle * i) / 60;
        arc.push(P2(CX + 0.7 * Math.cos(a), 0.7 * Math.sin(a)));
      }
      for (let i = 0; i < arc.length - 1; i++) {
        if (Math.abs(angle) > 1e-6) put(dyn, rod(arc[i], arc[i + 1], 0.03, 0xffd166));
      }
      put(dyn, label(`tg θ = ${fmt(t, 2)}`, P2(CX + U + 0.9, U * t), { size: 0.45, color: '#ffd166' }));
      html = `arctg(${fmt(t, 2)}) = <b>${fmt(angle, 4)}</b> рад = <b>${fmt(angle * DEG, 2)}°</b><br>` +
        `Главное значение: (−90°; 90°). Касательная x = 1 — это тангенс угла на окружности.`;
    }

    return { html };
  },
};
