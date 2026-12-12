// Cinderbound enemies: original ash-tower creatures, each with a readable
// intent cycle so the player can plan around the next hit.
// Moves: { kind: 'attack'|'block'|'buff'|'debuff'|'summon', value, hits, label }

export const ENEMIES = {
  cinder_imp: {
    name: 'Cinder Imp', hp: [24, 30], shape: 'imp', hue: 16, scale: 0.92,
    moves: [
      { kind: 'attack', value: 6, label: 'Scratch' },
      { kind: 'attack', value: 4, hits: 2, label: 'Double Scratch' },
      { kind: 'debuff', value: 1, label: 'Ash in Eyes (Weak)' },
    ],
  },
  soot_wolf: {
    name: 'Soot Wolf', hp: [30, 38], shape: 'wolf', hue: 250, scale: 1.0,
    moves: [
      { kind: 'attack', value: 8, label: 'Lunge' },
      { kind: 'buff', value: 2, label: 'Howl (+Strength)' },
      { kind: 'attack', value: 6, label: 'Bite' },
    ],
  },
  slag_golem: {
    name: 'Slag Golem', hp: [46, 56], shape: 'golem', hue: 28, scale: 1.14,
    moves: [
      { kind: 'block', value: 10, label: 'Harden' },
      { kind: 'attack', value: 11, label: 'Slam' },
      { kind: 'attack', value: 7, label: 'Backhand' },
    ],
  },
  ember_witch: {
    name: 'Ember Witch', hp: [34, 42], shape: 'witch', hue: 285, scale: 1.0,
    moves: [
      { kind: 'debuff', value: 1, label: 'Hex (Vulnerable)' },
      { kind: 'attack', value: 9, label: 'Firebolt' },
      { kind: 'buff', value: 2, label: 'Kindle (+Strength)' },
      { kind: 'attack', value: 5, hits: 2, label: 'Twin Sparks' },
    ],
  },
  ash_knight: {
    name: 'Ashen Knight', hp: [52, 62], shape: 'knight', hue: 215, scale: 1.08,
    moves: [
      { kind: 'attack', value: 9, label: 'Ashen Slash' },
      { kind: 'block', value: 12, label: 'Raise Shield' },
      { kind: 'attack', value: 14, label: 'Execution Arc' },
    ],
  },
  cinder_bat: {
    name: 'Cinder Bat', hp: [18, 24], shape: 'bat', hue: 320, scale: 0.85,
    moves: [
      { kind: 'attack', value: 5, label: 'Swoop' },
      { kind: 'attack', value: 3, hits: 3, label: 'Frenzy' },
    ],
  },
  furnace_brute: {
    name: 'Furnace Brute', hp: [64, 76], shape: 'brute', hue: 6, scale: 1.22, elite: true,
    moves: [
      { kind: 'attack', value: 13, label: 'Furnace Fist' },
      { kind: 'buff', value: 3, label: 'Stoke Rage (+Strength)' },
      { kind: 'attack', value: 8, hits: 2, label: 'Double Pound' },
      { kind: 'block', value: 14, label: 'Cooling Crust' },
    ],
  },
  bell_wraith: {
    name: 'Bell Wraith', hp: [58, 68], shape: 'wraith', hue: 185, scale: 1.12, elite: true,
    moves: [
      { kind: 'debuff', value: 2, label: 'Toll of Weakness' },
      { kind: 'attack', value: 12, label: 'Spectral Strike' },
      { kind: 'attack', value: 6, hits: 3, label: 'Echoing Blows' },
    ],
  },
  ash_sovereign: {
    name: 'The Ash Sovereign', hp: [132, 132], shape: 'sovereign', hue: 38, scale: 1.45, boss: true,
    moves: [
      { kind: 'attack', value: 14, label: 'Crownfall Slash' },
      { kind: 'summon', value: 1, label: 'Raise Cinder Imp' },
      { kind: 'attack', value: 8, hits: 3, label: 'Ashen Tempest' },
      { kind: 'block', value: 18, label: 'Throne of Cinders' },
      { kind: 'buff', value: 3, label: 'The Fire Remembers (+Strength)' },
      { kind: 'attack', value: 22, label: 'Final Pyre' },
    ],
  },
};

// Encounter tables by depth: early floors are gentle, elites and the boss
// are drawn from their own tables. floor is 1-based (boss floor last).
export function encounterFor(floor, kind, rng) {
  if (kind === 'boss') return ['ash_sovereign'];
  if (kind === 'elite') {
    return [rng() < 0.5 ? 'furnace_brute' : 'bell_wraith'];
  }
  const early = [
    ['cinder_imp'],
    ['cinder_bat', 'cinder_bat'],
    ['soot_wolf'],
    ['cinder_imp', 'cinder_bat'],
  ];
  const mid = [
    ['slag_golem'],
    ['ember_witch', 'cinder_imp'],
    ['soot_wolf', 'soot_wolf'],
    ['ash_knight'],
    ['ember_witch', 'cinder_bat', 'cinder_bat'],
  ];
  const late = [
    ['ash_knight', 'ember_witch'],
    ['slag_golem', 'soot_wolf'],
    ['ash_knight', 'cinder_imp', 'cinder_imp'],
    ['ember_witch', 'ember_witch'],
  ];
  const table = floor <= 2 ? early : floor <= 5 ? mid : late;
  return table[Math.floor(rng() * table.length)];
}

export function spawnEnemy(id, rng, floor) {
  const def = ENEMIES[id];
  const lo = def.hp[0], hi = def.hp[1];
  const hp = lo + Math.floor(rng() * (hi - lo + 1)) + Math.max(0, floor - 6) * 2;
  return {
    id, name: def.name, shape: def.shape, hue: def.hue, scale: def.scale,
    boss: !!def.boss, elite: !!def.elite,
    hp, maxHp: hp, block: 0, strength: 0,
    burn: 0, weak: 0, vuln: 0,
    moveIndex: Math.floor(rng() * def.moves.length),
    intent: null, flash: 0, dead: false,
  };
}

export function nextIntent(enemy) {
  const def = ENEMIES[enemy.id];
  const move = def.moves[enemy.moveIndex % def.moves.length];
  enemy.moveIndex += 1;
  enemy.intent = { ...move };
  return enemy.intent;
}

export function intentText(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  if (m.kind === 'attack') {
    const per = Math.max(0, m.value + enemy.strength);
    const shown = enemy.weak > 0 ? Math.floor(per * 0.75) : per;
    return '⚔ ' + shown + (m.hits ? '×' + m.hits : '');
  }
  if (m.kind === 'block') return '🛡 ' + m.value;
  if (m.kind === 'buff') return '⬆ +' + m.value + ' Str';
  if (m.kind === 'debuff') return '☠ Debuff';
  if (m.kind === 'summon') return '✚ Summon';
  return m.label;
}
