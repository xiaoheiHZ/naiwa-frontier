import { FIELD, CAVE, CITY, caveSites, sites, citySites, homeSites, trails, caveTrails, height, river, riverWidth } from './terrain.js';
import { seed } from './objects.js';

const paper = ['#b5b888', '#c9ad82', '#c8d5c3', '#b9aab3', '#92adc4'];
const charts = new Map();

function line(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function activeSites(area) {
  if (area === 'cave') return caveSites;
  if (area === 'city') return citySites;
  if (area === 'home') return homeSites;
  return sites;
}

function chart(zone, area) {
  const key = zone + area;
  if (charts.has(key)) return charts.get(key);

  if (area === 'city') {
    const b = CITY,
      scale = 4,
      pad = 4,
      w = (b.maxX - b.minX + pad * 2) * scale,
      h = (b.maxZ - b.minZ + pad * 2) * scale;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    const px = (x) => (x - b.minX + pad) * scale,
      py = (z) => (z - b.minZ + pad) * scale;
    c.fillStyle = '#cfd4ca';
    c.fillRect(0, 0, w, h);
    // East Bay Water
    c.fillStyle = '#25a7b8';
    c.fillRect(px(50), 0, w - px(50), h);
    // Parks
    c.fillStyle = '#7bb266';
    for (const [gx, gz, gw, gd] of [
      [-12, -16, 16, 14],
      [12, -18, 16, 12],
      [-44, 16, 18, 22],
      [40, 38, 18, 18],
    ]) {
      c.fillRect(px(gx - gw / 2), py(gz - gd / 2), gw * scale, gd * scale);
    }
    // Pool basin
    c.fillStyle = '#38bdf8';
    c.fillRect(px(25.5), py(-42.5), 14 * scale, 10 * scale);
    // City Roads
    c.fillStyle = '#475569';
    c.fillRect(px(-4.8), py(-38), 9.6 * scale, 88 * scale);
    c.fillRect(px(-52), py(16), 96 * scale, 8.2 * scale);
    c.fillRect(px(-52), py(-4), 96 * scale, 8.2 * scale);
    c.fillRect(px(-52), py(-24), 96 * scale, 8.2 * scale);
    c.fillRect(px(-35.8), py(-38), 7.6 * scale, 76 * scale);
    c.fillRect(px(24.2), py(-38), 7.6 * scale, 76 * scale);
    // Fishing pier
    c.fillStyle = '#a16b41';
    c.fillRect(px(48), py(-0.8), 11 * scale, 5.6 * scale);
    // Plaza circle
    c.fillStyle = '#60a5fa';
    c.beginPath();
    c.arc(px(0), py(0), 3.6 * scale, 0, Math.PI * 2);
    c.fill();
    const map = { canvas, px, py, b, scale };
    charts.set(key, map);
    return map;
  }

  if (area === 'home') {
    const b = { minX: -10, maxX: 10, minZ: -8, maxZ: 8 },
      scale = 12,
      pad = 2,
      w = (b.maxX - b.minX + pad * 2) * scale,
      h = (b.maxZ - b.minZ + pad * 2) * scale;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    const px = (x) => (x - b.minX + pad) * scale,
      py = (z) => (z - b.minZ + pad) * scale;
    c.fillStyle = '#334155';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#c49b6c';
    c.fillRect(px(-8), py(-6), 16 * scale, 12 * scale);
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 4;
    c.strokeRect(px(-8), py(-6), 16 * scale, 12 * scale);
    const map = { canvas, px, py, b, scale };
    charts.set(key, map);
    return map;
  }

  const cave = area === 'cave',
    b = cave ? CAVE : FIELD,
    scale = 4,
    pad = 4,
    w = (b.maxX - b.minX + pad * 2) * scale,
    h = (b.maxZ - b.minZ + pad * 2) * scale;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  const px = (x) => (x - b.minX + pad) * scale,
    py = (z) => (z - b.minZ + pad) * scale;
  c.fillStyle = cave ? '#7c8985' : paper[zone];
  c.fillRect(0, 0, w, h);
  if (!cave) {
    for (let z = b.minZ - pad; z <= b.maxZ + pad; z += 1)
      for (let x = b.minX - pad; x <= b.maxX + pad; x += 1) {
        const y = height(x, z);
        c.fillStyle = y > 3.5 ? 'rgba(92,96,64,.18)' : 'rgba(238,218,164,.12)';
        c.fillRect(px(x), py(z), scale, scale);
        if (y > 0.75 && Math.floor(y * 2) !== Math.floor(height(x + 0.85, z + 0.5) * 2)) {
          c.fillStyle = 'rgba(87,98,64,.28)';
          c.fillRect(px(x), py(z), scale, 1.7);
        }
      }
    const riverPts = [];
    for (let x = b.minX - 4; x <= b.maxX + 4; x += 1.1) riverPts.push([px(x), py(river(x))]);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = '#849c8a';
    c.lineWidth = 8.6 * scale;
    line(c, riverPts);
    c.strokeStyle = '#5a999d';
    c.lineWidth = 7.0 * scale;
    line(c, riverPts);
    c.strokeStyle = '#a2cbc0';
    c.lineWidth = 1.6;
    line(c, riverPts);

    // Draw North High-Speed Rail track line heading UP off the top of the map!
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 5;
    c.setLineDash([7, 5]);
    line(c, [
      [px(-14), py(-52)],
      [px(-14), py(-68)],
    ]);
    c.setLineDash([]);
  }
  const rng = seed(302 + zone);
  for (let i = 0; i < (cave ? 99 : 580); i++) {
    const x = b.minX + rng() * (b.maxX - b.minX),
      z = b.minZ + rng() * (b.maxZ - b.minZ);
    if (!cave && Math.abs(z - river(x)) < riverWidth(x) + 2) continue;
    const u = px(x),
      v = py(z);
    if (cave) {
      c.strokeStyle = '#626f6c';
      line(c, [
        [u - 3, v + 2],
        [u, v - 4],
        [u + 4, v + 1],
      ]);
    } else if (Math.sin(x * 0.09 + z * 0.07) + Math.cos(z * 0.096 - x * 0.06) > 0.24) {
      c.fillStyle = 'rgba(77,103,73,.55)';
      c.beginPath();
      c.moveTo(u, v - 4.6);
      c.lineTo(u - 3.2, v + 2);
      c.lineTo(u + 3.1, v + 2);
      c.fill();
    }
  }
  for (const t of cave ? caveTrails : trails) {
    const points = t.map(([x, z]) => [px(x), py(z)]);
    c.lineWidth = cave ? 3 : 6;
    c.strokeStyle = cave ? '#61695f' : '#9f8c60';
    line(c, points);
    c.lineWidth = cave ? 1.5 : 3.6;
    c.strokeStyle = '#ebd7a0';
    line(c, points);
  }
  const map = { canvas, px, py, b, scale };
  charts.set(key, map);
  return map;
}

function player(c, x, y, yaw, r) {
  c.save();
  c.translate(x, y);
  c.rotate(-yaw);
  const cone = c.createRadialGradient(0, 0, 2, 0, 0, r * 3.1);
  cone.addColorStop(0, 'rgba(255, 241, 184, 0.34)');
  cone.addColorStop(1, 'rgba(255, 241, 184, 0)');
  c.fillStyle = cone;
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, r * 3.1, -Math.PI * 0.76, -Math.PI * 0.24);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(0, -r);
  c.lineTo(r * 0.72, r * 0.69);
  c.lineTo(0, r * 0.44);
  c.lineTo(-r * 0.72, r * 0.69);
  c.closePath();
  c.fillStyle = '#fff7d5';
  c.fill();
  c.strokeStyle = '#4c5143';
  c.lineWidth = Math.max(1.4, r * 0.18);
  c.stroke();
  c.restore();
}

