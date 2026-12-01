// The Bridge (Grumbleton): per-topic cast, dressed for a storybook medieval kingdom. Plain black stick legs; gold only on the king.
export const KING_O = { body: 'coat', coat: '#c8202a', collarCol: '#f6f2ea', buttons: '#f6f2ea', tie: null, badge: null, sleeves: true, sleeveCol: '#c8202a', hat: 'crown', band: '#8a1020',
  hair: '#6a3a1e', hairStyle: 'side', beard: '#6a3a1e', mustache: true, width: 1.55, size: 2.05, rest: 'behind', seed: 3 };
export const CAPTAIN_O = { body: 'coat', coat: '#1e4aa8', collarCol: '#f4f0e6', buttons: '#f4f0e6', tie: '#c8202a', badge: null, sleeves: true, sleeveCol: '#1e4aa8', hat: 'helmet', hatCol: '#c4ccd8', plume: '#e8302a',
  hair: '#2a1c16', hairStyle: 'side', mustache: true, width: 1.25, size: 2.0, rest: 'hip', seed: 11 };
export const DRUMMER_O = { body: 'polo', coat: '#f4f0e6', pattern: 'stripes', patCol: 'rgba(200,32,42,0.85)', collarCol: '#c8202a', sleeves: true, sleeveCol: '#c8202a', hat: 'top', hatCol: '#c8202a', band: '#f4f0e6',
  hair: '#c8642a', hairStyle: 'curly', width: 1.05, size: 1.85, rest: 'hang', seed: 21 };
export const SOLDIER_O = (k) => ({ body: 'coat', coat: ['#2a5ab8', '#2a5ab8', '#244fa4', '#2f62c4'][k % 4], collarCol: '#f4f0e6', buttons: '#f4f0e6', tie: null, badge: null, sleeves: true, sleeveCol: '#2a5ab8',
  hat: 'helmet', hatCol: '#c4ccd8', hair: ['#2a1c16', '#c8642a', '#6a3a1e', '#e8c86a'][k % 4], hairStyle: ['side', 'messy', 'swept', 'curly'][k % 4], mustache: k % 4 === 1, beard: k % 4 === 3 ? '#6a3a1e' : null,
  pennant: ['#c8202a', '#f4f0e6', '#c8202a', '#f2a82a'][k % 4], width: 1.0 + (k % 2) * 0.12, size: 1.9, rest: 'hang', seed: 40 + k * 7 });
export const FARMER_O = (k) => ({ body: 'overalls', coat: ['#6a8a3a', '#3a6ab8', '#a8743a'][k % 3], collarCol: '#f4f0e6', sleeves: true, sleeveCol: '#e8dcc8', hat: k % 2 ? 'flat' : 'cap', hatCol: ['#c8a050', '#7a5a3a'][k % 2],
  hair: HAIR[k % 5], hairStyle: ['messy', 'curly', 'side'][k % 3], beard: k % 3 === 1 ? HAIR[(k + 2) % 5] : null, width: 1.1, size: 1.88, seed: 70 + k });
export const TOWN_O = (k) => ({ body: ['polo', 'vest', 'coat', 'overalls'][k % 4], coat: ['#e8b83a', '#2a8a8a', '#8a3ab8', '#e86a3a', '#3a8a4a', '#f4f0e6'][k % 6], pattern: k % 3 === 0 ? 'stripes' : null, patCol: 'rgba(30,60,130,0.6)',
  collarCol: '#ffffff', sleeves: true, hair: HAIR[k % 5], hairStyle: ['swept', 'curly', 'quiff', 'spiky', 'messy', 'side'][k % 6], hat: [null, 'flat', 'beret', null, 'cap'][k % 5], hatCol: ['#c8402a', '#5a4a3a', '#2a3a5a'][k % 3],
  beard: k % 4 === 1 ? HAIR[(k + 2) % 5] : null, mustache: k % 5 === 3, width: 0.95 + (k % 3) * 0.14, size: k % 6 === 4 ? 1.5 : 1.85 + (k % 3) * 0.07, seed: 90 + k });
const HAIR = ['#2a1c16', '#6a3a1e', '#c8642a', '#e8c86a', '#9a9a9a'];
