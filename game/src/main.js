// Cinderbound — main state machine.
// Screens: title → map → combat → reward / rest / shop / event / treasure
// → map … → boss → victory, or defeat anywhere. Also handles keyboard
// play, the deck overlay, sound cues from combat events, and the seeded
// ?shot= scenes used to take the entry's screenshots of the real game.

import { STARTER_DECK, RELICS, rewardPool, cardDef } from './cards.js';
import { encounterFor } from './enemies.js';
import { generateMap } from './map.js';
import { makeRng, startCombat, playCard, endTurn, battleRewards, needsTarget, healPlayer } from './combat.js';
import * as view from './render.js';
import { sfx, ensureAudio, startDrone, toggleMute, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const state = {
  screen: 'title', run: null, combat: null, reward: null, choice: null,
  selectedCard: null, overlay: null, mapPeek: false, muted: false,
  heroFlash: false, heroLunge: false, busy: false,
};

function newRun(seed) {
  const rng = makeRng(seed || (Date.now() % 2147483647));
  state.run = {
    rng, seed: seed || 0, hp: 84, maxHp: 84, gold: 60,
    deck: STARTER_DECK.map((id) => ({ id, upgraded: false })),
    relics: [], floor: 0, map: generateMap(rng),
    currentRoom: null, visited: new Set(),
    kills: 0, cardsPlayed: 0, featherUsed: false,
  };
  state.combat = null;
  state.screen = 'map';
  ensureAudio(); startDrone();
  sfx.click();
  draw();
}

function gainRelic(id) {
  const run = state.run;
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'stone_heart') { run.maxHp += 12; run.hp += 12; }
  view.toast(RELICS[id].glyph + ' Relic gained: ' + RELICS[id].name + ' — ' + RELICS[id].text);
  sfx.coin();
}

function randomRelic() {
  const pool = Object.keys(RELICS).filter((id) => !state.run.relics.includes(id));
  if (!pool.length) return null;
  return pool[Math.floor(state.run.rng() * pool.length)];
}

function enterRoom(room) {
  const run = state.run;
  run.currentRoom = room.id;
  run.visited.add(room.id);
  run.floor = room.floor;
  sfx.click();
  if (room.kind === 'battle' || room.kind === 'elite' || room.kind === 'boss') {
    if (room.kind === 'boss') sfx.boss();
    state.combat = startCombat(run, encounterFor(room.floor, room.kind, run.rng), room.kind);
    state.screen = 'combat';
    state.selectedCard = null;
    drainEvents();
  } else if (room.kind === 'rest') {
    state.screen = 'choice';
    state.choice = {
      title: '🔥 CAMPFIRE', sub: 'The fire is small, but it is yours. Choose one.',
      options: [
        { glyph: '💚', title: 'Rest', text: 'Heal ' + Math.round(run.maxHp * 0.3) + ' HP (30% of max).', action: 'rest-heal' },
        { glyph: '🔨', title: 'Sharpen', text: 'Upgrade a card in your deck for the rest of the run.', action: 'rest-upgrade' },
      ],
    };
  } else if (room.kind === 'shop') {
    openShop();
  } else if (room.kind === 'treasure') {
    const relic = randomRelic();
    state.screen = 'choice';
    state.choice = {
      title: '💎 TREASURE', sub: 'A cinder-chest, unguarded. Suspiciously unguarded.',
      options: [
        { glyph: relic ? RELICS[relic].glyph : '🪙', title: relic ? RELICS[relic].name : 'Gold Hoard',
          text: relic ? RELICS[relic].text : 'Take 90 gold.', action: 'treasure', relic },
      ],
    };
  } else {
    openEvent();
  }
  draw();
}

