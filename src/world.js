import { T, group, mesh, box, cyl, put, pole, frog, setModel, pickaxe, meteorModel } from './objects.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { arena, biomes, cavern, field, mountains, sky } from './landscape.js';
import {
  foliageUniforms,
  treasureChest,
  wildCrystal,
  mineRig,
  haulStation,
  smelterComplex,
  resonanceTower,
  wonderModel,
} from './scenery.js';
import {
  clamp,
  ground,
  walkable,
  route,
  sites,
  caveSites,
  citySites,
  interiorSites,
  spawn,
  citySpawn,
  starterWildSpots,
  wildFieldSpots,
  wildCaveSpots,
  meteorSpots,
} from './terrain.js';
import { cityField, interiorScene, railStationModel } from './cityScene.js';
import { scooter3D, fishingRod3D, food3D, fish3D } from './cityModels.js';
import { RAIL_COST, ENTERABLE_INTERIORS } from './cityRules.js';
import { getZone, feverActive, mineHopperCap, haulHopperCap } from './rules.js';
import { drawMini } from './atlas.js';
import { generateThumbnails } from './thumbnails.js?v=4';

const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const movementKeys = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ShiftLeft',
  'ShiftRight',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
]);

const QUALITY_PRESETS = {
  low: { dpr: 1.0, shadow: false, shadowSize: 512, exposure: 1.05, shadowRange: 26 },
  medium: { dpr: 1.3, shadow: true, shadowSize: 1024, exposure: 1.07, shadowRange: 34 },
  high: { dpr: 1.65, shadow: true, shadowSize: 2048, exposure: 1.09, shadowRange: 38 },
  ultra: { dpr: 2.0, shadow: true, shadowSize: 4096, exposure: 1.13, shadowRange: 44 },
};

function disposeScene(root) {
  const geos = new Set(),
    materials = new Set(),
    textures = new Set();
  root.traverse((o) => {
    if (o.geometry) geos.add(o.geometry);
    if (o.material) materials.add(o.material);
    if (o.isInstancedMesh) o.dispose();
    if (o.isLight) o.dispose?.();
  });
  for (const m of materials) {
    // Keep shared foliage shader material alive across zone switches.
    if (m.customProgramCacheKey?.() === 'naiwa-foliage-dither') continue;
    if (m.map) textures.add(m.map);
    m.dispose();
  }
  for (const t of textures) t.dispose();
  for (const g of geos) g.dispose();
  root.clear();
}

function backpack(body) {
  const p = group();
  const canvas = 0x976941,
    flap = 0xb98657,
    leather = 0x684936,
    brass = 0xd7ad66;
  mesh(p, new T.SphereGeometry(1, 12, 8), canvas, 0, 1.05, -0.44, 0.37, 0.36, 0.19);
  box(p, 0, 1.16, -0.58, 0.61, 0.23, 0.11, flap);
  box(p, 0, 0.91, -0.608, 0.49, 0.18, 0.11, canvas);
  for (const x of [-0.2, 0.2]) {
    box(p, x, 1.045, -0.653, 0.073, 0.31, 0.035, leather);
    box(p, x, 1.02, -0.679, 0.106, 0.073, 0.028, brass);
    pole(p, [x * 1.27, 1.35, -0.32], [x * 1.45, 0.83, -0.4], 0.037, leather);
  }
  const roll = cyl(p, 0, 1.45, -0.36, 0.126, 0.126, 0.78, 0x77896d, 12);
  roll.rotation.z = Math.PI / 2;
  for (const x of [-0.24, 0.24]) {
    const tie = cyl(p, x, 1.45, -0.36, 0.133, 0.133, 0.068, leather, 12);
    tie.rotation.z = Math.PI / 2;
  }
  body.add(p);
}

