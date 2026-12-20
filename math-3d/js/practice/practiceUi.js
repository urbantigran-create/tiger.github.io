// Интерфейс практики и прогресса (DOM). Вся логика — в соседних модулях без DOM.
import { createSession, current, answer, next, isFinished, summary } from './session.js';
import { GENERATED_TOPICS } from './generators.js';
import * as P from './progress.js';
import { TOPICS, topicsForGrade } from '../curriculum.js';
import { el } from '../ui.js';

const day = () => new Date().toISOString().slice(0, 10);
const storage = () => globalThis.localStorage;

export function loadProgress() {
  return P.loadState(storage());
}

function commit(state) {
  P.saveState(storage(), state);
  return state;
}

// Блок прогресса на главной
export function progressBox(host) {
  const s = loadProgress();
  host.innerHTML = '';
  const nums = el('div', 'pstats');
  const cell = (label, value) => {
    const c = el('div', 'pstat');
    c.append(el('div', 'pv', String(value)), el('div', 'pl', label));
    return c;
  };
  nums.append(cell('очков', s.points), cell('верных ответов', s.correct), cell('дней подряд', s.streak), cell('достижений', s.achievements.length));
  host.append(nums);
  const ach = el('div', 'achs');
  for (const [key, a] of Object.entries(P.ACHIEVEMENTS)) {
    const got = s.achievements.includes(key);
    const b = el('span', 'ach ' + (got ? 'got' : ''), (got ? '🏅 ' : '🔒 ') + a.title);
    b.title = a.text + (got ? ' — получено' : ' — ещё не получено');
    ach.append(b);
  }
  host.append(ach, el('p', 'pnote', 'Прогресс сохраняется на этом устройстве (localStorage) и не передаётся никуда.'));
}

// Готовность темы: честные метки того, что есть на самом деле.
export function readinessLabels(t) {
  const labels = [['Объяснение', true]];
  labels.push(['Практика', GENERATED_TOPICS.includes(t.id)]);
  labels.push(['3D-модель', !!t.lesson]);
  labels.push(['Проверенные ссылки', t.links.length > 0]);
  return labels;
}

export function readinessRow(t) {
  const row = el('div', 'ready');
  for (const [name, has] of readinessLabels(t)) {
    row.append(el('span', 'rl ' + (has ? 'yes' : 'no'), (has ? '✔ ' : '○ ') + name));
  }
  return row;
}

export function nextTopicOf(t) {
  const list = topicsForGrade(t.grades[0]);
  const i = list.findIndex((x) => x.id === t.id);
  return list[i + 1] || TOPICS.find((x) => x.grades[0] === t.grades[0] + 1 && x.grades[1] >= t.grades[0] + 1) || null;
}

// Панель практики для страницы темы.
export function renderPractice(host, topic, grade, onOpenTopic) {
  host.innerHTML = '';
  host.append(el('h2', '', 'Практика'));
  if (!GENERATED_TOPICS.includes(topic.id)) {
    host.append(el('div', 'empty', 'Для этой темы автоматическая практика ещё не написана. Готовность темы показана выше: честно, без «готово» там, где этого нет.'));
    return;
  }
  let state = commit(P.openTopic(loadProgress(), { topic: topic.id, day: day() }));
  let session = createSession(topic.id, grade, Date.now() % 1000000007);
  const box = el('div', 'practice-box');
  host.append(box);

  const draw = () => {
    box.innerHTML = '';
    if (isFinished(session)) {
      const s = summary(session);
      state = commit(P.finishSession(state, { correctInSession: s.correct, total: s.total }));
      box.append(
        el('div', 'result', `Итог: ${s.correct} из ${s.total} верно${s.perfect ? ' — без ошибок!' : ''}`),
        el('p', '', 'Очки и достижения уже сохранены.'),
      );
      const again = el('button', 'btn primary', 'Ещё 5 задач');
      again.addEventListener('click', () => { session = createSession(topic.id, grade, Date.now() % 1000000007); draw(); });
      box.append(again);
      const nt = nextTopicOf(topic);
      if (nt) {
        const go = el('button', 'btn', `Следующая тема: ${nt.title} →`);
        go.addEventListener('click', () => onOpenTopic(nt.id));
        box.append(go);
      }
      return;
    }
    const task = current(session);
    box.append(el('div', 'pcount', `Задача ${session.index + 1} из ${session.tasks.length}`));
    const q = el('p', 'pq', task.prompt);
    box.append(q);
    const form = el('form', 'pform');
    const input = el('input', 'pin');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.setAttribute('aria-label', 'Ваш ответ');
    const check = el('button', 'btn primary', 'Проверить');
    check.type = 'submit';
    form.append(input, check);
    box.append(form);
    const hintBtn = el('button', 'btn', 'Подсказка');
    hintBtn.type = 'button';
    const hintEl = el('p', 'phint');
    hintBtn.addEventListener('click', () => { hintEl.textContent = '💡 ' + task.hint; });
    const fb = el('div', 'feedback');
    fb.setAttribute('role', 'status');
    const after = el('div', 'pafter');
    box.append(hintBtn, hintEl, fb, after);
    setTimeout(() => input.focus(), 0);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (after.childElementCount) return; // уже проверено
      const { result, session: s2 } = answer(session, input.value);
      if (!result) return;
      session = s2;
      if (result.invalid) {
        fb.className = 'feedback bad';
        fb.textContent = 'Введи число (например 12 или 0,5). Ответ не засчитан, попробуй ещё раз.';
        session = { ...session, results: session.results.slice(0, -1) };
        return;
      }
      state = commit(P.recordAnswer(state, { topic: topic.id, ok: result.ok, day: day() }));
      fb.className = 'feedback ' + (result.ok ? 'ok' : 'bad');
      fb.textContent = result.ok ? 'Верно! 🎉' : `Пока нет. Правильный ответ: ${String(result.correct).replace('.', ',')}`;
      after.append(el('div', 'steps', 'Как решать:'), ...result.steps.map((s) => el('p', 'step', s)));
      const go = el('button', 'btn primary', isFinished({ ...session, index: session.index + 1 }) ? 'Посмотреть итог' : 'Дальше →');
      go.type = 'button';
      go.addEventListener('click', () => { session = next(session); draw(); });
      after.append(go);
      input.disabled = true;
      check.disabled = true;
      go.focus();
    });
  };
  draw();
}
