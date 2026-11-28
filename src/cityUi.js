import {
  RAIL_LEVEL,
  RAIL_COST,
  CITY_RATE,
  ENTERABLE_INTERIORS,
  enterInterior,
  exitInterior,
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
import { getThumb } from './thumbnails.js?v=4';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const mini = {
  // Physical 3D Boba Cafe counter progression (0=prep -> 1=brew -> 2=shake -> 3=serve)
  teaOrder: null,
  teaMade: { topping: null, base: null, milk: null, sugar: '半糖', ice: '少冰' },
  teaShake: 0,
  teaStep: 0,
  teaLastResult: null,
  // Brick Wall Masonry Alignment
  brickScores: [],
  brickStart: 0,
  // Real 3D Pier Multi-Stage Fishing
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
  // PC Simulator
  pcShopSlot: 'case',
  pcLastDiag: null,
  // Arcade Claw Machine
  clawX: 50,
  clawPhase: 'ready',
  clawTargets: [],
  clawMsg: '',
  // Arcade Balloon Pop
  balloonActive: false,
  balloonHits: 0,
  balloonLeft: 0,
  balloonGrid: [],
};

const btn = (action, label, cls = 'secondary', disabled = false) =>
  '<button class="' + cls + '" data-action="' + action + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';

const t3d = (id, cls = '') => {
  const src = getThumb(id) || getThumb('misc-gold');
  return '<img class="thumb3d ' + cls + '" src="' + src + '" alt="">';
};

const cardRow = (thumbId, title, desc, ctrl = '', extra = '', thumbCls = '') =>
  '<div class="row ' + extra + '">' + t3d(thumbId, thumbCls) + '<div class="data"><b>' + title + '</b><small>' + desc + '</small></div>' + ctrl + '</div>';

function deliveryBannerHtml(state, currentSite) {
  const d = state.city?.delivery;
  if (!d) return '';
  if (!d.picked && d.pickup === currentSite) {
    return (
      '<div class="cityBanner hot">' +
      '<strong>外卖取餐点已到达 · ' + d.title + '</strong>' +
      '<small>取餐后顺着地面金色路线骑车送往「' + d.dropoffName + '」（剩余 ' + Math.ceil(d.left) + '秒）</small>' +
      '<div class="dialogControls">' + btn('city-del-pickup', '立即取餐出发', 'primary warm') + '</div>' +
      '</div>'
    );
  }
  if (d.picked && d.dropoff === currentSite) {
    return (
      '<div class="cityBanner hot">' +
      '<strong>外卖已送达目的地 · ' + d.title + '</strong>' +
      '<small>交餐领取基础配送费 ' + fmtCity(d.pay) + ' 与准时小费</small>' +
      '<div class="dialogControls">' + btn('city-del-finish', '交付外卖并结算', 'primary warm') + '</div>' +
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
    'teaPrep',
    'teaBrew',
    'teaShake',
    'teaServe',
    'teaTable',
    'market',
    'brickWall',
    'fishing',
    'bankAtm',
    'bankCounter',
    'bankVault',
    'hospPod',
    'hospBed',
    'hospPharm',
    'realty',
    'homeShop',
    'homeBed',
    'homeDesk',
    'pcBench',
    'pcShelf',
    'pcClient',
    'pool',
    'amusement',
    'arcClaw',
    'arcBalloon',
    'arcPrize',
    'city-guide',
  ].includes(k);
}

// Doors on exterior city street that lead directly into real 3D building interiors!
export const BUILDING_DOORS = {
  tea: 'tea',
  pcshop: 'pcshop',
  bank: 'bank',
  hospital: 'hospital',
  arcade: 'arcade',
};

export const INTERIOR_EXITS = {
  home: { x: 0, z: -64, yaw: 0 },
  tea: { x: -34, z: 22, yaw: 0 },
  pcshop: { x: 44, z: -22, yaw: 0 },
  bank: { x: -56, z: -8, yaw: 0 },
  hospital: { x: -56, z: -50, yaw: 0 },
  arcade: { x: -82, z: 4, yaw: 0 },
};

export function renderCityPanel(k, state, dialog) {
  const c = state.city;
  const cash = cityCoins(state);
  const lv = level(state);

  // 1. North HSR Construction & Boarding
  if (k === 'rail') {
    const rs = railStatus(state, lv);
    const pctNum = Math.round(rs.pct * 100);
    dialog(
      rs.built ? '蛙境高铁北站 · 直达蛙境大都会' : '建设北行城市高铁专线',
      '地图北端交通枢纽 / HIGH-SPEED RAIL',
      cardRow(
        'city-train',
        '蛙境矿业 ⇄ 蛙境大都会 复兴号专线',
        '开通门槛：等级 ≥ ' + RAIL_LEVEL + '（当前 Lv.' + lv + (rs.lvOk ? ' · 已达标' : ' · 未达标') + '），累计出资 1.00 亿金币。<div class="miniProg" style="margin-top:6px;height:9px"><i style="width:' + pctNum + '%"></i></div><small>筹资进度：' + fmt(rs.funded) + ' / ' + fmt(RAIL_COST) + ' 金币（' + pctNum + '%）</small>',
        '',
        'ready',
        'gold',
      ) +
      '<div class="notice warm">' +
        '<strong>双向自动货币换算规则：</strong><br>' +
        '• 原有矿石、精炼锭、营地设施、四大奇观与挂机产出全部保留。<br>' +
        '• 随身金钱按 <strong>100 万金币 : 1 城市币</strong> 自动换算（当前 ' + fmt(state.gold) + ' 金币 ⇄ ' + fmtCity(cash) + '），返回营地时按同比例自动换回。' +
      '</div>' +
      (rs.built
        ? '<div class="dialogControls">' +
            btn('city-board', '检票乘高铁前往蛙境大都会', 'primary warm') +
            btn('tp-rail', '传送至北站站台', 'secondary') +
          '</div>'
        : '<div class="dialogControls">' +
            btn('rail-fund-10m', '出资 1,000 万金币', 'primary', !rs.canFund || state.gold < 10_000_000) +
            btn('rail-fund-all', '投入可用金币 (' + fmt(Math.min(rs.remain, state.gold)) + ')', 'primary warm', !rs.canFund) +
          '</div>'),
    );
    return true;
  }

  // 2. City HSR Return Terminal
  if (k === 'station') {
    dialog(
      '大都会高铁总站',
      '往返矿业营地 / CITY TERMINAL',
      cardRow(
        'city-train',
        '返程复兴号 · 直达矿业营地',
        '当前随身资产 ' + fmtCity(cash) + '，返程后自动按 1:100万 换回 ' + fmt(state.gold) + ' 金币。银行存款、房产、家具与主机全部保留。',
        btn('city-return', '乘高铁返营', 'primary warm'),
        'ready',
        'gold',
      ) +
      '<div class="stats">' +
        '<div><small>随身城市币</small><b class="gold">' + fmtCityShort(cash) + '</b></div>' +
        '<div><small>银行生息存款</small><b class="teal">' + fmtCityShort(c.bank.deposit) + '</b></div>' +
        '<div><small>名下房产</small><b class="purple">' + (c.house ? HOUSES[c.house].name : '未购房') + '</b></div>' +
      '</div>',
    );
    return true;
  }

  // 3. City Directory & Mobility
  if (k === 'city-guide') {
    dialog(
      '蛙境大都会 · 城市速览与导航',
      '240m 开放都市 · 6 座可进入 3D 建筑内景',
      '<div class="stats">' +
        '<div><small>随身城市币</small><b class="gold">' + fmtCityShort(cash) + '</b></div>' +
        '<div><small>鱼篓 / 玩偶</small><b class="teal">' + c.fish.length + ' 鱼 · ' + c.plushies.length + '/6 偶</b></div>' +
        '<div><small>已装主机</small><b class="purple">' + c.stats.pcsBuilt + ' 台</b></div>' +
      '</div>' +
      cardRow(
        'city-scooter',
        '城市电动小电驴（极速代步）',
        '大都会面积广阔，可随时切换骑行 3D 电动小电驴穿梭五大城区街道！',
        btn('city-toggle-scooter', '上车/下车', 'primary warm'),
      ) +
      '<div class="dialogControls" style="margin-bottom:10px">' +
        btn('city-use-medkit', '使用急救包 (' + c.medkits + ')', 'secondary', c.medkits <= 0) +
        btn('city-use-drink', '喝能量饮 (' + c.drinks + ')', 'secondary', c.drinks <= 0) +
        (c.house ? btn('city-enter-home', '走进我的3D新家', 'primary') : btn('tp-realty', '前往星湾花园看房', 'primary')) +
      '</div>' +
      '<div class="smallhead">快速导航至城市地标</div>' +
      '<div class="dialogControls">' +
        btn('tp-delivery', '外卖驿站') +
        btn('tp-tea', '奶茶店(内景)') +
        btn('tp-brickPile', '建筑工地') +
        btn('tp-fishing', '海滨钓台') +
        btn('tp-bank', '银行(内景)') +
        btn('tp-hospital', '医院(内景)') +
        btn('tp-pcshop', '装机城(内景)') +
        btn('tp-market', '露天集市') +
        btn('tp-pool', '奥林匹克泳池') +
        btn('tp-amusement', '3D摩天轮') +
        btn('tp-arcade', '电玩城(内景)') +
        btn('tp-station', '返营高铁站', 'primary warm') +
      '</div>',
    );
    return true;
  }

  // 4. Food Delivery Hub
  if (k === 'delivery') {
    const d = c.delivery;
    dialog(
      '极速外卖驿站 · 3D 骑行配送',
      '实景骑电驴穿梭大都会 / DELIVERY HUB',
      (d
        ? '<div class="cityBanner hot">' +
            '<strong>当前配送：' + d.title + '</strong>' +
            '<small id="liveDelStatus">' +
              (d.picked
                ? '已取餐！骑车顺金色地面路线送往「' + d.dropoffName + '」· 剩余 ' + Math.ceil(d.left) + ' 秒'
                : '第 1 步：先骑车前往「' + d.pickupName + '」取餐 · 剩余 ' + Math.ceil(d.left) + ' 秒') +
            '</small>' +
            '<div class="dialogControls">' +
              btn('city-guide-del', '锁定地面导航', 'primary warm') +
              btn('city-del-cancel', '取消本单', 'secondary') +
            '</div>' +
          '</div>'
        : '<p class="intro">接单后将自动跨上 <strong>3D 黄色外卖小电驴</strong>，在大都会街道亲自跑去商家取餐再送至顾客处交餐！</p>') +
      DELIVERY_TIERS.map((t, i) =>
        cardRow(
          'city-scooter',
          t.name + ' <span class="pill">' + fmtCityShort(t.pay) + ' + 小费' + fmtCityShort(t.tip) + '</span>',
          t.desc + '<br>路线：' + t.pickupName + ' → ' + t.dropoffName + ' · 限时 ' + t.seconds + '秒 · 耗体力 ' + t.energy,
          btn('city-del-start-' + i, d ? '配送中' : '骑车接单', !d ? 'primary warm' : 'secondary', Boolean(d)),
          !d ? 'ready' : '',
        ),
      ).join(''),
    );
    return true;
  }

  // 5. Construction Masonry Alignment (Step 2 after carrying real 3D bricks across the construction yard!)
  if (k === 'brickWall') {
    if (!c.brick.carrying) {
      dialog(
        '都会工地砌墙区',
        '3D 实体搬砖步骤 1/2 / CONSTRUCTION YARD',
        cardRow(
          'city-bricks',
          '请先去左侧红砖垛抱起 3D 红砖',
          '走过工地把红砖扛到这里后，即可开始 3 块砖的水平校准抹灰，面前的 3D 砖墙会随你完工逐排长高！',
          btn('city-guide-brick', '指引去红砖垛', 'primary warm'),
          'ready',
        ) +
        '<div class="notice">累计完工 <strong>' + c.brick.laid + '</strong> 组 · 当前完美连击 <strong>×' + c.brick.streak + '</strong></div>',
      );
      return true;
    }
    const doneCount = mini.brickScores.length;
    dialog(
      '工地砌墙校准 · 第 ' + (doneCount + 1) + '/3 块砖',
      '3D 实体搬砖步骤 2/2 / MASONRY CALIBRATION',
      '<div class="cityBanner">' +
        '<strong>已将红砖搬到墙边！对准金色水平中心区，抹灰砌稳 3 块砖，面前的 3D 砖墙将立刻增高一层！</strong>' +
        '<small>完美连击 ×' + c.brick.streak + ' · 已完成 ' + doneCount + '/3 块</small>' +
      '</div>' +
      '<div class="brickWallVisual">' +
        [0, 1, 2]
          .map((i) => {
            const sc = mini.brickScores[i];
            const cls = sc === undefined ? '' : sc >= 0.78 ? 'perf' : sc >= 0.48 ? 'good' : 'miss';
            return '<span class="laidBrick ' + cls + '">' + (sc === undefined ? '待砌' : sc >= 0.78 ? '完美' : sc >= 0.48 ? '平整' : '略歪') + '</span>';
          })
          .join('') +
      '</div>' +
      '<div class="heatBar" style="height:24px"><i id="brickNeedle"></i></div>' +
      '<div class="dialogControls">' +
        btn('city-brick-hit', '抹灰落下第 ' + (doneCount + 1) + ' 块砖', 'primary warm') +
      '</div>',
    );
    return true;
  }

  // 6. PHYSICAL 3D BOBA CAFE STATIONS (Walk along the 3D bar counter step by step!)
  if (k === 'teaPrep' || k === 'teaBrew' || k === 'teaShake' || k === 'teaServe' || k === 'teaTable') {
    if (!mini.teaOrder) mini.teaOrder = generateTeaOrder();
    const ord = mini.teaOrder;
    const made = mini.teaMade;
    const slip =
      '<div class="teaSlip">' +
        '<div class="teaSlipHead"><strong>顾客点单：' + ord.customer + '</strong><small>请在 3D 店内依次走完：1号备料台 → 2号萃茶机 → 3号摇茶机 → 4号出杯收银台！</small></div>' +
        '<div class="teaReqTags">' +
          '<span>小料：<b>' + ord.topping + '</b></span>' +
          '<span>茶底：<b>' + ord.base + '</b></span>' +
          '<span>奶底：<b>' + ord.milk + '</b></span>' +
          '<span>甜度：<b>' + ord.sugar + '</b></span>' +
          '<span>冰度：<b>' + ord.ice + '</b></span>' +
        '</div>' +
      '</div>';

    if (k === 'teaTable') {
      dialog(
        '靠窗堂食卡座',
        '啵啵奶茶店内景 / CAFE SEATING',
        cardRow(
          'food-boba',
          '招牌黑糖波霸奶茶 · ' + fmtCityShort(1.0),
          '购买后端起 3D 奶茶杯现场畅饮：心情 +28 · 饱腹 +20 · 体力 +12',
          btn('city-food-boba', '下单品尝 ¥1.00', cash >= 1.0 ? 'primary warm' : 'secondary', cash < 1.0),
          cash >= 1.0 ? 'ready' : '',
        ),
      );
      return true;
    }

    if (k === 'teaPrep') {
      dialog(
        '1号 · 3D 备料加料台',
        '步骤 1/4 · 放入杯底小料 / BOBA PREP',
        deliveryBannerHtml(state, 'tea') +
        slip +
        '<div class="teaStep"><label>选择要舀入杯底的小料（选完请走到右侧「2号萃茶机」）：</label><div class="seg">' +
          TEA_TOPPINGS.map((v, i) => btn('tea-top-' + i, v, made.topping === v ? 'primary warm' : 'secondary')).join('') +
        '</div></div>' +
        (made.topping
          ? '<div class="notice">已加入「<strong>' + made.topping + '</strong>」！请关闭窗口并走到右侧的 <strong>2号 · 萃茶加奶机</strong>！</div>' +
            '<div class="dialogControls">' + btn('tea-walk-brew', '关闭并开启地面指引前往 2号萃茶机', 'primary') + '</div>'
          : ''),
      );
      return true;
    }

    if (k === 'teaBrew') {
      dialog(
        '2号 · 3D 萃茶与加奶机',
        '步骤 2/4 · 萃取茶底与调配甜冰 / BREW STATION',
        slip +
        (!made.topping
          ? '<div class="notice warm">杯底还是空的！请先走到左侧「1号 · 备料加料台」舀入小料。</div>'
          : '<div class="teaStep"><label>选择茶底：</label><div class="seg">' +
              TEA_BASES.map((v, i) => btn('tea-base-' + i, v, made.base === v ? 'primary' : 'secondary')).join('') +
            '</div></div>' +
            '<div class="teaStep"><label>选择奶基底：</label><div class="seg">' +
              TEA_MILKS.map((v, i) => btn('tea-milk-' + i, v, made.milk === v ? 'primary' : 'secondary')).join('') +
            '</div></div>' +
            '<div class="teaStep"><label>甜度与冰度：</label><div class="seg">' +
              TEA_SUGARS.map((v, i) => btn('tea-sugar-' + i, v, made.sugar === v ? 'primary warm' : 'secondary')).join('') +
              TEA_ICES.map((v, i) => btn('tea-ice-' + i, v, made.ice === v ? 'primary' : 'secondary')).join('') +
            '</div></div>' +
            (made.base && made.milk
              ? '<div class="dialogControls">' + btn('tea-walk-shake', '关闭并指引前往 3号雪克摇茶机', 'primary warm') + '</div>'
              : '')),
      );
      return true;
    }

    if (k === 'teaShake') {
      const readyCup = Boolean(made.topping && made.base && made.milk);
      const shakeGood = mini.teaShake >= 70 && mini.teaShake <= 95;
      dialog(
        '3号 · 3D 雪克摇茶机',
        '步骤 3/4 · 控制黄金摇晃火候 / SHAKER',
        slip +
        (!readyCup
          ? '<div class="notice warm">茶饮还没配齐！请先在 1号备料台加小料、2号萃茶机加茶底和奶基底。</div>'
          : '<div class="teaShakeBox">' +
              '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px"><b>摇晃进度（黄金区 70%~95%）</b><b>' + mini.teaShake + '% ' + (shakeGood ? '完美绵密' : mini.teaShake > 95 ? '摇过头了' : '') + '</b></div>' +
              '<div class="shakeBar"><span class="sweetZone"></span><i style="width:' + mini.teaShake + '%"></i></div>' +
              '<div class="dialogControls">' +
                btn('tea-shake', '启动雪克机摇晃 (+16%)', 'primary', mini.teaShake >= 100) +
                btn('tea-walk-serve', '封口端起3D奶茶，送去4号收银台！', 'primary warm', mini.teaShake < 20) +
                btn('tea-reset', '倒掉重做', 'secondary') +
              '</div>' +
            '</div>'),
      );
      return true;
    }

    // teaServe: 4号出杯收银台 (Hand the 3D cup directly to the waiting 3D Customer Frog!)
    const canServe = Boolean(made.topping && made.base && made.milk && mini.teaShake >= 20);
    dialog(
      '4号 · 3D 出杯收银台',
      '步骤 4/4 · 递给顾客奶蛙结算 / PICKUP COUNTER',
      deliveryBannerHtml(state, 'tea') +
      slip +
      (mini.teaLastResult ? '<div class="notice warm" style="margin-bottom:10px">' + mini.teaLastResult + '</div>' : '') +
      cardRow(
        'food-boba',
        canServe ? '已端来调制好的 3D 奶茶！' : '柜台前顾客正在等待他的奶茶',
        canServe
          ? '当前杯内：' + made.topping + ' + ' + made.base + ' + ' + made.milk + '（' + made.sugar + '/' + made.ice + ' · 摇晃 ' + mini.teaShake + '%）'
          : '请从最左侧 1号备料台 开始，依次走过 2号萃茶机、3号摇茶机再端来这里交付！',
        canServe
          ? btn('tea-serve', '递给顾客奶蛙并收款', 'primary warm')
          : btn('tea-walk-prep', '指引前往 1号备料台', 'primary'),
        canServe ? 'ready' : '',
      ),
    );
    return true;
  }

  // 7. REAL 3D COASTAL PIER FISHING (Bottom non-blocking dock — watch the real 3D ocean, rod & bobber!)
  if (k === 'fishing') {
    const ph = mini.fishPhase;
    const f = mini.fishTarget;
    let body = '';
    if (ph === 'idle' || ph === 'escaped') {
      body =
        (ph === 'escaped' ? '<div class="notice warm" style="margin-bottom:8px">' + mini.fishMsg + '</div>' : '') +
        cardRow(
          'city-rod',
          '星湾海滨 3D 实景垂钓（鱼篓 ' + c.fish.length + ' 条）',
          '已装备 3D 鱼竿面向海面！点击蓄力抛竿，3D 浮漂将划出抛物线落入眼前大海！',
          btn('fish-start-cast', '开始蓄力抛竿', 'primary warm'),
          'ready',
        );
    } else if (ph === 'casting') {
      body =
        '<strong>步骤 1/3 · 蓄力抛竿（越靠右投向深水区，大鱼与传说鱼越稀有）</strong>' +
        '<div class="heatBar" style="height:22px;margin:10px 0"><i id="fishCastNeedle"></i></div>' +
        '<div class="dialogControls">' + btn('fish-release-cast', '甩出 3D 鱼竿入海！', 'primary warm') + '</div>';
    } else if (ph === 'waiting') {
      body =
        '<strong>步骤 2/3 · 抛投力度 ' + Math.round(mini.fishCastPower * 100) + '% · 紧盯眼前 3D 海面上的红白浮漂！</strong>' +
        '<p class="intro" style="margin-top:6px">浮漂正在海浪中轻点，等它猛然下沉炸起 3D 水花时立刻提竿！</p>' +
        '<div class="dialogControls">' + btn('fish-early', '提前收竿', 'secondary') + '</div>';
    } else if (ph === 'bite') {
      body =
        '<div class="cityBanner hot" style="margin-bottom:0"><strong>大鱼咬钩！3D 浮漂已猛沉水下，立刻提竿刺鱼！</strong>' +
        '<div class="dialogControls">' + btn('fish-hook', '猛力提竿刺鱼！', 'primary warm') + '</div></div>';
    } else if (ph === 'reeling') {
      body =
        '<strong>步骤 3/3 · 控线遛鱼！按住收线、松开泄力，让绿框套住鱼影直到拉满 100%！</strong>' +
        '<div class="reelTrack">' +
          '<div class="reelZone" id="fishZone" style="left:' + (mini.fishBar - 14) + '%;width:28%"></div>' +
          '<div class="reelFish" id="fishDot" style="left:' + mini.fishPos + '%"><img src="' + (getThumb('fish-' + (f?.id || 'bass')) || getThumb('misc-gold')) + '" alt=""></div>' +
        '</div>' +
        '<div class="reelMeters">' +
          '<div><small>收线进度</small><div class="miniProg" style="height:9px"><i id="fishProgBar" style="width:' + mini.fishProg + '%"></i></div></div>' +
          '<div><small>鱼线张力（满 100% 断线）</small><div class="miniProg" style="height:9px;background:#451a1a"><i id="fishTensBar" style="width:' + mini.fishTension + '%;background:linear-gradient(90deg,#f59e0b,#ef4444)"></i></div></div>' +
        '</div>' +
        '<button id="fishReelBtn" class="primary warm" style="width:100%;min-height:46px;font-size:14.5px">按住收线（松开泄力 · 支持空格键）</button>';
    } else if (ph === 'caught' && f) {
      body = cardRow(
        'fish-' + f.id,
        '3D 渔获上岸 · 【' + f.rarity + '】' + f.name,
        '实测重量：' + f.weight + ' kg · 露天集市鲜鱼收购估价：<strong>' + fmtCity(f.value) + '</strong>',
        '',
        'ready',
        'gold',
      ) +
      '<div class="dialogControls">' +
        btn('fish-keep-bag', '收进鱼篓（去集市售卖）', 'primary warm') +
        (c.furniture.includes('aquarium') && c.aquarium.length < 8
          ? btn('fish-keep-tank', '放进我家 3D 水族箱', 'primary')
          : '') +
      '</div>';
    }
    dialog('星湾海滨 3D 垂钓', '实景海面浮漂互动 / 3D FISHING', body, 'bottomDock');
    return true;
  }

  // 8. 3D BANK INTERIOR STATIONS (ATM / Teller Counter / Vault)
  if (k === 'bankAtm' || k === 'bankCounter' || k === 'bankVault') {
    const b = c.bank;
    dialog(
      k === 'bankAtm' ? '24H 立体 ATM 机' : k === 'bankVault' ? '黄金金库资产展厅' : '蛙行 VIP 金融柜台',
      '蛙行金融中心 3D 大厅 / FROG BANK',
      deliveryBannerHtml(state, 'bank') +
      cardRow(
        'city-bank',
        '随身 ' + fmtCityShort(cash) + ' · 存款 ' + fmtCityShort(b.deposit) + ' · 贷款 ' + fmtCityShort(b.loan),
        '官方固定汇率 100 万金币 ⇄ 1.00 城市币；存款每分钟自动复利生息 +0.8%，回矿业营地也持续结息！',
        '',
        '',
        'gold',
      ) +
      '<h3 class="smallhead">活期生息储蓄</h3>' +
      '<div class="dialogControls">' +
        btn('bank-dep-5', '存入 ¥5', 'primary', cash < 5) +
        btn('bank-dep-20', '存入 ¥20', 'primary', cash < 20) +
        btn('bank-dep-all', '全额存入', 'primary warm', cash < 0.1) +
        btn('bank-wit-10', '取出 ¥10', 'secondary', b.deposit < 10) +
        btn('bank-wit-all', '全部取出', 'secondary', b.deposit < 0.01) +
      '</div>' +
      '<h3 class="smallhead">购房/装机低息贷款（最高 ¥100）</h3>' +
      '<div class="dialogControls">' +
        btn('bank-borrow-20', '贷款 ¥20', 'secondary', b.loan >= 100) +
        btn('bank-borrow-50', '贷款 ¥50', 'secondary', b.loan >= 100) +
        btn('bank-repay-all', '还清贷款 (' + fmtCityShort(b.loan) + ')', 'primary', b.loan <= 0 || cash <= 0) +
      '</div>',
    );
    return true;
  }

  // 9. 3D HOSPITAL INTERIOR STATIONS (Laser Scan Pod / Therapy Bed / Pharmacy)
  if (k === 'hospPod' || k === 'hospBed' || k === 'hospPharm') {
    const n = c.needs;
    const list =
      k === 'hospPod'
        ? HOSPITAL_SERVICES.filter((x) => x.id === 'checkup')
        : k === 'hospBed'
          ? HOSPITAL_SERVICES.filter((x) => x.id === 'spa')
          : HOSPITAL_SERVICES.filter((x) => x.item);
    dialog(
      k === 'hospPod' ? '3D 全息激光体检舱' : k === 'hospBed' ? '深度理疗康复病床' : '中心医院药房窗口',
      '青蛙中心医院 3D 内景 / HOSPITAL',
      deliveryBannerHtml(state, 'hospital') +
      '<div class="stats">' +
        '<div><small>健康值</small><b class="teal">' + Math.round(n.health) + '/100</b></div>' +
        '<div><small>体力值</small><b class="gold">' + Math.round(n.energy) + '/100</b></div>' +
        '<div><small>医疗包</small><b class="purple">急救' + c.medkits + ' · 饮' + c.drinks + '</b></div>' +
      '</div>' +
      list
        .map((svc) =>
          cardRow(
            'hosp-' + svc.id,
            svc.name + ' <span class="pill">' + fmtCityShort(svc.cost) + '</span>',
            svc.desc + (svc.id === 'checkup' ? '（角色将亲自走入 3D 体检舱完成激光扫描！）' : ''),
            btn('hosp-' + svc.id, svc.id === 'checkup' ? '步入 3D 体检舱 ¥2.50' : '办理 ' + fmtCityShort(svc.cost), cash >= svc.cost ? 'primary warm' : 'secondary', cash < svc.cost),
            cash >= svc.cost ? 'ready' : '',
          ),
        )
        .join(''),
    );
    return true;
  }

  // 10. REALTY & 3D HOME FURNITURE (All with 3D model thumbnails!)
  if (k === 'realty' || k === 'homeShop') {
    const isFurn = k === 'homeShop';
    const curHouse = c.house ? HOUSES[c.house] : null;
    dialog(
      isFurn ? '3D 自宅装潢与家具商城' : '星湾花园 · 房产中心与我的家',
      '真实 3D 室内空间与摆放 / REALTY & HOME',
      '<div class="seg">' +
        btn('panel-realty', '房产置业与进家', !isFurn ? 'primary warm' : 'secondary') +
        btn('panel-homeShop', '购买 3D 家具 (' + c.furniture.length + '/' + Object.keys(FURNITURE).length + ')', isFurn ? 'primary' : 'secondary') +
      '</div>' +
      (curHouse
        ? cardRow(
            'house-' + curHouse.id,
            '当前房产：' + curHouse.name,
            '所有家具、钓到的鱼、抓到的玩偶和自组装主机都会真实 3D 摆放在你的房间里！',
            state.cityMode !== 'home'
              ? btn('city-enter-home', '走进我的 3D 新家', 'primary warm')
              : btn('city-exit-home', '走出家门', 'secondary'),
            'ready',
            'gold',
          )
        : '<div class="notice warm">买下你的第一套房产即可走入 3D 室内空间，自由添置家具与自组装电脑！</div>') +
      (!isFurn
        ? Object.values(HOUSES)
            .map((h) => {
              const owned = c.house === h.id;
              const refund = curHouse && !owned ? +(curHouse.price * 0.6).toFixed(2) : 0;
              const net = Math.max(0, +(h.price - refund).toFixed(2));
              return cardRow(
                'house-' + h.id,
                h.name + (owned ? ' <span class="pill done">已入住</span>' : ' <span class="pill">' + fmtCityShort(h.price) + '</span>'),
                h.desc + (refund > 0 ? '<br>旧房折价抵扣 -' + fmtCityShort(refund) + '，实付 ' + fmtCityShort(net) : ''),
                btn('buy-house-' + h.id, owned ? '当前住宅' : '购买 ' + fmtCityShort(net), !owned && cash >= net ? 'primary warm' : 'secondary', owned || cash < net),
                !owned && cash >= net ? 'ready' : '',
              );
            })
            .join('')
        : (!curHouse
            ? '<div class="empty">请先在「房产置业」买下一套房子，再来挑选 3D 家具！</div>'
            : Object.values(FURNITURE)
                .map((f) => {
                  const has = c.furniture.includes(f.id);
                  return cardRow(
                    'furn-' + f.id,
                    f.name + (has ? ' <span class="pill done">已摆放至3D房间</span>' : ' <span class="pill">' + fmtCityShort(f.price) + '</span>'),
                    f.desc,
                    btn('buy-furn-' + f.id, has ? '已拥有' : '购买 ' + fmtCityShort(f.price), !has && cash >= f.price ? 'primary' : 'secondary', has || cash < f.price),
                    !has && cash >= f.price ? 'ready' : '',
                  );
                })
                .join(''))),
    );
    return true;
  }

  // 11. Home Bed & Relax (Triggers real 3D lying-on-bed animation!)
  if (k === 'homeBed') {
    const f = c.furniture;
    dialog(
      '温馨自宅 · 卧室与休闲',
      '实景 3D 居家生活 / HOME RELAX',
      cardRow(
        f.includes('bed2') ? 'furn-bed2' : 'furn-bed1',
        '3D 实景上床休息',
        '角色将亲自躺到 3D 床上休息片刻，醒来恢复大量体力与健康！',
        btn('home-act-sleep', '上床实景躺睡', 'primary warm'),
        'ready',
      ) +
      (f.includes('sofa') ? cardRow('furn-sofa', '奶油绒布转角沙发', '窝在沙发里放松，心情 +25、体力 +22', btn('home-act-sofa', '坐上休息', 'primary')) : '') +
      (f.includes('tv') ? cardRow('furn-tv', '75寸 4K 激光影院电视', '打开家庭影院看场大片，心情 +40', btn('home-act-tv', '看电影', 'primary')) : '') +
      (f.includes('massage') ? cardRow('furn-massage', '太空零重力按摩椅', '开启全身理疗，健康 +40、体力 +50、心情 +30', btn('home-act-massage', '开始按摩', 'primary')) : '') +
      '<div class="dialogControls">' +
        btn('panel-homeShop', '购买更多 3D 家具') +
        btn('city-exit-home', '走出家门') +
      '</div>',
    );
    return true;
  }

  // 12. Home Desk (Use Custom Built 3D PC or open live 3D PC Workbench!)
  if (k === 'homeDesk') {
    const hasDesk = c.furniture.includes('desk');
    const pc = c.myPc;
    dialog(
      '自宅电脑桌 · 3D 定制主机',
      '我的自组装电脑 / HOME PC DESK',
      (!hasDesk
        ? cardRow('furn-desk', '尚未添置人体工学电竞书桌', '买下书桌后，你亲手组装的 3D 主机与 RGB 显示器将直接摆在你家房间里！', btn('panel-homeShop', '去买书桌 ¥6.50', 'primary warm'), 'ready')
        : pc.booted
          ? cardRow(
              'pc-' + (pc.case || 'case_fish'),
              '蛙蛙 OS 已点亮 · 3DMark ' + fmt(pc.score) + ' 分',
              '温度 ' + pc.temp + '°C · 显卡 ' + (PC_PART_MAP[pc.gpu]?.name || '-') + ' · CPU ' + (PC_PART_MAP[pc.cpu]?.name || '-'),
              '',
              'ready',
              'gold',
            ) +
            '<div class="dialogControls">' +
              btn('home-act-pcGame', '畅玩 4K 游戏（大幅回心情）', 'primary') +
              btn('home-act-pcRender', '接远程 3D 渲染/AI 外包（赚城币）', 'primary warm') +
              btn('panel-pcBench', '3D 实景装机台升级硬件', 'secondary') +
            '</div>'
          : cardRow('pc-case_fish', '书桌装机工作台已就绪', '点击下方拉近 3D 特写镜头，亲手在书桌上一步步组装你的电脑！', btn('panel-pcBench', '拉近 3D 机箱开始装机', 'primary warm'), 'ready')),
    );
    return true;
  }

  // 13. LIVE 3D PC BUILDING SIMULATOR (Side-docked panel — watch & spin the REAL 3D PC Case on the bench!)
  if (k === 'pcBench' || k === 'pcShelf' || k === 'pcClient') {
    const pc = c.myPc;
    const ev = evaluatePc(pc);
    const tabBar =
      '<div class="seg">' +
      btn('panel-pcBench', '3D 实景装机台', k === 'pcBench' ? 'primary warm' : 'secondary') +
      btn('panel-pcShelf', '3D 硬件商城 (' + fmtCityShort(cash) + ')', k === 'pcShelf' ? 'primary' : 'secondary') +
      btn('panel-pcClient', '客户装机委托 (' + (c.pcOrders?.length || 0) + ')', k === 'pcClient' ? 'primary' : 'secondary') +
      '</div>';

    if (k === 'pcShelf') {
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
        '极客数码 · 3D 硬件展柜商城',
        '所有配件均配有 3D 实物建模 / HARDWARE STORE',
        deliveryBannerHtml(state, 'pcshop') +
        tabBar +
        '<div class="notice">配单校验：主板与 CPU 必须同接口（<code>LGA1700</code> 配 Intel，<code>AM5</code> 配 AMD），高功耗显卡需配高瓦数电源与水冷。</div>' +
        '<div class="seg" style="margin-top:8px">' +
          slots.map(([id, lbl]) => btn('pc-tab-' + id, lbl, curSlot === id ? 'primary' : 'secondary')).join('') +
        '</div>' +
        PC_PARTS.filter((p) => p.slot === curSlot)
          .map((p) => {
            const ownCnt = c.pcInventory[p.id] || 0;
            return cardRow(
              'pc-' + p.id,
              p.name + ' <span class="pill">' + fmtCityShort(p.price) + '</span>' + (ownCnt ? ' <span class="pill done">库存 ×' + ownCnt + '</span>' : ''),
              p.desc + (p.watts ? ' · ' + (p.slot === 'psu' ? '额定 ' : '功耗 ') + p.watts + 'W' : '') + ' · 性能分 +' + p.perf,
              btn('pc-buy-' + p.id, '购买 ' + fmtCityShort(p.price), cash >= p.price ? 'primary warm' : 'secondary', cash < p.price),
              cash >= p.price ? 'ready' : '',
            );
          })
          .join('') +
        '<div class="dialogControls">' +
          btn('pc-buy-starter', '一键购齐入门兼容套装 (¥37.00)', 'primary', cash < 37) +
        '</div>',
      );
      return true;
    }

    if (k === 'pcClient') {
      dialog(
        '客户装机委托前台',
        '组装并点亮交付赚高额工费 / PC COMMISSIONS',
        deliveryBannerHtml(state, 'pcshop') +
        tabBar +
        '<p class="intro">在 3D 装机台上完成硬件安装、涂抹硅脂、插齐 4 组供电线、拧紧侧板并开机通过 POST 跑分，即可交付客户领取<strong>硬件全额报销 + 高额工费</strong>！</p>' +
        (c.pcOrders || [])
          .map((o, i) =>
            cardRow(
              'pc-case_titan',
              o.title + ' <span class="pill hot">工费 +' + fmtCityShort(o.reward) + '</span>',
              o.desc + '<br>当前工作台主机：' + (pc.booted ? '已点亮 · 跑分 ' + pc.score : '尚未点亮'),
              btn('pc-order-' + i, '交付主机', pc.booted ? 'primary warm' : 'secondary', !pc.booted),
              pc.booted && pc.score >= o.minScore ? 'ready' : '',
            ),
          )
          .join(''),
      );
      return true;
    }

    // SIDE-DOCKED LIVE 3D PC WORKBENCH! (Left side stays clear showing the REAL 3D PC Case!)
    const invEntries = Object.entries(c.pcInventory || {}).filter(([, n]) => n > 0);
    const slotLabels = { case: '机箱', psu: '电源', mobo: '主板', cpu: 'CPU', cooler: '散热', ram: '内存', ssd: '固态', gpu: '显卡' };
    const cableBtns = [
      ['atx24', '24Pin 主板线'],
      ['cpu8', '8Pin CPU 线'],
      ['gpuPcie', 'PCIe 显卡线'],
      ['frontPanel', 'F_PANEL 跳线'],
    ];
    dialog(
      '3D 实景装机工作台（左侧可拖动 360° 观察机箱）',
      '实时 3D 硬件拆装与走线 / LIVE 3D PC BUILDER',
      tabBar +
      '<div class="pcRigBox ' + (pc.booted ? 'booted' : '') + ' ' + (!pc.sideOpen ? 'closed' : '') + '">' +
        '<div class="pcCaseHeader">' +
          '<span>' + (pc.case ? PC_PART_MAP[pc.case].name : '空工作台（请先装入机箱）') + '</span>' +
          '<span>' + (pc.sideOpen ? '侧板已拆开' : '侧板已拧紧') + ' · ' + ev.watts + 'W / ' + ev.psuWatts + 'W</span>' +
        '</div>' +
        '<div class="pcChassisGrid">' +
          ['mobo', 'cpu', 'cooler', 'ram', 'ssd', 'gpu', 'psu']
            .map((sl) => {
              const pid = pc[sl];
              return (
                '<div class="pcSlot ' + (pid ? 'filled' : '') + '">' +
                '<b>' + slotLabels[sl] + (sl === 'cpu' && pid ? (pc.thermalPaste ? ' · 已涂硅脂' : ' · 未涂硅脂') : '') + '</b>' +
                '<small>' + (pid ? PC_PART_MAP[pid].name : '空槽位') + '</small>' +
                (sl === 'cpu' && pid && !pc.cooler && pc.sideOpen ? btn('pc-paste', pc.thermalPaste ? '已涂硅脂' : '涂抹导热硅脂', 'primary') : '') +
                (pid && pc.sideOpen && !(sl === 'cpu' && pc.cooler) ? btn('pc-rem-' + sl, '拆下', 'linkbtn') : '') +
                '</div>'
              );
            })
            .join('') +
          '<div class="pcSlot ' + (pc.booted ? 'filled' : '') + '"><b>开机自检 (POST)</b><small>' + (pc.booted ? '已点亮 · 3DMark ' + fmt(pc.score) + ' · ' + pc.temp + '°C' : '未通电') + '</small></div>' +
        '</div>' +
        '<div class="pcCablesBar">' +
          '<small style="color:#a5f3fc;font-weight:700">3D 机箱供电与跳线（插上后左侧 3D 机箱实时出现走线）：</small>' +
          '<div class="seg" style="margin:6px 0 0">' +
            cableBtns.map(([ck, lbl]) => btn('pc-cable-' + ck, (pc.cables[ck] ? '[已插] ' : '[未插] ') + lbl, pc.cables[ck] ? 'primary' : 'secondary', !pc.case || !pc.sideOpen)).join('') +
          '</div>' +
        '</div>' +
        '<div class="dialogControls" style="margin-top:9px">' +
          btn('pc-toggle-side', pc.sideOpen ? '拧紧盖上玻璃侧板' : '拧开螺丝拆侧板', 'secondary', !pc.case) +
          btn('pc-power', '按下机箱电源键开机自检', 'primary warm', !pc.case) +
        '</div>' +
      '</div>' +
      (mini.pcLastDiag ? '<div class="notice ' + (pc.booted ? '' : 'warm') + '" style="margin-bottom:9px">' + mini.pcLastDiag + '</div>' : '') +
      '<h3 class="smallhead">我的 3D 配件库存（点击直接装入左侧 3D 机箱）</h3>' +
      (invEntries.length
        ? invEntries
            .map(([pid, cnt]) => {
              const p = PC_PART_MAP[pid];
              return cardRow('pc-' + pid, '[' + slotLabels[p.slot] + '] ' + p.name + ' ×' + cnt, p.desc, btn('pc-inst-' + pid, '装入机箱', 'primary'));
            })
            .join('')
        : '<div class="empty">库存暂无配件，点击上方「3D 硬件商城」购买配件或一键购入门套装！</div>'),
      'sideDock',
    );
    return true;
  }

  // 14. Open-Air Street Market (Real 3D food thumbnails + 3D fish thumbnails + 3D handheld eating!)
  if (k === 'market') {
    const fishVal = +c.fish.reduce((a, f) => a + (f.value || 1), 0).toFixed(2);
    dialog(
      '烟火露天集市',
      '街头 3D 美食与鲜鱼收购 / STREET MARKET',
      deliveryBannerHtml(state, 'market') +
      cardRow(
        'fish-' + (c.fish[0]?.id || 'tuna'),
        '鲜鱼海产收购摊（当前 ' + c.fish.length + ' 条鱼）',
        '当前鱼篓总估值 <strong>' + fmtCity(fishVal) + '</strong>' + (c.fish.length ? '：' + c.fish.slice(0, 4).map((x) => x.name + '(' + x.weight + 'kg)').join('、') : '，去星湾海滨钓台甩竿钓大鱼吧！'),
        btn('market-sell-fish', '卖出 +' + fmtCityShort(fishVal), 'primary warm', c.fish.length === 0),
        c.fish.length > 0 ? 'ready' : '',
        'gold',
      ) +
      '<h3 class="smallhead">热气腾腾的街头美食（购买后手持 3D 美食现场品尝）</h3>' +
      MARKET_FOODS.map((m) =>
        cardRow(
          'food-' + m.id,
          m.name + ' <span class="pill">' + fmtCityShort(m.price) + '</span>',
          m.desc,
          btn('city-food-' + m.id, '购买品尝 ' + fmtCityShort(m.price), cash >= m.price ? 'primary' : 'secondary', cash < m.price),
          cash >= m.price ? 'ready' : '',
        ),
      ).join(''),
    );
    return true;
  }

  // 15. Olympic Swimming Pool (Real 3D Swim Course across the 3D pool!)
  if (k === 'pool') {
    dialog(
      '蓝湾奥林匹克游泳馆',
      '真实 3D 泳道实景畅游 / OLYMPIC POOL',
      cardRow(
        'city-pool',
        '3D 实景泳道巡游挑战（4 个水面发光浮环）',
        '点击下方直接跳入 3D 泳池水面，用方向键/摇杆亲自游过全部 4 个发光浮标环，完赛赢取奖金并大幅恢复心情 (+32) 与健康 (+24)！',
        btn('swim-start-3d', '跳水开游！', 'primary warm'),
        'ready',
        'gold',
      ) +
      '<div class="notice">累计完赛 <strong>' + c.stats.swims + '</strong> 次。平时也可以随时直接走下池边在 3D 池水里自由戏水！</div>',
    );
    return true;
  }

  // 16. Starlight Ferris Wheel Boarding Gate (REAL 3D GONDOLA RIDE!)
  if (k === 'amusement') {
    dialog(
      '星光摩天轮 · 实景登舱口',
      '真实坐进 25 米高空 3D 摩天轮 / FERRIS WHEEL',
      deliveryBannerHtml(state, 'amusement') +
      cardRow(
        'city-ferris',
        '乘坐 3D 星光摩天轮观景（¥1.50）',
        '角色将亲自坐进旋转中的 3D 摩天轮吊舱，缓缓升上 25 米高空俯瞰整座 240 米大都会海景，全程恢复心情 +45、体力 +10！',
        btn('amuse-ferris-3d', '购票登舱 ¥1.50', cash >= 1.5 ? 'primary warm' : 'secondary', cash < 1.5),
        cash >= 1.5 ? 'ready' : '',
        'gold',
      ) +
      cardRow(
        'city-claw',
        '想玩抓娃娃机与打气球？',
        '南侧就是「星光室内电玩城」，走入 3D 室内大厅即可游玩实景抓娃娃机与打气球靶场！',
        btn('tp-arcade', '前往电玩城门口', 'primary'),
      ),
    );
    return true;
  }

  // 17. 3D ARCADE HALL INTERIOR STATIONS (Claw Machine with 3D Plushie Thumbnails / Balloon Range / Prize Counter)
  if (k === 'arcClaw') {
    if (!mini.clawTargets.length) {
      mini.clawTargets = PLUSHIES.slice(0, 5).map((p, idx) => ({ ...p, x: 14 + idx * 18 }));
    }
    dialog(
      '3D 实景抓娃娃机',
      '星光室内电玩厅 / CLAW MACHINE',
      '<div class="clawStage">' +
        '<div class="clawRail"><div class="clawHead" id="clawHead" style="left:' + mini.clawX + '%"><span class="clawGrip"></span></div></div>' +
        '<div class="clawShelf">' +
          mini.clawTargets
            .map(
              (t) =>
                '<div class="plushDoll" style="left:' + t.x + '%;border-color:' + t.col + '" title="' + t.name + '">' +
                '<img src="' + (getThumb('plush-' + t.id) || getThumb('misc-gold')) + '" alt="">' +
                '<small>' + t.name.slice(0, 4) + '</small></div>',
            )
            .join('') +
        '</div>' +
      '</div>' +
      (mini.clawMsg ? '<div class="notice warm" style="margin-bottom:8px">' + mini.clawMsg + '</div>' : '') +
      '<div class="dialogControls">' +
        btn('claw-left', '左移机械爪', 'secondary') +
        btn('claw-right', '右移机械爪', 'secondary') +
        btn('claw-drop', '投币 ¥1.00 下爪抓取', 'primary warm', cash < 1.0) +
      '</div>' +
      '<div class="notice" style="margin-top:10px">已收集 3D 玩偶：<strong>' + c.plushies.length + '/' + PLUSHIES.length + '</strong>（可在家里「娃娃展示柜」3D 陈列，重复抓中自动兑现 ¥2.20）</div>',
    );
    return true;
  }

  if (k === 'arcBalloon') {
    dialog(
      '3D 嘉年华打气球靶场',
      '星光室内电玩厅 / BALLOON GALLERY',
      (mini.balloonActive
        ? '<div class="cityBanner"><strong>命中：' + mini.balloonHits + ' 个 · 剩余 ' + Math.ceil(mini.balloonLeft) + ' 秒</strong><small>快速击破彩色标靶气球赢城市币与游乐券！</small></div>' +
          '<div class="balloonGrid">' +
            mini.balloonGrid
              .map((b, idx) =>
                b
                  ? '<button class="balloonBtn" data-action="balloon-pop-' + idx + '" style="background:' + b + '"><span class="bGloss"></span></button>'
                  : '<span class="balloonEmpty">已破</span>',
              )
              .join('') +
          '</div>'
        : cardRow(
            'city-balloon',
            '15 秒限时打气球挑战',
            '每击破 1 只气球奖励 ¥0.45 与 10 游乐券并大幅恢复心情！当前游乐券：' + (c.tickets || 0),
            btn('balloon-start', '开始 15 秒射击', 'primary warm'),
            'ready',
          )),
    );
    return true;
  }

  if (k === 'arcPrize') {
    dialog(
      '电玩厅 3D 玩偶收藏柜台',
      '我的 3D 限定收藏 / PRIZE COUNTER',
      '<div class="notice">累计游乐券：<strong>' + (c.tickets || 0) + '</strong> · 已集齐限定玩偶 <strong>' + c.plushies.length + '/' + PLUSHIES.length + '</strong></div>' +
      '<div class="codexGrid" style="margin-top:10px">' +
        PLUSHIES.map((pl) => {
          const ok = c.plushies.includes(pl.id);
          return (
            '<div class="codexCard ' + (ok ? 'found' : 'locked') + '">' +
            '<img src="' + (getThumb('plush-' + pl.id) || getThumb('misc-gold')) + '" alt="">' +
            '<b>' + (ok ? pl.name : '未获得') + '</b>' +
            '<small>' + pl.rarity + '</small></div>'
          );
        }).join('') +
      '</div>',
    );
    return true;
  }

  return false;
}

// Handle ALL City & 3D Interior Actions!
export function handleCityAction(a, ctx) {
  const { state, openPanel, closePanel, toast, popText, playCoin, playFever, tone, world, save, wallet, regionUI, worklineUI, guideUI } = ctx;
  const lv = level(state);

  // North Rail construction & travel
  if (a === 'rail-fund-10m' || a === 'rail-fund-all') {
    const amt = a === 'rail-fund-10m' ? 10_000_000 : RAIL_COST;
    const res = fundRail(state, lv, amt);
    if (!res) {
      toast('需等级 ≥ 35 且持有足够金币才能出资建高铁');
      return true;
    }
    playFever();
    world?.syncCamp(state, res.completed ? 'rail' : null);
    toast(
      res.completed
        ? '蛙境高铁北站正式竣工通车！可以检票前往蛙境大都会了！'
        : '已出资 ' + fmt(res.paid) + ' 金币，距离高铁通车还差 ' + fmt(res.remain) + ' 金币',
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
    toast('抵达蛙境大都会！' + fmt(res.gold) + ' 金币已自动换算为 ' + fmtCity(res.city) + '（100万:1）');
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
    toast('已返回矿业营地！' + fmtCity(res.city) + ' 已自动换算回 ' + fmt(res.gold) + ' 金币');
    return true;
  }
  if (a === 'city-toggle-scooter') {
    if (state.cityMode !== 'city') {
      toast('电动小电驴仅可在室外城市街道骑行');
      return true;
    }
    closePanel();
    const on = world?.toggleScooter();
    toast(on ? '已跨上 3D 电动小电驴！按 WASD 或摇杆高速穿梭大都会' : '已停放小电驴转为步行逛街');
    return true;
  }
  if (a === 'city-enter-home') {
    if (!enterInterior(state, 'home')) {
      toast('请先购买一套房产再回家');
      return true;
    }
    closePanel();
    world?.switch(state, 'home');
    regionUI();
    worklineUI();
    wallet();
    guideUI();
    save();
    toast('欢迎回到「' + HOUSES[state.city.house].name + '」3D 室内空间');
    return true;
  }
  if (a === 'city-exit-home' || a === 'city-exit-interior') {
    const from = exitInterior(state);
    const pose = INTERIOR_EXITS[from] || { x: 0, z: 20, yaw: 0 };
    closePanel();
    world?.switch(state, 'city', pose);
    regionUI();
    worklineUI();
    wallet();
    guideUI();
    save();
    toast('已走出建筑，回到蛙境大都会大街');
    return true;
  }
  if (a === 'city-use-medkit' || a === 'city-use-drink') {
    const kind = a === 'city-use-medkit' ? 'medkits' : 'drinks';
    if (useCityItem(state, kind)) {
      playCoin();
      toast(kind === 'medkits' ? '已使用急救包：健康 +45、体力 +35' : '已饮用能量饮：体力 +40、饱腹 +20');
      save();
      wallet();
      openPanel('city-guide');
    }
    return true;
  }

  // Delivery (Auto-mounts 3D yellow scooter!)
  if (a.startsWith('city-del-start-')) {
    const res = startDelivery(state, +a.slice(15));
    if (!res || res.error) {
      toast(res?.error || '已有正在配送的外卖单');
      return true;
    }
    playCoin();
    closePanel();
    world?.toggleScooter(true);
    world?.setGuide(res.pickup);
    save();
    wallet();
    guideUI();
    toast('接单成功并跨上 3D 外卖电驴！顺金色路线去「' + res.pickupName + '」取餐');
    return true;
  }
  if (a === 'city-guide-del') {
    const d = state.city.delivery;
    if (d) {
      closePanel();
      world?.setGuide(d.picked ? d.dropoff : d.pickup);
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
      if (state.cityMode !== 'city') {
        exitInterior(state);
        world?.switch(state, 'city', INTERIOR_EXITS[d.pickup] || { x: 0, z: 20, yaw: 0 });
        regionUI();
      }
      world?.toggleScooter(true);
      world?.setGuide(d.dropoff);
      save();
      guideUI();
      toast('取餐完成！骑车火速送往「' + d.dropoffName + '」');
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
      popText('外卖送达 +' + fmtCityShort(res.total), 'crit');
      toast('外卖送达！配送费 ' + fmtCityShort(res.pay) + ' + 小费 ' + fmtCityShort(res.tip));
    }
    return true;
  }

  // Brickwork (physically grows 3D wall!)
  if (a === 'city-guide-brick') {
    closePanel();
    world?.setGuide('brickPile');
    toast('金色路线已指向工地红砖垛');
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
        const snap = world?.snapshot();
        world?.switch(state, 'city', snap); // refresh growing 3D brick wall!
        world?.celebrate(0xf97316, 26);
        world?.setGuide('brickPile');
        closePanel();
        save();
        wallet();
        guideUI();
        popText('砌墙完工 +' + fmtCityShort(res.pay), 'crit');
        toast('3D 砖墙又长高了一层！本轮结算 +' + fmtCity(res.pay) + (res.perfect ? '（完美连击 ×' + res.streak + '）' : ''));
      }
    } else {
      openPanel('brickWall');
    }
    return true;
  }

  // Physical 3D Milk Tea Cafe Station Flow
  if (a.startsWith('tea-top-')) {
    mini.teaMade.topping = TEA_TOPPINGS[+a.slice(8)];
    tone(520);
    openPanel('teaPrep');
    return true;
  }
  if (a === 'tea-walk-prep') {
    closePanel();
    world?.setGuide('teaPrep');
    return true;
  }
  if (a === 'tea-walk-brew') {
    closePanel();
    world?.setGuide('teaBrew');
    toast('请走到右侧「2号 · 萃茶加奶机」倒入茶底和奶基底');
    return true;
  }
  if (a === 'tea-walk-shake') {
    closePanel();
    world?.setGuide('teaShake');
    toast('请走到右侧「3号 · 雪克摇茶机」手摇摇匀');
    return true;
  }
  if (a === 'tea-walk-serve') {
    closePanel();
    world?.setHeldProp('boba');
    world?.setGuide('teaServe');
    toast('已端起 3D 奶茶杯！走到最右侧「4号 · 出杯收银台」递给顾客奶蛙');
    return true;
  }
  if (a.startsWith('tea-base-')) {
    mini.teaMade.base = TEA_BASES[+a.slice(9)];
    tone(580);
    openPanel('teaBrew');
    return true;
  }
  if (a.startsWith('tea-milk-')) {
    mini.teaMade.milk = TEA_MILKS[+a.slice(9)];
    tone(640);
    openPanel('teaBrew');
    return true;
  }
  if (a.startsWith('tea-sugar-')) {
    mini.teaMade.sugar = TEA_SUGARS[+a.slice(10)];
    tone(680);
    openPanel('teaBrew');
    return true;
  }
  if (a.startsWith('tea-ice-')) {
    mini.teaMade.ice = TEA_ICES[+a.slice(8)];
    tone(720);
    openPanel('teaBrew');
    return true;
  }
  if (a === 'tea-shake') {
    mini.teaShake = Math.min(100, mini.teaShake + 16);
    tone(420 + mini.teaShake * 4, 0.08, 'triangle', 0.04);
    openPanel('teaShake');
    return true;
  }
  if (a === 'tea-reset') {
    mini.teaMade = { topping: null, base: null, milk: null, sugar: '半糖', ice: '少冰' };
    mini.teaShake = 0;
    world?.setHeldProp(null);
    openPanel('teaPrep');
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
    world?.setHeldProp(null);
    world?.celebrate(0xf472b6, 26);
    popText(res.stars + '星好评 +' + fmtCityShort(res.total), 'crit');
    mini.teaLastResult =
      '顾客很满意！评分 ' + res.stars + ' 星（命中 ' + res.matches + '/5' + (res.shakeSweet ? ' · 火候完美' : '') + '），入账 +' + fmtCity(res.total);
    mini.teaOrder = generateTeaOrder();
    mini.teaMade = { topping: null, base: null, milk: null, sugar: '半糖', ice: '少冰' };
    mini.teaShake = 0;
    world?.setGuide('teaPrep');
    save();
    wallet();
    openPanel('teaServe');
    return true;
  }

  // Real 3D Pier Fishing Actions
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
    mini.fishWaitEnd = performance.now() + 1400 + Math.random() * 1800;
    world?.castFishing3D(mini.fishCastPower);
    tone(480, 0.14, 'sine', 0.04, 0.65);
    openPanel('fishing');
    return true;
  }
  if (a === 'fish-early') {
    mini.fishPhase = 'idle';
    world?.activityGroup?.clear();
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
    world?.activityGroup?.clear();
    playCoin();
    save();
    wallet();
    toast(toTank ? '「' + f.name + '」已放进你家 3D 水族箱里游动' : '「' + f.name + '」已收入鱼篓，可去集市售卖');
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
      openPanel('bankAtm');
    }
    return true;
  }

  // Hospital (3D Laser Scan Pod & Bed Recovery!)
  if (a.startsWith('hosp-')) {
    const id = a.slice(5);
    const svc = useHospital(state, id);
    if (svc) {
      playCoin();
      save();
      wallet();
      if (id === 'checkup' && state.cityMode === 'hospital') {
        closePanel();
        world?.startSceneAction('scan', 2.8, { label: '全息激光体检扫描中…' });
        toast('已步入 3D 全息激光体检舱，正在进行全身扫描');
        return true;
      }
      if (id === 'spa' && state.cityMode === 'hospital') {
        closePanel();
        world?.startSceneAction('scan', 2.6, { label: '深度理疗营养恢复中…' });
        toast('正在理疗室内进行深度康复恢复');
        return true;
      }
      toast('已完成「' + svc.name + '」');
      openPanel('hospPharm');
    }
    return true;
  }

  // Houses, Furniture & Real 3D Home Bed Sleep!
  if (a.startsWith('buy-house-')) {
    const res = buyHouse(state, a.slice(10));
    if (res) {
      playFever();
      world?.celebrate(0x4ade80, 32);
      toast('恭喜置业「' + res.house.name + '」！现在可以走进 3D 新家了');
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
      toast('已购入「' + f.name + '」，已实时摆进你的 3D 房间');
      if (state.cityMode === 'home') world?.refreshInterior(state);
      save();
      wallet();
      openPanel('homeShop');
    }
    return true;
  }
  if (a.startsWith('home-act-')) {
    const actKey = a.slice(9);
    const res = homeAction(state, actKey);
    if (res?.error) {
      toast(res.error);
      return true;
    }
    if (res) {
      playCoin();
      save();
      wallet();
      if (actKey === 'sleep' && state.cityMode === 'home') {
        closePanel();
        world?.startSceneAction('sleep', 2.6, { label: '在 3D 卧室美美熟睡中…', msg: res.text });
        return true;
      }
      toast(res.text);
      if (res.pay) popText('渲染入账 +' + fmtCityShort(res.pay), 'crit');
      openPanel(actKey.includes('pc') ? 'homeDesk' : 'homeBed');
    }
    return true;
  }

  // LIVE 3D PC Building Simulator (updates 3D PC Case on the bench in real time!)
  if (a.startsWith('pc-tab-')) {
    mini.pcShopSlot = a.slice(7);
    openPanel('pcShelf');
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
      toast('已购齐一整套兼容入门 3D 硬件！切回装机台即可在 3D 机箱里逐件组装');
      save();
      wallet();
      openPanel('pcBench');
      return true;
    }
    const p = buyPcPart(state, a.slice(7));
    if (p) {
      playCoin();
      toast('已购入「' + p.name + '」');
      save();
      wallet();
      openPanel('pcShelf');
    }
    return true;
  }
  if (a.startsWith('pc-inst-')) {
    const res = installPcPart(state, a.slice(8));
    if (res?.error) {
      toast(res.error);
      return true;
    }
    if (res) {
      tone(660, 0.1, 'triangle', 0.04);
      mini.pcLastDiag = '已将「' + res.installed.name + '」安装到左侧 3D 机箱中！';
      world?.refreshInterior(state);
      save();
      openPanel('pcBench');
    }
    return true;
  }
  if (a.startsWith('pc-rem-')) {
    const slot = a.slice(7);
    if (!removePcPart(state, slot)) {
      toast(slot === 'cpu' ? '请先拆下散热器，再拆 CPU' : '请先拧开玻璃侧板');
      return true;
    }
    tone(360, 0.09, 'sine', 0.035);
    mini.pcLastDiag = '已拆下硬件并退回库存。';
    world?.refreshInterior(state);
    save();
    openPanel('pcBench');
    return true;
  }
  if (a === 'pc-paste') {
    state.city.myPc.thermalPaste = true;
    tone(740, 0.12, 'sine', 0.04);
    mini.pcLastDiag = '已在 3D CPU 顶盖涂抹导热硅脂！现在可以安装散热器了。';
    world?.refreshInterior(state);
    save();
    openPanel('pcBench');
    return true;
  }
  if (a.startsWith('pc-cable-')) {
    const ck = a.slice(9);
    state.city.myPc.cables[ck] = !state.city.myPc.cables[ck];
    state.city.myPc.booted = false;
    tone(state.city.myPc.cables[ck] ? 780 : 320, 0.08, 'triangle', 0.035);
    world?.refreshInterior(state);
    save();
    openPanel('pcBench');
    return true;
  }
  if (a === 'pc-toggle-side') {
    state.city.myPc.sideOpen = !state.city.myPc.sideOpen;
    tone(520, 0.08, 'triangle', 0.035);
    world?.refreshInterior(state);
    save();
    openPanel('pcBench');
    return true;
  }
  if (a === 'pc-power') {
    const ev = evaluatePc(state.city.myPc);
    if (!ev.ok) {
      tone(160, 0.28, 'sawtooth', 0.05, 0.7);
      state.city.myPc.booted = false;
      mini.pcLastDiag = '<strong>BIOS 开机自检 (POST) 失败：</strong><br>• ' + ev.issues.join('<br>• ');
    } else {
      playFever();
      state.city.myPc.booted = true;
      state.city.myPc.score = ev.score;
      state.city.myPc.temp = ev.temp;
      mini.pcLastDiag =
        '<strong>开机点亮成功！左侧 3D 机箱 RGB 风扇与显示器已同步点亮！</strong><br>3DMark 跑分：<strong>' + fmt(ev.score) + ' 分</strong> · 温度 ' + ev.temp + '°C · 功耗 ' + ev.watts + 'W/' + ev.psuWatts + 'W' +
        (ev.warnings.length ? '<br>' + ev.warnings.join('；') : '');
      world?.refreshInterior(state);
    }
    save();
    openPanel('pcBench');
    return true;
  }
  if (a.startsWith('pc-order-')) {
    const res = completePcOrder(state, +a.slice(9));
    if (res?.error) {
      toast(res.error);
      return true;
    }
    if (res) {
      playFever();
      popText('装机交付 +' + fmtCityShort(res.total), 'crit');
      toast('成功交付「' + res.title + '」，合计入账 ' + fmtCityShort(res.total));
      mini.pcLastDiag = null;
      world?.refreshInterior(state);
      save();
      wallet();
      openPanel('pcClient');
    }
    return true;
  }

  // Market (Sell 3D fish / Real 3D handheld eating!)
  if (a === 'market-sell-fish') {
    const total = sellAllFish(state);
    if (total > 0) {
      playCoin();
      popText('售出鲜鱼 +' + fmtCityShort(total), 'gold');
      toast('全部鲜鱼已售出，入账 +' + fmtCity(total));
      save();
      wallet();
      openPanel('market');
    }
    return true;
  }
  if (a.startsWith('city-food-')) {
    const foodId = a.slice(10);
    const item = buyMarketFood(state, foodId);
    if (item) {
      playCoin();
      closePanel();
      world?.startSceneAction('eat', 2.0, { foodId, label: '正在大口品尝「' + item.name + '」…' });
      save();
      wallet();
    }
    return true;
  }

  // Real 3D Olympic Pool Swim Course!
  if (a === 'swim-start-3d') {
    closePanel();
    if (world?.startSwimCourse()) {
      playCoin();
      toast('已跳入 3D 泳池！用 WASD / 摇杆依次游过水面 4 个发光浮环！');
    }
    return true;
  }

  // Real 3D Ferris Wheel Boarding Ride!
  if (a === 'amuse-ferris-3d') {
    if (!rideFerrisWheel(state)) {
      toast('城市币不足 ¥1.50');
      return true;
    }
    closePanel();
    world?.startFerrisRide();
    playFever();
    save();
    wallet();
    toast('已登上 3D 星光摩天轮吊舱！正缓缓升上 25 米高空俯瞰大都会');
    return true;
  }

  // Stop active 3D Ferris or Swim early
  if (a === 'stop-activity') {
    if (world?.activity?.kind === 'ferris') world.stopFerrisRide(false);
    else if (world?.activity?.kind === 'swim') world.stopSwimCourse(false);
    return true;
  }

  // Arcade Claw Machine & Balloon Pop
  if (a === 'claw-left' || a === 'claw-right') {
    mini.clawX = clamp(mini.clawX + (a === 'claw-left' ? -9 : 9), 10, 90);
    tone(460, 0.06, 'sine', 0.03);
    openPanel('arcClaw');
    return true;
  }
  if (a === 'claw-drop') {
    if (cityCoins(state) < 1.0) return true;
    state.gold = Math.max(0, state.gold - CITY_RATE);
    const hit = mini.clawTargets.find((t) => Math.abs(t.x - mini.clawX) <= 8);
    if (hit) {
      const res = claimClawPrize(state, hit.id);
      playFever();
      mini.clawMsg = res.isNew
        ? '精准抓中 3D 限定玩偶「' + hit.name + '」，已存入收藏！'
        : '抓中「' + hit.name + '」（重复收藏已自动兑现 +' + fmtCity(res.dupPay) + '）';
      mini.clawTargets = [...PLUSHIES].sort(() => Math.random() - 0.5).slice(0, 5).map((p, idx) => ({ ...p, x: 14 + idx * 18 }));
    } else {
      tone(220, 0.2, 'sawtooth', 0.04, 0.7);
      mini.clawMsg = '差一点！把机械爪精准移到玩偶正上方再下爪。';
    }
    save();
    wallet();
    openPanel('arcClaw');
    return true;
  }
  if (a === 'balloon-start') {
    const cols = ['#ef4444', '#f59e0b', '#10b981', '#38bdf8', '#c084fc', '#f472b6'];
    mini.balloonActive = true;
    mini.balloonHits = 0;
    mini.balloonLeft = 15;
    mini.balloonGrid = Array.from({ length: 12 }, () => (Math.random() < 0.65 ? cols[Math.floor(Math.random() * cols.length)] : null));
    openPanel('arcBalloon');
    return true;
  }
  if (a.startsWith('balloon-pop-')) {
    const idx = +a.slice(12);
    if (mini.balloonActive && mini.balloonGrid[idx]) {
      mini.balloonGrid[idx] = null;
      mini.balloonHits++;
      tone(680 + (mini.balloonHits % 6) * 70, 0.08, 'triangle', 0.045);
      const cols = ['#ef4444', '#f59e0b', '#10b981', '#38bdf8', '#c084fc', '#f472b6'];
      const empties = mini.balloonGrid.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      if (empties.length) {
        const pick = empties[Math.floor(Math.random() * empties.length)];
        mini.balloonGrid[pick] = cols[Math.floor(Math.random() * cols.length)];
      }
      openPanel('arcBalloon');
    }
    return true;
  }

  return false;
}

