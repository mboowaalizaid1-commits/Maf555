/* The opening. One short film in the real game: this is Pip, and Pip doesn't fit.
   Everything runs off one clock, so it plays the same in the game and in a video.
   Film.play({ ad: true }) adds the fast part and the "Coming soon" card for the teaser. */
window.Film = (function () {
  const T = THREE, W = World, v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = x => 1 - Math.pow(1 - clamp(x), 3), soft = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const BX = -2, BZ = -3.3, TRAY = .8, F = { on: false }; let api, t, cues, run, view, caps, props, el, B, wide;

  /* ---------- helpers ---------- */
  const body = (cells, name, ci, o = {}) => { const b = new Block(W.scene, { cells, name, kind: 'sweet', tint: Block.COLORS[ci], ...o }); Game.blocks.push(b); return b; };
  const mid = b => { const c = b.cells, xs = c.map(q => q[0]), ys = c.map(q => q[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
  const put = (b, x, z, s = 1, y = 0, snap) => { const [a, c] = mid(b); b.goalScale = s; b.goal.set(x - a * s, y, z - c * s); if (snap) { b.pos.copy(b.goal); b.scale = s; b.vel.set(0, 0, 0); } };
  const seat = (b, snap) => { b.state = 'board'; b.goalScale = 1; b.goal.set(BX + b.pivot[0] + .5, .03, BZ + b.pivot[1] + .5); if (snap) { b.pos.copy(b.goal); b.scale = 1; } };
  const speak = (b, text, mood) => { Game.bubble(b, text); b.talk = Math.min(1.2, .35 + text.length * .03); Sound.say(text, b.voice, mood); };
  const clear = () => { api.hush(); for (const b of Game.blocks) b.dispose(); Game.blocks = []; for (const p of props) W.dropTool(p); props = []; if (W.grinder) { W.scene.remove(W.grinder.g); W.grinder.worms.forEach(q => W.scene.remove(q.w)); W.grinder = null; } api.showChop(false); Gore.clear(); Gore.clearStains(); Sound.stopMotor(); Game.threat = 0; run = null; };
  const tool = k => { const g = W.tool(k); g.rotation.order = 'YXZ'; props.push(g); return g; };
  const tin = () => W.buildTin({ w: 4, h: 4, holes: new Set() }, BX, BZ);
  /* a shot is a patch of table to keep in frame, so it works on any screen. A second patch is where the camera drifts to */
  const pad = () => W.h < 480 ? { t: 72, b: 14, l: 20, r: 20 } : { t: W.h * (wide ? .25 : .2), b: W.h * (wide ? .06 : .16), l: 14, r: 14 };
  const frame = r => W.shot(r[0], r[1], r[2], r[3], r[7] ? { t: 8, b: 8, l: 8, r: 8 } : pad(), r[4] ?? .5, r[5] ?? 0, r[6] ?? .6);
  const shot = (a, b, k = .5) => { view = [a, b, k]; W.go(frame(a), k, true); if (b) W.go(frame(b), k); };
  const cap = (text, a, b) => caps.push({ text, a, b });
  const look = (b, x, z) => { b.focus = v(x, 0, z); }, atYou = b => look(b, b.pos.x, b.pos.z + 1.6);

  /* ---------- the friends, in the places they fit ---------- */
  const cast = () => { B = {
    top: body([[0, 0], [1, 0], [2, 0], [3, 0]], 'Olive', 3), left: body([[0, 1], [1, 1], [0, 2], [0, 3]], 'Bean', 5), right: body([[3, 1], [2, 1], [3, 2], [3, 3]], 'Gus', 2, { hat: 'party' }), kid: body([[1, 2], [2, 2]], 'Dot', 7, { baby: true })
  }; return [B.top, B.left, B.right, B.kid]; };
  const pip = (cells = [[0, 0], [1, 0], [0, 1], [1, 1]], o) => body(cells, 'Pip', 0, o);
  const packed = () => { const l = cast(); l.forEach(b => { seat(b, true); b.legOut = b.armOut = 0; }); const p = pip([[1, 3], [2, 3]], { wounds: [['h:1:0', 1], ['h:1:1', 1]] }); p.wounds = new Map(p.rel.map(c => [`h:1:${c[0]}`, 1])); p.build(); p.seatFace(true); seat(p, true); p.legOut = p.armOut = 0; return B.pip = p; };

  /* ---------- the story ---------- */
  function story() {
    const at = (s, f) => cues.push([s, f]);
    at(0, () => { W.setTheme(0); tin(); const l = cast(); put(l[0], 0, 1.55, TRAY, 0, true); put(l[1], -1.75, 3.1, TRAY, 0, true); put(l[2], 1.75, 3.1, TRAY, 0, true); put(l[3], 0, 5.3, TRAY, 0, true); l.forEach(b => { b.root.visible = false; }); const p = B.pip = pip(); put(p, 0, 3.4, 1, 0, true); atYou(p); p.feel('happy', 1.3); shot([-1.55, 2.1, 1.55, 4.7, .5, 0, .7], [-1.3, 2.3, 1.3, 4.5, .54, 0, .7], .5); });
    at(.12, () => { B.pip.hop(3); B.pip.strike('wave', 1.7); Sound.giggle(B.pip.voice); }); cap('This is Pip.', .15, 2.1); at(1.35, () => { B.pip.feel('joy', .8); B.pip.hop(2.6); speak(B.pip, 'Hi!'); });
    /* everybody else goes in, one note higher each time */
    at(2.2, () => { api.hush(); const l = [B.top, B.left, B.right, B.kid]; l.forEach(b => { b.root.visible = true; b.feel('happy', 2); }); put(B.pip, 0, 3.4, TRAY, 0, true); B.pip.focus = null; shot([-3.05, -3.9, 3.05, 5.7, .42], [-2.9, -3.8, 2.9, 5.4, .44], .4); }); cap('Pip\'s friends all fit.', 2.3, 4.9);
    [B => B.top, B => B.left, B => B.right, B => B.kid].forEach((f, i) => { const s = 2.45 + i * .52; at(s, () => { const b = f(B); seat(b); b.state = 'film'; b.slow = 9; b.hop(4.6); Sound.pick(); look(B.pip, b.goal.x, b.goal.z); if (i === 3) Sound.giggle(b.voice); }); at(s + .42, () => { const b = f(B); b.state = 'board'; b.slow = 0; Sound.place(i + 1); b.squash(6); b.feel('happy', 1.4); W.kick(.06); B.pip.feel('joy', .6); B.pip.hop(1.8); }); });
    /* and Pip doesn't */
    at(4.95, () => { const p = B.pip; api.hush(); p.slow = 7.5; put(p, 0, BZ + 3.45, 1, .6); p.hop(5.2); p.feel('joy', .8); Sound.pick(); shot([-2.7, -3.9, 2.7, 1.9, .46], [-2.2, -2.5, 2.2, 1.7, .5], .55); });
    at(5.42, () => { const p = B.pip; p.slow = 0; Sound.place(1); p.squash(7); W.kick(.12); Sound.duck(1); for (const b of [B.left, B.right, B.kid, B.top]) { b.squash(2.5); look(b, 0, BZ + 3.5); b.feel('look', 2); } }); cap('Pip doesn\'t.', 5.75, 7.7);
    at(5.85, () => { const p = B.pip; Sound.bad(); p.shake = 1; p.feel('worried', 1); look(p, 0, BZ + 6); }); at(6.25, () => { B.pip.hop(2.8); }); at(6.62, () => { const p = B.pip; p.squash(6); Sound.bad(); W.kick(.08); p.feel('worried', 4); }); at(6.8, () => { atYou(B.pip); speak(B.pip, 'I can hold my breath.', 'sad'); });
    /* somebody upstairs has noticed */
    at(7.8, () => { api.hush(); Sound.steps(); shot([-2.6, -4, 2.6, 2.1, .44], [-2.5, -3.9, 2.5, 2, .46], .5); }); at(8.15, () => { for (const b of Game.blocks) { b.focus = v(0, 0, -11); b.feel(b === B.pip ? 'terror' : 'worried', 6); } Sound.gasp(B.pip.voice); }); at(9.05, () => { Sound.paper(); W.kick(.12); }); at(10.1, () => { atYou(B.pip); B.pip.feel('puppy', 3); Sound.whimper(B.pip.voice); });
    /* the board */
    at(10.9, () => { const p = B.pip; for (const b of [B.top, B.left, B.right, B.kid]) b.root.visible = false; W.tin.visible = false; put(p, 0, 3, 1, .82, true); p.emo = null; p.feel('puppy', 9); p.strike('plead', 9); p.writhe = .15; api.showChop(true, p); shot([-1.75, 1.35, 1.75, 4.6, .5, 0, 1.4], [-1.35, 1.7, 1.35, 4.3, .56, .06, 1.4], .5); Sound.stinger(); const s = F.saw = tool('saw'); s.position.set(0, 5, 3); s.rotation.set(-.14, 0, 0); atYou(p); run = q => { const down = soft((q - 11.15) / 1.35), st = q > 12.75 ? Math.sin((q - 12.75) * 13) * .55 : 0; s.position.set(st, 4.6 - (4.6 - 1.47) * down - (q > 12.75 ? .12 : 0), 3 + .02); s.rotation.z = -.05 + st * .06; }; });
    for (const s of [11.2, 11.85, 12.4, 12.8]) at(s, () => Sound.beat(.9)); at(11.2, () => speak(B.pip, 'There\'s room... if we squeeze?', 'sad')); at(12.2, () => { B.pip.focus = v(0, 0, 1.4); B.pip.feel('terror', 3); }); at(12.55, () => { api.hush(); Sound.gasp(B.pip.voice); });
    at(12.78, () => { const p = B.pip, c = Puzzle.cuts(p.rel).find(c => c.axis === 'h'); Sound.rasp(1); Sound.squelch(1); p.strike('push', 2); p.feel('scream', 2); p.pushing = true; p.showGash(c, .2); p.shake = 1; W.kick(.4); for (let i = -1; i < 2; i++) Gore.burst(v(i * .55, 1.45, 3), 9, { speed: 2.6, dir: v(i * .5, .9, .4), spread: .6, tint: p.tint }); Sound.scream(p.voice, 1.6, 1.25); }); at(13, () => { Sound.rasp(1); W.kick(.4); });
    at(13.2, () => { Sound.crack(1.2); Sound.squelch(1.3); }); F.black = [[12.95, 14.55]];
    /* problem solved */
    at(14.55, () => { clear(); W.tin.visible = true; Sound.cruelty = .75; Sound.duck(0); const p = packed(); p.pain = .3; p.feel('brave', 9); atYou(p); for (const b of [B.top, B.left, B.right, B.kid]) { b.feel(b === B.kid ? 'hurt' : 'worried', 9); b.focus = p.pos; } Gore.burst(v(0, .75, BZ + 3.95), 14, { speed: 1.1, tint: p.tint }); shot([-2.6, -3.9, 2.6, 1.4, .42], [-1.7, -2, 1.7, 1.2, .5], .55); }); cap('Pip fits now.', 14.95, 17); at(16.1, () => { const p = B.pip; p.feel('hurt', 3); Sound.whimper(p.voice); });
  }

  /* ---------- only in the teaser ---------- */
  function teaser() {
    const at = (s, f) => cues.push([s, f]), L4 = [[0, 0], [0, 1], [0, 2], [1, 2]], T4 = [[0, 0], [1, 0], [2, 0], [1, 1]], O4 = [[0, 0], [1, 0], [0, 1], [1, 1]], S4 = [[1, 0], [2, 0], [0, 1], [1, 1]], hit = () => { Sound.chop(); W.kick(.2); };
    /* they steal */
    at(17.1, () => { clear(); W.tin.visible = false; Sound.duck(1); Sound.cruelty = 0; W.setTheme(1); hit(); const a = body(T4, 'Olive', 2), b = body(O4, 'Gus', 7), c = body(L4, 'Fig', 3), m = tool('scissors'); put(a, -1.5, .1, 1.05, 0, true); put(b, -1, 2.9, 1, 0, true); put(c, 1.45, 3.1, .9, 0, true); a.strike('up', 3); a.feel('joy', 3); a.slow = 3; put(a, 1.3, -.1, 1.05); a.hop(3.6); b.strike('cheer', 3); b.feel('joy', 3); c.strike('cheer', 3); c.feel('joy', 3); b.focus = c.focus = a.pos; speak(a, 'MINE NOW!'); shot([-2.7, -1.6, 2.7, 4.7, .5], [-2.5, -1.5, 2.6, 4.5, .5], 1); m.scale.setScalar(1.15); run = q => { const [x, z] = mid(a); m.position.set(a.pos.x + x, a.pos.y + a.yo + 1.15, a.pos.z + z - .75); m.rotation.set(0, Math.sin(q * 7) * .4, Math.sin(q * 15) * .15); }; }); at(17.5, () => { Game.blocks[1].hop(3); Game.blocks[2].hop(3.4); }); cap('They steal.', 17.1, 18.1);
    /* they run */
    at(18.1, () => { clear(); W.setTheme(3); hit(); const a = body(S4, 'Doug', 4), b = body(O4, 'Moose', 1), c = body([[0, 0], [1, 0]], 'Mite', 8, { baby: true }); put(b, -1.35, 3.2, 1, 0, true); b.strike('wave', 3); b.feel('joy', 3); b.focus = a.pos; a.feel('terror', 3); c.feel('terror', 3); a.focus = c.focus = v(9, 0, 0); speak(b, 'GO! GO! GO!'); shot([-2.7, -1.6, 2.7, 4.7, .5, -.1], [-2.3, -1.6, 3.1, 4.7, .5, .02], 1.6); run = q => { const x = -2.2 + Math.pow(q - 18.1, 1.35) * 5.2; put(a, x, .2, 1, 0); put(c, x - 2, 1.05, 1, 0); if (q < 18.12) { put(a, x, .2, 1, 0, true); put(c, x - 2, 1.05, 1, 0, true); } a.hop(2.4); c.hop(2.1); }; Sound.shove(); }); at(18.45, () => Sound.giggle(1.2)); cap('They run.', 18.1, 19.1);
    /* they hang on */
    at(19.1, () => { clear(); W.setTheme(5); hit(); const g = W.makeGrinder(0, 0); g.s = 1; g.g.scale.setScalar(1); g.on = 1; const a = body(L4, 'Bean', 8), b = body(O4, 'Olive', 5); put(b, -1.35, 3.1, .8, 0, true); b.feel('howl', 3); b.strike('reach', 3); b.focus = v(0, 0, 0); a.state = 'fed'; a.scale = a.goalScale = .62; a.spinA = 0; const half = 3 * .62 / 2, C = v(0, 2.15 + Math.sin(1.05) * half, .1); a.ride = { c: C, tilt: 1.05, roll: 0, cut: 0, g, half }; a.pos.copy(C); a.feel('terror', 4); a.strike('rim', 4); Sound.motor('grind', .8); Sound.yelp(a.voice, .7); speak(b, 'Take me instead!'); shot([-2.1, -1.7, 2.1, 4, .66, .06, 2.6], [-1.9, -1.5, 1.9, 3.6, .68, .1, 2.6], 1); run = q => { C.y = 2.15 + Math.sin(1.05) * half + Math.sin(q * 11) * .05; a.ride.roll = Math.sin(q * 14) * .09; }; }); cap('They hang on.', 19.1, 20.2);
    /* you */
    at(20.2, () => { clear(); W.setTheme(4); hit(); const p = body(O4, 'Peach', 9); put(p, 0, 3, 1, .82, true); p.feel('terror', 6); p.strike('plead', 6); p.shake = 1; api.showChop(true, p); atYou(p); const s = tool('chainsaw'); s.scale.setScalar(.9); Sound.motor('saw', .9); let c = 0; shot([-1.75, 1.35, 1.75, 4.6, .5, .1, 1.6], [-1.3, 1.7, 1.3, 4.3, .56, -.04, 1.6], .8); run = (q, dt) => { const k = soft((q - 20.3) / 1.5), th = .4 + k * 1.6; Sound.rev(th); c += dt * th * 2; s.spin && s.spin(c); s.position.set(.45 + Math.sin(q * 71) * .015, 3.2 - 1.45 * k, 3 + Math.sin(q * 63) * .015); s.rotation.set(-.14, 0, -.06); W.kick(dt * k * 1.2); p.shake = 1; p.focus = v(0, 0, 1.2); }; }); at(20.4, () => Sound.whimper(1.05)); cap('You have a chainsaw.', 20.25, 21.75); at(21.75, () => { clear(); Sound.clang(); Sound.scream(1.05, 1.6, 1); }); F.black.push([21.75, 22.6]);
    /* the name */
    at(22.6, () => { clear(); W.setTheme(0); tin(); W.tin.visible = true; Sound.cruelty = .35; Sound.duck(0); const p = packed(); p.feel('brave', 9); for (const b of Game.blocks) b.focus = v(0, 0, -9); shot([-2.9, -10.6, 2.9, 1.3, .5], [-2.75, -10.3, 2.75, 1.2, .5], .4); F.end = 22.6; }); at(22.72, () => { W.kick(.35); Sound.chop(); Game.blocks.forEach(b => { b.squash(4); b.feel(b === B.pip ? 'shock' : 'happy', 1); }); }); at(23.5, () => { Sound.place(3); }); at(24.35, () => { const p = B.pip; atYou(p); p.feel('puppy', 6); speak(p, 'Please don\'t.', 'sad'); });
  }

  /* ---------- words and paper over the picture ---------- */
  function dress() {
    el = document.createElement('div'); el.id = 'film'; el.innerHTML = '<div class="fshade"></div><blockquote class="lidd">No gaps.<b>Mr. Lidd</b></blockquote><div class="fend"><h1>Please Fit</h1><p>Coming soon</p></div><div class="fblack"></div><p class="fcap"><span></span></p><button class="fskip">Skip</button>'; el.querySelector('.fshade').innerHTML = document.getElementById('shade').innerHTML; document.body.append(el); document.body.classList.add('filming'); el.onclick = e => { if (F.ad) return; if (t > .6 || e.target.className === 'fskip') F.stop(); };
    for (const k of ['fshade', 'lidd', 'fend', 'fblack', 'fcap', 'fskip']) el[k] = el.querySelector('.' + k); el.fskip.hidden = !!F.ad;
  }
  function overlay() {
    const st = (e, o, tr) => { e.style.opacity = o; if (tr !== undefined) e.style.transform = tr; e.style.visibility = o > .002 ? 'visible' : 'hidden'; };
    const s = clamp((t - 7.85) / 1.2) * (1 - soft((t - 10.5) / .4)), sway = Math.sin(t * 1.7) * 1.4; st(el.fshade, t < 7.8 || t > 10.9 ? 0 : .72 * Math.min(1, s * 1.6), `translate(-50%,${-100 + 84 * ease(s)}%) rotate(${sway}deg)`);
    const n = ease((t - 9.05) / .42); st(el.lidd, t < 9.05 || t > 10.9 ? 0 : 1, `translate(${(1 - n) * 120 - 50}%,0) rotate(${-3 + (1 - n) * 14}deg)`);
    st(el.fblack, F.black.some(([a, b]) => t >= a && t < b) ? 1 : 0); const c = caps.find(c => t >= c.a && t < c.b); if (c) { if (F.said !== c) { F.said = c; el.fcap.firstChild.textContent = c.text; } const k = F.ad && t > 17 ? 1 : ease((t - c.a) / .22); st(el.fcap, Math.min(k, 1, (c.b - t) / .12), `translateY(${(1 - k) * 16}px) rotate(-1deg)`); } else st(el.fcap, 0);
    if (F.end) { const q = t - F.end, k = clamp(q / .16), over = q < .16 ? 1.6 - .6 * k : 1 + .05 * Math.exp(-(q - .16) * 9) * Math.cos((q - .16) * 30); st(el.fend, 1); el.fend.firstChild.style.transform = `scale(${over}) rotate(-2deg)`; el.fend.firstChild.style.opacity = k; const w = ease((q - .85) / .3); el.fend.lastChild.style.opacity = w; el.fend.lastChild.style.transform = `translateY(${(1 - w) * 14}px)`; } else st(el.fend, 0);
  }

  /* ---------- running it ---------- */
  F.LENGTH = 17.1; F.AD = 26.2;
  F.play = o => { api = o; F.ad = !!o.ad; F.end = F.said = null; F.on = true; t = 0; cues = []; caps = []; props = []; run = view = null; wide = W.w > W.h; dress(); story(); if (F.ad) teaser(); cues.sort((a, b) => a[0] - b[0]); clear(); Gore.clearStains(); F.tick(0); };
  F.tick = dt => { if (!F.on) return; t += dt; while (cues.length && cues[0][0] <= t) cues.shift()[1](); if (run) run(t, dt); overlay(); if (t >= (F.ad ? F.AD : F.LENGTH)) F.stop(); };
  F.time = () => t;
  F.resize = () => { wide = W.w > W.h; if (view) shot(...view); };
  F.stop = () => { if (!F.on) return; F.on = false; clear(); Gore.clearStains(); Sound.duck(0); el.remove(); document.body.classList.remove('filming'); api.done(); };
  return F;
})();