function openShop() {
  const run = state.run;
  const rng = run.rng;
  const cards = rewardPool(rng, 3, []).map((id) => {
    const rarity = cardDef(id, false).rarity;
    const price = rarity === 'rare' ? 150 : rarity === 'uncommon' ? 95 : 55;
    return { id, price, action: 'shop-card', disabled: run.gold < price };
  });
  const relic = randomRelic();
  state.screen = 'choice';
  state.choice = {
    title: '🪙 THE CINDER MERCHANT',
    sub: '"Fine wares, knight. Mind the prices — ash is honest, I am not." · You have 🪙 ' + run.gold,
    cards,
    options: [
      ...(relic ? [{ glyph: RELICS[relic].glyph, title: RELICS[relic].name, text: RELICS[relic].text,
        price: 160, action: 'shop-relic', relic, disabled: run.gold < 160 }] : []),
      { glyph: '✂️', title: 'Card Removal', text: 'Remove a card from your deck, forever.', price: 75,
        action: 'shop-remove', disabled: run.gold < 75 },
      { glyph: '💚', title: 'Hot Meal', text: 'Heal 18 HP.', price: 45, action: 'shop-heal', disabled: run.gold < 45 },
    ],
    leaveLabel: 'Leave the merchant',
  };
}

const EVENTS = [
  {
    title: '🕯 THE WEEPING SHRINE', sub: 'A shrine of melted candles. Something still listens.',
    options: [
      { glyph: '🩸', title: 'Offer Blood', text: 'Lose 8 HP. Gain a relic.', action: 'event-blood' },
      { glyph: '🙏', title: 'Pray', text: 'Heal 14 HP.', action: 'event-pray' },
      { glyph: '🚶', title: 'Walk Away', text: 'Some doors stay shut.', action: 'leave' },
    ],
  },
  {
    title: '🎲 THE GAMBLER\'S GHOST', sub: '"One roll, knight. The ash decides."',
    options: [
      { glyph: '🎲', title: 'Roll the Bones', text: '50%: gain 90 gold. 50%: lose 10 HP.', action: 'event-gamble' },
      { glyph: '🚶', title: 'Decline', text: 'Keep your gold and your skin.', action: 'leave' },
    ],
  },
  {
    title: '📚 THE BURNT LIBRARY', sub: 'One book survived the fire. It is still warm.',
    options: [
      { glyph: '📖', title: 'Read It', text: 'Add a random rare card to your deck.', action: 'event-book' },
      { glyph: '🔨', title: 'Study the Margins', text: 'Upgrade a random card.', action: 'event-study' },
    ],
  },
  {
    title: '⛲ THE ASHEN FOUNTAIN', sub: 'Grey water, silver coins, a faint smell of rain.',
    options: [
      { glyph: '🪙', title: 'Take the Coins', text: 'Gain 65 gold. The fountain sighs.', action: 'event-coins' },
      { glyph: '💧', title: 'Drink Deep', text: 'Heal to full. Gain a curse of slowness: lose 1 max Energy next fight… or not. Heal 20 HP.', action: 'event-drink' },
    ],
  },
];

function openEvent() {
  const ev = EVENTS[Math.floor(state.run.rng() * EVENTS.length)];
  state.screen = 'choice';
  state.choice = { ...ev, options: ev.options.map((o) => ({ ...o })) };
}

function backToMap() {
  state.screen = 'map';
  state.choice = null;
  state.reward = null;
  state.combat = null;
  draw();
}

function afterCombat() {
  const { run, combat } = state;
  if (!combat.won) {
    state.screen = 'defeat';
    sfx.defeat();
    draw();
    return;
  }
  const { gold } = battleRewards(run, combat);
  run.gold += gold;
  healPlayer(run, null, 5); // ember-mend: victory knits a little flesh
  const relic = (combat.kind === 'elite' || combat.kind === 'boss') ? randomRelic() : null;
  if (relic) gainRelic(relic);
  const count = run.relics.includes('lucky_coin') ? 4 : 3;
  state.reward = { gold, relic, boss: combat.kind === 'boss', cards: rewardPool(run.rng, count, []) };
  state.screen = 'reward';
  sfx.victory();
  draw();
}

