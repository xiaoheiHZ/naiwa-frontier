import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fresh,
  restore,
  work,
  duration,
  sell,
  sellIngot,
  wage,
  gate,
  travel,
  reward,
  level,
  upgrade,
  price,
  hireCrew,
  crewPrice,
  buyRelic,
  relicPrice,
  forage,
  addFever,
  activateFever,
  feverActive,
  feverReady,
  collectMineHopper,
  collectHaulHopper,
  queueSmelt,
  stokeSmelter,
  collectIngots,
  canBuildWonder,
  buildWonder,
  startExpedition,
  claimExpedition,
  riftReward,
  buyConstellation,
  guideStep,
  ensureOrders,
  completeOrder,
  claimMilestone,
  globalMult,
  prestige,
  ORE_PRICE_DIVISOR,
} from '../src/rules.js';
import {
  RAIL_LEVEL,
  RAIL_COST,
  CITY_RATE,
  cityCoins,
  fundRail,
  boardCityTrain,
  returnFromCity,
  enterInterior,
  exitInterior,
  ENTERABLE_INTERIORS,
  startDelivery,
  pickupDelivery,
  completeDelivery,
  pickupBrickStack,
  layBrickRound,
  generateTeaOrder,
  gradeTeaOrder,
  rollFish,
  recordCatch,
  sellAllFish,
  bankDeposit,
  bankWithdraw,
  useHospital,
  buyHouse,
  buyFurniture,
  homeAction,
  buyPcPart,
  installPcPart,
  evaluatePc,
  completePcOrder,
  buyMarketFood,
  finishSwim,
  rideFerrisWheel,
  claimClawPrize,
  finishBalloonGame,
} from '../src/cityRules.js';
import { Duel, applyPeerState } from '../src/battle.js';

test('idle mining keeps the remainder, caps catch-up and grants survey charges', () => {
  const s = fresh();
  s.job = 'mine';
  const d = duration(s),
    r = work(s, 3 * d + 1, () => 0.02);
  assert.equal(r.rare, 3);
  assert.equal(s.bag[2], 3);
  assert.equal(s.progress, 1);
  assert.equal(s.survey, 1);
  const max = fresh();
  max.job = 'mine';
  work(max, 5 * 3600, () => 0.8);
  assert.equal(max.counts.mine, Math.floor(14400 / d));
  assert.equal(max.survey, 6);
  assert.deepEqual(restore(s).bag, s.bag);
  assert.equal(restore(s).survey, 1);
});

test('trade (1/50 ore pricing), paid training and brick income use the current area', () => {
  assert.equal(ORE_PRICE_DIVISOR, 50);
  const s = fresh();
  s.bag = { 0: 50, 2: 50 };
  assert.equal(sell(s, 0), 10); // was 500 -> 1/50th = 10
  assert.equal(sell(s), 68); // was 3400 -> 1/50th = 68
  assert.deepEqual(s.bag, {});
  const g = s.gold,
    p = price(s, 'haul');
  assert.ok(upgrade(s, 'haul'));
  assert.equal(s.gold, g - p);
  s.job = 'haul';
  const after = s.gold;
  work(s, duration(s));
  assert.equal(s.gold, after + wage(s));
});

test('all four regions require ordered clears, level and coins', () => {
  const s = fresh();
  assert.equal(travel(s, 1), false);
  assert.equal(reward(s, 2), null);
  for (let zone = 0; zone < 4; zone++) {
    for (let i = 0; i < 3; i++) assert.equal(reward(s, i).first, true);
    const shard = s.shards;
    assert.equal(reward(s, 0).first, false);
    assert.equal(s.shards, shard + 1);
    assert.equal(s.cleared[zone], 3);
    if (zone < 3) {
      s.xp = 2000;
      s.gold = 0;
      assert.equal(gate(s, zone + 1), false);
      s.gold = 10000;
      s.xp = 0;
      assert.equal(travel(s, zone + 1), false);
      s.xp = 2000;
      assert.ok(level(s) >= 7);
      assert.ok(travel(s, zone + 1));
    }
  }
  assert.deepEqual(s.cleared, [3, 3, 3, 3]);
  assert.equal(travel(s, 0), true);
  assert.equal(s.open, 4);
});

