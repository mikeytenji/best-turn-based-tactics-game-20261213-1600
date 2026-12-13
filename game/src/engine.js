// Sunspire Tactics engine: grid, movement, forecast, combat, status and enemy AI.
import { TERRAIN, HERO_CLASSES, ENEMY_KINDS, MISSIONS, HERO_STARTS } from './data.js';

export const COLS = 12;
export const ROWS = 9;
export const keyOf = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let nextId = 1;
export function makeUnit(kind, side, x, y, base) {
  return {
    id: nextId++, kind, side, x, y,
    name: base.name, icon: base.icon, color: base.color,
    hp: base.hp, maxHp: base.hp, atk: base.atk, def: base.def,
    move: base.move, range: base.range, hit: base.hit,
    ability: base.ability || '', abilityText: base.abilityText || '',
    cooldownMax: base.cooldown || 0, cooldown: 0,
    moved: false, acted: false, shield: 0,
    status: { burn: 0, poison: 0, stun: 0, slow: 0 },
  };
}

export function createGame(missionIndex = 0, seed = 20261214, mode = 'campaign') {
  nextId = 1;
  const mission = MISSIONS[Math.min(missionIndex, MISSIONS.length - 1)];
  const heroes = HERO_CLASSES.map((c, i) => makeUnit(c.id, 'hero', HERO_STARTS[i][0], HERO_STARTS[i][1], c));
  let foes;
  if (mode === 'skirmish' || mode === 'endless') {
    const rng = seededRng(seed);
    const kinds = Object.keys(ENEMY_KINDS).filter((k) => k !== 'boss');
    foes = [];
    for (let i = 0; i < 7; i++) {
      const kind = kinds[Math.floor(rng() * kinds.length)];
      foes.push(makeUnit(kind, 'foe', 8 + Math.floor(rng() * 4), Math.floor(rng() * ROWS), ENEMY_KINDS[kind]));
    }
  } else {
    foes = mission.foes.map(([kind, x, y]) => makeUnit(kind, 'foe', x, y, ENEMY_KINDS[kind]));
  }
  return {
    missionIndex, mode, seed, map: mission.map.slice(),
    missionName: mode === 'campaign' ? mission.name : (mode === 'endless' ? 'Endless Dawn — Wave 1' : 'Daily Skirmish · seed ' + seed),
    goal: mode === 'campaign' ? mission.goal : 'Defeat every enemy on the map',
    units: heroes.concat(foes), turn: 1, phase: 'player', wave: 1,
    rng: seededRng(seed), log: ['Mission started: ' + mission.name],
    stats: { damage: 0, kills: 0, heals: 0, turns: 1, abilities: 0 },
    over: null,
  };
}

export const terrainAt = (game, x, y) => TERRAIN[game.map[y][x]];
export const unitAt = (game, x, y) => game.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
export const alive = (game, side) => game.units.filter((u) => u.hp > 0 && u.side === side);

export function reachableTiles(game, unit) {
  const budget = unit.move - (unit.status.slow > 0 ? 2 : 0);
  const best = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  best.set(keyOf(unit.x, unit.y), 0);
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const t = terrainAt(game, x, y);
      if (t.cost > 90) continue;
      const occ = unitAt(game, x, y);
      if (occ && occ.side !== unit.side) continue;
      const cost = cur.cost + t.cost;
      if (cost > budget) continue;
      if (best.has(keyOf(x, y)) && best.get(keyOf(x, y)) <= cost) continue;
      best.set(keyOf(x, y), cost);
      queue.push({ x, y, cost });
    }
  }
  const out = new Map();
  for (const [k, cost] of best) {
    const [x, y] = k.split(',').map(Number);
    if (!unitAt(game, x, y) || (x === unit.x && y === unit.y)) out.set(k, cost);
  }
  return out;
}

export function attackTiles(game, unit, fromX = unit.x, fromY = unit.y, range = unit.range) {
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - fromX) + Math.abs(y - fromY);
    if (d >= 1 && d <= range) out.push(keyOf(x, y));
  }
  return out;
}