function drawWildDots(c, wilds, mapX, mapY, r = 3.5) {
  if (!wilds?.length) return;
  for (const w of wilds) {
    const x = mapX(w.x),
      y = mapY(w.z);
    c.save();
    c.beginPath();
    c.arc(x, y, w.kind === 'meteor' ? r * 1.45 : r, 0, Math.PI * 2);
    c.fillStyle = w.kind === 'meteor' ? '#ff6ef2' : w.kind === 'chest' ? '#ffd257' : '#5ef7e2';
    c.fill();
    c.strokeStyle = w.kind === 'meteor' ? '#fff4ff' : '#26332c';
    c.lineWidth = 1.4;
    c.stroke();
    c.restore();
  }
}

export function drawMini(canvas, view) {
  if (!canvas) return;
  const size = canvas.width,
    half = size * 0.5,
    c = canvas.getContext('2d'),
    map = chart(view.zone, view.area),
    scale = size / (view.area === 'home' ? 22 : view.area === 'cave' ? 52 : 84);
  c.clearRect(0, 0, size, size);
  c.save();
  c.beginPath();
  c.arc(half, half, half - 2, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = view.area === 'city' ? '#cfd4ca' : view.area === 'home' ? '#334155' : view.area === 'cave' ? '#7c8985' : paper[view.zone];
  c.fillRect(0, 0, size, size);
  c.translate(half, half);
  const cx = map.px(view.x),
    cy = map.py(view.z);
  c.drawImage(
    map.canvas,
    (-cx * scale) / map.scale,
    (-cy * scale) / map.scale,
    (map.canvas.width * scale) / map.scale,
    (map.canvas.height * scale) / map.scale,
  );
  drawWildDots(
    c,
    view.wilds,
    (x) => (x - view.x) * scale,
    (z) => (z - view.z) * scale,
    3.4,
  );
  for (const [id, s] of Object.entries(activeSites(view.area))) {
    const x = (s.x - view.x) * scale,
      y = (s.z - view.z) * scale;
    const selected = id === view.mark;
    c.save();
    c.translate(x, y);
    c.rotate(Math.PI / 4);
    c.fillStyle = selected ? '#f4c869' : id === 'rail' || id === 'station' ? '#38bdf8' : '#4d6154';
    c.strokeStyle = selected ? '#604f35' : '#e1d6aa';
    c.lineWidth = 1.65;
    c.fillRect(-3.8, -3.8, 7.6, 7.6);
    c.strokeRect(-3.8, -3.8, 7.6, 7.6);
    c.restore();
  }
  player(c, 0, 0, view.yaw, 11);
  c.restore();
}

export function drawMap(canvas, view) {
  const map = chart(view.zone, view.area),
    { canvas: base } = map;
  canvas.width = base.width;
  canvas.height = base.height;
  const c = canvas.getContext('2d');
  c.drawImage(base, 0, 0);
  drawWildDots(c, view.wilds, map.px, map.py, 5.2);
  player(c, map.px(view.x), map.py(view.z), view.yaw, 10);
  return Object.fromEntries(
    Object.entries(activeSites(view.area)).map(([id, s]) => [
      id,
      { left: (100 * map.px(s.x)) / base.width, top: (100 * map.py(s.z)) / base.height },
    ]),
  );
}
