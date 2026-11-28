import { T, group, mesh, box, cyl, pole, glowMat, put, bricks } from './objects.js';
import { FISH_MAP, PLUSHIE_MAP, HOUSES } from './cityRules.js';

// ---------- 1. AUTHENTIC PC HARDWARE 3D MODELS (Thumbnails + Live 3D Workbench!) ----------
export function pcPart3D(partId) {
  const g = group();
  if (!partId) return g;

  // Cases
  if (partId.startsWith('case_')) {
    const col = partId === 'case_titan' ? 0x1e1b4b : partId === 'case_fish' ? 0x0f172a : 0x334155;
    const accent = partId === 'case_titan' ? 0xc084fc : partId === 'case_fish' ? 0x38bdf8 : 0x94a3b8;
    box(g, 0, 0.72, 0, 0.56, 1.38, 1.24, col);
    // Front RGB strip
    const strip = new T.Mesh(new T.BoxGeometry(0.42, 1.12, 0.06), glowMat(accent, 1.2));
    strip.position.set(0, 0.72, 0.63);
    g.add(strip);
    // Side tempered glass look
    const glass = new T.Mesh(
      new T.BoxGeometry(0.04, 1.1, 0.96),
      new T.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, roughness: 0.15 }),
    );
    glass.position.set(0.28, 0.72, 0);
    g.add(glass);
    return g;
  }

  // Motherboards
  if (partId.startsWith('mb_')) {
    const high = partId === 'mb_z790' || partId === 'mb_x870';
    const amd = partId === 'mb_b650' || partId === 'mb_x870';
    box(g, 0, 0.5, 0, 0.08, 0.96, 0.88, high ? 0x0f172a : 0x1e293b);
    // VRM heatsinks
    box(g, 0.05, 0.86, -0.05, 0.08, 0.14, 0.52, high ? 0x38bdf8 : 0x64748b);
    box(g, 0.05, 0.62, -0.34, 0.08, 0.42, 0.14, high ? 0x6366f1 : 0x64748b);
    // CPU socket square
    box(g, 0.055, 0.64, -0.08, 0.04, 0.24, 0.24, amd ? 0xf97316 : 0x38bdf8);
    // RAM slots
    for (let i = 0; i < 4; i++) box(g, 0.055, 0.64, 0.16 + i * 0.05, 0.04, 0.38, 0.025, 0x94a3b8);
    // PCIe GPU slot
    box(g, 0.06, 0.32, -0.04, 0.05, 0.05, 0.54, 0xe2e8f0);
    return g;
  }

  // CPUs
  if (partId.startsWith('cpu_')) {
    const amd = partId.startsWith('cpu_r');
    box(g, 0, 0.45, 0, 0.66, 0.1, 0.66, amd ? 0x059669 : 0x0284c7);
    box(g, 0, 0.53, 0, 0.52, 0.08, 0.52, 0xdbeafe);
    const badge = new T.Mesh(new T.BoxGeometry(0.28, 0.02, 0.28), glowMat(amd ? 0xf97316 : 0x38bdf8, 1.0));
    badge.position.set(0, 0.58, 0);
    g.add(badge);
    return g;
  }

  // Coolers
  if (partId.startsWith('cool_')) {
    if (partId === 'cool_aio360') {
      // Radiator + 3 RGB fans + waterblock pump head
      box(g, 0, 0.92, 0, 0.28, 0.18, 1.18, 0x1e293b);
      for (const z of [-0.36, 0, 0.36]) {
        const ring = new T.Mesh(new T.TorusGeometry(0.14, 0.03, 6, 14), glowMat(0x38bdf8, 1.4));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, 0.81, z);
        g.add(ring);
      }
      cyl(g, 0, 0.36, 0, 0.22, 0.24, 0.24, 0x0f172a, 14);
      const lcd = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.04, 14), glowMat(0xc084fc, 1.3));
      lcd.position.set(0, 0.49, 0);
      g.add(lcd);
      pole(g, [0.1, 0.44, 0.14], [0.06, 0.86, 0.42], 0.035, 0x334155);
      pole(g, [-0.1, 0.44, 0.14], [-0.06, 0.86, 0.36], 0.035, 0x334155);
      return g;
    }
    const big = partId === 'cool_tower';
    box(g, 0, big ? 0.56 : 0.38, 0, big ? 0.58 : 0.48, big ? 0.72 : 0.32, big ? 0.56 : 0.48, 0xcbd5e1);
    cyl(g, 0, big ? 0.56 : 0.56, big ? 0.31 : 0, 0.22, 0.22, 0.08, 0x1e293b, 12);
    if (big) {
      const fan = new T.Mesh(new T.TorusGeometry(0.2, 0.03, 6, 14), glowMat(0xf59e0b, 1.2));
      fan.position.set(0, 0.56, 0.32);
      g.add(fan);
    }
    return g;
  }

  // RAM sticks (dual-channel pair!)
  if (partId.startsWith('ram_')) {
    const rgb = partId !== 'ram_16';
    const col = partId === 'ram_64' ? 0xf59e0b : 0x1e293b;
    for (const x of [-0.14, 0.14]) {
      box(g, x, 0.54, 0, 0.07, 0.82, 0.24, col);
      box(g, x, 0.11, 0, 0.05, 0.08, 0.22, 0xeab308); // gold pins
      if (rgb) {
        const top = new T.Mesh(new T.BoxGeometry(0.08, 0.1, 0.25), glowMat(partId === 'ram_64' ? 0xc084fc : 0x38bdf8, 1.4));
        top.position.set(x, 0.96, 0);
        g.add(top);
      }
    }
    return g;
  }

  // M.2 NVMe SSD
  if (partId.startsWith('ssd_')) {
    box(g, 0, 0.45, 0, 0.26, 0.09, 0.92, partId === 'ssd_4t' ? 0x0f172a : 0x1e3a8a);
    box(g, 0, 0.51, 0, 0.24, 0.04, 0.72, partId === 'ssd_4t' ? 0xf59e0b : partId === 'ssd_2t' ? 0x38bdf8 : 0x94a3b8);
    box(g, 0, 0.45, -0.49, 0.22, 0.05, 0.09, 0xeab308);
    return g;
  }

  // GPUs (dual / triple fan RTX cards!)
  if (partId.startsWith('gpu_')) {
    const flagship = partId === 'gpu_4090' || partId === 'gpu_5090';
    const len = flagship ? 1.24 : 0.96;
    const bodyCol = partId === 'gpu_5090' ? 0x3b1d5e : flagship ? 0x1e293b : 0x334155;
    box(g, 0, 0.48, 0, 0.46, 0.26, len, bodyCol);
    const fans = flagship ? [-0.36, 0, 0.36] : [-0.24, 0.24];
    const fanGlow = partId === 'gpu_5090' ? 0xfacc15 : partId === 'gpu_4090' ? 0xc084fc : 0x38bdf8;
    for (const z of fans) {
      cyl(g, 0, 0.62, z, 0.15, 0.15, 0.04, 0x0f172a, 12);
      const r = new T.Mesh(new T.TorusGeometry(0.15, 0.022, 6, 14), glowMat(fanGlow, 1.3));
      r.rotation.x = Math.PI / 2;
      r.position.set(0, 0.63, z);
      g.add(r);
    }
    const bar = new T.Mesh(new T.BoxGeometry(0.05, 0.08, len * 0.7), glowMat(fanGlow, 1.4));
    bar.position.set(0.24, 0.5, 0);
    g.add(bar);
    return g;
  }

  // PSUs
  if (partId.startsWith('psu_')) {
    const accent = partId === 'psu_1200' ? 0xfacc15 : partId === 'psu_850' ? 0x38bdf8 : 0x94a3b8;
    box(g, 0, 0.46, 0, 0.68, 0.44, 0.72, 0x1e293b);
    cyl(g, 0, 0.69, 0, 0.24, 0.24, 0.04, 0x0f172a, 14);
    box(g, 0.35, 0.46, 0, 0.03, 0.16, 0.48, accent);
    return g;
  }
  return g;
}

