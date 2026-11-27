import {
  T,
  group,
  mesh,
  box,
  rock,
  cyl,
  pole,
  put,
  seed,
  glowMat,
  crate,
  bricks,
  crystal,
  ingotBar,
  coinPile,
} from './objects.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

// Shared camera-to-hero foliage dither fade uniforms (Zelda BotW / Genshin style anti-occlusion).
export const foliageUniforms = {
  uCam: { value: new T.Vector3() },
  uHero: { value: new T.Vector3() },
  uFade: { value: 1.0 },
};

// Bake diffuse colours into static vertices so a tiled roof or an entire tree needs one draw call.
const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: T.DoubleSide });

export const foliageMat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.91,
  side: T.DoubleSide,
});
foliageMat.onBeforeCompile = (shader) => {
  shader.uniforms.uCam = foliageUniforms.uCam;
  shader.uniforms.uHero = foliageUniforms.uHero;
  shader.uniforms.uFade = foliageUniforms.uFade;
  shader.vertexShader =
    'varying vec3 vFoliageWorld;\n' +
    shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>
 vec4 fwp = vec4(transformed, 1.0);
 #ifdef USE_INSTANCING
   fwp = instanceMatrix * fwp;
 #endif
 vFoliageWorld = (modelMatrix * fwp).xyz;`,
    );
  shader.fragmentShader =
    'uniform vec3 uCam; uniform vec3 uHero; uniform float uFade; varying vec3 vFoliageWorld;\n' +
    shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
 if (uFade > 0.5) {
   vec3 ab = uHero - uCam;
   float ab2 = max(dot(ab, ab), 0.001);
   float proj = dot(vFoliageWorld - uCam, ab) / ab2;
   if (proj > 0.02 && proj < 0.96) {
     vec3 closest = uCam + ab * proj;
     float dist = length(vFoliageWorld - closest);
     float radius = mix(2.55, 1.55, proj);
     if (dist < radius) {
       float keep = smoothstep(radius * 0.22, radius, dist);
       vec2 px = mod(floor(gl_FragCoord.xy), 4.0);
       float bayer = mod(px.x * 2.0 + px.y * 3.0, 4.0) * 0.25 + mod(px.x + px.y, 2.0) * 0.125;
       if (keep < bayer + 0.08) discard;
     }
   }
 }`,
    );
};
foliageMat.customProgramCacheKey = () => 'naiwa-foliage-dither';

export function batch(source, tile = 500, targetMat = matte) {
  source.updateMatrixWorld(true);
  const buckets = new Map(),
    inverse = source.matrixWorld.clone().invert();
  source.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material,
      matrix = inverse.clone().multiply(o.matrixWorld);
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(matrix);
    const colored = m.isMeshStandardMaterial && !m.map && !m.transparent && !m.emissive?.getHex();
    let material = m;
    if (colored) {
      material = targetMat;
      const n = geo.attributes.position.count,
        existing = m.vertexColors && geo.attributes.color;
      const colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        colors[i * 3] = m.color.r * (existing ? existing.getX(i) : 1);
        colors[i * 3 + 1] = m.color.g * (existing ? existing.getY(i) : 1);
        colors[i * 3 + 2] = m.color.b * (existing ? existing.getZ(i) : 1);
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    }
    for (const k of Object.keys(geo.attributes))
      if (
        !['position', 'normal'].includes(k) &&
        !(k === 'color' && material.vertexColors) &&
        !(k === 'uv' && material.map)
      )
        geo.deleteAttribute(k);
    const key =
      material.uuid + ':' + Math.floor(matrix.elements[12] / tile) + ':' + Math.floor(matrix.elements[14] / tile);
    if (!buckets.has(key)) buckets.set(key, { material, geos: [] });
    buckets.get(key).geos.push(geo);
  });
  source.clear();
  for (const { material, geos } of buckets.values()) {
    const geometry = mergeGeometries(geos);
    geometry.computeBoundingSphere();
    const m = new T.Mesh(geometry, material);
    m.castShadow = true;
    m.receiveShadow = true;
    source.add(m);
    for (const g of geos) g.dispose();
  }
  return source;
}

const timber = 0x684731,
  beam = 0x785538,
  honey = 0xb38a58,
  wall = 0xdbc69d,
  sill = 0x98774f;
const tiles = [0xb65e43, 0xc8794d, 0xb76b49, 0xcf8959, 0xa6543e, 0xc37150];
const warmWindowMat = new T.MeshStandardMaterial({
  color: 0xffd584,
  emissive: 0xffa947,
  emissiveIntensity: 0.44,
  roughness: 0.4,
});

function triangle(g, a, b, c, color) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3));
  geo.computeVertexNormals();
  return mesh(g, geo, color, 0, 0, 0);
}

function shutterWindow(p, x, y, z, w = 1, h = 1) {
  box(p, x, y, z, w + 0.22, h + 0.18, 0.08, timber);
  box(p, x, y, z + 0.052, w, h, 0.075, warmWindowMat);
  box(p, x, y, z + 0.12, 0.09, h, 0.08, beam);
  box(p, x, y + 0.09, z + 0.13, w, 0.08, 0.08, beam);
  box(p, x, y - h / 2 - 0.09, z + 0.12, w + 0.34, 0.12, 0.27, sill);
  for (const s of [-1, 1]) {
    box(p, x + s * (w * 0.5 + 0.28), y, z + 0.025, 0.45, h + 0.07, 0.09, 0x67775c);
    for (const off of [-0.27, 0.22])
      box(p, x + s * (w * 0.5 + 0.28), y + h * off, z + 0.095, 0.45, 0.06, 0.04, 0x394d45);
  }
}

