import {
  zones,
  skills,
  themes,
  key,
  fmt,
  level,
  price,
  duration,
  wage,
  bagTotal,
  saleValue,
  saleTotal,
  gate,
  fresh,
  restore,
  work,
  upgrade,
  sell,
  travel,
  enemyStats,
  playerStats,
  reward,
} from './rules.js';
import { icon } from './icons.js';
import { World } from './world.js';
import { Duel, applyPeerState } from './battle.js';
import { PeerLink } from './link.js';
const $ = (id) => document.getElementById(id),
  modal = $('modal');
let state = fresh(),
  loadNote = '',
  offline = null;
try {
  const raw = localStorage.getItem(key);
  if (raw) {
    state = restore(JSON.parse(raw));
    const seconds = (Date.now() - state.stamp) / 1000;
    const result = work(state, seconds);
    if (seconds > 30 && result.cycles) offline = result;
  }
} catch {
  loadNote = '存档读取失败，当前使用新档';
}
state.stamp = Date.now();
let world = null,
  worldReady = false,
  tab = state.job || 'mine',
  screen = '',
  duel = null,
  duelResult = '',
  aimStart = 0,
  guard = false,
  aiTimer = 0,
  shotLock = 0,
  network = null,
  peerSide = 0,
  waitingShot = false,
  signalBusy = false,
  netStatus = '',
  invite = '',
  reply = '',
  saveProblem = false,
  lastPersist = 0,
  notificationTimer = 0;
const packLink = (code) => location.href.split('#')[0] + '#join=' + code;
const formatOre = (id) => zones[Math.floor(id / 3)].ore[id % 3];
const img = (id, cls = '') => '<img class="' + cls + '" src="./assets/' + id + '.png" alt="">';
const badge = (id) => '<span class="tagIcon">' + icon(id) + '</span>';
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
const row = (lead, name, note, control = '') =>
  '<div class="row">' +
  lead +
  '<div class="data"><b>' +
  name +
  '</b><small>' +
  note +
  '</small></div>' +
  control +
  '</div>';
