// my_worlds.js : YOUR NEW LOCATIONS.  Every world here becomes usable in story JSON as  "world": "<name>".
// Contract: (ctx) => { build geometry; return { kind, look, camHint, songStage } }.  Actors stand around x∈[-3,3], z∈[-1,1] facing +z;
// the camera sits at +z looking toward -z, so put walls/backdrops at z < -3 and keep z > 2 open (camera space).
//   ctx.B.box(w,h,d, mat, x,y,z, yaw, {uv})   ctx.B.cyl(rTop,rBot,h, mat, x,y,z)   ctx.B.sph(r, mat, x,y,z, {sx,sy,sz})   ctx.B.cone(r,h, mat, x,y,z)
//   ctx.N.tree('broadleaf'|'palm'|'pine', {x,z,h,palette})  ctx.N.bush(x,z,r,palette)  ctx.N.flowers(x,z,r,n)  ctx.N.grass(x,z,r,n,cols)  ctx.N.pond(x,z,r,col)  ctx.N.cloud(x,y,z,s)
//   ctx.r() = seeded random (same seed -> same world).  ctx.count(n) scales clutter by quality.  ctx.seats.push({x,z,yaw,h}) adds a seat.  ctx.lights.push({pos:[x,y,z], col:[r,g,b], range}) = lamp light (or KIT.lamp(ctx,x,y,z)).
//   KIT.tm(hex,{unlit,spec,shin,emis,noInk}) = toon material.  KIT.mt(texture,[rx,ry]) = textured material.  KIT.tex.planks/bricks/tiles/checker/carpet/stripes/plaster/marble(...)
//   KIT.wtex.siding/shingles/wood/asphalt/pavers/lawn/curtain/brickUK(...)   KIT.mkLook({...}) / KIT.WEST_LOOK_DAY() = lighting & colour grade.
//   Furniture helpers: KIT.floor, wallBack, wallSides, windowAt, door, table, bench, chair, crate, lamp, bunting, tree, usHouse, picket, mailbox, car, streetLamp, bench2.
import { registerWorld, KIT } from './worlds.js';
const { tm, mt, tex, wtex, mkLook } = KIT;

// EXAMPLE: a kid's bedroom at night (bed, desk, window with moon, posters, rug, toys, lamp glow)
registerWorld('bedroom', (ctx) => {
  const { B } = ctx, night = true;
  KIT.floor(ctx, mt(tex.planks('#c89a6a', 6), [3, 3]));
  KIT.wallBack(ctx, mt(wtex.siding('#9ab8d8'), [4, 3])); KIT.wallSides(ctx, tm('#a8c4e0'));
  KIT.windowAt(ctx, 2.6, 2.4, -4.1, 1.6, 1.4, night ? '#22305a' : '#bfe6ff', '#f4f0e8'); B.sph(0.22, tm('#fff4c8', { unlit: 1 }), 2.9, 2.7, -4.05);   // moon in the window
  B.box(2.2, 0.45, 1.3, tm('#f4f0ea'), -2.9, 0.35, -3.0); B.box(2.2, 0.12, 1.32, tm('#4a7ac8'), -2.9, 0.62, -3.0); B.box(0.6, 0.18, 0.9, tm('#ffffff'), -3.7, 0.74, -3.0); B.box(0.12, 1.1, 1.4, tm('#8a5a3a'), -4.05, 0.55, -3.0);   // bed
  B.box(1.4, 0.06, 0.6, tm('#b07a4a'), 0.2, 0.78, -3.8); for (const x of [-0.4, 0.8]) B.box(0.06, 0.78, 0.55, tm('#8a5a3a'), x, 0.39, -3.8); KIT.chair(ctx, 0.2, -3.2, Math.PI);   // desk + chair
  B.cyl(0.03, 0.08, 0.5, tm('#2a2a30'), 0.7, 1.05, -3.85); B.sph(0.12, tm('#ffe08a', { unlit: 1 }), 0.7, 1.32, -3.8); ctx.lights.push({ pos: [0.7, 1.35, -3.6], col: [1, 0.82, 0.55], range: 5 });   // desk lamp
  for (const [x, y, c] of [[-1.2, 2.6, '#e84a5a'], [-0.2, 2.9, '#f0c040'], [0.8, 2.5, '#4ac08a']]) B.box(0.6, 0.8, 0.03, tm(c, { unlit: 0.3 }), x, y, -4.12);   // posters
  B.cyl(1.4, 1.4, 0.02, tm('#d86a8a'), 0, 0.01, 0.2); for (let i = 0; i < 6; i++) B.box(0.18, 0.18, 0.18, tm(['#e84a3a', '#3a8ae8', '#f0c030'][i % 3]), 3.2 + (i % 3) * 0.22, 0.09 + Math.floor(i / 3) * 0.18, -2.6);   // rug + toy blocks
  ctx.seats.push({ x: -2.4, z: -2.6, yaw: 0, h: 0.62 });
  return { kind: 'indoor', look: mkLook({ sun: [0.3, 0.8, 0.5], lit: night ? '#ffd8a8' : '#fff1d6', litK: night ? 0.85 : 1.05, shade: night ? '#4a5a98' : '#8aa0d8', ambSky: night ? '#6a7ab8' : '#e6f2ff', ambGnd: '#c8a888', rim: '#a8c0ff', rimDir: [-0.5, 0.35, -0.75], fog: '#30385a', fogR: [20, 80], sky: ['#1a2040', '#2a3460', '#3a4878', '#4a5888'], vig: 0, glow: 0.4, sat: 1.1, contrast: 1.06, lo: '#e0e4ff', hi: '#fff0d8', exposure: night ? 0.85 : 0.95, shadow: 0.6, lift: 0.04, ink: '#2a2a34', inkW: 0.55 }),
    camHint: { pos: [0, 1.7, 7], look: [0, 1.2, -2], fov: 40 }, songStage: { center: [0, 0], r: 3 } };
});