// ---------- LIVE 3D INTERACTIVE PC WORKBENCH (Builds piece-by-piece in real 3D!) ----------
export function pcWorkbench3D(pc = {}) {
  const root = group();
  // Anti-static dark tech workbench table
  box(root, 0, 0.55, 0, 3.2, 0.16, 1.9, 0x1e293b);
  for (const lx of [-1.42, 1.42]) for (const lz of [-0.78, 0.78]) box(root, lx, 0.27, lz, 0.14, 0.55, 0.14, 0x334155);
  // Anti-static blue work mat
  box(root, -0.25, 0.64, 0, 1.95, 0.02, 1.35, 0x0f4c5c);

  // Side 3D Test Monitor on the right of the bench!
  const monGroup = group();
  box(monGroup, 0, 0.12, 0, 0.55, 0.06, 0.36, 0x0f172a);
  box(monGroup, 0, 0.4, -0.1, 0.1, 0.54, 0.08, 0x334155);
  box(monGroup, 0, 0.68, 0, 1.15, 0.68, 0.08, 0x0f172a);
  const scrMat = pc.booted ? glowMat(0x38bdf8, 1.25) : glowMat(0x1e293b, 0.12);
  const scr = new T.Mesh(new T.PlaneGeometry(1.04, 0.58), scrMat);
  scr.position.set(0, 0.68, 0.045);
  monGroup.add(scr);
  put(root, monGroup, 0.92, 0.63, -0.18, 1, -0.28);

  if (!pc.case) {
    // Empty glowing placement outline on mat
    const outline = new T.Mesh(new T.BoxGeometry(1.25, 0.04, 0.62), glowMat(0x38bdf8, 0.5));
    outline.position.set(-0.32, 0.66, 0);
    root.add(outline);
    return root;
  }

  // Live Open-Face ATX PC Case facing camera (+Z)!
  const chassis = group();
  const caseCol = pc.case === 'case_titan' ? 0x1e1b4b : pc.case === 'case_fish' ? 0x111827 : 0x334155;
  const accent = pc.case === 'case_titan' ? 0xc084fc : pc.case === 'case_fish' ? 0x38bdf8 : 0x94a3b8;
  // Back wall, bottom, top, left (rear IO), right (front intake) — front +Z open so we look inside!
  box(chassis, 0, 0.62, -0.28, 1.36, 1.24, 0.06, caseCol); // backplate
  box(chassis, 0, 0.03, 0, 1.36, 0.06, 0.62, caseCol); // bottom
  box(chassis, 0, 1.21, 0, 1.36, 0.06, 0.62, caseCol); // top
  box(chassis, -0.65, 0.62, 0, 0.06, 1.24, 0.62, caseCol); // rear panel
  box(chassis, 0.65, 0.62, 0, 0.06, 1.24, 0.62, caseCol); // front intake panel
  // Front intake RGB fans (spin when booted!)
  for (const fy of [0.38, 0.68, 0.98]) {
    const f = new T.Mesh(new T.TorusGeometry(0.11, 0.022, 6, 14), glowMat(pc.booted ? accent : 0x475569, pc.booted ? 1.5 : 0.25));
    f.rotation.y = Math.PI / 2;
    f.position.set(0.61, fy, 0);
    if (pc.booted) f.userData.motion = 'spinX';
    chassis.add(f);
  }
  // PSU shroud divider
  box(chassis, -0.1, 0.26, 0, 1.1, 0.04, 0.54, 0x1e293b);

  // 1. PSU installed at bottom-left
  if (pc.psu) {
    box(chassis, -0.34, 0.14, -0.02, 0.5, 0.22, 0.44, 0x0f172a);
    box(chassis, -0.34, 0.14, 0.21, 0.36, 0.08, 0.02, pc.psu === 'psu_1200' ? 0xfacc15 : 0x38bdf8);
  }

  // 2. Motherboard mounted on backplate
  if (pc.mobo) {
    const high = pc.mobo === 'mb_z790' || pc.mobo === 'mb_x870';
    box(chassis, -0.12, 0.72, -0.22, 0.86, 0.84, 0.05, high ? 0x0f172a : 0x1e293b);
    box(chassis, -0.45, 0.86, -0.18, 0.12, 0.42, 0.06, high ? 0x38bdf8 : 0x64748b); // VRM sink
    box(chassis, -0.14, 1.06, -0.18, 0.44, 0.1, 0.06, high ? 0x6366f1 : 0x64748b);
    box(chassis, -0.16, 0.84, -0.19, 0.2, 0.2, 0.03, 0x94a3b8); // CPU socket
  }

  // 3. CPU inside socket + Thermal Paste blob!
  if (pc.cpu) {
    const amd = pc.cpu.startsWith('cpu_r');
    box(chassis, -0.16, 0.84, -0.16, 0.18, 0.18, 0.04, amd ? 0x059669 : 0x0284c7);
    box(chassis, -0.16, 0.84, -0.135, 0.14, 0.14, 0.02, 0xdbeafe);
    if (pc.thermalPaste) {
      // Visible grey thermal paste X / dollop right on the CPU IHS!
      mesh(chassis, new T.SphereGeometry(0.042, 8, 8), 0x94a3b8, -0.16, 0.84, -0.115, 1.2, 1.2, 0.45);
    }
  }

  // 4. Cooler (Tower Air or 360 AIO Radiator + Tubes!)
  if (pc.cooler) {
    if (pc.cooler === 'cool_aio360') {
      // Top radiator + glowing pump block + braided tubes
      box(chassis, 0, 1.12, -0.02, 1.05, 0.12, 0.36, 0x1e293b);
      cyl(chassis, -0.16, 0.84, -0.06, 0.11, 0.11, 0.14, 0x0f172a, 14).rotation.x = Math.PI / 2;
      const pump = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.03, 14), glowMat(pc.booted ? 0xc084fc : 0x475569, pc.booted ? 1.5 : 0.3));
      pump.rotation.x = Math.PI / 2;
      pump.position.set(-0.16, 0.84, 0.02);
      chassis.add(pump);
      pole(chassis, [-0.08, 0.88, -0.02], [0.36, 1.08, 0.04], 0.024, 0x1e293b);
      pole(chassis, [-0.08, 0.81, -0.02], [0.42, 1.08, -0.04], 0.024, 0x1e293b);
    } else {
      const big = pc.cooler === 'cool_tower';
      box(chassis, -0.16, 0.84, -0.02, big ? 0.28 : 0.22, big ? 0.3 : 0.22, big ? 0.26 : 0.14, 0xcbd5e1);
      const ring = new T.Mesh(new T.TorusGeometry(0.1, 0.02, 6, 14), glowMat(pc.booted ? 0xf59e0b : 0x64748b, pc.booted ? 1.4 : 0.3));
      ring.position.set(-0.16, 0.84, big ? 0.12 : 0.06);
      chassis.add(ring);
    }
  }

  // 5. Dual-Channel RAM sticks
  if (pc.ram) {
    const rgb = pc.ram !== 'ram_16';
    for (const rx of [0.06, 0.14]) {
      box(chassis, rx, 0.84, -0.14, 0.035, 0.3, 0.11, 0x0f172a);
      if (rgb) {
        const strip = new T.Mesh(new T.BoxGeometry(0.038, 0.28, 0.03), glowMat(pc.booted ? 0x38bdf8 : 0x64748b, pc.booted ? 1.5 : 0.2));
        strip.position.set(rx, 0.84, -0.07);
        chassis.add(strip);
      }
    }
  }

  // 6. M.2 NVMe SSD
  if (pc.ssd) {
    box(chassis, -0.14, 0.62, -0.18, 0.28, 0.07, 0.03, pc.ssd === 'ssd_4t' ? 0xf59e0b : 0x38bdf8);
  }

  // 7. Independent Graphics Card (GPU!)
  if (pc.gpu) {
    const big = pc.gpu === 'gpu_4090' || pc.gpu === 'gpu_5090';
    const gLen = big ? 0.88 : 0.68;
    const gCol = pc.gpu === 'gpu_5090' ? 0x4c1d95 : 0x1e293b;
    const gGlow = pc.gpu === 'gpu_5090' ? 0xfacc15 : pc.gpu === 'gpu_4090' ? 0xc084fc : 0x38bdf8;
    box(chassis, -0.12, 0.5, -0.03, gLen, 0.14, 0.34, gCol);
    const bar = new T.Mesh(new T.BoxGeometry(gLen * 0.82, 0.04, 0.03), glowMat(pc.booted ? gGlow : 0x475569, pc.booted ? 1.6 : 0.3));
    bar.position.set(-0.12, 0.51, 0.15);
    chassis.add(bar);
  }

  // 8. Real 3D Color-Coded Cables when plugged in!
  if (pc.cables?.atx24) pole(chassis, [-0.1, 0.26, -0.14], [0.27, 0.78, -0.16], 0.026, 0x38bdf8);
  if (pc.cables?.cpu8) pole(chassis, [-0.36, 0.26, -0.18], [-0.4, 1.06, -0.16], 0.02, 0xfacc15);
  if (pc.cables?.gpuPcie) pole(chassis, [-0.22, 0.26, 0.06], [0.06, 0.48, 0.12], 0.024, 0xf472b6);
  if (pc.cables?.frontPanel) pole(chassis, [0.58, 0.32, 0.04], [0.18, 0.36, -0.18], 0.014, 0x4ade80);

  // 9. Tempered Glass Side Panel (when screwed closed!)
  if (!pc.sideOpen) {
    const glass = new T.Mesh(
      new T.BoxGeometry(1.32, 1.18, 0.03),
      new T.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.24, roughness: 0.08, metalness: 0.2 }),
    );
    glass.position.set(0, 0.62, 0.3);
    chassis.add(glass);
    for (const sx of [-0.6, 0.6]) for (const sy of [0.08, 1.16]) cyl(chassis, sx, sy, 0.32, 0.028, 0.028, 0.03, 0xe2e8f0, 8).rotation.x = Math.PI / 2;
  }

  put(root, chassis, -0.34, 0.64, 0, 1.05, 0.08);
  return root;
}

