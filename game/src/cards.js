// Cinderbound card pool, starter deck and relics.
// Every card is a plain data record; combat.js interprets the effect fields,
// so new cards are added here without touching the battle engine.
// Fields: cost, type (attack/skill/power), rarity, target (enemy/all/self/none),
// dmg, hits, block, draw, energy, heal, burn/weak/vuln/strength applied,
// exhaust (removed for the fight), retain, and the upgraded (+) numbers.

export const CARDS = {
  // ---- starter deck ----
  ember_strike: { name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', dmg: 6, glyph: '🗡', hue: 18, text: 'Deal 6 damage.', up: { dmg: 9, text: 'Deal 9 damage.' } },
  ash_guard: { name: 'Ash Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', block: 5, glyph: '🛡', hue: 210, text: 'Gain 5 Block.', up: { block: 8, text: 'Gain 8 Block.' } },
  kindle: { name: 'Kindle', cost: 0, type: 'skill', rarity: 'starter', target: 'self', draw: 1, glyph: '✦', hue: 42, text: 'Draw 1 card.', up: { draw: 2, text: 'Draw 2 cards.' } },

  // ---- common attacks ----
  twin_fangs: { name: 'Twin Fangs', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 4, hits: 2, glyph: '⚔', hue: 8, text: 'Deal 4 damage twice.', up: { dmg: 6, text: 'Deal 6 damage twice.' } },
  cinder_arc: { name: 'Cinder Arc', cost: 1, type: 'attack', rarity: 'common', target: 'all', dmg: 5, glyph: '☄', hue: 26, text: 'Deal 5 damage to ALL enemies.', up: { dmg: 8, text: 'Deal 8 damage to ALL enemies.' } },
  coal_toss: { name: 'Coal Toss', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', dmg: 4, glyph: '●', hue: 0, text: 'Deal 4 damage.', up: { dmg: 7, text: 'Deal 7 damage.' } },
  rake: { name: 'Raking Claws', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 5, burn: 2, glyph: '♨', hue: 14, text: 'Deal 5 damage. Apply 2 Burn.', up: { dmg: 7, burn: 3, text: 'Deal 7 damage. Apply 3 Burn.' } },
  shoulder_check: { name: 'Shoulder Check', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 7, block: 4, glyph: '⬢', hue: 32, text: 'Deal 7 damage. Gain 4 Block.', up: { dmg: 10, block: 6, text: 'Deal 10 damage. Gain 6 Block.' } },
  low_sweep: { name: 'Low Sweep', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 6, weak: 1, glyph: '↘', hue: 96, text: 'Deal 6 damage. Apply 1 Weak.', up: { dmg: 8, weak: 2, text: 'Deal 8 damage. Apply 2 Weak.' } },
  exposed_edge: { name: 'Exposed Edge', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 6, vuln: 1, glyph: '◇', hue: 280, text: 'Deal 6 damage. Apply 1 Vulnerable.', up: { dmg: 8, vuln: 2, text: 'Deal 8 damage. Apply 2 Vulnerable.' } },

  // ---- common skills ----
  brace: { name: 'Brace', cost: 1, type: 'skill', rarity: 'common', target: 'self', block: 8, glyph: '▣', hue: 200, text: 'Gain 8 Block.', up: { block: 12, text: 'Gain 12 Block.' } },
  second_wind: { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'common', target: 'self', block: 4, draw: 2, glyph: '≋', hue: 170, text: 'Gain 4 Block. Draw 2 cards.', up: { block: 7, text: 'Gain 7 Block. Draw 2 cards.' } },
  stoke: { name: 'Stoke the Fire', cost: 0, type: 'skill', rarity: 'common', target: 'self', energy: 1, exhaust: true, glyph: '♆', hue: 48, text: 'Gain 1 Energy. Exhaust.', up: { energy: 2, text: 'Gain 2 Energy. Exhaust.' } },
  smoke_veil: { name: 'Smoke Veil', cost: 1, type: 'skill', rarity: 'common', target: 'all', weak: 1, glyph: '☁', hue: 150, text: 'Apply 1 Weak to ALL enemies.', up: { weak: 2, text: 'Apply 2 Weak to ALL enemies.' } },
  bandage: { name: 'Field Bandage', cost: 1, type: 'skill', rarity: 'common', target: 'self', heal: 5, exhaust: true, glyph: '✚', hue: 340, text: 'Heal 5 HP. Exhaust.', up: { heal: 9, text: 'Heal 9 HP. Exhaust.' } },
  hold_ground: { name: 'Hold Ground', cost: 2, type: 'skill', rarity: 'common', target: 'self', block: 14, glyph: '♜', hue: 220, text: 'Gain 14 Block.', up: { block: 19, text: 'Gain 19 Block.' } },

  // ---- uncommon ----
  flurry: { name: 'Ember Flurry', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 3, hits: 3, glyph: '✧', hue: 36, text: 'Deal 3 damage 3 times.', up: { dmg: 4, text: 'Deal 4 damage 3 times.' } },
  pyre_blade: { name: 'Pyre Blade', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 13, burn: 3, glyph: '🔥', hue: 12, text: 'Deal 13 damage. Apply 3 Burn.', up: { dmg: 17, burn: 4, text: 'Deal 17 damage. Apply 4 Burn.' } },
  riposte: { name: 'Riposte', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', dmgBlock: true, glyph: '↩', hue: 190, text: 'Deal damage equal to your Block.', up: { dmgBonus: 6, text: 'Deal damage equal to your Block + 6.' } },
  war_drum: { name: 'War Drum', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', strength: 2, glyph: '◎', hue: 350, text: 'Gain 2 Strength.', up: { strength: 3, text: 'Gain 3 Strength.' } },
  iron_skin: { name: 'Iron Skin', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', plated: 3, glyph: '⬣', hue: 205, text: 'At end of turn, gain 3 Block.', up: { plated: 5, text: 'At end of turn, gain 5 Block.' } },
  deep_breath: { name: 'Deep Breath', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', draw: 3, exhaust: true, glyph: '❋', hue: 160, text: 'Draw 3 cards. Exhaust.', up: { draw: 4, text: 'Draw 4 cards. Exhaust.' } },
  blood_price: { name: 'Blood Price', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', hpCost: 3, energy: 2, draw: 1, glyph: '♥', hue: 355, text: 'Lose 3 HP. Gain 2 Energy. Draw 1.', up: { hpCost: 2, draw: 2, text: 'Lose 2 HP. Gain 2 Energy. Draw 2.' } },
  tar_trap: { name: 'Tar Trap', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', vuln: 2, weak: 1, glyph: '⚓', hue: 260, text: 'Apply 2 Vulnerable and 1 Weak.', up: { vuln: 3, weak: 2, text: 'Apply 3 Vulnerable and 2 Weak.' } },
  rally: { name: 'Rally', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', block: 6, strength: 1, glyph: '⚑', hue: 45, text: 'Gain 6 Block and 1 Strength.', up: { block: 9, strength: 2, text: 'Gain 9 Block and 2 Strength.' } },
  executioner: { name: 'Executioner', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 10, execute: 2, glyph: '☠', hue: 300, text: 'Deal 10 damage. Double if target below half HP.', up: { dmg: 14, text: 'Deal 14 damage. Double if target below half HP.' } },

  // ---- rare ----
  meteor: { name: 'Falling Star', cost: 3, type: 'attack', rarity: 'rare', target: 'all', dmg: 18, burn: 3, glyph: '★', hue: 28, text: 'Deal 18 damage to ALL. Apply 3 Burn.', up: { dmg: 24, burn: 4, text: 'Deal 24 damage to ALL. Apply 4 Burn.' } },
  phoenix_heart: { name: 'Phoenix Heart', cost: 2, type: 'power', rarity: 'rare', target: 'self', regen: 3, glyph: '♡', hue: 330, text: 'Heal 3 HP at start of each turn.', up: { regen: 5, cost: 1, text: 'Heal 5 HP at start of each turn.' } },
  storm_of_ash: { name: 'Storm of Ash', cost: 2, type: 'attack', rarity: 'rare', target: 'all', dmg: 4, hits: 3, glyph: '✺', hue: 20, text: 'Deal 4 damage to ALL, 3 times.', up: { dmg: 6, text: 'Deal 6 damage to ALL, 3 times.' } },
  colossus: { name: 'Colossus Form', cost: 3, type: 'power', rarity: 'rare', target: 'self', strength: 4, plated: 4, glyph: '♞', hue: 24, text: 'Gain 4 Strength. End of turn: 4 Block.', up: { strength: 6, plated: 6, text: 'Gain 6 Strength. End of turn: 6 Block.' } },
  time_spark: { name: 'Time Spark', cost: 0, type: 'skill', rarity: 'rare', target: 'self', energy: 2, draw: 2, exhaust: true, glyph: '⏳', hue: 52, text: 'Gain 2 Energy. Draw 2. Exhaust.', up: { energy: 3, draw: 3, text: 'Gain 3 Energy. Draw 3. Exhaust.' } },
  soul_harvest: { name: 'Soul Harvest', cost: 2, type: 'attack', rarity: 'rare', target: 'all', dmg: 11, healPerKill: 4, glyph: '☾', hue: 275, text: 'Deal 11 to ALL. Heal 4 per kill.', up: { dmg: 15, healPerKill: 6, text: 'Deal 15 to ALL. Heal 6 per kill.' } },
};

export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'ash_guard', 'ash_guard', 'ash_guard', 'ash_guard',
  'kindle',
];

export const RELICS = {
  ember_charm: { name: 'Ember Charm', glyph: '🔶', text: 'Start each combat with 1 Strength.' },
  cracked_bell: { name: 'Cracked Bell', glyph: '🔔', text: 'Draw 1 extra card on turn 1.' },
  stone_heart: { name: 'Stone Heart', glyph: '🪨', text: '+12 Max HP. Heal 12 now.' },
  ash_boots: { name: 'Ash Boots', glyph: '🥾', text: 'Start each combat with 8 Block.' },
  gilded_purse: { name: 'Gilded Purse', glyph: '👛', text: 'Gain 40% more gold from battles.' },
  war_banner: { name: 'War Banner', glyph: '🚩', text: 'Elites and the Boss start with 2 Weak.' },
  phoenix_feather: { name: 'Phoenix Feather', glyph: '🪶', text: 'Once per run, survive death at 15 HP.' },
  coal_lantern: { name: 'Coal Lantern', glyph: '🏮', text: 'Gain 1 extra Energy on turn 1.' },
  thorn_mail: { name: 'Thorn Mail', glyph: '🌵', text: 'Attackers take 3 damage back.' },
  lucky_coin: { name: 'Lucky Coin', glyph: '🪙', text: 'Card rewards offer 4 choices instead of 3.' },
};

export function cardDef(id, upgraded) {
  const base = CARDS[id];
  if (!base) throw new Error('unknown card ' + id);
  if (!upgraded || !base.up) return { id, upgraded: false, ...base };
  return { id, upgraded: true, ...base, ...base.up, name: base.name + '+' };
}

export function rewardPool(rng, count, ownedIds) {
  const byRarity = { common: [], uncommon: [], rare: [] };
  for (const [id, c] of Object.entries(CARDS)) {
    if (byRarity[c.rarity]) byRarity[c.rarity].push(id);
  }
  const picks = [];
  let guard = 0;
  while (picks.length < count && guard++ < 200) {
    const roll = rng();
    const rarity = roll < 0.12 ? 'rare' : roll < 0.45 ? 'uncommon' : 'common';
    const pool = byRarity[rarity];
    const id = pool[Math.floor(rng() * pool.length)];
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}
