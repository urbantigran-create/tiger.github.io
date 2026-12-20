// Оболочка сайта: выбор класса, список тем, страница темы с объяснением,
// 3D-урок (если есть) и внешние материалы. Хеш-маршруты: #/, #/grade/N, #/topic/ID, #/search/текст.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GRADES, SECTIONS, TOPICS, TOPIC_BY_ID, topicsForGrade } from './curriculum.js';
import { LESSONS } from './lessons/index.js';
import { makeControl, el } from './ui.js';
import { clear } from './helpers.js';
import { progressBox, readinessRow, renderPractice } from './practice/practiceUi.js';

const $ = (sel) => document.querySelector(sel);
const VIEWS = { home: $('#view-home'), grade: $('#view-grade'), topic: $('#view-topic') };
const gradeNav = $('#gradeNav');
const searchEl = $('#search');
const stage = $('#stage');
const canvas = stage.querySelector('canvas');
const formulaEl = $('#formula');
const readoutEl = $('#readout');
const controlsEl = $('#controls');
const quizEl = $('#quiz');
const topicGrid = $('#topicGrid');

const GRADE_BY_N = Object.fromEntries(GRADES.map((g) => [g.n, g]));
const SECTION_BY_ID = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));
const VISITED_KEY = 'math1-11.visited';
const visited = new Set(JSON.parse(localStorage.getItem(VISITED_KEY) || '[]'));

// --- 3D-сцена (создаётся один раз, используется на странице темы) -----------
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

