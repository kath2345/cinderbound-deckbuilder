// Cinderbound rendering: builds every screen as DOM from game state.
// Screens: title, help, map, combat, reward, rest, shop, event, treasure,
// victory, defeat, plus a deck overlay. main.js owns state and passes an
// actions object; this file never mutates the run.

import { cardDef, RELICS } from './cards.js';
import { intentText } from './enemies.js';
import { ROOM_TYPES, reachableRooms } from './map.js';

export const SPRITES = {
  hero: '🤺', imp: '👺', wolf: '🐺', golem: '🗿', witch: '🧙‍♀️', knight: '♞',
  bat: '🦇', brute: '👹', wraith: '👻', sovereign: '🫅',
};

function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

export function renderTopbar(state, actions) {
  const bar = document.getElementById('topbar');
  bar.innerHTML = '';
  bar.appendChild(el('span', 'brand', '🔥 CINDERBOUND'));
  const run = state.run;
  if (run) {
    const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
    const hp = el('span', 'stat', '❤️ <span class="hpbar"><i style="width:' + hpPct + '%"></i><b>' +
      run.hp + ' / ' + run.maxHp + '</b></span>');
    bar.appendChild(hp);
    bar.appendChild(el('span', 'stat', '🪙 <b>' + run.gold + '</b>'));
    bar.appendChild(el('span', 'stat', '🗼 Floor <b>' + Math.max(1, run.floor) + ' / 9</b>'));
    for (const id of run.relics) {
      const relic = RELICS[id];
      const chip = el('span', 'relic-chip', relic.glyph + ' ' + relic.name);
      chip.title = relic.text;
      bar.appendChild(chip);
    }
  }
  bar.appendChild(el('span', 'spacer'));
  if (run) {
    const deckBtn = el('button', 'icon-btn', '🂠 Deck (' + run.deck.length + ')');
    deckBtn.onclick = () => actions.showDeck();
    bar.appendChild(deckBtn);
    const mapBtn = el('button', 'icon-btn', '🗺 Map');
    mapBtn.onclick = () => actions.peekMap();
    bar.appendChild(mapBtn);
  }
  const muteBtn = el('button', 'icon-btn', state.muted ? '🔇 Sound' : '🔊 Sound');
  muteBtn.onclick = () => actions.toggleMute();
  bar.appendChild(muteBtn);
}

export function cardElement(card, opts = {}) {
  const def = cardDef(card.id, card.upgraded);
  const node = el('div', 'card ' + def.type + ' ' + def.rarity + (opts.unplayable ? ' unplayable' : '') +
    (opts.selected ? ' selected' : '') + (opts.pickable ? ' pickable' : ''));
  const artBg = 'background: radial-gradient(120% 130% at 50% 0%, hsl(' + def.hue + ' 85% 62%), ' +
    'hsl(' + def.hue + ' 70% 34%) 58%, hsl(' + def.hue + ' 65% 18%))';
  node.innerHTML =
    '<div class="cost">' + def.cost + '</div>' +
    '<div class="card-name">' + def.name + '</div>' +
    '<div class="art" style="' + artBg + '">' + def.glyph + '</div>' +
    '<div class="card-type">' + def.type + ' · ' + def.rarity + '</div>' +
    '<div class="card-text">' + def.text + '</div>' +
    (opts.keyHint ? '<div class="key-hint">[' + opts.keyHint + ']</div>' : '');
  if (opts.onClick) node.onclick = opts.onClick;
  if (opts.transform) node.style.transform = opts.transform;
  if (opts.zIndex !== undefined) node.style.zIndex = opts.zIndex;
  return node;
}

function statusChips(combatant, isHero, combat) {
  const row = el('div', 'status-row');
  const add = (text, cls) => row.appendChild(el('span', 'status-chip ' + cls, text));
  const block = isHero ? combat.block : combatant.block;
  if (block > 0) add('🛡 ' + block + ' Block', 'block-chip');
  const strength = isHero ? combat.strength : combatant.strength;
  if (strength) add('💪 +' + strength + ' Str', strength > 0 ? 'good' : 'bad');
  if (!isHero && combatant.burn > 0) add('🔥 ' + combatant.burn + ' Burn', 'bad');
  if (!isHero && combatant.weak > 0) add('🥀 ' + combatant.weak + ' Weak', 'bad');
  if (!isHero && combatant.vuln > 0) add('💢 ' + combatant.vuln + ' Vuln', 'bad');
  if (isHero && combat.plated > 0) add('⬣ ' + combat.plated + ' Plated', 'good');
  if (isHero && combat.regen > 0) add('💚 +' + combat.regen + '/turn', 'good');
  return row;
}

