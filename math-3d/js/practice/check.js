// Проверка ответа ученика. Понимает запятую и точку, минус «−», пробелы, дроби вида 3/4 и смешанные числа.
export function parseAnswer(raw) {
  if (raw == null) return null;
  let s = String(raw).trim().replace(/\u2212/g, '-').replace(/\s+/g, '').replace(',', '.');
  if (s === '') return null;
  const frac = s.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (frac) {
    const d = Number(frac[2]);
    return d === 0 ? null : Number(frac[1]) / d;
  }
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}

// task: { type: 'number', answer, tol } или { type: 'text', accept: [..] }
export function checkAnswer(task, raw) {
  if (task.type === 'text') {
    const norm = (x) => String(x).trim().toLowerCase().replace(/\s+/g, ' ');
    const ok = task.accept.map(norm).includes(norm(raw));
    return { ok, correct: task.accept[0] };
  }
  const v = parseAnswer(raw);
  if (v === null) return { ok: false, invalid: true, correct: task.answer };
  const tol = task.tol ?? 0;
  return { ok: Math.abs(v - task.answer) <= tol + 1e-9, correct: task.answer };
}
