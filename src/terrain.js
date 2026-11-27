// Coordinates in metres. The trail map, terrain mesh, movement and pathfinding all use this survey.
export const FIELD = { minX: -78, maxX: 78, minZ: -65, maxZ: 65 };
export const CAVE = { minX: -31, maxX: 32, minZ: -35, maxZ: 29 };
export const spawn = { x: 1.1, z: 23.5 };
export const bridges = [1, -38, 48];
export const river = (x) => 8 + 2.6 * Math.sin(x * 0.068) + 1.9 * Math.sin(x * 0.128 - 0.5);
export const riverWidth = (x) => 3.7 + 0.56 * Math.cos(x * 0.094);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
export const mix = (a, b, t) => a + (b - a) * t;
export function height(x, z) {
  const d = Math.abs(z - river(x)) - riverWidth(x);
  const wave =
    0.52 * Math.sin(x * 0.056 + z * 0.043) +
    0.38 * Math.cos(z * 0.092 - x * 0.031) +
    0.35 * Math.sin(x * 0.1 - z * 0.063);
  const hills =
    5.9 * Math.exp(-((x + 44) ** 2 / 520 + (z + 24) ** 2 / 500)) +
    5.0 * Math.exp(-((x - 32) ** 2 / 480 + (z + 38) ** 2 / 320)) +
    2.9 * Math.exp(-((x + 34) ** 2 / 570 + (z - 35) ** 2 / 450));
  const land = 0.98 + wave * 0.68 + hills;
  return mix(-1.72, land, smooth(-1.4, 4.5, d));
}
export function bridgeAt(x) {
  return bridges.find((b) => Math.abs(x - b) < (b === 1 ? 2.9 : 2.2));
}
export function deck(x, z) {
  const bx = bridgeAt(x);
  if (bx === undefined) return null;
  const dz = Math.abs(z - river(bx)),
    span = riverWidth(bx) + 3.35;
  if (dz > span) return null;
  const edge = height(bx, river(bx) + (z >= river(bx) ? span : -span));
  return edge + 0.84 * Math.cos((dz / span) * (Math.PI / 2));
}
export function ground(x, z, area = 'field') {
  return area === 'cave' ? 0 : area === 'arena' ? 0.22 : (deck(x, z) ?? height(x, z));
}
export const sites = {
  sign: { name: '溪桥公告牌', action: '查看悬赏与攻略', icon: 'map', color: '#f5cb69', x: 3.8, z: 20.7, r: 3.8 },
  mine: { name: '松岩矿洞', action: '进入矿洞 / 收矿', icon: 'pick', color: '#5df2dc', x: -38, z: -18, r: 4.8 },
  shop: { name: '阿麦货摊', action: '卖矿与换装', icon: 'shop', color: '#ffcb6b', x: -9, z: -2.1, r: 4.0 },
  forge: { name: '河畔铁匠熔炉', action: '精炼金锭与锻造', icon: 'forge', color: '#ff9657', x: -22.5, z: -8.4, r: 4.2 },
  train: { name: '草甸训练场', action: '升级采矿与技巧', icon: 'train', color: '#8ae889', x: 28, z: 35, r: 4.0 },
  haul: { name: '东岸水车砖场', action: '搬砖与领工钱', icon: 'brick', color: '#f5b864', x: 39, z: 20, r: 4.8 },
  portal: { name: '古环竞技场', action: '挑战守门人 / PvP', icon: 'portal', color: '#cfa0ff', x: 28, z: -37, r: 4.8 },
  travel: { name: '山口驿站', action: '解锁远行新矿区', icon: 'flag', color: '#7ad8ff', x: 52, z: -25, r: 4.2 },
};
export const caveSites = {
  exit: { name: '井口升降机', action: '返回地面营地', icon: 'camp', color: '#ffe18f', x: 0, z: 18, r: 4.2 },
  vein0: { name: '浅层矿床', action: '定向开采', icon: 'gem', color: '#e69b5c', x: -16, z: -2, r: 4.5 },
  vein1: { name: '辉晶母脉', action: '定向开采', icon: 'gem', color: '#58f2dc', x: 1, z: -21, r: 4.5 },
  vein2: { name: '深层星脉', action: '定向开采', icon: 'gem', color: '#d494ff', x: 20, z: -10, r: 4.5 },
};

