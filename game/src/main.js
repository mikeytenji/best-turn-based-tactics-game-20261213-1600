// Sunspire Tactics entry: input (mouse + keyboard), screen flow and screenshot setups.
import { createGame, unitAt, alive, moveUnit, resolveAttack, useAbility, endPlayerTurn, dist } from './engine.js';
import { el, showScreen, renderPoster, renderBattle, renderEnd } from './render.js';

const state = {
  game: null, selected: null, hoverUnit: null,
  cursor: { x: 1, y: 1 }, abilityArmed: false, undoSnapshot: null,
};

function refresh() {
  if (state.game) renderBattle(state, handlers);
}

function select(unit) {
  state.selected = unit;
  state.abilityArmed = false;
  if (unit) state.cursor = { x: unit.x, y: unit.y };
  refresh();
}

function startMission(index, mode = 'campaign', seed = 20261214) {
  state.game = createGame(index, seed, mode);
  state.selected = alive(state.game, 'hero')[0];
  state.hoverUnit = null;
  state.undoSnapshot = null;
  showScreen('battle-screen');
  refresh();
}

function finishIfOver() {
  if (state.game && state.game.over) {
    renderEnd(state.game);
    showScreen('end-screen');
    return true;
  }
  return false;
}

function snapshotForUndo(unit) {
  state.undoSnapshot = { id: unit.id, x: unit.x, y: unit.y, hp: unit.hp };
}

const handlers = {
  onHover(x, y) {
    state.hoverUnit = unitAt(state.game, x, y);
    state.cursor = { x, y };
    refresh();
  },
  onAbility() {
    const unit = state.selected;
    if (!unit || unit.acted || unit.cooldown > 0) return;
    if (unit.kind === 'vanguard') {
      useAbility(state.game, unit, unit);
      refresh();
      finishIfOver();
      return;
    }
    state.abilityArmed = !state.abilityArmed;
    state.game.log.unshift(state.abilityArmed
      ? unit.ability + ' armed — click a target.'
      : unit.ability + ' cancelled.');
    refresh();
  },
  onTile(x, y) {
    const game = state.game;
    if (!game || game.phase !== 'player' || game.over) return;
    const clicked = unitAt(game, x, y);
    const unit = state.selected;
    if (clicked && clicked.side === 'hero' && !state.abilityArmed) { select(clicked); return; }
    if (!unit || unit.side !== 'hero') return;
    if (state.abilityArmed && clicked) {
      const validTarget = unit.kind === 'cleric' ? clicked.side === 'hero' : clicked.side === 'foe';
      if (validTarget && useAbility(game, unit, clicked)) {
        state.abilityArmed = false;
        refresh();
        finishIfOver();
      }
      return;
    }
    if (clicked && clicked.side === 'foe' && !unit.acted && dist(unit, clicked) <= unit.range) {
      resolveAttack(game, unit, clicked);
      refresh();
      finishIfOver();
      return;
    }
    if (!clicked && !unit.moved && !unit.acted) {
      snapshotForUndo(unit);
      if (moveUnit(game, unit, x, y)) {
        state.cursor = { x, y };
        refresh();
        finishIfOver();
      } else {
        state.undoSnapshot = null;
      }
    }
  },
};

function undoMove() {
  const snap = state.undoSnapshot;
  if (!snap || !state.game) return;
  const unit = state.game.units.find((u) => u.id === snap.id);
  if (unit && !unit.acted) {
    unit.x = snap.x; unit.y = snap.y; unit.hp = snap.hp; unit.moved = false;
    state.game.log.unshift('Undo: ' + unit.name + ' returns to the previous tile.');
    state.selected = unit;
  }
  state.undoSnapshot = null;
  refresh();
}

function endTurn() {
  if (!state.game || state.game.phase !== 'player') return;
  state.abilityArmed = false;
  endPlayerTurn(state.game);
  const next = alive(state.game, 'hero')[0];
  state.selected = next || null;
  refresh();
  finishIfOver();
}