// ---------- 2. 3D FURNITURE MODELS (Thumbnails + Real 3D Home!) ----------
export function furniture3D(id) {
  const g = group();
  if (id === 'bed1' || id === 'bed2') {
    const lux = id === 'bed2';
    box(g, 0, 0.26, 0, lux ? 1.35 : 0.92, 0.32, 1.3, lux ? 0x7c2d12 : 0x92663c);
    box(g, 0, 0.46, 0, lux ? 1.26 : 0.84, 0.16, 1.22, 0xfefce8);
    box(g, 0, 0.54, 0.2, lux ? 1.24 : 0.82, 0.1, 0.78, lux ? 0x6366f1 : 0x34d399);
    box(g, lux ? -0.28 : 0, 0.59, -0.4, 0.38, 0.12, 0.26, 0xffffff);
    if (lux) box(g, 0.28, 0.59, -0.4, 0.38, 0.12, 0.26, 0xffffff);
    box(g, 0, 0.64, -0.62, lux ? 1.38 : 0.94, 0.66, 0.1, lux ? 0x7c2d12 : 0x92663c);
    return g;
  }
  if (id === 'desk') {
    box(g, 0, 0.62, 0, 1.4, 0.09, 0.72, 0x1e293b);
    for (const x of [-0.6, 0.6]) for (const z of [-0.28, 0.28]) box(g, x, 0.31, z, 0.07, 0.62, 0.07, 0x475569);
    box(g, 0, 0.94, -0.14, 0.76, 0.44, 0.06, 0x0f172a);
    const scr = new T.Mesh(new T.PlaneGeometry(0.68, 0.36), glowMat(0x38bdf8, 1.1));
    scr.position.set(0, 0.94, -0.1);
    g.add(scr);
    return g;
  }
  if (id === 'sofa') {
    box(g, 0, 0.3, 0, 1.42, 0.34, 0.68, 0xfef9c3);
    box(g, 0, 0.58, -0.25, 1.42, 0.46, 0.2, 0xfde68a);
    box(g, -0.64, 0.44, 0, 0.2, 0.38, 0.68, 0xfde68a);
    box(g, 0.64, 0.44, 0, 0.2, 0.38, 0.68, 0xfde68a);
    return g;
  }
  if (id === 'tv') {
    box(g, 0, 0.22, 0, 1.35, 0.36, 0.42, 0x475569);
    box(g, 0, 0.84, -0.05, 1.28, 0.72, 0.08, 0x0f172a);
    const scr = new T.Mesh(new T.PlaneGeometry(1.18, 0.62), glowMat(0x38bdf8, 1.15));
    scr.position.set(0, 0.84, 0);
    g.add(scr);
    return g;
  }
  if (id === 'rug') {
    box(g, 0, 0.14, 0, 1.4, 0.05, 1.0, 0xfef08a);
    box(g, 0, 0.16, 0, 1.12, 0.05, 0.74, 0xf97316);
    box(g, 0, 0.18, 0, 0.64, 0.05, 0.42, 0x10b981);
    return g;
  }
  if (id === 'plant') {
    cyl(g, 0, 0.28, 0, 0.32, 0.24, 0.56, 0xc2613a, 10);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      mesh(g, new T.ConeGeometry(0.28, 0.78, 5), i % 2 ? 0x16a34a : 0x22c55e, Math.cos(a) * 0.22, 0.82, Math.sin(a) * 0.22);
    }
    return g;
  }
  if (id === 'lamp') {
    cyl(g, 0, 0.58, 0, 0.05, 0.12, 1.1, 0xfbbf24, 8);
    const sh = new T.Mesh(new T.ConeGeometry(0.36, 0.42, 12), glowMat(0xfef08a, 1.2));
    sh.position.set(0, 1.15, 0);
    g.add(sh);
    return g;
  }
  if (id === 'aquarium') {
    box(g, 0, 0.28, 0, 1.2, 0.46, 0.62, 0x1e293b);
    const tank = new T.Mesh(
      new T.BoxGeometry(1.12, 0.66, 0.54),
      new T.MeshStandardMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55, roughness: 0.12 }),
    );
    tank.position.set(0, 0.84, 0);
    g.add(tank);
    mesh(g, new T.OctahedronGeometry(0.11, 0), 0xfb923c, -0.22, 0.84, 0, 1.4, 0.8, 0.7);
    mesh(g, new T.OctahedronGeometry(0.1, 0), 0x38bdf8, 0.24, 0.92, 0.05, 1.4, 0.8, 0.7);
    return g;
  }
  if (id === 'massage') {
    box(g, 0, 0.36, 0.12, 0.78, 0.42, 1.05, 0x334155);
    box(g, 0, 0.78, -0.28, 0.74, 0.68, 0.34, 0x6366f1);
    box(g, -0.44, 0.52, 0.05, 0.14, 0.34, 0.88, 0x475569);
    box(g, 0.44, 0.52, 0.05, 0.14, 0.34, 0.88, 0x475569);
    return g;
  }
  if (id === 'plushShelf') {
    box(g, 0, 0.66, 0, 0.96, 1.26, 0.42, 0x92400e);
    const cols = [0xfbbf24, 0x60a5fa, 0xf472b6, 0x34d399];
    cols.forEach((c, i) => mesh(g, new T.SphereGeometry(0.14, 8, 8), c, i % 2 ? 0.2 : -0.2, i < 2 ? 0.95 : 0.48, 0.14));
    return g;
  }
  return g;
}

