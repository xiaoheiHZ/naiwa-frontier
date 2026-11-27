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

// Distinct 3D item models used both in the 3D world and rendered as crisp UI thumbnails.
export const orePalette = [
  0xd98448, 0x3bf0d8, 0xc988ff,
  0xd45b42, 0xffbe4d, 0xff8c42,
  0x9ec5d8, 0x62d4ff, 0x9cf7e6,
  0xe8b948, 0xd46bff, 0xff6bd6,
  0xa6e1ff, 0x52fff5, 0xff9ef7,
];
export const ingotPalette = [0xe89b52, 0xffc84d, 0x8de0ff, 0xe08cff, 0x76f7ff];

export function oreChunk(color, tier = 0) {
  const g = group();
  if (tier === 0) {
    rock(g, 0, 0.48, 0, 0.78, 0.62, 0.72, 0x515b60).rotation.set(0.2, 0.5, 0.1);
    const oreMat = new T.MeshStandardMaterial({
      color,
      metalness: 0.45,
      roughness: 0.32,
      emissive: color,
      emissiveIntensity: 0.22,
      flatShading: true,
    });
    for (const [x, y, z, s] of [
      [-0.36, 0.62, 0.34, 0.28],
      [0.32, 0.72, 0.22, 0.32],
      [0.05, 0.92, -0.1, 0.26],
      [-0.22, 0.42, -0.34, 0.25],
      [0.36, 0.36, -0.26, 0.22],
    ]) {
      rock(g, x, y, z, s, s * 0.9, s, oreMat).rotation.set(x * 3, y * 4, z * 2);
    }
  } else if (tier === 1) {
    rock(g, 0, 0.22, 0, 0.82, 0.32, 0.76, 0x455258);
    put(g, crystal(color), 0, 0.22, 0, 0.78, 0.4);
  } else {
    rock(g, 0, 0.18, 0, 0.74, 0.24, 0.74, 0x3b4450);
    const core = mesh(g, new T.OctahedronGeometry(0.62, 0), glowMat(color, 0.85), 0, 0.95, 0, 0.86, 1.32, 0.86);
    core.rotation.y = 0.5;
    const ring = mesh(g, new T.TorusGeometry(0.76, 0.055, 6, 24), glowMat(0xffe799, 0.8), 0, 0.92, 0);
    ring.rotation.set(1.1, 0.4, 0.2);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      mesh(g, new T.OctahedronGeometry(0.18, 0), glowMat(color, 0.7), Math.cos(a) * 0.68, 0.62 + (i % 2) * 0.38, Math.sin(a) * 0.68);
    }
  }
  return g;
}

export function ingotBar(color = 0xf4b94b) {
  const g = group();
  const mat = new T.MeshStandardMaterial({
    color,
    metalness: 0.62,
    roughness: 0.22,
    emissive: color,
    emissiveIntensity: 0.24,
    flatShading: true,
  });
  const barGeo = new T.CylinderGeometry(0.32, 0.44, 1.32, 4);
  barGeo.rotateZ(Math.PI / 2);
  barGeo.rotateX(Math.PI / 4);
  for (const [x, y, z, ry] of [
    [0, 0.22, 0.3, 0.08],
    [0, 0.22, -0.32, -0.06],
    [0, 0.62, 0, 0.14],
  ]) {
    const m = mesh(g, barGeo, mat, x, y, z, 1, 0.72, 0.92);
    m.rotation.y = ry;
  }
  return g;
}

export function coinPile() {
  const g = group();
  const gold = new T.MeshStandardMaterial({
    color: 0xffd24c,
    metalness: 0.58,
    roughness: 0.24,
    emissive: 0xd98e1e,
    emissiveIntensity: 0.24,
  });
  for (const [x, z, n] of [
    [-0.36, 0.12, 5],
    [0.34, 0.18, 4],
    [0.02, -0.28, 6],
  ]) {
    for (let i = 0; i < n; i++) cyl(g, x + (i % 2) * 0.02, 0.09 + i * 0.14, z, 0.32, 0.32, 0.11, gold, 14);
  }
  return g;
}

export function shardCrystal() {
  const g = group();
  const mat = glowMat(0xc87aff, 0.9);
  const core = mesh(g, new T.OctahedronGeometry(0.65, 0), mat, 0, 0.85, 0, 0.72, 1.38, 0.72);
  core.rotation.y = 0.5;
  mesh(g, new T.OctahedronGeometry(0.35, 0), glowMat(0x88f2ff, 0.8), 0.45, 0.52, 0.22, 0.7, 1.2, 0.7).rotation.z = -0.35;
  mesh(g, new T.OctahedronGeometry(0.32, 0), glowMat(0xf4a8ff, 0.8), -0.42, 0.48, -0.18, 0.7, 1.15, 0.7).rotation.z = 0.35;
  return g;
}

