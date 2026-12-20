// Построение элементов управления (слайдеры, переключатели, выпадающие списки) по описанию урока.
import { fmt } from './mathutil.js';

export function el(tag, cls = '', text = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function decimals(step) {
  return (String(step).split('.')[1] || '').length;
}

// def: { type: 'slider'|'select'|'toggle', key, label, min, max, step, value, options }
export function makeControl(def, value, onChange) {
  const wrap = el('div', 'ctl');
  wrap.dataset.key = def.key;
  if (def.type === 'slider') {
    const dec = decimals(def.step);
    const head = el('div', 'ctl-head');
    const out = el('output', '', fmt(value, dec));
    head.append(el('span', '', def.label), out);
    const input = el('input');
    input.type = 'range';
    input.min = def.min;
    input.max = def.max;
    input.step = def.step;
    input.value = value;
    input.addEventListener('input', () => {
      const v = parseFloat(input.value);
      out.textContent = fmt(v, dec);
      onChange(v);
    });
    wrap.setValue = (v) => { input.value = v; out.textContent = fmt(v, dec); };
    wrap.append(head, input);
  } else if (def.type === 'select') {
    const sel = el('select');
    for (const o of def.options) {
      const opt = el('option', '', o.label);
      opt.value = o.value;
      if (o.value === value) opt.selected = true;
      sel.append(opt);
    }
    sel.addEventListener('change', () => onChange(sel.value));
    wrap.setValue = (v) => { sel.value = v; };
    wrap.append(el('label', '', def.label), sel);
  } else if (def.type === 'toggle') {
    const lab = el('label', 'toggle');
    const cb = el('input');
    cb.type = 'checkbox';
    cb.checked = !!value;
    cb.addEventListener('change', () => onChange(cb.checked));
    wrap.setValue = (v) => { cb.checked = !!v; };
    lab.append(cb, document.createTextNode(' ' + def.label));
    wrap.append(lab);
  }
  return wrap;
}