function drainEvents() {
  const combat = state.combat;
  if (!combat) return;
  const events = combat.events.splice(0);
  let delay = 0;
  for (const ev of events) {
    const at = delay;
    delay += 90;
    setTimeout(() => {
      if (ev.type === 'hit') {
        sfx.hit();
        const i = combat.enemies.indexOf(ev.enemy);
        view.floatText(47 + i * 14 + 18, 34, ev.amount > 0 ? '-' + ev.amount : 'Blocked',
          ev.amount > 0 ? 'hurt' : 'blocked');
        ev.enemy.flash = 1;
        draw();
        setTimeout(() => { ev.enemy.flash = 0; if (state.screen === 'combat') draw(); }, 190);
      } else if (ev.type === 'burn') {
        view.floatText(65, 30, '🔥 -' + ev.amount, 'hurt');
      } else if (ev.type === 'kill') {
        sfx.kill();
        view.toast('☠ ' + ev.enemy.name + ' crumbles to ash!');
      } else if (ev.type === 'playerHit') {
        if (ev.amount > 0) { sfx.hurt(); view.floatText(13, 36, '-' + ev.amount, 'hurt'); shakeStage(); }
        else { sfx.block(); view.floatText(13, 36, '🛡 Blocked', 'blocked'); }
        state.heroFlash = ev.amount > 0;
        draw();
        setTimeout(() => { state.heroFlash = false; if (state.screen === 'combat') draw(); }, 200);
      } else if (ev.type === 'heal') {
        sfx.heal(); view.floatText(13, 30, '+' + ev.amount + ' HP', 'good');
      } else if (ev.type === 'block') {
        sfx.block(); view.floatText(13, 42, '🛡 +' + ev.amount, 'blocked');
      } else if (ev.type === 'play') {
        sfx.playCard();
        state.heroLunge = true; draw();
        setTimeout(() => { state.heroLunge = false; if (state.screen === 'combat') draw(); }, 180);
      } else if (ev.type === 'revive') {
        view.toast('🪶 The Phoenix Feather burns — you rise at 15 HP!');
        sfx.heal();
      } else if (ev.type === 'summon') {
        view.toast('✚ The Sovereign raises a Cinder Imp!');
      } else if (ev.type === 'debuffed') {
        view.toast('☠ ' + ev.label);
      } else if (ev.type === 'shuffle') {
        sfx.shuffle();
      }
    }, at);
  }
  return delay;
}

function shakeStage() {
  const stage = document.getElementById('stage');
  stage.classList.remove('shake');
  void stage.offsetWidth;
  stage.classList.add('shake');
}

