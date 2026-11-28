import {
  T,
  group,
  mesh,
  box,
  cyl,
  pole,
  rock,
  put,
  seed,
  lamp,
  stall,
  anvil,
  training,
  portal,
  cave,
  crane,
  crystal,
  crate,
  frog,
  bricks,
  glowMat,
} from './objects.js';
import {
  batch,
  cottage,
  waterwheel,
  windmill,
  tree,
  timberFence,
  signboard,
  cart,
  forgeHearth,
  stockyard,
  campfire,
  siteMarker,
} from './scenery.js';
import {
  FIELD,
  CAVE,
  sites,
  caveSites,
  trails,
  trailDistance,
  river,
  riverWidth,
  height,
  bridges,
  deck,
  mix,
  smooth,
} from './terrain.js';
import { getZone } from './rules.js';

export const biomes = [
  {
    grasses: [0x7e9a4f, 0xa2b85f, 0x5c7c48],
    leaf: [0x6e9449, 0x8ba94f, 0x4f7d47],
    spruce: [0x2f644b, 0x447a57, 0x578960],
    flower: 0xffe07a,
    roof: [0xbe6140, 0xc4724a, 0xd17e51, 0xc78952, 0xa8553b],
    fog: 0xc5d5bc,
    sky: [0x5ea5c6, 0xf8dfb2],
    waterDeep: [0.04, 0.25, 0.28],
    waterShallow: [0.16, 0.49, 0.42],
    mote: 0xfff0a6,
    hemi: [0xfff4da, 0x8ea07b, 1.52],
    sun: [0xffe7b5, 2.55],
  },
  {
    grasses: [0xb4844e, 0xcb9f5c, 0x997349],
    leaf: [0xc9924e, 0xc8ad57, 0x9e7443],
    spruce: [0x6e825a, 0x869464, 0x979e63],
    flower: 0xffc66e,
    roof: [0xbe6445, 0xc47850, 0xab553a, 0xd98c56],
    fog: 0xe0c19d,
    sky: [0x7f9fb3, 0xf9c38c],
    waterDeep: [0.09, 0.27, 0.29],
    waterShallow: [0.27, 0.47, 0.39],
    mote: 0xffd28c,
    hemi: [0xffe9c7, 0xa38564, 1.48],
    sun: [0xffd08e, 2.7],
  },
  {
    grasses: [0xc4d9d4, 0xdceae3, 0xa2bcc0],
    leaf: [0xa3bcc2, 0xc8dad2, 0x7ea09d],
    spruce: [0x517e7e, 0xa7c7c0, 0x89afa9],
    flower: 0xbde8ff,
    roof: [0x8b6765, 0xa6857b, 0x97a8a7, 0xadb1aa],
    fog: 0xd5e3e0,
    sky: [0x4c82b4, 0xeae7dc],
    waterDeep: [0.08, 0.24, 0.38],
    waterShallow: [0.24, 0.48, 0.58],
    mote: 0xeef9ff,
    hemi: [0xe6f4ff, 0x92a8b2, 1.56],
    sun: [0xfff1d9, 2.35],
  },
  {
    grasses: [0x6d6870, 0x8e7c8a, 0x5c6066],
    leaf: [0x9b648f, 0xb07ca4, 0x7d5878],
    spruce: [0x456369, 0x5d7677, 0x67837f],
    flower: 0xf1b5ff,
    roof: [0x8a617e, 0xa87a87, 0x9e646e, 0x76566c],
    fog: 0xbdaac4,
    sky: [0x57568e, 0xf2b9b2],
    waterDeep: [0.14, 0.14, 0.3],
    waterShallow: [0.34, 0.25, 0.46],
    mote: 0xf0b8ff,
    hemi: [0xf3d8ff, 0x7e6d88, 1.48],
    sun: [0xffd2be, 2.45],
  },
  {
    // Zone 4: Astral Sanctum (5th Endgame Cosmic Aurora Realm!)
    grasses: [0x486e82, 0x669ab0, 0x365269],
    leaf: [0x589eb8, 0x82d1e0, 0x6b70b5],
    spruce: [0x2b5d73, 0x3e7d94, 0x589cb5],
    flower: 0x7ef7ff,
    roof: [0x4b5c94, 0x6670b0, 0x826ca8, 0x3b4d7d],
    fog: 0x7d97bf,
    sky: [0x1c2b5e, 0x8be0e8],
    waterDeep: [0.05, 0.18, 0.38],
    waterShallow: [0.18, 0.56, 0.72],
    mote: 0x8efaff,
    hemi: [0xd4f4ff, 0x53668f, 1.55],
    sun: [0xffe7c2, 2.5],
  },
];

const skyVertex =
  'varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}';