// Immediate starter crystals visible right ahead of spawn so new players get instant feedback!
export const starterWildSpots = [
  { x: -1.8, z: 18.6, kind: 'crystal' },
  { x: 5.5, z: 22.8, kind: 'crystal' },
  { x: -4.2, z: 24.4, kind: 'chest' },
];

// Scenic walkable spots for respawning wild glowing crystals and supply chests.
export const wildFieldSpots = [
  ...starterWildSpots,
  { x: 9.5, z: 25.5, kind: 'crystal' },
  { x: -10.5, z: 29.0, kind: 'crystal' },
  { x: 20.5, z: 28.0, kind: 'chest' },
  { x: -25.0, z: 25.5, kind: 'crystal' },
  { x: 32.5, z: 25.0, kind: 'crystal' },
  { x: -3.8, z: -4.6, kind: 'crystal' },
  { x: 10.5, z: -11.5, kind: 'chest' },
  { x: -17.5, z: -4.0, kind: 'crystal' },
  { x: -30.5, z: -13.8, kind: 'crystal' },
  { x: 16.5, z: -18.5, kind: 'crystal' },
  { x: 37.0, z: -18.5, kind: 'chest' },
  { x: 20.0, z: -30.5, kind: 'crystal' },
  { x: -32.0, z: 19.5, kind: 'chest' },
  { x: 43.0, z: 15.0, kind: 'crystal' },
];

export const meteorSpots = [
  { x: 11.5, z: 24.5 },
  { x: -13.5, z: 27.5 },
  { x: -2.0, z: -14.5 },
  { x: 18.0, z: -14.0 },
  { x: -28.0, z: -2.0 },
  { x: 30.0, z: 23.0 },
];

export const wildCaveSpots = [
  { x: -9.5, z: 10.0, kind: 'crystal' },
  { x: 10.5, z: 8.5, kind: 'chest' },
  { x: -13.5, z: -14.0, kind: 'crystal' },
  { x: 13.0, z: -18.0, kind: 'crystal' },
  { x: 8.0, z: -3.5, kind: 'crystal' },
  { x: -7.5, z: -9.0, kind: 'chest' },
  { x: 16.5, z: 1.5, kind: 'crystal' },
  { x: -18.5, z: 7.5, kind: 'crystal' },
];

