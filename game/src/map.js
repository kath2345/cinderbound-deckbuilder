// Cinderbound run map: a branching tower of rooms that ends in a boss.
// 9 floors; each floor offers 2-4 rooms, edges link to the floor above,
// so every run is a different road with real choices (elite vs rest vs shop).

export const ROOM_TYPES = {
  battle: { icon: '⚔', label: 'Battle', color: '#e0654a' },
  elite: { icon: '☠', label: 'Elite', color: '#b04ae0' },
  rest: { icon: '🔥', label: 'Campfire', color: '#f0a13c' },
  shop: { icon: '🪙', label: 'Merchant', color: '#e8c84a' },
  event: { icon: '?', label: 'Mystery', color: '#4ac8e0' },
  treasure: { icon: '💎', label: 'Treasure', color: '#4ae08a' },
  boss: { icon: '👑', label: 'THE ASH SOVEREIGN', color: '#ffcf5a' },
};

const FLOORS = 9;

function pickKind(floor, rng) {
  if (floor === 1) return 'battle';
  if (floor === FLOORS - 1) return 'rest'; // breather before the boss
  const roll = rng();
  if (floor >= 3 && roll < 0.16) return 'elite';
  if (roll < 0.30) return 'event';
  if (roll < 0.42) return 'shop';
  if (roll < 0.54) return 'rest';
  if (roll < 0.62) return 'treasure';
  return 'battle';
}

export function generateMap(rng) {
  const floors = [];
  for (let f = 1; f <= FLOORS; f++) {
    if (f === FLOORS) {
      floors.push([{ id: 'boss', floor: f, kind: 'boss', x: 0.5, links: [] }]);
      continue;
    }
    const count = f === 1 ? 3 : 2 + Math.floor(rng() * 3); // 2..4
    const rooms = [];
    for (let i = 0; i < count; i++) {
      rooms.push({
        id: 'f' + f + 'r' + i,
        floor: f,
        kind: pickKind(f, rng),
        x: count === 1 ? 0.5 : 0.14 + (0.72 * i) / (count - 1) + (rng() - 0.5) * 0.05,
        links: [],
      });
    }
    floors.push(rooms);
  }
  // Link each room upward to 1-2 rooms on the next floor; guarantee every
  // room above is reachable from at least one room below.
  for (let f = 0; f < FLOORS - 1; f++) {
    const below = floors[f];
    const above = floors[f + 1];
    for (const room of below) {
      const sorted = [...above].sort((a, b) => Math.abs(a.x - room.x) - Math.abs(b.x - room.x));
      room.links.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) room.links.push(sorted[1].id);
    }
    for (const target of above) {
      if (!below.some((r) => r.links.includes(target.id))) {
        const nearest = [...below].sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.links.push(target.id);
      }
    }
  }
  return { floors, totalFloors: FLOORS };
}

export function findRoom(map, id) {
  for (const floor of map.floors) {
    for (const room of floor) if (room.id === id) return room;
  }
  return null;
}

export function reachableRooms(map, currentId, visited) {
  if (!currentId) return map.floors[0].map((r) => r.id);
  const current = findRoom(map, currentId);
  return current ? current.links.filter((id) => !visited.has(id)) : [];
}
