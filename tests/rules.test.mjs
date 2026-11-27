import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fresh,
  restore,
  work,
  duration,
  sell,
  wage,
  gate,
  travel,
  reward,
  level,
  upgrade,
  price,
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
