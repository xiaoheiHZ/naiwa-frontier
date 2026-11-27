import {
  zones,
  skills,
  crews,
  relics,
  milestones,
  qualities,
  qualityLabels,
  themes,
  key,
  fmt,
  level,
  price,
  crewPrice,
  relicPrice,
  totalCrews,
  globalMult,
  feverActive,
  feverReady,
  feverDuration,
  duration,
  smeltDuration,
  mineHopperCap,
  haulHopperCap,
  wage,
  bagTotal,
  ingotTotal,
  saleValue,
  ingotValue,
  saleTotal,
  gate,
  fresh,
  restore,
  work,
  rates,
  addFever,
  activateFever,
  collectMineHopper,
  collectHaulHopper,
  queueSmelt,
  stokeSmelter,
  collectIngots,
  forage,
  guideStep,
  ensureOrders,
  orderProgress,
  completeOrder,
  upgrade,
  hireCrew,
  buyRelic,
  claimMilestone,
  unclaimedCount,
  canPrestige,
  prestige,
  sell,
  sellIngot,
  travel,
  enemyStats,
  playerStats,
  reward,
} from './rules.js';
import { icon } from './icons.js';
import { World } from './world.js';
import { drawMap } from './atlas.js';
import { sites, caveSites } from './terrain.js';
import { getThumb } from './thumbnails.js';
import { Duel, applyPeerState } from './battle.js';
import { PeerLink } from './link.js';

const $ = (id) => document.getElementById(id);
const modal = $('modal');

let state = fresh();
let loadNote = '';
let offline = null;

try {
  const raw = localStorage.getItem(key);
  if (raw) {
    state = restore(JSON.parse(raw));
    const seconds = (Date.now() - state.stamp) / 1000;
    const result = work(state, seconds);
    if (seconds > 30 && (result.cycles || result.coins || result.items || result.smelted)) offline = result;
  }
} catch {
  loadNote = '存档读取失败，当前使用新档';
}
state.stamp = Date.now();
ensureOrders(state);
if (state.hotOre < 0 || Math.floor(state.hotOre / 3) !== state.zone) {
  state.hotOre = state.zone * 3 + Math.floor(Math.random() * 3);
}
if (state.hotIngot < 0) state.hotIngot = state.zone;

let world = null;
let worldReady = false;
let screen = '';
let nearSite = null;
let nearWild = null;
let nearMeteor = null;
let duel = null;
let duelResult = '';
let aimStart = 0;
let guard = false;
let aiTimer = 0;
let shotLock = 0;
let network = null;
let peerSide = 0;
let waitingShot = false;
let signalBusy = false;
let netStatus = '';
let invite = '';
let reply = '';
let saveProblem = false;
let lastPersist = 0;
let notificationTimer = 0;
let lastBoost = 0;
let lastStoke = 0;
let boostCombo = 0;
let lastComboTime = 0;
let hotTimer = 0;
let meteorTimer = 25;
let helpSubdued = false;

const packLink = (code) => location.href.split('#')[0] + '#join=' + code;
const formatOre = (id) => zones[Math.floor(id / 3)].ore[id % 3];
const badge = (id) => '<span class="tagIcon">' + icon(id) + '</span>';
const thumb = (id, cls = '') => {
  const src = getThumb(id);
  return src ? '<img class="thumb3d ' + cls + '" src="' + src + '" alt="">' : badge('gem');
};
const btn = (action, label, cls = 'secondary', disabled = false) =>
  '<button class="' +
  cls +
  '" data-action="' +
  action +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  label +
  '</button>';
const row = (lead, name, note, control = '', extraCls = '') =>
  '<div class="row ' +
  extraCls +
  '">' +
  lead +
  '<div class="data"><b>' +
  name +
  '</b><small>' +
  note +
  '</small></div>' +
  control +
  '</div>';
const bar = (v, max) => Math.max(0, Math.min(100, (v / Math.max(1e-6, max)) * 100)) + '%';
const pct = (v) => Math.round(Math.max(0, Math.min(1, v)) * 100) + '%';

