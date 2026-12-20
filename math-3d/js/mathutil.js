// Чистые математические функции (без DOM и three.js), покрыты unit-тестами в tests/.

// Форматирование чисел для русской локали: 3,14
export const fmt = (x, d = 2) => {
  if (!Number.isFinite(x)) return '—';
  return Number(x).toLocaleString('ru-RU', { maximumFractionDigits: d });
};

// Детерминированный генератор случайных чисел (mulberry32): одно и то же зерно — одна и та же выборка.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Нормальная величина методом Бокса–Мюллера.
export function normal(rng, mu = 0, sigma = 1) {
  let u = 0;
  while (u === 0) u = rng();
  const v = rng();
  return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function normalPdf(x, mu, sigma) {
  return Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma)) / (sigma * Math.sqrt(2 * Math.PI));
}

export function mean(xs) {
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}

export function median(xs) {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Выборочное стандартное отклонение (делитель n − 1).
export function sampleStd(xs) {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
}

export function histogram(xs, bins, lo, hi) {
  const counts = new Array(bins).fill(0);
  const w = (hi - lo) / bins;
  for (const x of xs) {
    if (x < lo || x >= hi) continue;
    counts[Math.min(bins - 1, Math.floor((x - lo) / w))]++;
  }
  return counts;
}

// Действительные корни ax² + bx + c = 0 и дискриминант.
export function quadraticRoots(a, b, c) {
  if (a === 0) throw new Error('a must be non-zero');
  const D = b * b - 4 * a * c;
  if (D < 0) return { D, roots: [] };
  if (D === 0) return { D, roots: [-b / (2 * a)] };
  const s = Math.sqrt(D);
  return { D, roots: [(-b - s) / (2 * a), (-b + s) / (2 * a)].sort((x, y) => x - y) };
}

// Интегральная сумма: method = 'left' | 'right' | 'mid' | 'trap'.
export function riemann(f, a, b, n, method = 'left') {
  const dx = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x0 = a + i * dx;
    const x1 = x0 + dx;
    if (method === 'trap') s += ((f(x0) + f(x1)) / 2) * dx;
    else if (method === 'right') s += f(x1) * dx;
    else if (method === 'mid') s += f(x0 + dx / 2) * dx;
    else s += f(x0) * dx;
  }
  return s;
}

export function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function norm(a) {
  return Math.sqrt(dot(a, a));
}

// Решето Эратосфена: isPrime[k] === 1, если k простое (индексы 0..n).
export function sieve(n) {
  const p = new Uint8Array(n + 1).fill(1);
  p[0] = 0;
  if (n >= 1) p[1] = 0;
  for (let i = 2; i * i <= n; i++) {
    if (p[i]) for (let j = i * i; j <= n; j += i) p[j] = 0;
  }
  return p;
}

// Координаты чисел 1..count на квадратной спирали Улама.
// Число k лежит в точке (xs[k-1], ys[k-1]); старт — в начале координат.
export function ulamCoords(count) {
  const xs = new Int32Array(count);
  const ys = new Int32Array(count);
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  let x = 0;
  let y = 0;
  let k = 0;
  let d = 0;
  let step = 1;
  xs[k] = x;
  ys[k] = y;
  k++;
  while (k < count) {
    for (let rep = 0; rep < 2 && k < count; rep++) {
      const [dx, dy] = dirs[d];
      for (let s = 0; s < step && k < count; s++) {
        x += dx;
        y += dy;
        xs[k] = x;
        ys[k] = y;
        k++;
      }
      d = (d + 1) % 4;
    }
    step++;
  }
  return { xs, ys };
}

// Умножение комплексных чисел, каждое представлено парой [re, im].
export function complexMul(a, b) {
  return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}

export function complexArgDeg(z) {
  return (Math.atan2(z[1], z[0]) * 180) / Math.PI;
}
