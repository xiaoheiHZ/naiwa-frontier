import * as T from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
export { T };
export const group = () => new T.Group();
const materials = new Map(),
  cubes = new T.BoxGeometry(1, 1, 1),
  rocks = new T.IcosahedronGeometry(1, 0);
function mat(color) {
  if (color?.isMaterial) return color;
  if (!materials.has(color))
    materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.91, flatShading: true }));
  return materials.get(color);
}
export function mesh(p, geo, c, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new T.Mesh(geo, mat(c));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  p.add(m);
  return m;
}
export const box = (p, x, y, z, w, h, d, c) => mesh(p, cubes, c, x, y, z, w, h, d);
export const rock = (p, x, y, z, w, h, d, c) => mesh(p, rocks, c, x, y, z, w, h, d);
const cylinders = new Map();
export function cyl(p, x, y, z, r1, r2, h, c, n = 8) {
  const key = [r1, r2, h, n].join();
  if (!cylinders.has(key)) cylinders.set(key, new T.CylinderGeometry(r1, r2, h, n));
  return mesh(p, cylinders.get(key), c, x, y, z);
}
const poleGeometry = new T.CylinderGeometry(1, 1, 1, 7);
export function pole(p, a, b, w, c, square = false) {
  const v = new T.Vector3(...a),
    end = new T.Vector3(...b),
    mid = v.clone().lerp(end, 0.5);
  const m = square
    ? box(p, mid.x, mid.y, mid.z, w, v.distanceTo(end), w, c)
    : mesh(p, poleGeometry, c, mid.x, mid.y, mid.z, w, v.distanceTo(end), w);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(v).normalize());
  return m;
}
export function put(p, obj, x, y, z, s = 1, r = 0) {
  obj.position.set(x, y, z);
  obj.scale.setScalar(s);
  obj.rotation.y = r;
  p.add(obj);
  return obj;
}
export function seed(a = 7261) {
  return () => {
    a = (Math.imul(1664525, a) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}
export const glowMat = (color, power = 0.55) =>
  new T.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: power,
    roughness: 0.45,
    flatShading: true,
  });
export function bake(g) {
  g.updateMatrixWorld(true);
  const groups = new Map(),
    inv = g.matrixWorld.clone().invert();
  g.traverse((m) => {
    if (!m.isMesh) return;
    const geom = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(geom.attributes))
      if (!['position', 'normal'].includes(k) && !(k === 'color' && m.material.vertexColors))
        geom.deleteAttribute(k);
    geom.applyMatrix4(inv.clone().multiply(m.matrixWorld));
    if (!groups.has(m.material)) groups.set(m.material, []);
    groups.get(m.material).push(geom);
  });
  g.clear();
  for (const [material, geos] of groups) {
    const geo = mergeGeometries(geos);
    const m = new T.Mesh(geo, material);
    m.receiveShadow = true;
    g.add(m);
    for (const v of geos) v.dispose();
  }
  return g;
}
export function crystal(color = 0x46e6d8) {
  const g = group(),
    rng = seed(711),
    base = new T.Color(color);
  for (const [x, z, h, r, rx, rz] of [
    [0, 0, 1.85, 0.43, -0.08, 0.13],
    [-0.49, 0.04, 1.24, 0.31, -0.11, 0.41],
    [0.48, 0.02, 1.03, 0.3, 0.12, -0.39],
    [0.07, 0.36, 0.77, 0.24, 0.44, 0.19],
    [-0.27, -0.28, 0.86, 0.23, -0.35, 0.2],
  ]) {
    const pos = [],
      cols = [],
      n = 5,
      point = (i, y, size) => [
        Math.sin((i / n) * Math.PI * 2 + 0.33) * r * size,
        y,
        Math.cos((i / n) * Math.PI * 2 + 0.33) * r * size,
      ];
    function tri(a, b, c, v) {
      pos.push(...a, ...b, ...c);
      const shade = base.clone().multiplyScalar(v);
      for (let j = 0; j < 3; j++) cols.push(shade.r, shade.g, shade.b);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        v = 0.45 + rng() * 0.5;
      const a = point(i, 0, 0.7),
        b = point(j, 0, 0.7),
        c = point(i, h * 0.72, 1),
        d = point(j, h * 0.72, 1);
      tri(a, b, c, v);
      tri(b, d, c, v);
      tri(c, d, [0.04, h, 0], v + 0.3);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        vertexColors: true,
        emissive: base,
        emissiveIntensity: 0.2,
        side: T.DoubleSide,
        metalness: 0.1,
        roughness: 0.32,
      }),
    );
    m.rotation.set(rx, 0, rz);
    m.position.set(x, 0, z);
    g.add(m);
  }
  return g;
}
const darkWood = 0x583d30,
  wood = 0x956848,
  cut = 0xb58a57,
  iron = 0x3a484b;
