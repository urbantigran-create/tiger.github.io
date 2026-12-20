import * as THREE from 'three';
import { rod, marker, label, put, clear } from '../helpers.js';
import { fmt } from '../mathutil.js';
import {
  CX, U, TAU, GX0, P2, normAngle, sgn, circleXY, ring, axesThrough, graphTubes, quadrantText,
} from './trigcommon.js';

// Угол, который сейчас нарисован: нужен, чтобы перетаскивание попадало в жёлтую точку.
let shownTheta = Math.PI / 4;
const LIMIT = 4; // за этими пределами линии tg/ctg/sec/cosec не рисуем

export default {
  id: 'unitcircle',
  title: 'Единичная окружность, sin и cos',
  section: 'Тригонометрия',
  latex: () => '\\cos\\theta = x,\\quad \\sin\\theta = y,\\quad \\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}',
  intro: 'Точка P движется по окружности радиуса 1. Её координаты — cos θ (по горизонтали) и sin θ (по вертикали). Тяните жёлтую точку мышью, задайте угол ползунком или включите анимацию. Справа тот же sin θ нарисован волной.',
  view: { pos: [-0.5, 0, 22], target: [-0.5, 0, 0] },
  controls: [
    { type: 'slider', key: 'angle', label: 'Угол θ, градусы', min: 0, max: 360, step: 1, value: 45 },
    { type: 'slider', key: 'speed', label: 'Скорость анимации, °/с', min: -180, max: 360, step: 5, value: 60 },
    { type: 'toggle', key: 'anim', label: 'Анимация (точка движется)', value: false },
    { type: 'toggle', key: 'lines', label: 'Линии tg, ctg, sec, cosec', value: false },
    { type: 'toggle', key: 'rad', label: 'Показывать радианы', value: true },
  ],
  quiz: {
    q: 'Чему равен sin 90°?',
    options: ['0', '1', '−1', '1/2'],
    answer: 1,
    explain: 'При θ = 90° точка P находится на вершине окружности, её y-координата равна 1.',
  },

  // Перетаскивание жёлтой точки мышью: угол пересчитывается по положению курсора.
  attach(api) {
    const { canvas, camera } = api;
    const ndc = new THREE.Vector2();
    const ray = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hit = new THREE.Vector3();
    let dragging = false;

    const pointOnPlane = (e) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null;
    };
    const onDown = (e) => {
      const q = pointOnPlane(e);
      if (!q) return;
      const [hx, hy] = circleXY(shownTheta);
      if (Math.hypot(q.x - hx, q.y - hy) < 0.5) {
        dragging = true;
        api.orbit.enabled = false; // не вращать сцену во время перетаскивания
        e.stopImmediatePropagation();
        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
      }
    };
    const onMove = (e) => {
      if (!dragging) return;
      const q = pointOnPlane(e);
      if (!q) return;
      let deg = (Math.atan2(q.y, q.x - CX) * 180) / Math.PI;
      deg = Math.round(normAngle((deg * Math.PI) / 180) * 180 / Math.PI) % 360;
      if (deg !== api.getParams().angle) api.setParam('angle', deg);
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      api.orbit.enabled = true;
    };
    canvas.addEventListener('pointerdown', onDown, { capture: true });
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    return () => {
      canvas.removeEventListener('pointerdown', onDown, { capture: true });
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      api.orbit.enabled = true;
    };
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

    // Синусоида справа: x = GX0 + θ, y = U·sin θ (тот же масштаб, что у окружности).
    graphTubes(staticG, (x) => Math.sin(x), 0, TAU, 220, { color: 0x4cc9f0, width: 0.035, xOffset: GX0 });
    put(staticG, label('sin θ', P2(GX0 - 0.2, U + 0.8, 0), { size: 0.5, color: '#4cc9f0' }));
    put(staticG, label('θ', P2(GX0 + TAU + 0.5, -0.4, 0), { size: 0.45, color: '#8b98a8' }));

    const th0 = (p.angle * Math.PI) / 180;

    const draw = (th) => {
      clear(dyn);
      shownTheta = th;
      const c = P2(CX, 0);
      const [px, py] = circleXY(th);
      const P = P2(px, py);
      const Px = P2(px, 0);
      const Q = P2(GX0 + th, U * Math.sin(th));
      const s = Math.sin(th);
      const co = Math.cos(th);

      put(dyn, rod(c, P, 0.03, 0xffffff));
      put(dyn, rod(c, Px, 0.06, 0xff6b6b));   // cos θ — проекция на ось x
      put(dyn, rod(Px, P, 0.06, 0x6bff8a));   // sin θ — проекция на ось y
      put(dyn, rod(P, Q, 0.02, 0xffd166));    // перенос sin θ на график
      put(dyn, marker(P, 0xffd166, 0.15));    // ручка для перетаскивания
      put(dyn, marker(Q, 0x4cc9f0, 0.11));
      put(dyn, label('cos θ', P2((CX + Px.x) / 2, -0.45), { size: 0.4, color: '#ff6b6b' }));
      put(dyn, label('sin θ', P2(P.x + 0.7, P.y / 2), { size: 0.4, color: '#6bff8a' }));
      put(dyn, label('P', P2(P.x + 0.35, P.y + 0.35), { size: 0.4, color: '#ffd166' }));

      if (p.lines) {
        // tg θ — на касательной x = 1: луч OP продлён до этой прямой.
        const tanV = Math.abs(co) < 1e-9 ? NaN : s / co;
        put(dyn, rod(P2(CX + U, -2 * U), P2(CX + U, 2 * U), 0.012, 0x3a4a5e));
        if (Number.isFinite(tanV) && Math.abs(tanV) <= LIMIT) {
          const T = P2(CX + U, U * tanV);
          put(dyn, rod(c, T, 0.03, 0xff9f43));
          put(dyn, marker(T, 0xff9f43, 0.09));
          put(dyn, label('tg θ', P2(CX + U + 0.5, U * tanV), { size: 0.4, color: '#ff9f43' }));
        }
        // ctg θ — на касательной y = 1.
        const cotV = Math.abs(s) < 1e-9 ? NaN : co / s;
        put(dyn, rod(P2(CX - 2 * U, U), P2(CX + 2 * U, U), 0.012, 0x3a4a5e));
        if (Number.isFinite(cotV) && Math.abs(cotV) <= LIMIT) {
          const K = P2(CX + U * cotV, U);
          put(dyn, rod(c, K, 0.03, 0xb388ff));
          put(dyn, marker(K, 0xb388ff, 0.09));
          put(dyn, label('ctg θ', P2(K.x, U + 0.4), { size: 0.4, color: '#b388ff' }));
        }
        // sec θ — отрезок на оси x длины 1/cos; cosec θ — на оси y длины 1/sin.
        const secV = Math.abs(co) < 1e-9 ? NaN : 1 / co;
        if (Number.isFinite(secV) && Math.abs(secV) <= LIMIT) {
          put(dyn, rod(c, P2(CX + U * secV, 0), 0.04, 0x3fb950));
          put(dyn, label('sec', P2(CX + U * secV, -0.45), { size: 0.4, color: '#3fb950' }));
        }
        const cscV = Math.abs(s) < 1e-9 ? NaN : 1 / s;
        if (Number.isFinite(cscV) && Math.abs(cscV) <= LIMIT) {
          put(dyn, rod(c, P2(CX, U * cscV), 0.04, 0xff5fd2));
          put(dyn, label('cosec', P2(CX - 0.7, U * cscV), { size: 0.4, color: '#ff5fd2' }));
        }
      }
    };

    const html = (th) => {
      const s = Math.sin(th);
      const co = Math.cos(th);
      const deg = (normAngle(th) * 180) / Math.PI;
      const f = (v) => (Number.isFinite(v) ? fmt(v, 3) : 'не определён');
      const tanV = Math.abs(co) < 1e-9 ? NaN : s / co;
      const cotV = Math.abs(s) < 1e-9 ? NaN : co / s;
      let out = `θ = <b>${fmt(deg, 1)}°</b>` + (p.rad ? ` = <b>${fmt(normAngle(th), 3)}</b> рад` : '') + `<br>` +
        `cos θ = <b>${f(co)}</b>, sin θ = <b>${f(s)}</b><br>` +
        `tg θ = ${f(tanV)}`;
      if (p.lines) out += `, ctg θ = ${f(cotV)}, sec θ = ${f(1 / co)}, cosec θ = ${f(1 / s)}`;
      out += `<br><span style="color:#8b98a8">знаки: cos ${sgn(co)}, sin ${sgn(s)} — ${quadrantText(th)}</span>`;
      return out;
    };

    draw(th0);
    return {
      html: html(th0),
      update: (t) => {
        if (!p.anim) return undefined;
        const th = normAngle(th0 + ((p.speed * Math.PI) / 180) * t);
        draw(th);
        return html(th);
      },
    };
  },
};
