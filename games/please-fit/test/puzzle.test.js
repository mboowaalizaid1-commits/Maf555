/* node test/puzzle.test.js [levels] [seeds] [difficulties] : proves levels can be finished, that labels are honest,
   that harder settings really are harder, and that the difficulty settles where the player is */
const P = require('../js/puzzle.js'), assert = require('assert');
const N = +process.argv[2] || 60, SEEDS = +process.argv[3] || 2;
let worst = 0, worstN = 0, count = 0; const mods = {}, by = P.LEVELS.map(() => ({ n: 0, nodes: 0, pieces: 0, cells: 0 }));
for (const d of (process.argv[4] || '0,2,4,6,8,10').split(',').map(Number)) for (let s = 1; s <= SEEDS; s++) for (let n = 1; n <= N; n++) {
  const t = Date.now(), L = P.generate(n, s * 99991, d), dt = Date.now() - t; count++;
  if (dt > worst) { worst = dt; worstN = n + ' at ' + d; }
  mods[L.mod] = (mods[L.mod] || 0) + 1;
  for (const p of L.pieces) assert(P.connected(p.cells) && !P.pinched(p.cells));
  let pieces = L.pieces.map(p => p.cells), bone = L.pieces.map(p => !!p.bone), must = L.pieces.map(p => !!(p.mustCut || p.big)), left = L.cuts, steps = 0;
  assert.strictEqual(P.solve(L.board, pieces).ok, L.mercy, `level ${n} mercy label`);
  for (;;) {
    const a = P.advise(L.board, pieces, left, i => !bone[i], i => must[i]);
    if (a.type === 'place') break;
    assert.strictEqual(a.type, 'cut', `level ${n} seed ${s} d ${d} stuck (${L.mod})`);
    pieces = pieces.filter((_, i) => i !== a.piece).concat([a.cut.a, a.cut.b]);
    bone = bone.filter((_, i) => i !== a.piece).concat([false, false]); must = must.filter((_, i) => i !== a.piece); left--; assert(left >= 0 && ++steps < 5);
  }
  if (n > 10 && L.mod !== 'big') { const b = by[P.grade(d)]; for (let k = 0; k < 4; k++) b.nodes += Math.log2(1 + P.solve(L.board, pieces, 150000, P.rng(k + n)).nodes) / 4; b.n++; b.pieces += L.pieces.length; b.cells += L.board.w * L.board.h - L.board.holes.size; }
}
console.log('ok', count, 'levels solvable; slowest', worst + 'ms at level', worstN, mods);
by.forEach((b, i) => { if (b.n) console.log(P.LEVELS[i].padEnd(7), 'search effort 2^' + (b.nodes / b.n).toFixed(1), ' blocks', (b.pieces / b.n).toFixed(1), ' squares', (b.cells / b.n).toFixed(0)); });
for (let i = 1; i < 5; i++) if (by[i].n && by[i - 1].n) assert(by[i].nodes / by[i].n > by[i - 1].nodes / by[i - 1].n, 'harder must be harder: ' + P.LEVELS[i]);

/* pretend players: how long they take depends on the gap between the level and how good they are */
const r = P.rng(5), where = {};
for (const [who, able] of [['new', 1.5], ['average', 4], ['sharp', 7.5]]) {
  let skill = 1; const log = [];
  for (let n = 1; n <= 80; n++) { const d = P.target(n, skill), gap = d - able, time = Math.pow(2, gap * .45) * (.75 + r() * .5), hard = r() < .12 + gap * .12; skill = P.learn(skill, { time, par: 1, d, hints: hard && r() < .6 ? 1 : 0, tries: hard && r() < .4 ? 1 : 0 }); log.push(skill); }
  where[who] = log.slice(40).reduce((a, b) => a + b) / 40; console.log(who.padEnd(8), 'player settles at', where[who].toFixed(1), P.LEVELS[P.grade(where[who])], '| path', log.filter((_, i) => i % 10 === 9).map(x => x.toFixed(1)).join(' '));
  assert(Math.abs(where[who] - able) < 2, who + ' settled too far from their ability');
}
