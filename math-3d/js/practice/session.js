// Сессия практики: 5 задач по теме, подсказки, проверка, итог. Без DOM.
import { makeRng } from './rng.js';
import { makeTask } from './generators.js';
import { checkAnswer } from './check.js';

export const SESSION_SIZE = 5;

export function createSession(topic, grade, seed) {
  const rng = makeRng(seed);
  const tasks = [];
  for (let i = 0; i < SESSION_SIZE; i++) tasks.push(makeTask(topic, rng, grade));
  return { topic, grade, tasks, index: 0, results: [], hintsUsed: 0 };
}

export function current(session) {
  return session.tasks[session.index] || null;
}

// Ответ на текущую задачу. Возвращает результат и новую сессию.
export function answer(session, raw) {
  const task = current(session);
  if (!task) return { result: null, session };
  const res = checkAnswer(task, raw);
  const result = { ok: res.ok, invalid: !!res.invalid, correct: res.correct, steps: task.steps, raw };
  const next = { ...session, results: [...session.results, { ok: res.ok, task }] };
  return { result, session: next };
}

export function next(session) {
  return { ...session, index: session.index + 1 };
}

export function isFinished(session) {
  return session.index >= session.tasks.length;
}

export function summary(session) {
  const correct = session.results.filter((r) => r.ok).length;
  return { correct, total: session.tasks.length, perfect: correct === session.tasks.length };
}