function roof(p, w, d, y, rise, scheme, rng) {
  const ext = 0.56,
    half = w / 2 + ext,
    slope = rise / half,
    angle = Math.atan(slope);
  for (const s of [-1, 1]) {
    const base = box(p, (s * half) / 2, y + rise / 2, 0, Math.hypot(half, rise) + 0.11, 0.24, d + 1.2, 0x714c38);
    base.rotation.z = -s * angle;
    const rows = Math.max(4, Math.round(half / 0.83)),
      cols = Math.ceil((d + 1.08) / 0.94);
    for (let j = 0; j < rows; j++) {
      const u = ((j + 0.56) / rows) * half;
      for (let i = 0; i < cols; i++) {
        const z = -(d + 1.1) / 2 + ((i + 0.5) * (d + 1.1)) / cols;
        const sh = box(
          p,
          s * u,
          y + rise - u * slope + 0.15 + (rows - j) * 0.017,
          z,
          Math.hypot(half / rows, rise / rows) * 1.14,
          0.13,
          ((d + 1.1) / cols) * 0.987,
          scheme[Math.floor(rng() * scheme.length)],
        );
        sh.rotation.z = -s * angle;
      }
    }
    for (const z of [-d / 2 - 0.61, d / 2 + 0.61])
      pole(p, [s * half, y - 0.08, z], [0, y + rise + 0.045, z], 0.19, honey, true);
  }
  box(p, 0, y + rise + 0.2, 0, 0.32, 0.23, d + 1.36, 0x985d43);
}

export function cottage({
  w = 5,
  d = 4.3,
  h = 3.2,
  roofColors = tiles,
  plaster = wall,
  chimney = true,
  porch = false,
  seedId = 1,
} = {}) {
  const p = group(),
    rng = seed(seedId),
    foundation = 0.54;
  box(p, 0, foundation / 2, 0, w + 0.17, foundation, d + 0.16, 0x797a6c);
  box(p, 0, foundation + h / 2, 0, w, h, d, plaster);
  for (const z of [-d / 2, d / 2]) {
    triangle(p, [-w / 2, h + 0.52, z], [w / 2, h + 0.52, z], [0, h + 0.52 + w * 0.43, z], plaster);
    for (const x of [-w / 2, 0, w / 2]) box(p, x, h / 2 + foundation, z, 0.18, h + 0.13, 0.22, beam);
    for (const y of [foundation + 0.04, foundation + h - 0.12])
      box(p, 0, y, z, w + 0.17, 0.18, 0.23, timber);
    for (const x of [-w * 0.28, w * 0.28])
      pole(p, [x, h + 0.48, z], [x * 0.37, h + 0.48 + w * 0.27, z], 0.125, beam, true);
  }
  for (const x of [-w / 2, w / 2]) {
    for (const z of [-d * 0.5, 0, d * 0.5]) box(p, x, foundation + h / 2, z, 0.22, h, 0.16, beam);
    for (const y of [0.57, h + 0.34]) box(p, x, y, 0, 0.23, 0.18, d + 0.16, beam);
    pole(p, [x, 0.68, -d * 0.46], [x, foundation + h - 0.15, -0.14], 0.13, beam, true);
    const win = group();
    shutterWindow(win, 0, 0, 0, 0.77, 0.9);
    put(p, win, x, h * 0.62, d * 0.18, 1, x > 0 ? Math.PI / 2 : -Math.PI / 2);
  }
  const front = d * 0.5;
  box(p, -w * 0.18, 1.34, front + 0.075, 1.12, 1.96, 0.19, timber);
  box(p, -w * 0.18, 1.29, front + 0.19, 0.88, 1.77, 0.07, 0x708575);
  for (let i = 0; i < 3; i++)
    box(p, -w * 0.18 - 0.31 + i * 0.3, 1.29, front + 0.234, 0.026, 1.72, 0.019, 0x536556);
  rock(p, -w * 0.18 + 0.28, 1.3, front + 0.282, 0.07, 0.07, 0.05, 0xdfb868);
  shutterWindow(p, w * 0.26, h * 0.66, front + 0.1, 0.92, 1);
  const y = foundation + h;
  roof(p, w, d, y, w * 0.45, roofColors, rng);
  if (chimney) {
    const x = w * 0.27,
      z = -d * 0.24;
    box(p, x, y + 0.84, z, 0.68, 2.65, 0.77, 0x9b9079);
    for (let j = 0; j < 5; j++)
      box(p, x + (j % 2 ? 0.11 : -0.13), y - 0.04 + j * 0.44, z + 0.395, 0.31, 0.16, 0.05, 0x7e7e74);
    box(p, x, y + 2.22, z, 0.87, 0.22, 0.94, 0xb8a88b);
    box(p, x, y + 2.34, z, 0.53, 0.06, 0.6, 0x544d43);
  }
  if (porch) {
    box(p, 0, 0.21, front + 0.75, w * 0.88, 0.24, 1.6, sill);
    box(p, -w * 0.12, 0.1, front + 1.7, 1.92, 0.18, 0.44, 0x968e77);
    for (const x of [-w * 0.39, w * 0.39]) {
      box(p, x, 1.35, front + 1.38, 0.14, 2.45, 0.15, honey);
      pole(p, [x, 1.8, front + 1.38], [x * 0.72, 2.48, front + 1.38], 0.1, timber, true);
    }
    box(p, 0, 2.53, front + 0.66, w * 0.94, 0.17, 1.8, 0x73826c).rotation.x = 0.13;
  }
  return p;
}

