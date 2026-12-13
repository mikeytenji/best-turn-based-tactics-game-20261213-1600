// Sunspire Tactics rendering: poster, board, unit panel, forecast and end screen.
import { TERRAIN, HERO_CLASSES, MISSIONS } from './data.js';
import { COLS, ROWS, keyOf, terrainAt, unitAt, alive, reachableTiles, attackTiles, forecast, scoreGame } from './engine.js';

export const el = (id) => document.getElementById(id);

export function showScreen(name) {
  for (const id of ['title-screen', 'battle-screen', 'end-screen']) {
    el(id).classList.toggle('hidden', id !== name);
  }
}

export function renderPoster(onMission) {
  el('hero-cards').innerHTML = HERO_CLASSES.map((c) =>
    '<div class="hero-card" style="background:' + c.color + '"><b>' + c.icon + ' ' + c.name + '</b>' +
    '<small>HP ' + c.hp + ' · ATK ' + c.atk + ' · MOVE ' + c.move + ' · RNG ' + c.range + '</small>' +
    '<small>★ ' + c.ability + ': ' + c.abilityText + '</small></div>').join('');
  el('terrain-legend').innerHTML = Object.values(TERRAIN).map((t) =>
    '<span style="background:' + t.color + '">' + (t.icon || '·') + ' ' + t.name +
    (t.cover ? ' +' + t.cover + '% cover' : '') + (t.elev ? ' high ground' : '') +
    (t.hazard ? ' hazard' : '') + (t.heal ? ' heal' : '') + '</span>').join('');
  el('mission-list').innerHTML = '';
  MISSIONS.forEach((m, i) => {
    const b = document.createElement('button');
    b.textContent = m.name + ' — ' + m.foes.length + ' foes';
    b.addEventListener('click', () => onMission(i));
    el('mission-list').appendChild(b);
  });
}

function statusTags(unit) {
  const tags = [];
  if (unit.shield > 0) tags.push('🛡' + unit.shield);
  if (unit.status.burn > 0) tags.push('🔥');
  if (unit.status.poison > 0) tags.push('☠');
  if (unit.status.stun > 0) tags.push('💫');
  if (unit.status.slow > 0) tags.push('🐌');
  return tags.join(' ');
}

export function renderBattle(state, handlers) {
  const game = state.game;
  el('mission-name').textContent = game.missionName;
  el('mission-goal').textContent = 'Goal: ' + game.goal + ' · Foes left: ' + alive(game, 'foe').length +
    ' · Heroes standing: ' + alive(game, 'hero').length + '/6';
  const banner = el('turn-banner');
  banner.textContent = 'TURN ' + game.turn + (game.phase === 'player' ? ' · YOUR MOVE' : ' · ENEMY TURN');
  banner.classList.toggle('enemy', game.phase !== 'player');

  const selected = state.selected;
  const moveSet = selected && !selected.moved && !selected.acted ? reachableTiles(game, selected) : new Map();
  const range = state.abilityArmed && selected && selected.kind === 'lancer' ? 2 : (selected ? selected.range : 0);
  const attackSet = new Set(selected && !selected.acted ? attackTiles(game, selected, selected.x, selected.y, range) : []);

  const board = el('board');
  board.innerHTML = '';
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const t = terrainAt(game, x, y);
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.style.background = (x + y) % 2 === 0 ? t.color : t.dark;
      tile.title = t.name + (t.cover ? ' — ' + t.cover + '% cover' : '') + (t.elev ? ' — high ground' : '');
      if (moveSet.has(keyOf(x, y))) tile.classList.add('move-range');
      if (attackSet.has(keyOf(x, y))) tile.classList.add('attack-range');
      if (state.cursor.x === x && state.cursor.y === y) tile.classList.add('cursor');
      tile.innerHTML = '<span class="terrain-icon">' + t.icon + '</span>';
      const unit = unitAt(game, x, y);
      if (unit) {
        const pct = Math.round((unit.hp / unit.maxHp) * 100);
        const tags = statusTags(unit);
        tile.innerHTML += (tags ? '<span class="status-tag">' + tags + '</span>' : '') +
          '<div class="unit ' + unit.side + (selected && unit.id === selected.id ? ' selected' : '') +
          (unit.side === 'hero' && unit.acted ? ' done' : '') + '" style="background:' + unit.color + '">' +
          '<span class="uicon">' + unit.icon + '</span><span class="uhp">' + unit.hp + '/' + unit.maxHp + '</span></div>' +
          '<div class="hpbar"><i class="' + (pct <= 35 ? 'low' : '') + '" style="width:' + pct + '%"></i></div>';
      }
      tile.addEventListener('click', () => handlers.onTile(x, y));
      tile.addEventListener('mouseenter', () => handlers.onHover(x, y));
      board.appendChild(tile);
    }
  }
  renderTurnOrder(game);
  renderUnitPanel(state, handlers);
  renderForecast(state);
  el('battle-log').innerHTML = game.log.slice(0, 7).map((line) => '<div>' + line + '</div>').join('');
}

function renderTurnOrder(game) {
  const chips = game.units.filter((u) => u.hp > 0).map((u) =>
    '<span class="order-chip' + (u.side === 'hero' && u.acted ? ' done' : '') +
    '" style="background:' + u.color + '">' + u.icon + ' ' + u.name.split(' ')[0] + '</span>');
  el('turn-order').innerHTML = chips.join('');
}

