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
} from '../src/rules.js';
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

test('trade, paid training and brick income use the current area', () => {
  const s = fresh();
  s.bag = { 0: 3, 2: 1 };
  assert.equal(sell(s, 0), 30);
  assert.equal(sell(s), 68);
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