export function waterwheel() {
  const g = group(),
    wood = 0x9a663f,
    dark = 0x594737;
  const radius = 2.74;
  for (const z of [-0.65, 0.65]) {
    const rim = mesh(g, new T.TorusGeometry(radius, 0.17, 4, 16), wood, 0, 0, z);
    rim.rotation.z = Math.PI / 16;
    mesh(g, new T.TorusGeometry(radius * 0.82, 0.1, 4, 16), dark, 0, 0, z);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      pole(g, [0, 0, z], [Math.sin(a) * radius, Math.cos(a) * radius, z], 0.13, honey, true);
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const paddle = box(
      g,
      Math.sin(a) * radius,
      Math.cos(a) * radius,
      0,
      0.65,
      0.14,
      1.68,
      i % 2 ? wood : honey,
    );
    paddle.rotation.z = -a;
  }
  const hub = cyl(g, 0, 0, 0, 0.35, 0.35, 2.18, dark, 10);
  hub.rotation.x = Math.PI / 2;
  return g;
}

export function windmill() {
  const g = group(),
    sails = group();
  cyl(g, 0, 3.8, 0, 1.5, 2.75, 7.6, 0xd5c39c, 10);
  cyl(g, 0, 0.48, 0, 2.66, 2.83, 0.96, 0x868b7b, 10);
  cyl(g, 0, 8.35, 0, 0.16, 2.08, 1.84, 0x8d5542, 8);
  shutterWindow(g, 0.04, 3.35, 2.14, 0.55, 0.71);
  for (let i = 0; i < 4; i++) {
    const vane = group();
    box(vane, 0, 2.51, 0, 0.13, 5.04, 0.16, beam);
    box(vane, 0.46, 3.12, 0.02, 0.8, 3.34, 0.085, 0xe1cda4);
    for (let j = 0; j < 6; j++) box(vane, 0.45, 1.55 + j * 0.55, 0.08, 0.91, 0.065, 0.055, 0x957647);
    put(sails, vane, 0, 0, 0, 1, 0);
    vane.rotation.z = (i * Math.PI) / 2 + 0.13;
  }
  const hub = cyl(sails, 0, 0, 0.1, 0.3, 0.3, 0.65, timber, 9);
  hub.rotation.x = Math.PI / 2;
  return { body: g, sails };
}

export function tree(type, palette, rng) {
  const g = group(),
    trunk = type === 2 ? 0xb4b097 : 0x73533b;
  if (type === 0) {
    const h = 0.93 + rng() * 0.15;
    pole(g, [0, 0, 0], [0.018, h * 0.8, 0], 0.052, trunk);
    for (let l = 0; l < 5; l++) {
      const n = 8,
        vert = [],
        cols = [],
        base = palette[(l + 1) % palette.length];
      const source = new T.Color(base),
        y = 0.15 + l * 0.135,
        r = (0.36 - l * 0.053) * h;
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.37 * (l % 2)) * 2 * Math.PI) / n,
          an = a + (2 * Math.PI) / n,
          am = (a + an) / 2;
        const p1 = [Math.cos(a) * r * 0.76, y + 0.04, Math.sin(a) * r * 0.76];
        const p2 = [Math.cos(an) * r * 0.76, y + 0.04, Math.sin(an) * r * 0.76];
        const tip = [Math.cos(am) * r * (0.93 + rng() * 0.12), y - 0.051 - rng() * 0.037, Math.sin(am) * r];
        const peak = [0.014, y + 0.36 - l * 0.019, -0.005];
        const lum = 0.8 + 0.23 * rng();
        for (const [va, vb, vc, v] of [
          [peak, p1, tip, lum],
          [peak, tip, p2, lum * 1.07],
          [p1, p2, tip, 0.73],
        ]) {
          vert.push(...va, ...vb, ...vc);
          for (let k = 0; k < 3; k++) cols.push(source.r * v, source.g * v, source.b * v);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(vert, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
      geo.computeVertexNormals();
      mesh(g, geo, foliageMat, 0, 0, 0);
    }
  } else {
    pole(g, [0, 0, 0], [0.025, 0.75, 0], 0.061, trunk);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + 0.2;
      const reach = 0.2 + rng() * 0.13,
        y = 0.51 + rng() * 0.32,
        x = Math.cos(a) * reach,
        z = Math.sin(a) * reach;
      pole(g, [0, 0.32 + i * 0.035, 0], [x, y, z], 0.026, trunk);
      const leaf = mesh(
        g,
        new T.IcosahedronGeometry(1, 1),
        palette[i % palette.length],
        x,
        y,
        z,
        0.245 + rng() * 0.1,
        0.23 + rng() * 0.13,
        0.25 + rng() * 0.11,
      );
      leaf.rotation.y = a;
    }
    rock(g, 0, 0.85, 0, 0.32, 0.29, 0.31, palette[1]);
    if (type === 2)
      for (let i = 0; i < 4; i++) box(g, 0.037, 0.13 + i * 0.09, 0.026, 0.066, 0.015, 0.042, 0x656655);
  }
  return batch(g, 500, foliageMat);
}