function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.round((hp / maxHp) * 100));
  return '<span class="hpbar mini-hp ' + cls + '"><i style="width:' + pct + '%"></i><b>' +
    hp + ' / ' + maxHp + '</b></span>';
}

export function renderCombat(state, actions) {
  const { run, combat } = state;
  const app = document.getElementById('app');
  app.innerHTML = '';
  const screen = el('div', 'screen');
  const field = el('div', 'battlefield');
  field.appendChild(el('div', 'ground'));

  const kindLabel = combat.kind === 'boss' ? '👑 THE ASH SOVEREIGN' :
    combat.kind === 'elite' ? '☠ ELITE — Floor ' + run.floor : '⚔ Floor ' + run.floor;
  field.appendChild(el('div', 'turn-banner', kindLabel +
    '<small>Turn ' + combat.turn + ' · your move — play cards, then End Turn</small>'));

  // Hero
  const hero = el('div', 'combatant hero' + (state.heroFlash ? ' flash' : '') + (state.heroLunge ? ' lunge' : ''));
  hero.id = 'hero';
  hero.innerHTML = '<span class="sprite">' + SPRITES.hero + '</span>' +
    '<span class="nameplate">The Ember Knight</span><br>' + hpBar(run.hp, run.maxHp);
  hero.appendChild(statusChips(null, true, combat));
  field.appendChild(hero);

  // Enemies, spread across the right side
  const living = combat.enemies;
  living.forEach((enemy, i) => {
    const node = el('div', 'combatant enemy' + (enemy.dead ? ' dead' : '') +
      (enemy.flash ? ' flash' : '') + (state.selectedCard !== null ? ' targetable' : ''));
    node.id = 'enemy-' + i;
    const spread = living.length === 1 ? 68 : living.length === 2 ? 56 + i * 24 : 47 + i * 21;
    node.style.left = 'calc(' + spread + '% - 115px)';
    node.style.transform = 'scale(' + enemy.scale + ')';
    const calm = enemy.intent && enemy.intent.kind !== 'attack';
    node.innerHTML =
      '<span class="intent' + (calm ? ' calm' : '') + '">' + intentText(enemy) +
      '<span class="intent-label">' + (enemy.intent ? enemy.intent.label : '') + '</span></span><br>' +
      '<span class="sprite">' + SPRITES[enemy.shape] + '</span>' +
      '<span class="nameplate">' + enemy.name + '</span><br>' + hpBar(enemy.hp, enemy.maxHp);
    node.appendChild(statusChips(enemy, false, combat));
    node.onclick = () => actions.clickEnemy(enemy);
    field.appendChild(node);
  });
  screen.appendChild(field);

  if (state.selectedCard !== null) {
    screen.appendChild(el('div', 'target-hint', '🎯 Choose a target — click an enemy (Esc to cancel)'));
  }

  // Hand zone: energy orb, piles, fanned hand, end turn
  const zone = el('div', 'hand-zone');
  zone.innerHTML = '<div class="energy-orb"><b>' + combat.energy + '/' + combat.maxEnergy +
    '</b><small>ENERGY</small></div>';
  const drawPile = el('div', 'pile draw-pile',
    '<div class="pile-stack">🂠</div><small>Draw pile · ' + combat.drawPile.length + '</small>');
  drawPile.onclick = () => actions.showPile('Draw pile', combat.drawPile);
  zone.appendChild(drawPile);
  const discardPile = el('div', 'pile discard-pile',
    '<div class="pile-stack">♻</div><small>Discard · ' + combat.discardPile.length + '</small>');
  discardPile.onclick = () => actions.showPile('Discard pile', combat.discardPile);
  zone.appendChild(discardPile);
  const exhaustPile = el('div', 'pile exhaust-pile',
    '<div class="pile-stack">✦</div><small>Exhaust · ' + combat.exhaustPile.length + '</small>');
  exhaustPile.onclick = () => actions.showPile('Exhaust pile', combat.exhaustPile);
  zone.appendChild(exhaustPile);

  const hand = el('div', 'hand');
  const n = combat.hand.length;
  combat.hand.forEach((card, i) => {
    const def = cardDef(card.id, card.upgraded);
    const angle = n > 1 ? (i - (n - 1) / 2) * 4.2 : 0;
    const lift = Math.abs(i - (n - 1) / 2) * 7;
    hand.appendChild(cardElement(card, {
      unplayable: def.cost > combat.energy,
      selected: state.selectedCard === i,
      keyHint: i + 1,
      transform: 'rotate(' + angle + 'deg) translateY(' + lift + 'px)',
      zIndex: i,
      onClick: () => actions.clickCard(i),
    }));
  });
  zone.appendChild(hand);

  const endBtn = el('button', 'end-turn', 'End Turn ⏭');
  endBtn.onclick = () => actions.endTurn();
  zone.appendChild(endBtn);
  screen.appendChild(zone);
  app.appendChild(screen);
}