// Expressive Web Audio synthesizer
let audio;
const scaleNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
function ensureAudio() {
  if (!state.sound) return null;
  try {
    audio ||= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => {});
    return audio;
  } catch {
    return null;
  }
}
function tone(f = 440, dur = 0.12, type = 'sine', vol = 0.04, glide = 1.25) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const t = ctx.currentTime;
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(60, f * glide), t + dur * 0.65);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch {}
}
function chord(notes, spacing = 0.055, vol = 0.038) {
  const ctx = ensureAudio();
  if (!ctx) return;
  notes.forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', vol, 1.03), i * spacing * 1000));
}
function playCoin() {
  tone(987.77, 0.08, 'triangle', 0.04, 1.05);
  setTimeout(() => tone(1318.5, 0.14, 'sine', 0.042, 1.02), 55);
}
function playFever() {
  chord([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.06, 0.046);
}

function toast(s) {
  const el = $('toast');
  if (!el) return;
  el.textContent = s;
  el.classList.add('show');
  clearTimeout(notificationTimer);
  notificationTimer = setTimeout(() => el.classList.remove('show'), 2700);
}

function popText(text, cls = 'gold', pos = null) {
  const layer = $('floatLayer');
  if (!layer) return;
  const p = pos || world?.heroScreen() || { x: 50, y: 45 };
  const el = document.createElement('div');
  el.className = 'floatPop ' + cls;
  el.textContent = text;
  el.style.left = Math.max(12, Math.min(88, p.x + (Math.random() - 0.5) * 4)) + '%';
  el.style.top = Math.max(16, Math.min(80, p.y - 2 + (Math.random() - 0.5) * 3)) + '%';
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

function save() {
  state.stamp = Date.now();
  const snap = world?.snapshot();
  if (snap) state.place = snap;
  try {
    localStorage.setItem(key, JSON.stringify(state));
    saveProblem = false;
  } catch {
    saveProblem = true;
  }
  lastPersist = performance.now();
}

function readyOrdersCount() {
  return (state.orders || []).filter((o) => {
    const [cur, need] = orderProgress(state, o);
    return cur >= need;
  }).length;
}

function updateHudBadges() {
  const orderReady = readyOrdersCount() + unclaimedCount(state);
  const ordDot = $('btnOrders')?.querySelector('.badgeDot');
  if (ordDot) ordDot.hidden = orderReady === 0;

  const hopperAlert =
    (state.hoppers?.mine || 0) >= Math.max(2, Math.floor(mineHopperCap(state) * 0.6)) ||
    (state.hoppers?.haul || 0) >= Math.max(15, Math.floor(haulHopperCap(state) * 0.6));
  const canHire = Object.keys(crews).some((k) => state.crews[k] < crews[k].max && state.gold >= crewPrice(state, k));
  const campDot = $('btnCamp')?.querySelector('.badgeDot');
  if (campDot) campDot.hidden = !(hopperAlert || (totalCrews(state) < 4 && canHire));

  const smeltAlert = (state.smelt?.ready || 0) > 0 || ((state.smelt?.queue || 0) === 0 && (state.bag[state.zone * 3] || 0) >= 3);
  const smDot = $('btnSmelt')?.querySelector('.badgeDot');
  if (smDot) smDot.hidden = !smeltAlert;
}

function wallet() {
  const lv = level(state);
  const prevXp = 30 * (lv - 1) * (lv - 1);
  const nextXp = 30 * lv * lv;
  $('gold').textContent = fmt(state.gold);
  $('shards').textContent = fmt(state.shards);
  $('rank').textContent = 'Lv.' + lv;
  $('xpFill').style.width = bar(state.xp - prevXp, nextXp - prevXp);

  const mult = globalMult(state);
  const mb = $('multBadge');
  if (mb) {
    mb.hidden = mult <= 1.01 && !state.charters;
    mb.textContent = (state.charters ? '★' + state.charters + ' ' : '') + '×' + mult.toFixed(2);
  }

  const r = rates(state);
  const parts = [];
  if (r.goldPerSec >= 0.1) parts.push('+' + (r.goldPerSec >= 10 ? fmt(r.goldPerSec) : r.goldPerSec.toFixed(1)) + '金/秒');
  if (r.orePerSec >= 0.05) parts.push('+' + r.orePerSec.toFixed(1) + '矿/秒');
  const rt = $('rateTag');
  if (rt) {
    rt.hidden = parts.length === 0;
    rt.textContent = parts.join(' · ');
  }

  const qb = $('qualQuick');
  if (qb) qb.textContent = '画质 · ' + (qualityLabels[state.quality]?.name || '高画质');

  document.body.classList.toggle('fever', feverActive(state));
  updateHudBadges();
}

function regionUI() {
  $('regionName').textContent = duel
    ? duel.mode === 'pve'
      ? zones[state.zone].enemies[duel.index]
      : '林间竞技场'
    : world?.cavern
      ? zones[state.zone].name + ' · 矿洞'
      : zones[state.zone].name;
}

let currentGuideAction = '';
function guideUI() {
  const g = guideStep(state);
  currentGuideAction = g.action;
  $('guideStep').textContent = g.step <= 4 ? '新手引导 ' + g.step + '/' + g.total : '开拓目标 ' + g.step + '/' + g.total;
  $('guideTitle').textContent = g.title;
  $('guideSub').textContent = g.sub;
  $('guideFill').style.width = bar(g.cur, g.need);
  $('guideBtn').textContent = g.cta;
  const imgSrc = getThumb(g.thumb);
  const wrap = $('guideThumb');
  if (wrap) {
    const html = imgSrc ? '<img src="' + imgSrc + '" alt="">' : icon('flag', 20);
    if (wrap.dataset.k !== g.thumb + (imgSrc ? '1' : '0')) {
      wrap.innerHTML = html;
      wrap.dataset.k = g.thumb + (imgSrc ? '1' : '0');
    }
  }
  // Auto-align 3D golden ground breadcrumb trail with current objective (or active meteor!).
  if (worldReady && !duel) {
    if (world.meteor) world.setGuide('meteor');
    else if (g.target) world.setGuide(g.target);
    else world.setGuide(null);
  }
}

function worklineUI() {
  const core = $('workCore');
  if (!core) return;
  if (!state.job) {
    core.innerHTML =
      '<button class="workBtn" data-action="quick-mine">' +
      icon('pick', 14) +
      ' 开始采矿</button>' +
      '<button class="workBtn haul" data-action="quick-haul">' +
      icon('brick', 14) +
      ' 去搬砖</button>';
  } else {
    const isMine = state.job === 'mine';
    core.innerHTML =
      '<span>' +
      icon(isMine ? 'pick' : 'brick', 15) +
      '</span><b>' +
      (isMine ? '采矿中' : '搬砖中') +
      '</b><span class="meter"><i id="jobMeter" style="width:' +
      pct(state.progress / duration(state)) +
      '"></i></span>' +
      '<button class="workBtn boost" data-action="boost" title="鼓劲加速并充能共振（F）">' +
      icon('bolt', 14) +
      ' 鼓劲 [F]</button>' +
      '<button class="workBtn ghost" data-action="switch-job" title="切换采矿/搬砖">' +
      icon(isMine ? 'brick' : 'pick', 14) +
      '</button>' +
      '<button class="workBtn ghost" data-action="stop" title="暂停作业">' +
      icon('pause', 13) +
      '</button>';
  }
  semiAlertsUI();
  feverUI();
}

function semiAlertsUI() {
  const el = $('semiAlerts');
  if (!el) return;
  const btns = [];
  const mHop = state.hoppers?.mine || 0;
  const hHop = state.hoppers?.haul || 0;
  const smReady = state.smelt?.ready || 0;
  if (mHop >= Math.max(2, Math.floor(mineHopperCap(state) * 0.45))) {
    btns.push('<button class="workBtn collect" data-action="harvest-mine">📦 收矿 ×' + mHop + ' (+35%)</button>');
  }
  if (hHop >= Math.max(15, Math.floor(haulHopperCap(state) * 0.45))) {
    btns.push('<button class="workBtn collectGold" data-action="harvest-haul">💰 领赏 +' + fmt(Math.round(hHop * 1.3)) + '</button>');
  }
  if (smReady > 0) {
    btns.push('<button class="workBtn collectGold" data-action="collect-ingots">🔥 取锭 ×' + smReady + '</button>');
  }
  const html = btns.join('');
  if (el.dataset.h !== html) {
    el.innerHTML = html;
    el.dataset.h = html;
  }
}

function feverUI() {
  const wrap = $('feverWrap');
  if (!wrap) return;
  if (feverReady(state)) {
    const html = '<button class="workBtn feverGo" data-action="trigger-fever">🔥 引爆狂热 2.5×</button>';
    if (wrap.dataset.mode !== 'ready') {
      wrap.innerHTML = html;
      wrap.dataset.mode = 'ready';
    }
    return;
  }
  if (wrap.dataset.mode !== 'bar') {
    wrap.innerHTML = '<span class="feverLabel" id="feverLabel"></span><span class="feverMeter"><i id="feverFill"></i></span>';
    wrap.dataset.mode = 'bar';
  }
  const fill = $('feverFill'),
    lbl = $('feverLabel');
  if (!fill || !lbl) return;
  if (feverActive(state)) {
    fill.style.width = bar(state.feverTime, feverDuration(state));
    lbl.textContent = '🔥 狂热 ' + Math.ceil(state.feverTime) + 's';
  } else {
    fill.style.width = Math.min(100, Math.round(state.fever || 0)) + '%';
    lbl.textContent = '共振 ' + Math.round(state.fever || 0) + '%';
  }
}

function progressUI() {
  const m = $('jobMeter');
  if (m && state.job) m.style.width = pct(state.progress / duration(state));
  const sm = $('smeltProg');
  if (sm && state.smelt.queue > 0) sm.style.width = pct(state.smelt.progress / smeltDuration(state));
  semiAlertsUI();
  feverUI();
}

function onHud(siteId, wild, meteor) {
  nearSite = siteId;
  nearWild = wild;
  nearMeteor = meteor;
  const el = $('interact');
  if (!el) return;
  if (duel) {
    el.hidden = true;
    return;
  }
  el.classList.remove('wild', 'meteor');
  if (meteor) {
    el.hidden = false;
    el.classList.add('meteor');
    el.querySelector('span').textContent = '敲击彩虹流星陨晶（剩 ' + meteor.hp + ' 击 · 巨量奖励！）';
    return;
  }
  if (wild) {
    el.hidden = false;
    el.classList.add('wild');
    el.querySelector('span').textContent = wild.kind === 'chest' ? '开启河畔宝箱（左键/E）' : '敲碎发光晶簇（左键/E）';
    return;
  }
  if (!siteId) {
    el.hidden = true;
    return;
  }
  const list = world?.cavern ? caveSites : sites;
  const s = list[siteId];
  if (!s) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  let actionText = s.action;
  if (siteId === 'mine' && (state.hoppers?.mine || 0) > 0) actionText = '进入矿洞（矿车可收 ×' + state.hoppers.mine + '）';
  else if (siteId === 'haul' && (state.hoppers?.haul || 0) > 0) actionText = '领工钱箱 +' + fmt(Math.round(state.hoppers.haul * 1.3));
  else if (siteId === 'forge' && (state.smelt?.ready || 0) > 0) actionText = '收取精炼金锭 ×' + state.smelt.ready;
  else if (siteId.startsWith('vein')) {
    const idx = Number(siteId.slice(-1));
    actionText = '定向开采 ' + zones[state.zone].ore[idx] + '（耗 ' + (idx + 1) + ' 勘探点）';
  }
  el.querySelector('span').textContent = s.name + ' · ' + actionText;
}

function onForage(kind, screenPos) {
  const prevLv = level(state);
  const res = forage(state, kind);
  if (kind === 'meteor') {
    playFever();
    popText(
      '🌠 流星爆发! ' + formatOre(res.oreId) + '×' + res.qty + ' +' + fmt(res.coins) + '金 +' + res.shards + '晶片',
      'crit',
      screenPos,
    );
    toast('成功敲碎彩虹流星陨晶！收获巨量稀有矿与战利晶片！');
  } else if (res.kind === 'chest') {
    playCoin();
    popText(
      (res.crit ? '暴击 ×2! ' : '') + '+' + fmt(res.coins) + ' 金币' + (res.shards ? ' +' + res.shards + '晶片' : ''),
      res.crit ? 'crit' : 'gold',
      screenPos,
    );
  } else {
    chord([659.25, 880, 1046.5], 0.04, 0.036);
    popText(
      (res.crit ? '暴击! ' : '') + formatOre(res.oreId) + ' ×' + res.qty + '  +' + fmt(res.coins) + '金',
      res.crit ? 'crit' : 'ore',
      screenPos,
    );
  }
  if (feverReady(state)) toast('共振槽已满 100%！点击底部「🔥 引爆狂热」释放 2.5× 收益！');
  if (level(state) > prevLv) {
    chord([523.25, 659.25, 783.99, 1046.5], 0.06, 0.042);
    world?.celebrate(0x9ff5c4, 22);
    toast('等级提升至 Lv.' + level(state) + '！');
  }
  save();
  wallet();
  guideUI();
  feverUI();
  if (modal.open && ['orders', 'bag', 'milestones', 'profile', 'smelt'].includes(screen)) openPanel(screen);
}

function onUse(siteId) {
  if (duel) return;
  if (siteId === 'mine') {
    if ((state.hoppers?.mine || 0) >= 2) {
      doHarvestMine();
      return;
    }
    enterCave(true);
    return;
  }
  if (siteId === 'exit') {
    enterCave(false);
    return;
  }
  if (siteId.startsWith('vein')) {
    prospect(Number(siteId.slice(-1)));
    return;
  }
  if (siteId === 'sign') {
    openPanel('orders');
    return;
  }
  if (siteId === 'travel') {
    openPanel('regions');
    return;
  }
  if (siteId === 'haul') {
    if ((state.hoppers?.haul || 0) >= 15) doHarvestHaul();
    openPanel('haul');
    return;
  }
  if (siteId === 'forge') {
    openPanel('smelt');
    return;
  }
  openPanel(siteId);
}

function enterCave(inside) {
  if (duel) return;
  if (!worldReady) {
    openPanel('lode');
    return;
  }
  if (inside) {
    world.switch(state, 'cave');
    if (state.job !== 'mine') startJob('mine', false);
    toast('进入地下矿洞 · 敲碎发光晶簇或在母脉处消耗勘探点定向开采');
  } else {
    world.returnToField('mine');
    toast('已返回地面营地');
  }
  regionUI();
  worklineUI();
  guideUI();
  save();
}

function startJob(kind, notify = true) {
  syncClock(false);
  if (state.job !== kind) {
    state.job = kind;
    state.progress = 0;
  }
  tone(kind === 'mine' ? 520 : 440);
  save();
  worklineUI();
  wallet();
  guideUI();
  if (notify) toast(kind === 'mine' ? '已开启采矿 · 按 F 鼓劲可快速积攒狂热' : '已开启砖场搬砖 · 按 F 鼓劲加速结算');
}

function doHarvestMine() {
  const res = collectMineHopper(state);
  if (!res) return;
  chord([587.33, 783.99, 1046.5], 0.045, 0.042);
  world?.celebrate(zones[state.zone].gem, 24);
  world?.syncCamp(state);
  popText('📦 丰收 +35%! ' + formatOre(res.last) + ' 等 ×' + res.items, res.rare ? 'rare' : 'ore');
  toast('倾倒矿车完成！暴击收获 ×' + res.items + ' 份矿石');
  save();
  wallet();
  worklineUI();
  guideUI();
  if (modal.open && ['camp', 'bag', 'smelt'].includes(screen)) openPanel(screen);
}

function doHarvestHaul() {
  const res = collectHaulHopper(state);
  if (!res) return;
  playCoin();
  chord([523.25, 659.25, 783.99], 0.045, 0.04);
  world?.celebrate(0xffd85e, 24);
  world?.syncCamp(state);
  popText('💰 领赏 +' + fmt(res.coins) + ' 金币 · 水车超频!', 'crit');
  toast('领取砖场工钱 +' + fmt(res.coins) + ' 金币！水车进入 18 秒超频运转！');
  save();
  wallet();
  worklineUI();
  guideUI();
  if (modal.open && ['camp', 'haul'].includes(screen)) openPanel(screen);
}

function doCollectIngots() {
  const res = collectIngots(state);
  if (!res) return;
  playFever();
  world?.celebrate(0xffc84d, 26);
  world?.syncCamp(state);
  popText('🔥 收取 ' + res.name + ' ×' + res.count, 'crit');
  toast('出炉！获得高价值「' + res.name + '」×' + res.count);
  save();
  wallet();
  worklineUI();
  guideUI();
  if (modal.open && ['smelt', 'bag', 'shop', 'orders'].includes(screen)) openPanel(screen);
}

function prospect(i) {
  if (!(i >= 0 && i < 3) || duel) return;
  const cost = i + 1;
  if (state.survey < cost) {
    toast('勘探点不足（' + state.survey + '/' + cost + '）· 每 3 轮采矿获得 1 点');
    if (modal.open && screen === 'lode') openPanel('lode');
    return;
  }
  state.survey -= cost;
  const id = state.zone * 3 + i;
  const n = Math.max(1, Math.round((3 - i) * globalMult(state)));
  state.bag[id] = (state.bag[id] || 0) + n;
  state.stats.totalOres += n;
  addFever(state, 18);
  save();
  chord([587.33, 880, 1174.66], 0.045, 0.04);
  world?.celebrate(zones[state.zone].gem, 20);
  popText('定向开采 · ' + formatOre(id) + ' ×' + n, i === 2 ? 'rare' : 'ore');
  wallet();
  guideUI();
  feverUI();
  if (modal.open && ['lode', 'bag'].includes(screen)) openPanel(screen);
}

function syncClock(notify = true) {
  const now = Date.now();
  const elapsed = (now - state.stamp) / 1000;
  if (elapsed <= 0.05) return;
  const prevLv = level(state);
  const r = work(state, elapsed);
  state.stamp = now;
  if (r.cycles || r.coins || r.items || r.smelted || r.feverEnded) {
    if (r.cycles) addFever(state, r.cycles * 7);
    if (r.feverEnded) world?.syncCamp(state);
    wallet();
    guideUI();
    semiAlertsUI();
    world?.syncCamp(state);
    if (!duel && notify && !document.hidden) {
      if (r.smelted) {
        playCoin();
        popText('🔥 熔炉出锭 ×' + r.smelted, 'crit');
      } else if (r.items && r.last !== null) {
        popText(formatOre(r.last) + ' ×' + r.items + (r.rare ? ' ✨' : ''), r.rare ? 'rare' : 'ore');
        if (r.rare) chord([783.99, 1046.5, 1318.5], 0.05, 0.036);
      } else if (r.coins >= 8) {
        popText('+' + fmt(r.coins) + ' 金币', 'gold');
      }
    }
    if (level(state) > prevLv && notify) {
      chord([523.25, 659.25, 783.99, 1046.5], 0.06, 0.04);
      world?.celebrate(0x9ff5c4, 22);
      toast('升级！巡林矿工达到 Lv.' + level(state));
    }
    if (modal.open && ['shop', 'bag', 'profile', 'camp', 'orders', 'milestones', 'train', 'forge', 'haul'].includes(screen)) {
      openPanel(screen);
    }
    save();
  }
}

function dialog(title, kicker, body, page = '') {
  $('modalTitle').textContent = title;
  $('kicker').textContent = kicker;
  $('modalBody').innerHTML = body;
  if (page) modal.dataset.page = page;
  else delete modal.dataset.page;
  if (!modal.open) modal.showModal();
}

function closePanel() {
  if (modal.open) modal.close();
  screen = '';
}

modal.addEventListener('close', () => {
  if (modal.open) return;
  if (!duel && network) killNet();
  screen = '';
});

function bagRows(trading) {
  const barRows = Object.entries(state.ingots || {})
    .filter(([, n]) => n > 0)
    .map(([zIdx, n]) => {
      const z = +zIdx;
      const hot = state.hotIngot === z;
      const unit = ingotValue(z, 1, state);
      return row(
        thumb('ingot-' + z, 'gold'),
        zones[z].ingot + ' ×' + fmt(n) + ' <span class="pill">精炼锭</span>' + (hot ? ' <span class="pill hot">热销 +45%</span>' : ''),
        zones[z].name + '高价精炼产物 · 单价 ' + fmt(unit) + ' 金币',
        trading ? btn('sellingot-' + z, '出售 ' + fmt(ingotValue(z, n, state)), 'primary warm') : '',
        'ready',
      );
    })
    .join('');

  const oreRows = Object.entries(state.bag)
    .filter(([, n]) => n > 0)
    .map(([id, n]) => {
      const oid = +id;
      const hot = state.hotOre === oid;
      const unit = saleValue(oid, 1, state);
      return row(
        thumb('ore-' + oid, oid % 3 === 2 ? 'rare' : ''),
        formatOre(oid) + ' ×' + fmt(n) + (hot ? ' <span class="pill hot">热销 +45%</span>' : ''),
        zones[Math.floor(oid / 3)].name + ' · 当前单价 ' + fmt(unit) + ' 金币',
        trading ? btn('sell-' + oid, '出售 ' + fmt(saleValue(oid, n, state))) : '',
      );
    })
    .join('');

  return barRows + oreRows || '<div class="empty">背包还是空的！走出门敲碎路边的发光晶簇，或点击底部「开始采矿」吧。</div>';
}

function heatValue() {
  return 0.5 - 0.5 * Math.cos((performance.now() / 1350) * Math.PI * 2);
}

function openPanel(k) {
  if (duel && !['help', 'profile', 'leave'].includes(k)) {
    closePanel();
    toast('对战进行中');
    return;
  }
  screen = k;
  const z = zones[state.zone];
  const p = playerStats(state);
  const lv = level(state);
  const r = rates(state);

  if (k === 'camp') {
    const mCap = mineHopperCap(state);
    const hCap = haulHopperCap(state);
    const mHop = state.hoppers?.mine || 0;
    const hHop = state.hoppers?.haul || 0;
    dialog(
      '营地扩建与半自动工坊',
      z.name + ' / CAMP EXPANSION',
      '<div class="stats">' +
        '<div><small>实时金币</small><b class="gold">+' + (r.goldPerSec >= 10 ? fmt(r.goldPerSec) : r.goldPerSec.toFixed(1)) + '/秒</b></div>' +
        '<div><small>实时矿石</small><b class="teal">+' + r.orePerSec.toFixed(2) + '/秒</b></div>' +
        '<div><small>全局倍率</small><b class="purple">×' + r.mult.toFixed(2) + '</b></div>' +
      '</div>' +
      (mCap > 0 || hCap > 0
        ? '<div class="notice warm"><strong>半自动收菜加成：</strong>' +
          (mCap > 0 ? '矿车已攒 <b>' + mHop + '/' + mCap + '</b>（主动收矿 +35% 暴击）　' : '') +
          (hCap > 0 ? '工钱箱已攒 <b>' + fmt(hHop) + '/' + fmt(hCap) + '</b>（主动领赏 +30% 并超频）' : '') +
          '<div class="dialogControls" style="margin-top:8px">' +
          (mCap > 0 ? btn('harvest-mine', '📦 倾倒收矿 (+35%)', mHop > 0 ? 'primary' : 'secondary', mHop <= 0) : '') +
          (hCap > 0 ? btn('harvest-haul', '💰 领赏并超频 (+30%)', hHop > 0 ? 'primary warm' : 'secondary', hHop <= 0) : '') +
          '</div></div>'
        : '<p class="intro">每建造或升级设施，<strong>3D 营地中会立刻出现对应的矿机、巡逻奶蛙、双烟囱熔炉或冲天晶塔</strong>（Lv.1 / Lv.3 / Lv.6 均有明显外观进化）！</p>') +
      Object.entries(crews)
        .map(([id, v]) => {
          const cur = state.crews[id] || 0;
          const cost = crewPrice(state, id);
          const tierTag = cur >= 6 ? '三阶奇观' : cur >= 3 ? '二阶进阶' : cur >= 1 ? '一阶建成' : '未建造';
          return row(
            thumb('crew-' + id, cur >= 3 ? 'gold' : ''),
            v.name + ' · Lv.' + cur + '/' + v.max + ' <span class="pill tier">' + tierTag + '</span>',
            v.desc,
            btn(
              'crew-' + id,
              cur >= v.max ? '已满级' : icon('coin', 14) + ' ' + fmt(cost),
              state.gold >= cost && cur < v.max ? 'primary' : 'secondary',
              cur >= v.max || state.gold < cost,
            ),
            state.gold >= cost && cur < v.max ? 'ready' : '',
          );
        })
        .join('') +
      '<div class="dialogControls">' +
        btn('panel-smelt', '🔥 前往精炼熔炉', 'primary warm') +
        btn('panel-relics', icon('gem', 14) + ' 晶片圣物') +
      '</div>',
    );
  } else if (k === 'smelt' || k === 'forge') {
    const isForge = k === 'forge';
    const baseOreId = state.zone * 3;
    const baseHave = state.bag[baseOreId] || 0;
    const canQueue = Math.floor(baseHave / 3);
    const q = state.smelt.queue || 0;
    const ready = state.smelt.ready || 0;
    const smZone = zones[state.smelt.zone ?? state.zone];
    dialog(
      isForge ? '河畔铁匠铺 · 枪甲锻造' : '烈焰精炼熔炉',
      '半自动高价冶炼 / SMELTER & FORGE',
      '<div class="seg">' +
        btn('panel-smelt', '🔥 矿石精炼炉' + (ready ? ' (' + ready + '待取)' : ''), isForge ? 'secondary' : 'primary warm') +
        btn('panel-forge', '⚔️ 武器护甲锻造', isForge ? 'primary' : 'secondary') +
      '</div>' +
      (isForge
        ? '<p class="intro">强化狙击枪与护甲以击败各矿区守门人；建造「烈焰精炼熔炉」可让所有矿石和金锭售价飙升！</p>' +
          Object.entries(skills)
            .filter(([id]) => ['gun', 'armor'].includes(id))
            .map(([id, v]) =>
              row(
                thumb('skill-' + id),
                v.name + ' · Lv.' + state.skills[id],
                v.desc,
                btn(
                  'up-' + id,
                  state.skills[id] >= 12 ? '已满级' : icon('coin', 14) + ' ' + fmt(price(state, id)),
                  state.gold >= price(state, id) && state.skills[id] < 12 ? 'primary' : 'secondary',
                  state.skills[id] >= 12 || state.gold < price(state, id),
                ),
              ),
            )
            .join('') +
          '<div class="notice">当前决斗战力：生命 <strong>' + p.hp + '</strong> · 基础伤害 <strong>' + p.attack + '</strong></div>'
        : '<div class="furnaceBox">' +
            '<div class="furnaceHead">' +
              thumb('ingot-' + (q > 0 || ready > 0 ? state.smelt.zone : state.zone), 'gold') +
              '<div class="furnaceMeta">' +
                '<strong>' + smZone.ingot + '（单价 ' + fmt(ingotValue(q > 0 || ready > 0 ? state.smelt.zone : state.zone, 1, state)) + ' 金币，约原矿 2.8 倍！）</strong>' +
                '<small>配方：3 份「' + z.ore[0] + '」（现有 ' + fmt(baseHave) + ' 份）→ 1 块「' + z.ingot + '」 · 耗时 ' + smeltDuration(state).toFixed(1) + '秒</small>' +
              '</div>' +
            '</div>' +
            (q > 0
              ? '<div class="miniProg" style="margin-top:10px;background:#5e3c28"><i id="smeltProg" style="width:' + pct(state.smelt.progress / smeltDuration(state)) + '"></i></div>' +
                '<div class="heatBar" title="指针进入中央金色炽热区时点击鼓风，可瞬间加速并暴击双倍出锭！"><i id="heatNeedle"></i></div>' +
                '<div class="dialogControls" style="margin-top:8px">' +
                  btn('stoke-smelt', '🔥 鼓风加炭（中央暴击双倍！）', 'primary warm') +
                  '<span style="font-size:12px;color:#ffd8a8">冶炼队列：剩余 ' + q + ' 块</span>' +
                '</div>'
              : '<p style="font-size:12px;color:#f5ccb0;margin-top:10px">当前炉膛待命。投入原矿后熔炉会自动持续冶炼，趁热「鼓风加炭」还能触发双倍出锭！</p>') +
            '<div class="dialogControls" style="margin-top:10px">' +
              btn('smelt-1', '投入 3 份' + z.ore[0] + '炼 1 块', 'primary', canQueue < 1 || (q > 0 && state.smelt.zone !== state.zone)) +
              btn('smelt-all', '全部投入（×' + canQueue + '）', 'secondary', canQueue < 2 || (q > 0 && state.smelt.zone !== state.zone)) +
              (ready > 0 ? btn('collect-ingots', '✨ 收取出炉金锭 ×' + ready, 'primary warm') : '') +
            '</div>' +
          '</div>' +
          row(
            thumb('crew-smelter', 'gold'),
            crews.smelter.name + ' · Lv.' + state.crews.smelter + '/' + crews.smelter.max,
            crews.smelter.desc,
            btn(
              'crew-smelter',
              state.crews.smelter >= crews.smelter.max ? '已满级' : icon('coin', 14) + ' ' + fmt(crewPrice(state, 'smelter')),
              state.gold >= crewPrice(state, 'smelter') ? 'primary' : 'secondary',
              state.crews.smelter >= crews.smelter.max || state.gold < crewPrice(state, 'smelter'),
            ),
          )),
    );
  } else if (k === 'orders' || k === 'milestones') {
    const isMile = k === 'milestones';
    const readyO = readyOrdersCount();
    const readyM = unclaimedCount(state);
    dialog(
      isMile ? '开拓里程碑成就' : '悬赏委托与市场行情',
      '营地公告栏 / CONTRACTS',
      '<div class="seg">' +
        btn('panel-orders', '📜 悬赏订单' + (readyO ? ' (' + readyO + '可交)' : ''), isMile ? 'secondary' : 'primary') +
        btn('panel-milestones', '🏆 里程碑加成' + (readyM ? ' (' + readyM + '可领)' : ''), isMile ? 'primary' : 'secondary') +
      '</div>' +
      (isMile
        ? '<p class="intro">每领取 1 项里程碑都会<strong>永久叠加全局金币与采矿倍率</strong>，并立刻发放丰厚金币与战利晶片！</p>' +
          milestones
            .map((m) => {
              const done = state.claimed.includes(m.id);
              const ok = m.check(state);
              const [cur, need] = m.progress(state);
              return row(
                thumb(done ? 'misc-gold' : 'misc-shard', ok && !done ? 'gold' : ''),
                m.name + ' <span class="pill ' + (done ? 'done' : '') + '">永久全局 +' + Math.round(m.bonus * 100) + '%</span>',
                m.desc +
                  '（' + fmt(cur) + '/' + fmt(need) + '）· 奖励 ' + fmt(m.gold) + ' 金 + ' + m.shards + ' 晶片' +
                  '<div class="miniProg"><i style="width:' + bar(cur, need) + '"></i></div>',
                btn('claim-' + m.id, done ? '已领取' : ok ? '立即领取' : '进行中', ok && !done ? 'primary warm' : 'secondary', done || !ok),
                ok && !done ? 'ready' : '',
              );
            })
            .join('')
        : '<div class="notice warm">今日热销：<strong>' +
          formatOre(state.hotOre) +
          '</strong> 与 <strong>' +
          zones[state.hotIngot >= 0 ? state.hotIngot : state.zone].ingot +
          '</strong>（阿麦收购溢价 <strong>+45%</strong>）· 累计完成 ' + state.ordersDone + ' 单</div>' +
          ensureOrders(state)
            .map((o, idx) => {
              const [cur, need] = orderProgress(state, o);
              const ok = cur >= need;
              const th = o.kind === 'ore' ? 'ore-' + o.oreId : o.kind === 'ingot' ? 'ingot-' + o.oreId : o.kind === 'forage' ? 'misc-chest' : 'skill-mine';
              return row(
                thumb(th, ok ? 'gold' : ''),
                o.label + (ok ? ' <span class="pill done">可交付</span>' : ''),
                '进度 ' + cur + '/' + need + ' · 奖励 <strong>' + fmt(o.gold) + ' 金币 + ' + o.shards + ' 晶片</strong>' +
                  '<div class="miniProg"><i style="width:' + bar(cur, need) + '"></i></div>',
                btn('order-' + idx, ok ? '交付领奖' : '未完成', ok ? 'primary warm' : 'secondary', !ok),
                ok ? 'ready' : '',
              );
            })
            .join('') +
          '<div class="dialogControls">' +
            btn('panel-shop', icon('shop', 14) + ' 前往阿麦货摊') +
            btn('panel-smelt', '🔥 精炼熔炉') +
            btn('panel-camp', icon('camp', 14) + ' 营地扩建') +
          '</div>'),
    );
  } else if (k === 'map' || k === 'regions') {
    const isRegions = k === 'regions';
    if (!isRegions) {
      dialog(
        (world?.cavern ? '地下矿洞' : z.name) + ' · 勘探图',
        '点击任意路标可快速传送 / ATLAS',
        '<div class="seg">' +
          btn('panel-map', '🗺️ 本地实景图', 'primary') +
          btn('panel-regions', '🚩 四大矿区远行', 'secondary') +
        '</div>' +
        '<div class="chart"><canvas id="fullMap"></canvas><div id="mapPins"></div></div>' +
        '<p class="mapNote">青点=发光晶簇，金点=河畔宝箱，粉点=彩虹流星。点击地图路标可一键快速传送，或设好金色地面指引线自己漫步过去。</p>' +
        '<div class="dialogControls">' +
          (world?.cavern
            ? btn('leave-cave', icon('camp', 14) + ' 返回地面营地', 'primary')
            : btn('enter-cave', icon('pick', 14) + ' 传送进松岩矿洞', 'primary')) +
          btn('tp-shop', '传送至货摊') +
          btn('tp-forge', '传送至熔炉') +
          btn('tp-portal', '传送至竞技场') +
        '</div>',
        'map',
      );
      const canvas = $('fullMap');
      const view = world?.view() || { x: 1, z: 23, yaw: 0, zone: state.zone, area: 'field', wilds: [] };
      const pins = drawMap(canvas, view);
      const list = view.area === 'cave' ? caveSites : sites;
      $('mapPins').innerHTML = Object.entries(pins)
        .map(
          ([id, pt]) =>
            '<button class="chartPin" data-action="tp-' +
            id +
            '" style="left:' +
            pt.left +
            '%;top:' +
            pt.top +
            '%" title="点击快速传送">' +
            icon(list[id].icon, 12) +
            (id.startsWith('vein') ? z.ore[Number(id.slice(-1))] : list[id].name) +
            '</button>',
        )
        .join('');
    } else {
      dialog(
        '四大矿区远行',
        '山口驿站 / REGIONS',
        '<div class="seg">' +
          btn('panel-map', '🗺️ 本地实景图', 'secondary') +
          btn('panel-regions', '🚩 四大矿区远行', 'primary') +
        '</div>' +
        zones
          .map((v, i) => {
            const current = i === state.zone;
            const opened = i < state.open;
            const ok = i === state.open && gate(state, i);
            const req = i
              ? '前区守门人 ' + state.cleared[i - 1] + '/3 · 等级 ' + lv + '/' + v.level + ' · ' + fmt(v.cost) + ' 金币'
              : '初始营地';
            return row(
              thumb('ore-' + (i * 3 + 2), 'rare'),
              '0' + (i + 1) + ' · ' + v.name + (current ? ' <span class="pill done">当前</span>' : ''),
              v.tag + ' · 基础工钱 ' + v.wage + ' 金 · 特产 ' + v.ore.join(' / ') + ' & ' + v.ingot + (opened ? '' : '<br>解锁条件：' + req),
              btn('travel-' + i, current ? '当前区域' : opened ? '前往' : ok ? '立即解锁' : icon('lock', 13) + ' 未解锁', ok ? 'primary warm' : 'secondary', current || (!opened && !ok)),
              ok ? 'ready' : current ? 'current' : '',
            );
          })
          .join(''),
      );
    }
  } else if (k === 'bag' || k === 'relics') {
    const isRelic = k === 'relics';
    dialog(
      isRelic ? '战利晶片圣物' : '背包仓库与精炼锭',
      '3D 实物图鉴 / INVENTORY',
      '<div class="seg">' +
        btn('panel-bag', '🎒 矿石与金锭', isRelic ? 'secondary' : 'primary') +
        btn('panel-relics', '💎 晶片圣物 (' + fmt(state.shards) + ' 晶片)', isRelic ? 'primary' : 'secondary') +
      '</div>' +
      (isRelic
        ? '<p class="intro">使用战利晶片（来自守门人挑战、悬赏订单、流星陨晶与里程碑）锻造永久传承圣物！</p>' +
          Object.entries(relics)
            .map(([id, v]) => {
              const cur = state.relics[id] || 0;
              const cost = relicPrice(state, id);
              return row(
                thumb('relic-' + id, 'rare'),
                v.name + ' · Lv.' + cur + '/' + v.max,
                v.desc,
                btn('relic-' + id, cur >= v.max ? '已满级' : icon('gem', 13) + ' ' + cost + ' 晶片', state.shards >= cost && cur < v.max ? 'primary warm' : 'secondary', cur >= v.max || state.shards < cost),
                state.shards >= cost && cur < v.max ? 'ready' : '',
              );
            })
            .join('')
        : '<div class="stats">' +
            '<div><small>原矿 / 精炼锭</small><b class="teal">' + fmt(bagTotal(state)) + ' / ' + fmt(ingotTotal(state)) + '</b></div>' +
            '<div><small>全部估值</small><b class="gold">' + fmt(saleTotal(state)) + '</b></div>' +
            '<div><small>战利晶片</small><b class="purple">' + fmt(state.shards) + '</b></div>' +
          '</div>' +
          bagRows(false) +
          '<div class="dialogControls">' +
            btn('sell-everything', icon('coin', 15) + ' 一键全售 · ' + fmt(saleTotal(state)), 'primary warm', !saleTotal(state)) +
            btn('panel-smelt', '🔥 精炼升值 (2.8×)', 'primary') +
            btn('panel-shop', '阿麦货摊与换装') +
          '</div>'),
    );
  } else if (k === 'shop') {
    dialog(
      '阿麦的货摊',
      '流动商人 / MARKET & OUTFITS',
      '<p class="intro">「今天 <strong>' + formatOre(state.hotOre) + '</strong> 和 <strong>' + zones[state.hotIngot >= 0 ? state.hotIngot : state.zone].ingot + '</strong> 暴涨 <strong>+45%</strong>！先去熔炉炼成金锭再卖给我赚得更多哦！」</p>' +
      bagRows(true) +
      '<div class="dialogControls">' +
        btn('sell-everything', icon('coin', 15) + ' 全部出售 · ' + fmt(saleTotal(state)), 'primary warm', !saleTotal(state)) +
        btn('panel-smelt', '🔥 先去精炼成锭') +
        btn('panel-orders', icon('list', 14) + ' 悬赏订单') +
      '</div>' +
      '<h3 class="smallhead">战利晶片兑换 · 巡林奶蛙装束</h3>' +
      themes
        .map((t, i) =>
          row(
            thumb('skin-' + i),
            t,
            '穿戴后实时更新 3D 奶蛙外观与背包配色',
            btn('skin-' + i, state.skin === i ? '穿戴中' : state.owned.includes(i) ? '穿戴' : i * 4 + ' 晶片', state.owned.includes(i) && state.skin !== i ? 'primary' : 'secondary', state.skin === i || (!state.owned.includes(i) && state.shards < i * 4)),
          ),
        )
        .join(''),
    );
  } else if (k === 'train') {
    dialog(
      '草甸训练场',
      '教官青芒 / SKILLS TRAINING',
      '<p class="intro">「熟手看矿脉，老手看节奏。升级手艺后，手动采矿、野外敲晶、熔炉与搬砖都会全面提速！」</p>' +
      Object.entries(skills)
        .filter(([id]) => ['mine', 'haul', 'speed'].includes(id))
        .map(([id, v]) =>
          row(
            thumb('skill-' + id),
            v.name + ' · Lv.' + state.skills[id],
            v.desc,
            btn('up-' + id, state.skills[id] >= 12 ? '已满级' : icon('coin', 14) + ' ' + fmt(price(state, id)), state.gold >= price(state, id) && state.skills[id] < 12 ? 'primary' : 'secondary', state.skills[id] >= 12 || state.gold < price(state, id)),
            state.gold >= price(state, id) && state.skills[id] < 12 ? 'ready' : '',
          ),
        )
        .join('') +
      '<div class="notice">当前每轮采矿 <strong>' + Math.max(1, Math.round((state.skills.mine + 1) * globalMult(state))) + '</strong> 份 · 单轮搬运 <strong>' + fmt(wage(state)) + '</strong> 金币</div>',
    );
  } else if (k === 'haul') {
    const cLv = state.crews.haulers || 0;
    const cCost = crewPrice(state, 'haulers');
    const hHop = state.hoppers?.haul || 0;
    dialog(
      '东岸水车砖场',
      '砖场工头 / BRICKYARD',
      '<p class="intro">「搬砖直接结现钱；雇上水车搬运队后，巡逻奶蛙会持续把金币存进工钱箱，亲自来领赏还能享 +30% 奖金并超频水车！」</p>' +
      '<div class="stats">' +
        '<div><small>单轮工钱</small><b class="gold">' + fmt(wage(state)) + '</b></div>' +
        '<div><small>待领工钱箱</small><b class="teal">' + fmt(hHop) + '</b></div>' +
        '<div><small>水车搬运队</small><b>Lv.' + cLv + '</b></div>' +
      '</div>' +
      '<div class="dialogControls">' +
        btn('quick-haul', icon('play', 14) + (state.job === 'haul' ? '正在搬砖中' : '开始搬砖'), 'primary', state.job === 'haul') +
        (hHop > 0 ? btn('harvest-haul', '💰 领赏并超频 (+' + fmt(Math.round(hHop * 1.3)) + ')', 'primary warm') : '') +
        btn('crew-haulers', cLv >= crews.haulers.max ? '搬运队满级' : '扩建搬运队 · ' + fmt(cCost) + ' 金', 'secondary', cLv >= crews.haulers.max || state.gold < cCost) +
      '</div>',
    );
  } else if (k === 'portal' || k === 'pvp') {
    const online = k === 'pvp';
    dialog(
      online ? '双人 PvP 竞技场' : '古环遗迹 · 守门人挑战',
      z.name + ' / ARENA',
      '<div class="seg">' +
        btn('panel-portal', '⚔️ 守门人挑战', online ? 'secondary' : 'primary') +
        btn('panel-pvp', '🤝 双人 PvP', online ? 'primary' : 'secondary') +
      '</div>' +
      (online
        ? '<p class="intro">两位真人轮流把握准星时机。双方使用相同的生命与伤害，每人可使用一次 3D 能量护盾。</p>' +
          row(thumb('skin-0'), '同屏对决', '两位玩家共用一台设备，交替出手。', btn('local-duel', '立即开战', 'primary warm')) +
          row(thumb('relic-magnet'), '好友联机', '通过 WebRTC 邀请与回执直连两台设备。', btn('panel-net', '好友房间'))
        : '<p class="intro">依次击败本区三名守门人。首胜掉落大量金币、经验与战利晶片，用来锻造圣物并解锁新矿区！</p>' +
          z.enemies
            .map((n, i) => {
              const es = enemyStats(state, i);
              const unlocked = i <= state.cleared[state.zone];
              return row(
                thumb('skin-' + ((state.zone + i + 1) % 4), unlocked ? 'gold' : ''),
                n + (i < state.cleared[state.zone] ? ' <span class="pill done">已通关</span>' : ''),
                '生命 ' + es.hp + ' · 攻击 ' + es.attack + ' · 首胜 ' + fmt(Math.round((state.zone + 1) * (i + 1) * 45 * globalMult(state))) + ' 金 + ' + ((state.zone + 1) * (i + 1) + 2) + ' 晶片',
                btn('fight-' + i, !unlocked ? '未解锁' : i < state.cleared[state.zone] ? '再战' : '立即挑战', i === state.cleared[state.zone] ? 'primary warm' : 'secondary', !unlocked),
                i === state.cleared[state.zone] ? 'ready' : '',
              );
            })
            .join('') +
          '<div class="notice">当前战力：生命 <strong>' + p.hp + '</strong> · 狙击基础伤害 <strong>' + p.attack + '</strong>' + (state.relics.scope ? ' · 精准暴击 +' + state.relics.scope * 15 + '%' : '') + '</div>'),
    );
  } else if (k === 'lode') {
    dialog(
      '矿脉定向勘探',
      z.name + '矿洞 / PROSPECTING',
      '<p class="intro">当前勘探点 <strong>' + state.survey + '/6</strong> · 每完成 3 轮采矿获得 1 点，野外敲碎晶簇也有机会获赠。</p>' +
      z.ore
        .map((n, i) =>
          row(
            thumb('ore-' + (state.zone * 3 + i), i === 2 ? 'rare' : ''),
            n + ' ×' + Math.max(1, Math.round((3 - i) * globalMult(state))),
            '消耗 ' + (i + 1) + ' 勘探点（享受全局倍率加成）',
            btn('prospect-' + i, '立即开采', state.survey >= i + 1 ? 'primary' : 'secondary', state.survey < i + 1),
          ),
        )
        .join(''),
    );
  } else if (k === 'net') {
    netPanel();
  } else if (k === 'profile') {
    const prestigeReady = canPrestige(state);
    dialog(
      '矿工档案与开拓传承',
      '巡林矿工 / PROFILE',
      row(
        '<img class="avatarLarge" src="./assets/avatar.png" alt="">',
        '巡林矿工 · Lv.' + lv + (state.charters ? ' <span class="pill">开拓星 ×' + state.charters + '</span>' : ''),
        '装束「' + themes[state.skin] + '」 · 所在：' + z.name + ' · 全局倍率 ×' + globalMult(state).toFixed(2),
      ) +
      '<div class="stats">' +
        '<div><small>野外寻晶</small><b class="teal">' + fmt(state.counts.forage) + '</b></div>' +
        '<div><small>炼出金锭</small><b class="gold">' + fmt(state.counts.smelt) + '</b></div>' +
        '<div><small>通关守卫</small><b class="purple">' + state.cleared.reduce((a, b) => a + b, 0) + '/12</b></div>' +
      '</div>' +
      '<div class="notice">经验 ' + fmt(state.xp) + ' / ' + fmt(30 * lv * lv) + ' · 累计金币 ' + fmt(state.stats.totalGold) + ' · 订单 ' + state.ordersDone + ' 笔 · 狂热 ' + state.counts.fever + ' 次 · 生命 ' + p.hp + ' · 伤害 ' + p.attack + '</div>' +
      '<h3 class="smallhead">开拓新纪元（声望传承）</h3>' +
      '<p class="intro">解锁第 4 矿区「紫烬深境」并击败至少 1 名深境守门人后，可开启新纪元：保留<strong>全部晶片、圣物、装束与里程碑</strong>，并永久获得 1 枚开拓星（全局收益再 +50%）。</p>' +
      '<div class="dialogControls">' +
        btn('panel-milestones', '🏆 里程碑成就') +
        btn('panel-relics', '💎 晶片圣物') +
        btn('do-prestige', '开启新纪元 (+50% 全局)', prestigeReady ? 'primary warm' : 'secondary', !prestigeReady) +
      '</div>',
    );
  } else if (k === 'help') {
    dialog(
      '画质设置与游戏菜单',
      'SETTINGS & FIELD GUIDE',
      '<h3 class="smallhead" style="margin-top:0">画面质量（实时生效）</h3>' +
      '<div class="qualGrid">' +
        qualities
          .map(
            (q) =>
              '<button class="qualCard ' + (state.quality === q ? 'active' : '') + '" data-action="quality-' + q + '">' +
              qualityLabels[q].name +
              '<small>' + (q === 'low' ? '无阴影' : q === 'medium' ? '1K阴影' : q === 'high' ? '2K柔影' : '4K极致') + '</small></button>',
          )
          .join('') +
      '</div>' +
      '<div class="notice" style="margin-bottom:12px">' + (qualityLabels[state.quality]?.desc || '') + '</div>' +
      '<div class="dialogControls" style="margin-bottom:12px">' +
        btn('toggle-sound', icon(state.sound ? 'volume' : 'mute', 15) + (state.sound ? ' 音效：开' : ' 音效：关')) +
        btn('export', icon('saved', 15) + ' 导出存档') +
        btn('import', icon('bag', 15) + ' 导入存档') +
      '</div>' +
      '<input type="file" id="saveFile" accept=".json,application/json" hidden>' +
      '<h3 class="smallhead">玩法上手指南</h3>' +
      '<div class="manual">' +
        '<p><strong>1. 自由操控：</strong>WASD 移动，Shift 奔跑，Space 跳跃，拖拽旋转视角（树叶自动虚化防遮挡），<strong>左键短按或按 E 挥镐敲晶/互动</strong>（无误触点击跟随）。</p>' +
        '<p><strong>2. 半自动爽感循环：</strong>野外敲碎发光晶簇与限时<strong>彩虹流星</strong> → 扩建 4 大营地设施（3D 外观逐级进化，主动收矿/领工钱享 +30%~35% 暴击与超频）→ 在熔炉里把原矿炼成 <strong>2.8 倍高价金锭</strong> 并趁热「鼓风加炭」赌双倍！</p>' +
        '<p><strong>3. 矿脉狂热：</strong>按 F 鼓劲、敲晶或收菜可蓄满共振槽，随时手动引爆 <strong>2.5× 黄金狂热</strong> 并召唤流星晶！</p>' +
      '</div>' +
      (saveProblem ? '<div class="notice warm">当前浏览器禁止本地存储，请使用导出功能备份存档。</div>' : '') +
      '<h3 class="smallhead">角色模型署名</h3><p class="intro">奶蛙模型来自 gyz6666 的非商业学习项目，游戏版做了减面与换装。<a href="https://github.com/gyz6666/naiwa-static-model/blob/main/LICENSE.md" target="_blank" rel="noopener">查看来源与许可</a></p>',
    );
  } else if (k === 'leave') {
    dialog(
      '退出本场对战？',
      '竞技场 / ARENA',
      '<p class="intro">本局将结束。已获得的矿石、装备和挑战记录都会保留。</p><div class="dialogControls">' +
        btn('cancel-leave', '继续对战', 'primary') +
        btn('exit-duel', '退出本局') +
      '</div>',
    );
  }
}

function netPanel() {
  dialog(
    '好友联机',
    '双人决斗 / PEER TO PEER',
    '<p class="intro">房主发送邀请，对手打开后生成回执，再把回执发给房主。双方保持此页打开。</p>' +
      (!network
        ? '<div class="dialogControls">' + btn('host', '创建邀请', 'primary') + btn('join', '使用收到的邀请') + '</div>'
        : '') +
      '<label class="fieldLabel" for="signalIn">' + (peerSide === 0 && invite ? '对手的回执' : '收到的邀请或回执') + '</label>' +
      '<textarea id="signalIn" rows="2" placeholder="在这里粘贴"></textarea>' +
      (invite || reply
        ? '<label class="fieldLabel" for="signalOut">' + (reply ? '发给房主的回执' : '发给好友的邀请链接') + '</label>' +
          '<textarea id="signalOut" rows="2" readonly></textarea><div class="dialogControls">' +
          btn('copy-code', '复制' + (reply ? '回执' : '邀请')) +
          (invite ? btn('accept', '连接对手', 'primary', signalBusy) : '') +
          '</div>'
        : '') +
      '<p class="notice" style="margin-top:12px" id="netStatus">' + (netStatus || '跨设备直连需要浏览器支持 WebRTC。') + '</p>' +
      (network ? '<div class="dialogControls">' + btn('reset-net', '重新连接') + '</div>' : ''),
  );
  if ($('signalOut')) $('signalOut').value = reply || packLink(invite);
  if (!invite && !reply && incoming) $('signalIn').value = incoming;
}

let incoming = location.hash.startsWith('#join=') ? location.hash.slice(6) : '';
function killNet() {
  network?.close();
  network = null;
  signalBusy = false;
  invite = '';
  reply = '';
  netStatus = '';
}
function makeLink(side) {
  killNet();
  peerSide = side;
  let link;
  link = new PeerLink(
    () => {
      if (network !== link) return;
      netStatus = '已连接';
      if (side === 0) {
        startDuel('online');
        sendSnapshot();
      }
    },
    (m) => {
      if (network !== link) return;
      if (side === 1 && m.type === 'state' && m.data?.mode === 'online' && Array.isArray(m.data.hp) && m.data.hp.length === 2) {
        if (!duel) startDuel('online');
        const old = duel.last?.id;
        if (!applyPeerState(duel, m.data)) return;
        waitingShot = false;
        if (duel.last && duel.last.id !== old) world?.shoot(duel.last.side, duel.last.quality);
        afterShot();
      } else if (side === 0 && m.type === 'shot' && duel?.mode === 'online' && duel.turn === 1 && duel.winner === null) {
        takeShot(m.q, !!m.guard);
        sendSnapshot();
      } else if (m.type === 'left') {
        endDuel(true);
        toast('好友已离开对战');
      }
    },
    () => {
      if (network !== link) return;
      if (duel?.mode === 'online') {
        if (duel.winner === null) {
          endDuel(true);
          toast('好友连接已断开');
        } else killNet();
      } else {
        killNet();
        netStatus = '连接未能建立，可重新交换邀请或使用同屏模式。';
        if (screen === 'net') netPanel();
      }
    },
  );
  network = link;
  return link;
}
async function signal(actName) {
  if (signalBusy) return;
  const input = $('signalIn')?.value.trim() || incoming;
  try {
    if (actName === 'copy-code') {
      const field = $('signalOut');
      try {
        await navigator.clipboard.writeText(field.value);
        toast('已复制');
      } catch {
        field.select();
        toast('已选中连接码，可手动复制');
      }
      return;
    }
    if (actName === 'reset-net') {
      killNet();
      incoming = '';
      netPanel();
      return;
    }
    if (actName === 'accept') {
      if (!input) throw Error('请先粘贴对方发回的回执');
      if (!network) throw Error('请先创建邀请');
      signalBusy = true;
      await network.accept(input);
      netStatus = '正在直连好友…';
    } else {
      if (actName === 'join' && !input) throw Error('请先粘贴房主的邀请');
      const l = makeLink(actName === 'host' ? 0 : 1);
      signalBusy = true;
      netStatus = '正在收集连接信息…';
      netPanel();
      if (actName === 'host') invite = await l.offer();
      else reply = await l.answer(input);
      netStatus = actName === 'host' ? '邀请已生成，等待好友回执。' : '请将回执发给房主，等待连接。';
    }
  } catch (e) {
    if (actName !== 'accept') killNet();
    netStatus = '连接提示 · ' + (e.message || '浏览器未提供点对点连接');
  } finally {
    signalBusy = false;
    if (screen === 'net' && !duel) netPanel();
  }
}
function sendSnapshot() {
  network?.send({ type: 'state', data: duel });
}

function startDuel(mode, index = 0) {
  if (duel) return;
  if (mode === 'pve' && (index > state.cleared[state.zone] || index < 0 || index > 2)) return;
  closePanel();
  duel = new Duel(state, mode, index);
  duelResult = '';
  waitingShot = false;
  guard = false;
  shotLock = performance.now() + 420;
  aimStart = performance.now();
  document.body.classList.add('battling');
  world?.switch(state, mode === 'pve' ? String(index + 1) : 'pvp');
  world?.setDuelGuard(duel.guarded);
  regionUI();
  battleUI();
}
function aimValue() {
  const period = duel?.mode === 'pve' ? 1800 - state.zone * 90 - duel.index * 45 : 1530;
  return 0.5 - 0.5 * Math.cos(((performance.now() - aimStart) / period) * Math.PI * 2);
}
function isMyTurn() {
  return (
    duel &&
    duel.winner === null &&
    !waitingShot &&
    (duel.mode === 'local' || (duel.mode === 'pve' ? duel.turn === 0 : duel.turn === peerSide))
  );
}
function fire() {
  if (!isMyTurn() || performance.now() < shotLock) return;
  const q = 1 - Math.abs(aimValue() - 0.5) * 2;
  if (duel.mode === 'online' && peerSide === 1) {
    network?.send({ type: 'shot', q, guard });
    waitingShot = true;
    guard = false;
    battleUI();
    return;
  }
  takeShot(q, guard);
  if (duel?.mode === 'online') sendSnapshot();
}
function takeShot(q, shield) {
  if (!duel || duel.winner !== null) return;
  const old = duel.turn;
  duel.shoot(q, shield);
  world?.shoot(old, duel.last.quality);
  world?.setDuelGuard(duel.guarded);
  const pos = old === 0 ? world?.foeScreen() : world?.heroScreen();
  popText((duel.last.quality > 0.91 ? '精准! -' : '-') + duel.last.damage, duel.last.quality > 0.91 ? 'crit' : 'dmg', pos);
  tone(q > 0.9 ? 740 : 210, 0.16, q > 0.9 ? 'triangle' : 'sawtooth', 0.048, 0.6);
  afterShot();
}
function afterShot() {
  guard = false;
  shotLock = performance.now() + 460;
  aimStart = performance.now();
  if (duel.mode === 'local' && duel.winner === null) world?.setCombatSide(duel.turn);
  if (duel.winner !== null && !duelResult) {
    if (duel.mode === 'pve') {
      if (duel.winner === 0) {
        const r = reward(state, duel.index);
        duelResult = (r.first ? '首胜奖励' : '重赛奖励') + ' · +' + fmt(r.coins) + ' 金币 +' + r.shards + ' 晶片';
        playFever();
      } else duelResult = '可以去铁匠铺强化枪甲，再来挑战！';
    } else {
      state.counts.pvp++;
      duelResult = '双人公平对决已完成';
      chord([523.25, 659.25, 783.99], 0.06, 0.04);
    }
    save();
    wallet();
    guideUI();
  }
  battleUI();
  clearTimeout(aiTimer);
  if (duel.mode === 'pve' && duel.turn === 1 && duel.winner === null)
    aiTimer = setTimeout(
      () => takeShot(0.28 + Math.random() * (0.4 + state.zone * 0.05), duel.hp[1] < duel.max[1] * 0.48),
      950,
    );
}
function battleUI() {
  const hud = $('battleHud');
  const d = duel;
  if (!hud) return;
  if (!d) {
    hud.hidden = true;
    return;
  }
  hud.hidden = false;
  const log = d.last
    ? d.names[d.last.side] + (d.last.quality > 0.91 ? ' 精准暴击' : ' 命中') + ' · ' + d.last.damage + ' 伤害' + (d.last.shield ? '（护盾减伤）' : '')
    : '游标进入金色中心时点击「射击」或按空格！';
  const over = d.winner !== null;
  const me = isMyTurn();
  hud.innerHTML =
    '<div class="hpbox">' +
    d.names
      .map(
        (n, i) =>
          '<div><strong>' + n + (d.guarded[i] ? ' 🛡' : '') + '</strong><small>' + d.hp[i] + ' / ' + d.max[i] + '</small><div class="hpbar ' + (i ? 'red' : '') + '"><i style="width:' + bar(d.hp[i], d.max[i]) + '"></i></div></div>',
      )
      .join('') +
    '</div><div class="battleLog">回合 ' + d.round + ' · ' + log + '</div>' +
    (over
      ? '<div class="result">' + (d.mode === 'pve' ? (d.winner === 0 ? '🏆 挑战胜利！' : '挑战落败') : d.names[d.winner] + '胜利') + '</div>' +
        '<p style="font-size:12.5px;color:#ffeab8;margin:4px 0 10px">' + duelResult + '</p>' +
        '<div class="battleFoot">' + btn('finish', '返回世界', 'primary') + (d.mode === 'pve' ? btn('next-fight', '继续挑战', 'secondary') : '') + '</div>'
      : '<div class="aim"><i id="needle"></i></div><div class="battleFoot"><span>' + (me ? d.names[d.turn] + '的回合 · 空格射击' : '等待对手出手…') + '</span>' +
        btn('guard', icon('shield', 14) + (guard ? '已启护盾' : '护盾 ×' + (d.shield[d.turn] ? 1 : 0)), 'secondary', !me || !d.shield[d.turn]) +
        btn('fire', icon('crosshair', 14) + '射击', 'primary', !me) +
        btn('panel-leave', '撤退', 'secondary') +
      '</div>');
}
function endDuel(remote = false) {
  clearTimeout(aiTimer);
  if (duel?.mode === 'online') {
    if (!remote) network?.send({ type: 'left' });
    killNet();
  }
  duel = null;
  duelResult = '';
  guard = false;
  document.body.classList.remove('battling');
  closePanel();
  battleUI();
  world?.returnFromBattle();
  regionUI();
  worklineUI();
  guideUI();
}

function doBoost() {
  const now = performance.now();
  if (!state.job || now - lastBoost < 190) return;
  lastBoost = now;
  if (now - lastComboTime < 1400) boostCombo = Math.min(scaleNotes.length - 1, boostCombo + 1);
  else boostCombo = 0;
  lastComboTime = now;

  syncClock(false);
  const boostPower = 0.95 * (1 + 0.3 * (state.relics?.boots || 0));
  const r = work(state, boostPower);
  addFever(state, 12 + (state.crews?.beacon || 0));
  tone(scaleNotes[boostCombo], 0.11, 'triangle', 0.042, 1.05);
  world?.celebrate(state.job === 'mine' ? zones[state.zone].gem : 0xffe074, 7);

  if (r.cycles || r.items || r.coins) {
    if (r.items && r.last !== null) popText(formatOre(r.last) + ' ×' + r.items, r.rare ? 'rare' : 'ore');
    else if (r.coins) popText('+' + fmt(r.coins) + ' 金币', 'gold');
  }
  if (feverReady(state)) toast('共振槽已满！点击底部「🔥 引爆狂热 2.5×」释放黄金爆发！');
  save();
  progressUI();
  wallet();
  guideUI();
}

function triggerFeverNow() {
  if (!activateFever(state)) return;
  playFever();
  world?.celebrate(0xffe066, 36);
  world?.syncCamp(state);
  const met = world?.spawnMeteor();
  popText('🔥 矿脉狂热 2.5× 启动！', 'crit');
  toast(met ? '🔥 矿脉狂热启动！山谷天降一颗彩虹流星晶，快顺着金色指引去敲碎！' : '🔥 矿脉狂热 2.5× 启动！全营地超频运转！');
  save();
  wallet();
  worklineUI();
  guideUI();
}

async function act(a) {
  if (a.startsWith('panel-')) {
    openPanel(a.slice(6));
    return;
  }
  if (a === 'focus-wild') {
    world?.setGuide('wild');
    toast('已开启金色地面指引！用 WASD 走近发光晶簇，按 E 或左键敲碎');
    return;
  }
  if (a === 'boost-or-mine') {
    if (!state.job) startJob('mine');
    else doBoost();
    return;
  }
  if (a === 'trigger-fever') {
    triggerFeverNow();
    return;
  }
  if (a === 'harvest-mine') {
    doHarvestMine();
    return;
  }
  if (a === 'harvest-haul') {
    doHarvestHaul();
    return;
  }
  if (a === 'collect-ingots') {
    doCollectIngots();
    return;
  }
  if (a === 'smelt-1' || a === 'smelt-all') {
    const cnt = a === 'smelt-1' ? 1 : 999;
    const added = queueSmelt(state, cnt);
    if (added > 0) {
      tone(580, 0.14, 'triangle', 0.04);
      world?.syncCamp(state);
      toast('已投入熔炉炼制 ×' + added + ' 块！趁热点击「鼓风加炭」可触发双倍出锭');
    }
  } else if (a === 'stoke-smelt') {
    const now = performance.now();
    if (now - lastStoke < 240) return;
    lastStoke = now;
    const q = 1 - Math.abs(heatValue() - 0.5) * 2;
    const res = stokeSmelter(state, q);
    if (res) {
      if (res.sweet) {
        chord([659.25, 880, 1174.66], 0.04, 0.042);
        world?.celebrate(0xff9b3d, 16);
        toast(
          res.bonus > 0
            ? '🔥 炽热暴击！完美双倍出锭 ×' + (res.forged + res.bonus) + '！'
            : res.forged > 0
              ? '🔥 炽热鼓风！成功炼出 ×' + res.forged + ' 块！'
              : '🔥 炽热火候！熔炉进度大幅推进！',
        );
      } else {
        tone(340, 0.1, 'triangle', 0.035);
        toast(res.forged > 0 ? '熔炉完成 ×' + res.forged + ' 块！' : '炉火加旺！指针居中时鼓风可暴击双倍');
      }
      world?.syncCamp(state);
    }
  } else if (a === 'quick-mine') {
    startJob('mine');
    return;
  } else if (a === 'quick-haul') {
    startJob('haul');
    if (modal.open && screen === 'haul') openPanel('haul');
    return;
  } else if (a === 'switch-job') {
    startJob(state.job === 'mine' ? 'haul' : 'mine');
    return;
  } else if (a === 'stop') {
    syncClock(false);
    state.job = null;
    state.progress = 0;
    save();
    worklineUI();
    wallet();
    return;
  } else if (a === 'boost') {
    doBoost();
    return;
  } else if (a === 'enter-cave') {
    closePanel();
    enterCave(true);
    return;
  } else if (a === 'leave-cave') {
    closePanel();
    enterCave(false);
    return;
  } else if (a.startsWith('tp-')) {
    const id = a.slice(3);
    closePanel();
    if (world?.cavern && !caveSites[id]) {
      world.returnToField(id);
      regionUI();
      worklineUI();
    } else world?.teleport(id);
    save();
    toast('已传送至 ' + (sites[id]?.name || caveSites[id]?.name || id));
    return;
  } else if (a.startsWith('guide-')) {
    const id = a.slice(6);
    closePanel();
    if (world?.cavern && !caveSites[id]) {
      world.returnToField('mine');
      regionUI();
    }
    world?.setGuide(id);
    toast('金色指引线已指向「' + (sites[id]?.name || id) + '」，跟过去或按 M 一键传送');
    return;
  } else if (a === 'cycle-quality') {
    const idx = (qualities.indexOf(state.quality) + 1) % qualities.length;
    state.quality = qualities[idx];
    world?.applyQuality(state.quality, true);
    tone(600);
    save();
    wallet();
    toast('画质已切换为：' + qualityLabels[state.quality].name + '（' + qualityLabels[state.quality].desc + '）');
    return;
  } else if (a.startsWith('quality-')) {
    const q = a.slice(8);
    if (qualities.includes(q) && state.quality !== q) {
      state.quality = q;
      world?.applyQuality(q, true);
      tone(620);
      toast('画质已切换为：' + qualityLabels[q].name);
    }
  } else if (a.startsWith('prospect-')) {
    prospect(+a.slice(9));
    return;
  } else if (a === 'sell-everything') {
    const g1 = sell(state);
    const g2 = sellIngot(state);
    const total = g1 + g2;
    if (total) {
      playCoin();
      popText('+' + fmt(total) + ' 金币', 'gold');
      toast('全部出售完成！入账 +' + fmt(total) + ' 金币');
    }
  } else if (a.startsWith('sellingot-')) {
    const g = sellIngot(state, +a.slice(10));
    if (g) {
      playCoin();
      popText('+' + fmt(g) + ' 金币', 'crit');
      toast('售出精炼锭 +' + fmt(g) + ' 金币！');
    }
  } else if (a.startsWith('sell-')) {
    const arg = a.slice(5);
    const g = sell(state, arg === 'all' ? undefined : +arg);
    if (g) {
      playCoin();
      popText('+' + fmt(g) + ' 金币', 'gold');
      toast('交易完成 +' + fmt(g) + ' 金币');
    }
  } else if (a.startsWith('up-')) {
    const k = a.slice(3);
    if (upgrade(state, k)) {
      chord([523.25, 659.25, 783.99], 0.045, 0.036);
      world?.celebrate(0xffe082, 16);
      toast(skills[k].name + ' 升至 Lv.' + state.skills[k]);
    }
  } else if (a.startsWith('crew-')) {
    const k = a.slice(5);
    if (hireCrew(state, k)) {
      playFever();
      world?.syncCamp(state, k);
      const lv = state.crews[k];
      const evo = lv === 3 || lv === 6 ? ' · ✨ 3D 建筑外观进阶！' : ' · 已在 3D 营地中建成！';
      toast(crews[k].name + ' Lv.' + lv + evo);
    }
  } else if (a.startsWith('relic-')) {
    const k = a.slice(6);
    if (buyRelic(state, k)) {
      playFever();
      world?.celebrate(0xd9a8ff, 22);
      toast('已锻造永久圣物「' + relics[k].name + '」Lv.' + state.relics[k]);
    }
  } else if (a.startsWith('order-')) {
    const idx = +a.slice(6);
    const res = completeOrder(state, idx);
    if (res) {
      playCoin();
      chord([587.33, 783.99, 1046.5], 0.05, 0.04);
      world?.celebrate(0xffde75, 22);
      popText('订单完成 +' + fmt(res.gold) + '金 +' + res.shards + '晶片', 'crit');
      toast('交付成功！+' + fmt(res.gold) + ' 金币，+' + res.shards + ' 战利晶片');
    }
  } else if (a.startsWith('claim-')) {
    const m = claimMilestone(state, a.slice(6));
    if (m) {
      playFever();
      world?.celebrate(0xffe178, 24);
      popText('里程碑 +' + Math.round(m.bonus * 100) + '% 全局倍率！', 'crit');
      toast('达成「' + m.name + '」！全局收益永久 +' + Math.round(m.bonus * 100) + '%');
    }
  } else if (a === 'toggle-sound') {
    state.sound = !state.sound;
    if (state.sound) tone(620);
  } else if (a === 'do-prestige') {
    if (prestige(state)) {
      playFever();
      state.hotOre = Math.floor(Math.random() * 3);
      state.hotIngot = 0;
      world?.switch(state, 'field');
      regionUI();
      worklineUI();
      closePanel();
      toast('新纪元开启！开拓星 ×' + state.charters + '，全局收益 ×' + globalMult(state).toFixed(2));
    }
  } else if (a.startsWith('skin-')) {
    const i = +a.slice(5);
    if (!state.owned.includes(i)) {
      if (state.shards < i * 4) return;
      state.shards -= i * 4;
      state.owned.push(i);
    }
    state.skin = i;
    world?.refreshOutfit();
    tone(660);
    toast('已换上「' + themes[i] + '」装束');
  } else if (a.startsWith('travel-')) {
    syncClock(false);
    if (travel(state, +a.slice(7))) {
      state.hotOre = state.zone * 3 + Math.floor(Math.random() * 3);
      state.hotIngot = state.zone;
      state.orders = [];
      ensureOrders(state);
      world?.switch(state, 'field');
      regionUI();
      worklineUI();
      closePanel();
      playFever();
      toast('抵达新矿区「' + zones[state.zone].name + '」！');
    }
  } else if (a.startsWith('fight-')) {
    startDuel('pve', +a.slice(6));
    return;
  } else if (a === 'local-duel') {
    startDuel('local');
    return;
  } else if (a === 'fire') {
    fire();
    return;
  } else if (a === 'guard') {
    if (isMyTurn() && duel.shield[duel.turn]) {
      guard = !guard;
      tone(480);
      battleUI();
    }
    return;
  } else if (a === 'cancel-leave') {
    closePanel();
    return;
  } else if (['finish', 'next-fight', 'exit-duel'].includes(a)) {
    endDuel();
    if (a === 'next-fight') openPanel('portal');
    return;
  } else if (['host', 'join', 'accept', 'copy-code', 'reset-net'].includes(a)) {
    await signal(a);
    return;
  } else if (a === 'export') {
    syncClock(false);
    save();
    const b = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const u = URL.createObjectURL(b);
    const el = document.createElement('a');
    el.href = u;
    el.download = '蛙境矿业-存档.json';
    el.click();
    setTimeout(() => URL.revokeObjectURL(u), 3000);
    toast('存档已导出');
    return;
  } else if (a === 'import') {
    if (duel) {
      toast('请先结束当前对战再导入');
      return;
    }
    const f = $('saveFile');
    f.onchange = async () => {
      try {
        const file = f.files[0];
        if (!file || file.size > 150000) throw Error();
        const s = restore(JSON.parse(await file.text()));
        work(s, (Date.now() - s.stamp) / 1000);
        ensureOrders(s);
        state = s;
        state.stamp = Date.now();
        if (state.hotOre < 0) state.hotOre = state.zone * 3;
        save();
        world?.applyQuality(state.quality, false);
        world?.resume(state);
        regionUI();
        wallet();
        guideUI();
        worklineUI();
        closePanel();
        toast('存档已恢复');
      } catch {
        toast('无法读取此存档文件');
      }
    };
    f.click();
    return;
  }

  save();
  wallet();
  guideUI();
  worklineUI();
  if (modal.open && screen) openPanel(screen);
}

// Event bindings
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.action) {
    void act(b.dataset.action);
    return;
  }
  switch (b.id) {
    case 'profile':
      openPanel('profile');
      break;
    case 'miniButton':
      openPanel('map');
      break;
    case 'settings':
      openPanel('help');
      break;
    case 'dismiss':
      closePanel();
      break;
    case 'interact':
      world?.use();
      break;
    case 'jump':
      world?.jump();
      break;
    case 'guideBtn':
      if (currentGuideAction) void act(currentGuideAction);
      break;
  }
});

modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closePanel();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.code === 'Escape') {
    if (modal.open) closePanel();
    else openPanel('help');
    return;
  }
  if (modal.open) return;
  if (duel) {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      fire();
    }
    return;
  }
  if (/^Key[WASD]$/.test(e.code) && !helpSubdued) {
    helpSubdued = true;
    $('keyHelp')?.classList.add('subdued');
  }
  if (e.repeat) return;
  switch (e.code) {
    case 'KeyE':
      world?.use();
      break;
    case 'KeyF':
      if (feverReady(state)) triggerFeverNow();
      else if (!state.job) startJob('mine');
      else doBoost();
      break;
    case 'KeyC':
      openPanel('camp');
      break;
    case 'KeyR':
      openPanel('smelt');
      break;
    case 'KeyQ':
      openPanel('orders');
      break;
    case 'KeyB':
      openPanel('bag');
      break;
    case 'KeyM':
      openPanel('map');
      break;
  }
});

// Boot UI & main loop
document.querySelectorAll('[data-i]').forEach((el) => (el.innerHTML = icon(el.dataset.i)));
wallet();
regionUI();
worklineUI();
save();

let renderedMeter = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  if (duel && $('needle')) $('needle').style.left = pct(aimValue());
  if (modal.open && screen === 'smelt' && $('heatNeedle')) $('heatNeedle').style.left = pct(heatValue());
  if (now - renderedMeter > 120) {
    renderedMeter = now;
    syncClock(true);
    progressUI();
    hotTimer += 0.12;
    if (hotTimer > 90) {
      hotTimer = 0;
      const next = state.zone * 3 + Math.floor(Math.random() * 3);
      state.hotOre = next;
      state.hotIngot = state.zone;
      if (!duel && !modal.open) toast('市场行情刷新 · 「' + formatOre(next) + '」热销 +45%！');
    }
    if (worldReady && !duel && !world.cavern && !world.meteor) {
      meteorTimer -= 0.12;
      if (meteorTimer <= 0) {
        meteorTimer = 68;
        if (world.spawnMeteor()) {
          chord([659.25, 880, 1174.66, 1567.98], 0.055, 0.042);
          toast('🌠 彩虹流星晶降落在山谷中！顺着金色指引赶去敲碎赢大奖！');
          guideUI();
        }
      }
    }
    if (now - lastPersist > 3800) save();
  }
}
requestAnimationFrame(tick);

