import { T, group, mesh, box, cyl, pole, put, frog, glowMat, lamp, bricks } from './objects.js';
import { signboard, siteMarker, tree } from './scenery.js';
import { CITY, citySites, homeSites } from './terrain.js';
import { HOUSES, FISH_MAP, PLUSHIE_MAP } from './cityRules.js';

function flatMat(color, roughness = 0.82, metalness = 0.05) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });
}

function bulletTrain(scale = 1) {
  const g = group();
  // Sleek aerodynamic white body with cyan stripe & dark cockpit visor
  box(g, 0, 1.35, 0, 2.3, 1.95, 11.2, 0xf2f6fa);
  box(g, 0, 1.15, 0, 2.38, 0.28, 11.3, 0x0ea5e9);
  box(g, 0, 0.35, 0, 2.1, 0.5, 10.6, 0x334155);
  // Streamlined nose cone (front & rear)
  for (const dir of [-1, 1]) {
    const nose = mesh(g, new T.ConeGeometry(1.18, 3.2, 8), 0xf2f6fa, 0, 1.15, dir * 7.1, 1.0, 1.0, 1.0);
    nose.rotation.x = (dir * Math.PI) / 2;
    nose.scale.set(0.96, 1.0, 0.82);
    box(g, 0, 1.55, dir * 6.0, 1.65, 0.56, 1.15, 0x1e293b);
    const hl = new T.Mesh(new T.BoxGeometry(1.3, 0.22, 0.14), glowMat(0xfff3b0, 1.8));
    hl.position.set(0, 0.82, dir * 7.6);
    g.add(hl);
  }
  // Glowing cabin windows along both sides
  const winMat = glowMat(0xbae6fd, 0.75);
  for (let i = -4; i <= 4; i++) {
    for (const sx of [-1.17, 1.17]) {
      const w = new T.Mesh(new T.BoxGeometry(0.06, 0.58, 0.82), winMat);
      w.position.set(sx, 1.62, i * 1.12);
      g.add(w);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

// 3D North High-Speed Rail Station rendered at the top (North) of the Frontier Camp!
export function railStationModel(built = false, pct = 0) {
  const g = group();
  // Gravel bed & twin steel rails running north-south
  box(g, 0, 0.14, -4.5, 7.6, 0.28, 16, 0x64748b);
  for (const x of [-1.3, 1.3]) box(g, x, 0.34, -4.5, 0.14, 0.16, 16.5, 0xcbd5e1);
  for (let z = -11.5; z <= 2.5; z += 1.4) box(g, 0, 0.28, z, 3.3, 0.1, 0.34, 0x785a3d);

  if (!built) {
    // Construction site look (scales visibly with funding progress!)
    box(g, -4.4, 0.45, -2.5, 2.8, 0.9, 9.5, 0x94a3b8);
    for (const x of [-4.4, 4.4]) {
      box(g, x, 0.55, 2.6, 2.2, 0.9, 0.24, 0xfacc15);
      box(g, x, 0.55, 2.62, 1.1, 0.92, 0.26, 0x1e293b);
    }
    if (pct > 0.25) {
      for (const z of [-6, -2.5, 1]) cyl(g, -4.4, 2.4, z, 0.22, 0.26, 4.0, 0x64748b, 8);
    }
    if (pct > 0.6) {
      box(g, -3.4, 4.5, -2.5, 4.2, 0.24, 9.5, 0x38bdf8);
    }
    const sb = signboard(['北站 · 城市高铁', 'Lv.35 + 1亿建成']);
    put(g, sb, 3.6, 0, 1.8, 1.15, -0.2);
    return g;
  }

  // Completed gleaming High-Speed Rail Station + Bullet Train!
  box(g, -4.2, 0.55, -3.5, 3.8, 1.1, 13.5, 0xe2e8f0);
  box(g, -2.35, 1.12, -3.5, 0.24, 0.08, 13.5, 0xfacc15); // yellow safety line
  // Sleek cyan glass canopy roof & arch pillars
  for (const z of [-8.5, -3.5, 1.5]) {
    cyl(g, -4.8, 3.2, z, 0.22, 0.26, 4.6, 0x334155, 10);
    pole(g, [-4.8, 5.2, z], [-1.0, 5.6, z], 0.14, 0x38bdf8);
  }
  const canopy = new T.Mesh(
    new T.BoxGeometry(5.6, 0.2, 13.8),
    new T.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, roughness: 0.2, metalness: 0.25 }),
  );
  canopy.position.set(-3.1, 5.5, -3.5);
  canopy.rotation.z = -0.09;
  g.add(canopy);
  // Glowing station arch & sign
  const arch = new T.Mesh(new T.BoxGeometry(8.8, 0.55, 0.45), glowMat(0x38bdf8, 1.35));
  arch.position.set(-0.6, 5.9, 3.0);
  g.add(arch);
  put(g, signboard(['蛙境高铁北站', '直达 · 蛙境大都会']), 4.2, 0, 2.2, 1.2, -0.25);
  // Parked sleek Bullet Train!
  put(g, bulletTrain(0.86), 0.1, 0.36, -4.8, 1, 0);
  return g;
}

function buildingBox(parent, blocks, x, z, w, h, d, bodyCol, roofCol, accentCol, windows = true) {
  const g = group();
  box(g, 0, h / 2, 0, w, h, d, bodyCol);
  box(g, 0, h + 0.24, 0, w + 0.5, 0.48, d + 0.5, roofCol);
  if (accentCol) {
    box(g, 0, h - 0.55, d / 2 + 0.08, w * 0.92, 0.65, 0.18, accentCol);
    box(g, 0, 1.5, d / 2 + 0.1, Math.min(3.2, w * 0.36), 3.0, 0.2, 0x1e293b);
  }
  if (windows) {
    const winMat = glowMat(0xfff4c2, 0.65);
    const cols = Math.max(2, Math.floor(w / 2.2));
    const rows = Math.max(1, Math.floor((h - 3.2) / 2.4));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = -w * 0.36 + (cols > 1 ? (c / (cols - 1)) * w * 0.72 : 0);
        const wy = 3.8 + r * 2.3;
        const wm = new T.Mesh(new T.BoxGeometry(1.05, 1.2, 0.12), winMat);
        wm.position.set(wx, wy, d / 2 + 0.04);
        g.add(wm);
      }
    }
  }
  put(parent, g, x, 0, z);
  blocks.push({ x, z, rx: w * 0.52, rz: d * 0.52, h });
  return g;
}

