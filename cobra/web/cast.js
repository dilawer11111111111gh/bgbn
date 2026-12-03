// THE COBRA EFFECT — cast (all fictional). Plain black stick legs, no gold clothing (gold only ever on a king).
const HAIR = ['#2a1c16', '#6a3a1e', '#c8642a', '#9a9a9a', '#3a2418'];
// the governor: big round burgundy frock coat, silver buttons + medal, white collar, black bow tie, tall top hat, grey hair, huge moustache
export const GOVERNOR_O = { coat: '#7a1a2e', tie: '#1a1a22', badge: '#d8dce4', collar: '#fbf6ec', buttons: '#d8dce4', hat: 'top', hatCol: '#1a1a22', band: '#7a1a2e',
  hair: '#d0d0d4', hairStyle: 'side', mustache: true, width: 1.8, size: 2.0, rest: 'behind', seed: 3 };
// the snake farmer: skinny, mustard waistcoat over a teal shirt, red bandana, flat cap, messy hair, stubble
export const MAN_O = { body: 'vest', coat: '#c8962e', shirt: '#3f8f96', buttons: '#5a3a1e', bandana: '#c8342a', hat: 'flat', hatCol: '#4a3a2e', band: '#2a2018',
  hair: '#3a2418', hairStyle: 'messy', mustache: false, width: 0.86, size: 1.98, rest: 'hip', seed: 21 };
// the clerk who pays out: round glasses, grey suit, green visor-cap
export const CLERK_O = { coat: '#4a5a6a', tie: '#2a6a4a', badge: null, collar: '#fbf6ec', hat: 'cap', hatCol: '#2a6a4a', band: '#1a3a2a', glasses: true, hair: '#6a3a1e', hairStyle: 'side', width: 1.15, size: 1.9, rest: 'hang', seed: 31 };
// townsfolk: overalls / waistcoats / shirts, straw hats, caps, bowlers
export const TOWN_O = (k) => [
  { body: 'overalls', coat: '#3a6ab8', collarCol: '#f2e6c8', sleeves: true, sleeveCol: '#f2e6c8', patch: '#c8342a', hat: 'straw', hatCol: '#e8c050', band: '#c8402a', hair: HAIR[k % 5], hairStyle: 'messy', mustache: true, width: 1.1, size: 1.92, rest: 'hang', seed: 40 },
  { body: 'vest', coat: '#5a7a3a', shirt: '#f4ecdc', buttons: '#e8d8a8', bow: '#8a2418', hat: 'bowler', hatCol: '#3a2a20', band: '#1a1410', hair: HAIR[(k + 1) % 5], hairStyle: 'side', mustache: true, width: 1.25, size: 1.9, rest: 'hip', seed: 47 },
  { body: 'polo', coat: '#d8742a', collarCol: '#f4ecdc', hat: 'cap', hatCol: '#2a4a7a', band: '#1a2a4a', hair: HAIR[(k + 2) % 5], hairStyle: 'spiky', width: 1.0, size: 1.85, rest: 'pockets', seed: 53 },
  { body: 'overalls', coat: '#8a4a8a', collarCol: '#f4ecdc', sleeves: true, sleeveCol: '#e8d8b8', patch: '#f2c63a', hat: 'flat', hatCol: '#6a5a4a', band: '#3a2a20', hair: HAIR[(k + 3) % 5], hairStyle: 'curly', beard: HAIR[(k + 3) % 5], width: 1.2, size: 1.95, rest: 'hang', seed: 59 },
  { body: 'vest', coat: '#2a5a7a', shirt: '#f2e6c8', buttons: '#c8c8c8', bandana: '#e8b84a', hat: 'straw', hatCol: '#d8b048', band: '#2a5a7a', hair: HAIR[(k + 4) % 5], hairStyle: 'messy', mustache: true, width: 1.05, size: 1.88, rest: 'hip', seed: 61 },
  { body: 'polo', coat: '#3a8a5a', collarCol: '#f4ecdc', hat: 'beret', hatCol: '#c8342a', hair: HAIR[k % 5], hairStyle: 'swept', mustache: true, width: 1.15, size: 1.9, rest: 'behind', seed: 67 },
][k % 6];
// the snake hunter: khaki waistcoat, wide-brim hat, a long stick
export const HUNTER_O = { body: 'vest', coat: '#a8905a', shirt: '#e8dcc0', buttons: '#5a4a2a', bandana: '#3a6a3a', hat: 'cowboy', hatCol: '#8a6a3a', band: '#3a2a1a', hair: '#3a2418', hairStyle: 'side', mustache: true, width: 1.05, size: 1.95, rest: 'hip', seed: 73 };
