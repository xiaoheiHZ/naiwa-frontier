import { enemyStats, playerStats, zones } from './rules.js';
export function applyPeerState(d, update) {
  if (
    update?.mode !== 'online' ||
    !Number.isInteger(update.round) ||
    update.round < 1 ||
    update.round > 120 ||
    ![0, 1].includes(update.turn) ||
    ![0, 1, null].includes(update.winner)
  )
    return false;
  const pair = (a, fn) => Array.isArray(a) && a.length === 2 && a.every(fn),
    isBool = (b) => typeof b === 'boolean';
  if (
    !pair(update.hp, (n) => Number.isInteger(n) && n >= 0 && n <= 85) ||
    !pair(update.shield, isBool) ||
    !pair(update.guarded, isBool)
  )
    return false;
  const l = update.last;
  if (
    l &&
    (![0, 1].includes(l.side) ||
      !Number.isFinite(l.quality) ||
      l.quality < 0 ||
      l.quality > 1 ||
      !Number.isInteger(l.damage) ||
      l.damage < 1 ||
      l.damage > 60 ||
      !Number.isInteger(l.id) ||
      l.id < 1 ||
      l.id > 240)
  )
    return false;
  d.round = update.round;
  d.turn = update.turn;
  d.winner = update.winner;
  d.hp = [...update.hp];
  d.shield = [...update.shield];
  d.guarded = [...update.guarded];
  d.last = l
    ? { side: l.side, quality: l.quality, damage: l.damage, id: l.id, shield: l.shield === true }
    : null;
  return true;
}
export class Duel {
  constructor(s, mode, index = 0) {
    this.mode = mode;
    this.index = index;
    this.round = 1;
    this.turn = 0;
    this.winner = null;
    this.last = null;
    const a = mode === 'pve' ? playerStats(s) : { hp: 85, attack: 23 },
      b = mode === 'pve' ? enemyStats(s, index) : { ...a };
    this.names =
      mode === 'pve' ? ['巡林矿工', zones[s.zone].enemies[index]] : ['青队奶蛙', '赤队奶蛙'];
    this.hp = [a.hp, b.hp];
    this.max = [...this.hp];
    this.atk = [a.attack, b.attack];
    this.critBonus = mode === 'pve' ? 0.15 * (s.relics?.scope || 0) : 0;
    this.shield = [true, true];
    this.guarded = [false, false];
  }
  shoot(quality, useShield) {
    if (this.winner !== null) return;
    const side = this.turn,
      other = 1 - side,
      q = Math.min(1, Math.max(0, Number(quality) || 0));
    if (useShield && this.shield[side]) {
      this.shield[side] = false;
      this.guarded[side] = true;
    }
    const shield = this.guarded[other];
    this.guarded[other] = false;
    const critExtra = q > 0.91 ? 0.23 + (side === 0 ? this.critBonus : 0) : 0;
    const damage = Math.max(
      1,
      Math.round(this.atk[side] * (0.54 + q * 0.84 + critExtra) * (shield ? 0.52 : 1)),
    );
    this.hp[other] = Math.max(0, this.hp[other] - damage);
    this.last = { side, quality: q, damage, shield, id: (this.last?.id || 0) + 1 };
    if (this.hp[other] === 0) this.winner = side;
    else {
      this.turn = other;
      if (!other) this.round++;
    }
  }
}
