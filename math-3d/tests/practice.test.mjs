// Тесты учебной логики, генерации задач, проверки ответов, сессий и сохранения прогресса.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../js/practice/rng.js';
import { makeTask, GENERATED_TOPICS } from '../js/practice/generators.js';
import { parseAnswer, checkAnswer } from '../js/practice/check.js';
import { createSession, answer, next, isFinished, summary, SESSION_SIZE } from '../js/practice/session.js';
import * as P from '../js/practice/progress.js';
import { TOPICS, TOPIC_BY_ID, topicsForGrade } from '../js/curriculum.js';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
// Уроки импортируют three.js (браузерный модуль), поэтому реестр проверяем по исходнику.
const here = dirname(fileURLToPath(import.meta.url));
const registrySrc = readFileSync(join(here, '../js/lessons/index.js'), 'utf8');

// --- Генерация ---------------------------------------------------------------
test('генератор детерминирован при одном зерне', () => {
  const a = makeRng(7), b = makeRng(7);
  for (let i = 0; i < 20; i++) assert.equal(a.next(), b.next());
});

test('каждая тема с генератором выдаёт корректную задачу для всех классов ее диапазона', () => {
  for (const id of GENERATED_TOPICS) {
    const topic = TOPIC_BY_ID[id];
    assert.ok(topic, `тема ${id} есть в программе`);
    for (let g = topic.grades[0]; g <= topic.grades[1]; g++) {
      const rng = makeRng(g * 1000 + id.length);
      for (let i = 0; i < 40; i++) {
        const t = makeTask(id, rng, g);
        assert.ok(t.prompt && t.prompt.length > 5, `${id}: условие`);
        assert.ok(Number.isFinite(t.answer), `${id}: число в ответе (${t.prompt})`);
        assert.ok(t.steps.length > 0, `${id}: есть решение`);
        assert.ok(t.hint, `${id}: есть подсказка`);
      }
    }
  }
});

test('ответы генераторов проверяются самим собой (решение совпадает с answer)', () => {
  const rng = makeRng(99);
  for (const id of GENERATED_TOPICS) {
    const t = makeTask(id, rng, TOPIC_BY_ID[id].grades[0]);
    const shown = String(Number(t.answer.toFixed(3)));
    assert.equal(checkAnswer(t, shown).ok, true, `${id}: ${t.prompt}`);
  }
});

test('темы с генераторами существуют в программе', () => {
  for (const id of GENERATED_TOPICS) assert.ok(TOPIC_BY_ID[id], id);
});

// --- Проверка ответов ---------------------------------------------------------
test('parseAnswer понимает запятую, минус «−», пробелы и дроби', () => {
  assert.equal(parseAnswer('3,5'), 3.5);
  assert.equal(parseAnswer(' − 4 '), -4);
  assert.equal(parseAnswer('3/4'), 0.75);
  assert.equal(parseAnswer(''), null);
  assert.equal(parseAnswer('abc'), null);
  assert.equal(parseAnswer('1/0'), null);
});

test('checkAnswer с допуском и без', () => {
  const exact = { type: 'number', answer: 12, tol: 0 };
  assert.equal(checkAnswer(exact, '12').ok, true);
  assert.equal(checkAnswer(exact, '12,0').ok, true);
  assert.equal(checkAnswer(exact, '13').ok, false);
  const approx = { type: 'number', answer: 0.5, tol: 0.01 };
  assert.equal(checkAnswer(approx, '0,504').ok, true);
  assert.equal(checkAnswer(approx, '0,52').ok, false);
  const bad = checkAnswer(exact, 'двенадцать');
  assert.equal(bad.ok, false);
  assert.equal(bad.invalid, true);
});

test('текстовые ответы не чувствительны к регистру и пробелам', () => {
  const t = { type: 'text', accept: ['Прямая', 'прямая линия'] };
  assert.equal(checkAnswer(t, '  прямая ').ok, true);
  assert.equal(checkAnswer(t, 'Окружность').ok, false);
});

// --- Сессия -------------------------------------------------------------------
test('сессия: 5 задач, итог и идеальный результат', () => {
  let s = createSession('addsub20', 1, 5);
  assert.equal(s.tasks.length, SESSION_SIZE);
  while (!isFinished(s)) {
    const task = s.tasks[s.index];
    const r = answer(s, String(task.answer));
    assert.equal(r.result.ok, true);
    s = next(r.session);
  }
  const sum = summary(s);
  assert.equal(sum.correct, 5);
  assert.equal(sum.perfect, true);
});