export function timberFence(p, coords, floor) {
  for (let i = 0; i < coords.length; i++) {
    const [x, z] = coords[i],
      y = floor(x, z);
    box(p, x, y + 0.69, z, 0.22, 1.38, 0.24, 0x8c6847);
    if (i) {
      const [a, b] = coords[i - 1],
        h = floor(a, b);
      for (const u of [0.43, 0.95]) pole(p, [a, h + u, b], [x, y + u, z], 0.12, honey, true);
    }
  }
}

export function signboard(lines, width = 2.55) {
  const g = group();
  box(g, 0, 1.21, 0, 0.2, 2.42, 0.2, beam);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#584333';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#ae926b';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#f5e4b9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold ' + (lines.length > 1 ? 47 : 63) + 'px "Microsoft YaHei",sans-serif';
  lines.forEach((l, i) => ctx.fillText(l, 256, ((i + 0.5) * 160) / lines.length));
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  box(g, 0, 2.01, 0, width, 0.34 * width, 0.19, 0x765b3e);
  mesh(
    g,
    new T.PlaneGeometry(width * 0.98, width * 0.31),
    new T.MeshStandardMaterial({ map: tex, roughness: 1 }),
    0,
    2.01,
    0.102,
  );
  return g;
}

export function cart() {
  const g = group();
  box(g, 0, 0.64, 0, 1.24, 0.22, 1.82, timber);
  for (const x of [-0.6, 0.6]) {
    box(g, x, 1.01, 0, 0.13, 0.61, 1.73, 0xab7c4f);
    const wheel = cyl(g, x * 1.25, 0.5, 0, 0.47, 0.47, 0.16, 0x4a4439, 10);
    wheel.rotation.z = Math.PI / 2;
  }
  for (const z of [-0.85, 0.85]) box(g, 0, 1.01, z, 1.26, 0.61, 0.14, honey);
  for (const x of [-0.44, 0.44]) pole(g, [x, 0.63, 0.7], [x, 0.41, 2.64], 0.074, beam);
  return g;
}

export function forgeHearth() {
  const g = group();
  box(g, 0, 0.84, 0, 2.38, 1.68, 1.77, 0x7a796c);
  box(g, 0, 2.15, -0.43, 1.36, 2.03, 0.93, 0x79796f);
  box(g, 0, 3.19, -0.43, 1.54, 0.26, 1.1, 0x929080);
  box(g, 0, 0.81, 0.91, 1.31, 0.75, 0.09, 0x382f29);
  for (let i = 0; i < 6; i++)
    rock(
      g,
      ((i % 3) - 0.99) * 0.33,
      0.54 + Math.floor(i / 3) * 0.14,
      0.99,
      0.24,
      0.13,
      0.14,
      glowMat(i % 2 ? 0xffa54d : 0xff5a29, 0.9),
    );
  return g;
}

export function stockyard() {
  const g = group();
  for (let i = 0; i < 4; i++) put(g, bricks(), (i % 2) * 2.12, 0, Math.floor(i / 2) * 1.55, 1.24, i * 0.04);
  for (let i = 0; i < 3; i++) put(g, crate(), -2.04, Math.floor(i / 2) * 0.89, (i % 2) * 0.99, 0.91, 0.03);
  return g;
}

export function campfire() {
  const g = group();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    rock(g, Math.cos(a) * 0.95, 0.14, Math.sin(a) * 0.95, 0.34, 0.24, 0.28, i % 2 ? 0x7f8275 : 0x676b62).rotation.y =
      a;
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4 + 0.2;
    pole(g, [Math.cos(a) * -0.58, 0.14, Math.sin(a) * -0.58], [Math.cos(a) * 0.58, 0.3, Math.sin(a) * 0.58], 0.11, 0x5c3e2a);
  }
  const flames = group();
  flames.userData.motion = 'flame';
  const outer = mesh(flames, new T.ConeGeometry(0.46, 1.15, 6), glowMat(0xff7729, 1.25), 0, 0.58, 0);
  const inner = mesh(flames, new T.ConeGeometry(0.28, 0.82, 5), glowMat(0xffd86b, 1.6), 0.04, 0.52, -0.02);
  outer.rotation.y = 0.4;
  inner.rotation.y = 1.2;
  const light = new T.PointLight(0xffa142, 16, 14, 1.7);
  light.position.set(0, 1.4, 0);
  flames.add(light);
  flames.userData.light = light;
  g.add(flames);
  for (const [bx, bz, yaw] of [
    [-2.1, 0.4, 1.35],
    [1.8, -1.3, 0.55],
  ]) {
    const log = cyl(g, bx, 0.26, bz, 0.22, 0.24, 1.9, 0x7d583c, 8);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = yaw;
  }
  return { root: g, flames };
}