const bar = (v, max) => Math.max(0, Math.min(100, (v / max) * 100)) + '%';
const pct = (v) => Math.round(v * 100) + '%';
let audio;
function tone(f = 420) {
  if (!state.sound) return;
  try {
    audio ||= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => {});
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, audio.currentTime);
    o.frequency.exponentialRampToValueAtTime(f * 1.38, audio.currentTime + 0.075);
    g.gain.setValueAtTime(0.035, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.13);
  } catch {}
}
function toast(s) {
  $('toast').textContent = s;
  $('toast').classList.add('show');
  clearTimeout(notificationTimer);
  notificationTimer = setTimeout(() => $('toast').classList.remove('show'), 2500);
}
function save() {
  state.stamp = Date.now();
  try {
    localStorage.setItem(key, JSON.stringify(state));
    saveProblem = false;
  } catch {
    saveProblem = true;
  }
  $('saveText').textContent = saveProblem ? '浏览器存储不可用' : '进度已保存';
  lastPersist = performance.now();
}
function syncClock(notify = true) {
  const now = Date.now(),
    elapsed = (now - state.stamp) / 1000;
  const r = work(state, elapsed);
  state.stamp = now;
  if (r.cycles) {
    wallet();
    goalUI();
    if (!duel) {
      jobInfo();
      if (notify && !document.hidden)
        toast(
          r.coins
            ? '搬运结算  +' + fmt(r.coins) + ' 金币'
            : formatOre(r.last) + ' ×' + r.items + (r.rare ? ' · 稀有发现！' : ''),
        );
    }
    if (modal.open && ['shop', 'bag', 'profile', 'map', 'train', 'forge'].includes(screen))
      openPanel(screen);
    save();
  }
}
function wallet() {
  $('gold').textContent = fmt(state.gold);
  $('shards').textContent = fmt(state.shards);
  $('sound').innerHTML = icon(state.sound ? 'volume' : 'mute', 16);
  $('sound').title = state.sound ? '关闭音效' : '开启音效';
}
const facilities = [
  ['shop', '流动商人', '出售矿石 · 兑换装束', '#e6b276', '#57402b'],
  ['forge', '装备工坊', '强化武器与护甲', '#8fbad5', '#304557'],
  ['train', '技能教官', '提升采集与搬运能力', '#a9d48a', '#394b35'],
  ['portal', '裂隙传送门', '挑战守门人 · 赢取战利品', '#c49be6', '#473452'],
];
function startupUI() {
  document.querySelectorAll('[data-i]').forEach((el) => (el.innerHTML = icon(el.dataset.i)));
  $('nav').innerHTML = [
    ['camp', '营地'],
    ['map', '区域地图'],
    ['bag', '背包'],
    ['crosshair', '竞技场'],
  ]
    .map(
      ([k, t]) =>
        '<button class="navbtn ' +
        (k === 'camp' ? 'active' : '') +
        '" data-nav="' +
        k +
        '">' +
        icon(k, 17) +
        t +
        '</button>',
    )
    .join('');
  $('facilities').innerHTML = facilities
    .map(
      ([k, t, d, c, b]) =>
        '<button class="facility" data-action="panel-' +
        k +
        '" style="--accent:' +
        c +
        ';--tint:' +
        b +
        '"><div><span class="facilityIcon">' +
        icon(k) +
        '</span><h3>' +
        t +
        '</h3><p>' +
        d +
        '</p></div>' +
        img(k) +
        icon('chevron', 14).replace('<svg', '<svg class="go"') +
        '</button>',
    )
    .join('');
  $('worldLabels').innerHTML = [
    ['mine', 'pick', '矿洞', '#86e6d1'],
    ['haul', 'brick', '搬砖工地', '#efb783'],
    ['shop', 'shop', '商人', '#e6c687'],
    ['portal', 'portal', '裂隙传送门', '#caabf0'],
    ['hero', '', '你', ''],
  ]
    .map(([k, i, t, c]) =>
      k === 'hero'
        ? '<span class="maplabel hero" data-site="hero">你</span>'
        : '<button class="maplabel" data-site="' +
          k +
          '" style="--site:' +
          c +
          '">' +
          icon(i, 13) +
          t +
          '</button>',
    )
    .join('');
  for (let i = 0; i < 3; i++)
    $('worldLabels').insertAdjacentHTML(
      'beforeend',
      '<button hidden class="maplabel" data-site="vein' + i + '"></button>',
    );
  document
    .querySelector('.viewTag')
    .insertAdjacentHTML('afterend', '<button id="caveWalk" class="caveWalk">进入矿洞</button>');
  wallet();
  regionUI();
  jobUI();
  goalUI();
}
function regionUI() {
  $('regionName').textContent = world?.cavern ? '地下矿洞' : zones[state.zone].name;
  $('regionNo').textContent = '第 ' + String(state.zone + 1).padStart(2, '0') + ' 矿区';
  const v = $('caveWalk');
  if (v) {
    v.hidden = !!duel;
    v.textContent = world?.cavern ? '返回地面' : '进入矿洞';
  }
  document.querySelectorAll('[data-site^="vein"]').forEach((el, i) => {
    el.innerHTML = icon('gem', 13) + zones[state.zone].ore[i];
    el.title = '消耗 ' + (i + 1) + ' 勘探点，定向开采 ' + (3 - i) + ' 份';
  });
}
function caveWalk(inside) {
  if (duel) return;
  if (!worldReady) {
    if (!world) openPanel('lode');
    return;
  }
  world.switch(state, inside ? 'cave' : null);
  if (inside) {
    tab = 'mine';
    if (state.job !== 'mine') startJob();
  }
  regionUI();
  jobUI();
  if (inside) toast('点击晶簇勘探，每完成 3 轮采矿积累 1 点');
}
function prospect(i) {
  if (!(i >= 0 && i < 3) || duel) return;
  world?.visit('vein' + i);
  const cost = i + 1;
  if (state.survey < cost) {
    toast('勘探点 ' + state.survey + ' / ' + cost + ' · 每 3 轮采矿获得 1 点');
    return;
  }
  state.survey -= cost;
  const id = state.zone * 3 + i,
    n = 3 - i;
  state.bag[id] = (state.bag[id] || 0) + n;
  save();
  tone(760);
  toast('定向开采 · ' + formatOre(id) + ' ×' + n);
  goalUI();
  jobInfo();
  if (screen === 'lode') openPanel('lode');
}

