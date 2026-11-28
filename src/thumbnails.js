import {
  T,
  group,
  orePalette,
  ingotPalette,
  oreChunk,
  ingotBar,
  coinPile,
  shardCrystal,
  starlightModel,
  curioModel,
  armorShield,
  speedGear,
  relicModel,
  meteorModel,
  pickaxe,
  bricks,
  rifle,
  portal,
  stall,
  frog,
} from './objects.js';
import {
  mineRig,
  haulStation,
  smelterComplex,
  resonanceTower,
  treasureChest,
  wonderModel,
} from './scenery.js';
import { curios } from './rules.js';
import { PC_PARTS, FURNITURE, HOUSES, FISH_SPECIES, MARKET_FOODS, PLUSHIES, HOSPITAL_SERVICES } from './cityRules.js';
import { pcPart3D, furniture3D, house3D, fish3D, food3D, plushie3D, med3D, scooter3D, fishingRod3D, cityMisc3D } from './cityModels.js';

const cache = new Map();

function buildBackdrop(top, bot) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 48, 8, 64, 64, 78);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function generateThumbnails() {
  if (cache.size > 0) return cache;
  try {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(128, 128, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(36, 1, 0.1, 60);
    const key = new T.DirectionalLight(0xfff4d9, 2.6);
    key.position.set(4, 6, 5);
    const rim = new T.DirectionalLight(0x8be2ff, 1.25);
    rim.position.set(-5, 3, -4);
    const hemi = new T.HemisphereLight(0xfff8e6, 0x5c6858, 1.35);
    scene.add(key, rim, hemi);

    const stage = group();
    scene.add(stage);

    const renderItem = (id, modelOrFn, bgTop, bgBot, yaw = 0.55, pitch = 0.34, zoom = 1.12) => {
      try {
        const model = typeof modelOrFn === 'function' ? modelOrFn() : modelOrFn;
        stage.clear();
        const wrap = group();
        wrap.add(model);
        wrap.rotation.y = yaw;
        stage.add(wrap);
        const box = new T.Box3().setFromObject(wrap);
        const center = new T.Vector3();
        const size = new T.Vector3();
        box.getCenter(center);
        box.getSize(size);
        const maxDim = Math.max(0.4, size.x, size.y, size.z);
        const dist = (maxDim * 1.65) / zoom;
        cam.position.set(center.x, center.y + Math.sin(pitch) * dist, center.z + Math.cos(pitch) * dist);
        cam.lookAt(center);
        const bg = buildBackdrop(bgTop, bgBot);
        scene.background = bg;
        renderer.render(scene, cam);
        cache.set(id, renderer.domElement.toDataURL('image/png'));
        bg.dispose();
      } catch (itemErr) {
        console.warn('Thumbnail item skipped:', id, itemErr);
      }
    };

    // 15 Ores across 5 zones
    const oreBgs = [
      ['#594230', '#231b16'], ['#1e5b59', '#112c2e'], ['#523269', '#20152b'],
      ['#6b3328', '#291512'], ['#6e5222', '#2b1f0f'], ['#754120', '#2b190d'],
      ['#365163', '#17232c'], ['#1f5678', '#0f2536'], ['#286361', '#112c2c'],
      ['#66501f', '#291f0d'], ['#592a75', '#22122e'], ['#6e2462', '#260f24'],
      ['#244978', '#0e1d36'], ['#18636e', '#0a2930'], ['#682b78', '#220e30'],
    ];
    for (let i = 0; i < 15; i++) {
      renderItem('ore-' + i, oreChunk(orePalette[i], i % 3), oreBgs[i][0], oreBgs[i][1], 0.55, 0.38, 1.15);
    }

    // 5 Refined Ingots
    const ingotBgs = [
      ['#734d28', '#2a1c0e'],
      ['#785e1e', '#2c210b'],
      ['#295975', '#102433'],
      ['#5c2d7a', '#231230'],
      ['#1a5c78', '#0a2436'],
    ];
    for (let z = 0; z < 5; z++) {
      renderItem('ingot-' + z, ingotBar(ingotPalette[z]), ingotBgs[z][0], ingotBgs[z][1], 0.65, 0.45, 1.2);
    }

    // 4 Camp Facilities
    renderItem('crew-miners', mineRig(3, 0x49f5da, 0.85), '#255c54', '#132a28', 0.65, 0.35, 1.05);
    renderItem('crew-haulers', haulStation(3, 0.9, false), '#6e4e2a', '#2b1e11', 0.6, 0.38, 1.05);
    renderItem('crew-smelter', smelterComplex(3, true, true), '#753c20', '#2e160d', 0.45, 0.34, 1.05);
    renderItem('crew-beacon', resonanceTower(3, 0x62f2e2, false).root, '#3b326e', '#191433', 0.5, 0.25, 1.02);

    // 4 Monumental Camp Wonders (Stage 3 preview without tall sky beam clipping framing)
    for (const [id, top, bot] of [
      ['grandmill', '#785a20', '#2b200c'],
      ['sunforge', '#7a3b1c', '#2e160a'],
      ['observatory', '#244b6e', '#0e1f33'],
      ['sanctum', '#1f634c', '#0d2b21'],
    ]) {
      const m = wonderModel(id, 3);
      m.children = m.children.filter((ch) => !(ch.geometry?.type === 'CylinderGeometry' && ch.position.y > 15));
      renderItem('wonder-' + id, m, top, bot, 0.55, 0.3, 1.04);
    }

    // 5 Skills
    renderItem('skill-mine', pickaxe(), '#27594e', '#132925', 0.3, 0.2, 1.15);
    renderItem('skill-haul', bricks(), '#734229', '#2b1810', 0.6, 0.4, 1.18);
    renderItem('skill-speed', speedGear(), '#5d5324', '#24200f', 0.2, 0.2, 1.2);
    renderItem('skill-gun', rifle(), '#2c4c5c', '#13222b', 1.15, 0.24, 1.18);
    renderItem('skill-armor', armorShield(), '#2a5943', '#13291f', 0.3, 0.16, 1.2);

    // 6 Relics
    renderItem('relic-prism', relicModel('prism'), '#225961', '#10262b', 0.4, 0.25, 1.18);
    renderItem('relic-boots', relicModel('boots'), '#2d5c42', '#13291d', 0.55, 0.25, 1.18);
    renderItem('relic-scope', relicModel('scope'), '#664a24', '#261b0e', 0.5, 0.2, 1.18);
    renderItem('relic-magnet', relicModel('magnet'), '#634f24', '#261e0e', 0.2, 0.18, 1.22);
    renderItem('relic-foundry', relicModel('foundry'), '#703820', '#2b150c', 0.45, 0.28, 1.15);
    renderItem('relic-crest', relicModel('crest'), '#522a70', '#1f102e', 0.3, 0.18, 1.18);

    // 8 Collectible Curios
    const curioBgs = [
      ['#755a1c', '#2b200a'], ['#2e4d6e', '#111e2e'], ['#78321e', '#2e120a'], ['#5c2e6b', '#221029'],
      ['#1e6352', '#0c2922'], ['#542e75', '#1f102e'], ['#255878', '#0e2433'], ['#1b4d70', '#0b1e30'],
    ];
    curios.forEach((c, idx) => {
      renderItem(c.id, curioModel(c.id), curioBgs[idx][0], curioBgs[idx][1], 0.45, 0.28, 1.18);
    });

    // 4 Frog Outfits
    const skinBgs = [
      ['#2d614a', '#142b21'],
      ['#753e2e', '#2e1711'],
      ['#2c5578', '#122436'],
      ['#563473', '#221430'],
    ];
    for (let i = 0; i < 4; i++) {
      renderItem('skin-' + i, frog(i, 'scout'), skinBgs[i][0], skinBgs[i][1], 0.38, 0.14, 1.15);
    }

    // Misc Icons
    renderItem('misc-gold', coinPile(), '#73581d', '#2b200a', 0.5, 0.45, 1.2);
    renderItem('misc-shard', shardCrystal(), '#592e78', '#221130', 0.4, 0.25, 1.18);
    renderItem('misc-starlight', starlightModel(), '#2a3d7a', '#111936', 0.4, 0.25, 1.15);
    renderItem('misc-chest', treasureChest(), '#6e4e22', '#2b1e0c', 0.55, 0.35, 1.18);
    const met = meteorModel(0xff75e8);
    if (met.userData.beam) met.remove(met.userData.beam);
    renderItem('misc-meteor', met, '#632863', '#240f29', 0.4, 0.32, 1.12);
    renderItem('misc-portal', portal(), '#462c6e', '#1a112b', 0.3, 0.2, 1.1);
    renderItem('misc-shop', stall(), '#6e4528', '#291a0f', 0.45, 0.28, 1.05);

    // Full City 3D Item Thumbnails (ZERO emoji crutches — every item is a real 3D render!)
    for (const p of PC_PARTS) {
      renderItem('pc-' + p.id, () => pcPart3D(p.id), '#1e3a5f', '#0d182b', 0.52, 0.34, 1.12);
    }
    for (const f of Object.values(FURNITURE)) {
      renderItem('furn-' + f.id, () => furniture3D(f.id), '#5c4630', '#231910', 0.5, 0.34, 1.12);
    }
    for (const h of Object.values(HOUSES)) {
      renderItem('house-' + h.id, () => house3D(h.id), '#1e5c4e', '#0d2621', 0.55, 0.32, 1.08);
    }
    for (const fi of FISH_SPECIES) {
      renderItem('fish-' + fi.id, () => fish3D(fi.id), '#0f4c6e', '#082336', 0.35, 0.16, 1.18);
    }
    for (const m of MARKET_FOODS) {
      renderItem('food-' + m.id, () => food3D(m.id), '#733b22', '#2b150c', 0.48, 0.34, 1.16);
    }
    for (const pl of PLUSHIES) {
      renderItem('plush-' + pl.id, () => plushie3D(pl.id), '#5c2b66', '#210f29', 0.38, 0.18, 1.15);
    }
    for (const hs of HOSPITAL_SERVICES) {
      renderItem('hosp-' + hs.id, () => med3D(hs.id), '#1d4d5c', '#0d2229', 0.42, 0.28, 1.15);
    }
    renderItem('city-scooter', () => scooter3D(true), '#6e4d1c', '#291c09', 0.62, 0.26, 1.12);
    renderItem('city-rod', () => fishingRod3D(), '#14536e', '#092330', 0.5, 0.24, 1.12);
    renderItem('city-train', () => cityMisc3D('train'), '#1b496e', '#0c1f33', 0.65, 0.28, 1.12);
    renderItem('city-bank', () => cityMisc3D('bank'), '#6e581e', '#29200b', 0.48, 0.28, 1.12);
    renderItem('city-pool', () => cityMisc3D('pool'), '#0f5c70', '#082733', 0.5, 0.38, 1.15);
    renderItem('city-ferris', () => cityMisc3D('ferris'), '#5c2666', '#220e29', 0.35, 0.16, 1.12);
    renderItem('city-claw', () => cityMisc3D('claw'), '#662858', '#260f22', 0.45, 0.25, 1.12);
    renderItem('city-balloon', () => cityMisc3D('balloon'), '#522a70', '#1e0f2e', 0.35, 0.18, 1.14);
    renderItem('city-bricks', () => cityMisc3D('bricks'), '#703d22', '#2b170d', 0.55, 0.38, 1.16);

    renderer.dispose();
    renderer.forceContextLoss?.();
  } catch (err) {
    console.warn('Thumbnail studio skipped', err);
  }
  return cache;
}

export function getThumb(id) {
  return cache.get(id) || '';
}