export function crate() {
  const g = group();
  box(g, 0, 0.48, 0, 1, 0.93, 1, wood);
  for (const z of [-0.52, 0.52]) {
    for (const y of [0.12, 0.82]) box(g, 0, y, z, 1.07, 0.13, 0.09, cut);
    for (const x of [-0.44, 0.44]) box(g, x, 0.46, z, 0.13, 0.73, 0.09, cut);
    box(g, 0, 0.46, z, 0.13, 1.02, 0.07, cut).rotation.z = -0.8;
  }
  for (const x of [-0.5, 0.5]) for (const y of [0.1, 0.82]) box(g, x, y, 0, 0.09, 0.12, 1, cut);
  return g;
}
export function lamp(p, x, y, z) {
  cyl(p, x, y + 0.63, z, 0.055, 0.09, 1.26, darkWood, 6);
  box(p, x, y + 1.35, z, 0.36, 0.13, 0.36, iron);
  box(p, x, y + 1.57, z, 0.24, 0.36, 0.25, glowMat(0xffbd54, 1.5));
  cyl(p, x, y + 1.84, z, 0.04, 0.27, 0.22, iron, 4);
  for (const dx of [-0.13, 0.13])
    for (const dz of [-0.13, 0.13]) box(p, x + dx, y + 1.57, z + dz, 0.028, 0.35, 0.028, iron);
}
export function stall() {
  const g = group();
  for (const x of [-1.14, 1.14])
    for (const z of [-0.62, 0.68]) {
      box(g, x, 1.05, z, 0.13, 2.1, 0.14, cut);
    }
  box(g, 0, 0.57, 0, 2.46, 0.93, 1.28, darkWood);
  for (let i = 0; i < 9; i++)
    box(g, -1.08 + i * 0.27, 0.57, 0.67, 0.245, 0.8, 0.08, i % 2 ? wood : cut);
  box(g, 0, 1.03, 0.1, 2.62, 0.15, 1.53, cut);
  for (let i = 0; i < 7; i++) {
    const c = i % 2 ? 0xe4bd84 : 0xbb5d39;
    box(g, -1.23 + i * 0.41, 2.14, 0.05, 0.41, 0.1, 1.95, c).rotation.x = 0.15;
    box(g, -1.23 + i * 0.41, 1.87, 0.99, 0.41, 0.33, 0.09, c);
  }
  for (let i = 0; i < 5; i++)
    rock(g, -0.87 + i * 0.16, 1.2, 0.25, 0.15, 0.14, 0.15, i % 2 ? 0xce893e : 0xd49d4f);
  put(g, crate(), 1.6, 0, -0.1, 0.71, -0.21);
  return g;
}
export function anvil() {
  const g = group();
  cyl(g, 0, 0.35, 0, 0.62, 0.77, 0.7, wood, 8);
  cyl(g, 0, 0.68, 0, 0.64, 0.64, 0.11, iron, 8);
  box(g, 0, 0.81, 0, 1.1, 0.16, 0.65, 0x596670);
  box(g, 0, 1, 0, 0.62, 0.35, 0.49, 0x536275);
  box(g, 0, 1.24, 0, 1.2, 0.22, 0.69, 0x96aab0);
  const horn = cyl(g, -0.75, 1.23, 0, 0.01, 0.29, 0.7, 0x879fa7, 5);
  horn.rotation.z = Math.PI / 2;
  pole(g, [-0.05, 1.32, 0.07], [0.93, 1.72, 0.07], 0.08, cut);
  box(g, 0.86, 1.72, 0.07, 0.41, 0.37, 0.55, 0x596673).rotation.z = 0.45;
  return g;
}
export function portal() {
  const g = group();
  cyl(g, 0, 0.19, 0, 1.45, 1.66, 0.38, 0x5e586e, 8);
  cyl(g, 0, 0.42, 0, 1.28, 1.42, 0.17, 0x898096, 8);
  const core = glowMat(0x9455ed, 1),
    dark = 0x464053;
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7,
      m = box(
        g,
        Math.sin(a) * 1.04,
        1.88 + Math.cos(a) * 1.31,
        0,
        0.45,
        0.48,
        0.61,
        i % 2 ? 0x5e546c : dark,
      );
    m.rotation.z = a * -1;
    if (i % 2 === 0) {
      const r = box(
        g,
        Math.sin(a) * 1.05,
        1.89 + Math.cos(a) * 1.31,
        0.323,
        0.1,
        0.25,
        0.045,
        core,
      );
      r.rotation.z = -a;
    }
  }
  const ring = mesh(g, new T.TorusGeometry(1, 0.075, 5, 32), core, 0, 1.88, 0.12, 1, 1.24, 1);
  const disk = mesh(
    g,
    new T.CircleGeometry(0.96, 32),
    new T.MeshBasicMaterial({ color: 0x382c60, side: T.DoubleSide }),
    0,
    1.88,
    0.04,
    1,
    1.24,
    1,
  );
  for (let i = 0; i < 3; i++) {
    const m = mesh(
      g,
      new T.TorusGeometry(0.32 + i * 0.22, 0.014, 4, 32, Math.PI * 1.52),
      core,
      0,
      1.88,
      0.115,
      1,
      1.2,
      1,
    );
    m.rotation.z = i * 2.12;
  }
  for (let i = 0; i < 8; i++)
    rock(g, Math.sin(i * 9) * 0.63, 1.87 + Math.cos(i * 8) * 0.82, 0.142, 0.035, 0.052, 0.02, core);
  return g;
}
export function training() {
  const g = group(),
    leather = 0xa36740;
  for (const x of [-0.46, 0.46]) pole(g, [x, 0, 0.4], [x, 1.65, 0], 0.08, wood);
  const target = cyl(g, 0, 1.38, 0, 0.82, 0.82, 0.23, leather, 12);
  target.rotation.x = Math.PI / 2;
  for (const [r, c, z] of [
    [0.64, 0xe8c894, 0.14],
    [0.47, 0x9d543a, 0.17],
    [0.31, 0xe8c894, 0.2],
    [0.14, 0xa45839, 0.23],
  ]) {
    const m = cyl(g, 0, 1.38, z, r, r, 0.05, c, 14);
    m.rotation.x = Math.PI / 2;
  }
  put(g, crate(), 0.96, 0, 0.2, 0.62, 0.12);
  return g;
}
export function pickaxe() {
  const g = group();
  pole(g, [0, 0.05, 0], [0, 1.65, 0], 0.096, cut);
  pole(g, [-0.08, 1.63, 0], [0.51, 1.48, 0], 0.105, 0x92bbbb);
  pole(g, [0.51, 1.48, 0], [0.72, 1.18, 0], 0.066, 0x698c90);
  pole(g, [-0.55, 1.47, 0], [-0.08, 1.63, 0], 0.12, 0x9cbabc);
  g.rotation.z = -0.45;
  return g;
}
export function bricks() {
  const g = group(),
    cols = [0xc17852, 0xaf6246, 0xd48b60];
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 3 - y; x++)
      for (let z = 0; z < 2; z++)
        box(
          g,
          (x - (2 - y) / 2) * 0.84,
          y * 0.34 + 0.18,
          z * 0.45 - 0.24,
          0.8,
          0.32,
          0.41,
          cols[(x + z + y) % 3],
        );
  return g;
}
export function rifle() {
  const g = group();
  box(g, 0, 0, 0.05, 0.16, 0.19, 0.78, 0x354448);
  box(g, 0, -0.04, -0.49, 0.2, 0.27, 0.44, 0x986a44);
  box(g, 0, -0.18, -0.12, 0.13, 0.24, 0.15, iron);
  const b = cyl(g, 0, 0, 0.75, 0.052, 0.069, 0.88, 0x596b74);
  b.rotation.x = Math.PI / 2;
  const tip = cyl(g, 0, 0, 1.17, 0.081, 0.081, 0.18, iron);
  tip.rotation.x = Math.PI / 2;
  box(g, 0, 0.125, 0.04, 0.08, 0.11, 0.25, iron);
  const scope = cyl(g, 0, 0.21, 0.065, 0.084, 0.084, 0.39, 0x242e34);
  scope.rotation.x = Math.PI / 2;
  return g;
}
let model;
const uniformBodies = new Map();
export function setModel(g) {
  model = g;
  model.children[0]?.rotation.set(0, 0, 0);
}
const outfits = [0x377065, 0xb75f46, 0x477b9e, 0x74558d, 0xb19053];
export function frog(style = 0, gear = 'scout') {
  const g = group();
  if (model) {
    const styleKey = style + '-' + gear;
    if (!uniformBodies.has(styleKey)) {
      const mannequin = model.clone(true),
        dye = new T.Color(outfits[style % outfits.length]);
      mannequin.traverse((m) => {
        if (!m.isMesh || !m.material.name.includes('golden skin')) return;
        const geom = m.geometry.clone(),
          pos = geom.attributes.position,
          col = geom.attributes.color;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i),
            y = pos.getY(i),
            z = pos.getZ(i);
          const leg = y > 0.56 && y < 1.58,
            back = z < -0.17 && y >= 1.58 && y < 3.1,
            bib = z > 0.15 && Math.abs(x) < 0.68 && y > 1.45 && y < 2.45,
            strap = Math.abs(Math.abs(x) - 0.48) < 0.12 && y >= 2.4 && y < 3.17 && z > 0;
          if (leg || back || bib || strap) {
            const f = leg ? 0.7 : strap ? 1.2 : 1;
            col.setXYZ(i, dye.r * f, dye.g * f, dye.b * f);
          }
        }
        m.geometry = geom;
      });
      uniformBodies.set(styleKey, mannequin);
    }
    const body = uniformBodies.get(styleKey).clone(true);
    body.scale.setScalar(0.38);
    g.add(body);
  } else {
    rock(g, 0, 0.78, 0, 0.55, 0.79, 0.46, 0xf3c34b);
    rock(g, 0, 1.54, 0, 0.42, 0.38, 0.38, 0xf5cc4a);
    for (const x of [-0.15, 0.15]) rock(g, x, 1.65, 0.29, 0.11, 0.13, 0.07, 0x485d36);
  }
  // Raised olive eyes preserve the model's expression at the overhead camera angle.
  for (const sign of [-1, 1]) {
    mesh(
      g,
      new T.SphereGeometry(1, 14, 10),
      0xa6ae64,
      sign * 0.105,
      1.805,
      0.234,
      0.071,
      0.077,
      0.065,
    );
    mesh(
      g,
      new T.SphereGeometry(1, 12, 8),
      0x233722,
      sign * 0.105 + 0.008,
      1.824,
      0.285,
      0.042,
      0.048,
      0.031,
    );
    mesh(
      g,
      new T.SphereGeometry(1, 7, 6),
      0xe6ebcb,
      sign * 0.105 + 0.016,
      1.848,
      0.305,
      0.012,
      0.014,
      0.009,
    );
  }
  const col = outfits[style % outfits.length];
  const jacket = cyl(g, 0, 0.67, 0.035, 0.42, 0.53, 0.59, col, 12);
  jacket.scale.z = 0.91;
  const belt = cyl(g, 0, 0.49, 0.035, 0.52, 0.52, 0.09, 0x493f37, 12);
  belt.scale.z = 0.92;
  box(g, 0, 0.5, 0.52, 0.105, 0.08, 0.035, 0xc69f67);
  const scarf = cyl(g, 0, 1.43, 0.005, 0.27, 0.3, 0.095, col, 14);
  scarf.scale.z = 1.04;
  box(g, -0.14, 1.32, 0.26, 0.135, 0.21, 0.06, col).rotation.z = -0.18;
  if (gear === 'worker') {
    cyl(g, 0, 1.99, -0.082, 0.17, 0.28, 0.16, 0xec9c3f, 12);
    cyl(g, 0, 1.92, -0.09, 0.295, 0.29, 0.042, 0xe3a443, 12);
    box(g, 0, 2.015, 0.13, 0.105, 0.105, 0.065, 0xffd58b);
  } else if (gear === 'merchant' || gear === 'trainer') {
    cyl(g, 0, 2.01, -0.1, 0.065, 0.25, 0.25, col, 9);
    const brim = cyl(g, 0, 1.925, -0.12, 0.34, 0.35, 0.045, 0xb59262, 12);
    brim.rotation.x = -0.16;
  } else {
    const cap = mesh(
      g,
      new T.SphereGeometry(1, 14, 8),
      col,
      -0.016,
      1.919,
      -0.074,
      0.241,
      0.109,
      0.214,
    );
    cap.rotation.z = 0.12;
    box(g, 0.08, 1.915, -0.23, 0.27, 0.039, 0.2, col).rotation.z = 0.1;
  }
  box(g, -0.4, 0.63, 0.19, 0.22, 0.23, 0.18, 0x805d3c);
  box(g, -0.4, 0.72, 0.27, 0.24, 0.07, 0.06, 0xc7985c);
  if (gear === 'scout' || gear === 'enemy') {
    const gun = rifle();
    gun.name = 'field-rifle';
    put(g, gun, 0.02, 0.92, 0.45, 0.95, 1.34);
    gun.rotation.order = 'YXZ';
    gun.rotation.x = -0.23;
  } else if (gear === 'worker') put(g, pickaxe(), 0.42, 0.42, 0.12, 0.72);
  return g;
}
export function pine(p, x, z, h, c, rng, y = 0) {
  cyl(p, x, y + h * 0.19, z, h * 0.042, h * 0.063, h * 0.38, 0x604c3f, 6);
  const shades = [0.76, 0.91, 1.06];
  for (let i = 0; i < 3; i++) {
    const m = cyl(
      p,
      x,
      y + h * (0.42 + i * 0.205),
      z,
      0,
      h * (0.278 - i * 0.057),
      h * (0.57 - i * 0.055),
      new T.Color(c).multiplyScalar(shades[i]).getHex(),
      6,
    );
    m.rotation.y = rng() * 0.5;
  }
}
export function cave(color, stone) {
  const g = group(),
    r = seed(88);
  for (const [x, y, z, w, h, d] of [
    [-1.6, 0.86, -0.6, 1.35, 1.5, 1.6],
    [1.67, 1, -0.7, 1.34, 1.73, 1.7],
    [-0.72, 2.02, -1.1, 1.7, 1.45, 1.63],
    [1, 2, -1.34, 1.42, 1.48, 1.6],
    [0.1, 1, -2.07, 2.3, 1.7, 1.5],
  ]) {
    rock(g, x, y, z, w, h, d, stone).rotation.y = r() * 2;
  }
  const hole = mesh(
    g,
    new T.CircleGeometry(1, 10),
    new T.MeshBasicMaterial({ color: 0x0b2226 }),
    0,
    1,
    0.38,
    1.26,
    1.34,
    1,
  );
  for (const x of [-1.08, 1.09]) {
    box(g, x, 1.05, 0.57, 0.28, 2.12, 0.41, wood).rotation.z = x * 0.08;
    box(g, x, 0.35, 0.57, 0.3, 0.15, 0.44, iron);
  }
  box(g, 0, 2.11, 0.57, 2.63, 0.32, 0.51, cut).rotation.z = 0.035;
  for (const x of [-0.45, 0.45]) pole(g, [x, 0.07, 0.1], [x * 1.35, 0.07, 3.35], 0.045, 0x6d7473);
  for (let i = 0; i < 8; i++) box(g, 0, 0.055, 0.36 + i * 0.41, 1.54, 0.09, 0.13, wood);
  put(g, crystal(color), -1.85, 0.1, 0.95, 0.79);
  put(g, crystal(color), 1.8, 0.08, 1, 0.59, 0.5);
  lamp(g, 1.32, 0, 0.98);
  return g;
}
export function crane() {
  const g = group();
  box(g, 0, 0.22, 0, 1.7, 0.42, 1.5, 0x66625b);
  box(g, 0, 1.94, 0, 0.31, 3.51, 0.32, cut);
  pole(g, [-0.65, 0.35, 0.04], [0, 2.24, 0.04], 0.15, wood, true);
  pole(g, [0.69, 0.34, -0.04], [0, 2.2, -0.04], 0.15, wood, true);
  pole(g, [-0.82, 3.16, 0], [2.08, 4.37, 0], 0.22, cut, true);
  pole(g, [0, 2.44, 0], [1.48, 4.12, 0], 0.14, wood, true);
  pole(g, [1.92, 4.21, 0], [1.92, 1.39, 0], 0.034, iron);
  put(g, crate(), 1.92, 0.66, 0, 0.76);
  put(g, bricks(), -0.97, 0, 1.13, 0.72);
  put(g, bricks(), 0.47, 0, 1.48, 0.64);
  return g;
}
