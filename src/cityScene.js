import { T, group, mesh, box, cyl, pole, put, frog, glowMat, lamp, bricks } from './objects.js';
import { signboard, siteMarker, tree } from './scenery.js';
import { CITY, citySites, interiorSites } from './terrain.js';
import { HOUSES, FISH_MAP, PLUSHIE_MAP } from './cityRules.js';
import { pcPart3D, pcWorkbench3D, furniture3D, fish3D, food3D, plushie3D, med3D, scooter3D } from './cityModels.js';

function flatMat(color, roughness = 0.82, metalness = 0.05) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });
}

function bulletTrain(scale = 1) {
  const g = group();
  box(g, 0, 1.35, 0, 2.3, 1.95, 11.2, 0xf2f6fa);
  box(g, 0, 1.15, 0, 2.38, 0.28, 11.3, 0x0ea5e9);
  box(g, 0, 0.35, 0, 2.1, 0.5, 10.6, 0x334155);
  for (const dir of [-1, 1]) {
    const nose = mesh(g, new T.ConeGeometry(1.18, 3.2, 8), 0xf2f6fa, 0, 1.15, dir * 7.1, 1.0, 1.0, 1.0);
    nose.rotation.x = (dir * Math.PI) / 2;
    nose.scale.set(0.96, 1.0, 0.82);
    box(g, 0, 1.55, dir * 6.0, 1.65, 0.56, 1.15, 0x1e293b);
    const hl = new T.Mesh(new T.BoxGeometry(1.3, 0.22, 0.14), glowMat(0xfff3b0, 1.8));
    hl.position.set(0, 0.82, dir * 7.6);
    g.add(hl);
  }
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

export function railStationModel(built = false, pct = 0) {
  const g = group();
  box(g, 0, 0.14, -4.5, 7.6, 0.28, 16, 0x64748b);
  for (const x of [-1.3, 1.3]) box(g, x, 0.34, -4.5, 0.14, 0.16, 16.5, 0xcbd5e1);
  for (let z = -11.5; z <= 2.5; z += 1.4) box(g, 0, 0.28, z, 3.3, 0.1, 0.34, 0x785a3d);

  if (!built) {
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
    put(g, signboard(['北站 · 城市高铁', 'Lv.35 + 1亿建成']), 3.6, 0, 1.8, 1.15, -0.2);
    return g;
  }

  box(g, -4.2, 0.55, -3.5, 3.8, 1.1, 13.5, 0xe2e8f0);
  box(g, -2.35, 1.12, -3.5, 0.24, 0.08, 13.5, 0xfacc15);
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
  const arch = new T.Mesh(new T.BoxGeometry(8.8, 0.55, 0.45), glowMat(0x38bdf8, 1.35));
  arch.position.set(-0.6, 5.9, 3.0);
  g.add(arch);
  put(g, signboard(['蛙境高铁北站', '直达 · 蛙境大都会']), 4.2, 0, 2.2, 1.2, -0.25);
  put(g, bulletTrain(0.86), 0.1, 0.36, -4.8, 1, 0);
  return g;
}

function buildingBox(parent, blocks, x, z, w, h, d, bodyCol, roofCol, accentCol, enterGlow = false) {
  const g = group();
  box(g, 0, h / 2, 0, w, h, d, bodyCol);
  box(g, 0, h + 0.28, 0, w + 0.6, 0.56, d + 0.6, roofCol);
  if (accentCol) {
    box(g, 0, h - 0.6, d / 2 + 0.1, w * 0.92, 0.75, 0.2, accentCol);
    // Welcoming illuminated doorway!
    const door = new T.Mesh(
      new T.BoxGeometry(Math.min(3.6, w * 0.36), 3.2, 0.24),
      enterGlow ? glowMat(0xbae6fd, 0.95) : flatMat(0x1e293b, 0.6),
    );
    door.position.set(0, 1.6, d / 2 + 0.1);
    g.add(door);
    if (enterGlow) {
      box(g, 0, 3.45, d / 2 + 0.55, Math.min(4.8, w * 0.48), 0.24, 1.1, accentCol);
    }
  }
  const winMat = glowMat(0xfff4c2, 0.68);
  const cols = Math.max(2, Math.floor(w / 2.5));
  const rows = Math.max(1, Math.floor((h - 3.6) / 2.6));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = -w * 0.38 + (cols > 1 ? (c / (cols - 1)) * w * 0.76 : 0);
      const wy = 4.2 + r * 2.5;
      const wm = new T.Mesh(new T.BoxGeometry(1.15, 1.35, 0.14), winMat);
      wm.position.set(wx, wy, d / 2 + 0.05);
      g.add(wm);
    }
  }
  put(parent, g, x, 0, z);
  blocks.push({ x, z, rx: w * 0.51, rz: d * 0.51, h });
  return g;
}

function parkedCar(parent, x, z, yaw, col) {
  const g = group();
  box(g, 0, 0.56, 0, 2.0, 0.68, 4.1, col);
  box(g, 0, 1.12, -0.2, 1.75, 0.56, 2.1, 0xe2e8f0);
  for (const wx of [-0.96, 0.96]) for (const wz of [-1.25, 1.25]) cyl(g, wx, 0.28, wz, 0.28, 0.28, 0.24, 0x1e293b, 10).rotation.z = Math.PI / 2;
  put(parent, g, x, 0, z, 1, yaw);
}