// ---------- 3. 3D HOUSE MINIATURES ----------
export function house3D(id) {
  const g = group();
  const h = HOUSES[id] || HOUSES.studio;
  const tiers = { studio: 1, loft: 2, penthouse: 3, villa: 4 };
  const lv = tiers[id] || 1;
  if (lv === 4) {
    // Luxury coastal villa
    box(g, 0, 0.38, 0, 1.32, 0.72, 0.96, 0xfef3c7);
    box(g, -0.18, 0.9, -0.08, 0.86, 0.46, 0.74, 0xfffbeb);
    box(g, 0, 1.18, -0.08, 0.96, 0.12, 0.84, 0x0ea5e9);
    const pool = new T.Mesh(new T.BoxGeometry(0.56, 0.06, 0.38), glowMat(0x22d3ee, 1.0));
    pool.position.set(0.32, 0.06, 0.64);
    g.add(pool);
    return g;
  }
  const height = 0.68 + lv * 0.32;
  box(g, 0, height / 2, 0, 1.0, height, 0.88, h.wallCol);
  box(g, 0, height + 0.08, 0, 1.08, 0.16, 0.96, lv >= 3 ? 0x6366f1 : lv === 2 ? 0x10b981 : 0xf59e0b);
  for (let r = 0; r < lv; r++) {
    for (const wx of [-0.26, 0.26]) {
      const w = new T.Mesh(new T.BoxGeometry(0.24, 0.22, 0.05), glowMat(0xfef08a, 0.9));
      w.position.set(wx, 0.36 + r * 0.32, 0.45);
      g.add(w);
    }
  }
  return g;
}