// ---------- FULL 3D SIMS-STYLE METROPOLIS ("蛙境大都会") ----------
export function cityField(quality = 'high') {
  const p = group(),
    fx = group(),
    actors = group();
  const blocks = [];
  const layout = { area: 'city', bounds: CITY, sites: citySites, blocks, p, fx, actors, npcStrollers: [] };

  // 1. Base paved city ground & park grass quadrants
  const groundPlane = new T.Mesh(new T.PlaneGeometry(170, 150), flatMat(0xd5d8ce, 0.92, 0.02));
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.receiveShadow = true;
  p.add(groundPlane);

  // Park grass patches
  for (const [gx, gz, gw, gd] of [
    [-12, -16, 16, 14],
    [12, -18, 16, 12],
    [-44, 16, 18, 22],
    [40, 38, 18, 18],
    [-40, 42, 22, 16],
  ]) {
    const gm = new T.Mesh(new T.PlaneGeometry(gw, gd), flatMat(0x6da15a, 0.95));
    gm.rotation.x = -Math.PI / 2;
    gm.position.set(gx, 0.015, gz);
    gm.receiveShadow = true;
    p.add(gm);
  }

  // 2. Asphalt avenues + crosswalks
  const roadMat = flatMat(0x3f4754, 0.88);
  const stripeMat = flatMat(0xf8fafc, 0.7);
  const addRoad = (x, z, w, d) => {
    const r = new T.Mesh(new T.PlaneGeometry(w, d), roadMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, 0.025, z);
    r.receiveShadow = true;
    p.add(r);
  };
  addRoad(0, 6, 9.5, 86); // Central N-S Boulevard
  addRoad(-4, 20, 96, 8.2); // South Commercial Ave
  addRoad(-4, 0, 96, 8.2); // Midtown Plaza Ave
  addRoad(-4, -20, 96, 8.2); // North Uptown Ave
  addRoad(-32, 0, 7.6, 76); // West Financial Ave
  addRoad(28, 0, 7.6, 76); // East Tech & Waterfront Ave

  // Dashed lane lines & white crosswalks
  for (let z = -34; z <= 42; z += 4.5) {
    const dash = new T.Mesh(new T.PlaneGeometry(0.26, 2.0), stripeMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.032, z);
    p.add(dash);
  }
  for (const cz of [14.5, 25.5, -5.5, 5.5, -14.5, -25.5]) {
    for (let sx = -3.4; sx <= 3.4; sx += 1.35) {
      const cw = new T.Mesh(new T.PlaneGeometry(0.75, 2.6), stripeMat);
      cw.rotation.x = -Math.PI / 2;
      cw.position.set(sx, 0.033, cz);
      p.add(cw);
    }
  }

  // 3. East Bay Ocean Water + Wooden Fishing Pier!
  const bayWater = new T.Mesh(
    new T.PlaneGeometry(54, 140),
    new T.MeshStandardMaterial({ color: 0x1aa6b7, roughness: 0.25, metalness: 0.15 }),
  );
  bayWater.rotation.x = -Math.PI / 2;
  bayWater.position.set(76, -0.35, 0);
  p.add(bayWater);
  // Seawall embankment at x = 50
  box(p, 50.6, -0.05, -24, 1.4, 0.85, 42, 0x94a3b8);
  box(p, 50.6, -0.05, 28, 1.4, 0.85, 42, 0x94a3b8);
  // Wooden Fishing Pier extending over water at (50..59, z=2)
  box(p, 53.5, 0.08, 2, 11.5, 0.28, 5.6, 0xa16b41);
  for (const px of [49, 53, 57.5]) {
    for (const pz of [-0.5, 4.5]) cyl(p, px, -0.2, pz, 0.18, 0.18, 1.6, 0x6b4423, 8);
  }
  // Fishing rod prop & bait box on pier
  box(p, 55.2, 0.55, 0.4, 0.9, 0.65, 0.7, 0x0ea5e9);
  pole(p, [56.8, 0.25, 2.2], [59.8, 2.3, 2.2], 0.04, 0x334155);
  put(p, signboard(['星湾钓鱼码头', '甩竿控线钓大鱼']), 47.8, 0, -1.6, 0.95, -0.3);
  blocks.push({ x: 62, z: 0, rx: 3.5, rz: 60, h: 4 }); // keep frog from walking off into deep sea

  // 4. Central Fountain Plaza (0, 0)
  cyl(p, 0, 0.35, 0, 3.6, 4.0, 0.7, 0xe2e8f0, 18);
  cyl(p, 0, 0.58, 0, 3.1, 3.1, 0.25, 0x38bdf8, 18);
  cyl(p, 0, 1.5, 0, 0.48, 0.75, 2.1, 0xf1f5f9, 12);
  const spray = new T.Mesh(new T.ConeGeometry(1.1, 1.4, 10), glowMat(0x7dd3fc, 1.1));
  spray.position.set(0, 2.9, 0);
  spray.rotation.x = Math.PI;
  spray.userData.motion = 'pulseRing';
  fx.add(spray);
  blocks.push({ x: 0, z: 0, rx: 3.8, rz: 3.8, h: 3.2 });

  // 5. SOUTH: Grand City High-Speed Rail Station (0, 44 -> building at z=49)
  const st = railStationModel(true, 1);
  put(p, st, 2.5, 0, 50.5, 1.15, Math.PI / 2);
  blocks.push({ x: 0, z: 50.5, rx: 14, rz: 3.2, h: 6.5 });

  // 6. Express Delivery Hub (-24, 26 -> building at -26, 32)
  buildingBox(p, blocks, -25, 32, 9.5, 5.4, 6.2, 0xfef08a, 0xea580c, 0xf97316);
  // Little parked yellow delivery scooters!
  for (const sx of [-22, -20]) {
    box(p, sx, 0.55, 28.4, 0.7, 0.65, 1.4, 0xfacc15);
    box(p, sx, 0.95, 27.9, 0.58, 0.52, 0.58, 0xf97316); // insulated food box!
  }
  put(p, signboard(['极速外卖驿站', '接单跑腿赚城币']), -20.5, 0, 27.2, 0.9, -0.2);

  // 7. Boba Milk Tea Shop (-14, 10 -> building at -14, 5.2)
  const teaB = buildingBox(p, blocks, -14, 5.2, 8.2, 5.0, 5.2, 0xfce7f3, 0xf472b6, 0xec4899);
  // Giant iconic 3D Boba Cup on the roof!
  cyl(teaB, 0, 6.5, 0, 1.25, 0.95, 2.5, 0xfde68a, 14);
  cyl(teaB, 0, 7.85, 0, 1.38, 1.38, 0.25, 0xf472b6, 14);
  pole(teaB, [0.2, 7.8, 0], [0.65, 9.4, 0], 0.16, 0x10b981);

  // 8. Lively Open-Air Market (14, 10 -> colorful striped tents around 14, 5.5)
  for (const [mx, col] of [
    [10.2, 0xef4444],
    [14.2, 0xf59e0b],
    [18.2, 0x10b981],
  ]) {
    const t = group();
    box(t, 0, 0.95, 0, 3.0, 1.0, 1.6, 0x92400e);
    for (const cx of [-1.35, 1.35]) for (const cz of [-0.65, 0.65]) cyl(t, cx, 1.6, cz, 0.08, 0.08, 2.8, 0x78350f, 6);
    box(t, 0, 3.1, 0, 3.4, 0.35, 2.2, col);
    box(t, 0, 3.3, 0, 3.2, 0.12, 0.55, 0xfffbeb);
    put(p, t, mx, 0, 5.5);
  }
  blocks.push({ x: 14.2, z: 5.5, rx: 6.2, rz: 1.5, h: 3.5 });
  put(p, signboard(['烟火露天集市', '小吃 · 收购鲜鱼']), 14.2, 0, 7.4, 0.95, 0);

  // 9. City Construction Site (brickPile at 24,24; brickWall at 39,24 -> crane & props behind at z=30)
  // Brick stacks at (24, 21)
  put(p, bricks(), 23.6, 0, 21.2, 2.2);
  put(p, bricks(), 25.4, 0, 21.5, 2.0, 0.4);
  blocks.push({ x: 24.4, z: 21.2, rx: 2.0, rz: 1.2, h: 1.4 });
  // Rising brick wall & scaffolding at (40, 21)
  box(p, 40, 1.5, 20.6, 5.8, 3.0, 0.75, 0xc2613a);
  box(p, 38.8, 3.35, 20.6, 3.2, 0.75, 0.75, 0xd47a51);
  // Tall Yellow Tower Crane!
  box(p, 33, 6.5, 31.5, 1.1, 13.0, 1.1, 0xfacc15);
  box(p, 36.5, 12.6, 31.5, 13.5, 0.9, 0.9, 0xfacc15);
  box(p, 29.0, 12.2, 31.5, 2.2, 1.4, 1.5, 0x475569);
  blocks.push({ x: 40, z: 20.6, rx: 3.1, rz: 0.9, h: 4.0 });
  blocks.push({ x: 33, z: 31.5, rx: 1.4, rz: 1.4, h: 13 });

  // 10. Bank (-28, -6 -> building at -38, -6)
  const bankB = buildingBox(p, blocks, -38.5, -6, 9.2, 8.8, 8.4, 0xf1f5f9, 0x334155, 0xfacc15);
  for (const cz of [-2.8, -1.0, 1.0, 2.8]) cyl(bankB, 4.75, 3.6, cz, 0.34, 0.38, 7.2, 0xe2e8f0, 10);
  const coinSign = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, 0.35, 16), glowMat(0xfacc15, 0.9));
  coinSign.rotation.z = Math.PI / 2;
  coinSign.position.set(-33.5, 9.8, -6);
  coinSign.userData.motion = 'spinY';
  fx.add(coinSign);

  // 11. Hospital (-28, -28 -> building at -38, -32)
  const hospB = buildingBox(p, blocks, -38, -33, 10.2, 9.4, 8.6, 0xf8fafc, 0xdbeafe, 0xef4444);
  const crossMat = glowMat(0xef4444, 1.1);
  const c1 = new T.Mesh(new T.BoxGeometry(2.4, 0.72, 0.22), crossMat);
  const c2 = new T.Mesh(new T.BoxGeometry(0.72, 2.4, 0.22), crossMat);
  c1.position.set(0, 7.2, 4.42);
  c2.position.set(0, 7.2, 4.42);
  hospB.add(c1, c2);

  // 12. Realty & Residential Garden Tower ("星湾花园 · 我的家", site at 0,-28 -> tower at 0,-36)
  const resB = buildingBox(p, blocks, 0, -37, 13.0, 12.5, 8.5, 0xfef3c7, 0x10b981, 0x34d399);
  box(resB, 0, 13.3, 0, 8.5, 1.4, 6.2, 0xd1fae5);
  put(p, signboard(['星湾花园 · 我的家', '买房装潢 · 进家休息']), 6.5, 0, -30.5, 1.0, -0.25);

  // 13. Geek PC Tech Mall (site at 26,-8 -> building at 36,-8)
  const pcB = buildingBox(p, blocks, 36.5, -8, 9.6, 7.6, 8.4, 0x1e1b4b, 0x6366f1, 0x38bdf8);
  const monGlow = new T.Mesh(new T.BoxGeometry(0.28, 2.6, 4.4), glowMat(0x38bdf8, 1.3));
  monGlow.position.set(-4.9, 5.2, 0);
  pcB.add(monGlow);

  // 14. Blue Bay Outdoor Swimming Pool (site at 32,-29 -> pool basin at x:25.5..39.5, z:-42.5..-32.5)
  // Pool tiled rim
  box(p, 32.5, 0.08, -32.2, 15.2, 0.24, 0.9, 0xe2e8f0);
  box(p, 32.5, 0.08, -42.8, 15.2, 0.24, 0.9, 0xe2e8f0);
  box(p, 25.1, 0.08, -37.5, 0.9, 0.24, 11.4, 0xe2e8f0);
  box(p, 39.9, 0.08, -37.5, 0.9, 0.24, 11.4, 0xe2e8f0);
  // Turquoise recessed pool floor & translucent water surface!
  const poolFloor = new T.Mesh(new T.PlaneGeometry(14, 10), flatMat(0x0891b2, 0.4));
  poolFloor.rotation.x = -Math.PI / 2;
  poolFloor.position.set(32.5, -0.58, -37.5);
  p.add(poolFloor);
  const poolWater = new T.Mesh(
    new T.PlaneGeometry(14, 10),
    new T.MeshStandardMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.62, roughness: 0.15 }),
  );
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(32.5, -0.05, -37.5);
  p.add(poolWater);
  // Lane ropes & sunny beach umbrellas
  for (const lz of [-35.2, -37.5, -39.8]) box(p, 32.5, -0.02, lz, 13.6, 0.06, 0.08, 0xfef08a);
  for (const [ux, uz, col] of [
    [22.5, -34, 0xf43f5e],
    [22.5, -40, 0xf59e0b],
    [42.2, -36, 0x38bdf8],
  ]) {
    cyl(p, ux, 1.3, uz, 0.08, 0.08, 2.6, 0x64748b, 6);
    mesh(p, new T.ConeGeometry(1.8, 0.75, 8), col, ux, 2.75, uz);
  }
  put(p, signboard(['蓝湾水上游泳馆', '可直接下水畅游!']), 26.5, 0, -30.4, 0.95, 0.2);

  // 15. Starlight Amusement Park (site at -46,-14 -> animated 3D Ferris Wheel at -55,-16!)
  const wheelRoot = group();
  put(fx, wheelRoot, -55.5, 9.4, -17.5);
  wheelRoot.userData.motion = 'ferris';
  // Wheel rim & glowing spokes + colorful passenger gondolas!
  const rim = new T.Mesh(new T.TorusGeometry(7.2, 0.24, 8, 24), glowMat(0xf472b6, 1.1));
  wheelRoot.add(rim);
  const gondolaCols = [0xfef08a, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfb923c, 0xc084fc];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    pole(wheelRoot, [0, 0, 0], [Math.cos(a) * 7.2, Math.sin(a) * 7.2, 0], 0.09, 0xe2e8f0);
    box(wheelRoot, Math.cos(a) * 7.2, Math.sin(a) * 7.2, 0, 1.1, 1.15, 1.0, gondolaCols[i % gondolaCols.length]);
  }
  // A-frame support legs
  pole(p, [-58.5, 0, -15.5], [-55.5, 9.4, -17.5], 0.28, 0xf8fafc);
  pole(p, [-52.5, 0, -15.5], [-55.5, 9.4, -17.5], 0.28, 0xf8fafc);
  pole(p, [-58.5, 0, -19.5], [-55.5, 9.4, -17.5], 0.28, 0xf8fafc);
  pole(p, [-52.5, 0, -19.5], [-55.5, 9.4, -17.5], 0.28, 0xf8fafc);
  blocks.push({ x: -55.5, z: -17.5, rx: 4.5, rz: 4.5, h: 16 });
  // Striped Carnival Tent nearby
  cyl(p, -49, 2.0, -7.5, 3.6, 3.6, 4.0, 0xfef3c7, 12);
  mesh(p, new T.ConeGeometry(4.1, 3.1, 12), 0xe879f9, -49, 5.5, -7.5);
  blocks.push({ x: -49, z: -7.5, rx: 3.8, rz: 3.8, h: 7.0 });

  // 16. Streetlamps, Trees & Site Markers
  for (const [lx, lz] of [
    [-6, 32],
    [6, 32],
    [-6, 12],
    [6, 12],
    [-6, -12],
    [6, -12],
    [-22, 14],
    [22, 14],
    [-22, -14],
    [22, -14],
  ]) {
    const l = group();
    lamp(l, 0, 0, 0);
    put(p, l, lx, 0, lz, 1.35);
  }
  const treeRng = () => 0.42;
  for (const [tx, tz] of [
    [-10, 32],
    [10, 32],
    [-16, -16],
    [16, -16],
    [-40, 14],
    [44, 14],
    [44, -20],
    [-42, -2],
  ]) {
    const tr = tree(1, [0x4f8f54, 0x67a85c, 0x3b7a49], treeRng);
    put(p, tr, tx, 0, tz, 4.6);
  }
  for (const [id, s] of Object.entries(citySites)) {
    const mk = siteMarker(new T.Color(s.color).getHex());
    put(fx, mk, s.x, 0, s.z, 1);
  }

  // 17. Roaming NPC Citizen Frogs (makes the city feel alive like Sims!)
  const strolls = [
    [
      [-18, 16],
      [18, 16],
    ],
    [
      [-18, -16],
      [18, -16],
    ],
    [
      [-26, 20],
      [-26, -20],
    ],
    [
      [22, 18],
      [22, -18],
    ],
    [
      [-6, 36],
      [-6, -22],
    ],
    [
      [6, -22],
      [6, 36],
    ],
  ];
  strolls.forEach(([a, b], i) => {
    const f = frog(i % 4, i % 2 ? 'merchant' : 'scout');
    f.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    put(actors, f, a[0], 0, a[1], 1.05, 0);
    f.userData.base = 0;
    f.userData.phase = i * 1.3;
    layout.npcStrollers.push({ obj: f, a, b, speed: 0.14 + (i % 3) * 0.03, phase: i * 1.7 });
  });

  if (quality !== 'low') {
    p.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }
  return layout;
}