export function renderMap(state, actions) {
  const { run } = state;
  const app = document.getElementById('app');
  app.innerHTML = '';
  const screen = el('div', 'screen');
  const wrap = el('div', 'map-wrap');
  wrap.appendChild(el('div', 'map-title', '🗼 THE ASH TOWER'));
  wrap.appendChild(el('div', 'map-sub',
    run.currentRoom ? 'Choose your road upward — the Sovereign waits at the crown.'
      : 'Pick a door to begin the climb. Elites guard relics; campfires mend and sharpen.'));

  const reachable = new Set(reachableRooms(run.map, run.currentRoom, run.visited));
  const pos = (room) => ({
    x: room.x * 100,
    y: 90 - ((room.floor - 1) / (run.map.totalFloors - 1)) * 82,
  });
  let edges = '';
  for (const floor of run.map.floors) {
    for (const room of floor) {
      for (const linkId of room.links) {
        const target = run.map.floors.flat().find((r) => r.id === linkId);
        const a = pos(room), b = pos(target);
        const hot = room.id === run.currentRoom && reachable.has(linkId);
        edges += '<line class="map-edge' + (hot ? ' hot' : '') + '" x1="' + a.x + '" y1="' + a.y +
          '" x2="' + b.x + '" y2="' + b.y + '" vector-effect="non-scaling-stroke"/>';
      }
    }
  }
  const svg = el('div', '', '<svg class="map-svg" viewBox="0 0 100 100" preserveAspectRatio="none">' + edges + '</svg>');
  wrap.appendChild(svg.firstChild);

  for (const floor of run.map.floors) {
    for (const room of floor) {
      const type = ROOM_TYPES[room.kind];
      const p = pos(room);
      const cls = 'map-node' + (room.kind === 'boss' ? ' boss' : '') +
        (run.visited.has(room.id) ? ' visited' : '') +
        (room.id === run.currentRoom ? ' current' : '') +
        (reachable.has(room.id) && !state.mapPeek ? ' reachable' : '');
      const node = el('div', cls, '<span>' + type.icon + '</span><small>' +
        (room.kind === 'boss' ? 'BOSS' : type.label) + '</small>');
      node.style.left = p.x + '%';
      node.style.top = 'calc(74px + (100% - 74px) * ' + (p.y / 100) + ')';
      node.title = type.label + ' — floor ' + room.floor;
      if (reachable.has(room.id) && !state.mapPeek) {
        node.onclick = () => actions.enterRoom(room);
      }
      wrap.appendChild(node);
    }
  }
  const legend = el('div', 'map-legend',
    Object.values(ROOM_TYPES).slice(0, 6).map((t) => '<span>' + t.icon + ' ' + t.label + '</span>').join(' · '));
  legend.style.left = '50%';
  legend.style.transform = 'translateX(-50%)';
  legend.style.bottom = '2px';
  legend.style.whiteSpace = 'nowrap';
  wrap.appendChild(legend);
  screen.appendChild(wrap);
  if (state.mapPeek) {
    const back = el('button', 'big-btn', 'Back');
    back.style.position = 'absolute'; back.style.right = '26px'; back.style.bottom = '20px';
    back.onclick = () => actions.closePeek();
    screen.appendChild(back);
  }
  app.appendChild(screen);
}