function flush() {
  syncClock(false);
  save();
}
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush();
  else {
    syncClock(false);
    wallet();
    guideUI();
    progressUI();
  }
});

if (loadNote) toast(loadNote);
else if (offline) {
  const parts = [];
  if (offline.coins) parts.push('+' + fmt(offline.coins) + ' 金币');
  if (offline.items) parts.push('+' + fmt(offline.items) + ' 矿石');
  if (offline.smelted) parts.push('+' + offline.smelted + ' 精炼锭');
  toast('欢迎回来！离线收益：' + parts.join(' · '));
}

try {
  world = new World($('world'), $('worldLabels'), {
    hud: onHud,
    use: onUse,
    note: toast,
    forage: onForage,
    meteorHit: (hp, pos) => {
      tone(760 + (3 - hp) * 140, 0.14, 'triangle', 0.048);
      popText('流星裂纹！还差 ' + hp + ' 击', 'rare', pos);
    },
    swing: () => {
      if (state.job) doBoost();
      else tone(310, 0.07, 'sine', 0.024, 0.8);
    },
  });
  await world.init(state);
  worldReady = true;
  guideUI();
  if (duel) world.switch(state, duel.mode === 'pve' ? String(duel.index + 1) : 'pvp');
  $('loading').hidden = true;
} catch (err) {
  console.warn('3D scene unavailable', err);
  world = null;
  $('world').style.background = 'center / cover url("./assets/camp.webp")';
  $('loading').hidden = true;
  toast('当前设备不支持 WebGL，已切换为营地静态视图');
}
if (incoming) openPanel('net');
