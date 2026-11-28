import {
  RAIL_LEVEL,
  RAIL_COST,
  CITY_RATE,
  cityCoins,
  fmtCity,
  fmtCityShort,
  railStatus,
  fundRail,
  boardCityTrain,
  returnFromCity,
  DELIVERY_TIERS,
  startDelivery,
  pickupDelivery,
  completeDelivery,
  pickupBrickStack,
  layBrickRound,
  TEA_TOPPINGS,
  TEA_BASES,
  TEA_MILKS,
  TEA_SUGARS,
  TEA_ICES,
  generateTeaOrder,
  gradeTeaOrder,
  rollFish,
  recordCatch,
  sellAllFish,
  bankDeposit,
  bankWithdraw,
  bankBorrow,
  bankRepay,
  HOSPITAL_SERVICES,
  useHospital,
  useCityItem,
  HOUSES,
  FURNITURE,
  buyHouse,
  buyFurniture,
  homeAction,
  PC_PARTS,
  PC_PART_MAP,
  evaluatePc,
  buyPcPart,
  installPcPart,
  removePcPart,
  completePcOrder,
  MARKET_FOODS,
  PLUSHIES,
  buyMarketFood,
  finishSwim,
  rideFerrisWheel,
  claimClawPrize,
  finishBalloonGame,
} from './cityRules.js';
import { fmt, level } from './rules.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Transient interactive mini-game runtime state (never persisted in save)
export const mini = {
  // Milk Tea Maker
  teaOrder: null,
  teaMade: { topping: null, base: null, milk: null, sugar: '半糖', ice: '少冰' },
  teaShake: 0,
  teaLastResult: null,
  // Brick Wall Masonry Alignment
  brickRound: 0,
  brickScores: [],
  brickStart: 0,
  // Multi-stage Fishing
  fishPhase: 'idle', // idle | casting | waiting | bite | reeling | caught | escaped
  fishCastPower: 0,
  fishCastStart: 0,
  fishWaitEnd: 0,
  fishBiteEnd: 0,
  fishTarget: null,
  fishPos: 50,
  fishVel: 0,
  fishBar: 45,
  fishProg: 25,
  fishTension: 10,
  fishHolding: false,
  fishMsg: '',
  // PC Simulator UI tab & filter
  pcShopSlot: 'case',
  pcLastDiag: null,
  // Swimming Rhythm
  swimActive: false,
  swimDist: 0,
  swimNextHand: 'L',
  swimStrokes: 0,
  swimNeedBreath: false,
  swimBreaths: 0,
  // Claw Machine
  clawX: 50,
  clawPhase: 'ready', // ready | dropping | lifting | result
  clawDir: 0,
  clawTargets: [],
  clawMsg: '',
  // Balloon Pop Carnival
  balloonActive: false,
  balloonHits: 0,
  balloonLeft: 0,
  balloonGrid: [],
};

const btn = (action, label, cls = 'secondary', disabled = false) =>
  '<button class="' + cls + '" data-action="' + action + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';

const cardRow = (iconTxt, title, desc, ctrl = '', extra = '') =>
  '<div class="row ' + extra + '"><span class="cityIcon">' + iconTxt + '</span><div class="data"><b>' + title + '</b><small>' + desc + '</small></div>' + ctrl + '</div>';

function deliveryBannerHtml(state, currentSite) {
  const d = state.city?.delivery;
  if (!d) return '';
  if (!d.picked && d.pickup === currentSite) {
    return (
      '<div class="cityBanner hot">' +
      '<strong>📦 外卖取餐点到了！「' + d.title + '」</strong>' +
      '<small>取餐后请立刻送往「' + d.dropoffName + '」（剩余 ' + Math.ceil(d.left) + '秒）</small>' +
      '<div class="dialogControls">' + btn('city-del-pickup', '📦 立即取餐出发！', 'primary warm') + '</div>' +
      '</div>'
    );
  }
  if (d.picked && d.dropoff === currentSite) {
    return (
      '<div class="cityBanner hot">' +
      '<strong>🛵 外卖送达目的地！「' + d.title + '」</strong>' +
      '<small>点击立即交餐领取基础配送费 ' + fmtCity(d.pay) + ' + 准时小费！</small>' +
      '<div class="dialogControls">' + btn('city-del-finish', '✅ 交付外卖领工资！', 'primary warm') + '</div>' +
      '</div>'
    );
  }
  return '';
}

export function isCityPanel(k) {
  return [
    'rail',
    'station',
    'delivery',
    'tea',
    'tea-buy',
    'market',
    'brickWall',
    'fishing',
    'bank',
    'hospital',
    'realty',
    'homeShop',
    'homeBed',
    'homeDesk',
    'pcshop',
    'pcshop-buy',
    'pcshop-orders',
    'pool',
    'amusement',
    'amusement-claw',
    'amusement-balloon',
    'city-guide',
  ].includes(k);
}

