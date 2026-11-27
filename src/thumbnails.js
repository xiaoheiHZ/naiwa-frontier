import {
  T,
  group,
  put,
  orePalette,
  ingotPalette,
  oreChunk,
  ingotBar,
  coinPile,
  shardCrystal,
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
import { mineRig, haulStation, smelterComplex, resonanceTower, treasureChest } from './scenery.js';

// Offscreen 3D Thumbnail Studio: renders real 3D models into crisp PNG data URLs once and disposes the GPU context.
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
    const cam = new T.PerspectiveCamera(36, 1, 0.1, 40);
    const key = new T.DirectionalLight(0xfff4d9, 2.6);
    key.position.set(4, 6, 5);
    const rim = new T.DirectionalLight(0x8be2ff, 1.25);
    rim.position.set(-5, 3, -4);
    const hemi = new T.HemisphereLight(0xfff8e6, 0x5c6858, 1.35);
    scene.add(key, rim, hemi);

    const stage = group();
    scene.add(stage);

    const renderItem = (id, model, bgTop, bgBot, yaw = 0.55, pitch = 0.34, zoom = 1.12) => {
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
    };

    // 12 Ores across 4 zones (distinct silhouette per tier & color per ore)
    const oreBgs = [
      ['#594230', '#231b16'], ['#1e5b59', '#112c2e'], ['#523269', '#20152b'],
      ['#6b3328', '#291512'], ['#6e5222', '#2b1f0f'], ['#754120', '#2b190d'],
      ['#365163', '#17232c'], ['#1f5678', '#0f2536'], ['#286361', '#112c2c'],
      ['#66501f', '#291f0d'], ['#592a75', '#22122e'], ['#6e2462', '#260f24'],
    ];
    for (let i = 0; i < 12; i++) {
      renderItem('ore-' + i, oreChunk(orePalette[i], i % 3), oreBgs[i][0], oreBgs[i][1], 0.55, 0.38, 1.15);
    }

    // 4 Refined Ingots
    const ingotBgs = [
      ['#734d28', '#2a1c0e'],
      ['#785e1e', '#2c210b'],
      ['#295975', '#102433'],
      ['#5c2d7a', '#231230'],
    ];
    for (let z = 0; z < 4; z++) {
      renderItem('ingot-' + z, ingotBar(ingotPalette[z]), ingotBgs[z][0], ingotBgs[z][1], 0.65, 0.45, 1.2);
    }

    // 4 Tiered Camp Facilities (showcase cool Tier 2/3 silhouette so players get excited!)
    renderItem('crew-miners', mineRig(3, 0x49f5da, 0.85), '#255c54', '#132a28', 0.65, 0.35, 1.05);
    renderItem('crew-haulers', haulStation(3, 0.9, false), '#6e4e2a', '#2b1e11', 0.6, 0.38, 1.05);
    renderItem('crew-smelter', smelterComplex(3, true, true), '#753c20', '#2e160d', 0.45, 0.34, 1.05);
    renderItem('crew-beacon', resonanceTower(3, 0x62f2e2, false).root, '#3b326e', '#191433', 0.5, 0.25, 1.02);

    // 5 Skills / Equipment
    renderItem('skill-mine', pickaxe(), '#27594e', '#132925', 0.3, 0.2, 1.15);
    renderItem('skill-haul', bricks(), '#734229', '#2b1810', 0.6, 0.4, 1.18);
    renderItem('skill-speed', speedGear(), '#5d5324', '#24200f', 0.2, 0.2, 1.2);
    renderItem('skill-gun', rifle(), '#2c4c5c', '#13222b', 1.15, 0.24, 1.18);
    renderItem('skill-armor', armorShield(), '#2a5943', '#13291f', 0.3, 0.16, 1.2);

    // 4 Relics
    renderItem('relic-prism', relicModel('prism'), '#225961', '#10262b', 0.4, 0.25, 1.18);
    renderItem('relic-boots', relicModel('boots'), '#2d5c42', '#13291d', 0.55, 0.25, 1.18);
    renderItem('relic-scope', relicModel('scope'), '#664a24', '#261b0e', 0.5, 0.2, 1.18);
    renderItem('relic-magnet', relicModel('magnet'), '#634f24', '#261e0e', 0.2, 0.18, 1.22);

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
    renderItem('misc-chest', treasureChest(), '#6e4e22', '#2b1e0c', 0.55, 0.35, 1.18);
    const met = meteorModel(0xff75e8);
    if (met.userData.beam) met.remove(met.userData.beam);
    renderItem('misc-meteor', met, '#632863', '#240f29', 0.4, 0.32, 1.12);
    renderItem('misc-portal', portal(), '#462c6e', '#1a112b', 0.3, 0.2, 1.1);
    renderItem('misc-shop', stall(), '#6e4528', '#291a0f', 0.45, 0.28, 1.05);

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
