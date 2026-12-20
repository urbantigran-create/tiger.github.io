// Реестр интерактивных уроков. Новый урок = новый файл + строка здесь + запись в catalog.js.
import fractions from './fractions.js';
import pythagoras from './pythagoras.js';
import volumes from './volumes.js';
import polyhedra from './polyhedra.js';
import cross from './cross.js';
import unitcircle from './unitcircle.js';
import quadratic from './quadratic.js';
import surface from './surface.js';
import derivative from './derivative.js';
import integral from './integral.js';
import matrix from './matrix.js';
import normal from './normal.js';
import montecarlo from './montecarlo.js';
import ulam from './ulam.js';
import complex from './complex.js';
import trigGraphs from './trigGraphs.js';
import trigIdentities from './trigIdentities.js';
import inverse from './inverse.js';

const list = [
  fractions, pythagoras, volumes, polyhedra, cross, unitcircle, quadratic,
  surface, derivative, integral, matrix, normal, montecarlo, ulam, complex,
  trigGraphs, trigIdentities, inverse,
];

export const LESSONS = Object.fromEntries(list.map((l) => [l.id, l]));