// ---------- 4. 3D FISH, FOOD, PLUSHIES, HOSPITAL & CITY ACTIVITY PROPS ----------
export function fish3D(id) {
  const g = group();
  const f = FISH_MAP[id] || { col: '#38bdf8' };
  const col = new T.Color(f.col).getHex();
  mesh(g, new T.OctahedronGeometry(0.38, 1), col, 0, 0.5, 0, 1.65, 0.86, 0.56);
  // Tail fin
  const tail = mesh(g, new T.ConeGeometry(0.26, 0.44, 4), col, -0.68, 0.5, 0);
  tail.rotation.z = -Math.PI / 2;
  // Dorsal fin & eye
  mesh(g, new T.ConeGeometry(0.16, 0.32, 4), 0xfef08a, -0.05, 0.82, 0);
  mesh(g, new T.SphereGeometry(0.065, 8, 8), 0x0f172a, 0.42, 0.56, 0.18);
  mesh(g, new T.SphereGeometry(0.065, 8, 8), 0x0f172a, 0.42, 0.56, -0.18);
  return g;
}

export function food3D(id) {
  const g = group();
  if (id === 'boba') {
    cyl(g, 0, 0.48, 0, 0.32, 0.24, 0.72, 0xfde68a, 14);
    cyl(g, 0, 0.86, 0, 0.35, 0.35, 0.08, 0xf472b6, 14);
    for (let i = 0; i < 5; i++) mesh(g, new T.SphereGeometry(0.055, 6, 6), 0x3b1d12, Math.cos(i * 1.25) * 0.14, 0.2, Math.sin(i * 1.25) * 0.14);
    pole(g, [0.04, 0.84, 0], [0.16, 1.28, 0], 0.045, 0x10b981);
    return g;
  }
  if (id === 'skewer') {
    pole(g, [-0.55, 0.45, 0], [0.58, 0.65, 0], 0.028, 0xd6b482);
    for (let i = 0; i < 4; i++) box(g, -0.26 + i * 0.22, 0.5 + i * 0.04, 0, 0.17, 0.18, 0.16, i % 2 ? 0xb45309 : 0xdc2626);
    return g;
  }
  if (id === 'oden') {
    cyl(g, 0, 0.34, 0, 0.48, 0.34, 0.42, 0x991b1b, 14);
    cyl(g, 0, 0.52, 0, 0.44, 0.44, 0.05, 0xf59e0b, 14);
    mesh(g, new T.SphereGeometry(0.13, 8, 8), 0xfef3c7, -0.14, 0.62, 0.08);
    box(g, 0.16, 0.62, -0.06, 0.22, 0.2, 0.18, 0xfde68a);
    return g;
  }
  // seafood platter
  cyl(g, 0, 0.22, 0, 0.68, 0.58, 0.12, 0xf8fafc, 16);
  mesh(g, new T.OctahedronGeometry(0.28, 1), 0xf97316, 0, 0.42, 0, 1.5, 0.65, 0.8);
  mesh(g, new T.SphereGeometry(0.14, 8, 8), 0xfacc15, 0.3, 0.36, 0.22);
  mesh(g, new T.SphereGeometry(0.12, 8, 8), 0x4ade80, -0.32, 0.36, -0.16);
  return g;
}