export function forecast(game, attacker, defender, ignoreCover = false) {
  const t = terrainAt(game, defender.x, defender.y);
  const high = terrainAt(game, attacker.x, attacker.y).elev - t.elev;
  const cover = ignoreCover ? 0 : t.cover;
  const hit = Math.max(35, Math.min(99, attacker.hit - cover + high * 10));
  const dmg = Math.max(1, attacker.atk - defender.def + high * 2);
  const crit = 10 + (attacker.kind === 'rogue' ? 15 : 0);
  return { hit, dmg, crit, cover, high, kill: dmg >= defender.hp + defender.shield };
}

export function applyDamage(game, target, amount, source) {
  let left = amount;
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, left);
    target.shield -= absorbed;
    left -= absorbed;
  }
  target.hp = Math.max(0, target.hp - left);
  if (source && source.side === 'hero') game.stats.damage += amount;
  if (target.hp === 0 && target.side === 'foe') game.stats.kills += 1;
  return left;
}

export function resolveAttack(game, attacker, defender, ignoreCover = false) {
  const f = forecast(game, attacker, defender, ignoreCover);
  const roll = Math.floor(game.rng() * 100);
  attacker.acted = true;
  if (roll >= f.hit) {
    const why = f.cover > 0 ? 'cover (' + terrainAt(game, defender.x, defender.y).name + ' -' + f.cover + '%)' : 'a sidestep';
    game.log.unshift(attacker.name + ' missed ' + defender.name + ' — ' + why + ' saved them (' + f.hit + '% hit).');
    return { hit: false, dmg: 0, forecast: f };
  }
  const crit = Math.floor(game.rng() * 100) < f.crit;
  const dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
  applyDamage(game, defender, dmg, attacker);
  game.log.unshift(attacker.name + (crit ? ' CRIT ' : ' hit ') + defender.name + ' for ' + dmg + (defender.hp === 0 ? ' — defeated!' : ' (' + defender.hp + ' HP left).'));
  checkEnd(game);
  return { hit: true, dmg, crit, forecast: f };
}

export function moveUnit(game, unit, x, y) {
  const reach = reachableTiles(game, unit);
  if (!reach.has(keyOf(x, y))) return false;
  unit.x = x; unit.y = y; unit.moved = true;
  const t = terrainAt(game, x, y);
  if (t.hazard) { applyDamage(game, unit, t.hazard, null); game.log.unshift(unit.name + ' crossed Ember Crack: -' + t.hazard + ' HP.'); }
  if (t.heal && unit.hp > 0) { unit.hp = Math.min(unit.maxHp, unit.hp + t.heal); game.log.unshift(unit.name + ' rests at the Sun Shrine: +' + t.heal + ' HP.'); }
  checkEnd(game);
  return true;
}

export function useAbility(game, unit, target) {
  if (unit.cooldown > 0 || unit.acted) return false;
  unit.cooldown = unit.cooldownMax;
  unit.acted = true;
  game.stats.abilities += 1;
  const foesNear = (cx, cy, r) => alive(game, 'foe').filter((u) => Math.abs(u.x - cx) + Math.abs(u.y - cy) <= r);
  if (unit.kind === 'vanguard') {
    unit.shield += 10;
    game.log.unshift('Vanguard raises Shield Wall: +10 shield.');
  } else if (unit.kind === 'lancer' && target) {
    resolveAttack(game, unit, target, true);
    unit.acted = true;
  } else if (unit.kind === 'archer' && target) {
    for (const foe of foesNear(target.x, target.y, 1)) applyDamage(game, foe, 6, unit);
    game.log.unshift('Archer Rain of Arrows peppers the cluster for 6.');
  } else if (unit.kind === 'pyro' && target) {
    for (const foe of foesNear(target.x, target.y, 1)) { applyDamage(game, foe, 7, unit); foe.status.burn = 2; }
    game.log.unshift('Pyromancer Ember Nova: 7 damage and Burn.');
  } else if (unit.kind === 'cleric' && target) {
    const healed = Math.min(14, target.maxHp - target.hp);
    target.hp += healed;
    target.status = { burn: 0, poison: 0, stun: 0, slow: 0 };
    game.stats.heals += healed;
    game.log.unshift('Cleric Dawn Mend heals ' + target.name + ' +' + healed + ' and cleanses status.');
  } else if (unit.kind === 'rogue' && target) {
    const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => [target.x + dx, target.y + dy])
      .filter(([x, y]) => inBounds(x, y) && !unitAt(game, x, y) && terrainAt(game, x, y).cost < 90);
    if (spots.length) { unit.x = spots[0][0]; unit.y = spots[0][1]; }
    target.status.poison = 3;
    applyDamage(game, target, 5, unit);
    game.log.unshift('Shade Rogue Venom Step: 5 damage and Poison on ' + target.name + '.');
  } else {
    return false;
  }
  checkEnd(game);
  return true;
}