const skyFragment = `
varying vec3 vDir;
uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 sunDir;
uniform float t;
uniform float zone;
uniform float fever;
float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return noise(p)*.52+noise(p*2.03+11.)*.27+noise(p*4.11+2.)*.14+noise(p*8.19)*.07;}
void main(){
 vec3 d=normalize(vDir);
 float h=max(d.y,0.);
 vec3 zCol=mix(zenith, zenith*vec3(1.06,1.01,.92), fever*.55);
 vec3 hCol=mix(horizon, vec3(1.,.86,.56), fever*.45);
 vec3 c=mix(hCol,zCol,smoothstep(-.05,.72,h));
 vec3 sd=normalize(sunDir);
 float sun=max(dot(d,sd),0.);
 // Warm atmospheric sun bloom + soft horizon glow.
 c+=vec3(.62,.34,.11)*pow(sun,12.)*(1.+fever*.5);
 c+=vec3(.22,.13,.05)*pow(sun,3.)*smoothstep(.55,0.,h);
 // Slowly drifting painted clouds.
 vec2 uv=d.xz/max(d.y+.085,.095)*vec2(1.02,1.82);
 float n1=fb(uv*2.0+vec2(t*.014,t*.006)+2.3);
 float n2=fb(uv*2.0+vec2(t*.014,t*.006)+2.3+vec2(.08,.05));
 float cloud=smoothstep(.50,.68,n1)*smoothstep(.03,.16,h);
 vec3 cloudLit=mix(vec3(1.,.93,.80),vec3(1.,.84,.66),clamp((n1-n2)*4.+.35,0.,1.));
 c=mix(c,cloudLit,cloud*.68);
 // Northern aurora shimmer in Zone 2 (Frost) & Zone 4 (Astral Sanctum).
 if((zone>1.5 && zone<2.5) || zone>3.5){
  float wave=sin(d.x*6.+t*.35+sin(d.z*4.-t*.2))*.5+.5;
  float band=smoothstep(.14,.36,h)*smoothstep(.72,.30,h)*smoothstep(.48,.90,wave);
  c+=(zone>3.5 ? vec3(.24,.68,.82) : vec3(.18,.52,.46))*band*(zone>3.5 ? .42 : .28);
 }
 // Subtle twilight stars in Zone 3 (Amethyst) & Zone 4 (Astral Sanctum).
 if(zone>2.5){
  vec2 sg=floor(d.xz/(d.y+.25)*65.);
  float st=step(.991,hash(sg))*smoothstep(.16,.46,h)*(.65+.35*sin(t*2.4+hash(sg)*30.));
  c+=vec3(.92,.96,1.)*st*(zone>3.5 ? .88 : .65);
 }
 // Crisp sun disc.
 c=mix(c,vec3(1.,.96,.80),smoothstep(.9978,.9995,sun));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;

export function sky(zone) {
  const b = biomes[zone];
  const m = new T.Mesh(
    new T.SphereGeometry(360, 40, 22),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        zenith: { value: new T.Color(b.sky[0]) },
        horizon: { value: new T.Color(b.sky[1]) },
        sunDir: { value: new T.Vector3(-0.47, 0.29, -0.82) },
        t: { value: 0 },
        zone: { value: zone },
        fever: { value: 0 },
      },
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
    }),
  );
  m.name = 'sky';
  m.frustumCulled = false;
  m.renderOrder = -100;
  return m;
}

export function mountains(zone) {
  const g = group(),
    rng = seed(271 + zone),
    pal =
      zone === 4
        ? [0x82a7d6, 0x5c7eb5, 0x3b588f]
        : zone === 3
          ? [0xd2b3c2, 0xa892b0, 0x7b7594]
          : zone === 1
            ? [0xe4c29b, 0xc79f79, 0xa6866a]
            : zone === 2
              ? [0xd7e4e2, 0xa7c0c4, 0x799aa3]
              : [0xc5cdb8, 0x99b3a7, 0x6f968a];
  for (let layer = 0; layer < 3; layer++) {
    const verts = [],
      colors = [],
      N = 156,
      radius = 335 - layer * 72,
      meshRings = [[], [], [], []],
      phase = layer * 1.4 + 0.3;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const ridges =
        9 +
        Math.abs(Math.sin(a * 4.5 + phase)) * 19 +
        Math.abs(Math.sin(a * 8.5 - phase)) * 18 +
        Math.max(0, 1 - Math.abs(Math.sin(a * 3.5 + phase)) * 4) * 21;
      const h = (ridges + rng() * 5) * (1.18 - layer * 0.23),
        rr = radius + rng() * 4;
      for (let j = 0; j < 4; j++) {
        const f = [0.66, 0.81, 0.94, 1][j],
          s = a + (j === 1 ? 0.013 : j === 2 ? -0.012 : 0);
        meshRings[j].push([Math.sin(s) * rr * f, [-4, h * 0.23, h * 0.64, h][j], Math.cos(s) * rr * f]);
      }
    }
    const base = new T.Color(pal[layer]),
      snow = new T.Color(zone === 1 ? 0xecd2ad : 0xedf0e6);
    function face(a, b, c, light) {
      const v = base.clone().multiplyScalar(light);
      if (layer === 0 && (a[1] + b[1] + c[1]) / 3 > 50) v.lerp(snow, 0.76);
      verts.push(...a, ...b, ...c);
      for (let k = 0; k < 3; k++) colors.push(v.r, v.g, v.b);
    }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < N; i++) {
        const k = (i + 1) % N,
          a = meshRings[j][i],
          b = meshRings[j][k],
          c = meshRings[j + 1][i],
          d = meshRings[j + 1][k];
        const v = 0.86 + 0.19 * (0.5 + 0.5 * Math.sin(i * 0.69 + j));
        face(a, b, c, v);
        face(b, d, c, v + 0.035);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    mesh(g, geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }), 0, 0, 0);
  }
  return g;
}

function fieldFloor(zone) {
  const geo = new T.PlaneGeometry(214, 192, 214, 192);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position,
    colors = new Float32Array(pos.count * 3),
    rng = seed(126),
    pal = biomes[zone];
  const leaf = new T.Color(pal.grasses[0]),
    sunny = new T.Color(pal.grasses[1]),
    dark = new T.Color(pal.grasses[2]),
    soil = new T.Color([0xc0a375, 0xc0986c, 0xb8bcb3, 0x9f8a83, 0x7d92ab][zone] || 0xc0a375),
    sand = new T.Color(0xc4b897),
    c = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = height(x, z),
      shore = Math.abs(z - river(x)) - riverWidth(x);
    const variation = (Math.sin(x * 0.27 + z * 0.16) + Math.sin(z * 0.31 - x * 0.14) + 2) * 0.25;
    const road = trailDistance(x, z),
      wear = 1 - smooth(1.15, 2.95, road + 0.32 * Math.sin(x * 0.57 + z * 0.38));
    c.copy(dark)
      .lerp(leaf, 0.36 + variation * 0.52)
      .lerp(sunny, variation * 0.55)
      .lerp(sand, 1 - smooth(-0.65, 1.52, shore))
      .lerp(soil, wear);
    c.multiplyScalar(0.95 + 0.1 * rng());
    colors.set([c.r, c.g, c.b], i * 3);
    pos.setY(i, h);
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const obj = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
  obj.receiveShadow = true;
  return obj;
}

function riverSurface(zone) {
  const b = biomes[zone];
  const v = [],
    indices = [],
    uv = [];
  let row = 0;
  for (let x = -108; x <= 108; x += 0.6, row++) {
    const z = river(x),
      w = riverWidth(x) + 1.55;
    v.push(x, -0.78, z - w, x, -0.78, z + w);
    uv.push(x, 0, x, 1);
    if (row) {
      const k = row * 2;
      indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      t: { value: 0 },
      deep: { value: new T.Color(...b.waterDeep) },
      shallow: { value: new T.Color(...b.waterShallow) },
      fogColor: { value: new T.Color(b.fog) },
    },
    vertexShader:
      'varying vec2 q;varying vec3 pt;varying float vDist;void main(){q=uv;pt=position;vec4 mv=modelViewMatrix*vec4(position,1.);vDist=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `
 varying vec2 q;varying vec3 pt;varying float vDist;
 uniform float t;uniform vec3 deep;uniform vec3 shallow;uniform vec3 fogColor;
 float noise(vec2 p){return fract(sin(dot(p,vec2(117.38,63.12)))*4597.23);}
 void main(){
  float edge=abs(q.y-.5)*2.;
  vec3 water=mix(deep,shallow,smoothstep(.08,.92,edge));
  vec2 f=vec2(pt.x*1.55+t*.65,pt.z*5.4+.42*sin(pt.x*1.15+t*.42));
  float line=sin(f.y+sin(f.x*.65))*.5+.5;
  float caustic=sin(pt.x*2.4-t*.9+cos(pt.z*2.9+t*.7))*.5+.5;
  float glint=smoothstep(.90,.995,line)*smoothstep(.42,.85,noise(floor(vec2(f.x*.62,f.y/6.28))));
  water+=caustic*vec3(.04,.08,.07);
  water+=glint*vec3(.36,.42,.34);
  float foam=smoothstep(.76,.95,edge)*(0.65+0.35*sin(pt.x*2.2+t*1.9));
  water+=vec3(.18,.22,.19)*foam;
  float fogF=smoothstep(48.,182.,vDist);
  water=mix(water,fogColor,fogF);
  gl_FragColor=vec4(water,1.);
  #include <colorspace_fragment>
 }`,
  });
  return new T.Mesh(geo, mat);
}

function bridge(root, x, stone) {
  const p = group(),
    z = river(x),
    span = riverWidth(x) + 3.32,
    w = stone ? 5.8 : 4.4,
    rng = seed(50),
    color = 0x9a9884;
  const top = (d) => deck(x, d + z) ?? height(x, d + z);
  for (let i = 0; i < 24; i++) {
    const a = -span + (i * span) / 12,
      b = a + span / 12,
      mid = (a + b) / 2,
      y = top(mid);
    const m = box(
      p,
      0,
      y - 0.16,
      mid,
      w,
      0.32,
      b - a + 0.035,
      stone ? [0xaaa48d, 0xb6ad94, 0xa69f88][i % 3] : i % 2 ? 0x9d815b : 0xac8b5e,
    );
    m.rotation.x = -Math.atan2(top(b) - top(a), b - a);
    if (stone) {
      for (const s of [-1, 1]) {
        const under = -1.48 + 2.21 * Math.sqrt(Math.max(0, 1 - (mid / (span * 0.85)) ** 2)),
          h = Math.max(0.32, y - under);
        box(p, s * (w * 0.5 - 0.28), y - h / 2 - 0.1, mid, 0.58, h, b - a + 0.08, color);
        box(
          p,
          s * (w * 0.5 - 0.29),
          y + 0.34,
          mid,
          0.56,
          0.7,
          b - a - 0.022,
          [0x9a9781, 0xa5a18c, 0xaba68e][Math.floor(rng() * 3)],
        );
        box(p, s * (w * 0.5 - 0.29), y + 0.76, mid, 0.69, 0.16, b - a - 0.014, 0xc0b79a);
      }
    } else if (i % 4 === 0) {
      for (const s of [-1, 1]) {
        box(p, s * 2.04, y + 0.55, mid, 0.17, 1.19, 0.19, 0x7c6347);
        if (i < 20)
          pole(p, [s * 2.04, y + 0.94, mid], [s * 2.04, top(mid + span / 3) + 0.94, mid + span / 3], 0.077, 0xb38c5c);
      }
    }
  }
  if (stone)
    for (const sx of [-1, 1])
      for (const d of [-span + 0.32, span - 0.32]) {
        const y = top(d);
        box(p, sx * (w * 0.5 - 0.28), y + 0.51, d, 0.86, 1.22, 0.87, color);
        box(p, sx * (w * 0.5 - 0.28), y + 1.17, d, 0.99, 0.14, 0.99, 0xc7bca0);
        const post = group();
        lamp(post, 0, 0, 0);
        put(p, post, sx * (w * 0.5 - 0.28), y + 1.2, d, 0.78);
      }
  put(root, p, x, 0, z);
}

function scatterInstances(root, geo, material, entries, cast = false) {
  if (!entries.length) return;
  const buckets = new Map();
  const obj = new T.Object3D();
  for (const e of entries) {
    const k = Math.floor(e[0] / 32) + ':' + Math.floor(e[2] / 32);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(e);
  }
  for (const tile of buckets.values()) {
    const inst = new T.InstancedMesh(geo, material, tile.length);
    tile.forEach(([x, y, z, a, sx, sy, sz], i) => {
      obj.position.set(x, y, z);
      obj.rotation.set(0, a, 0);
      obj.scale.set(sx, sy, sz);
      obj.updateMatrix();
      inst.setMatrixAt(i, obj.matrix);
    });
    inst.computeBoundingSphere();
    inst.castShadow = cast;
    inst.receiveShadow = true;
    root.add(inst);
  }
}

function meadow(layout, g, zone, rng, quality = 'high') {
  const pal = biomes[zone],
    v = [],
    c = [],
    tip = [],
    flowers = [],
    stones = [],
    color = new T.Color(),
    blade = [
      new T.Color(pal.grasses[2]),
      new T.Color(pal.grasses[1]),
      new T.Color(zone === 2 ? 0xe9eee0 : 0xd2ce7e),
    ];
  const grassTotal = quality === 'low' ? 6500 : quality === 'medium' ? 14000 : quality === 'ultra' ? 30000 : 22000;
  for (let i = 0; i < grassTotal; i++) {
    const x = rng() * 171 - 85.5,
      z = rng() * 148 - 74;
    const shore = Math.abs(z - river(x)) - riverWidth(x),
      rd = trailDistance(x, z);
    if (shore < -0.12) continue;
    if (rd < 2.28) {
      if (rng() < 0.27 && shore > 2) {
        const s = 0.045 + rng() * 0.14;
        stones.push([x, height(x, z) + 0.025, z, rng() * 6, s * 1.6, s * 0.35, s]);
      }
      continue;
    }
    const y = height(x, z),
      h = (0.16 + rng() * 0.34) * (rd < 3 ? 0.64 : 1);
    if (i % 12 === 0 && rd < 13 && shore > 1) flowers.push([x, y, z, rng() * 6, 0.72 + rng() * 0.65]);
    for (let j = 0; j < 3; j++) {
      const a = rng() * 6.28,
        dx = Math.cos(a),
        dz = Math.sin(a),
        w = 0.032 + rng() * 0.044,
        bx = x + dx * 0.095,
        bz = z + dz * 0.095;
      v.push(
        bx - dz * w,
        y - 0.026,
        bz + dx * w,
        bx + dz * w,
        y - 0.026,
        bz - dx * w,
        bx + dx * 0.09 + 0.045,
        y + h * (0.82 + j * 0.13),
        bz + dz * 0.09,
      );
      tip.push(0, 0, 1);
      for (let k = 0; k < 3; k++) {
        color.copy(k === 2 ? blade[2] : blade[0]).lerp(blade[1], 0.2 + rng() * 0.55);
        c.push(color.r, color.g, color.b);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  geo.setAttribute('aTip', new T.Float32BufferAttribute(tip, 1));
  const grassMat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      t: { value: 0 },
      fever: { value: 0 },
      fogColor: { value: new T.Color(pal.fog) },
    },
    vertexShader: `
 attribute vec3 color;
 attribute float aTip;
 uniform float t;
 varying vec3 vCol;
 varying float vTip;
 varying float vDist;
 void main(){
  vec3 pos=position;
  float gust=sin(pos.x*.22+pos.z*.16+t*1.95)*.14+sin(pos.x*.58-t*2.9)*.045;
  pos.x+=gust*aTip;
  pos.z+=gust*.55*aTip;
  vCol=color;
  vTip=aTip;
  vec4 mv=modelViewMatrix*vec4(pos,1.);
  vDist=-mv.z;
  gl_Position=projectionMatrix*mv;
 }`,
    fragmentShader: `
 varying vec3 vCol;
 varying float vTip;
 varying float vDist;
 uniform vec3 fogColor;
 uniform float fever;
 void main(){
  vec3 col=vCol*(.78+.34*vTip);
  col+=vec3(.16,.13,.04)*vTip*(.38+fever*.55);
  float fogF=smoothstep(47.,178.,vDist);
  col=mix(col,fogColor,fogF);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`,
  });
  const grass = new T.Mesh(geo, grassMat);
  grass.name = 'wind-grass';
  layout.fx.add(grass);
  const fg = group();
  for (let k = 0; k < 3; k++) {
    const a = k * 2.4,
      x = Math.sin(a) * 0.11,
      z = Math.cos(a) * 0.11,
      y = 0.33 + k * 0.043;
    pole(fg, [x, 0, z], [x + 0.05, y, z], 0.012, 0x718149);
    for (let j = 0; j < 5; j++) {
      const r = (j * 6.283) / 5;
      rock(fg, x + 0.05 + Math.cos(r) * 0.05, y + 0.014, z + Math.sin(r) * 0.05, 0.058, 0.027, 0.055, k % 2 ? 0xffe9b1 : 0xf2f0db);
    }
    rock(fg, x + 0.05, y + 0.028, z, 0.043, 0.033, 0.042, pal.flower);
  }
  const f = batch(fg).children[0];
  scatterInstances(
    g,
    f.geometry,
    f.material,
    flowers.map(([x, y, z, a, s]) => [x, y, z, a, s, s, s]),
  );
  scatterInstances(
    g,
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ color: zone === 2 ? 0xc0c5bc : 0xb5a388, flatShading: true }),
    stones,
  );
}

function atmosphere(zone, isCave = false, quality = 'high') {
  const mult = quality === 'low' ? 0.35 : quality === 'medium' ? 0.7 : quality === 'ultra' ? 1.45 : 1;
  const count = Math.round((isCave ? 150 : 210) * mult),
    rng = seed(isCave ? 911 + zone : 503 + zone),
    positions = new Float32Array(count * 3),
    phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rng() - 0.5) * (isCave ? 62 : 130);
    positions[i * 3 + 1] = isCave ? 0.8 + rng() * 9.5 : 1.2 + rng() * 14;
    positions[i * 3 + 2] = (rng() - 0.5) * (isCave ? 58 : 112);
    phases[i] = rng() * 6.28;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new T.BufferAttribute(phases, 1));
  const color = isCave ? getZone(zone).gem : biomes[zone].mote;
  const snow = !isCave && zone === 2 ? 1 : 0;
  const ember = !isCave && zone === 3 ? 1 : 0;
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      t: { value: 0 },
      fever: { value: 0 },
      col: { value: new T.Color(color) },
      snow: { value: snow },
      ember: { value: ember },
    },
    vertexShader: `
 attribute float aPhase;
 uniform float t;
 uniform float snow;
 uniform float ember;
 uniform float fever;
 varying float vAlpha;
 void main(){
  vec3 p=position;
  if(snow>.5){
   p.y=mod(p.y-t*1.15,14.)+.6;
   p.x+=sin(t*.85+aPhase)*1.1;
  } else if(ember>.5){
   p.y=mod(p.y+t*.95,14.)+.6;
   p.x+=cos(t*1.1+aPhase)*.85;
  } else {
   p.y+=sin(t*.75+aPhase)*.65;
   p.x+=cos(t*.5+aPhase)*.85;
   p.z+=sin(t*.45+aPhase*1.3)*.7;
  }
  vec4 mv=modelViewMatrix*vec4(p,1.);
  float pulse=.55+.45*sin(t*2.1+aPhase*3.);
  vAlpha=pulse*(.55+fever*.4)*smoothstep(70.,14.,-mv.z);
  gl_PointSize=clamp((130.+fever*45.)/max(1.,-mv.z),2.5,11.);
  gl_Position=projectionMatrix*mv;
 }`,
    fragmentShader: `
 uniform vec3 col;
 uniform float fever;
 varying float vAlpha;
 void main(){
  float d=length(gl_PointCoord-.5)*2.;
  if(d>1.)discard;
  float glow=pow(1.-d,2.1);
  vec3 c=mix(col,vec3(1.,.90,.55),fever*.65);
  gl_FragColor=vec4(c,glow*vAlpha);
 }`,
  });
  const pts = new T.Points(geo, mat);
  pts.name = 'atmosphere';
  pts.frustumCulled = false;
  return pts;
}

function woodland(layout, g, zone, rng) {
  const pal = biomes[zone],
    arrays = Array.from({ length: 8 }, () => []),
    cluster = (x, z) => (Math.sin(x * 0.098 + z * 0.063) + Math.cos(z * 0.091 - x * 0.054)) * 0.5;
  const reserved = [
    ...Object.values(sites).map((s) => [s.x, s.z, 7.6]),
    [28, -37, 12.5],
    [28.6, -42, 10.5],
    [-38, -18, 10.5],
    [-22.5, -8.4, 9.5],
    [39, 20, 10.0],
    [0.5, -13.5, 7.5],
    [17.5, -1.5, 7.2],
    [-29.5, -13.5, 7.2],
    [-15.5, -33.5, 8.2],
    [9.0, -24.5, 8.5],
    [-14, -53, 15.0],
    [-14, -62, 12.0],
    [1, 23, 13],
    [-4, 6, 11],
    [10, 4, 6],
    [-11, 0, 6.5],
    [4.5, -10.8, 6.5],
  ];
  for (let i = 0; i < 3850; i++) {
    const x = rng() * 193 - 96.5,
      z = rng() * 170 - 85,
      road = trailDistance(x, z),
      water = Math.abs(z - river(x)) - riverWidth(x);
    if (water < 2 || road < 4.9 || reserved.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r)) continue;
    if (layout.blocks.some((o) => Math.abs(o.x - x) < o.rx + 2.1 && Math.abs(o.z - z) < o.rz + 2.1)) continue;
    const a = cluster(x, z);
    if (rng() > (a > 0.12 ? 0.59 : a > -0.22 ? 0.23 : 0.055)) continue;
    const type = a > 0.24 && rng() > 0.28 ? 0 : rng() > 0.5 ? 1 : 2,
      id = type === 0 ? Math.floor(rng() * 3) : type === 1 ? 3 + Math.floor(rng() * 3) : 6 + Math.floor(rng() * 2);
    const h = type === 0 ? 5 + rng() * 6.8 : 4.6 + rng() * 4.6;
    arrays[id].push([x, height(x, z) - 0.1, z, rng() * 6.28, h, h, h]);
    if (x >= FIELD.minX && x <= FIELD.maxX && z >= FIELD.minZ && z <= FIELD.maxZ)
      layout.blocks.push({ x, z, rx: h * 0.042, rz: h * 0.042, h: h * 0.72, tree: true });
  }
  for (let i = 0; i < 8; i++) {
    const t = i < 3 ? 0 : i < 6 ? 1 : 2,
      col =
        t === 0
          ? pal.spruce
          : t === 2
            ? pal.leaf.map((c) => new T.Color(c).lerp(new T.Color(0xc5b25c), 0.32).getHex())
            : pal.leaf;
    const proto = tree(t, col, rng).children[0];
    scatterInstances(g, proto.geometry, proto.material, arrays[i], true);
  }
}

function smoke(origin, n = 8) {
  const particles = group(),
    geo = new T.IcosahedronGeometry(1, 1);
  for (let i = 0; i < n; i++) {
    const m = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ transparent: true, color: 0xe2d7bd, opacity: 0.18, depthWrite: false }),
    );
    particles.add(m);
  }
  particles.position.copy(origin);
  particles.userData.motion = 'smoke';
  return particles;
}

function flags(root, a, b) {
  const rng = seed(234),
    y1 = height(a[0], a[1]) + 4.5,
    y2 = height(b[0], b[1]) + 4.5;
  for (const [x, z, h] of [
    [...a, y1],
    [...b, y2],
  ]) {
    pole(root, [x, height(x, z), z], [x, h + 0.2, z], 0.09, 0x87694b);
  }
  function at(t) {
    return [mix(a[0], b[0], t), mix(y1, y2, t) - 0.83 * Math.sin(t * Math.PI), mix(a[1], b[1], t)];
  }
  for (let i = 0; i < 13; i++) {
    const f = at(i / 13),
      e = at((i + 1) / 13);
    pole(root, f, e, 0.022, 0x806b50);
    if (i % 2 === 0) {
      const v = at((i + 0.55) / 13),
        col = [0xcf7652, 0xd4ac63, 0x5a9689][i % 3],
        geo = new T.BufferGeometry();
      geo.setAttribute(
        'position',
        new T.Float32BufferAttribute([...at((i + 0.1) / 13), ...at((i + 0.93) / 13), v[0] + 0.04, v[1] - 0.51 - rng() * 0.13, v[2] + 0.08], 3),
      );
      geo.computeVertexNormals();
      mesh(root, geo, col, 0, 0, 0);
    }
  }
}

export function field(zone, quality = 'high') {
  const z = getZone(zone),
    pal = biomes[zone],
    p = group(),
    detail = group(),
    fx = group(),
    actors = group(),
    rng = seed(183 + zone * 71);
  const layout = { area: 'field', bounds: FIELD, sites, blocks: [], p, fx, actors };
  const at = (g, obj, x, q, s = 1, yaw = 0) => put(g, obj, x, height(x, q), q, s, yaw);
  function block(x, q, rx, rz, h) {
    layout.blocks.push({ x, z: q, rx, rz, h });
  }
  function house(x, q, yaw, opt) {
    const model = cottage({ ...opt, roofColors: opt.roofColors || pal.roof, seedId: Math.round(x * q) });
    at(detail, model, x, q, 1, yaw);
    const w = opt.w ?? 5,
      d = opt.d ?? 4.3,
      co = Math.abs(Math.cos(yaw)),
      si = Math.abs(Math.sin(yaw));
    block(x, q, w * 0.48 * co + d * 0.48 * si, d * 0.48 * co + w * 0.48 * si, (opt.h ?? 3.2) + w * 0.48);
    if (opt.chimney !== false && opt.smoking) {
      const pt = new T.Vector3(w * 0.27, (opt.h ?? 3.2) + 2.75, -d * 0.24).applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
      pt.add(model.position);
      fx.add(smoke(pt));
    }
    return model;
  }
  // Across the ford: the mill, its turning sluice wheel and a market of timber-framed homes.
  house(-9.5, -8.2, 0.18, { w: 6.3, d: 4.8, h: 4.1, porch: true, smoking: true });
  house(11.0, -2.7, -0.2, { w: 7.0, d: 5.1, h: 4.0, smoking: true, porch: false });
  const wheel = waterwheel();
  put(fx, wheel, 12.22, 2.12, 0.67, 1.11);
  wheel.userData.motion = 'wheel';
  block(12.22, 0.67, 3.1, 0.79, 4.9);
  for (const x of [11.1, 13.2]) pole(detail, [x, height(x, 3), 3], [x, 2.05, 2.7], 0.19, 0x775638, true);
  box(detail, 12.17, 2.1, 2.67, 2.82, 0.28, 0.36, 0x926c47);
  house(5.5, -16.0, -0.27, { w: 4.8, d: 4, h: 2.9, porch: true });
  house(-16.7, -17.1, 0.41, { w: 5.5, d: 4.3, h: 3.4 });
  house(15.5, -25.6, 0.16, { w: 5.0, d: 4.2, h: 3.15, porch: true });
  house(-25.3, -14, 0.11, { w: 6.2, d: 4.6, h: 3.35, roofColors: [0x69786f, 0x7c8979, 0x758070, 0x657269] });
  house(-17.4, 26.1, -0.98, { w: 4.5, d: 3.9, h: 2.9, roofColors: [0x938666, 0xaa9366, 0xb39d71] });
  house(43, 24.8, 2.6, { w: 5.6, d: 3.8, h: 2.8 });
  house(55, -30, -0.2, { w: 6, d: 4.4, h: 3.4, porch: true });
  const mill = windmill();
  at(detail, mill.body, -24, -29, 1.15);
  const sails = put(fx, mill.sails, -24, height(-24, -29) + 7.76, -26.82, 1.16);
  sails.userData.motion = 'sails';
  block(-24, -29, 2.7, 2.7, 9);
  at(detail, stall(), -10.5, -4.3, 1.25, 0.2);
  block(-10.5, -4.3, 1.5, 0.8, 2.8);
  at(detail, forgeHearth(), -26.1, -10.15, 1.15);
  at(detail, anvil(), -22.2, -10.23, 1.07);
  block(-26.1, -10.15, 1.3, 1.05, 3.5);
  at(detail, crane(), 40.3, 15.5, 1.59, -0.37);
  block(40.3, 15.5, 1.2, 1.1, 6.2);
  at(detail, stockyard(), 35.8, 18.8, 0.95, -0.35);
  block(36.6, 18.9, 2.25, 1.36, 1.8);
  for (let i = 0; i < 4; i++) at(detail, training(), 26.2 + i * 2.25, 31 + (i % 2) * 0.34, 1.08, -0.16);
  for (const [x, q] of [
    [-13, -3],
    [-15, 2],
    [-28, -7],
    [37.3, 25.9],
    [53, -22.6],
  ])
    at(detail, cart(), x, q, 1, rng() * 2);
  at(detail, cave(z.gem, z.stone), -40.5, -24.1, 2.4, 0.26);
  block(-40.5, -25.1, 6.4, 3.4, 8);
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI,
      x = -41 + Math.cos(a) * (5 + rng() * 6),
      q = -25 - Math.sin(a) * (4 + rng() * 5);
    const h = 2 + rng() * 5.1;
    rock(detail, x, height(x, q) + h * 0.21, q, 1.7 + rng() * 2.2, h, 2 + rng() * 2, z.stone).rotation.y = rng() * 5;
  }
  at(detail, portal(), 28.6, -42, 2.0, 0.1);
  block(28.6, -42, 2.6, 1.3, 6.4);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698,
      xx = 28 + Math.sin(a) * 7,
      zz = -43 + Math.cos(a) * 6;
    if (zz > -38.2 && Math.abs(xx - 28) < 3) continue;
    const h = 1.1 + rng() * 2.65;
    const ob = cyl(detail, xx, height(xx, zz) + h / 2, zz, 0.43, 0.74, h, z.stone, 5);
    ob.rotation.z = (rng() - 0.5) * 0.18;
  }
  // Warm plaza campfire near village crossroads.
  const fire = campfire();
  at(fx, fire.root, 4.5, -10.8, 1.08);
  block(4.5, -10.8, 1.15, 1.15, 1.4);

  at(detail, signboard([z.name, '← 矿洞　砖场 →']), 4.75, 19.75, 1.16, -0.25);
  at(detail, signboard(['山口驿站']), 51.3, -27.7, 1.12);
  at(detail, signboard(['松岩矿洞']), -34.2, -21.4, 0.96, -0.07);
  flags(detail, [-4.5, -0.75], [4.4, -3.3]);
  flags(detail, [-17, 1.1], [-10.6, 0.4]);
  for (const coords of [
    [
      [-11, 17],
      [-8, 16.4],
      [-5.3, 16.6],
    ],
    [
      [-18, 24],
      [-15, 22],
      [-12.6, 21],
      [-10, 21],
    ],
    [
      [-18, -1],
      [-15.8, 0.8],
      [-13, 1.4],
    ],
    [
      [18, 2.2],
      [21, 2.6],
      [24, 3.2],
      [27, 3],
    ],
    [
      [26, 38],
      [29, 38.5],
      [32, 38],
      [34, 36],
    ],
    [
      [34, 24.8],
      [36, 26.2],
      [39, 26.8],
    ],
  ])
    timberFence(detail, coords, height);
  for (const [x, q] of [
    [-2.7, 18.2],
    [5, 13],
    [-4.2, -2.4],
    [-8.5, -4.2],
    [-20, -8.1],
    [-36.4, -19],
    [28.8, -39],
    [38, 17.7],
    [52, -26.8],
  ]) {
    const l = group();
    lamp(l, 0, 0, 0);
    at(detail, l, x, q, 1.31);
  }
  for (const x of bridges) bridge(detail, x, x === 1);
  for (const [x, q, style, gear, yaw] of [
    [-9.6, -3.4, 4, 'merchant', 0.22],
    [-23.6, -9.7, 2, 'worker', 0.17],
    [28.6, 33.5, 2, 'trainer', 0.3],
    [40.4, 19.4, 1, 'worker', 0.12],
    [51.1, -26, 3, 'merchant', 0.25],
    [-37.2, -20.8, 1, 'worker', 0.33],
    [4.7, -9.1, 0, 'merchant', -0.88],
  ]) {
    const f = at(actors, frog(style, gear), x, q, 1.08, yaw);
    f.userData.base = f.position.y;
    f.userData.phase = rng() * 6;
  }
  // Subtle floating landmark markers so players spot interactive sites cleanly in third person.
  const markerColors = {
    mine: z.gem,
    shop: 0xffd27a,
    forge: 0xff9d5c,
    train: 0x9ce38b,
    haul: 0xf0ba73,
    portal: 0xc996ff,
    travel: 0x8ad9ff,
    rail: 0x38bdf8,
  };
  for (const [id, col] of Object.entries(markerColors)) {
    const s = sites[id];
    const mk = siteMarker(col);
    at(fx, mk, s.x, s.z, 1);
  }
  // Small riverbank stones, reed beds, logs and wildflowers give the approach its scale.
  for (let i = 0; i < 210; i++) {
    const x = rng() * 181 - 90,
      z0 = river(x) + (i % 2 ? 1 : -1) * (riverWidth(x) + rng() * 1.38),
      h = 0.14 + rng() * 0.39;
    if (bridges.some((b) => Math.abs(x - b) < 3)) continue;
    rock(detail, x, height(x, z0) + h * 0.4, z0, h * 1.74, h, h * 1.16, i % 2 ? 0x8d9782 : 0xa5a58b).rotation.y =
      rng() * 6;
  }
  for (let i = 0; i < 66; i++) {
    const x = rng() * 160 - 80,
      q = river(x) + (i % 2 ? -1 : 1) * (riverWidth(x) + 0.79 + rng());
    if (bridges.some((b) => Math.abs(x - b) < 3.2)) continue;
    for (let j = 0; j < 4; j++) {
      const dx = x + rng() * 0.62,
        dz = q + rng() * 0.4,
        y = height(dx, dz);
      const h = 0.55 + rng() * 0.57;
      pole(detail, [dx, y, dz], [dx + 0.067, y + h, dz + 0.05], 0.018, 0x8d995d);
      if (j % 2) cyl(detail, dx + 0.067, y + h, dz + 0.05, 0.043, 0.046, 0.24, 0x856b48, 6);
    }
  }
  p.add(fieldFloor(zone));
  p.add(batch(detail, 28));
  woodland(layout, p, zone, rng);
  meadow(layout, p, zone, rng, quality);
  const water = riverSurface(zone);
  water.name = 'river';
  fx.add(water);
  fx.add(atmosphere(zone, false, quality));
  return layout;
}

export function cavern(zone, quality = 'high') {
  const p = group(),
    fx = group(),
    actors = group(),
    g = group(),
    rng = seed(13 + zone),
    ore = getZone(zone),
    blocks = [];
  const layout = { area: 'cave', bounds: CAVE, sites: caveSites, blocks, p, fx, actors };
  const floor = mesh(g, new T.PlaneGeometry(115, 112, 24, 24), 0x485252, 0, -0.09, 0);
  floor.rotation.x = -Math.PI / 2;
  const ceiling = mesh(g, new T.PlaneGeometry(128, 128, 20, 20), 0x273239, 0, 13.6, 0);
  ceiling.rotation.x = Math.PI / 2;
  for (let i = 0; i < 192; i++) {
    const a = (i / 192) * Math.PI * 2,
      xx = 37 * Math.sin(a),
      zz = -3 + 39 * Math.cos(a),
      h = 6 + rng() * 7;
    rock(g, xx, h * 0.41, zz, 2.2 + rng() * 4.6, h, 3 + rng() * 4.5, [0x3f5155, 0x4b5c5b, 0x596361][i % 3]).rotation.y =
      rng() * 5;
  }
  for (let i = 0; i < 125; i++) {
    const x = rng() * 77 - 37,
      z = rng() * 78 - 40,
      len = 1.1 + rng() * 3.3;
    const s = cyl(g, x, 13 - len / 2, z, 0.66 + rng() * 0.8, 0.04, len, 0x47565a, 5);
    s.rotation.z = (rng() - 0.5) * 0.19;
  }
  const veinColors = [0xe29258, ore.gem, 0xc185f2];
  for (const [idx, [x, z, color, s]] of [
    [-16.8, -4.9, veinColors[0], 2.4],
    [1, -24.2, veinColors[1], 3.25],
    [20.7, -13.7, veinColors[2], 3],
  ].entries()) {
    rock(g, x, 0.56, z, 3.7, 1.4, 2.77, 0x586369);
    put(g, crystal(color), x, 0.66, z, s, 0.35);
    blocks.push({ x, z, rx: 2.05, rz: 1.55, h: 5.2 });
    const l = new T.PointLight(color, 34, 18, 1.8);
    l.position.set(x, 2.4, z + 1);
    fx.add(l);
    const site = caveSites['vein' + idx];
    put(fx, siteMarker(color), site.x, 0, site.z, 1);
    for (let j = 0; j < 9; j++) {
      const a = rng() * 6,
        rr = 2.4 + rng() * 3;
      put(g, crystal(color), x + Math.sin(a) * rr, 0.02, z + Math.cos(a) * rr, 0.41 + rng() * 0.86, rng() * 6);
    }
  }
  put(fx, siteMarker(0xffd987), caveSites.exit.x, 0, caveSites.exit.z, 1);
  for (let i = 0; i < 155; i++) {
    const x = rng() * 64 - 32,
      z = rng() * 63 - 34,
      s = 0.1 + rng() * 0.5;
    rock(g, x, s * 0.24, z, s * 1.5, s * 0.63, s, [0x58645e, 0x67726c, 0x596560][i % 3]);
  }
  for (let i = 0; i < 56; i++) {
    const z = 23 - i * 0.86,
      xx = -3.6 + Math.sin(z * 0.09) * 2;
    box(g, xx, 0.045, z, 1.85, 0.1, 0.23, 0x816a52).rotation.y = 0.16 * Math.cos(z * 0.09);
    for (const t of [-0.64, 0.64])
      pole(g, [xx + t, 0.15, z], [t - 3.6 + Math.sin((z - 0.86) * 0.09) * 2, 0.15, z - 0.88], 0.051, 0x8a9696);
  }
  for (const z of [20, 9, -4, -16]) {
    const w = 6.1;
    for (const x of [-w, w]) {
      box(g, x, 3.6, z, 0.42, 7.2, 0.46, 0x8c755a);
      pole(g, [x, 5.1, z], [x * 0.66, 7.08, z], 0.25, 0xaa8962, true);
    }
    box(g, 0, 7.1, z, 12.8, 0.48, 0.49, 0x997851);
    pole(g, [3.95, 7, z], [3.95, 4.77, z], 0.026, 0x514b42);
    box(g, 3.95, 4.48, z, 0.46, 0.61, 0.49, glowMat(0xffc470, 1.2));
    cyl(g, 3.95, 4.86, z, 0.19, 0.41, 0.2, 0x514b42, 5);
  }
  put(g, signboard(['井口升降机']), 2.6, 0, 20.5, 1.12, -0.3);
  box(g, 0, 0.12, 21.2, 4.5, 0.24, 3.3, 0x9d7952);
  for (const x of [-2.15, 2.15]) box(g, x, 2.96, 22.5, 0.27, 5.92, 0.29, 0x927356);
  box(g, 0, 6, 22.5, 4.69, 0.35, 0.36, 0x95755b);
  put(g, cart(), -6.8, 0, 6, 1.25, 0.15);
  put(g, crate(), -8.1, 0, 8.6, 1);
  put(g, crate(), -8.82, 0, 7.8, 0.8, 0.2);
  p.add(batch(g, 30));
  fx.add(atmosphere(zone, true, quality));
  return layout;
}

export function arena(zone, quality = 'high') {
  const p = group(),
    fx = group(),
    actors = group(),
    g = group(),
    r = seed(928),
    q = getZone(zone);
  const base = mesh(g, new T.PlaneGeometry(220, 220), biomes[zone].grasses[0], 0, -0.4, 0);
  base.rotation.x = -Math.PI / 2;
  cyl(g, 0, -0.01, 0, 11.8, 12.3, 0.4, q.stone, 16);
  cyl(g, 0, 0.19, 0, 11.15, 11.7, 0.1, 0xa99b79, 16);
  for (const rad of [4.9, 9.9]) {
    const ring = mesh(g, new T.TorusGeometry(rad, 0.048, 4, 72), 0xe9d4a6, 0, 0.25, 0);
    ring.rotation.x = -Math.PI / 2;
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      x = Math.sin(a) * 11.2,
      z = Math.cos(a) * 11.2;
    cyl(g, x, 1.05, z, 0.54, 0.72, 2.1, 0x92927e, 7);
    cyl(g, x, 2.19, z, 0.77, 0.74, 0.26, 0xb4aa91, 7);
    if (i % 4 === 0) {
      put(g, crystal(q.gem), x, 2.36, z, 1.18);
      const l = new T.PointLight(q.gem, 16, 16, 1.7);
      l.position.set(x, 3.6, z);
      fx.add(l);
    }
    if (i % 2 === 1) {
      pole(g, [x, 2.29, z], [x, 5.63, z], 0.085, 0x856449);
      box(g, x + 0.5, 4.65, z, 1.03, 1.47, 0.057, i % 4 === 1 ? 0xa45247 : 0x4e8378);
    }
  }
  for (let i = 0; i < 72; i++) {
    const a = r() * Math.PI * 2,
      rr = 16 + r() * 32,
      h = 2 + r() * 5;
    rock(g, Math.sin(a) * rr, h * 0.27, Math.cos(a) * rr, h * 1.3, h, h, 0x69816c);
  }
  p.add(batch(g, 32));
  fx.add(atmosphere(zone, false, quality));
  return { area: 'arena', bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 }, sites: {}, blocks: [], p, fx, actors };
}