test('equal PvP stats, one-use shield, stable settlement and validated peer state', () => {
  const s = fresh();
  s.skills.gun = 10;
  const d = new Duel(s, 'online');
  assert.deepEqual(d.atk, [23, 23]);
  d.shoot(1, true);
  d.shoot(1, false);
  assert.ok(d.hp[0] > d.hp[1]);
  assert.equal(d.shield[0], false);
  const peer = new Duel(s, 'online');
  assert.ok(applyPeerState(peer, d));
  assert.deepEqual(peer.hp, d.hp);
  assert.equal(applyPeerState(peer, { ...d, hp: [-1, 85] }), false);
  while (d.winner === null) d.shoot(0.85, false);
  const hp = [...d.hp];
  d.shoot(1, false);
  assert.deepEqual(d.hp, hp);
});

test('semi-auto hoppers, smelter stoking, manual fever, quality persistence, orders & prestige', () => {
  const s = fresh();
  assert.equal(guideStep(s).step, 1);

  s.gold = 500;
  const mCost = crewPrice(s, 'miners');
  assert.ok(hireCrew(s, 'miners'));
  assert.equal(s.gold, 500 - mCost);
  assert.ok(hireCrew(s, 'haulers'));
  work(s, 18, () => 0.5);
  assert.ok(s.hoppers.mine > 0);
  assert.ok(s.hoppers.haul > 0);
  assert.ok(collectMineHopper(s, () => 0.5).items > 0);
  assert.ok(collectHaulHopper(s).coins > 0);

  s.bag[0] = 9;
  assert.equal(queueSmelt(s, 2), 2);
  for (let i = 0; i < 6; i++) stokeSmelter(s, 0.95, () => 0.05);
  assert.ok(collectIngots(s).count >= 2);
  assert.ok(sellIngot(s, 0) >= 170);

  addFever(s, 100);
  assert.equal(feverReady(s), true);
  assert.equal(activateFever(s), true);
  assert.equal(feverActive(s), true);
  assert.ok(forage(s, 'meteor', () => 0.1).shards >= 1);

  assert.ok(claimMilestone(s, 'first-crew'));
  s.shards = 12;
  const rp = relicPrice(s, 'prism');
  assert.ok(buyRelic(s, 'prism'));
  assert.equal(s.shards, 12 - rp);
  assert.ok(globalMult(s) > 1.35);

  ensureOrders(s, () => 0.1);
  s.orders[0] = { id: 'o1', kind: 'ore', oreId: 0, need: 2, gold: 100, shards: 2, xp: 20, label: 'test' };
  s.bag[0] = 3;
  assert.equal(completeOrder(s, 0, () => 0.5).gold, 100);

  s.quality = 'ultra';
  const loaded = restore(JSON.parse(JSON.stringify(s)));
  assert.equal(loaded.quality, 'ultra');
});

