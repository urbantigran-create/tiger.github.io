// Прогресс обучения: очки, серии дней, достижения и освоение по темам.
// Чистая логика без DOM: состояние — обычный объект, хранение — через внешний адаптер (localStorage или файл).
export const STORAGE_KEY = 'math1-11.progress';
export const SCHEMA_VERSION = 1;

export const ACHIEVEMENTS = {
  first: { title: 'Первый шаг', text: 'Первый правильный ответ' },
  ten: { title: 'Десятка', text: '10 правильных ответов всего' },
  fifty: { title: 'Полсотни', text: '50 правильных ответов всего' },
  perfect: { title: 'Без ошибок', text: 'Сессия из 5 задач без единой ошибки' },
  streak3: { title: 'Три дня подряд', text: 'Занимался три дня подряд' },
  explorer: { title: 'Исследователь', text: 'Открыл 5 разных тем' },
};

export const POINTS_CORRECT = 10;
export const POINTS_ATTEMPT = 2;

export function emptyState() {
  return {
    version: SCHEMA_VERSION,
    points: 0,
    correct: 0,
    attempts: 0,
    streak: 0,
    lastDay: null,        // 'YYYY-MM-DD'
    topics: {},           // id -> { attempts, correct, opened }
    achievements: [],     // ключи из ACHIEVEMENTS
  };
}

// Сравнивает две даты 'YYYY-MM-DD': 1 — следующий день, 0 — тот же день, -1 — разрыв.
export function dayDiff(prev, next) {
  if (!prev) return -1;
  const ms = Date.parse(next + 'T00:00:00Z') - Date.parse(prev + 'T00:00:00Z');
  const days = Math.round(ms / 86400000);
  return days;
}

function topicOf(state, id) {
  return state.topics[id] || { attempts: 0, correct: 0, opened: false };
}

function unlock(state, key) {
  if (!state.achievements.includes(key)) state.achievements.push(key);
}

// Возвращает новое состояние (исходное не меняется).
export function recordAnswer(state, { topic, ok, day }) {
  const s = structuredClone(state);
  s.attempts += 1;
  s.points += POINTS_ATTEMPT;
  const t = topicOf(s, topic);
  t.attempts += 1;
  if (ok) {
    s.correct += 1;
    s.points += POINTS_CORRECT;
    t.correct += 1;
    unlock(s, 'first');
    if (s.correct >= 10) unlock(s, 'ten');
    if (s.correct >= 50) unlock(s, 'fifty');
  }
  s.topics[topic] = t;
  touchDay(s, day);
  return s;
}

export function openTopic(state, { topic, day }) {
  const s = structuredClone(state);
  const t = topicOf(s, topic);
  t.opened = true;
  s.topics[topic] = t;
  const opened = Object.values(s.topics).filter((x) => x.opened).length;
  if (opened >= 5) unlock(s, 'explorer');
  touchDay(s, day);
  return s;
}

// Итог сессии из 5 задач: если все верные — достижение «Без ошибок».
export function finishSession(state, { correctInSession, total }) {
  const s = structuredClone(state);
  if (total > 0 && correctInSession === total) unlock(s, 'perfect');
  return s;
}

function touchDay(s, day) {
  if (!day) return;
  const d = dayDiff(s.lastDay, day);
  if (s.lastDay === null) s.streak = 1;
  else if (d === 1) s.streak += 1;
  else if (d === 0) { /* тот же день — серия не меняется */ }
  else s.streak = 1;
  s.lastDay = day;
  if (s.streak >= 3) unlock(s, 'streak3');
}

// Освоение темы в процентах (нужно минимум 3 ответа, иначе null).
export function mastery(state, topic) {
  const t = topicOf(state, topic);
  if (t.attempts < 3) return null;
  return Math.round((t.correct / t.attempts) * 100);
}

// Загрузка: при повреждённых данных возвращается пустое состояние, без исключений.
export function loadState(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const data = JSON.parse(raw);
    if (!data || data.version !== SCHEMA_VERSION) return emptyState();
    return { ...emptyState(), ...data };
  } catch {
    return emptyState();
  }
}

export function saveState(storage, state) {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}
