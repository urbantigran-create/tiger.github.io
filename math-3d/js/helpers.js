// Общие помощники для построения 3D-сцен уроков.
import * as THREE from 'three';

export function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.05, ...opts });
}

export function ghostMat(color, opacity = 0.35) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide,
  });
}

export function lineMat(color, opacity = 1) {
  return new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
}

// Добавляет объект в родителя, пропуская null (например, для вырожденных стрелок).
export function put(parent, obj) {
  if (obj) parent.add(obj);
  return obj;
}

export function polyline(points, color, opacity = 1) {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Line(geo, lineMat(color, opacity));
}

// Отрезок-«стержень» заданной толщины между двумя точками.
export function rod(a, b, radius, color, opts = {}) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 1e-9) return null;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 12), mat(color, opts));
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

// Трубка вдоль ломаной/кривой: удобно для графиков, которые должны быть видны толще 1 пикселя.
export function tube(points, color, radius = 0.04, opts = {}) {
  if (points.length < 2) return null;
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const segs = Math.max(8, points.length * 2);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 8, false), mat(color, opts));
  return m;
}

export function marker(pos, color, radius = 0.12) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), mat(color, { emissive: color, emissiveIntensity: 0.25 }));
  m.position.copy(pos);
  return m;
}

// Текстовая подпись, всегда повёрнутая к камере (спрайт).
export function label(text, pos, { color = '#ffffff', size = 0.6, bg = null } = {}) {
  const font = 'bold 56px system-ui, sans-serif';
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + 40;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = 96;
  const c = canvas.getContext('2d');
  if (bg) {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, 96);
  }
  c.font = font;
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, w / 2, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  const aspect = w / 96;
  sprite.scale.set(size * aspect, size, 1);
  sprite.position.copy(pos);
  sprite.renderOrder = 10;
  return sprite;
}

// Стрелка от origin к to (null, если длина нулевая).
export function arrow(origin, to, color, head = 0.3) {
  const dir = new THREE.Vector3().subVectors(to, origin);
  const len = dir.length();
  if (len < 1e-6) return null;
  const hl = Math.min(head, len * 0.35);
  return new THREE.ArrowHelper(dir.normalize(), origin.clone(), len, color, hl, hl * 0.6);
}

export function axes(len = 5, names = ['x', 'y', 'z']) {
  const g = new THREE.Group();
  const defs = [
    [new THREE.Vector3(1, 0, 0), 0xff6b6b],
    [new THREE.Vector3(0, 1, 0), 0x6bff8a],
    [new THREE.Vector3(0, 0, 1), 0x6ba8ff],
  ];
  const origin = new THREE.Vector3();
  defs.forEach(([dir, color], i) => {
    const end = dir.clone().multiplyScalar(len);
    put(g, rod(origin, end, 0.02, color, { emissive: color, emissiveIntensity: 0.3 }));
    g.add(label(names[i], end.clone().multiplyScalar(1.07), { color: '#' + new THREE.Color(color).getHexString(), size: 0.5 }));
  });
  return g;
}

// Сетка в плоскости XY (для 2D-уроков); GridHelper по умолчанию лежит в XZ.
export function grid2d(size = 12, divisions = 12, color = 0x30405a) {
  const g = new THREE.GridHelper(size, divisions, 0x58708f, color);
  g.rotation.x = Math.PI / 2;
  return g;
}

// Плоский многоугольник (в плоскости XY) с заливкой.
export function polygon2d(points, color, opacity = 0.5, z = 0) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const m = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }),
  );
  m.position.z = z;
  return m;
}

// Освобождает GPU-ресурсы и очищает группу.
export function clear(group) {
  const kids = [...group.children];
  for (const k of kids) {
    k.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (m.map) m.map.dispose();
          m.dispose();
        }
      }
    });
  }
  group.remove(...kids);
}