export function plushie3D(id) {
  const g = group();
  const p = PLUSHIE_MAP[id] || { col: '#f472b6' };
  const col = new T.Color(p.col).getHex();
  mesh(g, new T.SphereGeometry(0.38, 12, 10), col, 0, 0.44, 0, 1, 1.05, 0.9);
  mesh(g, new T.SphereGeometry(0.28, 12, 10), col, 0, 0.92, 0);
  // Cute ears & eyes
  mesh(g, new T.SphereGeometry(0.1, 8, 8), col, -0.2, 1.15, 0);
  mesh(g, new T.SphereGeometry(0.1, 8, 8), col, 0.2, 1.15, 0);
  mesh(g, new T.SphereGeometry(0.05, 8, 8), 0x0f172a, -0.1, 0.96, 0.24);
  mesh(g, new T.SphereGeometry(0.05, 8, 8), 0x0f172a, 0.1, 0.96, 0.24);
  if (id === 'plush_crown') {
    cyl(g, 0, 1.24, 0, 0.16, 0.12, 0.14, 0xfacc15, 6);
  }
  return g;
}

export function med3D(id) {
  const g = group();
  if (id === 'drink') {
    cyl(g, 0, 0.56, 0, 0.22, 0.22, 0.78, 0x0ea5e9, 12);
    cyl(g, 0, 0.98, 0, 0.2, 0.2, 0.08, 0xe2e8f0, 12);
    const bolt = new T.Mesh(new T.BoxGeometry(0.14, 0.34, 0.06), glowMat(0xfde047, 1.3));
    bolt.position.set(0, 0.56, 0.22);
    g.add(bolt);
    return g;
  }
  // Medkit / Hospital cross case
  box(g, 0, 0.48, 0, 0.86, 0.62, 0.38, 0xf8fafc);
  box(g, 0, 0.84, 0, 0.32, 0.1, 0.1, 0x94a3b8);
  const cCol = id === 'spa' ? 0x10b981 : 0xef4444;
  box(g, 0, 0.48, 0.2, 0.38, 0.12, 0.05, cCol);
  box(g, 0, 0.48, 0.2, 0.12, 0.38, 0.05, cCol);
  return g;
}