export function renderTitle(state, actions) {
  const app = document.getElementById('app');
  app.innerHTML = '';
  const screen = el('div', 'screen');
  screen.innerHTML = '<h1 class="title">CINDERBOUND</h1>' +
    '<div class="subtitle">One knight. One deck. Nine floors of ash — and the Sovereign at the crown.</div>';
  const start = el('button', 'big-btn', '⚔ Begin the Climb');
  start.onclick = () => actions.newRun();
  screen.appendChild(start);
  const help = el('button', 'ghost-btn', 'How to play');
  help.onclick = () => actions.showHelp();
  screen.appendChild(help);
  const note = el('p', '', 'A roguelike deckbuilder · every run a new road, a new deck, a new fire.');
  note.style.cssText = 'margin-top:26px;color:#cfa878;font-style:italic';
  screen.appendChild(note);
  app.appendChild(screen);
}

export function renderHelp(state, actions) {
  const app = document.getElementById('app');
  app.innerHTML = '';
  const screen = el('div', 'screen');
  screen.style.justifyContent = 'center';
  const panel = el('div', 'panel');
  panel.innerHTML = '<h2>How to play</h2>' +
    '<p>🗺 <b>Climb the map.</b> Pick a glowing room each floor: battles, elites (relics!), ' +
    'campfires, merchants, mysteries — and the <b>Ash Sovereign</b> on floor 9.</p>' +
    '<p>🂠 <b>Build your deck.</b> Win fights to draft 1 of 3 cards. Attacks, skills and powers ' +
    'combine: stack Strength, feed Burn, hide behind Block, draw into your combo.</p>' +
    '<p>⚡ <b>Energy:</b> 3 per turn, 5 cards drawn. Click a card (or press <span class="kbd">1</span>–<span class="kbd">9</span>), ' +
    'then click an enemy to aim it. <span class="kbd">E</span> ends your turn.</p>' +
    '<p>⚔ <b>Read intents.</b> The banner over each enemy shows exactly what it will do next — ' +
    'block the big hits, race the buffers, respect the Sovereign\'s Final Pyre.</p>' +
    '<p>🔥 <b>Statuses:</b> Burn ticks down each enemy turn, Weak cuts attack damage by a quarter, ' +
    'Vulnerable makes hits land half again as hard. Death ends the run — the tower keeps your deck.</p>';
  const back = el('button', 'big-btn', 'Back');
  back.onclick = () => actions.backToTitle();
  panel.appendChild(back);
  screen.appendChild(panel);
  app.appendChild(screen);
}

export function renderReward(state, actions) {
  const app = document.getElementById('app');
  app.innerHTML = '';
  const screen = el('div', 'screen');
  const reward = state.reward;
  screen.appendChild(el('div', 'reward-head', reward.boss ? '👑 THE SOVEREIGN FALLS' : '⚔ VICTORY'));
  screen.appendChild(el('div', 'reward-sub',
    'Spoils: 🪙 ' + reward.gold + ' gold' +
    (reward.relic ? ' · ' + RELICS[reward.relic].glyph + ' ' + RELICS[reward.relic].name + ' — ' + RELICS[reward.relic].text : '') +
    ' · Choose a card for your deck'));
  const choices = el('div', 'choices');
  for (const id of reward.cards) {
    choices.appendChild(cardElement({ id, upgraded: false }, {
      pickable: true, onClick: () => actions.pickReward(id),
    }));
  }
  screen.appendChild(choices);
  const skip = el('button', 'ghost-btn', 'Skip — keep the deck lean');
  skip.onclick = () => actions.pickReward(null);
  screen.appendChild(skip);
  app.appendChild(screen);
}

