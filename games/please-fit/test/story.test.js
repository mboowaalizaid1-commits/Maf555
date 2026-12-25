/* node test/story.test.js : orders can always be followed or refused, scenes come in the right order, every ending can be reached */
global.window = {}; const P = require('../js/puzzle.js'), S = require('../js/story.js'), assert = require('assert'), T = {}; let none = 0, all = 0;
for (let n = 1; n <= 90; n++) for (let s = 1; s <= 4; s++) {
  const L = P.generate(n, s * 777, 3), o = S.order(n, 0, { mercy: L.mercy, cuts: L.cuts, pieces: L.pieces, pair: L.pieces.length > 3 ? [0, 1] : null }, P.rng(n * 31 + s)); all++;
  if (!o) { none++; continue; } T[o.type] = (T[o.type] || 0) + 1; const need = L.pieces.filter(p => !p.decoy);
  if (o.type === 'want') assert(L.pieces[o.a] && !L.pieces[o.a].decoy, 'wants somebody who can be in the tin'); if (o.type === 'out') assert(L.pieces[o.a].decoy, 'only condemns somebody spare');
  if (o.type === 'gentle') assert(L.mercy, 'never asks for no cuts when a cut is needed'); assert(o.pay > 0 && !/undefined/.test(S.fill(S.ORDERS[o.type].rule, 'A', 'B')));
}
console.log('orders', T, 'none on', none, 'of', all);
const st = S.blank(0), seen = []; for (let n = 1; n <= 45; n++) { for (const q of S.pending(n, st)) { seen.push(n + ':' + q.key); st.seen.push(q.key); } } console.log('scenes', seen.join(' '));
assert.strictEqual(seen.join(' '), '1:i0 11:e0 11:i1 21:e1 21:i2 31:e2 31:i3 41:e3');
const x = { crew: [{ name: 'Pip', c: '#ff8a5c' }], gone: [{ name: '<Mo>' }], freed: [] }, e = { crew: [], gone: [], freed: [] };
for (const c of [x, e]) { for (const id in S.SCENES) { const g = S.draw(id, c); assert(!/undefined|NaN|<Mo>/.test(g), id); } for (const q of [...S.SHIFTS.flatMap(a => [a.intro, a.end]), ...Object.values(S.ENDS)]) assert(S.lines(q, c).every(t => t && !/undefined/.test(t))); }
assert.strictEqual(S.ending({ freed: 20, ground: 5, obey: 3, defy: 9 }, true), 'home'); assert.strictEqual(S.ending({ freed: 4, ground: 30, obey: 20, defy: 1 }, true), 'lidd'); assert.strictEqual(S.ending({ freed: 20, ground: 5, obey: 3, defy: 9 }, false), 'sit');
console.log('ok');
