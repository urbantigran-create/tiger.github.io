// Генераторы задач по темам. Каждый генератор: (rng, grade) => задача.
// Задача: { topic, prompt, type: 'number'|'text', answer, tol, accept, hint, steps }.
// steps — пошаговое решение, которое показывается после ответа.
const f = (x) => String(x).replace('.', ',');
const fmtFrac = (n, d) => `${n}/${d}`;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

const G = {
  count(r, g) {
    const hi = g === 1 ? 20 : 100;
    const n = r.int(1, hi - 1);
    return {
      prompt: `Какое число идёт сразу после ${n}?`,
      type: 'number', answer: n + 1,
      hint: 'Считай вперёд на один шаг: после 5 идёт 6.',
      steps: [`Числа идут по порядку: ${n}, ${n + 1}.`, `Ответ: ${n + 1}.`],
    };
  },

  addsub20(r) {
    const a = r.int(2, 19);
    const b = r.int(1, 19);
    if (r.next() < 0.5 || a + b > 20) {
      const x = r.int(2, 19); const y = r.int(1, x);
      return {
        prompt: `${x} − ${y} = ?`, type: 'number', answer: x - y,
        hint: 'Вычитание — это «убрать». Начни с большего числа и отсчитай назад.',
        steps: [`${x} − ${y}: отсчитываем ${y} назад от ${x}.`, `Ответ: ${x - y}.`],
      };
    }
    return {
      prompt: `${a} + ${b} = ?`, type: 'number', answer: a + b,
      hint: 'Большее число держи в голове и добавляй меньшее по одному.',
      steps: [`${a} + ${b} = ${a + b}.`],
    };
  },

  multtable(r, g) {
    const max = g === 2 ? 5 : 9;
    const a = r.int(2, max), b = r.int(2, max);
    return {
      prompt: `${a} × ${b} = ?`, type: 'number', answer: a * b,
      hint: `Это ${a} групп по ${b}. Сложи ${b}, ${a} раз: ${Array(a).fill(b).join(' + ')}.`,
      steps: [`${a} × ${b} = ${a * b}.`],
    };
  },

  division(r, g) {
    const d = r.int(2, g === 2 ? 5 : 9);
    const q = r.int(2, g === 2 ? 5 : 9);
    const n = d * q;
    return {
      prompt: `${n} : ${d} = ?`, type: 'number', answer: q,
      hint: `Вспомни таблицу умножения: какое число, умноженное на ${d}, даст ${n}?`,
      steps: [`Проверка: ${q} × ${d} = ${n}, значит ${n} : ${d} = ${q}.`],
    };
  },

  'div-remainder'(r) {
    const d = r.int(2, 9), q = r.int(2, 12), rem = r.int(1, d - 1);
    const n = d * q + rem;
    return {
      prompt: `Раздели ${n} на ${d} с остатком. Сколько остаётся?`, type: 'number', answer: rem,
      hint: `Найди, сколько раз ${d} помещается в ${n} целиком. Остаток — что не поместилось.`,
      steps: [`${n} = ${d} × ${q} + ${rem}.`, `Остаток: ${rem} (он меньше делителя ${d}).`],
    };
  },

  fractions(r, g) {
    if (g <= 3 || r.next() < 0.4) {
      const den = r.pick([2, 3, 4, 5, 6, 8]);
      const k = r.int(1, den - 1);
      const base = den * r.int(1, 4);
      return {
        prompt: `Сколько будет ${fmtFrac(k, den)} от ${base}?`, type: 'number', answer: (base / den) * k,
        hint: `Раздели ${base} на ${den} равных частей, и возьми ${k} из них.`,
        steps: [`${base} : ${den} = ${base / den} — одна часть.`, `${base / den} × ${k} = ${(base / den) * k}.`],
      };
    }
    const den = r.pick([3, 4, 5, 6, 8, 10]);
    const a = r.int(1, den - 1), b = r.int(1, den - 1);
    const s = a + b;
    const g0 = gcd(s, den);
    const ans = s / den;
    return {
      prompt: `Сложи дроби: ${fmtFrac(a, den)} + ${fmtFrac(b, den)} = ? (ответ десятичной дробью, например 0,75)`,
      type: 'number', answer: ans, tol: 0.005,
      hint: 'У дробей одинаковый знаменатель — складываем только числители.',
      steps: [`${fmtFrac(a, den)} + ${fmtFrac(b, den)} = ${fmtFrac(s, den)}${g0 > 1 ? ` = ${fmtFrac(s / g0, den / g0)}` : ''} ≈ ${f(ans.toFixed(3))}.`],
    };
  },

  decimals(r) {
    const a = r.int(1, 99) / 10, b = r.int(1, 99) / 10;
    const s = Math.round((a + b) * 10) / 10;
    return {
      prompt: `${f(a)} + ${f(b)} = ?`, type: 'number', answer: s,
      hint: 'Складывай десятые с десятыми, разряды выравнивай запятыми друг под другом.',
      steps: [`Выравниваем запятые: ${f(a)} + ${f(b)} = ${f(s)}.`],
    };
  },

  percent(r, g) {
    const p = r.pick([10, 20, 25, 50, 75]);
    const base = g <= 5 ? r.pick([20, 40, 60, 80, 100, 200]) : r.int(2, 40) * 10;
    const ans = (p * base) / 100;
    return {
      prompt: `Сколько будет ${p}% от ${base}?`, type: 'number', answer: ans,
      hint: '1% — это одна сотая часть. Значит, p% от числа = число × p ÷ 100.',
      steps: [`${base} × ${p} : 100 = ${ans}.`],
    };
  },

  ratio(r) {
    const a = r.int(2, 6), k = r.int(2, 5), b = r.int(2, 9);
    const x = a * k; // a/x = b/... — подбираем так, чтобы x был целым
    const c = b * k;
    return {
      prompt: `Пропорция: ${a} : ${b} = ${x} : ?`, type: 'number', answer: (b * x) / a,
      hint: 'Найди, во сколько раз изменился первый член, и так же изменяй второй.',
      steps: [`${a} → ${x}: умножаем на ${x / a}.`, `${b} × ${x / a} = ${(b * x) / a}.`],
    };
  },

  negatives(r) {
    const a = r.int(-9, 9), b = r.int(-9, 9);
    return {
      prompt: `${a < 0 ? `(${a})` : a} + (${b < 0 ? b : `+${b}`}) = ?`, type: 'number', answer: a + b,
      hint: 'Числа с одинаковым знаком складываем и ставим их знак. С разными — вычитаем модули.',
      steps: [`Ответ: ${a + b}.`],
    };
  },

  average(r) {
    const xs = Array.from({ length: 5 }, () => r.int(1, 20));
    const s = xs.reduce((u, v) => u + v, 0);
    const ans = s / 5;
    return {
      prompt: `Среднее арифметическое чисел ${xs.join(', ')}?`, type: 'number', answer: ans, tol: 0.01,
      hint: 'Сложи все числа и раздели на их количество.',
      steps: [`Сумма: ${s}. Делим на 5: ${f(ans)}.`],
    };
  },

  equations(r, g) {
    // ax + b = c с целым корнем
    const a = r.pick(g <= 7 ? [1, 2, 3, 4] : [2, 3, 4, 5, -2, -3]);
    const x = r.int(-6, 9);
    const b = r.int(-9, 9);
    const c = a * x + b;
    const bs = b >= 0 ? `+ ${b}` : `− ${-b}`;
    return {
      prompt: `Реши уравнение: ${a === 1 ? '' : a}x ${bs} = ${c}`, type: 'number', answer: x,
      hint: 'Сначала перенеси число без x в правую часть (с противоположным знаком), потом раздели на коэффициент.',
      steps: [`${a}x = ${c} ${b >= 0 ? '− ' + b : '+ ' + -b} = ${c - b}.`, `x = ${c - b} : ${a} = ${x}.`],
    };
  },

  pythagoras(r) {
    const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]);
    const swap = r.next() < 0.5;
    return {
      prompt: swap ? `В прямоугольном треугольнике катеты ${a} и ${b}. Найди гипотенузу.` : `Гипотенуза ${c}, один катет ${a}. Найди второй катет.`,
      type: 'number', answer: swap ? c : b,
      hint: 'a² + b² = c². Гипотенуза — самая длинная сторона, она стоит одна в правой части.',
      steps: swap
        ? [`${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}.`, `c = √${c * c} = ${c}.`]
        : [`b² = ${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b}.`, `b = ${b}.`],
    };
  },

  'roots-powers'(r) {
    const n = r.int(2, 15);
    return {
      prompt: `Чему равно √${n * n}?`, type: 'number', answer: n,
      hint: `Ищи число, которое, умноженное само на себя, даёт ${n * n}.`,
      steps: [`${n} × ${n} = ${n * n}, значит √${n * n} = ${n}.`],
    };
  },

  'quadratic-eq'(r) {
    // x² − (r1+r2)x + r1·r2 = 0 с целыми корнями; спрашиваем больший корень
    const r1 = r.int(-6, 6);
    let r2 = r.int(-6, 6);
    if (r2 === r1) r2 += 1;
    const s = r1 + r2, p = r1 * r2;
    const big = Math.max(r1, r2);
    const sg = (v) => (v >= 0 ? `+ ${v}` : `− ${-v}`);
    return {
      prompt: `Найди больший корень уравнения x² ${-s >= 0 ? '+ ' + -s : '− ' + s}x ${sg(p)} = 0`, type: 'number', answer: big,
      hint: 'Подбери два числа, которые в сумме дают коэффициент при x (с противоположным знаком), а в произведении — свободный член.',
      steps: [`Разложение: (x − ${r1})(x − ${r2}) = 0.`, `Корни: ${r1} и ${r2}. Больший: ${big}.`],
    };
  },

  derivative(r) {
    const a = r.int(1, 5), n = r.int(2, 4), x0 = r.int(-2, 3);
    const ans = a * n * x0 ** (n - 1);
    return {
      prompt: `f(x) = ${a}x^${n}. Чему равна f′(${x0})?`, type: 'number', answer: ans,
      hint: 'Правило: (xⁿ)′ = n·xⁿ⁻¹. Коэффициент остаётся множителем.',
      steps: [`f′(x) = ${a * n}x^${n - 1}.`, `f′(${x0}) = ${a * n} · ${x0}^${n - 1} = ${ans}.`],
    };
  },

  probability(r) {
    const n = r.pick([4, 5, 6, 8, 10, 12]);
    const k = r.int(1, n - 1);
    const ans = k / n;
    return {
      prompt: `В мешке ${n} одинаковых шариков, из них ${k} красных. Какова вероятность вытащить красный? (ответ десятичной дробью)`,
      type: 'number', answer: ans, tol: 0.005,
      hint: 'Вероятность = (число благоприятных исходов) : (число всех равновозможных исходов).',
      steps: [`P = ${k}/${n} ≈ ${f(ans.toFixed(3))}.`],
    };
  },
};

export const GENERATED_TOPICS = Object.keys(G);

// Какие темы для какого класса получают задачи: порядок внутри класса = порядок программы.
export function makeTask(topicId, rng, grade) {
  const gen = G[topicId];
  if (!gen) return null;
  const t = gen(rng, grade);
  const type = 'number';
  return { type, tol: 0, topic: topicId, ...t, id: `${topicId}-${Math.floor(rng.next() * 1e9)}` };
}