// ---------- EXPANSIVE 240m × 220m 3D METROPOLIS ("蛙境大都会") ----------
export function cityField(quality = 'high', state = null) {
  const p = group(),
    fx = group(),
    actors = group();
  const blocks = [];
  const layout = {
    area: 'city',
    bounds: CITY,
    sites: citySites,
    blocks,
    p,
    fx,
    actors,
    npcStrollers: [],
    ferrisWheel: null,
    ferrisGondolas: [],
    poolCheckpoints: [],
  };

  // 1. Huge paved urban baseplate
  const groundPlane = new T.Mesh(new T.PlaneGeometry(310, 290), flatMat(0xd3d8ce, 0.92, 0.02));
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.receiveShadow = true;
  p.add(groundPlane);

  // Landscaped Parks & Greenbelts
  for (const [gx, gz, gw, gd] of [
    [-20, -34, 28, 22],
    [18, -42, 26, 24],
    [-80, 40, 34, 34],
    [70, 82, 32, 24],
    [-76, -78, 38, 28],
    [0, -90, 74, 18],
    [-26, 76, 22, 18],
  ]) {
    const gm = new T.Mesh(new T.PlaneGeometry(gw, gd), flatMat(0x6da55a, 0.94));
    gm.rotation.x = -Math.PI / 2;
    gm.position.set(gx, 0.015, gz);
    gm.receiveShadow = true;
    p.add(gm);
  }

  // 2. Wide Metropolis Boulevard Network + Crosswalks + Urban Canal & Bridges!
  const roadMat = flatMat(0x3f4754, 0.88);
  const stripeMat = flatMat(0xf8fafc, 0.72);
  const addRoad = (x, z, w, d) => {
    const r = new T.Mesh(new T.PlaneGeometry(w, d), roadMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, 0.025, z);
    r.receiveShadow = true;
    p.add(r);
  };
  addRoad(0, 4, 11.2, 182); // Central Grand N-S Boulevard
  addRoad(-8, 56, 186, 9.6); // South Logistics Ave
  addRoad(-8, 16, 194, 9.6); // Commercial Promenade
  addRoad(-8, -16, 194, 9.6); // Midtown Finance Ave
  addRoad(-8, -52, 186, 9.6); // North Uptown Blvd
  addRoad(-58, 0, 9.6, 172); // West Civic & Carnival Ave
  addRoad(48, 0, 9.6, 172); // East Tech & Waterfront Ave

  // Urban Scenic Canal along z = 40 with 3 broad bridges!
  const canalWater = new T.Mesh(
    new T.PlaneGeometry(212, 6.2),
    new T.MeshStandardMaterial({ color: 0x229db5, roughness: 0.22, metalness: 0.14 }),
  );
  canalWater.rotation.x = -Math.PI / 2;
  canalWater.position.set(-10, -0.06, 40);
  p.add(canalWater);
  for (const bx of [-58, 0, 48]) {
    box(p, bx, 0.06, 40, 12.6, 0.18, 8.2, 0xcbd5e1);
    for (const sx of [-6.0, 6.0]) box(p, bx + sx, 0.55, 40, 0.35, 0.85, 8.2, 0x94a3b8);
  }

  // Dashed road markings & crosswalks
  for (let z = -80; z <= 82; z += 5.5) {
    const dash = new T.Mesh(new T.PlaneGeometry(0.28, 2.4), stripeMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.032, z);
    p.add(dash);
  }
  for (const cz of [23, 9, -9, -23, -45, -59, 49, 63]) {
    for (let sx = -4.2; sx <= 4.2; sx += 1.4) {
      const cw = new T.Mesh(new T.PlaneGeometry(0.8, 2.8), stripeMat);
      cw.rotation.x = -Math.PI / 2;
      cw.position.set(sx, 0.034, cz);
      p.add(cw);
    }
  }

  // 3. East Golden Sandy Beach + Shimmering Ocean Bay + Long Wooden Fishing Pier!
  const beach = new T.Mesh(new T.PlaneGeometry(14, 240), flatMat(0xe8d39c, 0.94));
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(93, 0.018, 0);
  p.add(beach);
  const bayWater = new T.Mesh(
    new T.PlaneGeometry(90, 270),
    new T.MeshStandardMaterial({ color: 0x169bb3, roughness: 0.22, metalness: 0.16 }),
  );
  bayWater.rotation.x = -Math.PI / 2;
  bayWater.position.set(142, -0.4, 0);
  p.add(bayWater);
  // Long Wooden Ocean Fishing Pier at x = 90..114, z = 8
  box(p, 102, 0.1, 8, 24, 0.32, 7.6, 0xa16b41);
  for (let px = 92; px <= 112; px += 4.5) {
    for (const pz of [4.6, 11.4]) cyl(p, px, -0.35, pz, 0.22, 0.22, 1.8, 0x6b4423, 8);
  }
  box(p, 104, 0.55, 5.2, 1.2, 0.75, 0.85, 0x0ea5e9);
  put(p, signboard(['星湾海滨钓台', '站在码头实景甩竿']), 92, 0, 3.6, 1.05, -0.28);
  blocks.push({ x: 117, z: 0, rx: 3.5, rz: 115, h: 4 });

  // 4. Central Clocktower & Fountain Plaza (0, 0)
  cyl(p, 0, 0.38, 0, 5.2, 5.8, 0.76, 0xe2e8f0, 22);
  cyl(p, 0, 0.64, 0, 4.5, 4.5, 0.26, 0x38bdf8, 22);
  cyl(p, 0, 2.4, 0, 0.75, 1.15, 3.6, 0xf1f5f9, 12);
  const spray = new T.Mesh(new T.ConeGeometry(1.5, 2.0, 12), glowMat(0x7dd3fc, 1.15));
  spray.position.set(0, 4.6, 0);
  spray.rotation.x = Math.PI;
  spray.userData.motion = 'pulseRing';
  fx.add(spray);
  blocks.push({ x: 0, z: 0, rx: 5.5, rz: 5.5, h: 4.5 });

  // 5. SOUTH: Grand High-Speed Rail Terminal (station at 0, 88)
  put(p, railStationModel(true, 1), 3.0, 0, 96.5, 1.35, Math.PI / 2);
  blocks.push({ x: 0, z: 96.5, rx: 18, rz: 4.0, h: 7.5 });

  // 6. Express Delivery Scooter Hub (delivery at -42, 60)
  buildingBox(p, blocks, -42, 68, 12.5, 6.2, 7.6, 0xfef08a, 0xea580c, 0xf97316, false);
  for (const sx of [-37, -34, -31]) put(p, scooter3D(true), sx, 0, 62.5, 1.1, 0.3);
  put(p, signboard(['极速外卖驿站', '接单骑电驴狂飙']), -35.5, 0, 61.2, 1.05, -0.2);

  // 7. ENTERABLE: Boba Milk Tea Cafe (tea at -34, 24 -> storefront at -34, 30)
  const teaB = buildingBox(p, blocks, -34, 31, 11.5, 6.2, 7.4, 0xfce7f3, 0xf472b6, 0xec4899, true);
  put(teaB, food3D('boba'), 0, 6.5, 0, 2.8);
  put(p, signboard(['啵啵奶茶店', '走入3D吧台做奶茶']), -27.5, 0, 26.8, 0.95, -0.25);

  // 8. Bustling Open-Air Food & Fish Market Plaza (market at 30, 24)
  for (const [mx, mz, col] of [
    [22, 31, 0xef4444],
    [28, 31, 0xf59e0b],
    [34, 31, 0x10b981],
    [40, 31, 0x38bdf8],
  ]) {
    const t = group();
    box(t, 0, 1.0, 0, 4.2, 1.1, 2.2, 0x92400e);
    for (const cx of [-1.9, 1.9]) for (const cz of [-0.9, 0.9]) cyl(t, cx, 1.8, cz, 0.09, 0.09, 3.2, 0x78350f, 6);
    box(t, 0, 3.5, 0, 4.8, 0.42, 2.8, col);
    box(t, 0, 3.74, 0, 4.6, 0.14, 0.7, 0xfffbeb);
    put(p, t, mx, 0, mz);
  }
  blocks.push({ x: 31, z: 31, rx: 11.5, rz: 1.8, h: 4.0 });
  put(p, signboard(['烟火露天集市', '美食烤串 · 收购鲜鱼']), 30, 0, 27.2, 1.05, 0);

  // 9. Spacious City Construction Yard (brickPile at 40,58; brickWall at 64,58)
  put(p, bricks(), 39.2, 0, 62.5, 2.6);
  put(p, bricks(), 41.8, 0, 62.8, 2.3, 0.4);
  blocks.push({ x: 40.5, z: 62.6, rx: 2.5, rz: 1.5, h: 1.6 });
  // Dynamic Growing 3D Brick Wall!
  const laid = state?.city?.brick?.laid || 0;
  const extraRows = Math.min(8, Math.floor(laid));
  const wallH = 2.4 + extraRows * 0.42;
  box(p, 65, wallH / 2, 62.5, 8.2, wallH, 0.9, 0xc2613a);
  for (let r = 0; r < extraRows; r++) {
    box(p, 65 + (r % 2 ? 0.3 : -0.3), 2.5 + r * 0.42, 62.5, 7.6, 0.34, 0.96, r % 2 ? 0xd97746 : 0xb85630);
  }
  box(p, 55, 9.5, 71, 1.4, 19.0, 1.4, 0xfacc15);
  box(p, 61, 18.5, 71, 18.0, 1.1, 1.1, 0xfacc15);
  blocks.push({ x: 65, z: 62.5, rx: 4.2, rz: 1.0, h: wallH + 1 });
  blocks.push({ x: 55, z: 71, rx: 1.6, rz: 1.6, h: 19 });

  // 10. ENTERABLE: Frog Financial Bank (bank at -56, -8 -> grand building at -70, -8)
  const bankB = buildingBox(p, blocks, -71, -8, 12.5, 11.5, 11.0, 0xf1f5f9, 0x334155, 0xfacc15, true);
  for (const cz of [-3.8, -1.3, 1.3, 3.8]) cyl(bankB, 6.4, 4.4, cz, 0.42, 0.46, 8.8, 0xe2e8f0, 10);
  const coinSign = new T.Mesh(new T.CylinderGeometry(1.8, 1.8, 0.42, 18), glowMat(0xfacc15, 1.0));
  coinSign.rotation.z = Math.PI / 2;
  coinSign.position.set(-64.5, 13.0, -8);
  coinSign.userData.motion = 'spinY';
  fx.add(coinSign);

  // 11. ENTERABLE: Civic Center Hospital (hospital at -56, -52 -> building at -71, -56)
  const hospB = buildingBox(p, blocks, -71, -58, 13.5, 12.0, 10.8, 0xf8fafc, 0xdbeafe, 0xef4444, true);
  const crossMat = glowMat(0xef4444, 1.15);
  const c1 = new T.Mesh(new T.BoxGeometry(3.2, 0.9, 0.25), crossMat);
  const c2 = new T.Mesh(new T.BoxGeometry(0.9, 3.2, 0.25), crossMat);
  c1.position.set(0, 9.2, 5.55);
  c2.position.set(0, 9.2, 5.55);
  hospB.add(c1, c2);

  // 12. ENTERABLE: Star Bay Gardens & My Home (realty at 0, -66 -> luxury tower at 0, -78)
  const resB = buildingBox(p, blocks, 0, -79, 17.0, 16.5, 11.0, 0xfef3c7, 0x10b981, 0x34d399, true);
  box(resB, 0, 17.5, 0, 11.0, 1.8, 7.6, 0xd1fae5);
  put(p, signboard(['星湾花园 · 我的家', '买房装潢 · 走入3D新家']), 9.2, 0, -70.5, 1.15, -0.25);

  // 13. ENTERABLE: Geek Tech & PC Building Mall (pcshop at 44, -22 -> neon tower at 60, -22)
  const pcB = buildingBox(p, blocks, 61, -22, 13.5, 10.5, 11.2, 0x1e1b4b, 0x6366f1, 0x38bdf8, true);
  const monGlow = new T.Mesh(new T.BoxGeometry(0.32, 3.6, 5.8), glowMat(0x38bdf8, 1.35));
  monGlow.position.set(-6.9, 6.8, 0);
  pcB.add(monGlow);

  // 14. HUGE OLYMPIC SWIMMING POOL (pool at 76,-52 -> basin x:62.5..93.5, z:-75.5..-58.5)
  box(p, 78, 0.1, -58.0, 32.8, 0.28, 1.1, 0xe2e8f0);
  box(p, 78, 0.1, -76.0, 32.8, 0.28, 1.1, 0xe2e8f0);
  box(p, 62.0, 0.1, -67.0, 1.1, 0.28, 19.0, 0xe2e8f0);
  box(p, 94.0, 0.1, -67.0, 1.1, 0.28, 19.0, 0xe2e8f0);
  const poolFloor = new T.Mesh(new T.PlaneGeometry(31, 17), flatMat(0x0891b2, 0.35));
  poolFloor.rotation.x = -Math.PI / 2;
  poolFloor.position.set(78, -0.62, -67);
  p.add(poolFloor);
  const poolWater = new T.Mesh(
    new T.PlaneGeometry(31, 17),
    new T.MeshStandardMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.62, roughness: 0.12 }),
  );
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(78, -0.05, -67);
  p.add(poolWater);
  for (const lz of [-62.5, -67.0, -71.5]) box(p, 78, -0.02, lz, 30.2, 0.08, 0.1, 0xfef08a);
  // 4 Real 3D Swim Course Checkpoint Rings floating on the water!
  const cpCoords = [
    [68, -62],
    [88, -62],
    [88, -72],
    [68, -72],
  ];
  cpCoords.forEach(([cx, cz], idx) => {
    const ring = new T.Mesh(new T.TorusGeometry(1.5, 0.14, 8, 20), glowMat(idx === 0 ? 0xfacc15 : 0x38bdf8, 1.4));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, 0.15, cz);
    ring.visible = false;
    fx.add(ring);
    layout.poolCheckpoints.push({ x: cx, z: cz, mesh: ring });
  });
  for (const [ux, uz, col] of [
    [58, -62, 0xf43f5e],
    [58, -72, 0xf59e0b],
    [97, -64, 0x38bdf8],
    [97, -72, 0x4ade80],
  ]) {
    cyl(p, ux, 1.4, uz, 0.09, 0.09, 2.8, 0x64748b, 6);
    mesh(p, new T.ConeGeometry(2.1, 0.85, 8), col, ux, 2.95, uz);
  }
  put(p, signboard(['蓝湾奥林匹克泳池', '直接跳进水里畅游赛道!']), 68, 0, -54.5, 1.1, 0.15);

  // 15. WEST CARNIVAL: Giant Rideable 3D Ferris Wheel (-98, -28) + Enterable 3D Arcade Hall (-95, 8)!
  const wheelRoot = group();
  put(fx, wheelRoot, -98, 14.0, -28);
  wheelRoot.userData.motion = 'ferris';
  layout.ferrisWheel = wheelRoot;
  const R = 11.2;
  const rim = new T.Mesh(new T.TorusGeometry(R, 0.34, 10, 32), glowMat(0xf472b6, 1.15));
  wheelRoot.add(rim);
  const rim2 = new T.Mesh(new T.TorusGeometry(R - 1.4, 0.16, 8, 28), glowMat(0x38bdf8, 0.9));
  wheelRoot.add(rim2);
  const gondolaCols = [0xfef08a, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfb923c, 0xc084fc];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    pole(wheelRoot, [0, 0, 0], [Math.cos(a) * R, Math.sin(a) * R, 0], 0.12, 0xe2e8f0);
    const cabin = group();
    cabin.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
    // Open-sided viewing gondola so you can see your frog riding inside!
    box(cabin, 0, -0.75, 0, 1.8, 0.25, 1.8, gondolaCols[i % gondolaCols.length]);
    box(cabin, 0, 0.95, 0, 1.9, 0.22, 1.9, gondolaCols[i % gondolaCols.length]);
    for (const cx of [-0.82, 0.82]) for (const cz of [-0.82, 0.82]) cyl(cabin, cx, 0.1, cz, 0.06, 0.06, 1.6, 0xf8fafc, 6);
    wheelRoot.add(cabin);
    layout.ferrisGondolas.push(cabin);
  }
  // Support A-frame legs
  for (const [lx, lz] of [
    [-102, -24.5],
    [-94, -24.5],
    [-102, -31.5],
    [-94, -31.5],
  ])
    pole(p, [lx, 0, lz], [-98, 14.0, -28], 0.36, 0xf8fafc);
  blocks.push({ x: -98, z: -28, rx: 5.2, rz: 5.2, h: 24 });
  put(p, signboard(['星光摩天轮', '真实登舱升空25米!']), -86, 0, -23.5, 1.1, 0.3);

  // ENTERABLE: Starlight Indoor Arcade Hall (arcade at -82, 4 -> colorful neon hall at -96, 6)
  buildingBox(p, blocks, -97, 6, 14.0, 8.2, 11.0, 0x312e81, 0xe879f9, 0xf472b6, true);
  put(p, signboard(['星光室内电玩城', '走入3D抓娃娃/打气球']), -86.5, 0, 9.5, 1.05, 0.2);

  // 16. Background Metropolis Skyline Towers (gives massive big-city scale!)
  const skyline = [
    [-96, -86, 16, 28, 14, 0x475569, 0x38bdf8],
    [-40, -92, 15, 34, 14, 0x334155, 0x6366f1],
    [36, -92, 16, 30, 14, 0x475569, 0x2dd4bf],
    [-106, 56, 14, 24, 14, 0x64748b, 0xf59e0b],
    [-106, 84, 16, 20, 14, 0x475569, 0xf472b6],
    [84, 88, 15, 22, 14, 0x334155, 0x38bdf8],
  ];
  for (const [sx, sz, sw, sh, sd, bcol, acol] of skyline) {
    buildingBox(p, blocks, sx, sz, sw, sh, sd, bcol, 0x1e293b, acol, false);
  }

  // Parked cars along boulevards, streetlamps, and lush boulevard trees
  parkedCar(p, -8.5, 48, 0, 0xef4444);
  parkedCar(p, 8.5, 28, Math.PI, 0x38bdf8);
  parkedCar(p, -8.5, -28, 0, 0xfacc15);
  parkedCar(p, 38, -44, Math.PI / 2, 0x10b981);
  parkedCar(p, -44, 6, Math.PI / 2, 0xc084fc);

  for (const [lx, lz] of [
    [-8, 72],
    [8, 72],
    [-8, 30],
    [8, 30],
    [-8, -28],
    [8, -28],
    [-48, 22],
    [38, 22],
    [-48, -22],
    [38, -22],
    [86, -12],
    [86, 24],
  ]) {
    const l = group();
    lamp(l, 0, 0, 0);
    put(p, l, lx, 0, lz, 1.45);
  }
  const treeRng = () => 0.42;
  for (const [tx, tz] of [
    [-16, 72],
    [16, 72],
    [-22, -32],
    [22, -32],
    [-76, 32],
    [-76, 52],
    [76, 32],
    [84, -36],
    [-42, -72],
    [42, -72],
    [-16, -42],
    [16, -42],
  ]) {
    put(p, tree(1, [0x4f8f54, 0x67a85c, 0x3b7a49], treeRng), tx, 0, tz, 5.2);
  }

  for (const [id, s] of Object.entries(citySites)) {
    const mk = siteMarker(new T.Color(s.color).getHex());
    put(fx, mk, s.x, 0, s.z, 1.15);
  }

  // 17. Roaming NPC Citizen Frogs across all 5 districts!
  const strolls = [
    [[-34, 18], [34, 18]],
    [[-34, -18], [34, -18]],
    [[-56, 54], [-56, -44]],
    [[46, 50], [46, -44]],
    [[-8, 78], [-8, -56]],
    [[8, -56], [8, 78]],
    [[-82, 18], [-82, -24]],
    [[84, 30], [84, -38]],
    [[-40, 56], [30, 56]],
    [[-40, -52], [40, -52]],
  ];
  strolls.forEach(([a, b], i) => {
    const f = frog(i % 4, i % 2 ? 'merchant' : 'scout');
    f.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    put(actors, f, a[0], 0, a[1], 1.08, 0);
    f.userData.base = 0;
    f.userData.phase = i * 1.3;
    layout.npcStrollers.push({ obj: f, a, b, speed: 0.08 + (i % 3) * 0.02, phase: i * 1.5 });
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

// ---------- 6 COMPLETE ENTERABLE 3D BUILDING INTERIORS! ----------
function roomShell(p, W, D, H, floorCol, wallCol, winCol = 0xbae6fd) {
  const floor = new T.Mesh(new T.PlaneGeometry(W, D), flatMat(floorCol, 0.72));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  p.add(floor);
  // Back, Left, Right walls (south camera-side open so 3rd-person camera never clips!)
  box(p, 0, H / 2, -D / 2, W + 0.4, H, 0.35, wallCol);
  box(p, -W / 2, H / 2, 0, 0.35, H, D, wallCol);
  box(p, W / 2, H / 2, 0, 0.35, H, D, wallCol);
  // Warm window or accent screen on back wall
  const win = new T.Mesh(new T.PlaneGeometry(Math.min(6.0, W * 0.42), 2.3), glowMat(winCol, 0.85));
  win.position.set(0, 2.75, -D / 2 + 0.22);
  p.add(win);
}

export function interiorScene(id, state) {
  if (id === 'home') return homeInterior(state);

  const p = group(),
    fx = group(),
    actors = group();
  const blocks = [];
  const W = 15,
    D = 13,
    H = 5.0;
  const bounds = { minX: -W / 2 + 0.9, maxX: W / 2 - 0.9, minZ: -D / 2 + 0.9, maxZ: D / 2 - 0.8 };
  const sList = interiorSites[id] || interiorSites.tea;
  const layout = {
    area: 'interior',
    interiorId: id,
    bounds,
    sites: sList,
    blocks,
    p,
    fx,
    actors,
    npcStrollers: [],
  };

  // Exit doormat
  const ex = sList.intExit;
  if (ex) box(p, ex.x, 0.03, ex.z, 2.4, 0.05, 1.1, 0x0ea5e9);

  if (id === 'tea') {
    roomShell(p, W, D, H, 0xe8c7a3, 0xfce7f3, 0xfde68a);
    // Long wooden barista counter across the back!
    box(p, 0, 0.56, -2.8, 11.4, 1.12, 1.4, 0x92400e);
    box(p, 0, 1.15, -2.8, 11.6, 0.1, 1.55, 0xfffbeb);
    blocks.push({ x: 0, z: -2.8, rx: 5.8, rz: 0.85, h: 1.4 });
    // 1. Topping jars at (-4.2, -2.8)
    for (let i = 0; i < 4; i++) cyl(p, -5.0 + i * 0.52, 1.38, -2.8, 0.18, 0.18, 0.36, [0x3b1d12, 0xfef08a, 0xf59e0b, 0xc084fc][i], 10);
    // 2. Espresso/Tea Brewer machine at (-1.2, -2.8)
    box(p, -1.2, 1.65, -2.9, 1.4, 0.95, 0.78, 0xcbd5e1);
    box(p, -1.2, 1.55, -2.48, 1.0, 0.14, 0.15, 0x1e293b);
    // 3. Shaker machine at (1.8, -2.8)
    box(p, 1.8, 1.6, -2.9, 0.95, 0.86, 0.72, 0xf472b6);
    cyl(p, 1.8, 1.6, -2.55, 0.16, 0.14, 0.44, 0xe2e8f0, 10);
    // 4. Register + 3D Customer Frog waiting right at the pickup counter!
    box(p, 4.4, 1.42, -2.7, 0.75, 0.45, 0.55, 0x334155);
    put(p, food3D('boba'), 3.6, 1.2, -2.55, 0.55);
    const cust = put(actors, frog(3, 'scout'), 5.2, 0, -0.6, 1.1, -1.5);
    cust.userData.base = 0;
    cust.userData.phase = 0.7;
    // Cozy window seating booth
    cyl(p, -4.5, 0.45, 2.8, 0.72, 0.72, 0.85, 0xfffbeb, 12);
    put(p, food3D('boba'), -4.5, 0.88, 2.8, 0.52);
    blocks.push({ x: -4.5, z: 2.8, rx: 0.8, rz: 0.8, h: 1.0 });
  } else if (id === 'pcshop') {
    roomShell(p, W, D, H, 0x1e293b, 0x1e1b4b, 0x38bdf8);
    // CENTERPIECE: Live 3D PC Building Workbench right in the middle!
    const bench = pcWorkbench3D(state.city?.myPc || {});
    put(p, bench, 0, 0, -2.8, 1.25, 0);
    blocks.push({ x: 0, z: -2.8, rx: 2.1, rz: 1.25, h: 2.0 });
    layout.pcBenchAnchor = { x: 0, y: 1.45, z: -2.8 };
    // Left Wall: Glowing 3D Hardware Display Pedestals!
    const showcases = ['gpu_5090', 'mb_x870', 'cool_aio360', 'case_titan'];
    showcases.forEach((pid, i) => {
      const sx = -6.0,
        sz = -3.6 + i * 2.3;
      box(p, sx, 0.55, sz, 1.2, 1.1, 1.4, 0x0f172a);
      const item = pcPart3D(pid);
      put(fx, item, sx, 1.35, sz, 0.85);
      item.userData.motion = 'spinY';
    });
    blocks.push({ x: -6.0, z: -0.2, rx: 0.8, rz: 4.6, h: 2.2 });
    // Right Wall: Client Commission Desk + 3D Client Frog!
    box(p, 5.8, 0.55, -1.2, 1.4, 1.1, 3.6, 0x312e81);
    const cli = put(actors, frog(2, 'merchant'), 5.8, 0, -1.2, 1.1, -1.55);
    cli.userData.base = 0;
    cli.userData.phase = 1.2;
    blocks.push({ x: 5.8, z: -1.2, rx: 0.9, rz: 2.0, h: 1.6 });
  } else if (id === 'bank') {
    roomShell(p, W, D, H, 0xdbe2ea, 0xf1f5f9, 0xfef08a);
    // Marble pillars
    for (const px of [-5.8, 5.8]) for (const pz of [-4.2, 1.2]) cyl(p, px, 2.5, pz, 0.36, 0.42, 5.0, 0xe2e8f0, 12);
    // Left: 3D ATM Kiosks
    for (const az of [-2.4, -0.2]) {
      box(p, -5.6, 1.1, az, 0.9, 2.2, 1.1, 0x1e293b);
      const scr = new T.Mesh(new T.PlaneGeometry(0.66, 0.52), glowMat(0x38bdf8, 1.1));
      scr.rotation.y = Math.PI / 2;
      scr.position.set(-5.13, 1.42, az);
      p.add(scr);
    }
    blocks.push({ x: -5.6, z: -1.3, rx: 0.7, rz: 2.0, h: 2.3 });
    // Center: Glass Teller Counter + 3D Teller Frog
    box(p, 0, 0.6, -3.4, 6.2, 1.2, 1.2, 0x334155);
    const glass = new T.Mesh(new T.BoxGeometry(6.0, 1.1, 0.08), new T.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.35 }));
    glass.position.set(0, 1.75, -2.9);
    p.add(glass);
    const teller = put(actors, frog(1, 'merchant'), 0, 0, -4.4, 1.1, 0);
    teller.userData.base = 0;
    teller.userData.phase = 0.4;
    blocks.push({ x: 0, z: -3.4, rx: 3.2, rz: 0.9, h: 2.4 });
    // Right: Massive Spinning Golden Vault Door!
    box(p, 5.8, 1.8, -1.2, 1.2, 3.6, 3.6, 0x475569);
    const wheel = new T.Mesh(new T.TorusGeometry(1.05, 0.14, 8, 18), glowMat(0xfacc15, 1.0));
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(5.15, 1.8, -1.2);
    wheel.userData.motion = 'spinX';
    fx.add(wheel);
    blocks.push({ x: 5.8, z: -1.2, rx: 0.8, rz: 2.0, h: 3.6 });
  } else if (id === 'hospital') {
    roomShell(p, W, D, H, 0xe0f2fe, 0xf8fafc, 0x7dd3fc);
    // Left: 3D Holographic Laser Medical Scan Pod!
    cyl(p, -4.4, 0.15, -2.4, 1.55, 1.65, 0.3, 0x334155, 18);
    cyl(p, -4.4, 3.3, -2.4, 1.5, 1.4, 0.32, 0x334155, 18);
    const scanRing = new T.Mesh(new T.TorusGeometry(1.38, 0.08, 8, 24), glowMat(0x22d3ee, 1.5));
    scanRing.rotation.x = Math.PI / 2;
    scanRing.position.set(-4.4, 1.5, -2.4);
    fx.add(scanRing);
    layout.scanRing = scanRing;
    layout.scanPos = { x: -4.4, z: -2.4 };
    // Center: Therapy Bed + 3D Doctor Frog
    put(p, furniture3D('bed1'), 0.6, 0, -3.2, 1.45);
    blocks.push({ x: 0.6, z: -3.2, rx: 1.1, rz: 1.4, h: 1.2 });
    const doc = put(actors, frog(2, 'trainer'), -1.6, 0, -3.5, 1.1, 0.3);
    doc.userData.base = 0;
    doc.userData.phase = 0.5;
    // Right: Pharmacy Counter with 3D Medkits & Energy Drinks
    box(p, 5.4, 0.56, -1.2, 1.5, 1.12, 3.8, 0xef4444);
    put(p, med3D('medkit'), 5.2, 1.15, -2.0, 0.65);
    put(p, med3D('drink'), 5.2, 1.15, -0.4, 0.65);
    blocks.push({ x: 5.4, z: -1.2, rx: 0.9, rz: 2.1, h: 1.5 });
  } else if (id === 'arcade') {
    roomShell(p, W, D, H, 0x1e1b4b, 0x312e81, 0xf472b6);
    // Left: Row of 3D Glass Claw Machine Cabinets with real 3D plushies inside!
    const plushList = Object.keys(PLUSHIE_MAP);
    for (let i = 0; i < 3; i++) {
      const cx = -5.6 + i * 1.9,
        cz = -3.8;
      box(p, cx, 0.55, cz, 1.5, 1.1, 1.35, i % 2 ? 0xec4899 : 0x8b5cf6);
      const gl = new T.Mesh(new T.BoxGeometry(1.38, 1.2, 1.22), new T.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32 }));
      gl.position.set(cx, 1.7, cz);
      p.add(gl);
      box(p, cx, 2.4, cz, 1.54, 0.28, 1.4, 0xf472b6);
      put(p, plushie3D(plushList[i % plushList.length]), cx - 0.25, 1.12, cz, 0.45);
      put(p, plushie3D(plushList[(i + 3) % plushList.length]), cx + 0.25, 1.12, cz + 0.1, 0.45);
    }
    blocks.push({ x: -3.7, z: -3.8, rx: 3.1, rz: 0.85, h: 2.6 });
    // Right: 3D Balloon Shooting Range Booth with real floating 3D balloons!
    box(p, 4.0, 0.55, -3.5, 4.8, 1.1, 1.4, 0x4c1d95);
    const bCols = [0xef4444, 0xfacc15, 0x38bdf8, 0x4ade80, 0xf472b6];
    for (let i = 0; i < 5; i++) {
      const bm = mesh(fx, new T.SphereGeometry(0.32, 10, 8), bCols[i], 2.2 + i * 0.9, 2.2 + (i % 2) * 0.38, -4.4, 0.88, 1.12, 0.88);
      bm.userData.motion = 'beacon';
      bm.userData.baseY = bm.position.y;
    }
    blocks.push({ x: 4.0, z: -3.5, rx: 2.6, rz: 0.9, h: 1.5 });
    // Center: Prize Counter + Attendant Frog
    box(p, 0, 0.5, 1.4, 2.6, 1.0, 1.2, 0x6d28d9);
    put(p, plushie3D('plush_crown'), -0.6, 1.02, 1.4, 0.55);
    put(p, plushie3D('plush_dragon'), 0.6, 1.02, 1.4, 0.55);
    blocks.push({ x: 0, z: 1.4, rx: 1.4, rz: 0.7, h: 1.4 });
  }

  for (const [sid, s] of Object.entries(sList)) {
    const mk = siteMarker(new T.Color(s.color).getHex());
    put(fx, mk, s.x, 0, s.z, 0.78);
  }
  return layout;
}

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
  const layout = {
    area: 'interior',
    interiorId: 'home',
    bounds,
    sites: interiorSites.home,
    blocks,
    p,
    fx,
    actors,
    npcStrollers: [],
    bedPos: { x: -3.4, z: -2.5 },
  };

  roomShell(p, W, D, H, houseCfg.floorCol, houseCfg.wallCol, 0xbae6fd);
  for (let z = -D / 2 + 0.6; z < D / 2; z += 1.2) box(p, 0, 0.006, z, W - 0.2, 0.01, 0.04, 0x6b4c32);
  box(p, 0, 0.03, 3.8, 2.0, 0.05, 1.1, 0x0ea5e9);

  const owned = new Set(state.city?.furniture || []);

  if (owned.has('bed2') || owned.has('bed1')) {
    const lux = owned.has('bed2');
    put(p, furniture3D(lux ? 'bed2' : 'bed1'), -3.4, 0, -2.5, 1.75);
    blocks.push({ x: -3.4, z: -2.5, rx: lux ? 1.3 : 0.95, rz: 1.25, h: 1.4 });
  }

  if (owned.has('desk')) {
    const dx = 3.2,
      dz = -2.8;
    // Live 3D PC Workbench right on your Home Gaming Desk!
    const bench = pcWorkbench3D(state.city?.myPc || {});
    put(p, bench, dx, 0, dz, 0.88, 0);
    layout.pcBenchAnchor = { x: dx, y: 1.15, z: dz };
    blocks.push({ x: dx, z: dz, rx: 1.45, rz: 0.9, h: 1.8 });
  }

  if (owned.has('rug')) put(p, furniture3D('rug'), -0.2, 0, -0.8, 2.4);
  if (owned.has('sofa')) {
    put(p, furniture3D('sofa'), -0.2, 0, 1.0, 2.0);
    blocks.push({ x: -0.2, z: 1.0, rx: 1.55, rz: 0.72, h: 1.1 });
  }
  if (owned.has('tv')) put(p, furniture3D('tv'), -0.2, 0, -D / 2 + 0.55, 1.8);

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
      const fm = fish3D(fid);
      put(fx, fm, ax + (idx % 2 ? 0.12 : -0.12), 1.15 + (idx % 3) * 0.26, az - 0.6 + idx * 0.25, 0.24, Math.PI / 2);
      fm.userData.motion = 'beacon';
      fm.userData.baseY = fm.position.y;
    });
    blocks.push({ x: ax, z: az, rx: 0.65, rz: 1.3, h: 2.0 });
  }

  if (owned.has('plant')) put(p, furniture3D('plant'), W / 2 - 1.2, 0, D / 2 - 1.4, 1.45);
  if (owned.has('lamp')) put(p, furniture3D('lamp'), -W / 2 + 1.1, 0, 1.6, 1.5);
  if (owned.has('massage')) {
    put(p, furniture3D('massage'), -W / 2 + 1.3, 0, -0.1, 1.45);
    blocks.push({ x: -W / 2 + 1.3, z: -0.1, rx: 0.72, rz: 0.92, h: 1.5 });
  }
  if (owned.has('plushShelf')) {
    const sx = 1.6,
      sz = -D / 2 + 0.55;
    box(p, sx, 1.05, sz, 1.7, 2.1, 0.58, 0x92400e);
    (state.city?.plushies || []).slice(0, 6).forEach((pid, idx) => {
      put(p, plushie3D(pid), sx - 0.5 + (idx % 3) * 0.5, 0.65 + Math.floor(idx / 3) * 0.72, sz + 0.15, 0.34);
    });
  }

  for (const [sid, s] of Object.entries(interiorSites.home)) {
    const mk = siteMarker(new T.Color(s.color).getHex());
    put(fx, mk, s.x, 0, s.z, 0.78);
  }
  return layout;
}