function resize() {
  const w = Math.max(1, stage.clientWidth);
  const h = Math.max(1, stage.clientHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);

// --- Состояние 3D-урока ----------------------------------------------------
let current = null;      // объект урока из LESSONS
let params = {};
let liveUpdate = null;
let liveDetach = null;
let lastReadout = '';
let startedAt = 0;
let elapsed = 0;
const clock = new THREE.Clock();

// API, которым пользуются уроки.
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

function setReadout(html) {
  lastReadout = html;
  readoutEl.innerHTML = html;
}

function renderFormula() {
  const tex = typeof current.latex === 'function' ? current.latex(params) : current.latex;
  formulaEl.innerHTML = '';
  try {
    katex.render(tex, formulaEl, { displayMode: true, throwOnError: false });
  } catch {
    formulaEl.textContent = tex;
  }
}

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

// Поднимает 3D-урок на странице темы; возвращает false, если урока нет.
function mountLesson(id) {
  liveDetach?.();
  liveDetach = null;
  current = id ? LESSONS[id] : null;
  if (!current) {
    topicGrid.classList.add('no3d');
    clear(root);
    liveUpdate = null;
    return false;
  }
  topicGrid.classList.remove('no3d');
  $('#intro').textContent = current.intro || '';
  $('#section-name').textContent = '3D-модель: ' + (current.title || '');
  if (current.view) {
    camera.position.set(...current.view.pos);
    orbit.target.set(...current.view.target);
    orbit.update();
  }
  liveDetach = current.attach ? current.attach(api) : null;
  buildControls();
  buildQuiz();
  rebuild();
  return true;
}

// --- Вспомогательные элементы страниц -----------------------------------------
function host(u) {
  try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function topicCard(t) {
  const sec = SECTION_BY_ID[t.section];
  const card = el('a', 'card' + (visited.has(t.id) ? ' done' : ''));
  card.href = '#/topic/' + t.id;
  card.style.setProperty('--c', GRADE_BY_N[t.grades[0]]?.color || '#ffb703');
  card.append(el('div', 'crumb', sec ? sec.icon + ' ' + sec.title : ''));
  card.append(el('h3', '', t.title));
  card.append(el('p', '', t.kid));
  const badges = el('div', 'badges');
  if (t.lesson) badges.append(el('span', 'badge d3', '3D'));
  if (t.links.length) badges.append(el('span', 'badge lnk', `ссылки: ${t.links.length}`));
  if (t.grades[0] !== t.grades[1]) badges.append(el('span', 'badge', `${t.grades[0]}–${t.grades[1]} классы`));
  card.append(badges);
  return card;
}

// --- Главная -------------------------------------------------------------------
function renderGradeNav(active) {
  gradeNav.innerHTML = '';
  for (const g of GRADES) {
    const b = el('button', g.n === active ? 'on' : '', String(g.n));
    b.style.setProperty('--c', g.color);
    b.title = g.name;
    b.setAttribute('aria-label', g.name);
    b.addEventListener('click', () => { location.hash = '#/grade/' + g.n; });
    gradeNav.append(b);
  }
}

function renderHome() {
  renderGradeNav(0);
  const grid = $('#gradeGrid');
  grid.innerHTML = '';
  for (const g of GRADES) {
    const topics = topicsForGrade(g.n);
    const card = el('a', 'grade-card');
    card.href = '#/grade/' + g.n;
    card.style.setProperty('--c', g.color);
    card.append(el('div', 'num', String(g.n)), el('div', 'gname', g.name), el('div', 'gmeta', `${topics.length} тем · ${topics.filter((t) => t.lesson).length} с 3D`));
    grid.append(card);
  }
  progressBox($('#progressBox'));
  const d3 = TOPICS.filter((t) => t.lesson).length;
  $('#homeNote').textContent = `Всего тем: ${TOPICS.length}. Из них с интерактивной 3D-моделью: ${d3}. У остальных — понятное объяснение и проверенные внешние материалы.`;
}

// --- Страница класса и поиска ----------------------------------------------------
function renderGrade(n) {
  const g = GRADE_BY_N[n];
  renderGradeNav(n);
  const head = $('#gradeHead');
  head.style.setProperty('--c', g.color);
  head.innerHTML = '';
  head.append(
    el('div', 'big', String(n)),
    el('div', '', ''),
  );
  head.lastChild.append(el('h1', '', g.name), el('p', '', `Тем в программе: ${topicsForGrade(n).length}. Нажми на карточку, чтобы открыть объяснение.`));
  head.append(el('a', 'back-home', '← все классы'));
  head.lastChild.href = '#/';
  renderTopicList(topicsForGrade(n), true);
}

function renderSearch(q) {
  renderGradeNav(0);
  const query = q.trim().toLowerCase();
  const found = TOPICS.filter((t) => [t.title, t.kid].join(' ').toLowerCase().includes(query));
  const head = $('#gradeHead');
  head.style.removeProperty('--c');
  head.innerHTML = '';
  const box = el('div', '');
  box.append(el('h1', '', `Поиск: «${q}»`), el('p', '', `Найдено тем: ${found.length}`));
  head.append(box);
  renderTopicList(found, false);
}

function renderTopicList(topics, bySection) {
  const body = $('#gradeBody');
  body.innerHTML = '';
  if (!topics.length) {
    body.append(el('div', 'empty', 'Ничего не найдено. Попробуй другое слово.'));
    return;
  }
  if (!bySection) {
    const cards = el('div', 'cards');
    topics.forEach((t) => cards.append(topicCard(t)));
    body.append(cards);
    return;
  }
  for (const sec of SECTIONS) {
    const list = topics.filter((t) => t.section === sec.id);
    if (!list.length) continue;
    const block = el('div', 'section-block');
    block.append(el('h2', '', `${sec.icon} ${sec.title}`));
    const cards = el('div', 'cards');
    list.forEach((t) => cards.append(topicCard(t)));
    block.append(cards);
    body.append(block);
  }
}

// --- Страница темы -----------------------------------------------------------------
function renderTopic(id) {
  const t = TOPIC_BY_ID[id];
  if (!t) { location.hash = '#/'; return; }
  visited.add(id);
  localStorage.setItem(VISITED_KEY, JSON.stringify([...visited]));
  renderGradeNav(t.grades[0]);
  const sec = SECTION_BY_ID[t.section];
  const gradeLabel = t.grades[0] === t.grades[1] ? `${t.grades[0]} класс` : `${t.grades[0]}–${t.grades[1]} классы`;
  const meta = $('#topicMeta');
  meta.innerHTML = '';
  meta.append(el('span', 'pill', gradeLabel), el('span', 'badge', sec ? sec.icon + ' ' + sec.title : ''));
  $('#title').textContent = t.title;
  $('#kidText').textContent = t.kid;
  $('#backLink').textContent = `← ${t.grades[0]} класс`;
  $('#backLink').href = '#/grade/' + t.grades[0];
  $('#section-name').textContent = sec ? sec.title : '';
  $('#intro').textContent = '';
  $('#readiness').innerHTML = '';
  $('#readiness').append(readinessRow(t));
  renderPractice($('#practiceSec'), t, t.grades[0], (id) => { location.hash = '#/topic/' + id; });
  const videos = $('#videos');
  videos.innerHTML = '';
  const q = encodeURIComponent(`${t.title} математика ${t.grades[0]} класс`);
  const v = el('a', 'link');
  v.href = `https://www.youtube.com/results?search_query=${q}`;
  v.target = '_blank';
  v.rel = 'noopener noreferrer';
  v.append(el('div', 'host', 'youtube.com · поиск'), el('div', 'lt', `Поиск видео: «${t.title}»`), el('div', 'go', 'Открыть результаты поиска ↗'));
  videos.append(v);
  const has3d = mountLesson(t.lesson);
  if (!has3d) {
    $('#section-name').textContent = '';
    $('#formula').innerHTML = '';
    $('#readout').textContent = '';
    $('#controls').innerHTML = '';
    $('#quiz').innerHTML = '';
  }
  const links = $('#links');
  links.innerHTML = '';
  if (!t.links.length) {
    links.append(el('div', 'empty', 'Для этой темы пока нет проверенных внешних материалов.'));
  }
  for (const l of t.links) {
    const a = el('a', 'link');
    a.href = l.u;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.append(el('div', 'host', host(l.u)), el('div', 'lt', l.t), el('div', 'go', 'Открыть сайт ↗'));
    links.append(a);
  }
  document.title = `${t.title} · Математика 1–11`;
}

// --- Маршрутизация -----------------------------------------------------------------
function show(name) {
  for (const [k, v] of Object.entries(VIEWS)) v.hidden = k !== name;
}

function route() {
  const hash = decodeURIComponent(location.hash.slice(1) || '/');
  const parts = hash.split('/').filter(Boolean);
  searchEl.value = parts[0] === 'search' ? parts.slice(1).join('/') : searchEl.value;
  if (parts[0] === 'grade' && GRADE_BY_N[+parts[1]]) {
    show('grade');
    renderGrade(+parts[1]);
    document.title = `${GRADE_BY_N[+parts[1]].name} · Математика 1–11`;
  } else if (parts[0] === 'topic' && parts[1]) {
    show('topic');
    renderTopic(parts[1]);
  } else if (parts[0] === 'search') {
    show('grade');
    renderSearch(parts.slice(1).join('/'));
  } else {
    show('home');
    renderHome();
    document.title = 'Математика 1–11 класс в 3D';
  }
  window.scrollTo({ top: 0 });
}

searchEl.addEventListener('input', () => {
  const q = searchEl.value.trim();
  location.hash = q ? '#/search/' + encodeURIComponent(q) : '#/';
});

// Поиск по Enter/очистке тоже срабатывает через input; маршрут — по хешу.
window.addEventListener('hashchange', route);

// --- Цикл анимации --------------------------------------------------------------
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);
  elapsed += dt;
  if (current && !VIEWS.topic.hidden) {
    if (liveUpdate) {
      const html = liveUpdate(elapsed - startedAt, dt);
      if (typeof html === 'string' && html !== lastReadout) setReadout(html);
    }
    orbit.update();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}

route();
frame();

// Отладочный хук для автотестов.
window.math3d = {
  api,
  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  },
};
