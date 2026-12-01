// The Scarecrow Fleet — cast dressed for their ROLES (river kingdom, fantasy, all fictional). Plain black stick legs; gold only on the king.
const HAIR = ['#2a1c16', '#6a3a1e', '#c8642a', '#9a9a9a', '#3a2418'];
// the clever general: teal long coat, white collar, red sash, soft cap with a long white feather, feather fan
export const GENERAL_O = { body: 'bean', coat: '#1f8a7a', collar: '#f6f2ea', collarCol: '#f6f2ea', tie: '#d8302a', badge: null, buttons: '#f6f2ea', sleeves: true, sleeveCol: '#1f8a7a',
  hat: 'plumecap', hatCol: '#1e2a3a', band: '#d8302a', plume: '#f6f2ea', hair: '#1e1a18', hairStyle: 'side', beard: null, mustache: true, width: 1.12, size: 2.0, rest: 'behind', seed: 5 };
// the king: huge round red-and-gold robe, crown, big white beard
export const KING_O = { body: 'bean', coat: '#b8202a', collar: '#f2c63a', collarCol: '#f2c63a', tie: null, badge: '#f2c63a', buttons: '#f2c63a', sleeves: true, sleeveCol: '#b8202a',
  hat: 'crown', band: '#6a1020', hair: '#f4f2ee', hairStyle: 'side', beard: '#f4f2ee', mustache: true, width: 1.75, size: 2.1, rest: 'behind', seed: 3 };
// the sneaky rival advisor: tall, thin, dark violet robe, tall winged hat, goatee
export const RIVAL_O = { body: 'bean', coat: '#4a2a6a', collar: '#2a1a3a', collarCol: '#c8a0e8', tie: null, badge: null, buttons: '#c8a0e8', sleeves: true, sleeveCol: '#4a2a6a',
  hat: 'advisor', hatCol: '#1a1424', band: '#8a4ac8', hair: '#1a1424', hairStyle: 'swept', beard: '#1a1424', mustache: true, width: 0.78, size: 2.25, rest: 'behind', seed: 13 };
// the enemy commander: black-and-crimson armour coat, red-plumed helmet, huge moustache, broad
export const COMMANDER_O = { body: 'coat', coat: '#2a2a32', collarCol: '#c8202a', buttons: '#c8202a', tie: '#c8202a', badge: null, sleeves: true, sleeveCol: '#2a2a32',
  hat: 'helmet', hatCol: '#8a8f9a', plume: '#d8202a', hair: '#1a1410', hairStyle: 'side', beard: '#1a1410', mustache: true, width: 1.6, size: 2.05, rest: 'hip', seed: 17 };
// enemy archers: crimson tunics, steel helmets, bows
export const ARCHER_O = (k) => ({ body: 'coat', coat: ['#a81e28', '#981a24', '#b82630', '#8a1820'][k % 4], collarCol: '#2a2a32', buttons: '#2a2a32', tie: null, badge: null, sleeves: true, sleeveCol: '#a81e28',
  hat: 'helmet', hatCol: '#8a8f9a', hair: HAIR[k % 5], hairStyle: ['side', 'messy', 'swept', 'curly'][k % 4], mustache: k % 3 === 1, width: 1.0 + (k % 2) * 0.12, size: 1.9, rest: 'hang', seed: 60 + k * 7 });
// our rowers / drummers: teal-and-white striped shirts, headbands (caps)
export const ROWER_O = (k) => ({ body: 'polo', coat: '#f6f2ea', pattern: 'stripes', patCol: 'rgba(31,138,122,0.9)', collarCol: '#1f8a7a', sleeves: true, sleeveCol: '#1f8a7a',
  hat: ['cap', 'beret', 'cap'][k % 3], hatCol: ['#1f8a7a', '#d8302a', '#2a3a5a'][k % 3], hair: HAIR[(k + 1) % 5], hairStyle: ['messy', 'curly', 'spiky'][k % 3], beard: k % 3 === 1 ? HAIR[(k + 3) % 5] : null, width: 1.05 + (k % 2) * 0.1, size: 1.88, seed: 80 + k * 5 });
// scarecrows: patched overalls, rope belt, floppy straw hat, straw hair, stitched grin
export const SCARECROW_O = (k) => ({ body: 'overalls', coat: ['#6a8a3a', '#3a6ab8', '#a8743a', '#8a4a8a'][k % 4], collarCol: '#e8c050', sleeves: true, sleeveCol: '#c8a050', patch: ['#c8342a', '#f2c63a', '#2a8ad8', '#4ab84a'][k % 4],
  hat: 'straw', hatCol: '#e8c050', band: ['#c8402a', '#2a6ab8', '#4a8a3a', '#8a3ab8'][k % 4], hair: '#e8c050', hairStyle: 'spiky', skin: '#f4e0b0', width: 1.05, size: 1.9, rest: 'hang', seed: 120 + k * 11 });