export function renderChoice(state, actions) {
  // Rest / shop / event / treasure share a choice-box layout.
  const app = document.getElementById('app');
  app.innerHTML = '';
  const screen = el('div', 'screen');
  const c = state.choice;
  screen.appendChild(el('div', 'reward-head', c.title));
  screen.appendChild(el('div', 'reward-sub', c.sub));
  if (c.cards) {
    const choices = el('div', 'choices');
    for (const item of c.cards) {
      const wrap = el('div', '');
      wrap.style.textAlign = 'center';
      wrap.appendChild(cardElement({ id: item.id, upgraded: false }, {
        pickable: !item.disabled, unplayable: item.disabled,
        onClick: item.disabled ? null : () => actions.choose(item),
      }));
      wrap.appendChild(el('div', '', '<b style="color:#ffd98f">🪙 ' + item.price + '</b>'));
      choices.appendChild(wrap);
    }
    screen.appendChild(choices);
  }
  const row = el('div', 'choices');
  for (const item of c.options || []) {
    const box = el('div', 'choice-box' + (item.disabled ? ' disabled' : ''),
      '<span class="big-glyph">' + item.glyph + '</span><h3>' + item.title + '</h3><p>' + item.text + '</p>' +
      (item.price ? '<div class="price">🪙 ' + item.price + ' gold</div>' : ''));
    if (!item.disabled) box.onclick = () => actions.choose(item);
    row.appendChild(box);
  }
  screen.appendChild(row);
  if (c.leaveLabel) {
    const leave = el('button', 'ghost-btn', c.leaveLabel);
    leave.onclick = () => actions.leaveChoice();
    screen.appendChild(leave);
  }
  app.appendChild(screen);
}

export function renderEnd(state, actions) {
  const app = document.getElementById('app');
  app.innerHTML = '';
  const screen = el('div', 'screen');
  screen.style.justifyContent = 'center';
  const run = state.run;
  const won = state.screen === 'victory';
  screen.appendChild(el('div', 'reward-head', won ? '👑 THE CROWN IS COLD' : '💀 THE ASH CLAIMS YOU'));
  screen.appendChild(el('div', 'reward-sub', won
    ? 'The Ash Sovereign is ash. The tower cools, and your deck becomes legend.'
    : 'You fell on floor ' + run.floor + '. The tower keeps your deck — climb again.'));
  const stats = el('div', 'stats-row',
    '<span><b>' + run.floor + '</b>floors climbed</span>' +
    '<span><b>' + run.kills + '</b>enemies felled</span>' +
    '<span><b>' + run.cardsPlayed + '</b>cards played</span>' +
    '<span><b>' + run.deck.length + '</b>cards in deck</span>' +
    '<span><b>' + run.relics.length + '</b>relics held</span>');
  screen.appendChild(stats);
  const again = el('button', 'big-btn', '⚔ Climb Again');
  again.onclick = () => actions.newRun();
  screen.appendChild(again);
  const title = el('button', 'ghost-btn', 'Title screen');
  title.onclick = () => actions.backToTitle();
  screen.appendChild(title);
  app.appendChild(screen);
}

export function renderOverlay(state, actions) {
  const old = document.getElementById('overlay');
  if (old) old.remove();
  if (!state.overlay) return;
  const overlay = el('div', 'overlay');
  overlay.id = 'overlay';
  overlay.appendChild(el('h2', '', state.overlay.title));
  const grid = el('div', 'deck-grid');
  const sorted = [...state.overlay.cards].sort((a, b) =>
    cardDef(a.id, a.upgraded).name.localeCompare(cardDef(b.id, b.upgraded).name));
  for (const card of sorted) {
    grid.appendChild(cardElement(card, {
      pickable: !!state.overlay.onPick,
      onClick: state.overlay.onPick ? () => actions.overlayPick(card) : null,
    }));
  }
  if (sorted.length === 0) grid.appendChild(el('p', '', 'Nothing here.'));
  overlay.appendChild(grid);
  const close = el('button', 'big-btn', 'Close');
  close.style.marginTop = '22px';
  close.onclick = () => actions.closeOverlay();
  overlay.appendChild(close);
  document.getElementById('stage').appendChild(overlay);
}

export function floatText(xPct, yPct, text, cls = '') {
  const layer = document.getElementById('floaters');
  const node = el('div', 'floater ' + cls, text);
  node.style.left = xPct + '%';
  node.style.top = yPct + '%';
  layer.appendChild(node);
  setTimeout(() => node.remove(), 1100);
}

let toastTimer = null;
export function toast(text) {
  const node = document.getElementById('toast');
  node.textContent = text;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
}