export function tickCityMiniGames(dt, now, ctx) {
  const { screen, modalOpen, state, openPanel, toast, playFever, tone, save, wallet, world } = ctx;

  if (modalOpen && screen === 'delivery' && state.city?.delivery) {
    const el = document.getElementById('liveDelStatus');
    const d = state.city.delivery;
    if (el) {
      el.textContent = d.picked
        ? '已取餐！骑车顺金色地面路线送往「' + d.dropoffName + '」· 剩余 ' + Math.ceil(d.left) + ' 秒'
        : '第 1 步：先骑车前往「' + d.pickupName + '」取餐 · 剩余 ' + Math.ceil(d.left) + ' 秒';
    }
  }

  if (modalOpen && screen === 'brickWall') {
    const bn = document.getElementById('brickNeedle');
    if (bn) {
      const pos = 0.5 - 0.5 * Math.cos(((now - mini.brickStart) / 1280) * Math.PI * 2);
      bn.style.left = Math.round(pos * 100) + '%';
    }
  }

  if (modalOpen && screen === 'fishing') {
    if (mini.fishPhase === 'casting') {
      const cn = document.getElementById('fishCastNeedle');
      if (cn) {
        const p = 0.5 - 0.5 * Math.cos(((now - mini.fishCastStart) / 1400) * Math.PI * 2);
        cn.style.left = Math.round(p * 100) + '%';
      }
    } else if (mini.fishPhase === 'waiting' && now >= mini.fishWaitEnd) {
      mini.fishPhase = 'bite';
      mini.fishBiteEnd = now + 2600;
      world?.biteFishing3D();
      tone(980, 0.16, 'triangle', 0.05);
      openPanel('fishing');
    } else if (mini.fishPhase === 'bite' && now >= mini.fishBiteEnd) {
      mini.fishPhase = 'escaped';
      mini.fishMsg = '反应慢了一步，大鱼咬完饵溜走了！';
      world?.activityGroup?.clear();
      openPanel('fishing');
    } else if (mini.fishPhase === 'reeling') {
      if (Math.random() < dt * 2.4) mini.fishVel = (Math.random() - 0.5) * 62;
      mini.fishPos = clamp(mini.fishPos + mini.fishVel * dt, 8, 92);
      if (mini.fishPos <= 9 || mini.fishPos >= 91) mini.fishVel *= -1;
      mini.fishBar = clamp(mini.fishBar + (mini.fishHolding ? 46 : -38) * dt, 14, 86);
      const inside = Math.abs(mini.fishPos - mini.fishBar) <= 15.5;
      mini.fishProg = clamp(mini.fishProg + (inside ? 27 : -14) * dt, 0, 100);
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
        mini.fishMsg = '鱼线张力过高断线了！注意松手泄力。';
        world?.activityGroup?.clear();
        tone(180, 0.22, 'sawtooth', 0.045, 0.6);
        openPanel('fishing');
      } else if (mini.fishProg <= 0) {
        mini.fishPhase = 'escaped';
        mini.fishHolding = false;
        mini.fishMsg = '大鱼挣脱鱼钩游走了，再抛一竿吧！';
        world?.activityGroup?.clear();
        openPanel('fishing');
      } else if (mini.fishProg >= 100) {
        mini.fishPhase = 'caught';
        mini.fishHolding = false;
        world?.catchFishing3D(mini.fishTarget.id);
        playFever();
        openPanel('fishing');
      }
    }
  }

  if (mini.balloonActive && modalOpen && screen === 'arcBalloon') {
    mini.balloonLeft = Math.max(0, mini.balloonLeft - dt);
    if (mini.balloonLeft <= 0) {
      mini.balloonActive = false;
      const res = finishBalloonGame(state, mini.balloonHits);
      playFever();
      save();
      wallet();
      toast('打气球结束！命中 ' + res.hits + ' 只，入账 ' + fmtCity(res.pay) + ' 与 ' + res.tickets + ' 游乐券');
      openPanel('arcBalloon');
    }
  }
}