function goalData() {
  if (!state.counts.mine)
    return [
      '完成首次洞穴采矿',
      state.job === 'mine' ? state.progress / duration(state) : 0,
      'goto-mine',
    ];
  if (bagTotal(state) > 0 && state.skills.mine === 0 && state.skills.gun === 0)
    return ['到流动商人处出售采到的矿石', 0.4, 'panel-shop'];
  if (!Object.values(state.skills).some(Boolean))
    return ['拜访技能教官，完成首次能力升级', 0.58, 'panel-train'];
  const n = state.cleared[state.zone];
  if (n < 3)
    return [
      '击败' + zones[state.zone].enemies[n] + '（' + n + '/3 名守门人）',
      n / 3,
      'panel-portal',
    ];
  if (state.zone < 3) return ['解锁并前往' + zones[state.zone + 1].name, 0.82, 'panel-map'];
  return ['深境已通关 · 挑战好友或收齐四套装束', 1, 'panel-pvp'];
}
function goalUI() {
  const [title, p] = goalData();
  $('goal').textContent = title;
  $('goalBar').style.width = pct(p);
}
function jobUI() {
  if (duel) {
    battleUI();
    return;
  }
  $('jobBody').className = '';
  $('jobTabs').hidden = false;
  document.querySelector('.panelhead h2').textContent = '作业面板';
  $('jobTabs').innerHTML = [
    ['mine', 'pick', '洞穴采矿'],
    ['haul', 'brick', '工地搬砖'],
  ]
    .map(([k, i, t]) => btn('tab-' + k, icon(i) + t, k === tab ? 'selected' : ''))
    .join('');
  const m = tab === 'mine';
  $('jobBody').innerHTML =
    '<div class="jobHero ' +
    tab +
    '">' +
    img(tab) +
    '<div><small>' +
    (m ? 'MINING' : 'HAULING') +
    '</small><h3>' +
    (m ? '矿脉开采' : '工地运输') +
    '</h3></div></div><div class="statList"><div><span>作业周期</span><b id="cycleTime"></b></div><div><span>每轮收益</span><b id="cycleYield"></b></div><div><span>' +
    (m ? (world?.cavern ? '定向勘探' : '可采矿物') : '工资结算') +
    '</span><b id="cyclePool"></b></div></div><div class="progressLine"><span id="progressLabel"></span><b id="progressValue"></b></div><div class="meter"><i id="jobMeter"></i></div><div class="jobActions" id="jobActions"></div>';
  jobInfo();
  jobButtons();
  progressUI();
}
function jobInfo() {
  if (duel || !$('cycleTime')) return;
  const m = tab === 'mine';
  $('cycleTime').textContent = duration({ ...state, job: tab }).toFixed(1) + ' 秒 / 轮';
  $('cycleYield').textContent = m ? 1 + state.skills.mine + ' 份矿物' : wage(state) + ' 金币';
  $('cyclePool').textContent = m
    ? world?.cavern
      ? '勘探点 ' + state.survey + '/6'
      : zones[state.zone].ore.join(' / ')
    : '完成后自动入账';
  $('jobStatus').textContent = state.job ? (state.job === 'mine' ? '采矿中' : '搬运中') : '待命中';
  $('jobStatus').className = 'status' + (state.job ? ' working' : '');
}
function jobButtons() {
  const running = state.job === tab;
  $('jobActions').innerHTML = running
    ? btn('boost', icon('bolt') + '协助作业', 'primary') + btn('stop', icon('pause') + '暂停')
    : btn(
        'start',
        icon('play') + (state.job ? '切换为' : '开始') + (tab === 'mine' ? '采矿' : '搬砖'),
        'primary',
      );
}
function progressUI() {
  if (duel || !$('jobMeter')) return;
  const active = state.job === tab,
    p = active ? state.progress / duration(state) : 0;
  $('jobMeter').style.width = pct(p);
  $('progressValue').textContent = pct(p);
  $('progressLabel').textContent = active ? '本轮作业进度' : '作业进度';
}
let lastBoost = 0;
function startJob() {
  syncClock(false);
  if (state.job !== tab) {
    state.progress = 0;
    state.job = tab;
  }
  world?.visit(tab);
  save();
  tone();
  jobUI();
  goalUI();
}
function visit(id) {
  if (duel) {
    toast('请先结束当前对战');
    return;
  }
  if (id.startsWith('vein')) {
    prospect(Number(id.slice(-1)));
    return;
  }
  if (id === 'mine') {
    caveWalk(true);
    return;
  }
  if (world?.cavern) caveWalk(false);
  world?.visit(id);
  if (id === 'haul') {
    tab = id;
    jobUI();
    toast('已选中工地，可在作业面板开始搬砖');
  } else openPanel(id);
}
function activeNav(id) {
  document
    .querySelectorAll('.navbtn')
    .forEach((el) => el.classList.toggle('active', el.dataset.nav === id));
}
function dialog(title, kicker, body) {
  $('modalTitle').textContent = title;
  $('kicker').textContent = kicker;
  $('modalBody').innerHTML = body;
  if (!modal.open) modal.showModal();
}
function closePanel() {
  if (modal.open) modal.close();
  screen = '';
  activeNav(duel ? 'crosshair' : 'camp');
}
modal.addEventListener('close', () => {
  if (modal.open) return;
  if (!duel && network) killNet();
  screen = '';
  activeNav(duel ? 'crosshair' : 'camp');
});
function bagRows(trading) {
  return (
    Object.entries(state.bag)
      .filter(([, n]) => n > 0)
      .map(([id, n]) =>
        row(
          badge('gem'),
          formatOre(+id) + ' ×' + n,
          zones[Math.floor(id / 3)].name + ' · 单价 ' + saleValue(+id, 1) + ' 金币',
          trading ? btn('sell-' + id, '出售 ' + fmt(saleValue(+id, n))) : '',
        ),
      )
      .join('') || '<div class="empty">矿石袋空空的。去矿洞完成一轮采集吧。</div>'
  );
}
function openPanel(k) {
  if (duel && !['help', 'profile', 'leave'].includes(k)) {
    closePanel();
    toast('对战进行中');
    return;
  }
  screen = k;
  activeNav(
    k === 'map' || k === 'bag' ? k : ['portal', 'pvp', 'net'].includes(k) ? 'crosshair' : 'camp',
  );
  const z = zones[state.zone],
    p = playerStats(state),
    lv = level(state);
  if (k === 'map')
    dialog(
      '区域地图',
      '探索 / REGIONS',
      zones
        .map((v, i) => {
          const current = i === state.zone,
            opened = i < state.open,
            ok = i === state.open && gate(state, i);
          const req = i
            ? '前区守门人 ' +
              state.cleared[i - 1] +
              '/3 · 等级 ' +
              level(state) +
              '/' +
              v.level +
              ' · ' +
              fmt(v.cost) +
              ' 金币'
            : '初始营地';
          return (
            '<div class="row regionRow ' +
            (current ? 'current' : '') +
            '"><span class="regionNumber">0' +
            (i + 1) +
            '</span><div class="data"><b>' +
            v.name +
            '</b><small>' +
            v.tag +
            ' · 搬运 ' +
            v.wage +
            ' 金币/轮<br>' +
            (opened ? '矿产 · ' + v.ore.join(' / ') : req) +
            '</small></div>' +
            btn(
              'travel-' + i,
              current ? '当前区域' : opened ? '前往' : ok ? '解锁' : icon('lock', 13) + ' 未解锁',
              ok ? 'primary' : 'secondary',
              current || (!opened && !ok),
            ) +
            '</div>'
          );
        })
        .join(''),
    );
  else if (k === 'bag')
    dialog(
      '背包仓库',
      '物资 / INVENTORY',
      '<div class="stats"><div><small>矿石数量</small><b>' +
        fmt(bagTotal(state)) +
        '</b></div><div><small>出售估值</small><b class="gold">' +
        fmt(saleTotal(state)) +
        '</b></div><div><small>战利晶片</small><b class="purple">' +
        fmt(state.shards) +
        '</b></div></div>' +
        bagRows(false) +
        '<div class="dialogControls">' +
        btn('panel-shop', '前往流动商人', 'primary') +
        '</div>',
    );
  else if (k === 'shop')
    dialog(
      '流动商人',
      '商人阿麦 / MARKET',
      '<p class="intro">「矿石我全收，稀有货按品质算钱。」</p>' +
        bagRows(true) +
        '<div class="dialogControls">' +
        btn(
          'sell-all',
          icon('coin', 15) + ' 全部出售 · ' + fmt(saleTotal(state)),
          'primary',
          !bagTotal(state),
        ) +
        '</div><h3 class="smallhead">晶片兑换 · 矿工装束</h3>' +
        themes
          .map((t, i) =>
            row(
              badge('users'),
              t,
              '战利晶片可通过守门人挑战获得',
              btn(
                'skin-' + i,
                state.skin === i ? '穿戴中' : state.owned.includes(i) ? '穿戴' : i * 4 + ' 晶片',
                'secondary',
                state.skin === i || (!state.owned.includes(i) && state.shards < i * 4),
              ),
            ),
          )
          .join(''),
    );
  else if (k === 'forge' || k === 'train') {
    const forge = k === 'forge';
    dialog(
      forge ? '装备工坊' : '技能教官',
      forge ? '铁匠阿砾 / WORKSHOP' : '教官青芒 / TRAINING',
      '<p class="intro">' +
        (forge
          ? '「把狙击枪和护甲交给我，下一场决斗就能试出差别。」'
          : '「熟手看矿脉，老手看节奏。今天练哪样？」') +
        '</p>' +
        Object.entries(skills)
          .filter(([id]) => forge === ['gun', 'armor'].includes(id))
          .map(([id, v]) =>
            row(
              id === 'gun' ? img('gun', 'rowIcon') : badge(v.icon),
              v.name + ' · Lv.' + state.skills[id],
              v.desc,
              btn(
                'up-' + id,
                state.skills[id] >= 12 ? '已满级' : icon('coin', 14) + ' ' + fmt(price(state, id)),
                'secondary',
                state.skills[id] >= 12 || state.gold < price(state, id),
              ),
            ),
          )
          .join('') +
        '<div class="notice">' +
        (forge
          ? '当前生命 ' + p.hp + ' · 基础伤害 ' + p.attack
          : '每轮采矿 ' +
            (state.skills.mine + 1) +
            ' 份 · 当前搬运 ' +
            fmt(wage(state)) +
            ' 金币') +
        '</div>',
    );
  } else if (k === 'portal' || k === 'pvp') {
    const online = k === 'pvp';
    dialog(
      online ? '玩家竞技场' : '裂隙传送门',
      z.name + ' / ARENA',
      '<div class="seg">' +
        btn('panel-portal', '守门人挑战', online ? 'secondary' : 'primary') +
        btn('panel-pvp', '双人 PvP', online ? 'primary' : 'secondary') +
        '</div>' +
        (online
          ? '<p class="intro">两位真人轮流把握准星时机。双方使用相同的生命与伤害，每人可使用一次护盾。</p>' +
            row(
              badge('users'),
              '同屏对决',
              '两位玩家共用一台设备，交替出手。',
              btn('local-duel', '开战', 'primary'),
            ) +
            row(
              badge('compass'),
              '好友联机',
              '通过邀请与回执连接两台设备。',
              btn('panel-net', '好友房间'),
            )
          : '<p class="intro">依次击败本区的三名守门人。首胜掉落金币、经验和战利晶片。</p>' +
            z.enemies
              .map((n, i) =>
                row(
                  badge(i > state.cleared[state.zone] ? 'lock' : 'crosshair'),
                  n,
                  (i < state.cleared[state.zone] ? '已击败 · ' : '') +
                    '生命 ' +
                    enemyStats(state, i).hp +
                    ' · 首胜 ' +
                    (state.zone + 1) * (i + 1) * 45 +
                    ' 金币',
                  btn(
                    'fight-' + i,
                    i > state.cleared[state.zone]
                      ? '未解锁'
                      : i < state.cleared[state.zone]
                        ? '再战'
                        : '挑战',
                    i === state.cleared[state.zone] ? 'primary' : 'secondary',
                    i > state.cleared[state.zone],
                  ),
                ),
              )
              .join('')),
    );
  } else if (k === 'lode')
    dialog(
      '定向勘探',
      '矿洞 / PROSPECTING',
      '<p class="intro">勘探点 ' +
        state.survey +
        '/6 · 每采矿三轮获得一点。</p>' +
        z.ore
          .map((n, i) =>
            row(
              badge('gem'),
              n + ' ×' + (3 - i),
              '消耗 ' + (i + 1) + ' 勘探点',
              btn('prospect-' + i, '开采', 'secondary', state.survey < i + 1),
            ),
          )
          .join(''),
    );
  else if (k === 'net') netPanel();
  else if (k === 'profile')
    dialog(
      '矿工档案',
      '巡林矿工 / PROFILE',
      row(
        img('avatar', 'avatarLarge'),
        '巡林矿工 · Lv.' + lv,
        '已穿戴「' + themes[state.skin] + '」 · ' + z.name,
      ) +
        '<div class="stats"><div><small>累计采矿</small><b>' +
        fmt(state.counts.mine) +
        '</b></div><div><small>搬运次数</small><b>' +
        fmt(state.counts.haul) +
        '</b></div><div><small>通关守卫</small><b>' +
        state.cleared.reduce((a, b) => a + b, 0) +
        '/12</b></div></div><div class="notice">经验 ' +
        state.xp +
        ' / ' +
        30 * lv * lv +
        ' · 生命 ' +
        p.hp +
        ' · 狙击伤害 ' +
        p.attack +
        ' · 完成 PvP ' +
        state.counts.pvp +
        ' 场</div>',
    );
  else if (k === 'help')
    dialog(
      '操作与存档',
      '营地手册 / FIELD GUIDE',
      '<div class="manual"><p>点击地面或用 WASD 移动。点击场景标签和设施可安排作业、交易或训练。点右下角的展开按钮能放大营地。</p><p>作业会自动循环。「协助作业」可推进当前进度。切换工作或矿区会结束当轮进度。关闭页面后可累积最多 4 小时的原作业收益。</p><p>守门人按顺序开放。决斗中在游标靠近中央时出手，金色中心触发精准击中。护盾能抵消部分下一击伤害。</p><p>进度保存在当前浏览器。导出的 JSON 存档可在另一台设备导入。</p></div><div class="dialogControls">' +
        btn('export', icon('saved', 15) + ' 导出存档') +
        btn('import', icon('bag', 15) + ' 导入存档') +
        '</div><input type="file" id="saveFile" accept=".json,application/json" hidden><h3 class="smallhead">角色模型</h3><p class="intro">奶蛙模型来自 gyz6666 的非商业学习项目，游戏版做了减面与换装。<a href="https://github.com/gyz6666/naiwa-static-model/blob/main/LICENSE.md" target="_blank" rel="noopener">查看来源与许可</a></p>',
    );
  else if (k === 'leave')
    dialog(
      '退出本场对战？',
      '竞技场 / ARENA',
      '<p class="intro">本局将结束。已获得的矿石、装备和此前的挑战记录都会保留。</p><div class="dialogControls">' +
        btn('cancel-leave', '继续对战', 'primary') +
        btn('exit-duel', '退出本局') +
        '</div>',
    );
}
function netPanel() {
  dialog(
    '好友联机',
    '双人决斗 / PEER TO PEER',
    '<p class="intro">房主发送邀请，对手打开后生成回执，再把回执发给房主。双方保持此页打开。</p>' +
      (!network
        ? '<div class="dialogControls">' +
          btn('host', '创建邀请', 'primary') +
          btn('join', '使用收到的邀请') +
          '</div>'
        : '') +
      '<label class="fieldLabel" for="signalIn">' +
      (peerSide === 0 && invite ? '对手的回执' : '收到的邀请或回执') +
      '</label><textarea id="signalIn" rows="2" placeholder="在这里粘贴"></textarea>' +
      (invite || reply
        ? '<label class="fieldLabel" for="signalOut">' +
          (reply ? '发给房主的回执' : '发给好友的邀请链接') +
          '</label><textarea id="signalOut" rows="2" readonly></textarea><div class="dialogControls">' +
          btn('copy-code', '复制' + (reply ? '回执' : '邀请')) +
          (invite ? btn('accept', '连接对手', 'primary', signalBusy) : '') +
          '</div>'
        : '') +
      '<p class="notice" style="margin-top:12px" id="netStatus">' +
      (netStatus || '跨设备直连需要浏览器支持 WebRTC。部分网络可能无法打通。') +
      '</p>' +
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
      if (
        side === 1 &&
        m.type === 'state' &&
        m.data?.mode === 'online' &&
        Array.isArray(m.data.hp) &&
        m.data.hp.length === 2
      ) {
        if (!duel) startDuel('online');
        const old = duel.last?.id;
        if (!applyPeerState(duel, m.data)) return;
        waitingShot = false;
        if (duel.last && duel.last.id !== old) world?.shoot(duel.last.side, duel.last.quality);
        afterShot();
      } else if (
        side === 0 &&
        m.type === 'shot' &&
        duel?.mode === 'online' &&
        duel.turn === 1 &&
        duel.winner === null
      ) {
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
        netStatus = '连接未能建立，可重新交换邀请，或使用同屏模式。';
        if (screen === 'net') netPanel();
      }
    },
  );
  network = link;
  return link;
}
async function signal(act) {
  if (signalBusy) return;
  const input = $('signalIn')?.value.trim() || incoming;
  try {
    if (act === 'copy-code') {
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
    if (act === 'reset-net') {
      killNet();
      incoming = '';
      netPanel();
      return;
    }
    if (act === 'accept') {
      if (!input) throw Error('请先粘贴对方发回的回执');
      if (!network) throw Error('请先创建邀请');
      signalBusy = true;
      await network.accept(input);
      netStatus = '正在直连好友…';
    } else {
      if (act === 'join' && !input) throw Error('请先粘贴房主的邀请');
      const l = makeLink(act === 'host' ? 0 : 1);
      signalBusy = true;
      netStatus = '正在收集连接信息…';
      netPanel();
      if (act === 'host') invite = await l.offer();
      else reply = await l.answer(input);
      netStatus = act === 'host' ? '邀请已生成，等待好友回执。' : '请将回执发给房主，等待连接。';
    }
  } catch (e) {
    if (act !== 'accept') killNet();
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
  activeNav('crosshair');
  caveWalk.hidden = true;
  world?.switch(state, mode === 'pve' ? String(index + 1) : 'pvp');
  $('regionNo').textContent = mode === 'pve' ? '守门人挑战' : '双人 PvP';
  $('regionName').textContent = mode === 'pve' ? zones[state.zone].enemies[index] : '林间竞技场';
  battleUI();
  document.querySelector('.gamegrid').scrollIntoView({ block: 'nearest' });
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
  tone(q > 0.9 ? 710 : 230);
  afterShot();
}
function afterShot() {
  guard = false;
  shotLock = performance.now() + 460;
  aimStart = performance.now();
  if (duel.winner !== null && !duelResult) {
    if (duel.mode === 'pve') {
      if (duel.winner === 0) {
        const r = reward(state, duel.index);
        duelResult =
          (r.first ? '首胜奖励' : '重赛奖励') + ' · ' + r.coins + ' 金币 + ' + r.shards + ' 晶片';
      } else duelResult = '可以到工坊强化装备，再来挑战。';
    } else {
      state.counts.pvp++;
      duelResult = '双人公平对决已完成';
    }
    save();
    wallet();
    goalUI();
  }
  battleUI();
  clearTimeout(aiTimer);
  if (duel.mode === 'pve' && duel.turn === 1 && duel.winner === null)
    aiTimer = setTimeout(
      () =>
        takeShot(0.28 + Math.random() * (0.4 + state.zone * 0.05), duel.hp[1] < duel.max[1] * 0.48),
      950,
    );
}
function battleUI() {
  const d = duel;
  if (!d) return;
  $('jobTabs').hidden = true;
  $('jobBody').className = 'combat';
  document.querySelector('.panelhead h2').textContent = '对战面板';
  $('jobStatus').className = 'status working';
  $('jobStatus').textContent = '回合 ' + d.round;
  const log = d.last
    ? d.names[d.last.side] +
      (d.last.quality > 0.91 ? ' 精准命中' : ' 命中') +
      ' · ' +
      d.last.damage +
      ' 伤害' +
      (d.last.shield ? '（护盾减伤）' : '')
    : '瞄准游标进入金色中心时射击。';
  const over = d.winner !== null,
    me = isMyTurn();
  $('jobBody').innerHTML =
    '<div class="duelPanel"><div class="hpbox">' +
    d.names
      .map(
        (n, i) =>
          '<div><small>' +
          (i ? 'RED' : 'GREEN') +
          '</small><strong>' +
          n +
          '</strong><div class="hpbar ' +
          (i ? 'red' : '') +
          '"><i style="width:' +
          bar(d.hp[i], d.max[i]) +
          '"></i></div><small>' +
          d.hp[i] +
          ' / ' +
          d.max[i] +
          ' HP</small></div>',
      )
      .join('') +
    '</div><div class="battleLog">' +
    log +
    '</div>' +
    (over
      ? '<div class="result">' +
        (d.mode === 'pve'
          ? d.winner === 0
            ? '挑战胜利'
            : '挑战落败'
          : d.names[d.winner] + '胜利') +
        '</div><p class="intro">' +
        duelResult +
        '</p><div class="dialogControls">' +
        btn('finish', '返回营地', 'primary') +
        (d.mode === 'pve' ? btn('next-fight', '挑战列表') : '') +
        '</div>'
      : '<h3 class="smallhead">' +
        d.names[d.turn] +
        '的回合</h3><div class="aim"><i id="needle"></i></div><p class="intro">' +
        (me ? '点击射击或按空格。金色中心伤害最高。' : '等待对手出手…') +
        '</p><div class="dialogControls">' +
        btn(
          'guard',
          icon('shield', 15) + (guard ? '已准备护盾' : '护盾 ×' + (d.shield[d.turn] ? 1 : 0)),
          'secondary',
          !me || !d.shield[d.turn],
        ) +
        btn('fire', icon('crosshair', 15) + '射击', 'primary', !me) +
        '</div>' +
        btn('panel-leave', '退出本局', 'linkbtn')) +
    '</div>';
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
  closePanel();
  world?.switch(state);
  regionUI();
  jobUI();
  goalUI();
  activeNav('camp');
}
async function act(a) {
  if (a.startsWith('panel-')) {
    const k = a.slice(6);
    if (facilities.some((x) => x[0] === k)) {
      if (world?.cavern) caveWalk(false);
      world?.visit(k);
    }
    openPanel(k);
    return;
  }
  if (a.startsWith('tab-')) {
    tab = a.slice(4);
    jobUI();
    return;
  }
  if (a === 'goto-mine') {
    visit('mine');
    startJob();
    return;
  }
  if (a === 'start') {
    if (tab === 'haul' && world?.cavern) caveWalk(false);
    startJob();
    return;
  }
  if (a.startsWith('prospect-')) {
    prospect(+a.slice(9));
    return;
  }
  if (a === 'stop') {
    syncClock(false);
    state.job = null;
    state.progress = 0;
    save();
    jobUI();
    return;
  }
  if (a === 'boost') {
    const now = performance.now();
    if (!state.job || now - lastBoost < 260) return;
    lastBoost = now;
    syncClock(false);
    const r = work(state, 0.78);
    tone(390);
    if (r.cycles)
      toast(r.coins ? '搬运完成 +' + r.coins + ' 金币' : formatOre(r.last) + ' ×' + r.items);
    save();
    progressUI();
    wallet();
    goalUI();
    return;
  }
  if (a.startsWith('sell-')) {
    const arg = a.slice(5),
      g = sell(state, arg === 'all' ? undefined : +arg);
    if (g) toast('交易完成 +' + fmt(g) + ' 金币');
  } else if (a.startsWith('up-')) {
    if (upgrade(state, a.slice(3))) toast(skills[a.slice(3)].name + ' 已升级');
  } else if (a.startsWith('skin-')) {
    const i = +a.slice(5);
    if (!state.owned.includes(i)) {
      if (state.shards < i * 4) return;
      state.shards -= i * 4;
      state.owned.push(i);
    }
    state.skin = i;
    world?.switch(state);
    toast('已换上' + themes[i]);
  } else if (a.startsWith('travel-')) {
    syncClock(false);
    if (travel(state, +a.slice(7))) {
      world?.switch(state);
      regionUI();
      tab = 'mine';
      closePanel();
      toast('抵达' + zones[state.zone].name);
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
    const b = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }),
      u = URL.createObjectURL(b),
      el = document.createElement('a');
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
        if (!file) return;
        if (file.size > 100000) throw Error();
        const s = restore(JSON.parse(await file.text()));
        work(s, (Date.now() - s.stamp) / 1000);
        state = s;
        state.stamp = Date.now();
        tab = state.job || 'mine';
        save();
        world?.switch(state);
        regionUI();
        wallet();
        goalUI();
        jobUI();
        closePanel();
        toast('存档已恢复');
      } catch {
        toast('无法读取此存档文件');
      }
    };
    f.click();
    return;
  }
  tone(520);
  save();
  wallet();
  goalUI();
  jobUI();
  if (modal.open && screen) openPanel(screen);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.action) {
    void act(b.dataset.action);
    return;
  }
  if (b.dataset.site) {
    visit(b.dataset.site);
    return;
  }
  if (b.dataset.nav) {
    if (b.dataset.nav === 'camp') {
      if (duel) openPanel('leave');
      else closePanel();
    } else openPanel(b.dataset.nav === 'crosshair' ? 'portal' : b.dataset.nav);
    return;
  }
  switch (b.id) {
    case 'caveWalk':
      caveWalk(!world?.cavern);
      break;
    case 'profile':
      openPanel('profile');
      break;
    case 'settings':
      openPanel('help');
      break;
    case 'sound':
      state.sound = !state.sound;
      save();
      wallet();
      tone();
      break;
    case 'dismiss':
      closePanel();
      break;
    case 'in':
      world?.magnify(0.15);
      break;
    case 'out':
      world?.magnify(-0.15);
      break;
    case 'full':
      $('sceneBox').classList.toggle('expanded');
      break;
    case 'goalGo':
      void act(goalData()[2]);
      break;
  }
});
modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      closePanel();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.open) $('sceneBox').classList.remove('expanded');
  if (
    e.code === 'Space' &&
    duel &&
    !modal.open &&
    !e.repeat &&
    !['INPUT', 'TEXTAREA'].includes(e.target.tagName)
  ) {
    e.preventDefault();
    fire();
  }
});
let renderedMeter = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  if (duel && $('needle')) $('needle').style.left = pct(aimValue());
  if (now - renderedMeter > 110) {
    renderedMeter = now;
    syncClock();
    progressUI();
    if (now - lastPersist > 3500) save();
  }
}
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
    goalUI();
    progressUI();
  }
});
startupUI();
save();
requestAnimationFrame(tick);
if (loadNote) toast(loadNote);
else if (offline)
  toast(
    '离线作业完成 · ' +
      (offline.coins ? fmt(offline.coins) + ' 金币' : fmt(offline.items) + ' 份矿石'),
  );
try {
  world = new World($('world'), $('worldLabels'), visit);
  await world.init(state);
  worldReady = true;
  if (duel) world.switch(state, duel.mode === 'pve' ? String(duel.index + 1) : 'pvp');
  $('loading').hidden = true;
} catch (err) {
  console.warn('3D scene unavailable', err);
  world = null;
  $('world').style.background = 'center / cover url("./assets/camp.webp")';
  $('worldLabels').hidden = true;
  $('loading').hidden = true;
  toast('当前设备使用营地静态视图');
}
if (incoming) openPanel('net');