test('endgame wonders, expeditions, codex, endless rift, 5th astral realm & constellation tree', () => {
  const s = fresh();
  s.xp = 3500;
  s.gold = 20000;
  s.shards = 50;
  s.ingots = { 0: 10, 1: 10, 2: 10, 3: 10, 4: 10 };
  s.cleared = [3, 3, 3, 3];
  s.open = 4;

  // 1. Unlock 5th Secret Realm (Astral Sanctum) & defeat its guardian
  assert.equal(gate(s, 4), true);
  assert.equal(travel(s, 4), true);
  assert.equal(s.zone, 4);
  const ar = reward(s, 0);
  assert.ok(ar.first && ar.starlight >= 1);

  // 2. Build a 3-stage Camp Wonder -> awards Starlight and boosts global/wage
  assert.equal(canBuildWonder(s, 'grandmill'), true);
  for (let i = 0; i < 3; i++) assert.ok(buildWonder(s, 'grandmill'));
  assert.equal(s.wonders.grandmill, 3);
  assert.ok(s.starlight >= 3);

  // 3. Timed Frog Scout Expedition -> advances via work() and drops loot + curio
  assert.equal(startExpedition(s, 'crystalRun'), true);
  const wRes = work(s, 120, () => 0.1);
  assert.equal(wRes.expReady, true);
  const exp = claimExpedition(s, () => 0.05);
  assert.ok(exp && exp.coins > 0 && exp.curio);
  assert.ok(s.codex.curios.includes(exp.curio.id));

  // 4. Endless Rift Duel & Boss Floor 5 Starlight reward
  const rd = new Duel(s, 'rift', 5);
  assert.equal(rd.mode, 'rift');
  const rr = riftReward(s, 5, () => 0.2);
  assert.ok(rr.boss && rr.starlight >= 1);
  assert.equal(s.rift.best, 5);

  // 5. Spend Starlight in Constellation Tree & verify prestige keeps Wonders, Codex, Rift & Constellations
  assert.ok(buyConstellation(s, 'pioneer'));
  assert.equal(s.constellations.pioneer, 1);
  const pRes = prestige(s);
  assert.ok(pRes && pRes.starlight > 0);
  assert.equal(s.wonders.grandmill, 3);
  assert.equal(s.rift.best, 5);
  assert.equal(s.constellations.pioneer, 1);
  assert.ok(s.gold >= 560, 'Pioneer constellation grants starting gold on prestige');
  assert.equal(s.crews.miners, 1);

  // Roundtrip restore check
  const restored = restore(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.wonders.grandmill, 3);
  assert.equal(restored.rift.best, 5);
  assert.equal(restored.constellations.pioneer, 1);
  assert.equal(restored.codex.curios.length, s.codex.curios.length);
});