export function onCitySiteUse(siteId, ctx) {
  const { state, openPanel, toast, playCoin, world, save, wallet, regionUI, worklineUI, guideUI } = ctx;

  // Exiting any 3D building interior!
  if (siteId === 'intExit' || siteId === 'homeExit') {
    handleCityAction('city-exit-interior', ctx);
    return true;
  }

  // Entering one of the 5 public 3D building interiors from the City street!
  if (state.cityMode === 'city' && BUILDING_DOORS[siteId]) {
    // Check if an active delivery can be picked up or dropped off right at the entrance OR inside!
    const d = state.city?.delivery;
    if (d && ((!d.picked && d.pickup === siteId) || (d.picked && d.dropoff === siteId))) {
      // Still enter the 3D building AND immediately show the counter banner inside, or quick-deliver at door!
      const dest = BUILDING_DOORS[siteId];
      if (enterInterior(state, dest)) {
        world?.switch(state, dest);
        regionUI();
        worklineUI();
        wallet();
        guideUI();
        save();
        if (dest === 'tea') openPanel('teaPrep');
        else if (dest === 'bank') openPanel('bankCounter');
        else if (dest === 'hospital') openPanel('hospPod');
        else if (dest === 'pcshop') openPanel('pcShelf');
        return true;
      }
    }
    const dest = BUILDING_DOORS[siteId];
    if (enterInterior(state, dest)) {
      playCoin();
      world?.switch(state, dest);
      regionUI();
      worklineUI();
      wallet();
      guideUI();
      save();
      const names = {
        tea: '啵啵奶茶店 3D 吧台内景（从 1号备料台 开始走位做奶茶！）',
        pcshop: '极客数码装机城 3D 实验室（走近中央工作台拉近 3D 机箱装机！）',
        bank: '蛙行金融中心 3D 大厅',
        hospital: '青蛙中心医院 3D 门诊（可步入 3D 全息激光体检舱！）',
        arcade: '星光室内电玩城 3D 大厅（3D 抓娃娃机与打气球靶场！）',
      };
      toast('已走入 ' + (names[dest] || dest));
      return true;
    }
  }

  if (siteId === 'brickPile') {
    const res = pickupBrickStack(state);
    if (!res.ok) {
      toast(res.reason === 'already' ? '手里已经抱着 3D 红砖了，快搬到右侧砌墙区！' : '体力不足，先吃点东西或回家休息');
      if (res.reason === 'already') world?.setGuide('brickWall');
      return true;
    }
    playCoin();
    world?.toggleScooter(false);
    world?.setGuide('brickWall');
    save();
    guideUI();
    toast('已抱起一摞 3D 红砖！亲自走过工地搬到右侧砌墙区');
    return true;
  }

  if (siteId === 'brickWall') {
    mini.brickScores = [];
    mini.brickStart = performance.now();
    openPanel('brickWall');
    return true;
  }

  if (siteId === 'fishing') {
    mini.fishPhase = 'idle';
    world?.startFishing3D();
    openPanel('fishing');
    return true;
  }

  if (siteId === 'pcBench') {
    world?.setPcBenchCam(true);
    openPanel('pcBench');
    return true;
  }

  if (isCityPanel(siteId)) {
    openPanel(siteId);
    return true;
  }
  return false;
}
