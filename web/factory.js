// factory.js v9 : THE CHARACTER FACTORY. Unlimited unique people, each with a profession.
//   const c = makeCitizen(1234);                              // seed alone -> a random person with a random profession
//   const c = makeCitizen(1234, { profession:'chef' });      // chosen profession; ALSO { sex:'f', age:34, region:'southasia'|'mixed'|'dark'|'light', build:'heavy', set:'jungle' }
//   c.P (Person, add c.P.root to your scene)  c.name  c.profession  c.age  c.sex  c.wear  c.tool(prop|null)  c.style{energy,emo,idle}  c.voice{pitch,rate}  c.key (fingerprint)
//   crowd(seed, n, {set:'bazaar'})  -> n different people fitting a set.   holdTool(c, hand) -> after(pose) to call after P.update.
// Everything is a pure function of (seed, options): the same seed always makes the same person. >10^9 combinations (face x skin x hair x colour x build x height x profession x wear).
import * as THREE from 'three';
import { Person, SKIN, randomFace, shade, mixHex } from './person.js';
import { upgradeBody, BUILDS } from './body9.js';
import { dress, makeTool, TOOLS } from './wardrobe.js';
import * as PR from './props.js';
import { PROFESSIONS, BY_ID, bySet } from './professions.js';
const mul32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const PAL = {
  white: ['#f2f0ea', '#e8e4d8', '#f6f2e6'], cream: ['#efe4c8', '#e8dcc0', '#f0e8d0'], black: ['#1c1c20', '#26262c'], dark: ['#2a2a30', '#34303a', '#262c38', '#3a3228'], darkcheck: ['#2a2a30', '#34303a'], navy: ['#1e2c4a', '#243a5e', '#1a2840'], gray: ['#7a7e86', '#8a8c90', '#6a6e76', '#9a9aa0'],
  earth: ['#8a6a4a', '#9a7a50', '#7a6a4a', '#a08868', '#6a5a40'], brown: ['#6a4a2e', '#7a5632', '#5a3e28'], olive: ['#5a6a3a', '#4e5e34', '#6a7040'], khaki: ['#b8a878', '#a89868', '#c0b080'], green: ['#2f7a4a', '#3a8a52', '#2a6a42', '#4a9a5a'],
  blue: ['#2a5a9a', '#3a6aa8', '#2a4a8a', '#4a7ab8'], red: ['#b02a2a', '#c03a30', '#a82828'], maroon: ['#7a1f2e', '#6a1a2a', '#8a2a36'], yellow: ['#e8b830', '#e0c040', '#f0c840'], saffron: ['#e8802a', '#f09030', '#d8701a'], orange: ['#e87a28', '#f08a30'],
  pink: ['#e86a9a', '#d8508a', '#f08aaa'], purple: ['#6a3a8a', '#7a4a9a', '#5a2a7a'], pastel: ['#b8d8e8', '#e8c8d8', '#d8e8c0', '#f0e0b0', '#c8c0e8'], bright: ['#e8503a', '#3a9ad8', '#f0b830', '#3ab870', '#e870a8', '#8a5ad8', '#f08a30'],
  teal: ['#2a8a8a', '#2a7a7a'], royal: ['#2a3a9a', '#1a2a8a', '#6a1a8a'], gold: ['#d8a830', '#c89820'], steel: ['#9aa0a8', '#8a9098'],
};
const REGION = { western: [['fair', 2.4], ['peach', 2.2], ['ruddy', 1.2], ['olive', 1.1], ['tan', 0.9], ['brown', 1.0], ['darkBrown', 0.8], ['deep', 0.6]], southasia: [['wheatish', 0.3], ['tan', 0.25], ['brown', 0.2], ['darkBrown', 0.1], ['olive', 0.1], ['fair', 0.05]], mixed: Object.keys(SKIN).map((k) => [k, 1]), dark: [['brown', 1], ['darkBrown', 2], ['deep', 1.5]], light: [['fair', 2], ['ruddy', 1], ['olive', 1]] };
const MALE = 'Ali Ahmed Bilal Danish Farhan Faisal Hamza Imran Jawad Kamran Zain Usman Salman Shahid Tariq Nadeem Waqar Zubair Hassan Raza Asad Adnan Omar Rashid Sohail Junaid Fahad Arslan Naveed Rizwan Munir Iqbal Akram Babar Yasir Asif Kashif Rohan Arjun Vikram Raj Aman Sunny Bheem Chutki Kalia Jaggu Raju Golu Titu Munna Pappu Bablu Chotu Shera Bunty Rocky Max Leo Sam Tom Ravi Dev Karan'.split(' ');
const FEMALE = 'Ayesha Fatima Zainab Maryam Sana Hina Noor Iqra Bushra Sadia Saima Nida Rabia Farah Amna Laiba Mahnoor Hira Kiran Sidra Mehwish Rukhsar Shabana Nargis Zubaida Anjali Priya Pooja Meera Kavita Sita Gita Radha Lakshmi Durga Rani Chutki Munni Guddi Pinky Bella Mia Lily Zara Sara Dua Eman Alina Ruby Pari Gulab'.split(' ');
const NICK = ['', '', '', 'Khan', 'Shah', 'Malik', 'Chaudhry', 'Baloch', 'Mirza', 'Sheikh', 'Butt', 'Lodhi', 'Gill', 'Singh', 'Sharma', 'Verma', 'Patel', 'Das', 'Rao', 'Bhai', 'Baba', 'Chacha', 'Mamu', 'Ustad', 'Pappu', 'Gola', 'Lambu', 'Chotu'];
// v10 WESTERN cast (USA/UK audience): English names, natural western hair colours, light eye colours, jeans/hoodies/jackets/sneakers.
const W_MALE = 'Jack Oliver Harry Leo Noah Charlie Theo Oscar Henry Archie Ethan Liam Mason Logan Lucas Owen Caleb Wyatt Jacob Ryan Tyler Dylan Max Sam Ben Finn Toby Alfie George Freddie Arthur Teddy Milo Felix Hugo Jasper Marcus Darnell Andre Malik Elijah Isaiah Mateo Diego Carlos Marco Kenji Ray Walter Frank Earl Gus Hank Bernie Walt Murray'.split(' ');
const W_FEMALE = 'Olivia Amelia Isla Ava Emily Sophie Grace Lily Ella Mia Chloe Ruby Poppy Evie Harper Zoe Hannah Abby Lucy Maddie Riley Nora Hazel Ivy Willow Daisy Rosie Molly Penny Maya Aaliyah Imani Jada Sofia Lucia Elena Camila Mei Martha Edith Mabel Doris Agnes Betty Pearl June Kate Tess'.split(' ');
const W_LAST = ['', '', 'Miller', 'Parker', 'Bennett', 'Brooks', 'Carter', 'Hughes', 'Walker', 'Turner', 'Hayes', 'Murphy', 'Cooper', 'Fletcher', 'Dawson', 'Reed', 'Price', 'Wells', 'Russo', 'Garcia', 'Lopez', 'Kim', 'Nguyen', 'Johnson', 'Jackson', 'Okafor', 'O\'Brien', 'McKenzie', 'Thompson', 'Baker'];
const W_EYE = ['#3f6fb0', '#5a86c0', '#4f7a4a', '#6a8a50', '#8a6236', '#5a3a20', '#6a4a2a', '#71879a', '#3a2416'];
const W_HAIR_LIGHT = ['#e3bf6a', '#d2a456', '#b9853e', '#8f5a2c', '#6a4126', '#4a2e1c', '#a8461e', '#c4652c', '#2a1a12', '#5a3a24'], W_HAIR_DARK = ['#1a1210', '#24170f', '#2e1d14', '#3a2418', '#1e1512'];
const W_FIT = { shalwar: 'casual', sari: 'dress', robe: 'robe' }, W_DROP_HEAD = ['topi', 'pagri', 'turban', 'dupatta', 'hijab', 'jinnah'], W_DROP_BODY = ['gamchha', 'dupatta', 'shawl', 'saree', 'tasbeeh'];
const EYE = ['#2a1c12', '#3a2616', '#4a3020', '#2a2018', '#3a3a28', '#4a5a48', '#3a4a58', '#5a3a28'];
export function makeCitizen(seed = 1, o = {}) {
  const rng = mul32((seed * 2654435761) >>> 0 ^ 0x9e3779b9), r = () => rng(), pick = (a) => a[Math.floor(r() * a.length) % a.length], ch = (p) => r() < p, rg = (a, b) => a + r() * (b - a);
  const wpick = (list) => { let s = list.reduce((a, b) => a + b[1], 0), x = r() * s; for (const [k, w] of list) { x -= w; if (x <= 0) return k; } return list[0][0]; };
  // ---- who ----
  let pr = o.profession ? (typeof o.profession === 'string' ? BY_ID[o.profession] : o.profession) : null;
  if (!pr) { const pool = o.set ? bySet(o.set) : PROFESSIONS; pr = pool[Math.floor(r() * pool.length)]; } if (!pr) throw new Error('unknown profession ' + o.profession);
  const sex = o.sex || (pr.sex === 'mf' ? (ch(0.5) ? 'm' : 'f') : pr.sex), f = sex === 'f';
  const age = Math.round(o.age ?? rg(pr.age[0], pr.age[1])), kid = age < 14, elder = age >= 62, age01 = Math.max(0, Math.min(1, (age - 22) / 60));
  const WEST = (o.region || 'western') === 'western' || o.west === true;
  const skinKey = wpick(REGION[o.region || 'western']), skin = o.skin || SKIN[skinKey], skinHex = skin;
  // ---- body ----
  let buildKey = o.build || (kid ? 'kid' : elder ? 'elder' : pick(pr.build || ['avg', 'avg', 'slim', 'stocky', 'athletic', 'heavy'])); if (f && (buildKey === 'stocky' || buildKey === 'athletic')) buildKey = ch(0.5) ? buildKey : 'avg';
  const cm = kid ? 75 + 6.2 * age + rg(-4, 4) : (f ? 160 + rg(-8, 8) : 173 + rg(-9, 9)) - (elder ? 4 : 0), bigK = pr.big ? 1.32 : 1, height = 0.9 * (cm / 178) * bigK * (o.heightK || 1);
  const headScale = (kid ? 1.12 + Math.max(0, 13 - age) * 0.022 : f ? 0.96 : 0.98) * rg(0.95, 1.04);
  const bw = { avg: 1, slim: 0.93, athletic: 1.03, stocky: 1.08, heavy: 1.14, elder: 0.97, kid: 0.9 }[buildKey] || 1, belly = { heavy: 0.4, stocky: 0.18, elder: 0.12, avg: 0.04 }[buildKey] || 0;
  // ---- face + hair ----
  const face = { ...randomFace(seed * 7 + 13), age: kid ? 0 : age01 }; if (kid) { face.eyeSize *= 1.12; face.noseL *= 0.85; face.jaw = Math.min(face.jaw, 0.78); } if (f) { face.lipFull *= 1.1; face.brow *= 0.8; face.jaw *= 0.94; face.noseW *= 0.95; }
  const PXM = o.pixar !== false;   // v10: Pixar 2.5D head (big eyes, button nose, round cranium) - pass {pixar:false} for the v9 look
  if (PXM) { const R = (a, b) => rg(a, b), P1 = (a) => a[Math.floor(rng() * a.length) % a.length];   // EVERY face its own map; men and women built differently
    const shape = P1(f ? ['oval', 'heart', 'oval', 'heart', 'long'] : ['square', 'oblong', 'round', 'triangle', 'oval', 'heavy']);
    const SH = { oval: [1.04, 0.9, 0.0, 1.05], heart: [1.0, 0.82, 0.04, 0.88], round: [1.12, 0.9, -0.06, 1.15], long: [0.96, 0.86, 0.06, 0.95], square: [1.06, 1.12, -0.02, 1.35], oblong: [0.9, 1.0, 0.12, 1.2], triangle: [0.94, 1.18, 0.0, 1.25], heavy: [1.16, 1.1, -0.05, 1.3] }[shape];
    face.shape = shape; face.w = SH[0] * R(0.95, 1.05); face.jaw = SH[1] * R(0.92, 1.08) * (kid ? 0.9 : 1); face.chin = SH[2] + R(-0.03, 0.03); face.chinW = SH[3] * R(0.9, 1.1);
    face.crown = R(-0.06, 0.08); face.fore = R(-0.03, 0.05); face.cheek = f ? R(0.2, 0.6) : R(0, 0.4);
    face.eyeGap = 0.064 * R(0.94, 1.08); face.eyeY = R(-0.008, 0.016); face.eyeSize = kid ? (f ? R(0.98, 1.08) : R(0.86, 0.95)) : f ? (elder ? R(0.86, 0.94) : R(0.98, 1.1)) : elder ? R(0.7, 0.8) : R(0.72, 0.84);
    const es = P1(f ? ['almond', 'round', 'almond', 'upturned', 'upturned'] : ['hooded', 'hooded', 'almond', 'deep', 'narrow', 'downturned']);
    face.eyeW = { almond: 1.12, round: 1.0, upturned: 1.1, hooded: 1.08, narrow: 1.18, deep: 1.05, downturned: 1.08 }[es] * R(0.95, 1.05); face.eyeH = { almond: 0.88, round: 1.06, upturned: 0.9, hooded: 0.86, narrow: 0.76, deep: 0.85, downturned: 0.9 }[es];
    face.eyeTilt = { upturned: 0.08, downturned: -0.07, almond: 0.03 }[es] ?? R(-0.02, 0.02); face.lidRest = f ? R(0.04, 0.12) + (elder ? 0.1 : 0) : ({ hooded: 0.3, narrow: 0.28, deep: 0.24, downturned: 0.24 }[es] ?? R(0.16, 0.24)) + (elder ? 0.08 : 0);
    face.browArc = f ? R(0.45, 0.75) : R(-0.1, 0.15); face.browPeak = f ? R(1.25, 1.45) : R(0.95, 1.15); face.browAng = R(-0.008, 0.008); face.browTaper = f ? R(0.55, 0.8) : R(0.1, 0.45); face.brow = f ? R(0, 0.3) : R(0.4, 1.1);
    face.noseL = kid ? R(0.55, 0.85) : f ? R(0.55, 0.8) : R(0.95, 1.6); face.noseW = kid ? R(0.85, 1.05) : f ? R(0.68, 0.85) : R(1.0, 1.45); face.nHump = f ? R(0, 0.2) : R(0, 1.0); face.nUp = f ? R(0.1, 0.6) : R(-0.35, 0.25);
    face.mouthY = R(-0.132, -0.112); face.lipFull = f ? R(1.05, 1.45) : R(0.6, 1.0); face.mouthW = f ? R(0.85, 1.05) : R(0.95, 1.25);
    face.pupil = R(0.36, 0.46); face.ear = R(0.85, 1.2); face.blush = f ? R(0.35, 0.6) : R(0.05, 0.25); if (f) { face.jaw *= 0.88; face.chinW *= 0.85; face.w *= 0.96; face.cheek = R(0.3, 0.6); } face.eyeStyle = es; }
  const headScalePX = (kid ? 1.15 + Math.max(0, 10 - age) * 0.012 : f ? 0.94 : elder ? 0.95 : 0.96) * rg(0.97, 1.03);
  const grey = elder || (age > 48 && ch((age - 40) / 40)); const hairPal = ['#16110e', '#1a1210', '#201612', '#2a1c14', '#34241a', '#46301e', '#5a3a22'], gray = ['#b0aca2', '#c8c4ba', '#d8d4cc', '#9a968c'];
  let hairC = grey ? pick(gray) : (ch(0.04) ? pick(['#8a4a22', '#c8a050', '#a02820']) : pick(hairPal));
  if (WEST && !grey) hairC = ['fair', 'peach', 'ruddy', 'olive'].includes(skinKey) ? pick(W_HAIR_LIGHT) : pick(W_HAIR_DARK);
  let hairStyle, extra = null; const hp = pr.hair || null;
  if (hp && hp.replace('?', '') === 'bald' && (!hp.includes('?') || ch(0.4))) hairStyle = 'none';
  else if (f) { hairStyle = WEST ? pick(['bob', 'side', 'side', 'curly', 'bob']) : pick(['bun', 'bob', 'crop', 'side', 'curly', 'bun']); const e = hp ? hp.replace('?', '') : WEST ? pick(['long', 'long', 'long', 'ponytail', null]) : pick(['long', 'braid', 'ponytail', 'long', 'braid', null, null]); if (e && (!hp || !hp.includes('?') || ch(0.5)) && e !== 'bald' && e !== 'gray') { extra = e; if (e === 'afro') hairStyle = 'none'; else if (e === 'long' || e === 'braid' || e === 'ponytail' || e === 'pigtails') hairStyle = pick(['crop', 'side', 'crop']); } }
  else { hairStyle = pick(['short', 'crop', 'side', 'short', 'curly', 'crop']); if (grey || (age > 55 && ch(0.5))) hairStyle = ch(0.5) ? 'gray' : hairStyle; if (age > 40 && ch(0.12)) hairStyle = 'gray'; if (hp && hp.replace('?', '') === 'long') { extra = 'long'; hairStyle = 'crop'; } else if (hp === 'afro') { extra = 'afro'; hairStyle = 'none'; } else if (hp === 'topknot') { extra = 'topknot'; hairStyle = 'none'; } else if (hp === 'gray') hairStyle = 'gray'; else if (ch(0.04)) { extra = pick(['afro', 'mop']); if (extra === 'afro') hairStyle = 'none'; } }
  if (hp === 'gray') hairC = pick(gray); if (hp && hp.startsWith('pigtails') && (kid || ch(0.5)) && f) { extra = 'pigtails'; hairStyle = 'crop'; } if (hp && hp.startsWith('ponytail') && f && ch(0.6)) { extra = 'ponytail'; hairStyle = 'crop'; }
  // ---- clothes ----
  const fitW = WEST ? ((pr.fit === 'dress' && !kid && ch(0.5)) ? 'casual' : (W_FIT[pr.fit] || pr.fit)) : pr.fit;
  const col = (p) => { if (!p) return pick(PAL.bright); const k = pick(Array.isArray(p) ? p : [p]); if (k === 'skin') return mixHex(skinHex, '#ffffff', 0.02); if (k.startsWith('#')) return k; return pick(PAL[k] || PAL.earth); };
  let topC = col(pr.c), same = (pr.b || []).includes('same'), botC = same ? shade(topC, ch(0.5) ? 1 : 0.88) : col((pr.b || ['dark']).filter((x) => x !== 'same')); if (pr.c && pr.c[0] === 'white' && ch(0.3)) topC = pick(PAL.cream);
  const accent = pick(PAL.bright), shoeC = pick(['#2a2018', '#3a2a1c', '#1e1a18', '#4a3a28', '#2a2a30', '#5a4030']);
  const spec = { seed, sex, skin: skinHex, face, hair: hairC, hairStyle, browColor: shade(grey ? '#9a968c' : hairC, 1), eyeColor: WEST && ['fair', 'peach', 'ruddy', 'olive'].includes(skinKey) ? pick(W_EYE) : pick(EYE), headScale: PXM ? headScalePX : headScale, pixar: PXM, lashes: PXM && f, freckles: PXM && (kid ? ch(0.25) : ch(0.08)), browW: PXM ? (f ? rg(16, 23) : rg(30, 44)) : (f ? 22 : 30), lip: PXM && f && !kid && ch(0.85) ? pick(['#b8405a', '#c0506a', '#a83a4a', '#c46a72', '#9e3d52']) : undefined, height, shoe: shoeC, build: { w: bw, d: 1 + belly * 0.5, belly, shoulder: 1, arm: 1, leg: 1 }, bags: age > 38 || (age > 25 && ch(0.2)), wrinkles: age01 > 0.45 ? age01 : 0, lip: f ? mixHex(skinHex, pick(['#8a2a38', '#a03a48', '#7a2a30', '#b04a50']), 0.5) : undefined };
  if (!f && !kid) { const bp = (x) => (x === undefined ? 0 : x); const be = bp(pr.beard) + (pr.beard === undefined ? 0.25 : 0), mu = bp(pr.mustache) + (pr.mustache === undefined ? 0.12 : 0); if (ch(be * (age > 22 ? 1 : 0.2))) { spec.beard = grey ? pick(gray) : shade(hairC, 1); spec.beardFull = Math.min(1, 0.45 + (pr.beard || 0) * 0.7 + (grey ? 0.2 : 0)); } else if (ch(0.4)) spec.stubble = hairC; if (ch(mu)) spec.mustache = grey ? pick(gray) : hairC; }
  const wear = { face: [], body: [] }; const flag = (x) => (typeof x === 'string' && x.endsWith('?')) ? [x.slice(0, -1), ch(0.5)] : [x, true];
  const fit = fitW; const T = pick(['stripes', 'check', 'dots', 'floral', 'vstripes', 'zigzag']); const pat = ch(f ? 0.28 : 0.14) && ['casual', 'dress', 'kid', 'shalwar', 'sports'].includes(fit) ? { type: T, c2: shade(topC, ch(0.5) ? 1.35 : 0.65), n: 6 } : null;
  if (fit === 'casual' || fit === 'work' || fit === 'kid' || fit === 'sports') { spec.top = topC; spec.bottom = botC; if (pat && fit !== 'work') spec.topPattern = pat; if (fit === 'sports' && ch(0.4) || (fit === 'kid' && !f && ch(0.4))) { spec.shorts = true; spec.sock = '#e8e8e0'; } if (fit === 'work' && ch(0.5)) spec.longSleeve = true; if (fit === 'kid' && f && ch(0.6)) { spec.kameez = { color: topC, len: 0.5 }; spec.top = topC; } if (pr.c && pr.c[0] === 'skin') { spec.top = skinHex; spec.topPattern = null; } }
  else if (fit === 'shalwar' || fit === 'dress') { spec.kameez = { color: topC, len: (f ? 0.7 : 0.64) + rg(-0.03, 0.05) }; spec.top = topC; spec.baggy = fit === 'shalwar' || ch(0.5); spec.bottom = same ? shade(topC, 0.95) : botC; if (pat && fit === 'dress') spec.topPattern = pat; if (ch(0.4)) spec.trim = accent; if (fit === 'shalwar' && !f && !kid && ch(0.35)) spec.waistcoat = pick(['#2f3a4a', '#3a4a3a', '#5a2a2a', '#2a3a5a']); }
  else if (fit === 'robe') { spec.kameez = { color: topC, len: 0.9 }; spec.top = topC; spec.baggy = false; spec.bottom = shade(topC, 0.9); if (ch(0.5)) spec.trim = accent; }
  else if (fit === 'sari') { spec.kameez = { color: topC, len: 0.94 }; spec.top = pick(PAL.bright); spec.baggy = false; spec.bottom = shade(topC, 0.9); spec.trim = pick(PAL.gold); wear.body.push(['saree', topC]); }
  else if (fit === 'suit' || fit === 'uniform' || fit === 'labcoat') { spec.coat = fit === 'labcoat' ? '#f2f2ee' : topC; if (fit === 'labcoat') spec.longCoat = true; else spec.coatLen = true; spec.shirt = fit === 'labcoat' ? pick(PAL.pastel) : (fit === 'uniform' ? shade(topC, 1.2) : '#e8e4da'); spec.bottom = botC; spec.shoe = fit === 'suit' ? '#1e1a18' : shoeC; if (fit === 'suit' && !f) { spec.noTie = false; spec.tie = accent; } else spec.noTie = true; if (fit === 'uniform' && ch(0.5)) spec.belt = true; }
  else if (fit === 'apron') { spec.top = topC; spec.bottom = botC; spec.apron = pr.ap && typeof pr.ap === 'string' ? col(pr.ap) : pick(['#f0ece0', '#e6dfcf', '#c8b898', '#a8bcd0']); if (pat) spec.topPattern = pat; }
  else if (fit === 'armor') { spec.coat = col('steel'); spec.straightCoat = true; spec.noTie = true; spec.bottom = shade(col('steel'), 0.8); spec.shoe = '#2a2a30'; wear.body.push(['cape', pick(PAL.red)]); }
  // ---- head wear / accessories from the profession ----
  const hd = pr.head; if (hd && !o.noHat) { const [k, on] = flag(hd); if (on && k) { wear.head = k; wear.headColor = pr.hc || col(pr.c) || accent; if (k === 'turban' || k === 'pagri') wear.headColor = pr.hc || pick(['#c0392b', '#d8a030', '#2a5a9a', '#e8e0d0', '#2a8a4a']); if ((k === 'hijab' || k === 'dupatta') && pr.hc) wear.headColor = pr.hc; } }
  if (f && !wear.head && (fit === 'dress' || fit === 'sari') && ch(0.22)) { wear.head = 'dupatta'; wear.headColor = accent; }
  if (extra && !(wear.head && ['hijab', 'hood', 'helmet', 'turban', 'pagri', 'military'].includes(wear.head))) { wear.hair = extra; wear.hairColor = hairC; }
  for (const x of pr.face || []) { const [k, on] = flag(x); if (on) wear.face.push(k); } for (const x of pr.body || []) { const [k, on] = flag(x); if (on) wear.body.push([k, accent]); }
  if (f && !kid && ch(0.45) && !wear.face.includes('earrings')) wear.face.push(['earrings', pick(PAL.gold)]); if (f && !kid && (pr.sets || []).some((s) => ['village', 'wedding', 'festival', 'home'].includes(s)) && ch(0.3)) wear.face.push('bindi');
  if (!f && !kid && age > 45 && ch(0.2) && !wear.face.includes('glasses') && !wear.face.includes('sunglasses')) wear.face.push('glasses'); if (kid && ch(0.12)) wear.face.push('freckles'); if (o.accessories) { for (const a of o.accessories) wear.body.push(a); }
  if (WEST) {
    if (wear.head && W_DROP_HEAD.includes(wear.head)) { wear.head = (!f && ch(0.25)) ? 'cap' : undefined; wear.headColor = pick(PAL.bright); }
    wear.body = wear.body.filter((b) => !W_DROP_BODY.includes(Array.isArray(b) ? b[0] : b)); wear.face = wear.face.filter((x) => x !== 'bindi' && !(Array.isArray(x) && x[0] === 'bindi'));
    if (fit === 'casual' || fit === 'kid' || fit === 'work') {   // jeans / chinos, tees, flannel, hoodie colours, open jackets, sneakers
      const jeans = ['#3d5f94', '#2c4673', '#4f74a8', '#283652', '#6b5a44', '#c8b48a', '#2a2a30'];
      if (!spec.shorts) spec.bottom = pick(jeans); spec.top = pick(['#e8503a', '#3a7ad8', '#f0b830', '#3ab870', '#f4f0e8', '#2a2a34', '#8a5ad8', '#e870a8', '#f08a30', '#5ab8d8', '#c8384a', '#7a9a5a']);
      if (!spec.topPattern && ch(0.18)) spec.topPattern = { type: 'check', c2: shade(spec.top, 0.6), n: 8 };
      if (!kid && fit !== 'work' && ch(0.3)) { spec.coat = pick(['#4a6a9a', '#5a6a3a', '#6a4a2e', '#2a2a30', '#8a2a2a']); spec.coatLen = true; spec.jacket = true; spec.noTie = true; spec.shirt = spec.top; }
      if (ch(0.5)) spec.longSleeve = true; spec.collar = shade(spec.top, 1.1);
      spec.shoe = pick(['#f2f2ee', '#e84a3a', '#2a3a6a', '#2a2a30', '#f2f2ee', '#6a4a2e']); spec.sole = '#f4f2ec'; spec.belt = !kid && ch(0.5) ? undefined : false; spec.beltColor = '#5a3a22';
    }
    if (fit === 'dress') { spec.kameez = { color: topC, len: f ? 0.55 : 0.5 }; spec.baggy = false; spec.bottom = f ? mixHex(skinHex, '#ffffff', 0.04) : pick(['#3d5f94', '#2a2a30']); if (f) { spec.skirt = true; spec.legs = mixHex(skinHex, '#2a2a30', 0.15); } spec.trim = null; }
  }
  // ---- story-driven look: c = makeCitizen(seed, { look:{ hair:'long'|'bob'|'curly'|'short'|'crop'|'side'|'ponytail'|'pigtails'|'braid'|'afro'|'bun'|'bald',
  //      hairColor:'blonde'|'red'|'auburn'|'brown'|'black'|'gray'|'#hex', skin:'fair'|'peach'|'ruddy'|'olive'|'tan'|'brown'|'darkBrown'|'deep'|'#hex', eyes:'blue'|'green'|'brown'|'hazel'|'gray'|'#hex',
  //      glasses:true, beard:true|'full'|'stubble'|false, mustache:true, freckles:true, lipstick:'#hex'|false, earrings:true|false,
  //      top:'#hex', bottom:'#hex', shoes:'#hex', outfit:'casual'|'suit'|'dress'|'hoodie'|'jacket', face:{ eyeSize, noseL, jaw, ... } } })
  const L = o.look || {};
  if (L) {
    const HC = { blonde: '#e3bf6a', 'dark blonde': '#b9853e', red: '#b8461e', ginger: '#c4652c', auburn: '#8a3a22', brown: '#5a3a24', 'light brown': '#8f5a2c', black: '#1a1210', gray: '#b8b4aa', grey: '#b8b4aa', white: '#e4e2dc' };
    const EC = { blue: '#3f6f9a', green: '#4a7a4a', brown: '#5a3a20', hazel: '#7a6030', gray: '#6a7a86', grey: '#6a7a86', dark: '#2a1a10' };
    if (L.skin) { const sh = SKIN[L.skin] || L.skin; spec.skin = sh; }
    if (L.hairColor) { spec.hair = HC[L.hairColor] || L.hairColor; spec.browColor = shade(spec.hair, ['gray', 'grey', 'white'].includes(L.hairColor) ? 0.85 : 1); if (wear.hair) wear.hairColor = spec.hair; if (spec.beard) spec.beard = spec.hair; }
    if (L.hair) { const h = L.hair; delete wear.hair; spec.hairStyle = 'crop';
      if (['short', 'crop', 'side', 'curly', 'bob', 'bun', 'gray'].includes(h)) spec.hairStyle = h;
      else if (h === 'bald') spec.hairStyle = 'none';
      else if (['long', 'ponytail', 'pigtails', 'braid', 'afro', 'topknot'].includes(h)) { wear.hair = h; wear.hairColor = spec.hair; spec.hairStyle = h === 'afro' || h === 'topknot' ? 'none' : f ? (h === 'long' ? 'side' : 'crop') : 'crop'; } }
    if (L.eyes) spec.eyeColor = EC[L.eyes] || L.eyes;
    if (L.glasses !== undefined) { wear.face = wear.face.filter((x) => x !== 'glasses'); if (L.glasses) wear.face.push('glasses'); }
    if (L.freckles !== undefined) spec.freckles = !!L.freckles;
    if (L.beard !== undefined) { delete spec.beard; delete spec.stubble; if (L.beard === 'stubble') spec.stubble = spec.hair; else if (L.beard) { spec.beard = spec.hair; spec.beardFull = L.beard === 'full' ? 1 : 0.6; } }
    if (L.mustache !== undefined) spec.mustache = L.mustache ? spec.hair : undefined;
    if (L.lipstick !== undefined) spec.lip = L.lipstick || undefined;
    if (L.earrings !== undefined) { wear.face = wear.face.filter((x) => !(Array.isArray(x) && x[0] === 'earrings') && x !== 'earrings'); if (L.earrings) wear.face.push(['earrings', typeof L.earrings === 'string' ? L.earrings : '#d8b048']); }
    if (L.outfit === 'suit') { spec.coat = L.top || '#2a2e3a'; spec.coatLen = true; spec.shirt = '#f0eee8'; spec.bottom = L.bottom || spec.coat; delete spec.kameez; delete spec.skirt; }
    else if (L.outfit === 'jacket') { delete spec.kameez; delete spec.skirt; spec.coat = pick(['#4a6a9a', '#5a6a3a', '#6a4a2e', '#2a2a30', '#8a2a2a']); spec.coatLen = true; spec.jacket = true; spec.noTie = true; spec.shirt = spec.top; }
    else if (L.outfit === 'dress' && f) { spec.kameez = { color: L.top || spec.top || '#d84a6a', len: 0.55 }; spec.skirt = true; spec.legs = mixHex(spec.skin, '#2a2a30', 0.15); spec.baggy = false; delete spec.coat; }
    else if (L.outfit === 'casual' || L.outfit === 'hoodie') { delete spec.coat; delete spec.kameez; delete spec.skirt; delete spec.apron; if (L.outfit === 'hoodie') { spec.longSleeve = true; spec.hood = true; } }
    if (L.outfit) { wear.body = wear.body.filter((b) => ['earrings', 'watch', 'bag'].includes(Array.isArray(b) ? b[0] : b)); delete spec.topPattern; delete spec.apron; }
    if (L.top) { spec.top = L.top; if (spec.kameez) spec.kameez.color = L.top; if (spec.shirt && !spec.coat) spec.shirt = L.top; }
    if (L.bottom) spec.bottom = L.bottom; if (L.shoes) spec.shoe = L.shoes;
    if (L.face) Object.assign(face, L.face);
  }
  if (PXM && wear.hair === 'afro') { spec.hairStyle = 'afro'; delete wear.hair; }
  // ---- build the 3D person ----
  const P = o.dry ? null : new Person(spec); if (P) { { const bk = buildKey === 'kid' ? 'kid' : buildKey, B0 = BUILDS[bk] || BUILDS.avg; upgradeBody(P, PXM ? { sex, build: bk, arm: B0.arm * 1.12, leg: B0.leg * 1.08, muscle: Math.min(B0.muscle, 0.45), bust: 0.02, neck: B0.neck * 1.05 } : { sex, build: bk }); } dress(P, wear); }
  // ---- tool ----
  let toolKey = pr.tool, tool = null; if (toolKey) { const [k, on] = flag(toolKey); if (on) toolKey = k; else toolKey = null; } if (toolKey && !o.dry) tool = makeAnyTool(toolKey, { color: accent });
  const first = WEST ? (f ? pick(W_FEMALE) : pick(W_MALE)) : (f ? pick(FEMALE) : pick(MALE)), nick = WEST ? pick(W_LAST) : pick(NICK), name = (nick && !['Bhai', 'Baba', 'Chacha', 'Mamu', 'Ustad', 'Pappu', 'Gola', 'Lambu', 'Chotu'].includes(nick)) ? `${first} ${nick}` : nick ? `${nick === 'Bhai' || nick === 'Baba' ? first + ' ' + nick : first}` : first;
  const style = { energy: Math.max(0.6, Math.min(1.8, (pr.energy || 1) * rg(0.85, 1.15) * (elder ? 0.8 : kid ? 1.15 : 1))), emo: pr.emo || 'calm', idle: pick(['calm', 'curious', 'happy', 'calm']) };
  const voice = { pitch: +(kid ? rg(1.5, 1.9) - age * 0.02 : f ? rg(1.15, 1.4) : rg(0.72, 1.0)).toFixed(2), rate: +(rg(0.9, 1.1) * (elder ? 0.88 : kid ? 1.1 : 1)).toFixed(2) };
  const key = [pr.id, sex, age, skinKey, hairStyle, extra, wear.head, topC, botC, spec.beard ? 'b' : '', spec.mustache ? 'm' : '', buildKey, face.w.toFixed(3), face.jaw.toFixed(3), face.noseL.toFixed(3)].join('|');
  return { P, seed, name, profession: pr, age, sex, wear, tool, toolKey, style, voice, build: buildKey, skinKey, key, spec, height, hairExtra: wear.hair || null };
}
function makeAnyTool(k, o) { if (TOOLS[k]) return makeTool(k, o); const m = { book: PR.makeBook, stick: PR.makeStick, bag: PR.makeBag, bottle: PR.makeBottle, cup: PR.makeCup, lantern: PR.makeLantern, box: PR.makeBox, key: PR.makeKey }[k]; return m ? m(o) : makeTool('pen', o); }
// carry the tool: arm pose for the grip + a per-frame hook that puts the prop in the palm (call after P.update(pose))
export function toolPose(c, hand = 'R') { const g = c.tool ? Object.keys(c.tool.grips)[0] : null; return g ? { ['arm' + (hand === 'R' ? 'L' : 'R')]: { f: 38, o: 8, b: 78 } } : {}; }
export function holdTool(c, scene, hand = 'L') { if (!c.tool) return () => {}; const g = Object.keys(c.tool.grips)[0]; scene.add(c.tool.group); return () => PR.propInHand(c.P, hand, c.tool, g); }
export function crowd(seed, n, o = {}) { const out = [], seen = new Set(); let i = 0; while (out.length < n && i < n * 6) { const c = makeCitizen(seed * 1000 + i++, o); if (!seen.has(c.key)) { seen.add(c.key); out.push(c); } else c.P.root.removeFromParent(); } return out; }
export const PROFESSION_COUNT = PROFESSIONS.length;