export function treasureChest() {
  const g = group();
  box(g, 0, 0.34, 0, 1.05, 0.62, 0.72, 0x865936);
  const lid = cyl(g, 0, 0.64, 0, 0.36, 0.36, 1.06, 0x99673f, 8);
  lid.rotation.z = Math.PI / 2;
  for (const x of [-0.42, 0.42]) {
    box(g, x, 0.35, 0, 0.11, 0.68, 0.77, 0xd8b15f);
    box(g, x, 0.69, 0, 0.11, 0.32, 0.76, 0xd8b15f);
  }
  box(g, 0, 0.5, 0.38, 0.22, 0.26, 0.09, glowMat(0xffe184, 1.2));
  const halo = mesh(
    g,
    new T.TorusGeometry(0.92, 0.048, 5, 24),
    new T.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.7 }),
    0,
    0.08,
    0,
  );
  halo.rotation.x = Math.PI / 2;
  g.userData.halo = halo;
  return g;
}

export function wildCrystal(color) {
  const g = group();
  rock(g, 0, 0.18, 0, 0.94, 0.36, 0.88, 0x5c6864);
  const cluster = put(g, crystal(color), 0, 0.2, 0, 0.95, 0.4);
  const halo = mesh(
    g,
    new T.TorusGeometry(1.0, 0.046, 5, 24),
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 }),
    0,
    0.08,
    0,
  );
  halo.rotation.x = Math.PI / 2;
  g.userData.halo = halo;
  g.userData.cluster = cluster;
  return g;
}

// =========================================================================
// Dramatic Multi-Tier 3D Camp Expansion Buildings (visibly evolve Lv1/3/6+)
// =========================================================================

export function mineRig(lv = 1, gemColor = 0x49f5da, fill = 0.4) {
  const g = group();
  const tier = lv >= 6 ? 3 : lv >= 3 ? 2 : 1;
  // Rails & overflowing ore hopper cart.
  for (const x of [-0.52, 0.52]) box(g, x, 0.06, 0, 0.09, 0.1, 4.2, 0x7b898d);
  for (let i = -3; i <= 3; i++) box(g, 0, 0.03, i * 0.58, 1.55, 0.07, 0.18, timber);
  const hopper = group();
  box(hopper, 0, 0.62, 0, 1.38, 0.72, 1.85, 0x4d5b61);
  box(hopper, 0, 0.96, 0, 1.48, 0.14, 1.94, 0xc79a53);
  for (const x of [-0.74, 0.74])
    for (const z of [-0.58, 0.58]) {
      const w = cyl(hopper, x, 0.26, z, 0.24, 0.24, 0.14, 0x30393d, 10);
      w.rotation.z = Math.PI / 2;
    }
  // Glowing ore mound inside cart grows with hopper fullness!
  const oreMound = group();
  put(oreMound, crystal(gemColor), 0, 0.72, 0.1, 0.65 + fill * 0.45, 0.3);
  put(oreMound, crystal(gemColor), -0.35, 0.65, -0.35, 0.42 + fill * 0.3, 1.4);
  if (fill > 0.7) {
    const ring = mesh(
      hopper,
      new T.TorusGeometry(1.4, 0.055, 5, 24),
      new T.MeshBasicMaterial({ color: gemColor, transparent: true, opacity: 0.75 }),
      0,
      0.16,
      0,
    );
    ring.rotation.x = Math.PI / 2;
    ring.userData.motion = 'pulseRing';
  }
  hopper.add(oreMound);
  put(g, hopper, 0, 0, 0.85, 1.05);

  // Tier 1+: Wooden crane gantry & ore chute.
  for (const x of [-1.35, 1.35]) {
    box(g, x, 1.65, -1.25, 0.26, 3.3, 0.26, timber);
    pole(g, [x, 0.3, -1.25], [x * 0.6, 3.1, -1.25], 0.14, honey, true);
  }
  box(g, 0, 3.3, -1.25, 3.2, 0.3, 0.34, honey);
  put(g, crate(), -1.85, 0, 0.4, 0.9, 0.18);

  // Tier 2 (Lv.3+): Tall timber derrick hoist tower + spinning pulley + extra crates.
  if (tier >= 2) {
    for (const [x, z] of [
      [-1.4, -2.5],
      [1.4, -2.5],
      [-1.1, -0.2],
      [1.1, -0.2],
    ])
      pole(g, [x, 0, z], [x * 0.45, 5.6, -1.35], 0.18, beam, true);
    box(g, 0, 5.65, -1.35, 1.75, 0.26, 1.45, honey);
    const wheel = mesh(g, new T.TorusGeometry(0.68, 0.1, 6, 14), 0xd4a652, 0, 5.2, -0.75);
    wheel.userData.motion = 'spinZ';
    put(g, crate(), 1.95, 0, 0.35, 1.0, -0.25);
    put(g, crate(), 1.95, 0.92, 0.35, 0.82, 0.12);
  }

  // Tier 3 (Lv.6+): Crystal-powered rotary drill spire + floating energy crown!
  if (tier >= 3) {
    const drill = group();
    drill.position.set(0, 2.2, -1.35);
    const cone = mesh(drill, new T.ConeGeometry(0.58, 2.2, 6), glowMat(gemColor, 1.15), 0, -0.5, 0);
    cone.rotation.x = Math.PI;
    const crown = mesh(drill, new T.TorusGeometry(1.15, 0.08, 6, 20), glowMat(0xffe184, 0.95), 0, 1.8, 0);
    crown.rotation.x = Math.PI / 2;
    drill.userData.motion = 'spinY';
    g.add(drill);
    const light = new T.PointLight(gemColor, 18, 16, 1.7);
    light.position.set(0, 3.8, -1.2);
    g.add(light);
  }
  return g;
}