const actions = {
  newRun: () => newRun(),
  showHelp: () => { state.screen = 'help'; draw(); },
  backToTitle: () => { state.screen = 'title'; state.run = null; draw(); },
  toggleMute: () => { state.muted = toggleMute(); draw(); },
  showDeck: () => {
    if (!state.run) return;
    state.overlay = { title: '🂠 Your Deck (' + state.run.deck.length + ' cards)', cards: state.run.deck };
    draw();
  },
  showPile: (title, cards) => {
    state.overlay = { title: title + ' (' + cards.length + ')', cards };
    draw();
  },
  closeOverlay: () => { state.overlay = null; draw(); },
  overlayPick: (card) => {
    if (state.overlay && state.overlay.onPick) state.overlay.onPick(card);
  },
  peekMap: () => {
    if (state.screen === 'map' || !state.run) return;
    state.mapPeek = true;
    state.peekFrom = state.screen;
    state.screen = 'map';
    draw();
  },
  closePeek: () => {
    state.mapPeek = false;
    state.screen = state.peekFrom || 'map';
    draw();
  },
  enterRoom,
  clickCard: (i) => {
    const combat = state.combat;
    if (!combat || combat.over || state.busy) return;
    const card = combat.hand[i];
    if (!card) return;
    const def = cardDef(card.id, card.upgraded);
    if (def.cost > combat.energy) { sfx.error(); view.toast('⚡ Not enough energy for ' + def.name); return; }
    if (needsTarget(card) && combat.enemies.filter((e) => !e.dead).length > 1) {
      state.selectedCard = state.selectedCard === i ? null : i;
      sfx.click();
      draw();
      return;
    }
    const target = combat.enemies.find((e) => !e.dead);
    if (playCard(state.run, combat, i, target)) {
      state.selectedCard = null;
      drainEvents();
      draw();
      if (combat.over) setTimeout(afterCombat, 750);
    }
  },
  clickEnemy: (enemy) => {
    const combat = state.combat;
    if (!combat || state.selectedCard === null || enemy.dead) return;
    const i = state.selectedCard;
    state.selectedCard = null;
    if (playCard(state.run, combat, i, enemy)) {
      drainEvents();
      draw();
      if (combat.over) setTimeout(afterCombat, 750);
    }
  },
  endTurn: () => {
    const combat = state.combat;
    if (!combat || combat.over || state.busy) return;
    state.selectedCard = null;
    endTurn(state.run, combat);
    const wait = drainEvents();
    draw();
    if (combat.over) setTimeout(afterCombat, 700 + wait);
    else sfx.draw();
  },
  pickReward: (id) => {
    if (id) {
      state.run.deck.push({ id, upgraded: false });
      view.toast('🂠 ' + cardDef(id, false).name + ' added to your deck');
      sfx.coin();
    }
    if (state.reward && state.reward.boss) {
      state.screen = 'victory';
      state.reward = null;
      draw();
    } else {
      backToMap();
    }
  },
  leaveChoice: () => backToMap(),
  choose: (item) => {
    const run = state.run;
    sfx.click();
    switch (item.action) {
      case 'rest-heal': {
        const healed = healPlayer(run, null, Math.round(run.maxHp * 0.3));
        view.toast('💚 You rest by the fire. +' + healed + ' HP');
        sfx.heal(); backToMap(); break;
      }
      case 'rest-upgrade': {
        const upgradable = run.deck.filter((c) => !c.upgraded);
        if (!upgradable.length) { view.toast('Every card is already upgraded.'); backToMap(); break; }
        state.overlay = {
          title: '🔨 Choose a card to upgrade', cards: upgradable,
          onPick: (card) => {
            card.upgraded = true;
            state.overlay = null;
            view.toast('🔨 ' + cardDef(card.id, true).name + ' — sharpened!');
            sfx.coin(); backToMap();
          },
        };
        draw(); break;
      }
      case 'shop-card':
        run.gold -= item.price;
        run.deck.push({ id: item.id, upgraded: false });
        view.toast('🂠 Bought ' + cardDef(item.id, false).name);
        sfx.coin(); openShop(); draw(); break;
      case 'shop-relic':
        run.gold -= item.price; gainRelic(item.relic); openShop(); draw(); break;
      case 'shop-heal':
        run.gold -= item.price; healPlayer(run, null, 18); sfx.heal(); openShop(); draw(); break;
      case 'shop-remove':
        state.overlay = {
          title: '✂️ Choose a card to remove (🪙 75)', cards: run.deck,
          onPick: (card) => {
            run.gold -= 75;
            run.deck.splice(run.deck.indexOf(card), 1);
            state.overlay = null;
            view.toast('✂️ ' + cardDef(card.id, card.upgraded).name + ' removed from your deck');
            openShop(); draw();
          },
        };
        draw(); break;
      case 'treasure':
        if (item.relic) gainRelic(item.relic); else { run.gold += 90; sfx.coin(); }
        backToMap(); break;
      case 'event-blood':
        run.hp = Math.max(1, run.hp - 8); gainRelic(randomRelic()); backToMap(); break;
      case 'event-pray':
        healPlayer(run, null, 14); sfx.heal(); backToMap(); break;
      case 'event-gamble':
        if (run.rng() < 0.5) { run.gold += 90; view.toast('🎲 The bones smile: +90 gold!'); sfx.coin(); }
        else { run.hp = Math.max(1, run.hp - 10); view.toast('🎲 The bones bite: -10 HP'); sfx.hurt(); }
        backToMap(); break;
      case 'event-book': {
        const rares = rewardPool(run.rng, 6, []).filter((id) => cardDef(id, false).rarity === 'rare');
        const id = rares[0] || 'meteor';
        run.deck.push({ id, upgraded: false });
        view.toast('📖 Learned ' + cardDef(id, false).name + '!');
        backToMap(); break;
      }
      case 'event-study': {
        const pool = run.deck.filter((c) => !c.upgraded);
        if (pool.length) {
          const card = pool[Math.floor(run.rng() * pool.length)];
          card.upgraded = true;
          view.toast('🔨 ' + cardDef(card.id, true).name + ' upgraded');
        }
        backToMap(); break;
      }
      case 'event-coins':
        run.gold += 65; sfx.coin(); backToMap(); break;
      case 'event-drink':
        healPlayer(run, null, 20); sfx.heal(); backToMap(); break;
      case 'leave':
      default:
        backToMap();
    }
  },
};