function renderUnitPanel(state, handlers) {
  const unit = state.selected || state.hoverUnit;
  const panel = el('unit-panel');
  if (!unit) {
    panel.innerHTML = '<div class="unit-title">Select a hero</div><p>Click a blue hero, or press Tab / 1–6. ' +
      'Blue tiles show movement, red tiles show attack range. Hover any foe to preview damage before you commit.</p>';
    return;
  }
  const t = terrainAt(state.game, unit.x, unit.y);
  const tags = statusTags(unit);
  let html = '<div class="unit-title" style="color:' + unit.color + '">' + unit.icon + ' ' + unit.name +
    (unit.side === 'foe' ? ' (enemy)' : '') + '</div>' +
    '<div>Standing on <b>' + t.name + '</b>' + (t.cover ? ' · ' + t.cover + '% cover' : '') +
    (t.elev ? ' · high ground +hit' : '') + (tags ? ' · ' + tags : '') + '</div>' +
    '<div class="stat-grid">' +
    '<div><b>' + unit.hp + '/' + unit.maxHp + '</b>HP</div>' +
    '<div><b>' + unit.atk + '</b>ATK</div>' +
    '<div><b>' + unit.def + '</b>DEF</div>' +
    '<div><b>' + unit.move + '</b>MOVE</div>' +
    '<div><b>' + unit.range + '</b>RANGE</div>' +
    '<div><b>' + unit.hit + '%</b>HIT</div>' +
    '<div><b>' + (unit.moved ? 'used' : 'ready') + '</b>MOVE AP</div>' +
    '<div><b>' + (unit.acted ? 'used' : 'ready') + '</b>ACTION AP</div></div>';
  if (unit.side === 'hero' && unit.ability) {
    const cd = unit.cooldown > 0;
    html += '<button id="ability-btn" class="ability-btn' + (state.abilityArmed ? ' armed' : '') + '"' +
      (cd || unit.acted ? ' disabled' : '') + '>★ ' + unit.ability + (cd ? ' (cooldown ' + unit.cooldown + ')' : ' (Q)') +
      '<br><small>' + unit.abilityText + '</small></button>';
  }
  panel.innerHTML = html;
  const btn = el('ability-btn');
  if (btn) btn.addEventListener('click', () => handlers.onAbility());
}

function renderForecast(state) {
  const panel = el('forecast-panel');
  const { game, selected, hoverUnit } = state;
  if (selected && hoverUnit && hoverUnit.side === 'foe' && selected.side === 'hero') {
    const f = forecast(game, selected, hoverUnit, state.abilityArmed && selected.kind === 'lancer');
    const inRange = Math.abs(selected.x - hoverUnit.x) + Math.abs(selected.y - hoverUnit.y) <= selected.range;
    panel.innerHTML = '<div class="fc-title">⚔ Damage forecast</div>' +
      '<div>' + selected.name + ' → ' + hoverUnit.name + (inRange ? '' : ' <b>(out of range — move closer)</b>') + '</div>' +
      '<div><span class="fc-big">' + f.dmg + ' dmg</span> · <b>' + f.hit + '%</b> to hit · <b>' + f.crit + '%</b> crit</div>' +
      '<div>' + (f.cover ? 'Cover blocks ' + f.cover + '% · ' : 'No cover · ') +
      (f.high > 0 ? 'High ground bonus · ' : f.high < 0 ? 'Attacking uphill · ' : '') +
      (f.kill ? '<b>LETHAL — this defeats the foe!</b>' : 'Foe would survive at ' + Math.max(0, hoverUnit.hp - f.dmg) + ' HP.') + '</div>' +
      '<div><small>Click the foe to attack. A miss tells you why in the battle log.</small></div>';
  } else {
    panel.innerHTML = '<div class="fc-title">⚔ Damage forecast</div><p>Select a hero, then hover an enemy: ' +
      'exact damage, hit %, crit %, cover and high-ground effects appear here before you attack. ' +
      'Positioning is the weapon — forests and ruins protect, hills empower.</p>';
  }
}

export function renderEnd(game) {
  const result = scoreGame(game);
  const win = game.over === 'victory';
  el('end-kicker').textContent = game.missionName.toUpperCase();
  el('end-title').textContent = win ? 'VICTORY!' : 'DEFEAT';
  el('end-grade').textContent = win ? result.grade : '—';
  el('end-grade').style.color = win ? '#16a34a' : '#dc2626';
  el('end-score').textContent = result.score.toLocaleString('en-US') + ' pts';
  el('end-stats').innerHTML =
    '<div><b>' + game.stats.kills + '</b>foes defeated</div>' +
    '<div><b>' + game.turn + '</b>turns taken</div>' +
    '<div><b>' + result.heroesLeft + '/6</b>heroes standing</div>' +
    '<div><b>' + game.stats.damage + '</b>damage dealt</div>' +
    '<div><b>' + game.stats.heals + '</b>HP healed</div>' +
    '<div><b>' + game.stats.abilities + '</b>abilities used</div>';
  el('next-btn').style.display = win && game.mode === 'campaign' && game.missionIndex < MISSIONS.length - 1 ? '' : 'none';
}