export const trails = [
  [
    [-13, 59],
    [-9, 45],
    [-3, 32],
    [1, 22],
    [1, 16],
    [1, 8],
    [1, 0],
    [1, -5],
    [-1, -12],
    [-4, -22],
    [-10, -35],
    [-14, -52],
  ],
  [
    [-62, -25],
    [-51, -22],
    [-38, -18],
    [-33, -15],
    [-23, -9],
    [-14, -5],
    [-9, -2],
    [-2, -4],
    [1, -5],
    [11, -8],
    [23, -11],
    [35, -16],
    [45, -19],
    [52, -25],
    [65, -39],
  ],
  [
    [1, 22],
    [10, 24],
    [19, 26],
    [28, 27],
    [38, 23],
    [45, 17],
    [48, 12],
    [48, 5],
    [48, -3],
    [45, -11],
    [45, -19],
  ],
  [
    [-1, -12],
    [8, -17],
    [16, -22],
    [22, -27],
    [28, -37],
    [33, -48],
  ],
  [
    [19, 26],
    [24, 29],
    [28, 35],
    [32, 44],
    [42, 52],
  ],
  [
    [-3, 32],
    [-14, 31],
    [-26, 28],
    [-35, 23],
    [-38, 16],
    [-38, 10],
    [-38, 4],
    [-37, -4],
    [-38, -18],
  ],
];
export const caveTrails = [
  [
    [0, 21],
    [0, 13],
    [-2, 7],
    [-1, 2],
    [0, -7],
    [1, -14],
    [1, -23],
  ],
  [
    [-1, 2],
    [-9, 1],
    [-16, -2],
  ],
  [
    [0, -7],
    [9, -7],
    [15, -6],
    [20, -10],
  ],
];
export function trailDistance(x, z, paths = trails) {
  let ds = Infinity;
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [u, v] = path[i],
        dx = u - a,
        dz = v - b;
      const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1);
      ds = Math.min(ds, (x - a - dx * t) ** 2 + (z - b - dz * t) ** 2);
    }
  }
  return Math.sqrt(ds);
}
export function walkable(x, z, layout, padding = 0.42) {
  const b = layout.bounds;
  if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return false;
  if (layout.area === 'field' && Math.abs(z - river(x)) < riverWidth(x) + 0.28 && deck(x, z) === null)
    return false;
  return !layout.blocks.some(
    (o) => Math.abs(x - o.x) < o.rx + padding && Math.abs(z - o.z) < o.rz + padding,
  );
}
export function clearLine(ax, az, bx, bz, layout) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.65);
  for (let i = 1; i <= n; i++)
    if (!walkable(mix(ax, bx, i / n), mix(az, bz, i / n), layout)) return false;
  return true;
}
// Navigation grid used to render golden 3D ground breadcrumbs to the current objective.
export function route(ax, az, bx, bz, layout) {
  if (!walkable(bx, bz, layout)) return [];
  if (clearLine(ax, az, bx, bz, layout)) return [[bx, bz]];
  const stride = 1.8,
    b = layout.bounds,
    w = 1 + Math.ceil((b.maxX - b.minX) / stride),
    h = 1 + Math.ceil((b.maxZ - b.minZ) / stride);
  const pt = (id) => [b.minX + (id % w) * stride, b.minZ + Math.floor(id / w) * stride];
  const grid = new Int8Array(w * h);
  function valid(i) {
    if (i < 0 || i >= w * h) return false;
    if (!grid[i]) grid[i] = walkable(...pt(i), layout) ? 1 : -1;
    return grid[i] > 0;
  }
  function closest(x, z) {
    const gx = Math.round((x - b.minX) / stride),
      gz = Math.round((z - b.minZ) / stride);
    let best = -1,
      d = Infinity;
    for (let j = -2; j <= 2; j++)
      for (let k = -2; k <= 2; k++) {
        const i = (gz + j) * w + gx + k;
        if (!valid(i)) continue;
        const [u, v] = pt(i),
          n = Math.hypot(x - u, z - v);
        if (n < d && clearLine(x, z, u, v, layout)) {
          best = i;
          d = n;
        }
      }
    return best;
  }
  const start = closest(ax, az),
    end = closest(bx, bz);
  if (start < 0 || end < 0) return [];
  const prev = new Int32Array(w * h).fill(-1),
    cost = new Float32Array(w * h).fill(Infinity),
    done = new Uint8Array(w * h);
  const open = [{ id: start, score: 0 }];
  cost[start] = 0;
  while (open.length) {
    let best = 0;
    for (let k = 1; k < open.length; k++) if (open[k].score < open[best].score) best = k;
    const id = open[best].id;
    open[best] = open[open.length - 1];
    open.pop();
    if (done[id]) continue;
    done[id] = 1;
    if (id === end) break;
    const cx = id % w,
      cz = Math.floor(id / w);
    for (const [dx, dz] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const x = cx + dx,
        z = cz + dz;
      if (x < 0 || z < 0 || x >= w || z >= h) continue;
      const n = z * w + x;
      if (!valid(n) || done[n] || (dx && dz && (!valid(cz * w + x) || !valid(z * w + cx))))
        continue;
      if (!clearLine(...pt(id), ...pt(n), layout)) continue;
      const g = cost[id] + (dx && dz ? 1.415 : 1);
      if (g >= cost[n]) continue;
      cost[n] = g;
      prev[n] = id;
      open.push({ id: n, score: g + Math.hypot(x - (end % w), z - Math.floor(end / w)) });
    }
  }
  if (start !== end && prev[end] === -1) return [];
  const path = [[bx, bz]];
  for (let n = end; n !== -1; n = prev[n]) path.push(pt(n));
  path.push([ax, az]);
  path.reverse();
  const out = [];
  let i = 0;
  while (i < path.length - 1) {
    let j = i + 1;
    while (j + 1 < path.length && clearLine(...path[i], ...path[j + 1], layout)) j++;
    out.push(path[j]);
    i = j;
  }
  return out;
}