// Rideable 3D City Electric Delivery Scooter (used in 3D City AND thumbnail!)
export function scooter3D(withBox = true) {
  const g = group();
  // Wheels
  for (const wz of [-0.56, 0.56]) {
    const w = cyl(g, 0, 0.24, wz, 0.24, 0.24, 0.16, 0x1e293b, 14);
    w.rotation.z = Math.PI / 2;
    const hub = cyl(g, 0, 0.24, wz, 0.11, 0.11, 0.18, 0xcbd5e1, 10);
    hub.rotation.z = Math.PI / 2;
  }
  // Deck, body & seat
  box(g, 0, 0.28, 0, 0.46, 0.12, 1.12, 0xfacc15);
  box(g, 0, 0.56, -0.22, 0.42, 0.26, 0.58, 0x334155);
  // Front stem, headlight & handlebars
  pole(g, [0, 0.32, 0.48], [0, 1.05, 0.36], 0.055, 0xf59e0b);
  box(g, 0, 1.05, 0.36, 0.68, 0.07, 0.08, 0x1e293b);
  const hl = new T.Mesh(new T.BoxGeometry(0.24, 0.16, 0.08), glowMat(0xfff4b0, 1.6));
  hl.position.set(0, 0.86, 0.44);
  g.add(hl);
  if (withBox) {
    box(g, 0, 0.88, -0.58, 0.52, 0.46, 0.48, 0xf97316);
    box(g, 0, 1.12, -0.58, 0.54, 0.06, 0.5, 0xfef08a);
  }
  return g;
}

