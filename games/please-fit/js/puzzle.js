/* Pure puzzle logic: shapes, cuts, solver, level generator. No drawing in here. */
(function (root) {
  'use strict';

  function rng(seed) {
    let a = seed >>> 0;
    const r = () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
    r.pick = a => a[Math.floor(r() * a.length)];
    r.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    return r;
  }

  const key = (x, y) => x + ',' + y;
  const setOf = cells => new Set(cells.map(c => key(c[0], c[1])));
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function normalize(cells) {
    let mx = Infinity, my = Infinity;
    for (const [x, y] of cells) { mx = Math.min(mx, x); my = Math.min(my, y); }
    return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  }
  /* quarter turn clockwise, y pointing down the screen */
  const rotate = (cells, n = 1) => {
    let c = cells;
    for (let i = 0; i < ((n % 4) + 4) % 4; i++) c = c.map(([x, y]) => [-y || 0, x]);
    return c;
  };
  const shapeKey = cells => normalize(cells).map(c => c.join()).join(';');
  function orientations(cells) {
    const seen = new Set(), out = [];
    for (let i = 0; i < 4; i++) {
      const c = normalize(rotate(cells, i)), k = c.join(';');
      if (!seen.has(k)) { seen.add(k); out.push({ rot: i, cells: c }); }
    }
    return out;
  }
  const canon = cells => orientations(cells).map(o => o.cells.join(';')).sort()[0];

  function component(cells, start, blocked) {
    const s = setOf(cells), seen = new Set([key(...start)]), q = [start], out = [];
    while (q.length) {
      const c = q.pop(); out.push(c);
      for (const [dx, dy] of DIRS) {
        const n = [c[0] + dx, c[1] + dy], k = key(...n);
        if (!s.has(k) || seen.has(k) || (blocked && blocked(c, n))) continue;
        seen.add(k); q.push(n);
      }
    }
    return out;
  }
  const connected = cells => component(cells, cells[0]).length === cells.length;

  /* two cells touching only at a corner would make the outline ambiguous */
  function pinched(cells) {
    const s = setOf(cells);
    for (const [x, y] of cells) for (const dx of [-1, 1])
      if (s.has(key(x + dx, y + 1)) && !s.has(key(x + dx, y)) && !s.has(key(x, y + 1))) return true;
    return false;
  }
  function hasHole(cells) {
    const s = setOf(cells); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of cells) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const empty = [];
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (!s.has(key(x, y))) empty.push([x, y]);
    return !connected(empty);
  }

  /* every straight slice that leaves exactly two pieces */
  function cuts(cells) {
    const s = setOf(cells), out = [];
    for (const axis of ['v', 'h']) {
      const lines = {};
      for (const [x, y] of cells) {
        if (axis === 'v' && s.has(key(x - 1, y))) (lines[x] ||= []).push(y);
        if (axis === 'h' && s.has(key(x, y - 1))) (lines[y] ||= []).push(x);
      }
      for (const k in lines) {
        const at = +k, v = lines[k].sort((a, b) => a - b);
        for (let i = 0; i < v.length;) {
          let j = i; while (v[j + 1] === v[j] + 1) j++;
          const from = v[i], to = v[j]; i = j + 1;
          const crosses = (c, n) => axis === 'v'
            ? c[1] === n[1] && c[1] >= from && c[1] <= to && Math.max(c[0], n[0]) === at && c[0] !== n[0]
            : c[0] === n[0] && c[0] >= from && c[0] <= to && Math.max(c[1], n[1]) === at && c[1] !== n[1];
          const a = component(cells, axis === 'v' ? [at - 1, from] : [from, at - 1], crosses);
          if (a.length === cells.length) continue;
          const b = component(cells, axis === 'v' ? [at, from] : [from, at], crosses);
          if (a.length + b.length === cells.length) out.push({ axis, at, from, to, a, b });
        }
      }
    }
    return out;
  }

  /* exact cover. board: {w,h,holes:Set}. pieces: arrays of cells.
     returns {ok, placements:[{piece,rot,cells}]}; ok is null when the search gave up */
  function solve(board, pieces, limit = 150000, r) {
    const { w, h, holes } = board, grid = new Uint8Array(w * h);
    let free = 0;
    for (let i = 0; i < w * h; i++) { if (holes && holes.has(key(i % w, (i / w) | 0))) grid[i] = 1; else free++; }
    let ids = pieces.map((_, i) => i); if (r) ids = r.shuffle(ids);
    const forms = pieces.map(p => orientations(p).map(o => ({ rot: o.rot, cells: o.cells.map(c => [c[0] - o.cells[0][0], c[1]]) })));
    const canonOf = pieces.map(canon);
    const used = new Uint8Array(pieces.length), out = [];
    const total = pieces.reduce((n, p) => n + p.length, 0);
    let nodes = 0, gaveUp = false;
    const go = (from, left, avail) => {
      if (!left) return true;
      if (avail < left) return false;
      if (++nodes > limit) { gaveUp = true; return false; }
      while (grid[from]) from++;
      const fx = from % w, fy = (from / w) | 0, tried = new Set();
      for (const id of ids) {
        if (used[id] || tried.has(canonOf[id]) || pieces[id].length > left) continue;
        tried.add(canonOf[id]);
        for (const f of forms[id]) {
          let ok = true;
          for (const [x, y] of f.cells) {
            const X = fx + x, Y = fy + y;
            if (X < 0 || X >= w || Y >= h || grid[Y * w + X]) { ok = false; break; }
          }
          if (!ok) continue;
          for (const [x, y] of f.cells) grid[(fy + y) * w + fx + x] = 1;
          used[id] = 1; out.push({ piece: id, rot: f.rot, cells: f.cells.map(([x, y]) => [fx + x, fy + y]) });
          if (go(from, left - f.cells.length, avail - f.cells.length)) return true;
          out.pop(); used[id] = 0;
          for (const [x, y] of f.cells) grid[(fy + y) * w + fx + x] = 0;
          if (gaveUp) return false;
        }
      }
      return false;
    };
    const ok = go(0, free, total);
    return { ok: ok ? true : gaveUp ? null : false, placements: ok ? out.slice() : [], nodes };
  }

  function partition(board, r, lo, hi) {
    const { w, h, holes } = board;
    for (let t = 0; t < 200; t++) {
      const open = new Set();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!holes.has(key(x, y))) open.add(key(x, y));
      const out = []; let ok = true;
      while (open.size) {
        const nb = c => DIRS.map(d => [c[0] + d[0], c[1] + d[1]]).filter(n => open.has(key(...n)));
        const all = [...open].map(k => k.split(',').map(Number));
        let best = 9, start = null;
        for (const c of r.shuffle(all)) { const n = nb(c).length; if (n < best) { best = n; start = c; } }
        const size = r.int(lo, hi), piece = [start]; open.delete(key(...start));
        while (piece.length < size) {
          const edge = []; for (const c of piece) edge.push(...nb(c));
          if (!edge.length) break;
          edge.sort((a, b) => nb(a).length - nb(b).length);
          const c = r() < .55 ? edge[0] : r.pick(edge); piece.push(c); open.delete(key(...c));
        }
        if (piece.length < Math.min(lo, 2) || pinched(piece) || hasHole(piece)) { ok = false; break; }
        out.push(piece);
      }
      if (ok && out.filter(p => p.length < lo).length <= 1 && out.length > 1) return out;
    }
    return null;
  }

  const sameSplit = (c, a) => { const k = shapeKey, s = k(a); return k(c.a) === s || k(c.b) === s; };
  /* glue `extra` cells (a shape or a count) to a piece so one straight slice frees it again */
  function graft(cells, extra, r) {
    for (let t = 0; t < 60; t++) {
      let add;
      const s = setOf(cells);
      const rim = []; for (const c of cells) for (const d of DIRS) { const n = [c[0] + d[0], c[1] + d[1]]; if (!s.has(key(...n))) rim.push(n); }
      const at = r.pick(rim);
      if (Array.isArray(extra)) {
        const sh = rotate(extra, r.int(0, 3)), o = r.pick(sh);
        add = sh.map(c => [c[0] - o[0] + at[0], c[1] - o[1] + at[1]]);
        if (add.some(c => s.has(key(...c)))) continue;
      } else {
        add = [at]; const as = new Set([key(...at)]);
        while (add.length < extra) { const c = r.pick(add), d = r.pick(DIRS), n = [c[0] + d[0], c[1] + d[1]], k = key(...n); if (!s.has(k) && !as.has(k)) { as.add(k); add.push(n); } }
      }
      const big = cells.concat(add);
      if (pinched(big) || hasHole(big)) continue;
      let w = 0, h = 0; for (const [x, y] of normalize(big)) { w = Math.max(w, x + 1); h = Math.max(h, y + 1); }
      if (Math.max(w, h) > 6) continue;
      if (cuts(big).some(c => sameSplit(c, cells) && sameSplit(c, add) && c.a.length + c.b.length === big.length && [c.a, c.b].some(q => q.length === cells.length && q.every(z => s.has(key(...z)))))) return big;
    }
    return null;
  }

  function randomShape(size, r) {
    for (;;) {
      const p = [[0, 0]], s = new Set(['0,0']);
      while (p.length < size) { const c = r.pick(p), d = r.pick(DIRS), n = [c[0] + d[0], c[1] + d[1]], k = key(...n); if (!s.has(k)) { s.add(k); p.push(n); } }
      if (!pinched(p) && !hasHole(p)) return normalize(p);
    }
  }

  /* ---------- how hard, for whom ----------
     d runs from 0 (gentle) to 10 (brutal). `skill` is the player's own number on the same
     scale: it goes up when levels come easily and down when they do not. */
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const LEVELS = ['Gentle', 'Fair', 'Tricky', 'Mean', 'Brutal'];
  const grade = d => Math.min(4, Math.floor(clamp(d, 0, 10) / 2));
  const usual = n => clamp(.6 + n * .17, 0, 7);              // where an average player is by level n
  const WAVE = [.3, 1.3, -1.6, .6, 1.9, -1.1];               // push, push harder, breathe
  const target = (n, skill) => clamp(skill + (n > 5 ? WAVE[n % WAVE.length] : 0), 0, 10);
  /* a fair time for a level, in seconds */
  const par = L => 10 + L.pieces.length * 7 + L.board.w * L.board.h * .7 + (L.cuts ? 14 : 0) + (L.mod === 'runners' || L.mod === 'night' ? 12 : 0);
  /* run: {time, par, hints, tries, d}. Beating something harder than your skill counts for more. */
  function learn(skill, run) {
    const t = run.time / run.par, over = clamp((run.d - skill) * .18, -.3, .4);
    let up = t < .45 ? .75 : t < .8 ? .5 : t < 1.4 ? .25 : t < 2.4 ? -.1 : -.45;
    if (up > 0) up += over;
    return clamp(skill + clamp(up - (run.hints || 0) * .35 - (run.tries || 0) * .45, -1.3, 1), 0, 10);
  }

  /* What each level asks for. The first ten teach; after that it keeps mixing. */
  function recipe(n, r, d) {
    const fixed = {
      1: { w: 3, h: 3, need: 0, spare: 0, decoys: 0, lo: 2, hi: 4 },
      2: { w: 4, h: 3, need: 0, spare: 0, decoys: 1, lo: 3, hi: 4 },
      3: { w: 4, h: 4, need: 1, spare: 0, decoys: 0, lo: 3, hi: 5 },
      4: { w: 4, h: 4, need: 0, spare: 1, decoys: 2, lo: 3, hi: 5 },
      5: { w: 5, h: 4, need: 1, spare: 0, decoys: 1, lo: 3, hi: 5, baby: true },
      6: { w: 5, h: 5, need: 0, spare: 1, decoys: 2, lo: 3, hi: 5, mod: 'runners' },
      7: { w: 5, h: 5, need: 1, spare: 0, decoys: 2, lo: 3, hi: 5, holes: 1 },
      8: { w: 5, h: 5, need: 1, spare: 0, decoys: 2, lo: 3, hi: 5, mod: 'bones' },
      9: { w: 5, h: 5, need: 0, spare: 1, decoys: 2, lo: 3, hi: 5, mod: 'night' },
      10: { w: 5, h: 5, need: 2, spare: 0, decoys: 1, lo: 3, hi: 5, mod: 'big' }
    };
    if (fixed[n]) {
      const q = { ...fixed[n] };
      if (n > 5 && d < 1.2) { q.w = q.mod === 'big' ? 5 : 4; q.decoys = 1; }
      if (n > 5 && d > 3.5 && q.mod !== 'big') { q.w = 6; if (d > 5) q.decoys++; }
      return q;
    }
    const g = grade(d), sizes = [[[4, 4], [5, 4]], [[5, 4], [5, 5], [6, 4]], [[5, 5], [6, 5], [6, 4]], [[6, 5], [6, 6], [7, 5]], [[6, 6], [7, 5], [7, 6]]][g];
    const [w, h] = r.pick(sizes);
    if (n % 10 === 0) return { w: 5 + (g > 2), h: 5, need: 2, spare: g < 1 || g > 3 ? 1 : 0, decoys: 1 + (g > 1), lo: 3, hi: 5, mod: 'big' };
    const mod = r.pick(['plain', 'runners', 'bones', 'night', 'rush', 'plain', 'baby']);
    const beat = n % 4; // tense, breather, tense, choice
    const need = beat === 1 || beat === 0 ? 0 : beat === 3 && g > 2 ? 2 : 1;
    return {
      w, h, need, spare: need ? (g < 1 ? 1 : 0) : 1 + (r() < .3), decoys: [1, r.int(1, 2), 2, r.int(2, 3), 3][g], lo: 3, hi: g > 3 ? 6 : 5,
      holes: g && r() < .3 + g * .08 ? r.int(1, 1 + (g > 1) + (g > 3)) : 0, mod: mod === 'baby' ? 'plain' : mod, baby: mod === 'baby' || r() < .2
    };
  }

  function generate(n, seed, d = usual(n)) {
    for (let attempt = 0; attempt < 400; attempt++) {
      const r = rng((seed ^ (n * 7919)) + attempt * 104729);
      const q = Object.assign({ holes: 0, mod: 'plain' }, recipe(n, r, d));
      if (q.need) q.decoys = Math.max(0, Math.min(q.decoys, 2) - Math.floor(attempt / 25)); // too many spares and nobody would need cutting
      const holes = new Set();
      for (let i = 0; i < q.holes; i++) holes.add(key(r.int(0, q.w - 1), r.int(0, q.h - 1)));
      const open = []; for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (!holes.has(key(x, y))) open.push([x, y]);
      if (!connected(open)) continue;
      const board = { w: q.w, h: q.h, holes };
      const parts = partition(board, r, q.lo, q.hi); if (!parts) continue;
      let pieces = parts.map(p => ({ cells: normalize(p) }));

      if (q.mod === 'big') {
        const by = r.shuffle(pieces).slice(0, 3), sum = by.reduce((n, p) => n + p.cells.length, 0);
        if (by.length < 3 || sum < 10 || sum > 13) continue;
        const two = graft(by[0].cells, by[1].cells, r); if (!two) continue;
        const three = graft(two, by[2].cells, r); if (!three) continue;
        pieces = pieces.filter(p => !by.includes(p)); pieces.unshift({ cells: normalize(three), big: true });
      } else for (let i = 0; i < q.need; i++) {
        const p = r.pick(pieces.filter(p => !p.mustCut && p.cells.length < 6)); if (!p) continue;
        const g = graft(p.cells, r.int(1, Math.min(3, 7 - p.cells.length)), r); if (!g) continue;
        p.cells = normalize(g); p.mustCut = true;
      }
      if (q.need && q.mod !== 'big' && pieces.filter(p => p.mustCut).length !== q.need) continue;

      for (let i = 0; i < q.decoys; i++) pieces.push({ cells: randomShape(r.int(3, 5), r), decoy: true });
      if (q.baby) pieces.push({ cells: randomShape(r.int(1, 2), r), baby: true, decoy: true });

      const free = solve(board, pieces.map(p => p.cells), 60000);
      if (free.ok === null) continue;
      if (q.need ? free.ok : !free.ok) continue;
      if (q.mod === 'bones') { const c = r.shuffle(pieces.filter(p => !p.mustCut && !p.baby)); c.slice(0, 2 + (r() < .4)).forEach(p => { p.bone = true; }); }
      if (q.mod === 'runners') r.shuffle(pieces).slice(0, Math.ceil(pieces.length * .5)).forEach(p => { p.runner = true; });
      pieces = r.shuffle(pieces);
      pieces.forEach(p => { p.rot = n === 1 ? 0 : r.int(0, 3); });
      return { n, board, pieces, cuts: q.need + q.spare, mercy: !q.need, mod: q.mod, d };
    }
    throw new Error('no level ' + n);
  }

  /* next useful step from the current pieces: a placement, or a slice */
  function advise(board, pieces, cutsLeft, canCut, likely = () => false, ms = 1500) {
    const s = solve(board, pieces, 250000);
    if (s.ok) return { type: 'place', placements: s.placements };
    if (cutsLeft > 0) {
      const deeper = [], order = pieces.map((_, i) => i).sort((a, b) => likely(b) - likely(a)); let unsure = s.ok === null;
      for (const i of order) if (canCut(i)) for (const c of cuts(pieces[i])) {
        const next = pieces.filter((_, j) => j !== i).concat([c.a, c.b]);
        const q = solve(board, next, likely(i) ? 120000 : 20000).ok; if (q) return { type: 'cut', piece: i, cut: c }; if (q === null) unsure = true;
        if (cutsLeft > 1) deeper.push([i, c, next]);
      }
      const t0 = Date.now();
      for (const [i, c, next] of deeper) {
        if (Date.now() - t0 > ms) { unsure = true; break; }
        const m = pieces.findIndex((_, j) => j !== i && likely(j)), more = m < 0 ? [] : [m - (m > i)];
        for (const half of [...more, next.length - 1, next.length - 2]) for (const d of cuts(next[half])) {
          const q = solve(board, next.filter((_, j) => j !== half).concat([d.a, d.b]), more.includes(half) && likely(i) ? 60000 : 6000).ok; if (q) return { type: 'cut', piece: i, cut: c }; if (q === null) unsure = true;
        }
      }
      if (unsure) return { type: 'unsure' }; // out of time is not the same as impossible
    }
    return { type: 'stuck' };
  }

  root.Puzzle = { rng, key, setOf, normalize, rotate, orientations, connected, pinched, cuts, solve, generate, advise, canon, grade, LEVELS, usual, target, par, learn };
  if (typeof module !== 'undefined') module.exports = root.Puzzle;
})(typeof window === 'undefined' ? globalThis : window);