test('North HSR (Lv.35 + 100M gold), 1M:1 city exchange, jobs, housing & authentic PC Building Simulator', () => {
  const s = fresh();
  s.gold = 180_000_000; // 1.8亿金币
  s.bag[0] = 25;

  // 1. High-Speed Rail requires Level >= 35 and 100,000,000 gold
  assert.equal(fundRail(s, level(s), RAIL_COST), null, 'Blocked below Lv.35');
  s.xp = 30 * 35 * 35; // Lv.36
  assert.ok(level(s) >= RAIL_LEVEL);
  const f1 = fundRail(s, level(s), 40_000_000);
  assert.equal(f1.completed, false);
  assert.equal(s.rail.built, false);
  const f2 = fundRail(s, level(s), RAIL_COST);
  assert.equal(f2.completed, true);
  assert.equal(s.rail.built, true);
  assert.equal(s.gold, 80_000_000);

  // 2. Board bullet train -> 80,000,000 gold auto-converts to 80.00 city coins, frontier items preserved!
  const trip = boardCityTrain(s);
  assert.equal(trip.city, 80);
  assert.equal(s.bag[0], 25);
  assert.equal(s.cityMode, 'city');

  // 3. Step-by-step jobs: Delivery, Brickwork, Milk Tea, Fishing
  const del = startDelivery(s, 0);
  assert.ok(del && !del.picked);
  assert.equal(completeDelivery(s), null, 'Cannot deliver before pickup');
  assert.equal(pickupDelivery(s), true);
  const delRes = completeDelivery(s);
  assert.ok(delRes.total > 2);

  assert.equal(pickupBrickStack(s).ok, true);
  const bRes = layBrickRound(s, 0.92);
  assert.ok(bRes.perfect && bRes.pay > 3);

  const tOrd = generateTeaOrder(() => 0.1);
  const tRes = gradeTeaOrder(s, tOrd, { ...tOrd }, 0.9);
  assert.equal(tRes.stars, 5);
  assert.ok(tRes.total > 5);

  const caught = rollFish(0.9, () => 0.5);
  recordCatch(s, caught, false);
  assert.ok(sellAllFish(s) > 0);

  // 4. Bank, Hospital, House & 3D Furniture, Entertainment
  assert.equal(bankDeposit(s, 20), true);
  assert.equal(s.city.bank.deposit, 20);
  work(s, 65); // triggers 1 minute of bank interest
  assert.ok(s.city.bank.deposit > 20);
  assert.equal(bankWithdraw(s, 10), true);

  assert.ok(useHospital(s, 'checkup'));
  assert.ok(buyHouse(s, 'studio'));
  assert.ok(buyFurniture(s, 'bed1'));
  assert.ok(buyFurniture(s, 'desk'));
  assert.ok(homeAction(s, 'sleep').text.length > 0);
  assert.ok(buyMarketFood(s, 'skewer'));
  assert.ok(finishSwim(s, 10, 3).prize > 1);
  assert.equal(rideFerrisWheel(s), true);
  assert.ok(claimClawPrize(s, 'plush_crown').isNew);
  assert.ok(finishBalloonGame(s, 8).hits === 8);

  // 5. Authentic PC Building Simulator: socket check, paste check, cable check, POST & commission!
  s.gold = 200 * CITY_RATE; // ensure plenty of city coins for PC parts
  const parts = ['case_fish', 'mb_b650', 'cpu_i5', 'cpu_r5', 'cool_tower', 'ram_32', 'ssd_2t', 'gpu_4070ti', 'psu_850'];
  for (const pid of parts) assert.ok(buyPcPart(s, pid));
  installPcPart(s, 'case_fish');
  installPcPart(s, 'psu_850');
  installPcPart(s, 'mb_b650');
  installPcPart(s, 'cpu_i5'); // LGA1700 on AM5 -> mismatch!
  installPcPart(s, 'cool_tower');
  installPcPart(s, 'ram_32');
  installPcPart(s, 'ssd_2t');
  installPcPart(s, 'gpu_4070ti');
  const badEval = evaluatePc(s.city.myPc);
  assert.equal(badEval.ok, false);
  assert.ok(badEval.issues.some((m) => m.includes('接口不兼容')));
  assert.ok(badEval.issues.some((m) => m.includes('硅脂')));
  assert.ok(badEval.issues.some((m) => m.includes('未插线')));

  // Fix CPU socket, apply thermal paste, wire all 4 cables, close side panel -> POST PASS!
  s.city.myPc.cooler = null;
  s.city.myPc.cpu = 'cpu_r5';
  s.city.myPc.thermalPaste = true;
  s.city.myPc.cooler = 'cool_tower';
  s.city.myPc.cables = { atx24: true, cpu8: true, gpuPcie: true, frontPanel: true };
  s.city.myPc.sideOpen = false;
  const goodEval = evaluatePc(s.city.myPc);
  assert.equal(goodEval.ok, true);
  assert.ok(goodEval.score > 9000);
  s.city.myPc.booted = true;
  s.city.myPc.score = goodEval.score;
  assert.ok(homeAction(s, 'pcRender').pay > 2);

  // Customer PC order payout
  s.city.pcOrders[0] = { id: 'o', title: 'test', minScore: 4500, socket: 'AM5', reward: 20, desc: '' };
  const cOrd = completePcOrder(s, 0);
  assert.ok(cOrd && cOrd.total > 20);

  // 6. Enterable 3D interiors & floatPops setting + Return-to-camp conversion + restore() roundtrip
  assert.equal(ENTERABLE_INTERIORS.length, 6);
  for (const id of ['tea', 'pcshop', 'bank', 'hospital', 'arcade', 'home']) {
    assert.equal(enterInterior(s, id), true);
    assert.equal(s.cityMode, id);
    assert.equal(exitInterior(s), id);
    assert.equal(s.cityMode, 'city');
  }
  s.floatPops = false;
  const beforeBack = cityCoins(s);
  const back = returnFromCity(s);
  assert.equal(s.cityMode, 'camp');
  assert.equal(back.city, beforeBack);
  assert.equal(Math.floor(back.gold / 10_000) / 100, beforeBack);
  const loaded = restore(JSON.parse(JSON.stringify(s)));
  assert.equal(loaded.rail.built, true);
  assert.equal(loaded.city.house, 'studio');
  assert.equal(loaded.floatPops, false);
  assert.ok(loaded.city.furniture.includes('desk'));
});