export function armorShield() {
  const g = group();
  const rim = new T.MeshStandardMaterial({ color: 0xdfb259, metalness: 0.55, roughness: 0.3 });
  const plate = new T.MeshStandardMaterial({ color: 0x3b7665, metalness: 0.3, roughness: 0.45 });
  box(g, 0, 0.85, 0, 1.05, 1.22, 0.18, plate);
  box(g, 0, 0.85, 0.06, 1.14, 1.3, 0.08, rim);
  box(g, 0, 0.85, 0.09, 0.9, 1.06, 0.08, plate);
  mesh(g, new T.OctahedronGeometry(0.24, 0), glowMat(0xffe184, 0.7), 0, 0.88, 0.18);
  return g;
}

export function speedGear() {
  const g = group();
  const brass = new T.MeshStandardMaterial({ color: 0xf0be52, metalness: 0.6, roughness: 0.26 });
  const rim = mesh(g, new T.TorusGeometry(0.54, 0.14, 8, 18), brass, 0, 0.82, 0);
  rim.rotation.y = 0.25;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const t = box(g, Math.cos(a) * 0.72, 0.82 + Math.sin(a) * 0.72, 0, 0.22, 0.22, 0.22, brass);
    t.rotation.z = a;
  }
  mesh(g, new T.OctahedronGeometry(0.28, 0), glowMat(0x63f5dc, 0.9), 0, 0.82, 0);
  return g;
}

export function relicModel(kind) {
  const g = group();
  if (kind === 'prism') {
    mesh(g, new T.OctahedronGeometry(0.58, 0), glowMat(0x7ef7eb, 0.95), 0, 0.92, 0, 0.75, 1.4, 0.75);
    const r1 = mesh(g, new T.TorusGeometry(0.76, 0.06, 6, 24), glowMat(0xffdc78, 0.8), 0, 0.92, 0);
    r1.rotation.set(1.1, 0.4, 0);
    const r2 = mesh(g, new T.TorusGeometry(0.62, 0.05, 6, 24), glowMat(0xd596ff, 0.8), 0, 0.92, 0);
    r2.rotation.set(-0.8, 0.7, 0.4);
  } else if (kind === 'boots') {
    for (const s of [-1, 1]) {
      box(g, s * 0.34, 0.48, -0.06, 0.36, 0.72, 0.38, 0x3b7665);
      box(g, s * 0.34, 0.22, 0.18, 0.38, 0.28, 0.56, 0x865632);
      box(g, s * 0.54, 0.64, -0.14, 0.12, 0.34, 0.44, glowMat(0xffe07a, 0.8)).rotation.x = -0.35;
    }
  } else if (kind === 'scope') {
    const body = cyl(g, 0, 0.8, 0, 0.24, 0.32, 1.35, 0x3a4850, 12);
    body.rotation.z = Math.PI / 2;
    const lens = cyl(g, 0.68, 0.8, 0, 0.26, 0.26, 0.1, glowMat(0xffd457, 1.1), 12);
    lens.rotation.z = Math.PI / 2;
    for (const x of [-0.3, 0.25]) cyl(g, x, 0.8, 0, 0.33, 0.33, 0.12, 0xd9ad57, 12).rotation.z = Math.PI / 2;
  } else if (kind === 'foundry') {
    box(g, 0, 0.45, 0, 1.0, 0.72, 0.78, 0x5a4c47);
    box(g, 0, 0.45, 0.42, 0.65, 0.42, 0.1, glowMat(0xff7824, 1.25));
    const ring = mesh(g, new T.TorusGeometry(0.55, 0.08, 6, 20), glowMat(0xffcf54, 0.9), 0, 1.05, 0);
    ring.rotation.x = 0.7;
  } else if (kind === 'crest') {
    box(g, 0, 0.82, 0, 0.92, 1.15, 0.16, 0x4b2a66);
    box(g, 0, 0.82, 0.06, 1.02, 1.24, 0.08, 0xf2c04c);
    mesh(g, new T.OctahedronGeometry(0.32, 0), glowMat(0xff6ef0, 1.2), 0, 0.85, 0.16);
  } else {
    const ring = cyl(g, 0, 0.78, 0, 0.68, 0.68, 0.18, 0xdca94a, 18);
    ring.rotation.x = Math.PI / 2;
    const face = cyl(g, 0, 0.78, 0.06, 0.56, 0.56, 0.08, 0xf7ecd0, 18);
    face.rotation.x = Math.PI / 2;
    box(g, 0, 0.96, 0.13, 0.12, 0.42, 0.08, glowMat(0xe85a48, 0.8));
    box(g, 0, 0.6, 0.13, 0.12, 0.42, 0.08, 0x3c6b8c);
  }
  return g;
}

