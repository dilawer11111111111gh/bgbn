// CASTLE STAIRS — cast (fictional). Plain black stick legs; no gold.
const HAIR = ['#2a1c16', '#6a3a1e', '#c8642a', '#9a9a9a', '#3a2418'];
// the invader: rust-red tabard over chain mail, pot helmet with a nose guard look, big moustache
export const ATTACKER_O = { body: 'armor', coat: '#8a2a1a', plate: '#8a909c', mirror: '#c8c8c8', trim: '#2a2a32', sleeves: true, sleeveCol: '#6a6e78', hat: 'helmet', hatCol: '#8a8f9a', hair: '#3a2418', hairStyle: 'side', mustache: true, beard: '#3a2418', width: 1.25, size: 2.0, rest: 'hang', seed: 11 };
// the defender: royal-blue tabard, shiny helmet with a white plume, smug
export const DEFENDER_O = { body: 'armor', coat: '#1e4a8a', plate: '#a8b0bc', mirror: '#e8e8f0', trim: '#e8e0c8', sleeves: true, sleeveCol: '#7a808c', hat: 'helmet', hatCol: '#b8bec8', plume: '#f6f2ea', hair: '#c8642a', hairStyle: 'side', mustache: false, width: 1.05, size: 2.0, rest: 'hip', seed: 23 };
// the five friends behind him: same army, different builds
export const FRIEND_O = (k) => ({ body: 'armor', coat: ['#8a2a1a', '#7a2418', '#962e1e', '#802816', '#8e2c1c'][k % 5], plate: '#80868f', mirror: '#b8b8c0', trim: '#2a2a32', sleeves: true, sleeveCol: '#6a6e78', hat: 'helmet', hatCol: '#7f848e',
  hair: HAIR[k % 5], hairStyle: ['side', 'messy', 'curly', 'spiky', 'swept'][k % 5], mustache: k % 2 === 0, beard: k % 3 === 1 ? HAIR[(k + 2) % 5] : null, width: 1.0 + (k % 3) * 0.12, size: 1.9 + (k % 2) * 0.08, rest: 'hang', seed: 40 + k * 7 });