// ---------- ENTERABLE 3D HOME INTERIOR ("我的家") ----------
export function homeInterior(state) {
  const houseCfg = HOUSES[state.city?.house] || HOUSES.studio;
  const W = houseCfg.roomW;
  const D = houseCfg.roomD;
  const H = 4.6;
  const p = group(),
    fx = group(),
    actors = group();
  const blocks = [];
  const bounds = { minX: -W / 2 + 0.9, maxX: W / 2 - 0.9, minZ: -D / 2 + 0.9, maxZ: D / 2 - 0.7 };
  const layout = { area: 'home', bounds, sites: homeSites, blocks, p, fx, actors, npcStrollers: [] };

  // Hardwood floor
  const floor = new T.Mesh(new T.PlaneGeometry(W, D), flatMat(houseCfg.floorCol, 0.72));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  p.add(floor);
  // Subtle hardwood plank strips
  for (let z = -D / 2 + 0.6; z < D / 2; z += 1.2) {
    box(p, 0, 0.006, z, W - 0.2, 0.01, 0.04, 0x6b4c32);
  }

  // Back, Left, Right walls (South side open for clean unobstructed 3rd-person camera!)
  box(p, 0, H / 2, -D / 2, W + 0.4, H, 0.35, houseCfg.wallCol);
  box(p, -W / 2, H / 2, 0, 0.35, H, D, houseCfg.wallCol);
  box(p, W / 2, H / 2, 0, 0.35, H, D, houseCfg.wallCol);
  // Baseboards
  box(p, 0, 0.14, -D / 2 + 0.2, W, 0.28, 0.08, 0x855c3c);
  // Panoramic sunlit window on back wall
  const win = new T.Mesh(new T.PlaneGeometry(4.4, 2.2), glowMat(0xbae6fd, 0.85));
  win.position.set(0, 2.55, -D / 2 + 0.2);
  p.add(win);
  box(p, 0, 1.42, -D / 2 + 0.22, 4.6, 0.14, 0.14, 0xffffff);
  box(p, 0, 3.68, -D / 2 + 0.22, 4.6, 0.14, 0.14, 0xffffff);

  // Welcome Mat at exit door (0, 3.8)
  box(p, 0, 0.03, 3.8, 2.0, 0.05, 1.1, 0x0ea5e9);

  const owned = new Set(state.city?.furniture || []);

  // 1. Bed (bed2 upgrades bed1 visually!)
  if (owned.has('bed2') || owned.has('bed1')) {
    const lux = owned.has('bed2');
    const bx = -3.4,
      bz = -2.5;
    box(p, bx, 0.32, bz, lux ? 2.6 : 1.7, 0.55, 2.4, lux ? 0x7c2d12 : 0x92663c);
    box(p, bx, 0.68, bz, lux ? 2.45 : 1.55, 0.26, 2.25, 0xfefce8);
    box(p, bx, 0.78, bz + 0.35, lux ? 2.42 : 1.52, 0.14, 1.4, lux ? 0x6366f1 : 0x34d399);
    box(p, bx - (lux ? 0.5 : 0), 0.9, bz - 0.72, 0.72, 0.2, 0.45, 0xffffff);
    if (lux) box(p, bx + 0.5, 0.9, bz - 0.72, 0.72, 0.2, 0.45, 0xffffff);
    box(p, bx, 1.0, bz - 1.18, lux ? 2.65 : 1.75, 1.1, 0.16, lux ? 0x7c2d12 : 0x92663c);
    blocks.push({ x: bx, z: bz, rx: lux ? 1.3 : 0.9, rz: 1.25, h: 1.4 });
  }

  // 2. Gaming Desk + Custom Built PC Tower & Glowing RGB Monitor!
  if (owned.has('desk')) {
    const dx = 3.2,
      dz = -2.8;
    box(p, dx, 0.92, dz, 2.4, 0.12, 1.15, 0x1e293b);
    for (const lx of [-1.05, 1.05]) for (const lz of [-0.45, 0.45]) box(p, dx + lx, 0.46, dz + lz, 0.1, 0.92, 0.1, 0x475569);
    // Gaming chair
    box(p, dx, 0.52, dz + 0.95, 0.72, 0.12, 0.7, 0xef4444);
    box(p, dx, 1.02, dz + 1.25, 0.68, 0.95, 0.14, 0x1e293b);
    // Render the player's ACTUAL PC build on the desk!
    const pc = state.city?.myPc;
    if (pc?.case) {
      const booted = Boolean(pc.booted);
      // PC Tower
      box(p, dx + 0.78, 1.36, dz - 0.1, 0.42, 0.76, 0.68, 0x0f172a);
      if (booted) {
        const rgb = new T.Mesh(new T.BoxGeometry(0.44, 0.58, 0.08), glowMat(0x38bdf8, 1.5));
        rgb.position.set(dx + 0.78, 1.36, dz + 0.25);
        p.add(rgb);
      }
      // Monitor & keyboard
      box(p, dx - 0.22, 1.48, dz - 0.28, 1.25, 0.72, 0.09, 0x0f172a);
      const scr = new T.Mesh(
        new T.PlaneGeometry(1.14, 0.62),
        glowMat(booted ? 0x60a5fa : 0x1e293b, booted ? 1.1 : 0.1),
      );
      scr.position.set(dx - 0.22, 1.48, dz - 0.22);
      p.add(scr);
      box(p, dx - 0.22, 1.02, dz + 0.22, 0.78, 0.06, 0.28, booted ? 0xc084fc : 0x334155);
    }
    blocks.push({ x: dx, z: dz, rx: 1.25, rz: 0.75, h: 1.8 });
  }

  // 3. Rug
  if (owned.has('rug')) {
    box(p, -0.2, 0.025, -0.8, 4.2, 0.04, 2.8, 0xfef08a);
    box(p, -0.2, 0.032, -0.8, 3.6, 0.04, 2.2, 0xf97316);
  }

  // 4. Sofa
  if (owned.has('sofa')) {
    box(p, -0.2, 0.36, 1.0, 3.2, 0.55, 1.1, 0xfef9c3);
    box(p, -0.2, 0.78, 1.42, 3.2, 0.75, 0.28, 0xfde68a);
    box(p, -1.68, 0.58, 1.0, 0.32, 0.65, 1.1, 0xfde68a);
    box(p, 1.28, 0.58, 1.0, 0.32, 0.65, 1.1, 0xfde68a);
    blocks.push({ x: -0.2, z: 1.0, rx: 1.65, rz: 0.6, h: 1.1 });
  }

  // 5. 75" Cinema TV
  if (owned.has('tv')) {
    box(p, -0.2, 0.36, -D / 2 + 0.55, 2.8, 0.65, 0.65, 0x475569);
    box(p, -0.2, 1.45, -D / 2 + 0.35, 2.5, 1.35, 0.12, 0x0f172a);
    const tvScr = new T.Mesh(new T.PlaneGeometry(2.34, 1.2), glowMat(0x38bdf8, 0.9));
    tvScr.position.set(-0.2, 1.45, -D / 2 + 0.43);
    p.add(tvScr);
  }

  // 6. Aquarium (with swimming fish matching caught fish placed inside!)
  if (owned.has('aquarium')) {
    const ax = W / 2 - 1.2,
      az = 0.0;
    box(p, ax, 0.45, az, 1.1, 0.9, 2.4, 0x1e293b);
    const tank = new T.Mesh(
      new T.BoxGeometry(0.96, 1.1, 2.24),
      new T.MeshStandardMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.48, roughness: 0.1 }),
    );
    tank.position.set(ax, 1.45, az);
    p.add(tank);
    const fishIds = state.city?.aquarium?.length ? state.city.aquarium : ['carp', 'arowana'];
    fishIds.slice(0, 6).forEach((fid, idx) => {
      const col = new T.Color(FISH_MAP[fid]?.col || '#fb923c').getHex();
      const fm = new T.Mesh(new T.OctahedronGeometry(0.14, 0), glowMat(col, 1.0));
      fm.scale.set(0.65, 0.75, 1.7);
      fm.position.set(ax + (idx % 2 ? 0.15 : -0.15), 1.2 + (idx % 3) * 0.26, az - 0.6 + idx * 0.25);
      fm.userData.motion = 'beacon';
      fm.userData.baseY = fm.position.y;
      fx.add(fm);
    });
    blocks.push({ x: ax, z: az, rx: 0.65, rz: 1.3, h: 2.0 });
  }

  // 7. Plant, Lamp, Massage Chair, Plushie Display Shelf
  if (owned.has('plant')) {
    cyl(p, W / 2 - 1.2, 0.35, D / 2 - 1.4, 0.36, 0.28, 0.68, 0xc2613a, 10);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      mesh(p, new T.ConeGeometry(0.38, 1.1, 5), 0x16a34a, W / 2 - 1.2 + Math.cos(a) * 0.35, 1.15, D / 2 - 1.4 + Math.sin(a) * 0.35);
    }
  }
  if (owned.has('lamp')) {
    const lx = -W / 2 + 1.1,
      lz = 1.6;
    cyl(p, lx, 1.1, lz, 0.06, 0.14, 2.2, 0xfbbf24, 8);
    const shade = new T.Mesh(new T.ConeGeometry(0.45, 0.5, 10), glowMat(0xfef08a, 1.2));
    shade.position.set(lx, 2.25, lz);
    p.add(shade);
  }
  if (owned.has('massage')) {
    const mx = -W / 2 + 1.3,
      mz = -0.1;
    box(p, mx, 0.55, mz, 1.1, 0.85, 1.5, 0x334155);
    box(p, mx - 0.2, 1.15, mz - 0.4, 1.0, 0.9, 0.45, 0x6366f1);
    blocks.push({ x: mx, z: mz, rx: 0.65, rz: 0.85, h: 1.5 });
  }
  if (owned.has('plushShelf')) {
    const sx = 1.6,
      sz = -D / 2 + 0.55;
    box(p, sx, 1.05, sz, 1.6, 2.1, 0.55, 0x92400e);
    (state.city?.plushies || []).slice(0, 6).forEach((pid, idx) => {
      const col = new T.Color(PLUSHIE_MAP[pid]?.col || '#f472b6').getHex();
      mesh(p, new T.SphereGeometry(0.18, 8, 8), col, sx - 0.45 + (idx % 3) * 0.45, 0.85 + Math.floor(idx / 3) * 0.72, sz + 0.15);
    });
  }

  for (const [id, s] of Object.entries(homeSites)) {
    const mk = siteMarker(new T.Color(s.color).getHex());
    put(fx, mk, s.x, 0, s.z, 0.78);
  }
  return layout;
}