test('сессия: неверный и пустой ответ засчитываются как ошибка', () => {
  const s = createSession('count', 1, 3);
  const wrong = answer(s, '999999');
  assert.equal(wrong.result.ok, false);
  const empty = answer(s, '');
  assert.equal(empty.result.invalid, true);
  assert.equal(summary({ ...s, results: [], tasks: s.tasks }).correct, 0);
});

// --- Прогресс ----------------------------------------------------------------
test('прогресс: очки, верные ответы и освоение темы', () => {
  let st = P.emptyState();
  st = P.recordAnswer(st, { topic: 'count', ok: true, day: '2026-12-20' });
  st = P.recordAnswer(st, { topic: 'count', ok: false, day: '2026-12-20' });
  assert.equal(st.attempts, 2);
  assert.equal(st.correct, 1);
  assert.equal(st.points, P.POINTS_CORRECT + 2 * P.POINTS_ATTEMPT);
  assert.equal(P.mastery(st, 'count'), null, 'меньше 3 ответов — освоение не считается');
  st = P.recordAnswer(st, { topic: 'count', ok: true, day: '2026-12-20' });
  assert.equal(P.mastery(st, 'count'), 67);
});

test('прогресс: состояние не мутируется', () => {
  const st = P.emptyState();
  P.recordAnswer(st, { topic: 'count', ok: true, day: '2026-12-20' });
  assert.equal(st.attempts, 0);
});

test('серия дней: продолжается, сбрасывается при разрыве, не растёт в тот же день', () => {
  let st = P.emptyState();
  st = P.recordAnswer(st, { topic: 'a', ok: true, day: '2026-12-01' });
  st = P.recordAnswer(st, { topic: 'a', ok: true, day: '2026-12-01' });
  assert.equal(st.streak, 1);
  st = P.recordAnswer(st, { topic: 'a', ok: true, day: '2026-12-02' });
  st = P.recordAnswer(st, { topic: 'a', ok: true, day: '2026-12-03' });
  assert.equal(st.streak, 3);
  assert.ok(st.achievements.includes('streak3'));
  st = P.recordAnswer(st, { topic: 'a', ok: true, day: '2026-12-10' });
  assert.equal(st.streak, 1);
});

test('достижения: первый ответ, исследователь, идеальная сессия', () => {
  let st = P.emptyState();
  st = P.recordAnswer(st, { topic: 'a', ok: true, day: '2026-12-20' });
  assert.ok(st.achievements.includes('first'));
  for (const t of ['a', 'b', 'c', 'd', 'e']) st = P.openTopic(st, { topic: t, day: '2026-12-20' });
  assert.ok(st.achievements.includes('explorer'));
  st = P.finishSession(st, { correctInSession: 5, total: 5 });
  assert.ok(st.achievements.includes('perfect'));
  st = P.finishSession(P.emptyState(), { correctInSession: 4, total: 5 });
  assert.equal(st.achievements.includes('perfect'), false);
});

test('сохранение: загрузка после записи возвращает то же состояние', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  let st = P.recordAnswer(P.emptyState(), { topic: 'count', ok: true, day: '2026-12-20' });
  P.saveState(storage, st);
  assert.deepEqual(P.loadState(storage), st);
});

test('сохранение: повреждённые или чужие данные не ломают приложение', () => {
  const broken = { getItem: () => '{not json', setItem() {} };
  assert.deepEqual(P.loadState(broken), P.emptyState());
  const oldVersion = { getItem: () => JSON.stringify({ version: 0, points: 999 }), setItem() {} };
  assert.equal(P.loadState(oldVersion).points, 0);
  const none = { getItem: () => null, setItem() {} };
  assert.deepEqual(P.loadState(none), P.emptyState());
});

// --- Программа и уроки -----------------------------------------------------------
test('программа: у каждого класса 1–11 есть темы, у каждой темы есть объяснение', () => {
  for (let g = 1; g <= 11; g++) assert.ok(topicsForGrade(g).length > 0, `класс ${g}`);
  for (const t of TOPICS) {
    assert.ok(t.kid && t.kid.length > 20, `${t.id}: объяснение`);
    assert.ok(t.grades[0] <= t.grades[1]);
  }
});

test('все уроки, на которые ссылается программа, зарегистрированы в реестре', () => {
  for (const t of TOPICS) {
    if (!t.lesson) continue;
    assert.ok(existsSync(join(here, `../js/lessons/${t.lesson}.js`)), `файл урока ${t.lesson}`);
    assert.ok(registrySrc.includes(`from './${t.lesson}.js'`), `${t.lesson} импортирован в index.js`);
  }
});
