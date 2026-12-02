// The Scarecrow Fleet — cast dressed for their ROLES in a fantasy river kingdom (all fictional). Plain black stick legs; gold only on the king.
const HAIR = ['#2a1c16', '#6a3a1e', '#c8642a', '#9a9a9a', '#3a2418'];
// the clever general (strategist): long teal court robe, white wrap collar, red sash with tassel, soft cap with a long white feather, feather fan
export const GENERAL_O = { body: 'robe', coat: '#1f7a6e', trim: '#f2ead8', collarCol: '#f6f2ea', sash: '#c8302a', tassel: '#c8302a', shirt: '#f6f2ea', roundel: '#f2ead8', sleeves: true, sleeveCol: '#1f7a6e',
  hat: 'plumecap', hatCol: '#1e2a3a', band: '#c8302a', plume: '#f6f2ea', hair: '#1e1a18', hairStyle: 'side', mustache: true, width: 1.12, size: 2.0, rest: 'behind', seed: 5 };
// the king: huge round red dragon robe, gold trims, gold roundel, gold sash, crown, big white beard (the only gold in the film)
export const KING_O = { body: 'robe', coat: '#e8b41e', trim: '#8a1018', collarCol: '#8a1018', sash: '#8a1018', tassel: '#8a1018', roundel: '#c8401a', shirt: '#fbf3d8', sleeves: true, sleeveCol: '#e8b41e',
  hat: 'crown', band: '#6a1020', hair: '#f4f2ee', hairStyle: 'side', beard: '#f4f2ee', mustache: true, width: 1.8, size: 2.1, rest: 'behind', seed: 3 };
// the sneaky rival advisor: tall, thin, dark violet robe with black trims, purple sash, tall winged hat, goatee
export const RIVAL_O = { body: 'robe', coat: '#4a2a6a', trim: '#1a1424', collarCol: '#1a1424', sash: '#8a4ac8', shirt: '#e8dcf4', motif: false, sleeves: true, sleeveCol: '#4a2a6a',
  hat: 'advisor', hatCol: '#1a1424', band: '#8a4ac8', hair: '#1a1424', hairStyle: 'swept', beard: '#1a1424', mustache: true, width: 0.8, size: 2.25, rest: 'behind', seed: 13 };
// the enemy commander: black lamellar armour with steel plates, bronze chest mirror, crimson trims, red-plumed helmet, huge moustache
export const COMMANDER_O = { body: 'armor', coat: '#22222a', plate: '#8a909c', mirror: '#c89a3a', trim: '#b81e28', sleeves: true, sleeveCol: '#22222a',
  hat: 'helmet', hatCol: '#8a8f9a', plume: '#d8202a', hair: '#1a1410', hairStyle: 'side', beard: '#1a1410', mustache: true, width: 1.6, size: 2.05, rest: 'hip', seed: 17 };
// enemy archers: crimson lamellar, steel helmets, bows
export const ARCHER_O = (k) => ({ body: 'armor', coat: ['#7a1820', '#6a141c', '#8a1c24', '#741820'][k % 4], plate: ['#7a808c', '#848a96', '#70767f', '#7e8490'][k % 4], mirror: '#a8a8b0', trim: '#2a2a32', sleeves: true, sleeveCol: '#7a1820',
  hat: 'helmet', hatCol: '#8a8f9a', hair: HAIR[k % 5], hairStyle: ['side', 'messy', 'swept', 'curly'][k % 4], mustache: k % 3 === 1, width: 1.0 + (k % 2) * 0.12, size: 1.9, rest: 'hang', seed: 60 + k * 7 });
// palace guards: gold-trimmed red armour, spears (only the king wears real gold; guards wear bronze)
export const GUARD_O = (k) => ({ body: 'armor', coat: '#5a1018', plate: '#b08a4a', mirror: '#d8b04a', trim: '#1e4a3a', sleeves: true, sleeveCol: '#5a1018',
  hat: 'helmet', hatCol: '#b08a4a', plume: '#1e4a3a', hair: HAIR[k % 5], hairStyle: 'side', mustache: true, width: 1.15, size: 2.0, rest: 'hang', seed: 140 + k * 9, pennant: '#c8302a' });
// court officials: robes in muted blues / greens with dark trims and black officials' hats
export const OFFICIAL_O = (k) => ({ body: 'robe', coat: ['#2a4a7a', '#3a6a4a', '#5a4a7a', '#2a5a6a'][k % 4], trim: '#1a1a22', collarCol: '#f4f0e6', sash: '#1a1a22', shirt: '#f4f0e6', motif: false, roundel: ['#e8d8a8', '#e8d8a8', null, '#e8d8a8'][k % 4], sleeves: true,
  sleeveCol: ['#2a4a7a', '#3a6a4a', '#5a4a7a', '#2a5a6a'][k % 4], hat: 'advisor', hatCol: '#14141a', band: '#2a2a34', hair: HAIR[(k + 2) % 5], hairStyle: 'side', beard: k % 2 ? HAIR[(k + 3) % 5] : null, mustache: k % 2 === 0, width: 1.0 + (k % 3) * 0.1, size: 1.95, rest: 'behind', seed: 170 + k * 7 });
// our rowers / drummers: short tunics (white with teal stripes), teal sash, headbands
export const ROWER_O = (k) => ({ body: 'robe', short: true, coat: '#f2ede0', pattern: 'stripes', patCol: 'rgba(31,138,122,0.85)', trim: '#1f8a7a', collarCol: '#1f8a7a', sash: '#1f8a7a', motif: false, sleeves: true, sleeveCol: '#f2ede0',
  hat: ['cap', 'beret', 'cap'][k % 3], hatCol: ['#1f8a7a', '#d8302a', '#2a3a5a'][k % 3], hair: HAIR[(k + 1) % 5], hairStyle: ['messy', 'curly', 'spiky'][k % 3], beard: k % 3 === 1 ? HAIR[(k + 3) % 5] : null, width: 1.05 + (k % 2) * 0.1, size: 1.88, seed: 80 + k * 5 });
// scarecrows: patched overalls, rope belt, floppy straw hat, straw hair, stitched grin
export const SCARECROW_O = (k) => ({ body: 'overalls', coat: ['#6a8a3a', '#3a6ab8', '#a8743a', '#8a4a8a'][k % 4], collarCol: '#e8c050', sleeves: true, sleeveCol: '#c8a050', patch: ['#c8342a', '#f2c63a', '#2a8ad8', '#4ab84a'][k % 4],
  hat: 'straw', hatCol: '#e8c050', band: ['#c8402a', '#2a6ab8', '#4a8a3a', '#8a3ab8'][k % 4], hair: '#e8c050', hairStyle: 'spiky', skin: '#f4e0b0', width: 1.05, size: 1.9, rest: 'hang', seed: 120 + k * 11 });
