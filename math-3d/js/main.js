// Оболочка приложения: сцена three.js, оглавление, панель параметров, квиз и цикл анимации.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SECTIONS } from './catalog.js';
import { LESSONS } from './lessons/index.js';
import { makeControl, el } from './ui.js';
import { clear } from './helpers.js';

const DEFAULT_LESSON = 'fractions';
const VISITED_KEY = 'math3d.visited';

const $ = (sel) => document.querySelector(sel);
const stage = $('#stage');
const canvas = stage.querySelector('canvas');
const treeEl = $('#tree');
const formulaEl = $('#formula');
const readoutEl = $('#readout');
const controlsEl = $('#controls');
const quizEl = $('#quiz');
const searchEl = $('#search');
const progressEl = $('#progress');

// --- Сцена -------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1117);
const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 1000);
camera.position.set(6, 5, 10);
const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(6, 12, 8);
scene.add(sun);
const root = new THREE.Group();
scene.add(root);

// API, которым пользуются уроки: сцена, камера, орбита, чтение/запись параметров.
const api = {
  root,
  camera,
  canvas,
  orbit,
  getParams: () => params,
  setParam(key, value) {
    params[key] = value;
    controlsEl.querySelector(`[data-key="${key}"]`)?.setValue?.(value);
    rebuild();
  },
};

function resize() {
  const w = Math.max(1, stage.clientWidth);
  const h = Math.max(1, stage.clientHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

// --- Состояние ---------------------------------------------------------
let current = null;
let params = {};
let liveUpdate = null;
let lastReadout = '';
let startedAt = 0;
let liveDetach = null;
const visited = new Set(JSON.parse(localStorage.getItem(VISITED_KEY) || '[]'));
const clock = new THREE.Clock();
let elapsed = 0;

function setReadout(html) {
  lastReadout = html;
  readoutEl.innerHTML = html;
}

function renderFormula() {
  const tex = typeof current.latex === 'function' ? current.latex(params) : current.latex;
  try {
    katex.render(tex, formulaEl, { displayMode: true, throwOnError: false });
  } catch {
    formulaEl.textContent = tex;
  }
}

// Перестраивает сцену урока по текущим параметрам.
function rebuild() {
  if (!current) return;
  renderFormula();
  clear(root);
  liveUpdate = null;
  startedAt = elapsed;
  const res = current.build(params, api);
  liveUpdate = typeof res?.update === 'function' ? res.update : null;
  setReadout(res?.html ?? '');
}

function buildControls() {
  controlsEl.innerHTML = '';
  params = {};
  const defs = current.controls || [];
  for (const d of defs) params[d.key] = d.value;
  for (const d of defs) {
    controlsEl.append(makeControl(d, params[d.key], (v) => {
      params[d.key] = v;
      rebuild();
    }));
  }
  if (defs.length) {
    const reset = el('button', 'reset', 'Сбросить параметры');
    reset.addEventListener('click', () => { buildControls(); rebuild(); });
    controlsEl.append(reset);
  }
}

function buildQuiz() {
  quizEl.innerHTML = '';
  const q = current.quiz;
  if (!q) return;
  quizEl.append(el('h3', '', 'Проверь себя'), el('p', '', q.q));
  const feedback = el('div', 'feedback');
  q.options.forEach((opt, i) => {
    const btn = el('button', 'opt', opt);
    btn.addEventListener('click', () => {
      const ok = i === q.answer;
      feedback.className = 'feedback ' + (ok ? 'ok' : 'bad');
      feedback.textContent = (ok ? 'Верно! ' : 'Пока нет. ') + q.explain;
    });
    quizEl.append(btn);
  });
  quizEl.append(feedback);
}

function updateProgress() {
  const total = SECTIONS.reduce((n, s) => n + s.subs.length, 0);
  const ready = new Set(SECTIONS.flatMap((s) => s.subs.map((x) => x.lesson).filter(Boolean))).size;
  progressEl.innerHTML = '';
  progressEl.append(
    el('div', '', `Интерактивных уроков: ${Object.keys(LESSONS).length} (покрывают ${ready} тем из ${total})`),
    el('div', '', `Открыто вами: ${visited.size}`),
  );
}

function openLesson(id) {
  const lesson = LESSONS[id] || LESSONS[DEFAULT_LESSON];
  current = lesson;
  visited.add(lesson.id);
  localStorage.setItem(VISITED_KEY, JSON.stringify([...visited]));
  $('#section-name').textContent = lesson.section;
  $('#title').textContent = lesson.title;
  $('#intro').textContent = lesson.intro;
  if (lesson.view) {
    camera.position.set(...lesson.view.pos);
    orbit.target.set(...lesson.view.target);
    orbit.update();
  }
  liveDetach?.();
  liveDetach = lesson.attach ? lesson.attach(api) : null;
  buildControls();
  buildQuiz();
  rebuild();
  renderTree(searchEl.value);
  updateProgress();
  document.title = `${lesson.title} · Математика в 3D`;
}

// --- Оглавление ---------------------------------------------------------
function renderTree(filter = '') {
  treeEl.innerHTML = '';
  const q = filter.trim().toLowerCase();
  for (const sec of SECTIONS) {
    const subs = sec.subs.filter((s) => !q || s.title.toLowerCase().includes(q) || sec.title.toLowerCase().includes(q));
    if (!subs.length) continue;
    treeEl.append(el('div', 'sec', sec.title));
    for (const s of subs) {
      const lesson = s.lesson ? LESSONS[s.lesson] : null;
      const btn = el('button', 'sub ' + (lesson ? 'ready' : 'plan'));
      btn.append(document.createTextNode(s.title));
      if (lesson) {
        if (current?.id === lesson.id) btn.classList.add('active');
        if (visited.has(lesson.id)) btn.classList.add('done');
        btn.addEventListener('click', () => { location.hash = lesson.id; });
        btn.append(el('span', 'badge', '3D'));
      } else {
        btn.disabled = true;
        btn.title = 'Тема в плане: интерактивный урок ещё не создан';
        btn.append(el('span', 'badge', 'план'));
      }
      treeEl.append(btn);
    }
  }
}

searchEl.addEventListener('input', () => renderTree(searchEl.value));

function lessonFromHash() {
  return location.hash.slice(1) || DEFAULT_LESSON;
}
window.addEventListener('hashchange', () => openLesson(lessonFromHash()));

// --- Цикл анимации -------------------------------------------------------
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);
  elapsed += dt;
  if (liveUpdate) {
    const html = liveUpdate(elapsed - startedAt, dt);
    if (typeof html === 'string' && html !== lastReadout) setReadout(html);
  }
  orbit.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

openLesson(lessonFromHash());
frame();

// Отладочный хук для автотестов: проекция мировой точки в координаты страницы.
window.math3d = {
  api,
  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  },
};