export function fishingRod3D() {
  const g = group();
  pole(g, [0, 0.05, 0], [0, 0.45, 0.2], 0.04, 0x78350f);
  pole(g, [0, 0.45, 0.2], [0, 1.65, 1.45], 0.022, 0x38bdf8);
  cyl(g, 0.06, 0.46, 0.26, 0.08, 0.08, 0.07, 0xeab308, 10).rotation.z = Math.PI / 2;
  return g;
}

export function cityMisc3D(kind) {
  const g = group();
  if (kind === 'train') {
    box(g, 0, 0.45, 0, 0.56, 0.48, 1.35, 0xf1f5f9);
    box(g, 0, 0.42, 0, 0.59, 0.09, 1.36, 0x0ea5e9);
    const nose = mesh(g, new T.ConeGeometry(0.32, 0.52, 8), 0xf1f5f9, 0, 0.42, 0.88);
    nose.rotation.x = Math.PI / 2;
    return g;
  }
  if (kind === 'bank') {
    box(g, 0, 0.12, 0, 1.24, 0.16, 0.96, 0xe2e8f0);
    for (const x of [-0.42, -0.14, 0.14, 0.42]) cyl(g, x, 0.52, 0.34, 0.06, 0.07, 0.68, 0xf8fafc, 8);
    box(g, 0, 0.52, -0.06, 1.04, 0.68, 0.62, 0xf1f5f9);
    const coin = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.08, 16), glowMat(0xfacc15, 1.0));
    coin.rotation.x = Math.PI / 2;
    coin.position.set(0, 1.05, 0.28);
    g.add(coin);
    return g;
  }
  if (kind === 'pool') {
    box(g, 0, 0.24, 0, 1.35, 0.26, 1.0, 0xe2e8f0);
    const w = new T.Mesh(new T.BoxGeometry(1.18, 0.12, 0.82), glowMat(0x22d3ee, 1.0));
    w.position.set(0, 0.34, 0);
    g.add(w);
    const ring = new T.Mesh(new T.TorusGeometry(0.22, 0.08, 8, 16), new T.MeshStandardMaterial({ color: 0xf43f5e, flatShading: true }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.2, 0.45, 0.1);
    g.add(ring);
    return g;
  }
  if (kind === 'ferris') {
    const rim = new T.Mesh(new T.TorusGeometry(0.55, 0.045, 8, 20), glowMat(0xf472b6, 1.2));
    rim.position.set(0, 0.72, 0);
    g.add(rim);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      box(g, Math.cos(a) * 0.55, 0.72 + Math.sin(a) * 0.55, 0, 0.15, 0.15, 0.14, [0xfef08a, 0x38bdf8, 0x4ade80][i % 3]);
    }
    pole(g, [-0.42, 0.04, 0.12], [0, 0.72, 0], 0.04, 0xf8fafc);
    pole(g, [0.42, 0.04, 0.12], [0, 0.72, 0], 0.04, 0xf8fafc);
    return g;
  }
  if (kind === 'claw') {
    box(g, 0, 0.32, 0, 0.82, 0.58, 0.76, 0xec4899);
    const gl = new T.Mesh(new T.BoxGeometry(0.76, 0.64, 0.7), new T.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.42 }));
    gl.position.set(0, 0.92, 0);
    g.add(gl);
    box(g, 0, 1.28, 0, 0.84, 0.14, 0.78, 0xa855f7);
    mesh(g, new T.SphereGeometry(0.14, 8, 8), 0xfbbf24, -0.16, 0.74, 0.1);
    mesh(g, new T.SphereGeometry(0.14, 8, 8), 0x38bdf8, 0.16, 0.74, -0.08);
    return g;
  }
  if (kind === 'balloon') {
    const cols = [0xef4444, 0xfacc15, 0x38bdf8, 0xc084fc];
    cols.forEach((c, i) => {
      const x = (i - 1.5) * 0.28;
      const y = 0.76 + (i % 2) * 0.18;
      mesh(g, new T.SphereGeometry(0.22, 10, 8), c, x, y, 0, 0.88, 1.12, 0.88);
      pole(g, [x, y - 0.22, 0], [0, 0.12, 0], 0.012, 0xe2e8f0);
    });
    return g;
  }
  if (kind === 'bricks') {
    put(g, bricks(), 0, 0.18, 0, 1.25);
    return g;
  }
  return g;
}