function draw() {
  view.renderTopbar(state, actions);
  if (state.screen === 'title') view.renderTitle(state, actions);
  else if (state.screen === 'help') view.renderHelp(state, actions);
  else if (state.screen === 'map') view.renderMap(state, actions);
  else if (state.screen === 'combat') view.renderCombat(state, actions);
  else if (state.screen === 'reward') view.renderReward(state, actions);
  else if (state.screen === 'choice') view.renderChoice(state, actions);
  else if (state.screen === 'victory' || state.screen === 'defeat') view.renderEnd(state, actions);
  view.renderOverlay(state, actions);
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') { actions.toggleMute(); return; }
  if (event.key === 'Escape') {
    if (state.overlay) actions.closeOverlay();
    else if (state.selectedCard !== null) { state.selectedCard = null; draw(); }
    return;
  }
  if (state.screen === 'combat') {
    if (event.key === 'e' || event.key === 'E' || event.key === ' ') {
      event.preventDefault();
      actions.endTurn();
    } else if (/^[1-9]$/.test(event.key)) {
      actions.clickCard(Number(event.key) - 1);
    }
  } else if (state.screen === 'title' && event.key === 'Enter') {
    actions.newRun();
  }
});

// Drifting embers in the backdrop.
(function embers() {
  const field = document.getElementById('emberField');
  for (let i = 0; i < 42; i++) {
    const dot = document.createElement('div');
    dot.className = 'ember';
    const size = 2 + Math.random() * 4;
    dot.style.width = size + 'px';
    dot.style.height = size + 'px';
    dot.style.left = Math.random() * 100 + '%';
    dot.style.bottom = '-12px';
    dot.style.animationDuration = 7 + Math.random() * 11 + 's';
    dot.style.animationDelay = -Math.random() * 14 + 's';
    dot.style.opacity = 0.35 + Math.random() * 0.65;
    field.appendChild(dot);
  }
})();

// Seeded screenshot scenes: the real game, mid-run, for the entry's shots.
function shotScene(name) {
  newRun(20261212);
  const run = state.run;
  run.gold = 137;
  run.deck.push(
    { id: 'twin_fangs', upgraded: true }, { id: 'pyre_blade', upgraded: false },
    { id: 'war_drum', upgraded: false }, { id: 'brace', upgraded: true },
    { id: 'cinder_arc', upgraded: false }, { id: 'flurry', upgraded: false },
  );
  gainRelic('ember_charm');
  gainRelic('ash_boots');
  if (name === 'map') {
    // Walk a plausible road so the map shows visited + reachable rooms.
    let room = run.map.floors[0][1];
    for (let f = 0; f < 4; f++) {
      run.visited.add(room.id);
      run.currentRoom = room.id;
      run.floor = room.floor;
      const nextId = room.links[0];
      room = run.map.floors.flat().find((r) => r.id === nextId);
    }
    run.floor = 4;
    state.screen = 'map';
  } else if (name === 'boss') {
    run.floor = 9;
    run.hp = 54;
    state.combat = startCombat(run, ['ash_sovereign'], 'boss');
    state.combat.hand = [
      { id: 'meteor', upgraded: false }, { id: 'pyre_blade', upgraded: true },
      { id: 'brace', upgraded: true }, { id: 'flurry', upgraded: false },
      { id: 'second_wind', upgraded: false },
    ];
    state.combat.enemies[0].hp = 96;
    state.combat.enemies[0].burn = 4;
    state.combat.block = 11;
    state.screen = 'combat';
  } else if (name === 'reward') {
    run.floor = 5;
    state.reward = {
      gold: 48, relic: 'cracked_bell', boss: false,
      cards: ['storm_of_ash', 'executioner', 'phoenix_heart'],
    };
    state.screen = 'reward';
  } else {
    // battle: two enemies with intents, a readable hand, energy full
    run.floor = 4;
    run.hp = 58;
    state.combat = startCombat(run, ['ember_witch', 'ash_knight'], 'battle');
    state.combat.hand = [
      { id: 'pyre_blade', upgraded: false }, { id: 'twin_fangs', upgraded: true },
      { id: 'brace', upgraded: false }, { id: 'cinder_arc', upgraded: false },
      { id: 'stoke', upgraded: false },
    ];
    state.combat.enemies[0].burn = 3;
    state.combat.enemies[1].vuln = 2;
    state.combat.block = 8;
    state.screen = 'combat';
  }
  state.combat && state.combat.events.splice(0);
  draw();
}

if (params.get('shot')) shotScene(params.get('shot'));
else draw();
