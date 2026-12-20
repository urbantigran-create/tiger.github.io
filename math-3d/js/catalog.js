// Полный каталог разделов математики.
// lesson: id интерактивного 3D-урока (см. lessons/index.js) или null — тема есть в плане, но ещё не реализована.
export const SECTIONS = [
  {
    id: 'numbers', title: 'Числа и арифметика',
    subs: [
      { title: 'Натуральные и целые числа', lesson: null },
      { title: 'Дроби и доли', lesson: 'fractions' },
      { title: 'Проценты', lesson: null },
      { title: 'Степени и корни', lesson: null },
      { title: 'Системы счисления', lesson: null },
      { title: 'Комплексные числа', lesson: 'complex' },
    ],
  },
  {
    id: 'algebra', title: 'Алгебра',
    subs: [
      { title: 'Выражения и уравнения', lesson: null },
      { title: 'Квадратичная функция и парабола', lesson: 'quadratic' },
      { title: 'Системы уравнений', lesson: null },
      { title: 'Многочлены', lesson: null },
      { title: 'Неравенства', lesson: null },
      { title: 'Логарифмы и показательная функция', lesson: null },
      { title: 'Алгебраические структуры (группы, кольца, поля)', lesson: null },
    ],
  },
  {
    id: 'geometry', title: 'Геометрия',
    subs: [
      { title: 'Теорема Пифагора', lesson: 'pythagoras' },
      { title: 'Площади и периметры', lesson: null },
      { title: 'Объёмы тел вращения', lesson: 'volumes' },
      { title: 'Многогранники и формула Эйлера', lesson: 'polyhedra' },
      { title: 'Векторы и векторное произведение', lesson: 'cross' },
      { title: 'Аналитическая геометрия (прямые, плоскости, кривые)', lesson: null },
      { title: 'Преобразования плоскости и пространства', lesson: 'matrix' },
      { title: 'Неевклидова геометрия', lesson: null },
    ],
  },
  {
    id: 'trig', title: 'Тригонометрия',
    subs: [
      { title: 'Единичная окружность, sin и cos', lesson: 'unitcircle' },
      { title: 'Графики тригонометрических функций', lesson: 'trigGraphs' },
      { title: 'Тригонометрические тождества', lesson: 'trigIdentities' },
      { title: 'Обратные тригонометрические функции', lesson: 'inverse' },
    ],
  },
  {
    id: 'analysis', title: 'Математический анализ',
    subs: [
      { title: 'Пределы и непрерывность', lesson: null },
      { title: 'Производная и касательная', lesson: 'derivative' },
      { title: 'Определённый интеграл и площадь', lesson: 'integral' },
      { title: 'Функции нескольких переменных и поверхности', lesson: 'surface' },
      { title: 'Ряды (Тейлора, Фурье)', lesson: null },
      { title: 'Дифференциальные уравнения', lesson: null },
      { title: 'Векторный анализ (градиент, дивергенция, ротор)', lesson: null },
    ],
  },
  {
    id: 'linalg', title: 'Линейная алгебра',
    subs: [
      { title: 'Матрицы и линейные преобразования', lesson: 'matrix' },
      { title: 'Определитель', lesson: 'matrix' },
      { title: 'Системы линейных уравнений', lesson: null },
      { title: 'Собственные значения и векторы', lesson: null },
    ],
  },
  {
    id: 'prob', title: 'Вероятность и статистика',
    subs: [
      { title: 'Классическая вероятность и случайные события', lesson: null },
      { title: 'Метод Монте-Карло (оценка π)', lesson: 'montecarlo' },
      { title: 'Нормальное распределение и гистограммы', lesson: 'normal' },
      { title: 'Описательная статистика (среднее, медиана, разброс)', lesson: 'normal' },
      { title: 'Проверка гипотез', lesson: null },
      { title: 'Регрессия и корреляция', lesson: null },
    ],
  },
  {
    id: 'discrete', title: 'Теория чисел и дискретная математика',
    subs: [
      { title: 'Простые числа и спираль Улама', lesson: 'ulam' },
      { title: 'Делимость и НОД', lesson: null },
      { title: 'Комбинаторика', lesson: null },
      { title: 'Графы и сети', lesson: null },
      { title: 'Математическая логика', lesson: null },
    ],
  },
];