export function haulStation(lv = 1, fill = 0.4, overclock = false) {
  const g = group();
  const tier = lv >= 6 ? 3 : lv >= 3 ? 2 : 1;
  // Base brick & timber platform + glowing pay chest.
  box(g, 0, 0.16, 0, 3.6, 0.32, 2.6, 0x8e836e);
  put(g, bricks(), -1.15, 0.32, -0.35, 0.92, 0.08);
  const chest = treasureChest();
  put(g, chest, 1.05, 0.32, 0.25, 1.08, -0.28);
  if (fill > 0.35) put(g, coinPile(), 0.05, 0.32, 0.55, 0.6 + fill * 0.45);
  if (overclock) {
    const aura = mesh(
      g,
      new T.TorusGeometry(2.15, 0.07, 5, 28),
      new T.MeshBasicMaterial({ color: 0xffdc66, transparent: true, opacity: 0.72 }),
      0,
      0.24,
      0,
    );
    aura.rotation.x = Math.PI / 2;
    aura.userData.motion = 'pulseRing';
  }

  // Tier 2 (Lv.3+): Covered brickyard pavilion + colorful banners + taller brick stack.
  if (tier >= 2) {
    for (const x of [-1.65, 1.65])
      for (const z of [-1.15, 1.15]) box(g, x, 1.75, z, 0.2, 3.1, 0.2, beam);
    box(g, 0, 3.45, 0, 4.1, 0.22, 3.1, 0xb85e3e).rotation.z = 0.06;
    put(g, bricks(), -1.1, 1.1, -0.35, 0.85, -0.05);
    for (const [x, col] of [
      [-1.7, 0xe87b48],
      [1.7, 0xf2c557],
    ]) {
      pole(g, [x, 3.4, 1.2], [x, 4.9, 1.2], 0.07, timber);
      box(g, x + 0.38, 4.35, 1.2, 0.72, 0.55, 0.05, col);
    }
  }

  // Tier 3 (Lv.6+): Grand gilded treasure coffers + warm spotlight!
  if (tier >= 3) {
    put(g, coinPile(), -0.1, 0.32, -0.55, 1.18);
    put(g, coinPile(), 1.1, 0.32, -0.7, 0.95);
    const orb = mesh(g, new T.OctahedronGeometry(0.45, 0), glowMat(0xffd857, 1.2), 0, 4.55, 0);
    orb.userData.motion = 'spinY';
    const light = new T.PointLight(0xffcb5c, 16, 15, 1.7);
    light.position.set(0, 3.4, 0.6);
    g.add(light);
  }
  return g;
}

export function smelterComplex(lv = 1, active = false, hasReady = false) {
  const g = group();
  const tier = lv >= 6 ? 3 : lv >= 3 ? 2 : 1;
  // Heavy stone blast furnace base.
  box(g, 0, 1.05, 0, 2.8, 2.1, 2.2, 0x676b69);
  box(g, 0, 2.22, 0, 3.0, 0.25, 2.4, 0x8a897d);
  // Glowing hearth mouth.
  box(g, 0, 0.9, 1.12, 1.35, 0.95, 0.12, 0x2b2421);
  const fireCore = mesh(
    g,
    new T.BoxGeometry(1.12, 0.65, 0.16),
    glowMat(active ? 0xff7b24 : 0xd95626, active ? 1.85 : 0.95),
    0,
    0.78,
    1.16,
  );
  fireCore.userData.motion = 'flame';
  // Chimney.
  box(g, -0.65, 3.25, -0.35, 0.95, 2.1, 0.95, 0x747770);
  box(g, -0.65, 4.4, -0.35, 1.15, 0.22, 1.15, 0x989688);
  // Cooling ingot rack beside furnace.
  box(g, 2.05, 0.52, 0.2, 1.25, 0.14, 1.15, honey);
  for (const x of [1.55, 2.55]) box(g, x, 0.26, 0.2, 0.16, 0.52, 0.95, timber);
  if (hasReady || lv >= 1) put(g, ingotBar(0xffc94c), 2.05, 0.59, 0.2, hasReady ? 0.72 : 0.52, 0.2);

  // Tier 2 (Lv.3+): Twin-chimney blast foundry + molten glow trough.
  if (tier >= 2) {
    box(g, 0.72, 3.65, -0.35, 0.95, 2.85, 0.95, 0x6f736d);
    box(g, 0.72, 5.15, -0.35, 1.18, 0.24, 1.18, 0xa19b88);
    box(g, 0, 0.35, 1.48, 1.85, 0.28, 0.55, 0x5c5c58);
    box(g, 0, 0.48, 1.48, 1.55, 0.1, 0.34, glowMat(0xff8e36, 1.5));
    put(g, ingotBar(0xe89b52), -2.0, 0, 0.45, 0.75, -0.4);
  }

  // Tier 3 (Lv.6+): Arcane crystal crucible hovering above the foundry!
  if (tier >= 3) {
    const crucible = group();
    crucible.position.set(0, 3.65, 0.45);
    mesh(crucible, new T.OctahedronGeometry(0.65, 0), glowMat(0xffae3d, 1.6), 0, 0, 0, 0.9, 1.25, 0.9);
    const r = mesh(crucible, new T.TorusGeometry(1.12, 0.08, 6, 22), glowMat(0xffe184, 1.1), 0, 0, 0);
    r.rotation.x = Math.PI / 2.6;
    crucible.userData.motion = 'spinY';
    g.add(crucible);
  }
  const light = new T.PointLight(0xff7e2b, (active ? 22 : 13) + tier * 5, 18, 1.6);
  light.position.set(0, 2.0, 1.9);
  g.add(light);
  return g;
}

