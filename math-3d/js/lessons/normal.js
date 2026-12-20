import * as THREE from 'three';
import { mat, tube, label, put } from '../helpers.js';
import { fmt, mulberry32, normal, normalPdf, histogram, mean, median, sampleStd } from '../mathutil.js';

const SCALE_X = 1.2; // мировые единицы на σ
const MAX_H = 4;     // высота самого высокого столбца

export default {
  id: 'normal',
  title: 'Нормальное распределение и гистограмма',
  section: 'Вероятность и статистика',
  latex: (p) => `f(x) = \\frac{1}{${fmt(p.sigma, 1)}\\sqrt{2\\pi}}\\,e^{-\\frac{(x-${fmt(p.mu, 1)})^2}{2\\cdot ${fmt(p.sigma, 1)}^2}}`,
  intro: 'Выборка из нормального распределения — набор случайных значений. Гистограмма показывает их частоты, а кривая — теоретическую плотность. Увеличивайте n: гистограмма будет всё ближе к кривой.',
  view: { pos: [0, 3.5, 15], target: [0, 1.8, 0] },
  controls: [
    { type: 'slider', key: 'n', label: 'Размер выборки n', min: 50, max: 3000, step: 50, value: 600 },
    { type: 'slider', key: 'mu', label: 'Среднее μ', min: -2, max: 2, step: 0.1, value: 0 },
    { type: 'slider', key: 'sigma', label: 'Разброс σ', min: 0.3, max: 2, step: 0.1, value: 1 },
    { type: 'slider', key: 'bins', label: 'Число столбцов', min: 5, max: 60, step: 1, value: 25 },
    { type: 'slider', key: 'seed', label: 'Зерно случайности (seed)', min: 1, max: 100, step: 1, value: 7 },
  ],
  quiz: {
    q: 'Какой процент значений нормального распределения лежит в пределах μ ± 2σ?',
    options: ['68%', '95%', '99,7%', '50%'],
    answer: 1,
    explain: 'Около 68% — в пределах ±1σ, около 95% — в пределах ±2σ, около 99,7% — в пределах ±3σ.',
  },
  build(p, { root }) {
    const { n, mu, sigma, bins, seed } = p;
    const rng = mulberry32(seed);
    const xs = Array.from({ length: n }, () => normal(rng, mu, sigma));

    const lo = mu - 4 * sigma;
    const hi = mu + 4 * sigma;
    const binW = (hi - lo) / bins;
    const counts = histogram(xs, bins, lo, hi);
    const expectedPeak = n * binW * normalPdf(mu, mu, sigma);
    const maxVal = Math.max(...counts, expectedPeak, 1);
    const k = MAX_H / maxVal;
    const toWorldX = (x) => ((x - mu) / sigma) * SCALE_X;

    const group = new THREE.Group();
    root.add(group);

    const barW = (binW / sigma) * SCALE_X * 0.9;
    const barMat = mat(0x4cc9f0, { roughness: 0.5 });
    counts.forEach((c, i) => {
      const h = c * k;
      if (h <= 0) return;
      const xc = toWorldX(lo + (i + 0.5) * binW);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(barW, h, 0.6), barMat);
      bar.position.set(xc, h / 2, 0);
      group.add(bar);
    });

    // Теоретическая кривая: ожидаемое число попаданий в столбец.
    const curve = [];
    for (let i = 0; i <= 160; i++) {
      const x = lo + ((hi - lo) * i) / 160;
      curve.push(new THREE.Vector3(toWorldX(x), n * binW * normalPdf(x, mu, sigma) * k + 0.02, 0.4));
    }
    put(group, tube(curve, 0xff9f43, 0.05));

    // Подписи μ и ±σ на оси.
    const baseY = -0.15;
    for (const [val, text] of [[mu - 2 * sigma, 'μ−2σ'], [mu - sigma, 'μ−σ'], [mu, 'μ'], [mu + sigma, 'μ+σ'], [mu + 2 * sigma, 'μ+2σ']]) {
      put(group, label(text, new THREE.Vector3(toWorldX(val), baseY - 0.4, 0.1), { size: 0.45, color: '#8b98a8' }));
    }

    const m = mean(xs);
    const s = sampleStd(xs);
    const med = median(xs);
    const within1 = xs.filter((x) => Math.abs(x - mu) <= sigma).length / n;
    const within2 = xs.filter((x) => Math.abs(x - mu) <= 2 * sigma).length / n;
    return {
      html: `Выборочное среднее: <b>${fmt(m, 3)}</b> (μ = ${fmt(mu, 2)})<br>` +
        `Стандартное отклонение: <b>${fmt(s, 3)}</b> (σ = ${fmt(sigma, 2)})<br>` +
        `Медиана: ${fmt(med, 3)}<br>` +
        `В пределах μ ± σ: <b>${fmt(within1 * 100, 1)}%</b> (теория ≈ 68,3%)<br>` +
        `В пределах μ ± 2σ: <b>${fmt(within2 * 100, 1)}%</b> (теория ≈ 95,4%)`,
    };
  },
};