export function renderCityPanel(k, state, dialog) {
  const c = state.city;
  const cash = cityCoins(state);
  const lv = level(state);

  // 1. North High-Speed Rail Construction & Boarding (in Frontier Camp)
  if (k === 'rail') {
    const rs = railStatus(state, lv);
    const pctNum = Math.round(rs.pct * 100);
    dialog(
      rs.built ? '蛙境高铁北站 · 直达城市' : '建设通往城市的高铁专线',
      '地图北端交通枢纽 / HIGH-SPEED RAIL',
      '<div class="cityBanner">' +
        '<strong>🚄 蛙境矿业 ⇄ 蛙境大都会 高铁专线</strong>' +
        '<small>开通门槛：<strong>等级 ≥ ' + RAIL_LEVEL + '</strong>（当前 Lv.' + lv + ' ' + (rs.lvOk ? '✅' : '❌') + '）且累计出资 <strong>1.00 亿金币</strong> 建设高铁站台。</small>' +
        '<div class="miniProg" style="margin-top:8px;height:10px"><i style="width:' + pctNum + '%"></i></div>' +
        '<small style="margin-top:5px;display:block">建设筹资进度：<strong>' + fmt(rs.funded) + ' / ' + fmt(RAIL_COST) + ' 金币（' + pctNum + '%）</strong></small>' +
      '</div>' +
      '<div class="notice warm">' +
        '<strong>💱 跨城货币自动换算说明：</strong><br>' +
        '• 进入城市时，所有矿石、精炼锭、营地、奇观与挂机收益<strong>全部保留</strong>！<br>' +
        '• 随身金币自动按 <strong>100 万金币 : 1 城市币</strong> 换算（当前 <strong>' + fmt(state.gold) + '</strong> 金币 ⇄ <strong>' + fmtCity(cash) + '</strong>）。<br>' +
        '• 乘高铁返回营地时，城市赚到的钱也会按 <strong>1 城市币 = 100 万金币</strong> 自动换算回来！' +
      '</div>' +
      (rs.built
        ? '<div class="dialogControls">' +
            btn('city-board', '🚄 检票乘车前往「蛙境大都会」', 'primary warm') +
            btn('tp-rail', '传送至北站站台观景', 'secondary') +
          '</div>'
        : '<div class="dialogControls">' +
            btn('rail-fund-10m', '出资 1,000 万', 'primary', !rs.canFund || state.gold < 10_000_000) +
            btn('rail-fund-all', '投入可用金币 (' + fmt(Math.min(rs.remain, state.gold)) + ')', 'primary warm', !rs.canFund) +
          '</div>' +
          (!rs.lvOk
            ? '<p class="intro" style="margin-top:10px;color:#b45309">当前等级 Lv.' + lv + ' 尚未达到 Lv.' + RAIL_LEVEL + '，先去星穹秘境、无尽裂隙和远征快速升到 35 级再来出资建高铁吧！</p>'
            : '')),
    );
    return true;
  }

  // 2. City Return Station
  if (k === 'station') {
    dialog(
      '大都会高铁总站',
      '往返矿业营地 / CITY TERMINAL',
      '<div class="cityBanner">' +
        '<strong>🚄 蛙境大都会 ⇄ 矿业营地</strong>' +
        '<small>当前随身资产：<strong>' + fmtCity(cash) + '</strong>（返回营地将自动换算回 <strong>' + fmt(state.gold) + ' 金币</strong>）。银行存款 ' + fmtCity(c.bank.deposit) + ' 与房产家具均安全保留。</small>' +
      '</div>' +
      '<div class="stats">' +
        '<div><small>城市币余额</small><b class="gold">' + fmtCityShort(cash) + '</b></div>' +
        '<div><small>银行存款</small><b class="teal">' + fmtCityShort(c.bank.deposit) + '</b></div>' +
        '<div><small>房产状态</small><b class="purple">' + (c.house ? HOUSES[c.house].name : '未购房') + '</b></div>' +
      '</div>' +
      '<div class="dialogControls">' +
        btn('city-return', '🚄 乘高铁返回矿业营地（自动换回金币）', 'primary warm') +
        btn('panel-city-guide', '🏙️ 城市速览与传送', 'secondary') +
      '</div>',
    );
    return true;
  }

  // 3. City Quick Guide & Directory (accessible via City Map / Camp button while in city)
  if (k === 'city-guide') {
    dialog(
      '蛙境大都会 · 城市生活指南',
      '模拟人生开放都市 / METROPOLIS LIFE',
      '<div class="stats">' +
        '<div><small>随身城市币</small><b class="gold">' + fmtCityShort(cash) + '</b></div>' +
        '<div><small>累计打工</small><b class="teal">' + (c.stats.deliveries + c.stats.teaMade + c.stats.bricksLaid + c.stats.fishCaught) + ' 次</b></div>' +
        '<div><small>已装主机</small><b class="purple">' + c.stats.pcsBuilt + ' 台</b></div>' +
      '</div>' +
      '<div class="notice">在城市可以自由逛街、打工赚钱、存款买房买家具、玩高还原装机模拟器，累了就去游泳、逛集市、去游乐场抓娃娃！随身背包物品随时可用：</div>' +
      '<div class="dialogControls" style="margin-bottom:10px">' +
        btn('city-use-medkit', '🩹 用急救包 (' + c.medkits + ')', 'secondary', c.medkits <= 0) +
        btn('city-use-drink', '⚡ 喝能量饮 (' + c.drinks + ')', 'secondary', c.drinks <= 0) +
        (c.house ? btn('city-enter-home', '🏠 立刻回家', 'primary') : btn('tp-realty', '🏢 去看房买房', 'primary')) +
      '</div>' +
      '<div class="smallhead">快速前往城市地标</div>' +
      '<div class="dialogControls">' +
        btn('tp-delivery', '🛵 外卖驿站') +
        btn('tp-tea', '🧋 奶茶店') +
        btn('tp-brickPile', '🧱 建筑工地') +
        btn('tp-fishing', '🎣 钓鱼码头') +
        btn('tp-bank', '🏦 蛙行银行') +
        btn('tp-hospital', '🏥 中心医院') +
        btn('tp-pcshop', '🖥️ 数码装机城') +
        btn('tp-market', '🍢 露天集市') +
        btn('tp-pool', '🏊 游泳馆') +
        btn('tp-amusement', '🎡 游乐场') +
        btn('tp-station', '🚄 返回高铁站', 'primary warm') +
      '</div>',
    );
    return true;
  }

  // 4. Food Delivery Hub
  if (k === 'delivery') {
    const d = c.delivery;
    dialog(
      '极速外卖驿站 · 实景跑腿配送',
      '城市打工 / DELIVERY HUB',
      (d
        ? '<div class="cityBanner hot">' +
            '<strong>🛵 正在配送：' + d.title + '</strong>' +
            '<small id="liveDelStatus">' +
              (d.picked
                ? '✅ 已取餐！快按金色地面指引送到「' + d.dropoffName + '」· 剩余 ' + Math.ceil(d.left) + ' 秒'
                : '📦 第 1 步：请亲自跑到「' + d.pickupName + '」取餐！· 剩余 ' + Math.ceil(d.left) + ' 秒') +
            '</small>' +
            '<div class="dialogControls">' +
              btn('city-guide-del', '🧭 锁定地面导航路线', 'primary warm') +
              btn('city-del-cancel', '放弃本单', 'secondary') +
            '</div>' +
          '</div>'
        : '<p class="intro">真实城市跑腿！接单后先<strong>亲自跑去商家取餐</strong>，再穿过街道<strong>送到顾客楼下</strong>，准时送达可拿高额配送费与小费！</p>') +
      DELIVERY_TIERS.map((t, i) =>
        cardRow(
          '🛵',
          t.name + ' <span class="pill">' + fmtCityShort(t.pay) + ' + 小费' + fmtCityShort(t.tip) + '</span>',
          t.desc + '<br>路线：' + t.pickupName + ' → ' + t.dropoffName + ' · 限时 ' + t.seconds + '秒 · 耗体力 ' + t.energy,
          btn('city-del-start-' + i, d ? '配送中' : '立即接单', !d ? 'primary warm' : 'secondary', Boolean(d)),
          !d ? 'ready' : '',
        ),
      ).join(''),
    );
    return true;
  }

  // 5. Construction Masonry Alignment Mini-Game (Step 2 after physically carrying 3D bricks!)
  if (k === 'brickWall') {
    if (!c.brick.carrying) {
      dialog(
        '都会工地砌墙区',
        '真实搬砖步骤 1/2 / CONSTRUCTION SITE',
        '<div class="cityBanner">' +
          '<strong>🧱 你手里还没有红砖！</strong>' +
          '<small>工地搬砖需要亲力亲为：先走到左侧的<strong>「工地红砖垛」</strong>抱起一摞 3D 红砖，再亲手搬运到这里砌墙校准领工资！</small>' +
          '<div class="dialogControls">' + btn('city-guide-brick', '🧭 指引去红砖垛抱砖', 'primary warm') + '</div>' +
        '</div>' +
        '<div class="notice">累计已砌墙 <strong>' + c.brick.laid + '</strong> 组 · 当前完美连击 <strong>×' + c.brick.streak + '</strong>（连击越高工钱越丰厚！）</div>',
      );
      return true;
    }
    const doneCount = mini.brickScores.length;
    dialog(
      '工地砌墙校准台 · 第 ' + (doneCount + 1) + '/3 块砖',
      '真实搬砖步骤 2/2 / MASONRY CALIBRATION',
      '<div class="cityBanner">' +
        '<strong>🧱 已把红砖扛到墙边！对准金色水平中心区，抹灰砌稳 3 块砖完成本轮工单！</strong>' +
        '<small>当前连击：×' + c.brick.streak + ' · 已完成 ' + doneCount + '/3 块</small>' +
      '</div>' +
      '<div class="brickWallVisual">' +
        [0, 1, 2]
          .map((i) => {
            const sc = mini.brickScores[i];
            const cls = sc === undefined ? '' : sc >= 0.78 ? 'perf' : sc >= 0.48 ? 'good' : 'miss';
            return '<span class="laidBrick ' + cls + '">' + (sc === undefined ? '待砌' : sc >= 0.78 ? '完美!' : sc >= 0.48 ? '平整' : '略歪') + '</span>';
          })
          .join('') +
      '</div>' +
      '<div class="heatBar" style="height:24px"><i id="brickNeedle"></i></div>' +
      '<div class="dialogControls">' +
        btn('city-brick-hit', '🧱 抹灰落下第 ' + (doneCount + 1) + ' 块砖！', 'primary warm') +
      '</div>',
    );
    return true;
  }

  // 6. Milk Tea Shop (Step-by-Step Drink Crafting + Shake Meter!)
  if (k === 'tea' || k === 'tea-buy') {
    const buying = k === 'tea-buy';
    if (!mini.teaOrder) mini.teaOrder = generateTeaOrder();
    const ord = mini.teaOrder;
    const made = mini.teaMade;
    const readyCup = Boolean(made.topping && made.base && made.milk);
    const shakeGood = mini.teaShake >= 70 && mini.teaShake <= 95;
    dialog(
      '啵啵奶茶店 · 手摇制作台',
      '城市兼职 / MILK TEA BARISTA',
      deliveryBannerHtml(state, 'tea') +
      '<div class="seg">' +
        btn('panel-tea', '🧋 兼职摇奶茶赚钱', !buying ? 'primary warm' : 'secondary') +
        btn('panel-tea-buy', '🥤 自己买杯奶茶喝', buying ? 'primary' : 'secondary') +
      '</div>' +
      (buying
        ? cardRow('🧋', '招牌黑糖波霸奶茶 · ' + fmtCityShort(1.0), '立刻饮用：心情 +28 · 饱腹 +20 · 体力 +12', btn('city-food-boba', '购买 ¥1.00', 'primary', cash < 1.0)) +
          '<div class="notice">在城市打工累了，随时来喝一杯恢复状态！</div>'
        : '<div class="teaSlip">' +
            '<div class="teaSlipHead"><strong>🧾 顾客点单：' + ord.customer + '</strong><small>严格按配方选齐 5 项并摇匀出杯，5 星好评拿高额小费！</small></div>' +
            '<div class="teaReqTags">' +
              '<span>小料：<b>' + ord.topping + '</b></span>' +
              '<span>茶底：<b>' + ord.base + '</b></span>' +
              '<span>奶底：<b>' + ord.milk + '</b></span>' +
              '<span>甜度：<b>' + ord.sugar + '</b></span>' +
              '<span>冰度：<b>' + ord.ice + '</b></span>' +
            '</div>' +
          '</div>' +
          (mini.teaLastResult
            ? '<div class="notice warm" style="margin-bottom:10px">' + mini.teaLastResult + '</div>'
            : '') +
          '<div class="teaStep"><label>① 加小料：</label><div class="seg">' +
            TEA_TOPPINGS.map((v, i) => btn('tea-top-' + i, v, made.topping === v ? 'primary' : 'secondary')).join('') +
          '</div></div>' +
          '<div class="teaStep"><label>② 倒茶底：</label><div class="seg">' +
            TEA_BASES.map((v, i) => btn('tea-base-' + i, v, made.base === v ? 'primary' : 'secondary')).join('') +
          '</div></div>' +
          '<div class="teaStep"><label>③ 加奶基底：</label><div class="seg">' +
            TEA_MILKS.map((v, i) => btn('tea-milk-' + i, v, made.milk === v ? 'primary' : 'secondary')).join('') +
          '</div></div>' +
          '<div class="teaStep"><label>④ 调甜度 / 冰度：</label><div class="seg">' +
            TEA_SUGARS.map((v, i) => btn('tea-sugar-' + i, v, made.sugar === v ? 'primary warm' : 'secondary')).join('') +
            TEA_ICES.map((v, i) => btn('tea-ice-' + i, v, made.ice === v ? 'primary' : 'secondary')).join('') +
          '</div></div>' +
          '<div class="teaShakeBox">' +
            '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px"><b>⑤ 手摇雪克杯进度（黄金区 70%~95%）</b><b id="teaShakeVal">' + mini.teaShake + '% ' + (shakeGood ? '✨完美绵密' : mini.teaShake > 95 ? '⚠️摇过头了' : '') + '</b></div>' +
            '<div class="shakeBar"><span class="sweetZone"></span><i id="teaShakeFill" style="width:' + mini.teaShake + '%"></i></div>' +
            '<div class="dialogControls">' +
              btn('tea-shake', '🧋 猛摇一下 (+16%)', 'primary', !readyCup || mini.teaShake >= 100) +
              btn('tea-serve', '✨ 封口出杯递给顾客！', 'primary warm', !readyCup || mini.teaShake < 20) +
              btn('tea-reset', '倒掉重做', 'secondary') +
            '</div>' +
          '</div>'),
    );
    return true;
  }

  // 7. Coastal Pier Multi-Stage Fishing
  if (k === 'fishing') {
    const ph = mini.fishPhase;
    const f = mini.fishTarget;
    let body =
      '<div class="stats">' +
        '<div><small>鱼篓库存</small><b class="teal">' + c.fish.length + ' 条</b></div>' +
        '<div><small>累计渔获</small><b class="gold">' + c.stats.fishCaught + ' 条</b></div>' +
        '<div><small>家里鱼缸</small><b class="purple">' + (c.furniture.includes('aquarium') ? c.aquarium.length + '/8 条' : '未购水族箱') + '</b></div>' +
      '</div>';

    if (ph === 'idle' || ph === 'escaped') {
      body +=
        (ph === 'escaped' ? '<div class="notice warm" style="margin-bottom:10px">💦 ' + mini.fishMsg + '</div>' : '') +
        '<div class="fishPond">' +
          '<div class="fishWater">🌊 星湾深海钓点 · 蓄力越远大鱼越稀有！</div>' +
          '<div class="dialogControls">' + btn('fish-start-cast', '🎣 开始蓄力抛竿', 'primary warm') + '</div>' +
        '</div>';
    } else if (ph === 'casting') {
      body +=
        '<div class="fishPond">' +
          '<strong>① 抛竿蓄力中：看准力度条点击抛竿！（越靠右抛越远，更容易遇史诗/传说大鱼）</strong>' +
          '<div class="heatBar" style="height:22px;margin:12px 0"><i id="fishCastNeedle"></i></div>' +
          '<div class="dialogControls">' + btn('fish-release-cast', '🎯 甩竿入水！', 'primary warm') + '</div>' +
        '</div>';
    } else if (ph === 'waiting') {
      body +=
        '<div class="fishPond">' +
          '<strong>② 抛投力度 ' + Math.round(mini.fishCastPower * 100) + '% · 静候浮漂动静…</strong>' +
          '<div class="bobberStage"><span class="bobber">🔴</span><small>水面泛起涟漪，先别提前提竿…</small></div>' +
          '<div class="dialogControls">' + btn('fish-early', '提前收竿', 'secondary') + '</div>' +
        '</div>';
    } else if (ph === 'bite') {
      body +=
        '<div class="fishPond bite">' +
          '<strong>❗❗ 大鱼咬钩了！浮漂猛沉，快提竿刺鱼！</strong>' +
          '<div class="bobberStage"><span class="bobber sinking">💦🐟💦</span></div>' +
          '<div class="dialogControls">' + btn('fish-hook', '⚡ 猛力提竿刺鱼！', 'primary warm') + '</div>' +
        '</div>';
    } else if (ph === 'reeling') {
      body +=
        '<div class="fishPond">' +
          '<strong>③ 控线遛鱼！按住下方按钮收线，松开泄力，让绿色捕鱼框套住游动的鱼直到进度 100%！</strong>' +
          '<div class="reelTrack">' +
            '<div class="reelZone" id="fishZone" style="left:' + (mini.fishBar - 14) + '%;width:28%"></div>' +
            '<div class="reelFish" id="fishDot" style="left:' + mini.fishPos + '%">🐟</div>' +
          '</div>' +
          '<div class="reelMeters">' +
            '<div><small>收线进度</small><div class="miniProg" style="height:10px"><i id="fishProgBar" style="width:' + mini.fishProg + '%"></i></div></div>' +
            '<div><small>鱼线张力（满 100% 会断线！）</small><div class="miniProg" style="height:10px;background:#451a1a"><i id="fishTensBar" style="width:' + mini.fishTension + '%;background:linear-gradient(90deg,#f59e0b,#ef4444)"></i></div></div>' +
          '</div>' +
          '<div class="dialogControls">' +
            '<button id="fishReelBtn" class="primary warm" style="width:100%;min-height:48px;font-size:15px">🎣 按住收线（松开泄力 · 支持空格键）</button>' +
          '</div>' +
        '</div>';
    } else if (ph === 'caught' && f) {
      body +=
        '<div class="cityBanner hot">' +
          '<strong>🎉 成功钓上【' + f.rarity + '】' + f.name + '！</strong>' +
          '<small>重量：' + f.weight + ' kg · 集市收购估值：<strong>' + fmtCity(f.value) + '</strong></small>' +
          '<div class="dialogControls">' +
            btn('fish-keep-bag', '🎒 收进鱼篓（去集市卖钱）', 'primary warm') +
            (c.furniture.includes('aquarium') && c.aquarium.length < 8
              ? btn('fish-keep-tank', '🐠 养进我家 3D 水族箱', 'primary')
              : '') +
          '</div>' +
        '</div>';
    }
    dialog('星湾海滨钓台 · 真实控线垂钓', '多阶段钓鱼 / COASTAL FISHING', body);
    return true;
  }

  // 8. Bank
  if (k === 'bank') {
    const b = c.bank;
    dialog(
      '蛙行金融中心',
      '银行储蓄 · 汇率 · 贷款 / FROG BANK',
      deliveryBannerHtml(state, 'bank') +
      '<div class="stats">' +
        '<div><small>随身城市币</small><b class="gold">' + fmtCityShort(cash) + '</b></div>' +
        '<div><small>生息存款 (+0.8%/分)</small><b class="teal">' + fmtCityShort(b.deposit) + '</b></div>' +
        '<div><small>当前贷款</small><b class="purple">' + fmtCityShort(b.loan) + '</b></div>' +
      '</div>' +
      '<div class="notice"><strong>官方固定汇率：</strong>1,000,000 金币 ⇄ 1.00 城市币。银行存款即使回到矿业营地也会持续自动生息！</div>' +
      '<h3 class="smallhead">活期生息储蓄</h3>' +
      '<div class="dialogControls">' +
        btn('bank-dep-5', '存入 ¥5', 'primary', cash < 5) +
        btn('bank-dep-20', '存入 ¥20', 'primary', cash < 20) +
        btn('bank-dep-all', '全额存入', 'primary warm', cash < 0.1) +
        btn('bank-wit-10', '取出 ¥10', 'secondary', b.deposit < 10) +
        btn('bank-wit-all', '全部取出', 'secondary', b.deposit < 0.01) +
      '</div>' +
      '<h3 class="smallhead">购房/创业低息贷款（最高 ¥100）</h3>' +
      '<div class="dialogControls">' +
        btn('bank-borrow-20', '贷款 ¥20', 'secondary', b.loan >= 100) +
        btn('bank-borrow-50', '贷款 ¥50', 'secondary', b.loan >= 100) +
        btn('bank-repay-all', '还清贷款 (' + fmtCityShort(b.loan) + ')', 'primary', b.loan <= 0 || cash <= 0) +
      '</div>',
    );
    return true;
  }

  // 9. Hospital
  if (k === 'hospital') {
    const n = c.needs;
    dialog(
      '青蛙中心医院',
      '健康管理与急救补给 / CITY HOSPITAL',
      deliveryBannerHtml(state, 'hospital') +
      '<div class="stats">' +
        '<div><small>健康值</small><b class="teal">' + Math.round(n.health) + '/100</b></div>' +
        '<div><small>体力值</small><b class="gold">' + Math.round(n.energy) + '/100</b></div>' +
        '<div><small>随身包</small><b class="purple">急救' + c.medkits + ' · 饮' + c.drinks + '</b></div>' +
      '</div>' +
      HOSPITAL_SERVICES.map((svc) =>
        cardRow(
          '🏥',
          svc.name + ' <span class="pill">' + fmtCityShort(svc.cost) + '</span>',
          svc.desc,
          btn('hosp-' + svc.id, '办理 ' + fmtCityShort(svc.cost), cash >= svc.cost ? 'primary' : 'secondary', cash < svc.cost),
          cash >= svc.cost ? 'ready' : '',
        ),
      ).join(''),
    );
    return true;
  }

  // 10. Realty & Home Entrance + 3D Interior Furniture Store
  if (k === 'realty' || k === 'homeShop') {
    const isFurn = k === 'homeShop';
    const curHouse = c.house ? HOUSES[c.house] : null;
    dialog(
      isFurn ? '3D 自宅装潢与家具商城' : '星湾花园 · 房产中心与我的家',
      '房产与 3D 室内装潢 / REALTY & HOME',
      '<div class="seg">' +
        btn('panel-realty', '🏢 购房 / 进入我家', !isFurn ? 'primary warm' : 'secondary') +
        btn('panel-homeShop', '🛋️ 买家具内设 (' + c.furniture.length + '/' + Object.keys(FURNITURE).length + ')', isFurn ? 'primary' : 'secondary') +
      '</div>' +
      (curHouse
        ? '<div class="cityBanner">' +
            '<strong>🏠 当前房产：' + curHouse.name + '</strong>' +
            '<small>所有购买的家具与自组装电脑主机都会真实 3D 摆放在你的房间里！</small>' +
            '<div class="dialogControls">' +
              (state.cityMode !== 'home'
                ? btn('city-enter-home', '🚪 走进我的 3D 新家！', 'primary warm')
                : btn('city-exit-home', '🚶 走出家门逛大街', 'secondary')) +
              btn('home-act-sleep', '🛏️ 回家睡觉回体力', 'primary') +
            '</div>' +
          '</div>'
        : '<div class="notice warm">你还没有在城市置业！买下第一套房子后，就能真正走进自己的 3D 室内空间，摆满家具、水族箱、娃娃柜和自装高配电脑！</div>') +
      (!isFurn
        ? Object.values(HOUSES)
            .map((h) => {
              const owned = c.house === h.id;
              const refund = curHouse && !owned ? +(curHouse.price * 0.6).toFixed(2) : 0;
              const net = Math.max(0, +(h.price - refund).toFixed(2));
              return cardRow(
                '🏡',
                h.name + (owned ? ' <span class="pill done">已入住</span>' : ' <span class="pill">' + fmtCityShort(h.price) + '</span>'),
                h.desc + (refund > 0 ? '<br>旧房折价抵扣 -' + fmtCityShort(refund) + '，实付 ' + fmtCityShort(net) : ''),
                btn('buy-house-' + h.id, owned ? '当前住宅' : '购买 ' + fmtCityShort(net), !owned && cash >= net ? 'primary warm' : 'secondary', owned || cash < net),
                !owned && cash >= net ? 'ready' : '',
              );
            })
            .join('')
        : (!curHouse
            ? '<div class="empty">请先在「购房」标签买下一套房产，再挑选喜欢的 3D 家具内设！</div>'
            : Object.values(FURNITURE)
                .map((f) => {
                  const has = c.furniture.includes(f.id);
                  return cardRow(
                    '🛋️',
                    f.name + (has ? ' <span class="pill done">已摆进3D房间</span>' : ' <span class="pill">' + fmtCityShort(f.price) + '</span>'),
                    f.desc,
                    btn('buy-furn-' + f.id, has ? '已拥有' : '购买 ' + fmtCityShort(f.price), !has && cash >= f.price ? 'primary' : 'secondary', has || cash < f.price),
                    !has && cash >= f.price ? 'ready' : '',
                  );
                })
                .join(''))),
    );
    return true;
  }

  // 11. Home Bed / Relax interaction inside 3D Home
  if (k === 'homeBed') {
    const f = c.furniture;
    dialog(
      '温馨自宅 · 休息与休闲',
      '我的 3D 空间 / HOME RELAX',
      '<div class="dialogControls" style="margin-top:0;margin-bottom:12px">' +
        btn('home-act-sleep', '🛏️ 睡觉恢复体力', 'primary warm') +
        (f.includes('sofa') ? btn('home-act-sofa', '🛋️ 窝沙发小憩', 'primary') : '') +
        (f.includes('tv') ? btn('home-act-tv', '📺 75寸巨幕看电影', 'primary') : '') +
        (f.includes('massage') ? btn('home-act-massage', '💺 零重力按摩理疗', 'primary') : '') +
      '</div>' +
      '<div class="notice">家里鱼缸展示：<strong>' + c.aquarium.length + ' 条鱼</strong> · 娃娃收藏柜：<strong>' + c.plushies.length + '/' + PLUSHIES.length + ' 个玩偶</strong></div>' +
      '<div class="dialogControls">' +
        btn('panel-homeShop', '🛒 继续买 3D 家具装扮家') +
        btn('city-exit-home', '🚪 走出家门') +
      '</div>',
    );
    return true;
  }

  // 12. Home Desk (Use Custom Built PC or open PC Building Simulator!)
  if (k === 'homeDesk') {
    const hasDesk = c.furniture.includes('desk');
    const pc = c.myPc;
    dialog(
      '自宅电脑桌 · 蛙蛙桌面 OS',
      '我的自组装主机 / HOME PC DESK',
      (!hasDesk
        ? '<div class="notice warm">还没购买「人体工学电竞书桌」！先去家居商城买张书桌，就能把自装高配电脑摆在家里玩游戏、接渲染外包赚钱啦！</div>' +
          '<div class="dialogControls">' + btn('panel-homeShop', '🛒 购买电竞书桌 (¥6.50)', 'primary warm') + '</div>'
        : pc.booted
          ? '<div class="cityBanner">' +
              '<strong>🖥️ 蛙蛙 OS 已点亮！3DMark 跑分：' + fmt(pc.score) + ' 分 · 温度 ' + pc.temp + '°C</strong>' +
              '<small>显卡：' + (PC_PART_MAP[pc.gpu]?.name || '-') + ' · CPU：' + (PC_PART_MAP[pc.cpu]?.name || '-') + '</small>' +
              '<div class="dialogControls">' +
                btn('home-act-pcGame', '🎮 畅玩 4K 大作（大幅回心情）', 'primary') +
                btn('home-act-pcRender', '💻 接远程 3D 渲染/AI 算力单（赚城币！）', 'primary warm') +
              '</div>' +
            '</div>' +
            '<div class="dialogControls">' + btn('panel-pcshop', '🔧 打开装机模拟器升级硬件') + '</div>'
          : '<div class="notice warm">书桌上还没有成功点亮的主机！点击下方进入《装机模拟器》亲手装一台电脑吧！</div>' +
            '<div class="dialogControls">' + btn('panel-pcshop', '🔧 进入装机模拟器', 'primary warm') + '</div>'),
    );
    return true;
  }

  // 13. PC BUILDING SIMULATOR + HARDWARE SHOP + CUSTOMER ORDERS!
  if (k === 'pcshop' || k === 'pcshop-buy' || k === 'pcshop-orders') {
    const pc = c.myPc;
    const ev = evaluatePc(pc);
    const tabBar =
      '<div class="seg">' +
      btn('panel-pcshop', '🔧 装机模拟器工作台', k === 'pcshop' ? 'primary warm' : 'secondary') +
      btn('panel-pcshop-buy', '🛒 配件商城 (' + fmtCityShort(cash) + ')', k === 'pcshop-buy' ? 'primary' : 'secondary') +
      btn('panel-pcshop-orders', '💼 客户装机单 (' + (c.pcOrders?.length || 0) + ')', k === 'pcshop-orders' ? 'primary' : 'secondary') +
      '</div>';

    if (k === 'pcshop-buy') {
      const slots = [
        ['case', '机箱'],
        ['mobo', '主板'],
        ['cpu', 'CPU'],
        ['cooler', '散热'],
        ['ram', '内存'],
        ['ssd', '固态'],
        ['gpu', '显卡'],
        ['psu', '电源'],
      ];
      const curSlot = mini.pcShopSlot || 'case';
      dialog(
        '极客数码配件商城',
        '高还原硬件采购 / PC HARDWARE STORE',
        deliveryBannerHtml(state, 'pcshop') +
        tabBar +
        '<div class="notice"><strong>装机配单贴士：</strong>主板与 CPU 接口必须一致（<code>LGA1700</code> 配 Intel，<code>AM5</code> 配 AMD）；高端 4090/5090 显卡务必配 <code>850W/1200W</code> 电源与 <code>360水冷</code>！</div>' +
        '<div class="seg" style="margin-top:8px">' +
          slots.map(([id, lbl]) => btn('pc-tab-' + id, lbl, curSlot === id ? 'primary' : 'secondary')).join('') +
        '</div>' +
        PC_PARTS.filter((p) => p.slot === curSlot)
          .map((p) => {
            const ownCnt = c.pcInventory[p.id] || 0;
            return cardRow(
              '🧩',
              p.name + ' <span class="pill">' + fmtCityShort(p.price) + '</span>' + (ownCnt ? ' <span class="pill done">库存 ×' + ownCnt + '</span>' : ''),
              p.desc + (p.watts ? ' · ' + (p.slot === 'psu' ? '额定 ' : '功耗 ') + p.watts + 'W' : '') + ' · 性能分 +' + p.perf,
              btn('pc-buy-' + p.id, '购买 ' + fmtCityShort(p.price), cash >= p.price ? 'primary warm' : 'secondary', cash < p.price),
              cash >= p.price ? 'ready' : '',
            );
          })
          .join('') +
        '<div class="dialogControls">' +
          btn('pc-buy-starter', '📦 一键购齐入门兼容套装 (¥37.00)', 'primary', cash < 37) +
        '</div>',
      );
      return true;
    }

    if (k === 'pcshop-orders') {
      dialog(
        '数码城客户装机委托',
        '装机赚工费 / PC COMMISSIONS',
        deliveryBannerHtml(state, 'pcshop') +
        tabBar +
        '<p class="intro">在「装机模拟器工作台」亲手组装、涂硅脂、接完 4 根供电线、盖好侧板并成功开机跑分，即可按订单交付赚取 <strong>硬件全额报销 + 高额装机工费</strong>！</p>' +
        (c.pcOrders || [])
          .map((o, i) =>
            cardRow(
              '🖥️',
              o.title + ' <span class="pill hot">工费 +' + fmtCityShort(o.reward) + '</span>',
              o.desc + '<br>当前工作台主机状态：' + (pc.booted ? '✅ 已点亮 · 跑分 ' + pc.score : '尚未点亮'),
              btn('pc-order-' + i, '交付主机', pc.booted ? 'primary warm' : 'secondary', !pc.booted),
              pc.booted && pc.score >= o.minScore ? 'ready' : '',
            ),
          )
          .join(''),
      );
      return true;
    }

    // Main Authentic PC Building Simulator Workbench!
    const invEntries = Object.entries(c.pcInventory || {}).filter(([, n]) => n > 0);
    const slotLabels = {
      case: '1.机箱',
      psu: '2.电源',
      mobo: '3.主板',
      cpu: '4.CPU',
      cooler: '5.散热器',
      ram: '6.内存',
      ssd: '7.固态',
      gpu: '8.显卡',
    };
    const cableBtns = [
      ['atx24', '24Pin 主板线'],
      ['cpu8', '8Pin CPU 线'],
      ['gpuPcie', 'PCIe 显卡线'],
      ['frontPanel', 'F_PANEL 跳线'],
    ];
    dialog(
      '还原装机模拟器 · 实景装机工作台',
      '拆侧板 · 装硬件 · 涂硅脂 · 走线 · 开机自检 / PC BUILDER SIM',
      deliveryBannerHtml(state, 'pcshop') +
      tabBar +
      '<div class="pcRigBox ' + (pc.booted ? 'booted' : '') + ' ' + (!pc.sideOpen ? 'closed' : '') + '">' +
        '<div class="pcCaseHeader">' +
          '<span>' + (pc.case ? '📦 ' + PC_PART_MAP[pc.case].name : '空工作台（请先安装机箱）') + '</span>' +
          '<span>' + (pc.sideOpen ? '🔓 侧板已拆开' : '🔒 玻璃侧板已拧紧') + ' · 功耗 ' + ev.watts + 'W / ' + ev.psuWatts + 'W</span>' +
        '</div>' +
        '<div class="pcChassisGrid">' +
          '<div class="pcSlot ' + (pc.mobo ? 'filled' : '') + '"><b>主板槽</b><small>' + (pc.mobo ? PC_PART_MAP[pc.mobo].name : '空') + '</small>' + (pc.mobo && pc.sideOpen ? btn('pc-rem-mobo', '拆下', 'linkbtn') : '') + '</div>' +
          '<div class="pcSlot ' + (pc.cpu ? 'filled' : '') + '"><b>CPU 扣具 ' + (pc.thermalPaste ? '🧴已涂硅脂' : pc.cpu ? '⚠️未涂硅脂' : '') + '</b><small>' + (pc.cpu ? PC_PART_MAP[pc.cpu].name : '空') + '</small>' +
            (pc.cpu && !pc.cooler && pc.sideOpen ? btn('pc-paste', pc.thermalPaste ? '已涂硅脂 ✅' : '🧴 涂抹散热硅脂', 'primary') : '') +
            (pc.cpu && !pc.cooler && pc.sideOpen ? btn('pc-rem-cpu', '拆下', 'linkbtn') : '') +
          '</div>' +
          '<div class="pcSlot ' + (pc.cooler ? 'filled' : '') + '"><b>散热器位</b><small>' + (pc.cooler ? PC_PART_MAP[pc.cooler].name : '空') + '</small>' + (pc.cooler && pc.sideOpen ? btn('pc-rem-cooler', '拆下', 'linkbtn') : '') + '</div>' +
          '<div class="pcSlot ' + (pc.ram ? 'filled' : '') + '"><b>DDR5 内存槽</b><small>' + (pc.ram ? PC_PART_MAP[pc.ram].name : '空') + '</small>' + (pc.ram && pc.sideOpen ? btn('pc-rem-ram', '拆下', 'linkbtn') : '') + '</div>' +
          '<div class="pcSlot ' + (pc.ssd ? 'filled' : '') + '"><b>M.2 固态位</b><small>' + (pc.ssd ? PC_PART_MAP[pc.ssd].name : '空') + '</small>' + (pc.ssd && pc.sideOpen ? btn('pc-rem-ssd', '拆下', 'linkbtn') : '') + '</div>' +
          '<div class="pcSlot ' + (pc.gpu ? 'filled' : '') + '"><b>PCIe×16 显卡槽</b><small>' + (pc.gpu ? PC_PART_MAP[pc.gpu].name : '空') + '</small>' + (pc.gpu && pc.sideOpen ? btn('pc-rem-gpu', '拆下', 'linkbtn') : '') + '</div>' +
          '<div class="pcSlot ' + (pc.psu ? 'filled' : '') + '"><b>底部电源仓</b><small>' + (pc.psu ? PC_PART_MAP[pc.psu].name : '空') + '</small>' + (pc.psu && pc.sideOpen ? btn('pc-rem-psu', '拆下', 'linkbtn') : '') + '</div>' +
          '<div class="pcSlot ' + (pc.booted ? 'filled' : '') + '"><b>BIOS / 跑分</b><small>' + (pc.booted ? '✅ 已点亮 · ' + fmt(pc.score) + '分 · ' + pc.temp + '°C' : '未通电') + '</small></div>' +
        '</div>' +
        '<div class="pcCablesBar">' +
          '<small style="color:#a5f3fc;font-weight:700">🔌 机箱理线与跳线（全部插好才能通电开机）：</small>' +
          '<div class="seg" style="margin:6px 0 0">' +
            cableBtns.map(([ck, lbl]) => btn('pc-cable-' + ck, (pc.cables[ck] ? '✅ ' : '⭕ ') + lbl, pc.cables[ck] ? 'primary' : 'secondary', !pc.case || !pc.sideOpen)).join('') +
          '</div>' +
        '</div>' +
        '<div class="dialogControls" style="margin-top:10px">' +
          btn('pc-toggle-side', pc.sideOpen ? '🔩 拧紧盖上钢化玻璃侧板' : '🔩 拧开螺丝拆下侧板', 'secondary', !pc.case) +
          btn('pc-power', '⏻ 按下电源键开机自检 (POST)！', 'primary warm', !pc.case) +
        '</div>' +
      '</div>' +
      (mini.pcLastDiag ? '<div class="notice ' + (pc.booted ? '' : 'warm') + '" style="margin-bottom:10px">' + mini.pcLastDiag + '</div>' : '') +
      '<h3 class="smallhead">我的配件库存（点击直接装入对应槽位）</h3>' +
      (invEntries.length
        ? '<div class="dialogControls" style="margin-top:0">' +
            invEntries
              .map(([pid, cnt]) => {
                const p = PC_PART_MAP[pid];
                return btn('pc-inst-' + pid, '[' + slotLabels[p.slot] + '] ' + p.name + ' ×' + cnt, 'secondary');
              })
              .join('') +
          '</div>'
        : '<div class="empty">配件库存空空如也！切换到上方「🛒 配件商城」买齐配件（或一键购入门套装），就能亲手体验完整装机流程！</div>'),
    );
    return true;
  }

  // 14. Open-Air Market (Street Food + Sell Caught Fish!)
  if (k === 'market') {
    const fishVal = +c.fish.reduce((a, f) => a + (f.value || 1), 0).toFixed(2);
    dialog(
      '烟火露天集市',
      '街头小吃与鲜鱼收购 / STREET MARKET',
      deliveryBannerHtml(state, 'market') +
      '<div class="cityBanner">' +
        '<strong>🐟 鲜鱼海产收购摊</strong>' +
        '<small>你鱼篓里有 <strong>' + c.fish.length + ' 条鱼</strong>，当前市场估价 <strong>' + fmtCity(fishVal) + '</strong>！</small>' +
        '<div class="dialogControls">' +
          btn('market-sell-fish', '💰 全部卖出鲜鱼 +' + fmtCityShort(fishVal), 'primary warm', c.fish.length === 0) +
          btn('tp-fishing', '🎣 去海滨钓台钓鱼', 'secondary') +
        '</div>' +
      '</div>' +
      '<h3 class="smallhead">热气腾腾的街头美食（恢复饱腹与心情）</h3>' +
      MARKET_FOODS.map((m) =>
        cardRow(
          '🍢',
          m.name + ' <span class="pill">' + fmtCityShort(m.price) + '</span>',
          m.desc,
          btn('city-food-' + m.id, '品尝 ' + fmtCityShort(m.price), cash >= m.price ? 'primary' : 'secondary', cash < m.price),
          cash >= m.price ? 'ready' : '',
        ),
      ).join(''),
    );
    return true;
  }

  // 15. Swimming Pool (Rhythm Swim Challenge + Free Wading in 3D!)
  if (k === 'pool') {
    dialog(
      '蓝湾水上游泳馆',
      '节奏畅游挑战 / SWIMMING POOL',
      '<div class="cityBanner">' +
        '<strong>🏊 提示：你也可以直接走进泳池 3D 池水里自由畅游！</strong>' +
        '<small>参加 50 米节奏游泳挑战，交替左右划水 + 按时换气，赢取奖金并大幅恢复心情 (+32) 与健康 (+24)！</small>' +
      '</div>' +
      (mini.swimActive
        ? '<div class="fishPond">' +
            '<strong>泳道冲刺进度：' + mini.swimDist + ' / 50 米（完美换气 ×' + mini.swimBreaths + '）</strong>' +
            '<div class="miniProg" style="height:12px;margin:10px 0"><i style="width:' + Math.min(100, mini.swimDist * 2) + '%"></i></div>' +
            (mini.swimNeedBreath
              ? '<div class="notice warm" style="margin-bottom:8px">🫧 该换气了！快点击「深呼吸换气」获得冲刺加速！</div>'
              : '<p class="intro">交替点击 <strong>' + (mini.swimNextHand === 'L' ? '👈 左手划水' : '👉 右手划水') + '</strong> 保持最高速度！</p>') +
            '<div class="dialogControls">' +
              btn('swim-L', '👈 左手划水', !mini.swimNeedBreath && mini.swimNextHand === 'L' ? 'primary' : 'secondary', mini.swimNeedBreath) +
              btn('swim-R', '👉 右手划水', !mini.swimNeedBreath && mini.swimNextHand === 'R' ? 'primary' : 'secondary', mini.swimNeedBreath) +
              btn('swim-breath', '🫧 深呼吸换气！', mini.swimNeedBreath ? 'primary warm' : 'secondary', !mini.swimNeedBreath) +
            '</div>' +
          '</div>'
        : '<div class="dialogControls">' + btn('swim-start', '🏊 开始 50 米节奏畅游！', 'primary warm') + '</div>'),
    );
    return true;
  }

  // 16. Starlight Amusement Park (Ferris Wheel + Interactive Claw Machine + Balloon Pop!)
  if (k === 'amusement' || k === 'amusement-claw' || k === 'amusement-balloon') {
    const seg =
      '<div class="seg">' +
      btn('panel-amusement', '🎡 摩天轮观景', k === 'amusement' ? 'primary warm' : 'secondary') +
      btn('panel-amusement-claw', '🧸 实景抓娃娃机', k === 'amusement-claw' ? 'primary warm' : 'secondary') +
      btn('panel-amusement-balloon', '🎈 嘉年华打气球', k === 'amusement-balloon' ? 'primary warm' : 'secondary') +
      '</div>';

    if (k === 'amusement-claw') {
      if (!mini.clawTargets.length) {
        mini.clawTargets = PLUSHIES.slice(0, 5).map((p, idx) => ({ ...p, x: 14 + idx * 18 }));
      }
      dialog(
        '星光游乐场 · 实景抓娃娃机',
        '移动机械爪抓取限定玩偶 / CLAW MACHINE',
        deliveryBannerHtml(state, 'amusement') +
        seg +
        '<div class="clawStage">' +
          '<div class="clawRail"><div class="clawHead ' + mini.clawPhase + '" id="clawHead" style="left:' + mini.clawX + '%"><span>🦾</span></div></div>' +
          '<div class="clawShelf">' +
            mini.clawTargets
              .map((t) => '<div class="plushDoll" style="left:' + t.x + '%;background:' + t.col + '" title="' + t.name + '">🧸<small>' + t.name.slice(0, 3) + '</small></div>')
              .join('') +
          '</div>' +
        '</div>' +
        (mini.clawMsg ? '<div class="notice warm" style="margin-bottom:8px">' + mini.clawMsg + '</div>' : '') +
        '<div class="dialogControls">' +
          btn('claw-left', '⬅️ 左移机械爪', 'secondary', mini.clawPhase !== 'ready') +
          btn('claw-right', '➡️ 右移机械爪', 'secondary', mini.clawPhase !== 'ready') +
          btn('claw-drop', '⬇️ 投币 ¥1.00 下爪抓取！', 'primary warm', mini.clawPhase !== 'ready' || cash < 1.0) +
        '</div>' +
        '<div class="notice" style="margin-top:10px">已收藏玩偶：<strong>' + c.plushies.length + '/' + PLUSHIES.length + '</strong>（买下家里「娃娃机收藏柜」即可 3D 陈列展示；抓到重复玩偶自动折现 ¥2.20！）</div>',
      );
      return true;
    }

    if (k === 'amusement-balloon') {
      dialog(
        '星光游乐场 · 嘉年华打气球',
        '限时眼疾手快 / BALLOON POP',
        deliveryBannerHtml(state, 'amusement') +
        seg +
        (mini.balloonActive
          ? '<div class="cityBanner"><strong>🎈 命中：' + mini.balloonHits + ' 个 · 剩余 ' + Math.ceil(mini.balloonLeft) + ' 秒</strong><small>快速点爆彩色气球赢取城市币与游乐券！</small></div>' +
            '<div class="balloonGrid">' +
              mini.balloonGrid
                .map((b, idx) =>
                  b
                    ? '<button class="balloonBtn" data-action="balloon-pop-' + idx + '" style="background:' + b + '">🎈</button>'
                    : '<span class="balloonEmpty">💥</span>',
                )
                .join('') +
            '</div>'
          : '<div class="notice">每场 15 秒，点爆越多气球奖励越高（每球 ¥0.45 + 10 游乐券，同时大涨心情）！当前游乐券：<strong>' + (c.tickets || 0) + '</strong></div>' +
            '<div class="dialogControls">' + btn('balloon-start', '🎯 开始 15 秒打气球挑战！', 'primary warm') + '</div>'),
      );
      return true;
    }

    dialog(
      '星光游乐场 · 梦幻嘉年华',
      '城市休闲娱乐 / AMUSEMENT PARK',
      deliveryBannerHtml(state, 'amusement') +
      seg +
      cardRow(
        '🎡',
        '乘坐星光摩天轮 <span class="pill">¥1.50</span>',
        '俯瞰整座蛙境大都会海岸线与灯火，心情 +45、体力 +10！',
        btn('amuse-ferris', '购票乘坐 ¥1.50', cash >= 1.5 ? 'primary warm' : 'secondary', cash < 1.5),
        cash >= 1.5 ? 'ready' : '',
      ) +
      cardRow('🧸', '实景抓娃娃机', '亲自操控机械爪左右定位下爪，抓 6 款限定奶蛙玩偶摆进家里！', btn('panel-amusement-claw', '去抓娃娃', 'primary')) +
      cardRow('🎈', '嘉年华打气球', '15 秒限时射击挑战，赢取奖金与心情！', btn('panel-amusement-balloon', '去打气球', 'primary')),
    );
    return true;
  }

  return false;
}