export function resonanceTower(lv = 1, color = 0x49f5da, fever = false) {
  const g = group();
  const tier = lv >= 6 ? 3 : lv >= 3 ? 2 : 1;
  const h = 2.0 + tier * 1.15;
  // Octagonal stepped pedestal.
  cyl(g, 0, 0.28, 0, 1.35, 1.62, 0.56, 0x6d746d, 8);
  cyl(g, 0, 0.68, 0, 1.05, 1.26, 0.3, 0x8b8f82, 8);
  cyl(g, 0, 0.8 + h * 0.48, 0, 0.44, 0.78, h * 0.96, 0x7c847c, 6);
  // Floating spinning crystal crown.
  const orb = group();
  orb.position.set(0, 1.15 + h, 0);
  const coreCol = fever ? 0xffde66 : color;
  mesh(orb, new T.OctahedronGeometry(0.58 + tier * 0.14, 0), glowMat(coreCol, fever ? 1.85 : 1.35), 0, 0, 0, 0.82, 1.48, 0.82);
  const r1 = mesh(orb, new T.TorusGeometry(0.95 + tier * 0.16, 0.065, 6, 24), glowMat(0xffe194, 1.0), 0, 0, 0);
  r1.rotation.x = Math.PI / 3;
  if (tier >= 2) {
    const r2 = mesh(orb, new T.TorusGeometry(1.32 + tier * 0.14, 0.055, 6, 24), glowMat(coreCol, 1.1), 0, 0, 0);
    r2.rotation.set(-Math.PI / 3.2, 0.6, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      mesh(orb, new T.OctahedronGeometry(0.22, 0), glowMat(coreCol, 1.2), Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35);
    }
  }
  orb.userData.motion = 'beacon';
  orb.userData.baseY = 1.15 + h;
  g.add(orb);

  // Ground rune ring.
  const groundRing = mesh(
    g,
    new T.TorusGeometry(1.95 + tier * 0.3, 0.06, 5, 32),
    new T.MeshBasicMaterial({ color: coreCol, transparent: true, opacity: 0.55 }),
    0,
    0.12,
    0,
  );
  groundRing.rotation.x = Math.PI / 2;
  groundRing.userData.motion = 'pulseRing';

  // Tier 3 (Lv.6+) OR Fever: Majestic skyward light beam visible across the whole valley!
  if (tier >= 3 || fever) {
    const beam = mesh(
      g,
      new T.CylinderGeometry(0.22, 0.78, 34, 12, 1, true),
      new T.MeshBasicMaterial({
        color: coreCol,
        transparent: true,
        opacity: fever ? 0.32 : 0.18,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
      0,
      1.15 + h + 16,
      0,
    );
    g.add(beam);
  }
  const light = new T.PointLight(coreCol, 16 + tier * 6 + (fever ? 12 : 0), 22, 1.6);
  light.position.set(0, 1.3 + h, 0);
  g.add(light);
  return { root: g, orb };
}

export function siteMarker(color = 0xffe08a) {
  const g = group();
  const ring = mesh(
    g,
    new T.TorusGeometry(1.45, 0.05, 5, 28),
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.36 }),
    0,
    0.1,
    0,
  );
  ring.rotation.x = Math.PI / 2;
  g.userData.motion = 'marker';
  g.userData.ring = ring;
  return g;
}