function tickStatus(game, unit) {
  if (unit.status.burn > 0) { applyDamage(game, unit, 3, null); unit.status.burn -= 1; game.log.unshift(unit.name + ' burns for 3.'); }
  if (unit.status.poison > 0) { applyDamage(game, unit, 2, null); unit.status.poison -= 1; game.log.unshift(unit.name + ' poison ticks for 2.'); }
  if (unit.status.slow > 0) unit.status.slow -= 1;
  if (unit.cooldown > 0) unit.cooldown -= 1;
}

export function checkEnd(game) {
  if (game.over) return game.over;
  if (alive(game, 'hero').length === 0) game.over = 'defeat';
  else if (alive(game, 'foe').length === 0) {
    if (game.mode === 'endless') {
      game.wave += 1;
      game.missionName = 'Endless Dawn — Wave ' + game.wave;
      const kinds = Object.keys(ENEMY_KINDS);
      for (let i = 0; i < 5 + game.wave; i++) {
        const kind = kinds[Math.floor(game.rng() * kinds.length)];
        game.units.push(makeUnit(kind, 'foe', 9 + (i % 3), (i * 2) % ROWS, ENEMY_KINDS[kind]));
      }
      game.log.unshift('Wave cleared! Wave ' + game.wave + ' arrives.');
    } else game.over = 'victory';
  }
  return game.over;
}

export function scoreGame(game) {
  const heroesLeft = alive(game, 'hero').length;
  const hpLeft = alive(game, 'hero').reduce((s, u) => s + u.hp, 0);
  const score = game.stats.kills * 300 + game.stats.damage * 12 + game.stats.heals * 8
    + heroesLeft * 250 + hpLeft * 4 + Math.max(0, 12 - game.turn) * 120;
  const grade = score >= 4200 ? 'S' : score >= 3400 ? 'A' : score >= 2600 ? 'B' : score >= 1800 ? 'C' : 'D';
  return { score, grade, heroesLeft };
}

export function enemyTurn(game) {
  game.phase = 'enemy';
  for (const foe of alive(game, 'foe')) {
    if (game.over) break;
    tickStatus(game, foe);
    if (foe.hp <= 0) continue;
    if (foe.status.stun > 0) { foe.status.stun -= 1; game.log.unshift(foe.name + ' is stunned and skips its turn.'); continue; }
    const heroes = alive(game, 'hero');
    if (!heroes.length) break;
    heroes.sort((a, b) => (a.hp + dist(foe, a) * 4) - (b.hp + dist(foe, b) * 4));
    const target = heroes[0];
    if (dist(foe, target) > foe.range) {
      const reach = reachableTiles(game, foe);
      let bestTile = null, bestScore = 1e9;
      for (const k of reach.keys()) {
        const [x, y] = k.split(',').map(Number);
        const d = Math.abs(x - target.x) + Math.abs(y - target.y);
        const coverBonus = terrainAt(game, x, y).cover / 20;
        const score = d - coverBonus + (terrainAt(game, x, y).hazard ? 3 : 0);
        if (score < bestScore) { bestScore = score; bestTile = { x, y }; }
      }
      if (bestTile) { foe.x = bestTile.x; foe.y = bestTile.y; }
    }
    const inRange = alive(game, 'hero').filter((h) => dist(foe, h) <= foe.range)
      .sort((a, b) => a.hp - b.hp)[0];
    if (inRange) resolveAttack(game, foe, inRange);
  }
  checkEnd(game);
  if (!game.over) {
    game.turn += 1;
    game.stats.turns = game.turn;
    game.phase = 'player';
    for (const hero of alive(game, 'hero')) {
      tickStatus(game, hero);
      hero.moved = false;
      hero.acted = false;
    }
    game.log.unshift('— Turn ' + game.turn + ': your move, Commander. —');
  }
  return game;
}

export function endPlayerTurn(game) {
  for (const hero of alive(game, 'hero')) { hero.moved = true; hero.acted = true; }
  return enemyTurn(game);
}