// Handle all city modal actions cleanly; returns true if handled.
export function handleCityAction(a, ctx) {
  const { state, openPanel, closePanel, toast, popText, playCoin, playFever, tone, world, save, wallet, regionUI, worklineUI, guideUI } = ctx;
  const lv = level(state);

  // Rail construction & travel
  if (a === 'rail-fund-10m' || a === 'rail-fund-all') {
    const amt = a === 'rail-fund-10m' ? 10_000_000 : RAIL_COST;
    const res = fundRail(state, lv, amt);
    if (!res) {
      toast('需等级 ≥ 35 且持有足够金币才能出资建高铁！');
      return true;
    }
    playFever();
    world?.syncCamp(state, res.completed ? 'rail' : null);
    toast(
      res.completed
        ? '🚄 蛙境高铁北站正式竣工通车！你现在可以检票前往「蛙境大都会」了！'
        : '🚄 已出资 ' + fmt(res.paid) + ' 金币！距离高铁通车还差 ' + fmt(res.remain) + ' 金币',
    );
    save();
    wallet();
    openPanel('rail');
    return true;
  }
  if (a === 'city-board') {
    const res = boardCityTrain(state);
    if (!res) return true;
    playFever();
    closePanel();
    world?.switch(state, 'city');
    regionUI();
    worklineUI();
    wallet();
    guideUI();
    save();
    toast('🚄 欢迎来到蛙境大都会！' + fmt(res.gold) + ' 金币已自动换算为 ' + fmtCity(res.city) + '（100万:1）');
    return true;
  }
  if (a === 'city-return') {
    const res = returnFromCity(state);
    playFever();
    closePanel();
    world?.switch(state, 'field', { x: -14, z: -48.5, yaw: 0 });
    regionUI();
    worklineUI();
    wallet();
    guideUI();
    save();
    toast('🚄 已返回矿业营地！' + fmtCity(res.city) + ' 已自动换算回 ' + fmt(res.gold) + ' 金币！');
    return true;
  }
  if (a === 'city-enter-home') {
    if (!state.city.house) {
      toast('请先买套房子再回家吧！');
      return true;
    }
    state.cityMode = 'home';
    closePanel();
    world?.switch(state, 'home');
    regionUI();
    worklineUI();
    wallet();
    guideUI();
    save();
    toast('🏠 回到「' + HOUSES[state.city.house].name + '」！');
    return true;
  }
  if (a === 'city-exit-home') {
    state.cityMode = 'city';
    closePanel();
    world?.switch(state, 'city', { x: 0, z: -26, yaw: 0 });
    regionUI();
    worklineUI();
    wallet();
    guideUI();
    save();
    toast('走出家门，回到繁华的蛙境大都会大街！');
    return true;
  }
  if (a === 'city-use-medkit' || a === 'city-use-drink') {
    const kind = a === 'city-use-medkit' ? 'medkits' : 'drinks';
    if (useCityItem(state, kind)) {
      playCoin();
      toast(kind === 'medkits' ? '🩹 使用急救包：健康 +45、体力 +35！' : '⚡ 喝下能量饮：体力 +40、饱腹 +20！');
      save();
      wallet();
      openPanel('city-guide');
    }
    return true;
  }

  // Delivery Job
  if (a.startsWith('city-del-start-')) {
    const res = startDelivery(state, +a.slice(15));
    if (!res || res.error) {
      toast(res?.error || '已有正在配送的外卖单');
      return true;
    }
    playCoin();
    closePanel();
    world?.setGuide(res.pickup);
    save();
    wallet();
    guideUI();
    toast('🛵 接单成功！顺着金色指引先去「' + res.pickupName + '」取餐！');
    return true;
  }
  if (a === 'city-guide-del') {
    const d = state.city.delivery;
    if (d) {
      closePanel();
      world?.setGuide(d.picked ? d.dropoff : d.pickup);
      toast('🧭 已锁定导航前往：' + (d.picked ? d.dropoffName : d.pickupName));
    }
    return true;
  }
  if (a === 'city-del-cancel') {
    state.city.delivery = null;
    world?.setGuide(null);
    save();
    guideUI();
    openPanel('delivery');
    return true;
  }
  if (a === 'city-del-pickup') {
    if (pickupDelivery(state)) {
      playCoin();
      const d = state.city.delivery;
      closePanel();
      world?.setGuide(d.dropoff);
      save();
      guideUI();
      toast('📦 取餐完成！火速顺着金色导航送往「' + d.dropoffName + '」！');
    }
    return true;
  }
  if (a === 'city-del-finish') {
    const res = completeDelivery(state);
    if (res) {
      playFever();
      world?.celebrate(0xfacc15, 26);
      world?.setGuide(null);
      closePanel();
      save();
      wallet();
      guideUI();
      popText('🛵 外卖送达 +' + fmtCityShort(res.total), 'crit');
      toast('🎉 外卖送达！配送费 ' + fmtCityShort(res.pay) + ' + 小费 ' + fmtCityShort(res.tip) + '（' + (res.fast ? '准时五星好评!' : '安全送达') + '）');
    }
    return true;
  }

  // Brick Work (Carry -> Masonry Calibration)
  if (a === 'city-guide-brick') {
    closePanel();
    world?.setGuide('brickPile');
    toast('🧭 金色指引已指向工地红砖垛，走过去按 E 抱起红砖！');
    return true;
  }
  if (a === 'city-brick-hit') {
    const pos = 0.5 - 0.5 * Math.cos(((performance.now() - mini.brickStart) / 1280) * Math.PI * 2);
    const acc = 1 - Math.abs(pos - 0.5) * 2;
    mini.brickScores.push(acc);
    tone(acc >= 0.78 ? 880 : 440, 0.12, 'triangle', 0.045);
    if (mini.brickScores.length >= 3) {
      const avg = mini.brickScores.reduce((s, v) => s + v, 0) / 3;
      mini.brickScores = [];
      const res = layBrickRound(state, avg);
      if (res) {
        playFever();
        world?.celebrate(0xf97316, 22);
        world?.setGuide('brickPile');
        closePanel();
        save();
        wallet();
        guideUI();
        popText('🧱 砌墙完工 +' + fmtCityShort(res.pay), 'crit');
        toast('🧱 本轮砌墙结算 +' + fmtCity(res.pay) + (res.perfect ? ' · 完美连击 ×' + res.streak + '!' : ' · 可再去红砖垛搬下一摞'));
      }
    } else {
      openPanel('brickWall');
    }
    return true;
  }

  // Milk Tea Step-by-Step
  if (a.startsWith('tea-top-')) {
    mini.teaMade.topping = TEA_TOPPINGS[+a.slice(8)];
    tone(520);
    openPanel('tea');
    return true;
  }
  if (a.startsWith('tea-base-')) {
    mini.teaMade.base = TEA_BASES[+a.slice(9)];
    tone(580);
    openPanel('tea');
    return true;
  }
  if (a.startsWith('tea-milk-')) {
    mini.teaMade.milk = TEA_MILKS[+a.slice(9)];
    tone(640);
    openPanel('tea');
    return true;
  }
  if (a.startsWith('tea-sugar-')) {
    mini.teaMade.sugar = TEA_SUGARS[+a.slice(10)];
    tone(680);
    openPanel('tea');
    return true;
  }
  if (a.startsWith('tea-ice-')) {
    mini.teaMade.ice = TEA_ICES[+a.slice(8)];
    tone(720);
    openPanel('tea');
    return true;
  }
  if (a === 'tea-shake') {
    mini.teaShake = Math.min(100, mini.teaShake + 16);
    tone(420 + mini.teaShake * 4, 0.08, 'triangle', 0.04);
    openPanel('tea');
    return true;
  }
  if (a === 'tea-reset') {
    mini.teaMade = { topping: null, base: null, milk: null, sugar: '半糖', ice: '少冰' };
    mini.teaShake = 0;
    openPanel('tea');
    return true;
  }
  if (a === 'tea-serve') {
    const shakeQ = mini.teaShake >= 70 && mini.teaShake <= 95 ? 0.95 : mini.teaShake > 95 ? 0.55 : mini.teaShake / 100;
    const res = gradeTeaOrder(state, mini.teaOrder, mini.teaMade, shakeQ);
    if (res.error) {
      toast(res.error);
      return true;
    }
    playFever();
    popText('🧋 ' + '★'.repeat(res.stars) + ' +' + fmtCityShort(res.total), 'crit');
    mini.teaLastResult =
      '上一杯评分：<strong>' + '★'.repeat(res.stars) + '</strong>（配方命中 ' + res.matches + '/5' + (res.shakeSweet ? ' · 摇晃火候完美!' : '') + '）入账 <strong>+' + fmtCity(res.total) + '</strong>！';
    mini.teaOrder = generateTeaOrder();
    mini.teaMade = { topping: null, base: null, milk: null, sugar: '半糖', ice: '少冰' };
    mini.teaShake = 0;
    save();
    wallet();
    openPanel('tea');
    return true;
  }

  // Multi-Stage Fishing
  if (a === 'fish-start-cast') {
    mini.fishPhase = 'casting';
    mini.fishCastStart = performance.now();
    openPanel('fishing');
    return true;
  }
  if (a === 'fish-release-cast') {
    const p = 0.5 - 0.5 * Math.cos(((performance.now() - mini.fishCastStart) / 1400) * Math.PI * 2);
    mini.fishCastPower = clamp(p, 0.08, 1);
    mini.fishPhase = 'waiting';
    mini.fishWaitEnd = performance.now() + 1400 + Math.random() * 2000;
    tone(480, 0.14, 'sine', 0.04, 0.65);
    openPanel('fishing');
    return true;
  }
  if (a === 'fish-early') {
    mini.fishPhase = 'idle';
    toast('提前收回了鱼线');
    openPanel('fishing');
    return true;
  }
  if (a === 'fish-hook') {
    if (mini.fishPhase !== 'bite') return true;
    mini.fishTarget = rollFish(mini.fishCastPower);
    mini.fishPhase = 'reeling';
    mini.fishPos = 50;
    mini.fishVel = (Math.random() > 0.5 ? 1 : -1) * 24;
    mini.fishBar = 50;
    mini.fishProg = 26;
    mini.fishTension = 12;
    mini.fishHolding = false;
    tone(880, 0.16, 'triangle', 0.05);
    openPanel('fishing');
    return true;
  }
  if (a === 'fish-keep-bag' || a === 'fish-keep-tank') {
    const toTank = a === 'fish-keep-tank';
    const f = mini.fishTarget;
    recordCatch(state, f, toTank);
    mini.fishPhase = 'idle';
    mini.fishTarget = null;
    playCoin();
    save();
    wallet();
    toast(toTank ? '🐠 「' + f.name + '」已放进我家 3D 水族箱里游动啦！' : '🎒 「' + f.name + '」已收进鱼篓，可去露天集市卖高价！');
    openPanel('fishing');
    return true;
  }

  // Bank
  if (a.startsWith('bank-')) {
    const cash = cityCoins(state);
    let ok = false;
    if (a === 'bank-dep-5') ok = bankDeposit(state, 5);
    else if (a === 'bank-dep-20') ok = bankDeposit(state, 20);
    else if (a === 'bank-dep-all') ok = bankDeposit(state, cash);
    else if (a === 'bank-wit-10') ok = bankWithdraw(state, 10);
    else if (a === 'bank-wit-all') ok = bankWithdraw(state, state.city.bank.deposit);
    else if (a === 'bank-borrow-20') ok = bankBorrow(state, 20);
    else if (a === 'bank-borrow-50') ok = bankBorrow(state, 50);
    else if (a === 'bank-repay-all') ok = bankRepay(state, state.city.bank.loan);
    if (ok) {
      playCoin();
      save();
      wallet();
      openPanel('bank');
    }
    return true;
  }

  // Hospital
  if (a.startsWith('hosp-')) {
    const svc = useHospital(state, a.slice(5));
    if (svc) {
      playCoin();
      toast('🏥 已完成「' + svc.name + '」');
      save();
      wallet();
      openPanel('hospital');
    }
    return true;
  }

  // Houses, Furniture & Home Actions
  if (a.startsWith('buy-house-')) {
    const res = buyHouse(state, a.slice(10));
    if (res) {
      playFever();
      world?.celebrate(0x4ade80, 32);
      toast('🏡 恭喜置业「' + res.house.name + '」！现在可以走进你的 3D 新家装潢家具了！');
      save();
      wallet();
      openPanel('realty');
    }
    return true;
  }
  if (a.startsWith('buy-furn-')) {
    const f = buyFurniture(state, a.slice(9));
    if (f) {
      playFever();
      toast('🛋️ 已购入「' + f.name + '」，已实时摆进你的 3D 房间！');
      if (state.cityMode === 'home') world?.switch(state, 'home');
      save();
      wallet();
      openPanel('homeShop');
    }
    return true;
  }
  if (a.startsWith('home-act-')) {
    const res = homeAction(state, a.slice(9));
    if (res?.error) {
      toast(res.error);
      return true;
    }
    if (res) {
      playCoin();
      toast('🏠 ' + res.text);
      if (res.pay) popText('💻 +' + fmtCityShort(res.pay), 'crit');
      save();
      wallet();
      if (state.cityMode === 'home') openPanel(a.includes('pc') ? 'homeDesk' : 'homeBed');
      else openPanel('realty');
    }
    return true;
  }

  // PC Building Simulator & Hardware Store
  if (a.startsWith('pc-tab-')) {
    mini.pcShopSlot = a.slice(7);
    openPanel('pcshop-buy');
    return true;
  }
  if (a.startsWith('pc-buy-')) {
    if (a === 'pc-buy-starter') {
      const kit = ['case_micro', 'mb_h610', 'cpu_i5', 'cool_stock', 'ram_16', 'ssd_512', 'gpu_4060', 'psu_550'];
      const total = kit.reduce((s, id) => s + PC_PART_MAP[id].price, 0);
      if (cityCoins(state) < total) {
        toast('城市币不足 ¥' + total.toFixed(2));
        return true;
      }
      kit.forEach((id) => buyPcPart(state, id));
      playFever();
      toast('📦 已购齐一整套兼容入门硬件！切回「装机模拟器工作台」开始动手装机吧！');
      save();
      wallet();
      openPanel('pcshop');
      return true;
    }
    const p = buyPcPart(state, a.slice(7));
    if (p) {
      playCoin();
      toast('🧩 已购入「' + p.name + '」，已放入装机库存！');
      save();
      wallet();
      openPanel('pcshop-buy');
    }
    return true;
  }
  if (a.startsWith('pc-inst-')) {
    const res = installPcPart(state, a.slice(8));
    if (res?.error) {
      toast('⚠️ ' + res.error);
      return true;
    }
    if (res) {
      tone(660, 0.1, 'triangle', 0.04);
      mini.pcLastDiag = '🔩 已将「' + res.installed.name + '」安装到位！';
      if (state.cityMode === 'home') world?.switch(state, 'home');
      save();
      openPanel('pcshop');
    }
    return true;
  }
  if (a.startsWith('pc-rem-')) {
    const slot = a.slice(7);
    if (!removePcPart(state, slot)) {
      toast(slot === 'cpu' ? '请先拆下散热器，再拆 CPU！' : '请先拧开玻璃侧板！');
      return true;
    }
    tone(360, 0.09, 'sine', 0.035);
    mini.pcLastDiag = '已拆下硬件并退回库存。';
    save();
    openPanel('pcshop');
    return true;
  }
  if (a === 'pc-paste') {
    state.city.myPc.thermalPaste = true;
    tone(740, 0.12, 'sine', 0.04);
    mini.pcLastDiag = '🧴 已在 CPU 顶盖均匀涂抹九点式导热硅脂！现在可以安装散热器了。';
    save();
    openPanel('pcshop');
    return true;
  }
  if (a.startsWith('pc-cable-')) {
    const ck = a.slice(9);
    state.city.myPc.cables[ck] = !state.city.myPc.cables[ck];
    state.city.myPc.booted = false;
    tone(state.city.myPc.cables[ck] ? 780 : 320, 0.08, 'triangle', 0.035);
    save();
    openPanel('pcshop');
    return true;
  }
  if (a === 'pc-toggle-side') {
    state.city.myPc.sideOpen = !state.city.myPc.sideOpen;
    tone(520, 0.08, 'triangle', 0.035);
    save();
    openPanel('pcshop');
    return true;
  }
  if (a === 'pc-power') {
    const ev = evaluatePc(state.city.myPc);
    if (!ev.ok) {
      tone(160, 0.28, 'sawtooth', 0.05, 0.7);
      state.city.myPc.booted = false;
      mini.pcLastDiag = '❌ <strong>BIOS 开机自检 (POST) 失败：</strong><br>• ' + ev.issues.join('<br>• ');
    } else {
      playFever();
      state.city.myPc.booted = true;
      state.city.myPc.score = ev.score;
      state.city.myPc.temp = ev.temp;
      mini.pcLastDiag =
        '✅ <strong>滴——开机点亮成功！进入蛙蛙 OS！</strong><br>🏆 3DMark 跑分：<strong>' + fmt(ev.score) + ' 分</strong> · 满载温度 <strong>' + ev.temp + '°C</strong> · 功耗 ' + ev.watts + 'W/' + ev.psuWatts + 'W' +
        (ev.warnings.length ? '<br>⚠️ ' + ev.warnings.join('；') : '<br>✨ 走线与散热完美！回家摆在书桌上即可畅玩 3A / 接 AI 渲染单，或在「客户装机单」交付赚大钱！');
      if (state.cityMode === 'home') world?.switch(state, 'home');
    }
    save();
    openPanel('pcshop');
    return true;
  }
  if (a.startsWith('pc-order-')) {
    const res = completePcOrder(state, +a.slice(9));
    if (res?.error) {
      toast('⚠️ ' + res.error);
      return true;
    }
    if (res) {
      playFever();
      popText('🖥️ 装机交付 +' + fmtCityShort(res.total), 'crit');
      toast('🎉 成功交付「' + res.title + '」！硬件报销 ' + fmtCityShort(res.hardware) + ' + 工费 ' + fmtCityShort(res.labor) + '！');
      mini.pcLastDiag = null;
      save();
      wallet();
      openPanel('pcshop-orders');
    }
    return true;
  }

  // Market
  if (a === 'market-sell-fish') {
    const total = sellAllFish(state);
    if (total > 0) {
      playCoin();
      popText('🐟 卖鱼 +' + fmtCityShort(total), 'gold');
      toast('🐟 全部鲜鱼已售出，入账 +' + fmtCity(total) + '！');
      save();
      wallet();
      openPanel('market');
    }
    return true;
  }
  if (a.startsWith('city-food-')) {
    const item = buyMarketFood(state, a.slice(10));
    if (item) {
      playCoin();
      toast('🍢 品尝了「' + item.name + '」，真香！');
      save();
      wallet();
      openPanel(a === 'city-food-boba' ? 'tea-buy' : 'market');
    }
    return true;
  }

  // Swimming Pool Rhythm Game
  if (a === 'swim-start') {
    mini.swimActive = true;
    mini.swimDist = 0;
    mini.swimNextHand = 'L';
    mini.swimStrokes = 0;
    mini.swimNeedBreath = false;
    mini.swimBreaths = 0;
    openPanel('pool');
    return true;
  }
  if (a === 'swim-L' || a === 'swim-R') {
    const hand = a.slice(5);
    if (hand === mini.swimNextHand && !mini.swimNeedBreath) {
      mini.swimDist += 5;
      mini.swimStrokes++;
      mini.swimNextHand = hand === 'L' ? 'R' : 'L';
      if (mini.swimStrokes % 3 === 0 && mini.swimDist < 50) mini.swimNeedBreath = true;
      tone(hand === 'L' ? 520 : 620, 0.09, 'sine', 0.04);
      if (mini.swimDist >= 50) {
        mini.swimActive = false;
        const res = finishSwim(state, mini.swimStrokes, mini.swimBreaths);
        playFever();
        popText('🏊 畅游完赛 +' + fmtCityShort(res.prize), 'crit');
        toast('🏊 50 米畅游完赛！奖金 +' + fmtCity(res.prize) + '，心情 +' + res.mood + '，健康 +' + res.health + '！');
        save();
        wallet();
      }
      openPanel('pool');
    }
    return true;
  }
  if (a === 'swim-breath') {
    if (mini.swimNeedBreath) {
      mini.swimNeedBreath = false;
      mini.swimBreaths++;
      mini.swimDist = Math.min(50, mini.swimDist + 3);
      tone(820, 0.14, 'triangle', 0.045);
      openPanel('pool');
    }
    return true;
  }

  // Amusement Park (Ferris Wheel, Claw Machine, Balloon Pop)
  if (a === 'amuse-ferris') {
    if (rideFerrisWheel(state)) {
      playFever();
      toast('🎡 乘坐星光摩天轮俯瞰海湾夜景，心情 +45、体力 +10！');
      save();
      wallet();
      openPanel('amusement');
    }
    return true;
  }
  if (a === 'claw-left' || a === 'claw-right') {
    mini.clawX = clamp(mini.clawX + (a === 'claw-left' ? -9 : 9), 10, 90);
    tone(460, 0.06, 'sine', 0.03);
    openPanel('amusement-claw');
    return true;
  }
  if (a === 'claw-drop') {
    if (cityCoins(state) < 1.0) return true;
    // Deduct ¥1.00 coin play fee via buyMarketFood? No, direct spend:
    state.gold = Math.max(0, state.gold - CITY_RATE);
    // Check closest plushie horizontally!
    const hit = mini.clawTargets.find((t) => Math.abs(t.x - mini.clawX) <= 8);
    if (hit) {
      const res = claimClawPrize(state, hit.id);
      playFever();
      mini.clawMsg = res.isNew
        ? '🎉 精准抓中限定玩偶【' + hit.name + '】！已加入你的玩偶收藏！'
        : '🎉 抓中了【' + hit.name + '】（重复收藏已自动兑现 +' + fmtCity(res.dupPay) + '）！';
      // Respawn plushies with fresh positions
      mini.clawTargets = [...PLUSHIES].sort(() => Math.random() - 0.5).slice(0, 5).map((p, idx) => ({ ...p, x: 14 + idx * 18 }));
    } else {
      tone(220, 0.2, 'sawtooth', 0.04, 0.7);
      mini.clawMsg = '💦 差一点就抓到了！把爪子对准玩偶正上方再下爪吧！';
    }
    save();
    wallet();
    openPanel('amusement-claw');
    return true;
  }
  if (a === 'balloon-start') {
    const cols = ['#ef4444', '#f59e0b', '#10b981', '#38bdf8', '#c084fc', '#f472b6'];
    mini.balloonActive = true;
    mini.balloonHits = 0;
    mini.balloonLeft = 15;
    mini.balloonGrid = Array.from({ length: 12 }, () => (Math.random() < 0.65 ? cols[Math.floor(Math.random() * cols.length)] : null));
    openPanel('amusement-balloon');
    return true;
  }
  if (a.startsWith('balloon-pop-')) {
    const idx = +a.slice(12);
    if (mini.balloonActive && mini.balloonGrid[idx]) {
      mini.balloonGrid[idx] = null;
      mini.balloonHits++;
      tone(680 + (mini.balloonHits % 6) * 70, 0.08, 'triangle', 0.045);
      // Spawn a new balloon in another empty slot so it stays exciting!
      const cols = ['#ef4444', '#f59e0b', '#10b981', '#38bdf8', '#c084fc', '#f472b6'];
      const empties = mini.balloonGrid.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      if (empties.length) {
        const pick = empties[Math.floor(Math.random() * empties.length)];
        mini.balloonGrid[pick] = cols[Math.floor(Math.random() * cols.length)];
      }
      openPanel('amusement-balloon');
    }
    return true;
  }

  return false;
}

