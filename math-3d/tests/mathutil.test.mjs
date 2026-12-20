// Запуск: npm test (из папки math-3d). Только встроенный node:test, без зависимостей.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mulberry32, normal, normalPdf, mean, median, sampleStd, histogram,
  quadraticRoots, riemann, cross, dot, sieve, ulamCoords, complexMul,
} from '../js/mathutil.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('mulberry32 детерминирован и лежит в [0, 1)', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  for (let i = 0; i < 1000; i++) {
    const x = a();
    assert.equal(x, b());
    assert.ok(x >= 0 && x < 1);
  }
});

test('нормальная выборка: среднее и σ близки к параметрам', () => {
  const rng = mulberry32(7);
  const xs = Array.from({ length: 50000 }, () => normal(rng, 2, 1.5));
  assert.ok(Math.abs(mean(xs) - 2) < 0.03);
  assert.ok(Math.abs(sampleStd(xs) - 1.5) < 0.03);
});

test('плотность нормального распределения в центре = 1/(σ√2π)', () => {
  close(normalPdf(0, 0, 1), 1 / Math.sqrt(2 * Math.PI));
});

test('среднее, медиана и выборочное σ на известном наборе', () => {
  const xs = [1, 2, 3, 4, 10];
  close(mean(xs), 4);
  close(median(xs), 3);
  close(median([1, 2, 3, 4]), 2.5);
  // Выборочная дисперсия: ((9+4+1+0+36)/4) = 12.5
  close(sampleStd(xs), Math.sqrt(12.5));
});

test('гистограмма считает значения по столбцам и отбрасывает выбросы', () => {
  const c = histogram([0.1, 0.2, 1.5, 2.5, 2.9, 9], 3, 0, 3);
  assert.deepEqual(c, [2, 1, 2]);
});

test('квадратное уравнение: два, один и ноль корней', () => {
  // x² − 3x + 2 = 0 → 1, 2
  const r1 = quadraticRoots(1, -3, 2);
  assert.deepEqual(r1.roots.map((x) => Math.round(x * 1e9) / 1e9), [1, 2]);
  close(r1.D, 1);
  // x² − 2x + 1 = 0 → 1 (касание)
  assert.deepEqual(quadraticRoots(1, -2, 1).roots, [1]);
  // x² + 1 = 0 → нет
  const r3 = quadraticRoots(1, 0, 1);
  assert.deepEqual(r3.roots, []);
  close(r3.D, -4);
});

test('интегральные суммы сходятся к точным значениям', () => {
  const f = (x) => x * x;
  close(riemann(f, 0, 2, 2000, 'mid'), 8 / 3, 1e-5);
  close(riemann(f, 0, 2, 2000, 'trap'), 8 / 3, 1e-5);
  // Левые суммы для x² на [0,2] при n=2: 0·1 + 1·1 = 1
  close(riemann(f, 0, 2, 2, 'left'), 1);
  close(riemann(f, 0, 2, 2, 'right'), 5);
  close(riemann(Math.sin, 0, Math.PI, 5000, 'mid'), 2, 1e-6);
});

test('векторное произведение и скалярное', () => {
  assert.deepEqual(cross([1, 0, 0], [0, 1, 0]), [0, 0, 1]);
  assert.deepEqual(cross([2, 0, 1], [1, 2, 0]), [-2, 1, 4]);
  assert.equal(dot([1, 2, 3], [4, 5, 6]), 32);
  // Перпендикулярность результата
  const a = [1, 2, 3];
  const b = [-1, 0.5, 4];
  const c = cross(a, b);
  close(dot(c, a), 0);
  close(dot(c, b), 0);
});

test('решето Эратосфена', () => {
  const p = sieve(30);
  const primes = [...p.keys()].filter((k) => p[k]);
  assert.deepEqual(primes, [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
  assert.equal(sieve(1)[1], 0);
});

test('спираль Улама: первые координаты совпадают с эталоном', () => {
  const { xs, ys } = ulamCoords(10);
  const pts = Array.from(xs, (x, i) => [x, ys[i]]);
  assert.deepEqual(pts, [
    [0, 0], [1, 0], [1, 1], [0, 1], [-1, 1],
    [-1, 0], [-1, -1], [0, -1], [1, -1], [2, -1],
  ]);
});

test('спираль Улама для квадрата N² покрывает симметричную область без дыр', () => {
  const N = 7;
  const { xs, ys } = ulamCoords(N * N);
  const seen = new Set();
  for (let i = 0; i < N * N; i++) seen.add(`${xs[i]},${ys[i]}`);
  assert.equal(seen.size, N * N);
  const r = (N - 1) / 2;
  for (let i = 0; i < N * N; i++) {
    assert.ok(Math.abs(xs[i]) <= r && Math.abs(ys[i]) <= r);
  }
});

test('умножение комплексных чисел: i·i = −1, (1+i)(1−i) = 2', () => {
  assert.deepEqual(complexMul([0, 1], [0, 1]), [-1, 0]);
  assert.deepEqual(complexMul([1, 1], [1, -1]), [2, 0]);
});