// ---- makeCast: every member of a story gets an ORIGINAL face. Tries many seeds per member and keeps the one that is
// most different from everyone already cast (skin, hair colour + style, face shape, eyes, nose, lips, build, glasses, beard).
const hexD = (a, b) => { if (!a || !b) return a === b ? 0 : 1; const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return Math.hypot(((x >> 16) & 255) - ((y >> 16) & 255), ((x >> 8) & 255) - ((y >> 8) & 255), (x & 255) - (y & 255)) / 441; };
export function lookDistance(a, b) {
  const A = a.spec, B = b.spec, fa = A.face, fb = B.face; let d = 0;
  d += 2.0 * hexD(A.skin, B.skin) + 2.5 * hexD(A.hair, B.hair) + (A.hairStyle !== B.hairStyle ? 1.2 : 0) + ((a.hairExtra || '') !== (b.hairExtra || '') ? 1.2 : 0);
  d += (fa.shape !== fb.shape ? 0.8 : 0) + (fa.eyeStyle !== fb.eyeStyle ? 0.6 : 0) + 1.2 * hexD(A.eyeColor, B.eyeColor);
  d += 3 * Math.abs(fa.eyeSize - fb.eyeSize) + 2 * Math.abs(fa.noseL - fb.noseL) + 2 * Math.abs(fa.lipFull - fb.lipFull) + 4 * Math.abs(fa.w - fb.w) + 2 * Math.abs(fa.jaw - fb.jaw) + Math.abs(fa.browArc - fb.browArc);
  d += (a.build !== b.build ? 0.5 : 0) + (a.wear.face.includes('glasses') !== b.wear.face.includes('glasses') ? 0.8 : 0) + ((!!A.beard) !== (!!B.beard) ? 0.8 : 0) + hexD(A.lip, B.lip) + hexD(A.top, B.top) * 0.6;
  return d;
}
export function makeCast(list, o = {}) {   // list: [{ seed?, sex, age, profession, look, ... }]  ->  citizens, all clearly different
  const out = [], tries = o.tries ?? 24;
  for (const [i, m] of list.entries()) {
    const s0 = m.seed ?? (1000 + i * 7919); let best = s0, bestD = -1;
    if (!m.fixedSeed) for (let k = 0; k < tries; k++) { const sd = s0 + k * 104729, c = makeCitizen(sd, { ...m, dry: true });
      const d = out.length ? Math.min(...out.map((x) => lookDistance(c, x) + (x.sex !== c.sex ? 3 : 0) + Math.abs(x.age - c.age) / 15)) : 1e9; if (d > bestD) { bestD = d; best = sd; } if (!out.length) break; }
    const c = makeCitizen(best, m); c.castSeed = best; out.push(c);
  }
  return out;
}
