// Cinderbound combat engine: turns, energy, piles, statuses and intents.
// Pure state transitions — render.js draws the state, main.js feeds input.
// Events are queued as {type, ...} so the renderer can float damage numbers
// and play sounds without the engine knowing anything about the DOM.

import { cardDef } from './cards.js';
import { spawnEnemy, nextIntent } from './enemies.js';

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return function rng() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function startCombat(run, enemyIds, kind) {
  const rng = run.rng;
  const combat = {
    kind, turn: 0, over: false, won: false,
    energy: 3, maxEnergy: 3,
    drawPile: shuffle(rng, run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    enemies: enemyIds.map((id) => spawnEnemy(id, rng, run.floor)),
    strength: 0, plated: 0, regen: 0, block: 0,
    events: [], log: [],
  };
  if (run.relics.includes('ember_charm')) combat.strength += 1;
  if (run.relics.includes('ash_boots')) combat.block += 8;
  if (run.relics.includes('war_banner') && (kind === 'elite' || kind === 'boss')) {
    for (const e of combat.enemies) e.weak += 2;
  }
  for (const e of combat.enemies) nextIntent(e);
  beginPlayerTurn(run, combat, true);
  return combat;
}

export function beginPlayerTurn(run, combat, first = false) {
  combat.turn += 1;
  combat.energy = combat.maxEnergy;
  if (first && run.relics.includes('coal_lantern')) combat.energy += 1;
  if (!first) combat.block = 0;
  if (combat.regen > 0) healPlayer(run, combat, combat.regen);
  const drawCount = 5 + (first && run.relics.includes('cracked_bell') ? 1 : 0);
  drawCards(run, combat, drawCount);
  combat.events.push({ type: 'turn', turn: combat.turn });
}

export function drawCards(run, combat, count) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffle(run.rng, combat.discardPile);
      combat.discardPile = [];
      combat.events.push({ type: 'shuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function healPlayer(run, combat, amount) {
  const healed = Math.min(amount, run.maxHp - run.hp);
  run.hp += healed;
  if (healed > 0 && combat) combat.events.push({ type: 'heal', amount: healed });
  return healed;
}

function damageEnemy(run, combat, enemy, raw) {
  let amount = raw;
  if (enemy.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  combat.events.push({ type: 'hit', enemy, amount: dealt, blocked });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    enemy.hp = 0;
    run.kills += 1;
    combat.events.push({ type: 'kill', enemy });
  }
  return dealt;
}

export function damagePlayer(run, combat, raw, source) {
  const blocked = Math.min(combat.block, raw);
  combat.block -= blocked;
  const dealt = raw - blocked;
  run.hp -= dealt;
  combat.events.push({ type: 'playerHit', amount: dealt, blocked, source });
  if (source && run.relics.includes('thorn_mail') && dealt > 0 && !source.dead) {
    damageEnemy(run, combat, source, 3);
  }
  if (run.hp <= 0) {
    if (run.relics.includes('phoenix_feather') && !run.featherUsed) {
      run.featherUsed = true;
      run.hp = 15;
      combat.events.push({ type: 'revive' });
    } else {
      run.hp = 0;
      combat.over = true;
      combat.won = false;
    }
  }
  return dealt;
}

export function canPlay(combat, handIndex) {
  const card = combat.hand[handIndex];
  if (!card || combat.over) return false;
  return cardDef(card.id, card.upgraded).cost <= combat.energy;
}

export function needsTarget(card) {
  return cardDef(card.id, card.upgraded).target === 'enemy';
}

export function playCard(run, combat, handIndex, target) {
  const card = combat.hand[handIndex];
  if (!card) return false;
  const def = cardDef(card.id, card.upgraded);
  if (def.cost > combat.energy || combat.over) return false;
  const living = combat.enemies.filter((e) => !e.dead);
  if (def.target === 'enemy' && (!target || target.dead)) target = living[0];
  combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  combat.events.push({ type: 'play', card: def });
  run.cardsPlayed += 1;

  if (def.hpCost) damagePlayer(run, combat, def.hpCost, null);
  if (def.block) {
    combat.block += def.block;
    combat.events.push({ type: 'block', amount: def.block });
  }
  if (def.energy) combat.energy += def.energy;
  if (def.strength) combat.strength += def.strength;
  if (def.plated) combat.plated += def.plated;
  if (def.regen) combat.regen += def.regen;
  if (def.heal) healPlayer(run, combat, def.heal);

  const targets = def.target === 'all' ? living : def.target === 'enemy' ? [target] : [];
  let kills = 0;
  for (const enemy of targets) {
    if (!enemy || enemy.dead) continue;
    if (def.burn) enemy.burn += def.burn;
    if (def.weak) enemy.weak += def.weak;
    if (def.vuln) enemy.vuln += def.vuln;
    let dmg = def.dmg || 0;
    if (def.dmgBlock) dmg = combat.block + (def.dmgBonus || 0);
    if (def.execute && enemy.hp * 2 < enemy.maxHp) dmg *= def.execute;
    const hits = def.hits || 1;
    for (let h = 0; h < hits && dmg > 0 && !enemy.dead; h++) {
      damageEnemy(run, combat, enemy, dmg + combat.strength);
    }
    if (enemy.dead) kills += 1;
  }
  if (def.healPerKill && kills > 0) healPlayer(run, combat, def.healPerKill * kills);
  if (def.draw) drawCards(run, combat, def.draw);

  if (def.exhaust || def.type === 'power') combat.exhaustPile.push(card);
  else combat.discardPile.push(card);

  checkVictory(combat);
  return true;
}

function checkVictory(combat) {
  if (combat.enemies.every((e) => e.dead)) {
    combat.over = true;
    combat.won = true;
    combat.events.push({ type: 'victory' });
  }
}

export function endTurn(run, combat) {
  if (combat.over) return;
  // Discard the hand, plated block ticks, then enemies act on their intents.
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  if (combat.plated > 0) combat.block += combat.plated;
  combat.events.push({ type: 'enemyTurn' });

  for (const enemy of combat.enemies) {
    if (enemy.dead || combat.over) continue;
    if (enemy.burn > 0) {
      enemy.hp -= enemy.burn;
      combat.events.push({ type: 'burn', enemy, amount: enemy.burn });
      enemy.burn = Math.max(0, enemy.burn - 1);
      if (enemy.hp <= 0) {
        enemy.dead = true; enemy.hp = 0; run.kills += 1;
        combat.events.push({ type: 'kill', enemy });
        continue;
      }
    }
    enemy.block = 0;
    const move = enemy.intent;
    if (!move) continue;
    combat.events.push({ type: 'enemyAct', enemy, move });
    if (move.kind === 'attack') {
      let per = Math.max(0, move.value + enemy.strength);
      if (enemy.weak > 0) per = Math.floor(per * 0.75);
      const hits = move.hits || 1;
      for (let h = 0; h < hits && !combat.over; h++) damagePlayer(run, combat, per, enemy);
    } else if (move.kind === 'block') {
      enemy.block += move.value;
    } else if (move.kind === 'buff') {
      enemy.strength += move.value;
    } else if (move.kind === 'debuff') {
      if (move.label.includes('Vulnerable')) run.vuln = (run.vuln || 0) + move.value;
      else run.weak = (run.weak || 0) + move.value;
      combat.events.push({ type: 'debuffed', label: move.label });
    } else if (move.kind === 'summon' && combat.enemies.filter((e) => !e.dead).length < 3) {
      const imp = spawnEnemy('cinder_imp', run.rng, run.floor);
      nextIntent(imp);
      combat.enemies.push(imp);
      combat.events.push({ type: 'summon', enemy: imp });
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    nextIntent(enemy);
  }

  checkVictory(combat);
  if (!combat.over) beginPlayerTurn(run, combat);
}

export function battleRewards(run, combat) {
  const base = combat.kind === 'boss' ? 120 : combat.kind === 'elite' ? 55 : 18 + Math.floor(run.rng() * 14);
  const gold = run.relics.includes('gilded_purse') ? Math.round(base * 1.4) : base;
  return { gold };
}
