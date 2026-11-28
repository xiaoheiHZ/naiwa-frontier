import { FIELD, CAVE, CITY, caveSites, sites, citySites, interiorSites, trails, caveTrails, height, river, riverWidth } from './terrain.js';
import { seed } from './objects.js';

const paper = ['#b5b888', '#c9ad82', '#c8d5c3', '#b9aab3', '#92adc4'];
const charts = new Map();

function line(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function activeSites(area, interiorId = 'home') {
  if (area === 'cave') return caveSites;
  if (area === 'city') return citySites;
  if (area === 'interior' || area === 'home') return interiorSites[interiorId] || interiorSites.home;
  return sites;
}

function chart(zone, area, interiorId = 'home') {
  const key = zone + ':' + area + ':' + interiorId;
  if (charts.has(key)) return charts.get(key);

  if (area === 'city') {
    const b = CITY,
      scale = 2.6,
      pad = 6,
      w = Math.round((b.maxX - b.minX + pad * 2) * scale),
      h = Math.round((b.maxZ - b.minZ + pad * 2) * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    const px = (x) => (x - b.minX + pad) * scale,
      py = (z) => (z - b.minZ + pad) * scale;
    c.fillStyle = '#cdd3c8';
    c.fillRect(0, 0, w, h);
    // East Golden Sandy Beach & Ocean Bay
    c.fillStyle = '#e7d29d';
    c.fillRect(px(88), 0, px(98) - px(88), h);
    c.fillStyle = '#1fa2b8';
    c.fillRect(px(96), 0, w - px(96), h);
    // Landscaped Parks & Greenbelts
    c.fillStyle = '#73ab60';
    for (const [gx, gz, gw, gd] of [
      [-18, -32, 26, 22],
      [18, -42, 24, 24],
      [-78, 42, 30, 32],
      [68, 80, 28, 22],
      [-74, -76, 36, 26],
      [0, -90, 64, 16],
    ]) {
      c.fillRect(px(gx - gw / 2), py(gz - gd / 2), gw * scale, gd * scale);
    }
    // Urban Canal running east-west at z = 40 with bridges!
    c.fillStyle = '#389db5';
    c.fillRect(px(-116), py(38), 214 * scale, 6 * scale);
    // Olympic Swimming Pool
    c.fillStyle = '#22d3ee';
    c.fillRect(px(62.5), py(-75.5), 31 * scale, 17 * scale);
    // Wide Metropolis Avenues
    c.fillStyle = '#475569';
    c.fillRect(px(-5.5), py(-86), 11 * scale, 178 * scale); // Central N-S Grand Blvd
    c.fillRect(px(-100), py(52), 184 * scale, 9.5 * scale); // South Logistics Ave
    c.fillRect(px(-100), py(12), 192 * scale, 9.5 * scale); // Commercial Promenade
    c.fillRect(px(-100), py(-20), 192 * scale, 9.5 * scale); // Midtown Finance Ave
    c.fillRect(px(-100), py(-56), 184 * scale, 9.5 * scale); // North Uptown Blvd
    c.fillRect(px(-62), py(-86), 9.5 * scale, 168 * scale); // West Civic & Carnival Ave
    c.fillRect(px(46), py(-86), 9.5 * scale, 168 * scale); // East Tech & Waterfront Ave
    // Fishing Pier
    c.fillStyle = '#a16b41';
    c.fillRect(px(90), py(4), 24 * scale, 8 * scale);
    // Central Fountain Plaza Circle
    c.fillStyle = '#60a5fa';
    c.beginPath();
    c.arc(px(0), py(0), 6.2 * scale, 0, Math.PI * 2);
    c.fill();
    const map = { canvas, px, py, b, scale };
    charts.set(key, map);
    return map;
  }

  if (area === 'interior' || area === 'home') {
    const b = { minX: -9, maxX: 9, minZ: -7, maxZ: 7 },
      scale = 14,
      pad = 2,
      w = (b.maxX - b.minX + pad * 2) * scale,
      h = (b.maxZ - b.minZ + pad * 2) * scale;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    const px = (x) => (x - b.minX + pad) * scale,
      py = (z) => (z - b.minZ + pad) * scale;
    c.fillStyle = '#1e293b';
    c.fillRect(0, 0, w, h);
    const floorColors = {
      home: '#b98d5c',
      tea: '#f5d0d8',
      pcshop: '#1e1b4b',
      bank: '#cbd5e1',
      hospital: '#e0f2fe',
      arcade: '#312e81',
    };
    c.fillStyle = floorColors[interiorId] || '#b98d5c';
    c.fillRect(px(-7.5), py(-5.5), 15 * scale, 11 * scale);
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 3;
    c.strokeRect(px(-7.5), py(-5.5), 15 * scale, 11 * scale);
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
    map = chart(view.zone, view.area, view.interiorId),
    scale = size / (view.area === 'interior' || view.area === 'home' ? 20 : view.area === 'city' ? 140 : view.area === 'cave' ? 52 : 84);
  c.clearRect(0, 0, size, size);
  c.save();
  c.beginPath();
  c.arc(half, half, half - 2, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = view.area === 'city' ? '#cdd3c8' : view.area === 'interior' || view.area === 'home' ? '#1e293b' : view.area === 'cave' ? '#7c8985' : paper[view.zone];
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
  for (const [id, s] of Object.entries(activeSites(view.area, view.interiorId))) {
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
  const map = chart(view.zone, view.area, view.interiorId),
    { canvas: base } = map;
  canvas.width = base.width;
  canvas.height = base.height;
  const c = canvas.getContext('2d');
  c.drawImage(base, 0, 0);
  drawWildDots(c, view.wilds, map.px, map.py, 5.2);
  player(c, map.px(view.x), map.py(view.z), view.yaw, 10);
  return Object.fromEntries(
    Object.entries(activeSites(view.area, view.interiorId)).map(([id, s]) => [
      id,
      { left: (100 * map.px(s.x)) / base.width, top: (100 * map.py(s.z)) / base.height },
    ]),
  );
}
