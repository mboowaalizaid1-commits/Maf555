/* node test/puzzle.test.js : proves levels can be finished and that labels are honest */
const P = require('../js/puzzle.js'), assert = require('assert');
let worst = 0, worstN = 0; const mods = {};
const N = +process.argv[2] || 60, SEEDS = +process.argv[3] || 3;
for (let s = 1; s <= SEEDS; s++) for (let n = 1; n <= N; n++) {
  const t = Date.now(), L = P.generate(n, s * 99991), dt = Date.now() - t;
  if (dt > worst) { worst = dt; worstN = n; }
  mods[L.mod] = (mods[L.mod] || 0) + 1;
  for (const p of L.pieces) assert(P.connected(p.cells) && !P.pinched(p.cells));
  let pieces = L.pieces.map(p => p.cells), bone = L.pieces.map(p => !!p.bone), left = L.cuts, steps = 0;
  assert.strictEqual(P.solve(L.board, pieces).ok, L.mercy, `level ${n} mercy label`);
  for (;;) {
    const a = P.advise(L.board, pieces, left, i => !bone[i]);
    if (a.type === 'place') break;
    assert.strictEqual(a.type, 'cut', `level ${n} seed ${s} stuck (${L.mod})`);
    pieces = pieces.filter((_, i) => i !== a.piece).concat([a.cut.a, a.cut.b]);
    bone = bone.filter((_, i) => i !== a.piece).concat([false, false]); left--; assert(left >= 0 && ++steps < 5);
  }
}
console.log('ok', N * SEEDS, 'levels solvable; slowest', worst + 'ms at level', worstN, mods);