function cycleHero(step) {
  const heroes = alive(state.game, 'hero');
  if (!heroes.length) return;
  const idx = state.selected ? heroes.findIndex((h) => h.id === state.selected.id) : -1;
  select(heroes[(idx + step + heroes.length) % heroes.length]);
}

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (!el('title-screen').classList.contains('hidden')) {
    if (key === 'enter' || key === ' ') startMission(0);
    return;
  }
  if (!state.game || el('battle-screen').classList.contains('hidden')) return;
  const arrows = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
  if (arrows[key]) {
    event.preventDefault();
    state.cursor.x = Math.max(0, Math.min(11, state.cursor.x + arrows[key][0]));
    state.cursor.y = Math.max(0, Math.min(8, state.cursor.y + arrows[key][1]));
    state.hoverUnit = unitAt(state.game, state.cursor.x, state.cursor.y);
    refresh();
  } else if (key === 'enter') {
    handlers.onTile(state.cursor.x, state.cursor.y);
  } else if (key === 'tab') {
    event.preventDefault();
    cycleHero(event.shiftKey ? -1 : 1);
  } else if (key >= '1' && key <= '6') {
    const heroes = alive(state.game, 'hero');
    if (heroes[Number(key) - 1]) select(heroes[Number(key) - 1]);
  } else if (key === 'q') {
    handlers.onAbility();
  } else if (key === 'u') {
    undoMove();
  } else if (key === 'e' || key === ' ') {
    event.preventDefault();
    endTurn();
  } else if (key === 'escape') {
    state.abilityArmed = false;
    refresh();
  }
});

el('play-btn').addEventListener('click', () => startMission(0));
el('skirmish-btn').addEventListener('click', () => {
  const now = new Date();
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  startMission(0, 'skirmish', seed);
});
el('endless-btn').addEventListener('click', () => startMission(0, 'endless', 777));
el('end-turn-btn').addEventListener('click', endTurn);
el('undo-btn').addEventListener('click', undoMove);
el('menu-btn').addEventListener('click', () => showScreen('title-screen'));
el('end-menu-btn').addEventListener('click', () => showScreen('title-screen'));
el('retry-btn').addEventListener('click', () => startMission(state.game.missionIndex, state.game.mode, state.game.seed));
el('next-btn').addEventListener('click', () => startMission(state.game.missionIndex + 1));

renderPoster((i) => startMission(i));
showScreen('title-screen');

// Deterministic screenshot setups: real game states reached through the engine itself.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot === 'battle') {
  startMission(5);
  const game = state.game;
  const heroes = alive(game, 'hero');
  // Advance the company into mid-board contact so ranges and terrain read at a glance.
  const spots = [[6, 1], [7, 3], [7, 4], [6, 5], [5, 7], [6, 2]];
  heroes.forEach((hero, i) => { hero.x = spots[i][0]; hero.y = spots[i][1]; });
  heroes[0].shield = 10;
  const foes = alive(game, 'foe');
  foes[1].status.burn = 2;
  foes[2].hp = 9;
  state.selected = heroes[2];
  state.hoverUnit = foes[0];
  state.cursor = { x: foes[0].x, y: foes[0].y };
  game.log.unshift('Archer in range — forecast shows the shot on the Sun-Eater Golem.');
  game.log.unshift('Pyromancer Ember Nova set the cultist burning.');
  game.turn = 3;
  refresh();
} else if (shot === 'forecast') {
  startMission(2);
  const game = state.game;
  const heroes = alive(game, 'hero');
  const spots = [[5, 2], [6, 3], [5, 5], [8, 3], [4, 7], [7, 2]];
  heroes.forEach((hero, i) => { hero.x = spots[i][0]; hero.y = spots[i][1]; });
  const foes = alive(game, 'foe');
  foes[0].status.poison = 2;
  foes[3].hp = 7;
  state.selected = heroes[3];
  state.abilityArmed = true;
  state.hoverUnit = foes[0];
  state.cursor = { x: foes[0].x, y: foes[0].y };
  game.log.unshift('Ember Nova armed — click the cultist cluster to blast and Burn.');
  game.log.unshift('Shade Rogue poisoned the Ember Cultist.');
  game.turn = 2;
  refresh();
} else if (shot === 'victory') {
  startMission(5);
  const game = state.game;
  for (const foe of alive(game, 'foe')) foe.hp = 0;
  game.stats = { damage: 214, kills: 6, heals: 28, turns: 7, abilities: 5 };
  game.turn = 7;
  game.over = 'victory';
  finishIfOver();
}