function animateLegs(body) {
  const phase = { value: 0 },
    strength = { value: 0 };
  body.traverse((o) => {
    if (!o.isMesh || !o.material.name.includes('golden skin')) return;
    const m = o.material.clone();
    m.onBeforeCompile = (s) => {
      s.uniforms.strideTime = phase;
      s.uniforms.strideStrength = strength;
      s.vertexShader =
        'uniform float strideTime;uniform float strideStrength;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
 float feet=(1.0-smoothstep(0.05,1.55,position.y))*strideStrength;float stepWave=sin(strideTime+(position.x<0.?3.14159:0.));
 transformed.z+=stepWave*feet*.62;transformed.y+=max(0.,stepWave)*feet*.22;`,
        );
    };
    m.customProgramCacheKey = () => 'naiwa-walking';
    o.material = m;
  });
  return { phase, strength };
}

function shieldDome() {
  const mat = new T.MeshBasicMaterial({
    color: 0x7ef3ff,
    transparent: true,
    opacity: 0.26,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const m = new T.Mesh(new T.IcosahedronGeometry(1.38, 1), mat);
  const wire = new T.Mesh(
    new T.IcosahedronGeometry(1.4, 1),
    new T.MeshBasicMaterial({ color: 0xd8fdff, wireframe: true, transparent: true, opacity: 0.45 }),
  );
  m.add(wire);
  m.position.y = 1.08;
  m.visible = false;
  return m;
}

const crewFieldMiners = [
  [-34.4, -18.2, 0.7],
  [-38.8, -21.2, -0.4],
  [-32.8, -16.8, 1.1],
  [-40.2, -16.2, -0.9],
];
const crewCaveMiners = [
  [-14.2, -1.5, -1.2],
  [2.5, -19.2, 3.0],
  [18.2, -9.8, 1.3],
  [-12.8, -4.5, -2.1],
];
// Patrol routes for visibly walking brickyard/watermill hauler frogs!
const haulerPatrols = [
  [
    [35.8, 22.0],
    [41.2, 18.2],
  ],
  [
    [38.5, 24.4],
    [44.0, 17.5],
  ],
  [
    [31.5, 24.0],
    [37.5, 20.5],
  ],
  [
    [10.2, 1.5],
    [16.2, 1.2],
  ],
];

export class World {
  constructor(canvas, labelRoot, events) {
    this.canvas = canvas;
    this.labelRoot = labelRoot;
    this.events = events;
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    // Real-time shadows every frame!
    this.renderer.shadowMap.autoUpdate = true;

    this.scene = new T.Scene();
    this.root = group();
    this.scene.add(this.root);
    this.cam = new T.PerspectiveCamera(53, 1, 0.1, 485);
    this.hemi = new T.HemisphereLight(0xffefcf, 0xa4a688, 1.53);
    this.sun = new T.DirectionalLight(0xffe1a7, 2.45);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.048;
    this.scene.add(this.hemi, this.sun, this.sun.target);

    this.target = new T.Vector3();
    this.desired = new T.Vector3();
    this.pivot = new T.Vector3();
    this.look = new T.Vector3();
    this.proj = new T.Vector3();
    this.keys = new Set();
    this.stick = { x: 0, y: 0, sprint: false };
    this.yaw = 0.035;
    this.pitch = 0.27;
    this.distance = 7.55;
    this.frame = 0;
    this.reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.footTime = 0;
    this.stepDust = 0;
    this.swingTime = 0;
    this.air = 0;
    this.verticalSpeed = 0;
    this.last = performance.now();
    this.lastHud = -1000;
    this.lastTrail = -1000;
    this.shake = 0;
    this.feverBlend = 0;
    this.quality = 'high';
    this.particles = [];
    this.wildNodes = [];
    this.wildRespawn = 0;
    this.meteor = null;
    this.campSignature = '';
    this.patrollers = [];
    this.guideTarget = null; // siteId | 'wild' | 'meteor' | null
    this.interiorId = null;
    this.ridingScooter = false;
    this.activity = null; // { kind: 'ferris'|'swim'|'fish'|'pcbench'|'sleep'|'scan'|'eat', ... }
    this.activityGroup = null;
    this.labelPool = new Map();
    this.particleGeo = new T.OctahedronGeometry(0.14, 0);
    this.crumbGeo = new T.OctahedronGeometry(0.22, 0);
    this.crumbMat = new T.MeshBasicMaterial({ color: 0xffe26a, transparent: true, opacity: 0.9 });

    this.applyQuality('high', false);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.bindControls();
  }

  applyQuality(level = 'high', rebuild = true) {
    const q = QUALITY_PRESETS[level] ? level : 'high';
    this.quality = q;
    const cfg = QUALITY_PRESETS[q];
    this.pixelRatio = Math.min(devicePixelRatio, cfg.dpr);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.toneMappingExposure = cfg.exposure;
    this.renderer.shadowMap.enabled = cfg.shadow;
    this.renderer.shadowMap.autoUpdate = cfg.shadow;
    this.sun.castShadow = cfg.shadow;
    if (cfg.shadow) {
      const sh = this.sun.shadow;
      if (sh.mapSize.x !== cfg.shadowSize) {
        sh.map?.dispose();
        sh.map = null;
        sh.mapSize.set(cfg.shadowSize, cfg.shadowSize);
      }
      const r = cfg.shadowRange;
      Object.assign(sh.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 160 });
      sh.camera.updateProjectionMatrix();
    }
    this.resize();
    if (rebuild && this.state && !this.battle) {
      const snap = this.snapshot();
      this.switch(this.state, snap?.area ?? 'field', snap);
    }
  }

  bindControls() {
    const canvas = this.canvas;
    let drag = null;
    const paused = () =>
      (!!document.querySelector('dialog[open]') && this.activity?.kind !== 'pcbench') || !this.hero;
    window.addEventListener('keydown', (e) => {
      if (paused() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (movementKeys.has(e.code) && !this.battle) {
        e.preventDefault();
        this.keys.add(e.code);
        return;
      }
      if (e.repeat || this.battle) return;
      if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        this.jump();
      }
      if (e.code === 'KeyV') this.yaw = this.hero.rotation.y - Math.PI;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clearInput());
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    const activeTouches = new Map();
    let pinchDist = 0;
    canvas.addEventListener('pointerdown', (e) => {
      if (paused() || this.battle || e.button > 2) return;
      if (e.pointerType === 'touch') {
        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activeTouches.size === 2) {
          const pts = [...activeTouches.values()];
          pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          drag = null;
          return;
        }
      }
      if (drag) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, moved: false };
      canvas.classList.add('looking');
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' && activeTouches.has(e.pointerId)) {
        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activeTouches.size === 2) {
          const pts = [...activeTouches.values()];
          const nd = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (pinchDist > 0) {
            this.distance = clamp(this.distance - (nd - pinchDist) * 0.028, 4.25, 12.5);
          }
          pinchDist = nd;
          return;
        }
      }
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (Math.hypot(e.clientX - drag.ox, e.clientY - drag.oy) > 5) drag.moved = true;
      if (drag.moved) {
        this.yaw -= dx * (e.pointerType === 'touch' ? 0.0072 : 0.005);
        this.pitch = clamp(this.pitch + dy * (e.pointerType === 'touch' ? 0.0046 : 0.0038), -0.06, 0.92);
      }
    });
    // Removed click-to-walk! Short left-click performs active swing/harvest/interact instead.
    canvas.addEventListener('pointerup', (e) => {
      activeTouches.delete(e.pointerId);
      if (activeTouches.size < 2) pinchDist = 0;
      if (!drag || drag.id !== e.pointerId) return;
      const tap = !drag.moved && (e.button === 0 || e.pointerType === 'touch');
      drag = null;
      canvas.classList.remove('looking');
      if (tap && !paused() && !this.battle) this.swingAction();
    });
    for (const ev of ['pointercancel', 'lostpointercapture'])
      canvas.addEventListener(ev, (e) => {
        activeTouches.delete(e.pointerId);
        if (activeTouches.size < 2) pinchDist = 0;
        drag = null;
        canvas.classList.remove('looking');
      });
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (paused() || this.battle) return;
        e.preventDefault();
        this.distance = clamp(this.distance + Math.sign(e.deltaY) * 0.75, 4.25, 12.5);
      },
      { passive: false },
    );
    const stick = document.getElementById('stick'),
      nub = stick?.firstElementChild;
    if (stick && nub) {
      let id = null;
      const aim = (e) => {
        const r = stick.getBoundingClientRect(),
          lim = r.width * 0.36,
          dx = e.clientX - r.left - r.width / 2,
          dy = e.clientY - r.top - r.height / 2,
          raw = Math.hypot(dx, dy),
          d = Math.max(lim, raw);
        const mag = raw < 6 ? 0 : Math.min(1, raw / lim);
        this.stick.x = mag ? (dx / d) : 0;
        this.stick.y = mag ? (dy / d) : 0;
        this.stick.sprint = raw > lim * 0.92;
        stick.classList.toggle('sprinting', this.stick.sprint);
        nub.style.transform = 'translate(' + this.stick.x * lim + 'px,' + this.stick.y * lim + 'px)';
      };
      stick.addEventListener('pointerdown', (e) => {
        if (id !== null || paused()) return;
        e.preventDefault();
        stick.setPointerCapture(e.pointerId);
        id = e.pointerId;
        stick.classList.add('active');
        aim(e);
      });
      stick.addEventListener('pointermove', (e) => {
        if (e.pointerId === id) aim(e);
      });
      const release = (e) => {
        if (e.pointerId !== id) return;
        id = null;
        this.stick.x = this.stick.y = 0;
        this.stick.sprint = false;
        stick.classList.remove('active', 'sprinting');
        nub.style.transform = '';
      };
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(ev, release);
    }
  }

  clearInput() {
    this.keys.clear();
    this.stick.x = this.stick.y = 0;
    this.stick.sprint = false;
  }

  async init(s) {
    this.applyQuality(s.quality || 'high', false);
    try {
      const gltf = await new GLTFLoader().loadAsync(new URL('../assets/scout.glb', import.meta.url).href);
      setModel(gltf.scene);
      this.canvas.dataset.model = 'glb';
    } catch {
      this.canvas.dataset.model = 'fallback';
    }
    // Render crisp 3D model thumbnails for every item/facility/outfit once scout.glb is loaded.
    generateThumbnails();
    this.resume(s);
    this.last = performance.now();
    this.animate(this.last);
    return this;
  }

  resume(s) {
    if (ENTERABLE_INTERIORS.includes(s.cityMode) && s.rail?.built) {
      if (s.cityMode === 'home' && !s.city?.house) {
        s.cityMode = 'city';
        this.switch(s, 'city');
      } else {
        this.switch(s, s.cityMode);
      }
      return;
    }
    if (s.cityMode === 'city' && s.rail?.built) {
      const pos = s.place?.area === 'city' ? s.place : null;
      this.switch(s, 'city', pos);
      return;
    }
    const pos = s.place?.zone === s.zone && (s.place?.area === 'field' || s.place?.area === 'cave') ? s.place : null;
    this.switch(s, pos?.area === 'cave' ? 'cave' : 'field', pos);
  }

  snapshot() {
    if (!this.hero) return null;
    if (this.battle) return this.previousWalk;
    const p = this.hero.position;
    return {
      zone: this.zone,
      area: this.interiorId || (this.cityArea ? 'city' : this.cavern ? 'cave' : 'field'),
      x: +p.x.toFixed(2),
      z: +p.z.toFixed(2),
      yaw: +this.yaw.toFixed(4),
      heading: +this.hero.rotation.y.toFixed(4),
      pitch: this.pitch,
      distance: this.distance,
    };
  }

  switch(state, mode = 'field', point = null) {
    if (this.hero && !this.battle) this.previousWalk = this.snapshot();
    this.clearInput();
    this.nearest = null;
    this.nearestWild = null;
    this.air = this.verticalSpeed = 0;
    this.particles = [];
    this.wildNodes = [];
    this.patrollers = [];
    this.meteor = null;
    this.activity = null;
    this.events.activityUpdate?.(null);
    this.campSignature = '';
    this.clearLabels();
    disposeScene(this.root);

    this.state = state;
    this.zone = state.zone;
    this.interiorId = ENTERABLE_INTERIORS.includes(mode) ? mode : null;
    this.homeArea = this.interiorId !== null;
    this.cityArea = mode === 'city' || (!this.interiorId && point?.area === 'city');
    this.cavern = !this.cityArea && !this.homeArea && (mode === 'cave' || point?.area === 'cave');
    this.battle = !['field', 'cave', 'city', ...ENTERABLE_INTERIORS].includes(mode) && mode != null;
    if (!this.cityArea) this.ridingScooter = false;
    this.beam = null;
    this.foe = null;
    this.flash = 0;
    this.combatSide = 0;

    this.layout = this.battle
      ? arena(this.zone, this.quality)
      : this.interiorId
        ? interiorScene(this.interiorId, state)
        : this.cityArea
          ? cityField(this.quality, state)
          : this.cavern
            ? cavern(this.zone, this.quality)
            : field(this.zone, this.quality);
    const l = this.layout;
    this.root.add(l.p, l.actors, l.fx);
    this.campGroup = group();
    this.wildGroup = group();
    this.trailGroup = group();
    this.fxParticles = group();
    this.activityGroup = group();
    this.root.add(this.campGroup, this.wildGroup, this.trailGroup, this.fxParticles, this.activityGroup);

    const b = biomes[this.cityArea ? 0 : this.zone];
    if (this.interiorId) {
      this.skyMesh = null;
      this.scene.background = new T.Color(this.interiorId === 'pcshop' || this.interiorId === 'arcade' ? 0x0f172a : 0x263242);
      this.scene.fog = null;
      this.hemi.color.setHex(0xfff7e6);
      this.hemi.groundColor.setHex(0x7c6f64);
      this.hemi.intensity = 1.72;
      this.sun.color.setHex(0xfff4de);
      this.sun.intensity = 1.65;
    } else if (this.cityArea) {
      this.skyMesh = sky(0);
      this.root.add(this.skyMesh);
      this.scene.background = new T.Color(0xbce3f2);
      this.scene.fog = new T.Fog(0xc9e4ef, 95, 290);
      this.hemi.color.setHex(0xfff8eb);
      this.hemi.groundColor.setHex(0x8998a3);
      this.hemi.intensity = 1.62;
      this.sun.color.setHex(0xfff0cc);
      this.sun.intensity = 2.4;
    } else if (!this.cavern) {
      this.skyMesh = sky(this.zone);
      this.root.add(this.skyMesh, mountains(this.zone));
      this.scene.background = new T.Color(b.fog);
      this.scene.fog = new T.Fog(b.fog, 47, 182);
      this.hemi.color.setHex(b.hemi[0]);
      this.hemi.groundColor.setHex(b.hemi[1]);
      this.hemi.intensity = b.hemi[2];
      this.sun.color.setHex(b.sun[0]);
      this.sun.intensity = b.sun[1];
    } else {
      this.skyMesh = null;
      this.scene.background = new T.Color(0x213034);
      this.scene.fog = new T.FogExp2(0x26383e, 0.027);
      this.hemi.color.setHex(0xbde4eb);
      this.hemi.groundColor.setHex(0x6d7985);
      this.hemi.intensity = 1.25;
      this.sun.color.setHex(0xf9dfba);
      this.sun.intensity = 1.25;
      const lantern = new T.PointLight(0xffcf88, 48, 20, 1.75);
      this.root.add(lantern);
      this.headlamp = lantern;
    }

    const defaultPos = this.interiorId
      ? { x: 0, z: this.interiorId === 'home' ? 2.6 : 4.0 }
      : this.cityArea
        ? citySpawn
        : this.cavern
          ? { x: 0, z: 13 }
          : spawn;
    const pos = point && Number.isFinite(point.x) && walkable(point.x, point.z, l) ? point : defaultPos;
    this.hero = put(
      this.root,
      frog(state.skin, 'scout'),
      this.battle ? -1.65 : pos.x,
      0,
      this.battle ? 6.75 : pos.z,
      1.18,
    );
    backpack(this.hero);
    this.legs = animateLegs(this.hero);
    this.workTool = put(this.hero, pickaxe(), 0.42, 0.87, 0.24, 0.84);
    this.workTool.visible = false;
    this.cargo = group();
    for (let i = 0; i < 3; i++)
      box(
        this.cargo,
        (i % 2) * 0.29 - 0.14,
        0.08 + Math.floor(i / 2) * 0.15,
        0.025,
        0.283,
        0.142,
        0.24,
        i % 2 ? 0xc47550 : 0xda8b62,
      );
    put(this.hero, this.cargo, 0, 0.9, 0.5);
    this.cargo.visible = false;
    this.scooterMesh = put(this.hero, scooter3D(true), 0, -0.05, 0.1, 0.95);
    this.scooterMesh.visible = false;
    this.heldProp = group();
    put(this.hero, this.heldProp, 0.44, 0.92, 0.46);
    this.gun = this.hero.getObjectByName('field-rifle');
    this.heroShield = shieldDome();
    this.hero.add(this.heroShield);
    this.hero.traverse((o) => {
      if (o.isMesh && o !== this.heroShield && o.parent !== this.heroShield) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });

    this.yaw = Number.isFinite(point?.yaw) ? point.yaw : this.battle ? -0.19 : 0.035;
    this.pitch = Number.isFinite(point?.pitch) ? clamp(point.pitch, -0.06, 0.92) : this.homeArea ? 0.34 : 0.27;
    this.distance = Number.isFinite(point?.distance)
      ? clamp(point.distance, 4.25, 12.5)
      : this.homeArea
        ? 5.3
        : 7.55;
    this.hero.rotation.y = point?.heading ?? this.yaw + Math.PI;
    this.hero.position.y = ground(this.hero.position.x, this.hero.position.z, l.area);

    if (this.battle) {
      const enemyStyle =
        mode === 'pvp'
          ? 1
          : mode === 'rift'
            ? 3
            : ((this.zone + Number(mode)) % 3) + 1;
      const foeScale = mode === 'rift' && Number(point?.floor) % 5 === 0 ? 1.48 : 1.18;
      this.foe = put(this.root, frog(enemyStyle, 'enemy'), 1.55, 0.22, -6.05, foeScale, -0.237);
      this.foe.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      this.foeShield = shieldDome();
      this.foe.add(this.foeShield);
      this.hero.rotation.y = Math.atan2(
        this.foe.position.x - this.hero.position.x,
        this.foe.position.z - this.hero.position.z,
      );
    } else {
      this.foeShield = null;
      if (!this.cityArea && !this.homeArea) {
        this.syncCamp(state);
        this.populateWilds(true);
      }
    }

    this.lastHud = -1000;
    this.lastTrail = -1000;
    this.canvas.dataset.area = l.area;
    this.canvas.dataset.camera = 'third-person';
    this.resize();
    this.updateCamera(1, true);
    this.pulse(true);
  }

  // Dramatic, unmistakably visible 3D camp expansion buildings & patrolling worker frogs!
  syncCamp(state, celebrateKey = null) {
    if (!this.campGroup || this.battle || this.cityArea || this.homeArea) return;
    this.state = state;
    const c = state.crews || {};
    const mLv = c.miners || 0;
    const hLv = c.haulers || 0;
    const sLv = c.smelter || 0;
    const bLv = c.beacon || 0;
    const mFill = mineHopperCap(state) > 0 ? Math.min(1, (state.hoppers?.mine || 0) / mineHopperCap(state)) : 0;
    const hFill = haulHopperCap(state) > 0 ? Math.min(1, (state.hoppers?.haul || 0) / haulHopperCap(state)) : 0;
    const mStage = mFill > 0.7 ? 2 : mFill > 0.25 ? 1 : 0;
    const hStage = hFill > 0.7 ? 2 : hFill > 0.25 ? 1 : 0;
    const smActive = (state.smelt?.queue || 0) > 0 ? 1 : 0;
    const smReady = (state.smelt?.ready || 0) > 0 ? 1 : 0;
    const fev = feverActive(state) ? 1 : 0;
    const ov = (state.overclock || 0) > 0 ? 1 : 0;
    const railBuilt = state.rail?.built ? 1 : 0;
    const railStep = Math.floor(((state.rail?.funded || 0) / RAIL_COST) * 4);

    const w = state.wonders || {};
    const sig = [
      this.cavern ? 'c' : 'f',
      mLv,
      hLv,
      sLv,
      bLv,
      w.grandmill || 0,
      w.sunforge || 0,
      w.observatory || 0,
      w.sanctum || 0,
      mStage,
      hStage,
      smActive,
      smReady,
      fev,
      ov,
      railBuilt,
      railStep,
      this.zone,
    ].join(':');
    if (sig === this.campSignature && !celebrateKey) return;
    this.campSignature = sig;
    this.patrollers = [];
    disposeScene(this.campGroup);

    const area = this.cavern ? 'cave' : 'field';
    const gem = getZone(this.zone).gem;
    const enableCast = (obj) => {
      obj.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      return obj;
    };

    // 1. Semi-Auto Mining Station + Miner Frogs
    if (mLv > 0) {
      const rigPos = this.cavern ? [-11.5, 4.5, 0.35] : [-35.6, -15.6, 0.45];
      const rig = enableCast(mineRig(mLv, gem, mFill));
      put(this.campGroup, rig, rigPos[0], ground(rigPos[0], rigPos[1], area), rigPos[1], 1, rigPos[2]);

      const minerSpots = this.cavern ? crewCaveMiners : crewFieldMiners;
      const count = Math.min(4, Math.ceil(mLv / 2));
      for (let i = 0; i < count; i++) {
        const [x, z, yaw] = minerSpots[i];
        const f = enableCast(frog((i + 1) % 4, 'worker'));
        put(this.campGroup, f, x, ground(x, z, area), z, 1.0, yaw);
        f.userData.crew = 'miner';
        f.userData.base = f.position.y;
        f.userData.phase = i * 1.7 + 0.4;
      }
      if (celebrateKey === 'miners') {
        this.burst(new T.Vector3(rigPos[0], ground(rigPos[0], rigPos[1], area) + 2.2, rigPos[1]), gem, 28, 'spark');
      }
    }

    // 2. Waterwheel Brickyard Station + Patrolling Hauler Frogs (in outdoor field)
    if (!this.cavern && hLv > 0) {
      const st = enableCast(haulStation(hLv, hFill, ov > 0));
      put(this.campGroup, st, 34.4, ground(34.4, 21.6, area), 21.6, 1.04, -0.35);

      const count = Math.min(4, Math.ceil(hLv / 2));
      for (let i = 0; i < count; i++) {
        const [a, b] = haulerPatrols[i];
        const f = enableCast(frog((i + 2) % 4, 'worker'));
        // Attach visible brick cargo in front of each hauling frog!
        const load = group();
        for (let k = 0; k < 2; k++) box(load, 0, 0.12 + k * 0.16, 0, 0.46, 0.14, 0.32, k ? 0xd48559 : 0xbd6e48);
        put(f, load, 0, 0.85, 0.48);
        put(this.campGroup, f, a[0], ground(a[0], a[1], area), a[1], 0.98, 0);
        this.patrollers.push({ obj: f, a, b, speed: 0.28 + i * 0.04, phase: i * 1.5 });
      }
      if (celebrateKey === 'haulers') {
        this.burst(new T.Vector3(34.4, ground(34.4, 21.6, area) + 2.2, 21.6), 0xffd864, 28, 'spark');
      }
    }

    // 3. Blazing Smelter Complex beside Forge (in outdoor field)
    if (!this.cavern && (sLv > 0 || smActive || smReady)) {
      const sm = enableCast(smelterComplex(Math.max(1, sLv), smActive > 0, smReady > 0));
      put(this.campGroup, sm, -20.2, ground(-20.2, -11.4, area), -11.4, 1.02, 0.25);
      if (celebrateKey === 'smelter') {
        this.burst(new T.Vector3(-20.2, ground(-20.2, -11.4, area) + 2.6, -11.4), 0xff8a3d, 30, 'spark');
      }
    }

    // 4. Crystal Resonance Tower right in the central village plaza!
    if (bLv > 0) {
      const bSpots = this.cavern ? [[0, -9.5]] : [[0.5, -13.5]];
      for (const [x, z] of bSpots) {
        const tower = resonanceTower(bLv, gem, fev > 0);
        enableCast(tower.root);
        put(this.campGroup, tower.root, x, ground(x, z, area), z, 1.08);
        if (celebrateKey === 'beacon') {
          this.burst(new T.Vector3(x, ground(x, z, area) + 3.2, z), gem, 34, 'spark');
        }
      }
    }

    // 5. Monumental 3D Camp Wonders rising in the village!
    if (!this.cavern) {
      const wonderSpots = {
        grandmill: [17.5, -1.5, -0.35],
        sunforge: [-29.5, -13.5, 0.3],
        observatory: [-15.5, -33.5, 0.15],
        sanctum: [9.0, -24.5, -0.2],
      };
      for (const [wid, [wx, wz, wyaw]] of Object.entries(wonderSpots)) {
        const stage = w[wid] || 0;
        if (stage <= 0) continue;
        const wm = enableCast(wonderModel(wid, stage));
        put(this.campGroup, wm, wx, ground(wx, wz, area), wz, 1.0, wyaw);
        if (celebrateKey === 'wonder-' + wid) {
          this.burst(new T.Vector3(wx, ground(wx, wz, area) + 4.5, wz), 0xffe26a, 44, 'spark');
        }
      }

      // 6. North High-Speed Rail Station heading UP to the City!
      const rBuilt = Boolean(state.rail?.built);
      const rPct = Math.min(1, (state.rail?.funded || 0) / RAIL_COST);
      const rs = enableCast(railStationModel(rBuilt, rPct));
      put(this.campGroup, rs, -14, ground(-14, -55.5, area), -55.5, 1.0, 0);
      if (celebrateKey === 'rail') {
        this.burst(new T.Vector3(-14, ground(-14, -55.5, area) + 4.8, -55.5), 0x38bdf8, 52, 'spark');
      }
    }
  }

  populateWilds(initial = false) {
    if (!this.wildGroup || this.battle) return;
    const spots = this.cavern ? wildCaveSpots : wildFieldSpots;
    const targetCount = Math.min(
      spots.length,
      (this.cavern ? 5 : 9) + Math.floor((this.state?.crews?.beacon || 0) / 3),
    );
    const used = new Set(this.wildNodes.map((n) => n.spotIdx));
    const gem = getZone(this.zone).gem;

    const addSpot = (spot, idx) => {
      if (used.has(idx) || !walkable(spot.x, spot.z, this.layout, 0.22)) return;
      used.add(idx);
      const obj = spot.kind === 'chest' ? treasureChest() : wildCrystal(gem);
      obj.traverse((o) => {
        if (o.isMesh && o !== obj.userData.halo) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      const y = ground(spot.x, spot.z, this.layout.area);
      put(this.wildGroup, obj, spot.x, y, spot.z, 1, Math.random() * 6.28);
      this.wildNodes.push({
        id: 'wild-' + idx + '-' + Math.floor(Math.random() * 9999),
        spotIdx: idx,
        x: spot.x,
        y,
        z: spot.z,
        kind: spot.kind,
        obj,
        phase: Math.random() * 6.28,
      });
    };

    // Always ensure starter crystals right ahead of spawn exist for new players!
    if (initial && !this.cavern && (this.state?.counts?.forage || 0) < 3) {
      starterWildSpots.forEach((s, idx) => addSpot(s, idx));
    }

    const candidates = spots.map((s, idx) => ({ ...s, idx })).filter((s) => !used.has(s.idx));
    while (this.wildNodes.length < targetCount && candidates.length) {
      const pick = Math.floor(Math.random() * candidates.length);
      const spot = candidates.splice(pick, 1)[0];
      addSpot(spot, spot.idx);
    }
  }

  spawnMeteor() {
    if (this.cavern || this.battle || this.meteor || !this.wildGroup) return null;
    const pick = meteorSpots[Math.floor(Math.random() * meteorSpots.length)];
    const y = ground(pick.x, pick.z, 'field');
    const obj = meteorModel(0xff75e8);
    put(this.wildGroup, obj, pick.x, y, pick.z, 1.05, Math.random() * 6.28);
    this.meteor = { x: pick.x, y, z: pick.z, hp: 3, maxHp: 3, obj, ttl: 55 };
    this.burst(new T.Vector3(pick.x, y + 1.2, pick.z), 0xff8df0, 26, 'spark');
    return this.meteor;
  }

  hitMeteor() {
    if (!this.meteor) return;
    const m = this.meteor;
    m.hp--;
    const pos = new T.Vector3(m.x, m.y + 1.1, m.z);
    this.burst(pos, 0xff94f2, m.hp <= 0 ? 36 : 16, 'spark');
    this.shake = m.hp <= 0 ? 0.24 : 0.1;
    const screen = this.project(pos);
    if (m.hp <= 0) {
      this.wildGroup.remove(m.obj);
      this.meteor = null;
      this.events.forage?.('meteor', screen);
    } else {
      m.obj.scale.setScalar(0.95 + m.hp * 0.06);
      this.events.meteorHit?.(m.hp, screen);
    }
    this.pulse(true);
  }

  harvestWild(node) {
    if (!node) return;
    const idx = this.wildNodes.indexOf(node);
    if (idx < 0) return;
    this.wildNodes.splice(idx, 1);
    const pos = new T.Vector3(node.x, node.y + 0.85, node.z);
    const screen = this.project(pos);
    this.burst(pos, node.kind === 'chest' ? 0xffd864 : getZone(this.zone).gem, 20, node.kind);
    this.wildGroup.remove(node.obj);
    if (this.nearestWild === node) this.nearestWild = null;
    this.events.forage?.(node.kind, screen);
    this.pulse(true);
  }

  // Short left-click action (replaces click-to-walk): tactile active swing/harvest without accidentally popping camp modals!
  swingAction() {
    if (this.battle || !this.hero) return;
    if (this.cityArea || this.homeArea) {
      if (this.nearest) this.events.use(this.nearest);
      return;
    }
    this.swingTime = 0.34;
    if (this.meteor && Math.hypot(this.hero.position.x - this.meteor.x, this.hero.position.z - this.meteor.z) < 4.2) {
      this.hitMeteor();
      return;
    }
    if (this.nearestWild) {
      this.harvestWild(this.nearestWild);
      return;
    }
    this.events.swing?.();
  }

  burst(origin, color = 0xffe082, count = 14, kind = 'spark') {
    if (!this.fxParticles || this.reduced) return;
    const scaleCount = this.quality === 'low' ? Math.max(4, Math.floor(count * 0.5)) : count;
    const mat = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
    for (let i = 0; i < scaleCount; i++) {
      const m = new T.Mesh(this.particleGeo, mat);
      m.position.copy(origin);
      const ang = Math.random() * Math.PI * 2;
      const spd = (kind === 'dust' ? 1.1 : 2.8) + Math.random() * (kind === 'dust' ? 1.2 : 3.4);
      const vy = (kind === 'dust' ? 0.9 : 3.8) + Math.random() * (kind === 'dust' ? 0.9 : 3.6);
      const scale = kind === 'dust' ? 0.52 + Math.random() * 0.42 : 0.68 + Math.random() * 0.85;
      m.scale.setScalar(scale);
      this.fxParticles.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy,
        vz: Math.sin(ang) * spd,
        life: kind === 'dust' ? 0.4 : 0.78 + Math.random() * 0.3,
        max: kind === 'dust' ? 0.4 : 1.0,
        gravity: kind === 'dust' ? 2.5 : 10.5,
      });
    }
  }

  celebrate(color = 0xffe178, count = 16) {
    if (!this.hero) return;
    const pos = this.hero.position.clone();
    pos.y += 1.25;
    this.burst(pos, color, count, 'spark');
  }

  project(vec3) {
    if (!this.cam) return null;
    this.proj.copy(vec3).project(this.cam);
    if (this.proj.z < -1 || this.proj.z > 1) return null;
    return { x: (this.proj.x + 1) * 50, y: (1 - this.proj.y) * 50 };
  }

  heroScreen() {
    if (!this.hero) return { x: 50, y: 45 };
    const p = this.hero.position.clone();
    p.y += 2.35;
    return this.project(p) || { x: 50, y: 45 };
  }

  foeScreen() {
    if (!this.foe) return { x: 52, y: 38 };
    const p = this.foe.position.clone();
    p.y += 2.35;
    return this.project(p) || { x: 52, y: 38 };
  }

  arrivalPose(id) {
    const presets = {
      shop: { x: -8.6, z: -0.6, yaw: 0.25 },
      forge: { x: -21.2, z: -6.8, yaw: 0.42 },
      portal: { x: 27.6, z: -35.6, yaw: -0.1 },
      mine: { x: -36.4, z: -17.4, yaw: 0.48 },
      haul: { x: 38.2, z: 21.8, yaw: -0.35 },
      train: { x: 28.0, z: 36.2, yaw: 0.08 },
      travel: { x: 50.6, z: -23.5, yaw: -0.3 },
      rail: { x: -14.0, z: -48.5, yaw: 0.0 },
    };
    if (presets[id]) return presets[id];
    const pt = this.layout?.sites[id] || sites[id] || citySites[id] || spawn;
    return { x: pt.x, z: pt.z, yaw: 0.035 };
  }

  returnToField(id) {
    this.switch(this.state, 'field', this.arrivalPose(id));
  }

  teleport(id) {
    if (this.battle) return;
    const pt = this.layout?.sites[id];
    if (!pt) return;
    const pose = this.cavern || this.cityArea || this.homeArea ? { x: pt.x, z: pt.z, yaw: 0.035 } : this.arrivalPose(id);
    this.hero.position.set(pose.x, ground(pose.x, pose.z, this.layout.area), pose.z);
    this.yaw = pose.yaw;
    this.hero.rotation.y = pose.yaw + Math.PI;
    this.celebrate(this.cityArea ? 0x38bdf8 : getZone(this.zone).gem, 16);
    this.updateCamera(1, true);
    this.pulse(true);
  }

  returnFromBattle() {
    const s = this.previousWalk;
    this.switch(this.state, s?.area === 'cave' ? 'cave' : 'field', s);
  }

  refreshOutfit() {
    const p = this.snapshot();
    this.switch(this.state, p?.area ?? 'field', p);
  }

  refreshInterior(state) {
    if (!this.interiorId) return;
    const p = this.snapshot();
    const keepBench = this.activity?.kind === 'pcbench';
    const keepYaw = this.yaw;
    const keepPitch = this.pitch;
    this.switch(state, this.interiorId, p);
    if (keepBench) {
      this.setPcBenchCam(true);
      this.yaw = keepYaw;
      this.pitch = keepPitch;
    }
  }

  toggleScooter(force = null) {
    if (!this.cityArea) {
      this.ridingScooter = false;
      return false;
    }
    this.ridingScooter = force === null ? !this.ridingScooter : Boolean(force);
    if (this.scooterMesh) this.scooterMesh.visible = this.ridingScooter;
    this.celebrate(0xfacc15, 10);
    return this.ridingScooter;
  }

  setHeldProp(kind) {
    if (!this.heldProp) return;
    this.heldProp.clear();
    if (!kind) return;
    if (kind === 'rod') {
      const rod = fishingRod3D();
      rod.rotation.x = 0.25;
      this.heldProp.add(rod);
    } else {
      const item = food3D(kind);
      item.scale.setScalar(0.56);
      this.heldProp.add(item);
    }
  }

  startFerrisRide() {
    if (!this.cityArea || !this.layout?.ferrisGondolas?.length) return false;
    this.ridingScooter = false;
    if (this.scooterMesh) this.scooterMesh.visible = false;
    this.activity = { kind: 'ferris', elapsed: 0, duration: 13.0, gondolaIdx: 0 };
    this.yaw = -0.85;
    this.pitch = 0.14;
    this.distance = 11.5;
    this.events.activityUpdate?.(this.activity);
    return true;
  }

  stopFerrisRide(completed = false) {
    if (this.activity?.kind !== 'ferris') return;
    this.activity = null;
    this.hero.position.set(-84, 0, -28);
    this.hero.rotation.set(0, 0.3, 0);
    this.distance = 7.55;
    this.pitch = 0.27;
    this.updateCamera(1, true);
    this.events.activityUpdate?.(null);
    if (completed) {
      this.celebrate(0xf472b6, 32);
      this.events.activityDone?.('ferris');
    }
  }

  startSwimCourse() {
    if (!this.cityArea || !this.layout?.poolCheckpoints?.length) return false;
    this.ridingScooter = false;
    if (this.scooterMesh) this.scooterMesh.visible = false;
    this.hero.position.set(65, -0.62, -62);
    this.hero.rotation.y = Math.PI / 2;
    this.yaw = -Math.PI / 2;
    this.pitch = 0.36;
    this.activity = { kind: 'swim', step: 0, total: this.layout.poolCheckpoints.length, elapsed: 0 };
    this.layout.poolCheckpoints.forEach((cp, i) => {
      cp.mesh.visible = true;
      cp.mesh.material.color.setHex(i === 0 ? 0xfacc15 : 0x38bdf8);
      cp.mesh.scale.setScalar(i === 0 ? 1.15 : 0.72);
    });
    this.events.activityUpdate?.(this.activity);
    return true;
  }

  stopSwimCourse(completed = false) {
    if (this.activity?.kind !== 'swim') return;
    const elapsed = this.activity.elapsed;
    this.activity = null;
    this.hero.rotation.x = 0;
    this.layout?.poolCheckpoints?.forEach((cp) => (cp.mesh.visible = false));
    this.events.activityUpdate?.(null);
    if (completed) {
      this.celebrate(0x22d3ee, 36);
      this.events.activityDone?.('swim', { elapsed });
    }
  }

  startFishing3D() {
    if (!this.cityArea || !this.activityGroup) return false;
    this.ridingScooter = false;
    if (this.scooterMesh) this.scooterMesh.visible = false;
    this.hero.position.set(111.2, 0.26, 8);
    this.hero.rotation.set(0, Math.PI / 2, 0);
    this.yaw = -1.18;
    this.pitch = 0.28;
    this.distance = 8.4;
    this.setHeldProp('rod');
    this.activityGroup.clear();
    this.activity = { kind: 'fish', phase: 'idle', bobber: null, line: null, fishObj: null, bx: 120, bz: 8 };
    this.updateCamera(1, true);
    return true;
  }

  castFishing3D(power = 0.6) {
    if (this.activity?.kind !== 'fish' || !this.activityGroup) return;
    this.activityGroup.clear();
    const bx = 115.5 + power * 11.5;
    const bz = 8 + (Math.random() - 0.5) * 3.0;
    const bob = group();
    mesh(bob, new T.SphereGeometry(0.24, 10, 8), 0xef4444, 0, 0.1, 0);
    mesh(bob, new T.SphereGeometry(0.22, 10, 8), 0xffffff, 0, -0.06, 0);
    const ring = new T.Mesh(new T.TorusGeometry(0.55, 0.04, 6, 18), new T.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.75 }));
    ring.rotation.x = Math.PI / 2;
    bob.add(ring);
    bob.userData.ring = ring;
    bob.position.set(bx, -0.22, bz);
    this.activityGroup.add(bob);
    const lineGeo = new T.BufferGeometry().setFromPoints([
      new T.Vector3(112.8, 2.25, 8.2),
      new T.Vector3((112.8 + bx) * 0.5, 1.4, (8.2 + bz) * 0.5),
      new T.Vector3(bx, -0.1, bz),
    ]);
    const line = new T.Line(lineGeo, new T.LineBasicMaterial({ color: 0xe0f2fe }));
    this.activityGroup.add(line);
    this.activity.phase = 'waiting';
    this.activity.bobber = bob;
    this.activity.line = line;
    this.activity.bx = bx;
    this.activity.bz = bz;
    this.burst(new T.Vector3(bx, -0.1, bz), 0xbae6fd, 16, 'spark');
  }

  biteFishing3D() {
    if (this.activity?.kind !== 'fish') return;
    this.activity.phase = 'bite';
    this.burst(new T.Vector3(this.activity.bx, 0.1, this.activity.bz), 0x7dd3fc, 28, 'spark');
    this.shake = 0.18;
  }

  catchFishing3D(fishId) {
    if (this.activity?.kind !== 'fish' || !this.activityGroup) return;
    this.activity.phase = 'caught';
    const fObj = fish3D(fishId);
    fObj.scale.setScalar(0.95);
    fObj.position.set(this.activity.bx, 0.2, this.activity.bz);
    this.activityGroup.add(fObj);
    this.activity.fishObj = fObj;
    this.activity.leapT = 0;
    this.burst(new T.Vector3(this.activity.bx, 0.6, this.activity.bz), 0xfde047, 32, 'spark');
  }

  stopFishing3D() {
    if (this.activity?.kind !== 'fish') return;
    this.activity = null;
    this.setHeldProp(null);
    this.activityGroup?.clear();
    this.distance = 7.55;
    this.pitch = 0.27;
  }

  setPcBenchCam(active) {
    if (active && this.layout?.pcBenchAnchor) {
      this.activity = { kind: 'pcbench', anchor: this.layout.pcBenchAnchor };
      this.yaw = 0.28;
      this.pitch = 0.24;
      this.distance = 3.25;
      this.updateCamera(1, true);
    } else if (this.activity?.kind === 'pcbench') {
      this.activity = null;
      this.distance = this.interiorId ? 5.3 : 7.55;
      this.pitch = 0.32;
      this.updateCamera(1, true);
    }
  }

  startSceneAction(kind, duration = 2.5, extra = null) {
    if (!this.hero) return;
    if (kind === 'sleep' && this.layout?.bedPos) {
      this.hero.position.set(this.layout.bedPos.x, 0.92, this.layout.bedPos.z);
      this.hero.rotation.set(-Math.PI / 2, 0, 0);
    } else if (kind === 'scan' && this.layout?.scanPos) {
      this.hero.position.set(this.layout.scanPos.x, 0.3, this.layout.scanPos.z);
      this.hero.rotation.set(0, 0, 0);
    } else if (kind === 'eat') {
      this.setHeldProp(extra?.foodId || 'boba');
    }
    this.activity = { kind, elapsed: 0, duration, extra };
    this.events.activityUpdate?.(this.activity);
  }

  resize() {
    const w = this.canvas.clientWidth || 1,
      h = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.fov = w / h < 0.85 ? 63 : 53;
    this.cam.updateProjectionMatrix();
  }

  jump() {
    if (!this.battle && !this.air && !this.verticalSpeed) {
      this.verticalSpeed = 5.95;
      const p = this.hero.position.clone();
      p.y += 0.1;
      this.burst(p, 0xe8dec2, 6, 'dust');
    }
  }

  // Set 3D golden ground breadcrumb trail toward a facility, nearest wild crystal, or meteor!
  setGuide(target) {
    this.guideTarget = target;
    this.lastTrail = -1000;
    this.rebuildTrail();
  }

  resolveGuideCoords() {
    if (!this.guideTarget || this.battle || !this.hero) return null;
    if (this.guideTarget === 'meteor' && this.meteor) return { x: this.meteor.x, z: this.meteor.z, name: '流星陨晶' };
    if (this.guideTarget === 'wild') {
      let best = null,
        bd = Infinity;
      const p = this.hero.position;
      for (const n of this.wildNodes) {
        const d = Math.hypot(n.x - p.x, n.z - p.z);
        if (d < bd) {
          bd = d;
          best = n;
        }
      }
      if (best) return { x: best.x, z: best.z, name: best.kind === 'chest' ? '河畔宝箱' : '发光晶簇' };
      return null;
    }
    const s = this.layout?.sites[this.guideTarget];
    if (s) return { x: s.x, z: s.z, name: this.siteName(this.guideTarget) };
    return null;
  }

  rebuildTrail() {
    if (!this.trailGroup || !this.hero) return;
    this.trailGroup.clear();
    const goal = this.resolveGuideCoords();
    if (!goal) return;
    const p = this.hero.position;
    if (Math.hypot(goal.x - p.x, goal.z - p.z) < 3.2) return;
    const pts = [[p.x, p.z], ...route(p.x, p.z, goal.x, goal.z, this.layout)];
    if (pts.length < 2) pts.push([goal.x, goal.z]);
    const area = this.layout.area;
    let accum = 1.6;
    let beadIdx = 0;
    for (let i = 1; i < pts.length && beadIdx < 24; i++) {
      const [ax, az] = pts[i - 1],
        [bx, bz] = pts[i];
      const segLen = Math.hypot(bx - ax, bz - az);
      if (segLen < 0.1) continue;
      let d = accum;
      while (d < segLen && beadIdx < 24) {
        const f = d / segLen;
        const x = ax + (bx - ax) * f;
        const z = az + (bz - az) * f;
        const m = new T.Mesh(this.crumbGeo, this.crumbMat);
        m.position.set(x, ground(x, z, area) + 0.42, z);
        m.scale.set(0.7, 0.7, 1.35);
        m.rotation.y = Math.atan2(bx - ax, bz - az);
        m.userData.idx = beadIdx;
        m.userData.baseY = m.position.y;
        this.trailGroup.add(m);
        beadIdx++;
        d += 2.3;
      }
      accum = d - segLen;
    }
  }

  use() {
    if (this.battle) return;
    this.swingTime = 0.34;
    if (this.meteor && Math.hypot(this.hero.position.x - this.meteor.x, this.hero.position.z - this.meteor.z) < 4.2) {
      this.hitMeteor();
      return;
    }
    if (this.nearestWild) {
      this.harvestWild(this.nearestWild);
      return;
    }
    if (this.nearest) this.events.use(this.nearest);
  }

  setCombatSide(side) {
    if (!this.battle || side === this.combatSide) return;
    this.combatSide = side;
    this.updateCamera(1, true);
  }

  setDuelGuard(guarded = [false, false]) {
    if (this.heroShield) this.heroShield.visible = !!guarded[0];
    if (this.foeShield) this.foeShield.visible = !!guarded[1];
  }

  shoot(side, quality) {
    if (!this.foe) return;
    this.hitSide = 1 - side;
    this.flash = 0.36;
    this.shake = quality > 0.9 ? 0.28 : 0.14;
    const a = (side ? this.foe : this.hero).position.clone(),
      b = (side ? this.hero : this.foe).position.clone();
    a.y += 1.15;
    b.y += 1.29;
    if (this.beam) this.root.remove(this.beam);
    this.beam = pole(
      this.root,
      a.toArray(),
      b.toArray(),
      quality > 0.9 ? 0.08 : 0.042,
      quality > 0.9 ? 0xfff0a3 : 0xf4b678,
    );
    this.burst(b, quality > 0.9 ? 0xffe474 : 0xff9259, quality > 0.9 ? 22 : 12, 'spark');
  }

  updateCamera(dt, instant = false) {
    if (this.activity?.kind === 'pcbench' && this.activity.anchor) {
      const a = this.activity.anchor;
      const r = clamp(this.distance, 2.2, 5.5);
      const sn = Math.sin(this.yaw),
        cs = Math.cos(this.yaw),
        dy = clamp(this.pitch, 0.02, 0.78);
      this.pivot.set(a.x, a.y, a.z);
      this.desired.set(a.x + sn * Math.cos(dy) * r, a.y + Math.sin(dy) * r, a.z + cs * Math.cos(dy) * r);
      this.cam.position.lerp(this.desired, instant ? 1 : 1 - Math.exp(-dt * 12));
      this.cam.lookAt(this.pivot);
      this.cam.updateMatrixWorld();
      return;
    }
    const actor = this.battle && this.combatSide ? this.foe : this.hero,
      p = actor?.position;
    if (!p) return;
    if (this.battle) {
      const other = actor === this.hero ? this.foe : this.hero;
      this.yaw = Math.atan2(p.x - other.position.x, p.z - other.position.z) - 0.13;
    }
    const yaw = this.yaw,
      sn = Math.sin(yaw),
      cs = Math.cos(yaw),
      dy = this.battle ? 0.18 : this.pitch,
      r = this.battle ? 4.65 : this.distance;
    const base = this.activity?.kind === 'ferris' ? p.y : ground(p.x, p.z, this.layout.area);
    this.pivot.set(p.x, base + 1.48 + this.air * 0.72, p.z);
    if (instant) this.target.copy(this.pivot);
    else this.target.lerp(this.pivot, 1 - Math.exp(-dt * 14));
    const ox = sn * Math.cos(dy) * r,
      oz = cs * Math.cos(dy) * r,
      oy = 0.34 + Math.sin(dy) * r;
    this.desired.copy(this.target).add(new T.Vector3(ox, oy, oz));
    if (!this.battle) {
      // Shorten boom against solid terrain & buildings (trees use smooth foliage dither-fade instead!).
      const l = this.layout,
        near = l.blocks.filter(
          (o) => !o.tree && Math.abs(o.x - p.x) < r + o.rx + 1 && Math.abs(o.z - p.z) < r + o.rz + 1,
        );
      for (let i = 1; i <= 16; i++) {
        const f = i / 16,
          x = this.target.x + ox * f,
          z = this.target.z + oz * f,
          y = this.target.y + oy * f;
        if (
          y < ground(x, z, l.area) + 0.34 ||
          near.some(
            (o) =>
              Math.abs(x - o.x) < o.rx + 0.2 &&
              Math.abs(z - o.z) < o.rz + 0.2 &&
              y < ground(o.x, o.z, l.area) + o.h + 0.15,
          )
        ) {
          const safe = Math.max(0.22, (i - 1) / 16);
          this.desired.set(this.target.x + ox * safe, this.target.y + oy * safe, this.target.z + oz * safe);
          break;
        }
      }
    }
    if (this.battle) {
      this.desired.x += cs * 0.83;
      this.desired.z -= sn * 0.83;
    }
    if (this.shake > 0.001) {
      this.desired.x += (Math.random() - 0.5) * this.shake;
      this.desired.y += (Math.random() - 0.5) * this.shake * 0.7;
      this.shake = Math.max(0, this.shake - dt * 1.4);
    }
    this.cam.position.copy(this.desired);
    this.look.copy(this.target);
    const lead = this.battle ? 5.8 : 2.8;
    this.look.x -= sn * lead;
    this.look.z -= cs * lead;
    this.look.y += this.battle ? 0.06 : 0.53;
    this.cam.lookAt(this.look);
    this.cam.updateMatrixWorld();

    // Update foliage dither-fade uniforms every frame!
    foliageUniforms.uCam.value.copy(this.cam.position);
    foliageUniforms.uHero.value.set(p.x, p.y + 1.25, p.z);
    foliageUniforms.uFade.value = this.battle ? 0.0 : 1.0;
  }

  movePlayer(dt, t, paused) {
    if (['ferris', 'fish', 'pcbench', 'sleep', 'scan'].includes(this.activity?.kind)) return;
    let lateral = 0,
      forward = 0;
    const p = this.hero.position,
      l = this.layout;
    if (!paused) {
      lateral = Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA')) + this.stick.x;
      forward = Number(this.keys.has('KeyW')) - Number(this.keys.has('KeyS')) - this.stick.y;
      this.yaw += (Number(this.keys.has('ArrowLeft')) - Number(this.keys.has('ArrowRight'))) * dt * 1.9;
      this.pitch = clamp(
        this.pitch + (Number(this.keys.has('ArrowDown')) - Number(this.keys.has('ArrowUp'))) * dt,
        -0.06,
        0.92,
      );
    }
    const sy = Math.sin(this.yaw),
      cy = Math.cos(this.yaw);
    let dx = cy * lateral - sy * forward,
      dz = -sy * lateral - cy * forward;
    const bootMult = (1 + 0.12 * (this.state?.relics?.boots || 0)) * (feverActive(this.state || {}) ? 1.18 : 1);
    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.stick.sprint;
    const inPool = this.cityArea && ground(p.x, p.z, 'city') < -0.2;
    if (inPool && this.ridingScooter) {
      this.ridingScooter = false;
      if (this.scooterMesh) this.scooterMesh.visible = false;
    }
    const onScooter = this.cityArea && this.ridingScooter && !inPool;
    const speed = inPool
      ? 6.2
      : onScooter
        ? 14.8
        : (sprinting ? 10.8 : 6.8) * (this.cityArea ? 1.12 : bootMult);
    const length = Math.hypot(dx, dz),
      moving = length > 0.035;
    if (moving) {
      const step = speed * dt * Math.min(1, length);
      dx /= length;
      dz /= length;
      const nx = p.x + dx * step,
        nz = p.z + dz * step;
      if (walkable(nx, nz, l)) {
        p.x = nx;
        p.z = nz;
      } else if (walkable(nx, p.z, l)) {
        p.x = nx;
      } else if (walkable(p.x, nz, l)) {
        p.z = nz;
      }
      const facing = Math.atan2(dx, dz);
      this.hero.rotation.y += angle(this.hero.rotation.y, facing) * (1 - Math.exp(-dt * 14));
      this.stepDust += dt * (inPool ? 2.4 : sprinting ? 1.8 : 0.7);
      if (this.stepDust > 0.34 && this.air <= 0.05) {
        this.stepDust = 0;
        const foot = p.clone();
        foot.y += inPool ? 0.48 : 0.08;
        this.burst(foot, inPool ? 0x7dd3fc : 0xe2d5b2, inPool ? 4 : 2, 'dust');
      }
    }
    if (!paused) {
      const wasAir = this.air > 0.25;
      this.air = Math.max(0, this.air + this.verticalSpeed * dt);
      this.verticalSpeed = this.air > 0 ? this.verticalSpeed - 15.8 * dt : 0;
      if (wasAir && this.air === 0) {
        const foot = p.clone();
        foot.y += 0.08;
        this.burst(foot, 0xe8dec2, 5, 'dust');
      }
    }
    this.swingTime = Math.max(0, this.swingTime - dt);
    this.footTime += moving ? dt * speed * 2.1 : 0;
    this.legs.phase.value = this.footTime;
    this.legs.strength.value += (Number(moving) - this.legs.strength.value) * (1 - Math.exp(-dt * 12));
    const floor = ground(p.x, p.z, l.area);
    const swimBob = inPool ? Math.sin(t * 5.2) * 0.08 : 0;
    const scootLift = onScooter ? 0.36 : 0;
    p.y =
      floor +
      this.air +
      swimBob +
      scootLift +
      (this.reduced || onScooter ? 0 : this.legs.strength.value * 0.055 * Math.abs(Math.sin(this.footTime)));
    this.hero.rotation.x = inPool && moving ? 0.45 : 0;
    if (this.scooterMesh) this.scooterMesh.visible = onScooter;
    const swinging = this.swingTime > 0 && !this.cityArea && !this.homeArea;
    const working = (this.cavern && this.state.job === 'mine') || swinging;
    const cityBricks = this.cityArea && Boolean(this.state?.city?.brick?.carrying);
    const haul =
      cityBricks ||
      (!swinging &&
        !this.cityArea &&
        !this.homeArea &&
        this.state.job === 'haul' &&
        !this.cavern &&
        Math.hypot(p.x - sites.haul.x, p.z - sites.haul.z) < 7);
    this.workTool.visible = working;
    this.cargo.visible = haul;
    if (this.gun) this.gun.visible = !working && !haul && !this.cityArea && !this.homeArea;
    if (swinging) {
      this.workTool.rotation.x = Math.sin((this.swingTime / 0.34) * Math.PI) * 1.45;
    } else if (working) {
      this.workTool.rotation.x = Math.sin(t * 4.8) * 0.68;
      this.hero.rotation.z = moving ? 0 : Math.sin(t * 4.8) * 0.03;
    } else this.hero.rotation.z = 0;
    if (this.cavern && this.headlamp) this.headlamp.position.set(p.x, p.y + 2.1, p.z + 1);
  }

  view() {
    const p = this.hero?.position || spawn;
    const wilds = this.wildNodes.map((n) => ({ x: n.x, z: n.z, kind: n.kind }));
    if (this.meteor) wilds.push({ x: this.meteor.x, z: this.meteor.z, kind: 'meteor' });
    return {
      x: p.x,
      z: p.z,
      yaw: this.yaw,
      zone: this.zone,
      area: this.layout?.area || 'field',
      interiorId: this.interiorId || 'home',
      mark: typeof this.guideTarget === 'string' && this.layout?.sites[this.guideTarget] ? this.guideTarget : null,
      wilds,
    };
  }

  clearLabels() {
    if (!this.labelRoot) return;
    this.labelRoot.innerHTML = '';
    this.labelPool.clear();
  }

  // 60fps real-time projected floating 3D world labels (GPU transform, zero stutter!).
  updateWorldLabels() {
    if (!this.labelRoot || !this.hero || !this.cam) return;
    if (this.battle || ['ferris', 'fish', 'pcbench'].includes(this.activity?.kind)) {
      this.labelRoot.hidden = true;
      return;
    }
    this.labelRoot.hidden = false;
    const w = this.canvas.clientWidth || 1,
      h = this.canvas.clientHeight || 1;
    const hp = this.hero.position;
    const activeIds = new Set();

    const showLabel = (id, wx, wy, wz, text, sub, accent, priority = false) => {
      const dist = Math.hypot(wx - hp.x, wz - hp.z);
      const maxD = priority ? 95 : 46;
      if (dist > maxD) return;
      this.proj.set(wx, wy, wz).project(this.cam);
      if (this.proj.z < -1 || this.proj.z > 1 || Math.abs(this.proj.x) > 1.04 || Math.abs(this.proj.y) > 1.04) return;
      activeIds.add(id);
      let el = this.labelPool.get(id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'wLabel';
        this.labelRoot.appendChild(el);
        this.labelPool.set(id, el);
      }
      el.className = 'wLabel' + (priority ? ' priority' : '');
      el.style.setProperty('--accent', accent || '#ffd978');
      const sx = (this.proj.x * 0.5 + 0.5) * w;
      const sy = (-this.proj.y * 0.5 + 0.5) * h;
      el.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) translate(-50%,-100%)';
      const fade = priority ? 1 : clamp(1 - (dist - 24) / 22, 0.25, 1);
      el.style.opacity = fade.toFixed(2);
      const distStr = dist >= 6 ? ' · ' + Math.round(dist) + 'm' : '';
      const html = '<b>' + text + '</b>' + (sub ? '<em>' + sub + '</em>' : '') + (distStr ? '<small>' + distStr + '</small>' : '');
      if (el.dataset.h !== html) {
        el.innerHTML = html;
        el.dataset.h = html;
      }
    };

    const s = this.state;
    const mReady = (s.hoppers?.mine || 0) >= Math.max(2, Math.floor(mineHopperCap(s) * 0.5));
    const hReady = (s.hoppers?.haul || 0) >= Math.max(15, Math.floor(haulHopperCap(s) * 0.5));
    const smReady = (s.smelt?.ready || 0) > 0;
    const area = this.layout.area;

    const del = s.city?.delivery;
    for (const [id, site] of Object.entries(this.layout.sites)) {
      let badge = '';
      if (area === 'field') {
        if (id === 'mine' && mReady) badge = '📦 可收矿';
        else if (id === 'haul' && hReady) badge = '💰 领工钱';
        else if (id === 'forge' && smReady) badge = '🔥 锭已出炉';
        else if (id === 'shop' && s.hotOre >= 0) badge = '热销+45%';
        else if (id === 'rail') badge = s.rail?.built ? '🚄 乘车去城市' : 'Lv.35 + 1亿建高铁';
      } else if (area === 'city') {
        if (del && !del.picked && del.pickup === id) badge = '外卖取餐';
        else if (del && del.picked && del.dropoff === id) badge = '外卖送达';
        else if (id === 'brickWall' && s.city?.brick?.carrying) badge = '卸砖砌墙';
        else if (id === 'brickPile' && !s.city?.brick?.carrying) badge = '抱砖打工';
        else if (id === 'realty' && s.city?.house) badge = '走进我家';
        else if (['tea', 'pcshop', 'bank', 'hospital', 'arcade'].includes(id)) badge = '可入内景';
        else if (id === 'amusement') badge = '真实登舱';
        else if (id === 'pool') badge = '下水畅游';
        else if (id === 'station') badge = '返营高铁';
      }
      const isTarget = this.guideTarget === id;
      const y = ground(site.x, site.z, area) + (area === 'interior' || area === 'home' ? 2.4 : id === 'portal' ? 5.2 : 4.2);
      showLabel(
        'site-' + id,
        site.x,
        y,
        site.z,
        this.siteName(id),
        badge || (isTarget ? '目标' : ''),
        site.color,
        isTarget || !!badge || id === 'rail' || id === 'station',
      );
    }

    // Highlight nearest wild crystals/chests within 16m (or guided wild node).
    const guidedWild = this.guideTarget === 'wild' ? this.resolveGuideCoords() : null;
    for (const n of this.wildNodes) {
      const d = Math.hypot(n.x - hp.x, n.z - hp.z);
      const isGuide = guidedWild && Math.hypot(n.x - guidedWild.x, n.z - guidedWild.z) < 0.5;
      if (d < 15 || isGuide) {
        showLabel(
          n.id,
          n.x,
          n.y + 1.85,
          n.z,
          n.kind === 'chest' ? '河畔宝箱' : '发光晶簇',
          d < 3.2 ? '按E/左键' : isGuide ? '指引' : '',
          n.kind === 'chest' ? '#ffd85e' : '#5ef7e2',
          isGuide || d < 4.5,
        );
      }
    }

    if (this.meteor) {
      showLabel(
        'meteor',
        this.meteor.x,
        this.meteor.y + 3.2,
        this.meteor.z,
        '🌠 彩虹流星晶',
        '剩余 ' + this.meteor.hp + ' 击 · ' + Math.ceil(this.meteor.ttl) + 's',
        '#ff88f2',
        true,
      );
    }

    for (const [id, el] of this.labelPool) {
      if (!activeIds.has(id)) {
        el.remove();
        this.labelPool.delete(id);
      }
    }
  }

  pulse(force = false) {
    if (!this.hero || this.battle) {
      this.events.hud(null, null, null);
      return;
    }
    const p = this.hero.position,
      v = this.view();
    let near = null,
      best = Infinity;
    for (const [id, s] of Object.entries(this.layout.sites)) {
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (d <= s.r && d < best) {
        best = d;
        near = id;
      }
    }
    let nearWild = null,
      bestWild = Infinity;
    for (const n of this.wildNodes) {
      const d = Math.hypot(p.x - n.x, p.z - n.z);
      if (d <= 3.1 && d < bestWild) {
        bestWild = d;
        nearWild = n;
      }
    }
    const nearMeteor =
      this.meteor && Math.hypot(p.x - this.meteor.x, p.z - this.meteor.z) <= 4.1 ? this.meteor : null;

    if (near !== this.nearest || nearWild !== this.nearestWild || nearMeteor !== this.nearestMeteor || force) {
      this.nearest = near;
      this.nearestWild = nearWild;
      this.nearestMeteor = nearMeteor;
      this.events.hud(near, nearWild, nearMeteor);
    }
    drawMini(document.getElementById('mini'), v);
  }

  siteName(id) {
    return id?.startsWith('vein') ? getZone(this.zone).ore[Number(id.slice(-1))] : this.layout.sites[id]?.name;
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.fxParticles.remove(pt.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy -= pt.gravity * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += dt * 5;
      pt.mesh.rotation.y += dt * 4;
      const ratio = pt.life / pt.max;
      pt.mesh.scale.setScalar(Math.max(0.01, ratio * 0.9));
    }
  }

  // Texel-snapped real-time directional sun shadow tracking every frame (crisp, zero shadow swimming!).
  updateRealtimeShadow() {
    if (!this.renderer.shadowMap.enabled || !this.hero) return;
    const p = this.hero.position;
    const sh = this.sun.shadow;
    const span = sh.camera.right - sh.camera.left;
    const texel = span / sh.mapSize.x;
    const sx = Math.round(p.x / texel) * texel;
    const sz = Math.round(p.z / texel) * texel;
    this.sun.position.set(sx - 37, 57, sz + 20);
    this.sun.target.position.set(sx, 0, sz);
    this.sun.target.updateMatrixWorld();
  }

  animate(now) {
    requestAnimationFrame((t) => this.animate(t));
    const dt = Math.min(0.09, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (document.hidden || !this.hero) return;
    const t = now / 1000;
    const paused = !!document.querySelector('dialog[open]');

    const targetFever = feverActive(this.state || {}) ? 1 : 0;
    this.feverBlend += (targetFever - this.feverBlend) * Math.min(1, dt * 3);
    const baseExp = QUALITY_PRESETS[this.quality]?.exposure || 1.09;
    this.renderer.toneMappingExposure = baseExp + this.feverBlend * 0.14;

    if (!this.battle) {
      this.movePlayer(dt, t, paused);
      if (!this.cityArea && !this.homeArea) {
        const interval = Math.max(8, 18 - (this.state?.crews?.beacon || 0) * 1.1);
        this.wildRespawn += dt;
        if (this.wildRespawn >= interval) {
          this.wildRespawn = 0;
          this.populateWilds(false);
        }
      }
      if (this.meteor) {
        this.meteor.ttl -= dt;
        if (this.meteor.obj.userData.halo) {
          this.meteor.obj.userData.halo.rotation.z = t * 1.4;
          this.meteor.obj.userData.halo.scale.setScalar(0.95 + Math.sin(t * 4) * 0.1);
        }
        if (this.meteor.obj.userData.cluster) this.meteor.obj.userData.cluster.rotation.y = t * 0.9;
        if (this.meteor.ttl <= 0) {
          this.wildGroup.remove(this.meteor.obj);
          this.meteor = null;
          this.events.note('流星陨晶能量消散了，下次早点赶去敲碎！');
        }
      }
      if (now - this.lastTrail > 700) {
        this.lastTrail = now;
        this.rebuildTrail();
      }
      // Animate golden breadcrumb trail!
      if (this.trailGroup) {
        for (const m of this.trailGroup.children) {
          const wave = Math.sin(t * 4.2 - m.userData.idx * 0.55);
          m.position.y = m.userData.baseY + wave * 0.12;
          m.scale.setScalar(0.75 + (wave * 0.5 + 0.5) * 0.32);
        }
      }
    } else {
      this.flash = Math.max(0, this.flash - dt);
      if (this.beam) this.beam.visible = this.flash > 0.16;
      for (const [i, o] of [this.hero, this.foe].entries())
        o.rotation.z = (this.hitSide === i ? 1 : -0.38) * Math.sin(this.flash * 30) * this.flash * 0.34;
      if (this.heroShield?.visible) this.heroShield.rotation.y = t * 1.1;
      if (this.foeShield?.visible) this.foeShield.rotation.y = -t * 1.1;
    }

    this.updateCamera(dt);
    this.updateRealtimeShadow();
    this.updateParticles(dt);

    if (this.skyMesh?.material?.uniforms) {
      this.skyMesh.material.uniforms.t.value = t;
      this.skyMesh.material.uniforms.fever.value = this.feverBlend;
    }

    for (const o of this.layout.fx.children) {
      if (o.name === 'river') {
        o.material.uniforms.t.value = t;
        continue;
      }
      if (o.name === 'wind-grass' || o.name === 'atmosphere') {
        o.material.uniforms.t.value = t;
        o.material.uniforms.fever.value = this.feverBlend;
        continue;
      }
      switch (o.userData.motion) {
        case 'wheel':
          o.rotation.z =
            t * (0.16 + 0.04 * (this.state?.crews?.haulers || 0) + ((this.state?.overclock || 0) > 0 ? 0.5 : 0));
          break;
        case 'sails':
          o.rotation.z = t * 0.2;
          break;
        case 'ferris':
          o.rotation.z = t * 0.24;
          if (this.layout?.ferrisGondolas) {
            for (const cab of this.layout.ferrisGondolas) cab.rotation.z = -o.rotation.z;
          }
          break;
        case 'spinY':
          o.rotation.y = t * 1.1;
          break;
        case 'spinX':
          o.rotation.x = t * 2.2;
          break;
        case 'pulseRing':
          o.scale.setScalar(0.92 + Math.sin(t * 3.8) * 0.14);
          break;
        case 'beacon':
          o.position.y = (o.userData.baseY || 1.2) + Math.sin(t * 2.4 + o.position.z * 3) * 0.08;
          o.rotation.y = Math.sin(t * 1.5 + o.position.z) * 0.5;
          break;
        case 'marker':
          if (o.userData.ring) o.userData.ring.scale.setScalar(0.96 + Math.sin(t * 2.2 + o.position.z) * 0.06);
          break;
        case 'smoke':
          for (let i = 0; i < o.children.length; i++) {
            const f = (t * 0.18 + i / o.children.length) % 1,
              m = o.children[i];
            m.position.set(f * 1.7, f * 3.7, Math.sin(f * 5) * 0.22);
            m.scale.setScalar(0.19 + f * 0.59);
            m.material.opacity = Math.sin(f * Math.PI) * 0.2;
          }
          break;
      }
      o.traverse?.((ch) => {
        if (ch.userData?.motion === 'flame') {
          ch.scale.y = 0.92 + Math.sin(t * 11) * 0.12 + Math.cos(t * 7.3) * 0.06;
          ch.rotation.y = t * 0.8;
          if (ch.userData.light) ch.userData.light.intensity = 15 + Math.sin(t * 9.5) * 3.5;
        }
      });
    }

    // Animate camp expansion machines, worker frogs & patrolling haulers!
    if (this.campGroup) {
      const area = this.cavern ? 'cave' : 'field';
      for (const p of this.patrollers) {
        const u = 0.5 - 0.5 * Math.cos(t * p.speed + p.phase);
        const x = p.a[0] + (p.b[0] - p.a[0]) * u;
        const z = p.a[1] + (p.b[1] - p.a[1]) * u;
        const dir = Math.sin(t * p.speed + p.phase) >= 0 ? 1 : -1;
        const y = ground(x, z, area) + Math.abs(Math.sin(t * 7.5 + p.phase)) * 0.08;
        p.obj.position.set(x, y, z);
        p.obj.rotation.y = Math.atan2((p.b[0] - p.a[0]) * dir, (p.b[1] - p.a[1]) * dir);
      }
      for (const o of this.campGroup.children) {
        if (o.userData.crew === 'miner') {
          o.position.y = o.userData.base + Math.abs(Math.sin(t * 4.2 + o.userData.phase)) * 0.12;
          o.rotation.z = Math.sin(t * 4.2 + o.userData.phase) * 0.08;
        }
        o.traverse?.((ch) => {
          const m = ch.userData?.motion;
          if (m === 'beacon') {
            ch.position.y = ch.userData.baseY + Math.sin(t * 2.5) * 0.18;
            ch.rotation.y = t * 1.35;
          } else if (m === 'spinY') ch.rotation.y = t * 2.2;
          else if (m === 'spinZ') ch.rotation.z = t * 2.8;
          else if (m === 'pulseRing') ch.scale.setScalar(0.94 + Math.sin(t * 3.4) * 0.1);
          else if (m === 'flame') ch.scale.y = 0.9 + Math.sin(t * 10) * 0.16;
        });
      }
    }

    for (const n of this.wildNodes) {
      if (n.obj.userData.halo) {
        const s = 0.92 + Math.sin(t * 3.2 + n.phase) * 0.12;
        n.obj.userData.halo.scale.setScalar(s);
        n.obj.userData.halo.rotation.z = t * 0.8;
      }
      if (n.obj.userData.cluster) n.obj.userData.cluster.position.y = 0.22 + Math.sin(t * 2.4 + n.phase) * 0.06;
    }

    for (const o of this.layout.actors.children)
      o.position.y = (o.userData.base || 0) + Math.sin(t * 1.8 + (o.userData.phase || 0)) * 0.025;
    if (this.layout.npcStrollers?.length) {
      for (const p of this.layout.npcStrollers) {
        const u = 0.5 - 0.5 * Math.cos(t * p.speed + p.phase);
        const x = p.a[0] + (p.b[0] - p.a[0]) * u;
        const z = p.a[1] + (p.b[1] - p.a[1]) * u;
        const dir = Math.sin(t * p.speed + p.phase) >= 0 ? 1 : -1;
        p.obj.position.set(x, Math.abs(Math.sin(t * 6.5 + p.phase)) * 0.07, z);
        p.obj.rotation.y = Math.atan2((p.b[0] - p.a[0]) * dir, (p.b[1] - p.a[1]) * dir);
      }
    }

    // Update live 3D interactive city activities (Ferris Ride, 3D Swim Course, 3D Pier Fishing, Laser Scan, Bed Sleep, Eat)!
    if (this.activity) {
      const act = this.activity;
      if (act.kind === 'ferris' && this.layout?.ferrisGondolas?.[0]) {
        act.elapsed += dt;
        const wp = new T.Vector3();
        this.layout.ferrisGondolas[0].getWorldPosition(wp);
        this.hero.position.set(wp.x, wp.y - 0.62, wp.z);
        this.hero.rotation.y = t * 0.35;
        if (Math.random() < dt * 3.5) this.burst(wp, 0xfef08a, 3, 'spark');
        this.events.activityUpdate?.(act);
        if (act.elapsed >= act.duration) this.stopFerrisRide(true);
      } else if (act.kind === 'swim' && this.layout?.poolCheckpoints?.length) {
        act.elapsed += dt;
        const cp = this.layout.poolCheckpoints[act.step];
        if (cp) {
          cp.mesh.rotation.z = t * 2.5;
          const dist = Math.hypot(this.hero.position.x - cp.x, this.hero.position.z - cp.z);
          if (dist < 2.3) {
            this.burst(new T.Vector3(cp.x, 0.5, cp.z), 0xfacc15, 22, 'spark');
            cp.mesh.visible = false;
            act.step++;
            if (act.step >= act.total) {
              this.stopSwimCourse(true);
            } else {
              const nxt = this.layout.poolCheckpoints[act.step];
              nxt.mesh.material.color.setHex(0xfacc15);
              nxt.mesh.scale.setScalar(1.18);
              this.events.activityUpdate?.(act);
            }
          }
        }
      } else if (act.kind === 'fish') {
        if (act.bobber) {
          const dip = act.phase === 'bite' ? -0.42 + Math.sin(t * 24) * 0.14 : Math.sin(t * 3.4) * 0.06;
          act.bobber.position.y = -0.22 + dip;
          if (act.bobber.userData.ring) {
            const rs = 0.8 + ((t * 1.4) % 1) * 1.6;
            act.bobber.userData.ring.scale.setScalar(rs);
            act.bobber.userData.ring.material.opacity = Math.max(0, 1 - (rs - 0.8) / 1.6);
          }
        }
        if (act.fishObj) {
          act.leapT = Math.min(1, (act.leapT || 0) + dt * 1.35);
          const u = act.leapT;
          act.fishObj.position.set(
            act.bx + (112.0 - act.bx) * u,
            0.2 + Math.sin(u * Math.PI) * 3.2,
            act.bz + (8.0 - act.bz) * u,
          );
          act.fishObj.rotation.y = t * 8;
        }
      } else if (act.kind === 'scan' || act.kind === 'sleep' || act.kind === 'eat') {
        act.elapsed += dt;
        if (act.kind === 'scan' && this.layout?.scanRing) {
          this.layout.scanRing.position.y = 1.6 + Math.sin(t * 5.2) * 1.25;
          if (Math.random() < dt * 7) this.burst(new T.Vector3(this.hero.position.x, this.layout.scanRing.position.y, this.hero.position.z), 0x22d3ee, 3, 'spark');
        } else if (act.kind === 'sleep') {
          if (Math.random() < dt * 2.5) this.burst(new T.Vector3(this.hero.position.x, 1.5, this.hero.position.z), 0xbae6fd, 3, 'spark');
        } else if (act.kind === 'eat') {
          this.hero.position.y = Math.abs(Math.sin(t * 9)) * 0.22;
          if (Math.random() < dt * 4) this.burst(new T.Vector3(this.hero.position.x, 1.8, this.hero.position.z), 0xfde047, 3, 'spark');
        }
        this.events.activityUpdate?.(act);
        if (act.elapsed >= act.duration) {
          const doneKind = act.kind;
          const extra = act.extra;
          this.activity = null;
          this.hero.rotation.x = 0;
          if (doneKind === 'sleep' && this.layout?.bedPos) {
            this.hero.position.set(this.layout.bedPos.x + 1.8, 0, this.layout.bedPos.z + 1.0);
          } else if (doneKind === 'eat') {
            this.setHeldProp(null);
          }
          this.events.activityUpdate?.(null);
          this.events.activityDone?.(doneKind, extra);
        }
      }
    }

    if (now - this.lastHud > 100 && !this.battle) {
      this.pulse();
      this.lastHud = now;
    }
    // 60fps real-time floating world labels!
    this.updateWorldLabels();
    this.renderer.render(this.scene, this.cam);
    this.frame++;
  }
}