export function starlightModel() {
  const g = group();
  const gold = glowMat(0xffe478, 1.25);
  mesh(g, new T.OctahedronGeometry(0.58, 0), gold, 0, 0.88, 0, 0.42, 1.35, 0.42);
  mesh(g, new T.OctahedronGeometry(0.58, 0), gold, 0, 0.88, 0, 1.35, 0.42, 0.42);
  mesh(g, new T.OctahedronGeometry(0.58, 0), gold, 0, 0.88, 0, 0.42, 0.42, 1.35);
  const ring = mesh(g, new T.TorusGeometry(0.84, 0.05, 6, 24), glowMat(0x7ef7ff, 1.0), 0, 0.88, 0);
  ring.rotation.set(0.9, 0.5, 0.2);
  return g;
}

export function curioModel(id) {
  const g = group();
  const gold = new T.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.62, roughness: 0.24 });
  if (id === 'curio-seal') {
    box(g, 0, 0.28, 0, 0.92, 0.42, 0.92, gold);
    cyl(g, 0, 0.78, 0, 0.3, 0.36, 0.62, 0x298f6d, 8);
    mesh(g, new T.SphereGeometry(0.28, 10, 8), gold, 0, 1.15, 0);
  } else if (id === 'curio-watch') {
    const c = cyl(g, 0, 0.78, 0, 0.62, 0.62, 0.18, 0xcad9e6, 18);
    c.rotation.x = Math.PI / 2;
    const f = cyl(g, 0, 0.78, 0.06, 0.5, 0.5, 0.08, glowMat(0x9ce2ff, 0.55), 18);
    f.rotation.x = Math.PI / 2;
    mesh(g, new T.TorusGeometry(0.18, 0.04, 6, 14), gold, 0, 1.48, 0);
  } else if (id === 'curio-core') {
    rock(g, 0, 0.75, 0, 0.74, 0.78, 0.72, 0x3b2c2a);
    mesh(g, new T.IcosahedronGeometry(0.54, 0), glowMat(0xff6229, 1.4), 0, 0.75, 0);
  } else if (id === 'curio-pinecone') {
    const cols = [0xff7eb3, 0xffd166, 0x52f2c5, 0x70b5ff, 0xc988ff];
    for (let i = 0; i < 5; i++) {
      cyl(g, 0, 0.28 + i * 0.22, 0, 0.48 - i * 0.08, 0.22 + (4 - i) * 0.06, 0.28, glowMat(cols[i], 0.55), 7);
    }
  } else if (id === 'curio-lamp') {
    cyl(g, 0, 0.22, 0, 0.42, 0.5, 0.22, gold, 8);
    cyl(g, 0, 0.74, 0, 0.34, 0.34, 0.76, glowMat(0x4bf7c8, 1.25), 8);
    cyl(g, 0, 1.24, 0, 0.12, 0.48, 0.32, gold, 8);
  } else if (id === 'curio-lens') {
    const r = mesh(g, new T.TorusGeometry(0.56, 0.1, 8, 22), gold, 0, 0.84, 0);
    r.rotation.y = 0.2;
    const glass = cyl(g, 0, 0.84, 0, 0.5, 0.5, 0.08, glowMat(0xc87aff, 0.95), 18);
    glass.rotation.x = Math.PI / 2;
  } else if (id === 'curio-crown') {
    cyl(g, 0, 0.48, 0, 0.62, 0.54, 0.32, 0x8be0ff, 12);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      mesh(g, new T.ConeGeometry(0.16, 0.56, 4), glowMat(0xb8f3ff, 0.95), Math.cos(a) * 0.52, 0.84, Math.sin(a) * 0.52);
    }
  } else {
    mesh(g, new T.OctahedronGeometry(0.55, 0), glowMat(0x62f5ff, 1.35), 0, 0.88, 0);
    const r1 = mesh(g, new T.TorusGeometry(0.76, 0.06, 6, 22), glowMat(0xff94f7, 1.0), 0, 0.88, 0);
    r1.rotation.set(1.0, 0.5, 0);
    const r2 = mesh(g, new T.TorusGeometry(0.76, 0.06, 6, 22), glowMat(0xffe178, 1.0), 0, 0.88, 0);
    r2.rotation.set(-0.9, -0.4, 0.6);
  }
  return g;
}

export function meteorModel(color = 0xff75e8) {
  const g = group();
  rock(g, 0, 0.52, 0, 1.15, 0.76, 1.05, 0x393444).rotation.set(0.2, 0.6, 0.1);
  const core = put(g, crystal(color), 0, 0.48, 0, 1.15, 0.3);
  const halo = mesh(
    g,
    new T.TorusGeometry(1.38, 0.065, 6, 28),
    new T.MeshBasicMaterial({ color: 0xffe485, transparent: true, opacity: 0.75 }),
    0,
    0.15,
    0,
  );
  halo.rotation.x = Math.PI / 2;
  const beam = mesh(
    g,
    new T.CylinderGeometry(0.16, 0.68, 28, 12, 1, true),
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.22,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    0,
    14,
    0,
  );
  g.userData.halo = halo;
  g.userData.cluster = core;
  g.userData.beam = beam;
  return g;
}