// =========================================================================
// 4 Monumental 3D Camp Wonders (3 visible construction stages!)
// =========================================================================
export function wonderModel(id, stage = 3) {
  const g = group();
  const gold = new T.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.58, roughness: 0.26 });
  const marble = 0xe8e2cf;
  const emerald = 0x268a6b;
  if (id === 'grandmill') {
    // Stage 1: heavy stone watermill foundation
    box(g, 0, 0.7, 0, 4.4, 1.4, 3.6, 0x7b7f76);
    if (stage >= 2) {
      box(g, 0, 2.7, 0, 3.8, 2.7, 3.1, marble);
      const gear1 = group();
      gear1.position.set(0, 2.3, 1.75);
      mesh(gear1, new T.TorusGeometry(1.55, 0.18, 6, 18), gold, 0, 0, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        box(gear1, Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0, 0.32, 0.32, 0.32, gold).rotation.z = a;
      }
      gear1.userData.motion = 'spinZ';
      g.add(gear1);
    }
    if (stage >= 3) {
      cyl(g, 0, 4.9, 0, 0.25, 2.75, 1.9, gold, 8);
      const crown = mesh(g, new T.OctahedronGeometry(0.62, 0), glowMat(0xffe169, 1.35), 0, 6.25, 0);
      crown.userData.motion = 'spinY';
      const l = new T.PointLight(0xffd25c, 22, 22, 1.6);
      l.position.set(0, 5.8, 1.5);
      g.add(l);
    }
  } else if (id === 'sunforge') {
    cyl(g, 0, 0.5, 0, 2.8, 3.2, 1.0, 0x454045, 8);
    if (stage >= 2) {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        cyl(g, Math.cos(a) * 2.1, 2.1, Math.sin(a) * 2.1, 0.34, 0.44, 2.6, 0x585258, 6);
        mesh(g, new T.OctahedronGeometry(0.32, 0), glowMat(0xff7724, 1.4), Math.cos(a) * 2.1, 3.65, Math.sin(a) * 2.1);
      }
      cyl(g, 0, 1.45, 0, 1.35, 1.55, 0.9, 0x3b3336, 8);
      cyl(g, 0, 1.95, 0, 1.15, 1.15, 0.16, glowMat(0xff8e36, 1.65), 10);
    }
    if (stage >= 3) {
      const sun = group();
      sun.position.set(0, 4.5, 0);
      mesh(sun, new T.IcosahedronGeometry(0.95, 1), glowMat(0xffb838, 1.5), 0, 0, 0);
      const r1 = mesh(sun, new T.TorusGeometry(1.75, 0.11, 6, 26), gold, 0, 0, 0);
      r1.rotation.x = Math.PI / 3;
      sun.userData.motion = 'spinY';
      g.add(sun);
      const l = new T.PointLight(0xff9238, 28, 24, 1.5);
      l.position.set(0, 4.5, 0);
      g.add(l);
    }
  } else if (id === 'observatory') {
    cyl(g, 0, 0.6, 0, 2.6, 3.0, 1.2, 0x7d8078, 10);
    if (stage >= 2) {
      cyl(g, 0, 2.6, 0, 2.25, 2.45, 3.0, marble, 10);
      mesh(g, new T.SphereGeometry(2.3, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x3c6978, 0, 4.05, 0);
      const scope = cyl(g, 0.65, 5.2, 0.9, 0.28, 0.42, 3.1, gold, 10);
      scope.rotation.set(0.72, 0, -0.42);
    }
    if (stage >= 3) {
      const ast = group();
      ast.position.set(0, 6.75, 0);
      const r1 = mesh(ast, new T.TorusGeometry(1.45, 0.08, 6, 24), gold, 0, 0, 0);
      r1.rotation.x = 1.1;
      const r2 = mesh(ast, new T.TorusGeometry(1.1, 0.07, 6, 24), glowMat(0x7af4ff, 1.2), 0, 0, 0);
      r2.rotation.y = 0.8;
      mesh(ast, new T.OctahedronGeometry(0.42, 0), glowMat(0xff94f7, 1.4), 0, 0, 0);
      ast.userData.motion = 'spinY';
      g.add(ast);
      const l = new T.PointLight(0x7cf5ff, 22, 24, 1.6);
      l.position.set(0, 6.8, 0);
      g.add(l);
    }
  } else {
    // Emerald Frog King Sanctum!
    box(g, 0, 0.45, 0, 6.2, 0.9, 5.2, marble);
    box(g, 0, 1.0, 0, 5.2, 0.35, 4.2, gold);
    if (stage >= 2) {
      for (const x of [-2.1, -0.7, 0.7, 2.1])
        for (const z of [-1.6, 1.6]) cyl(g, x, 2.8, z, 0.26, 0.3, 3.4, emerald, 8);
      box(g, 0, 4.65, 0, 5.4, 0.45, 4.4, gold);
    }
    if (stage >= 3) {
      cyl(g, 0, 5.95, 0, 0.3, 3.1, 2.3, emerald, 6);
      const orb = group();
      orb.position.set(0, 7.8, 0);
      mesh(orb, new T.OctahedronGeometry(0.82, 0), glowMat(0x52ffcf, 1.5), 0, 0, 0, 0.85, 1.45, 0.85);
      mesh(orb, new T.TorusGeometry(1.35, 0.09, 6, 24), gold, 0, 0, 0).rotation.x = Math.PI / 2.5;
      orb.userData.motion = 'spinY';
      g.add(orb);
      const beam = mesh(
        g,
        new T.CylinderGeometry(0.28, 0.95, 40, 12, 1, true),
        new T.MeshBasicMaterial({
          color: 0xffe478,
          transparent: true,
          opacity: 0.22,
          side: T.DoubleSide,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
        0,
        28,
        0,
      );
      g.add(beam);
      const l = new T.PointLight(0x7ef7d4, 30, 28, 1.5);
      l.position.set(0, 7.8, 0);
      g.add(l);
    }
  }
  return g;
}