// Live 60fps / 120ms animation loop for active City mini-games (Fishing, Brick Calibration, Balloon Timer, Delivery Countdown)
export function tickCityMiniGames(dt, now, ctx) {
  const { screen, modalOpen, state, openPanel, toast, playFever, tone, save, wallet } = ctx;

  // Update active Delivery timer text in-place
  if (modalOpen && screen === 'delivery' && state.city?.delivery) {
    const el = document.getElementById('liveDelStatus');
    const d = state.city.delivery;
    if (el) {
      el.textContent = d.picked
        ? '✅ 已取餐！快按金色地面指引送到「' + d.dropoffName + '」· 剩余 ' + Math.ceil(d.left) + ' 秒'
        : '📦 第 1 步：请亲自跑到「' + d.pickupName + '」取餐！· 剩余 ' + Math.ceil(d.left) + ' 秒';
    }
  }

  // Brick Wall Calibration needle
  if (modalOpen && screen === 'brickWall') {
    const bn = document.getElementById('brickNeedle');
    if (bn) {
      const pos = 0.5 - 0.5 * Math.cos(((now - mini.brickStart) / 1280) * Math.PI * 2);
      bn.style.left = Math.round(pos * 100) + '%';
    }
  }

  // Fishing multi-stage animations & physics!
  if (modalOpen && screen === 'fishing') {
    if (mini.fishPhase === 'casting') {
      const cn = document.getElementById('fishCastNeedle');
      if (cn) {
        const p = 0.5 - 0.5 * Math.cos(((now - mini.fishCastStart) / 1400) * Math.PI * 2);
        cn.style.left = Math.round(p * 100) + '%';
      }
    } else if (mini.fishPhase === 'waiting' && now >= mini.fishWaitEnd) {
      mini.fishPhase = 'bite';
      mini.fishBiteEnd = now + 2400;
      tone(980, 0.16, 'triangle', 0.05);
      openPanel('fishing');
    } else if (mini.fishPhase === 'bite' && now >= mini.fishBiteEnd) {
      mini.fishPhase = 'escaped';
      mini.fishMsg = '反应慢了一步，大鱼咬完饵溜走了！再试一次！';
      openPanel('fishing');
    } else if (mini.fishPhase === 'reeling') {
      // Fish erratic swimming
      if (Math.random() < dt * 2.4) mini.fishVel = (Math.random() - 0.5) * 62;
      mini.fishPos = clamp(mini.fishPos + mini.fishVel * dt, 8, 92);
      if (mini.fishPos <= 9 || mini.fishPos >= 91) mini.fishVel *= -1;

      // Player capture bar moves right when holding reel, drifts left when releasing!
      mini.fishBar = clamp(mini.fishBar + (mini.fishHolding ? 46 : -38) * dt, 14, 86);
      const inside = Math.abs(mini.fishPos - mini.fishBar) <= 15.5;
      mini.fishProg = clamp(mini.fishProg + (inside ? 26 : -14) * dt, 0, 100);
      mini.fishTension = clamp(mini.fishTension + (mini.fishHolding ? (inside ? 16 : 30) : -28) * dt, 0, 100);

      const fz = document.getElementById('fishZone');
      const fd = document.getElementById('fishDot');
      const fp = document.getElementById('fishProgBar');
      const ft = document.getElementById('fishTensBar');
      if (fz) fz.style.left = (mini.fishBar - 14) + '%';
      if (fd) fd.style.left = mini.fishPos + '%';
      if (fp) fp.style.width = mini.fishProg + '%';
      if (ft) ft.style.width = mini.fishTension + '%';

      if (mini.fishTension >= 100) {
        mini.fishPhase = 'escaped';
        mini.fishHolding = false;
        mini.fishMsg = '鱼线张力爆表断线啦！张力太高时记得松手泄力！';
        tone(180, 0.22, 'sawtooth', 0.045, 0.6);
        openPanel('fishing');
      } else if (mini.fishProg <= 0) {
        mini.fishPhase = 'escaped';
        mini.fishHolding = false;
        mini.fishMsg = '大鱼挣脱鱼钩游走了，紧盯鱼影再战一竿！';
        openPanel('fishing');
      } else if (mini.fishProg >= 100) {
        mini.fishPhase = 'caught';
        mini.fishHolding = false;
        playFever();
        openPanel('fishing');
      }
    }
  }

  // Balloon Pop 15s countdown
  if (mini.balloonActive && modalOpen && screen === 'amusement-balloon') {
    mini.balloonLeft = Math.max(0, mini.balloonLeft - dt);
    if (mini.balloonLeft <= 0) {
      mini.balloonActive = false;
      const res = finishBalloonGame(state, mini.balloonHits);
      playFever();
      save();
      wallet();
      toast('🎈 嘉年华打气球结束！命中 ' + res.hits + ' 个，获得 ' + fmtCity(res.pay) + ' 与 ' + res.tickets + ' 游乐券！');
      openPanel('amusement-balloon');
    }
  }
}

export function onCitySiteUse(siteId, ctx) {
  const { state, openPanel, toast, playCoin, world, save, wallet, guideUI } = ctx;
  if (siteId === 'brickPile') {
    const res = pickupBrickStack(state);
    if (!res.ok) {
      toast(res.reason === 'already' ? '手里已经抱着红砖了！快搬到右侧「工地砌墙区」砌墙！' : '体力不足，先去吃点东西或回家睡觉！');
      if (res.reason === 'already') world?.setGuide('brickWall');
      return true;
    }
    playCoin();
    world?.setGuide('brickWall');
    save();
    guideUI();
    toast('🧱 已抱起一摞 3D 红砖！亲自搬到右侧「工地砌墙区」抹灰砌墙领工资！');
    return true;
  }
  if (siteId === 'brickWall') {
    mini.brickScores = [];
    mini.brickStart = performance.now();
    openPanel('brickWall');
    return true;
  }
  if (siteId === 'homeExit') {
    handleCityAction('city-exit-home', ctx);
    return true;
  }
  if (isCityPanel(siteId)) {
    if (siteId === 'fishing' && mini.fishPhase !== 'reeling') mini.fishPhase = 'idle';
    openPanel(siteId);
    return true;
  }
  return false;
}
