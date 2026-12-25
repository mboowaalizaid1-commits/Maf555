/* Every sound is synthesised, so there are no audio files to load. */
window.Sound = (function () {
  let ctx, out, sfx, music, vox, duckG, room, noiseBuf, on = true, musicOn = true, screams = 1;
  const S = { cruelty: 0 };
  let master, tape = null;
  const now = () => ctx.currentTime;
  const rnd = (a, b) => a + Math.random() * (b - a);

  S.start = () => {
    if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} // iPhones: play even when the ringer is off
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    out = ctx.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; master = ctx.createGain(); master.gain.value = .82; out.connect(master); master.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = on ? .8 : 0; sfx.connect(out);
    music = ctx.createGain(); music.gain.value = musicOn ? .16 : 0; duckG = ctx.createGain(); music.connect(duckG); duckG.connect(out);
    vox = ctx.createGain(); vox.gain.value = on ? screams : 0; vox.connect(out);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    /* a small tiled room, so voices sound like they are in there with you */
    const ir = ctx.createBuffer(2, ctx.sampleRate * .9, ctx.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.4); }
    room = ctx.createConvolver(); room.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .3; vox.connect(room); room.connect(wet); wet.connect(out); warm();
    tick();
  };
  S.set = (s, m) => { on = s; musicOn = m; if (ctx) { sfx.gain.setTargetAtTime(on ? .8 : 0, now(), .03); music.gain.setTargetAtTime(musicOn ? .16 : 0, now(), .1); vox.gain.setTargetAtTime(on ? screams : 0, now(), .03); } };
  S.screams = x => { screams = x; if (ctx) vox.gain.setTargetAtTime(on ? screams : 0, now(), .03); };
  S.duck = x => { if (ctx) duckG.gain.setTargetAtTime(1 - x, now(), x ? .25 : 1.2); };
  /* a copy of everything you hear, for the clips */
  S.stream = () => { if (!ctx) return null; if (!tape) { tape = ctx.createMediaStreamDestination(); const g = ctx.createGain(); g.gain.value = .8; master.connect(g); g.connect(tape); } return tape.stream; };
  S.state = () => ctx ? ctx.state : 'none';
  S.pause = p => { if (ctx) p ? ctx.suspend() : ctx.resume(); };

  const gain = (v, dest = sfx) => { const g = ctx.createGain(); g.gain.value = v; g.connect(dest); return g; };
  const filt = (type, f, q, dest) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; };
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function noise(t, dur, type, f0, f1, q, vol, a = .004) {
    if (!ctx) return; const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const g = gain(0), b = filt(type, f0, q, g); b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    env(g, t, a, vol, dur); s.connect(b); s.start(t, Math.random()); s.stop(t + dur + a + .05);
  }
  function tone(t, type, f0, f1, dur, vol, a = .004, dest = sfx) {
    if (!ctx) return; const o = ctx.createOscillator(), g = gain(0, dest); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); env(g, t, a, vol, dur); o.connect(g); o.start(t); o.stop(t + dur + a + .05);
  }
  /* a throat: buzz through two vowel resonances */
  function voice(t, f, dur, vol, v1, v2, bend = 1, rough = 0, shape = 'sawtooth') {
    const o = ctx.createOscillator(), g = gain(0), a = filt('bandpass', v1, 5, g), b = filt('bandpass', v2, 8, g); o.type = shape;
    o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * bend, t + dur * .35); o.frequency.exponentialRampToValueAtTime(Math.max(40, f * bend * .72), t + dur);
    if (rough) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = rnd(22, 34); lg.gain.value = f * rough; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + .1); }
    env(g, t, Math.min(.03, dur * .2), vol, dur); o.connect(a); o.connect(b); o.start(t); o.stop(t + dur + .1);
  }
  const VOW = [[800, 1300], [450, 2100], [330, 2500], [520, 950], [380, 800]];
  const safe = f => (...a) => { if (ctx && on) try { return f(...a); } catch (e) {} };

  S.say = safe((text, pitch = 1, mood = '') => {
    const n = Math.min(9, Math.max(2, Math.round(text.replace(/[^a-z]/gi, '').length / 3.2))); let t = now() + .01;
    for (let i = 0; i < n; i++) { const v = VOW[(text.charCodeAt((i * 3) % text.length) || 0) % 5], d = rnd(.05, .085); voice(t, 215 * pitch * rnd(.88, 1.15) * (mood === 'sad' ? .85 : 1), d, .34, v[0], v[1], mood === 'sad' ? .85 : 1.08, 0, 'triangle'); voice(t, 215 * pitch, d, .1, v[0], v[1]); t += d + (mood === 'sad' ? .05 : .022); }
  });
  /* ---------- real voices, made by voice.js a few at a time so nothing stutters ---------- */
  const bank = {}, todo = []; for (const k in Voice.LINES) { bank[k] = Voice.LINES[k].map(line => ({ line, len: Voice.long(line), buf: null })); todo.push(...bank[k]); }
  const make = c => { if (!c.buf) { const d = Voice.render(c.line); c.buf = ctx.createBuffer(1, d.length, Voice.RATE); c.buf.copyToChannel(d, 0); } return c.buf; };
  const warm = () => { const c = todo.shift(); if (!c) return; try { make(c); } catch (e) {} setTimeout(warm, 30); };
  const last = {}, any = k => { const l = bank[k]; let i = Math.random() * l.length | 0; if (l.length > 1 && i === last[k]) i = (i + 1) % l.length; last[k] = i; return l[i]; }, speed = p => Math.pow(p, .62) * rnd(.95, 1.06);
  function utter(kind, pitch, vol, at = 0) {
    const c = any(kind), r = speed(pitch), h = { kind, r, len: c.len / r, t: 0 }; if (!ctx || !on || !screams) return h;
    try { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = make(c); s.playbackRate.value = r; g.gain.value = vol; s.connect(g); g.connect(vox); s.start(now() + at); h.s = s; h.g = g; } catch (e) {} return h;
  }
  const hush = (h, s = .05) => { if (h && h.s) { h.g.gain.setTargetAtTime(0, now(), s); h.s.stop(now() + s * 6); h.s = null; } };
  S.scream = (pitch = 1, dur = .9, force = 1) => utter(dur > 1.25 ? 'howl' : dur < .55 ? 'yelp' : 'scream', pitch, .5 * Math.min(1.3, force));
  S.cry = (pitch = 1, vol = .3) => utter('sob', pitch, vol); S.yelp = (pitch = 1, vol = .4) => utter('yelp', pitch, vol); S.mama = (pitch = 1, vol = .6) => utter('mama', pitch, vol);
  S.giggle = (pitch = 1) => utter('giggle', pitch, .24);
  S.grunt = (pitch = 1) => utter('grunt', pitch, .42); S.whimper = (pitch = 1) => utter('whimper', pitch, .3); S.gasp = (pitch = 1) => utter('gasp', pitch, .26);

  /* The one on the board. heat = how hard you are cutting right now, p = how far through.
     Returns what the mouth should be doing: scream, gasp, sob or nothing. */
  let L = null;
  S.live = (pitch, heat, p, dt) => {
    if (!L) L = { h: null, gap: 0, n: 0 }; const hot = heat > .1; let h = L.h;
    if (h) { h.t += dt; if (h.t >= h.len) { L.h = h = null; L.gap = hot ? .02 : rnd(.35, .9); } }
    if (h && hot && h.calm) { hush(h, .015); L.h = h = null; L.gap = 0; L.n = 0; }
    if (h && !hot && !h.calm) { hush(h, .06); L.h = h = null; L.gap = .16; L.n = 0; L.breath = true; }
    if (!h) { L.gap -= dt; if (L.gap <= 0) {
      if (hot) { if (L.n && L.n % 2 === 0 && !L.breath) { L.breath = true; h = utter('gasp', pitch, .34); h.calm = false; } else { L.breath = false; L.n++; const k = p < .1 ? 'yelp' : p < .3 ? (Math.random() < .55 ? 'scream' : 'no') : p < .6 ? (Math.random() < .3 ? 'mama' : Math.random() < .4 ? 'no' : 'scream') : Math.random() < .55 ? 'howl' : 'scream'; h = utter(k, pitch, .6); } }
      else if (p > .02) { h = utter(L.breath ? 'gasp' : Math.random() < .6 ? 'sob' : 'whimper', pitch, L.breath ? .34 : .42); L.breath = false; h.calm = true; }
      L.h = h; } }
    if (h && h.s && !h.calm && ctx) { h.g.gain.setTargetAtTime(.34 + .4 * Math.min(1, heat), now(), .04); h.s.playbackRate.setTargetAtTime(h.r * (.95 + .13 * Math.min(1, heat) + p * .05), now(), .05); }
    return h ? (h.kind === 'gasp' ? 'gasp' : h.calm ? 'sob' : 'scream') : '';
  };
  S.liveStop = (s = .05) => { if (L) hush(L.h, s); L = null; };
  S.beat = safe((v = 1) => { const t = now(); for (const [o, q] of [[0, 1], [.17, .7]]) { tone(t + o, 'sine', 118, 46, .13, .75 * v * q, .006); tone(t + o, 'triangle', 190, 70, .06, .22 * v * q, .003); } });
  S.ring = safe(() => { const t = now(); tone(t, 'sine', 3150, 3120, 2.6, .035, .02); tone(t, 'sine', 4180, 4150, 2, .016, .02); });
  S.hum = safe((pitch = 1) => { let t = now(); for (const n of [0, 4, 2, 7, 4].slice(0, 3 + Math.random() * 3 | 0)) { voice(t, 330 * pitch * Math.pow(2, n / 12), .17, .13, 330, 1000, 1, 0, 'triangle'); t += .19; } });
  S.purr = safe((pitch = 1) => { tone(now(), 'triangle', 190 * pitch, 260 * pitch, .3, .16, .06); });
  S.pick = safe(() => { const t = now(); tone(t, 'sine', 210, 470, .1, .22); noise(t, .06, 'lowpass', 900, 300, 1, .12); });
  S.turn = safe(() => { noise(now(), .12, 'bandpass', 500, 1500, 2, .14, .03); });
  /* n = how many went in quickly in a row; each one rings a little higher */
  S.place = safe((n = 1) => { const t = now(); if (n > 1) { const f = 523 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(9, n - 1)] / 12); tone(t + .04, 'triangle', f, f, .22, .2); tone(t + .1, 'sine', f * 2, f * 2, .2, .09); } tone(t, 'sine', 170, 62, .16, .6); noise(t, .09, 'lowpass', 1300, 250, 1, .3); tone(t + .05, 'triangle', 520, 640, .09, .1); });
  S.bad = safe(() => { const t = now(); tone(t, 'triangle', 190, 130, .13, .24); });
  S.tap = safe(() => tone(now(), 'triangle', 620, 760, .05, .1));
  S.squelch = safe((v = 1) => { const t = now(); noise(t, rnd(.1, .2), 'bandpass', rnd(300, 650), rnd(900, 1700), 4, .6 * v, .02); noise(t + .03, .16, 'lowpass', 520, 130, 6, .5 * v); tone(t, 'sine', rnd(120, 180), 60, .15, .3 * v); });
  S.crack = safe((v = 1) => { let t = now(); for (let i = 0; i < 4; i++) { noise(t, .025, 'highpass', 1700, 900, 1, .75 * v, .001); tone(t, 'square', rnd(260, 420), 90, .03, .2 * v, .001); t += rnd(.012, .05); } });
  S.snap = safe(() => { const t = now(); tone(t, 'triangle', rnd(700, 1100), 200, .07, .22, .001); noise(t, .03, 'highpass', 2500, 1500, 1, .2, .001); });
  S.rasp = safe((v = 1) => { const t = now(); noise(t, .1, 'bandpass', rnd(1500, 2100), rnd(2300, 3000), 3, .34 * v, .015); noise(t, .1, 'bandpass', 420, 300, 5, .4 * v, .01); });
  S.snip = safe(() => { const t = now(); noise(t, .07, 'highpass', 2600, 5200, 2, .26, .004); noise(t + .07, .03, 'highpass', 4200, 2600, 2, .5, .001); tone(t + .07, 'triangle', 2300, 1500, .04, .12, .001); S.squelch(.6); });
  S.slash = safe(() => { const t = now(); noise(t, .13, 'bandpass', 5200, 1900, 3, .4, .01); tone(t, 'sine', 3400, 2600, .1, .04, .004); S.squelch(.7); });
  S.creak = safe((v = 1) => { const t = now(); tone(t, 'sawtooth', rnd(150, 210), rnd(230, 320), .16, .09 * v, .03); S.squelch(.35 * v); });
  S.lift = safe(() => { const t = now(); noise(t, .5, 'lowpass', 200, 900, 1, .14, .2); });
  S.drop = safe(() => { const t = now(); noise(t, .12, 'bandpass', 900, 3600, 2, .3, .06); });
  S.clang = safe(() => { const t = now(); [410, 973, 1621].forEach((f, i) => tone(t, 'triangle', f, f * .98, .7 - i * .15, .22 / (i + 1), .001)); S.chop(); });
  /* somebody heavy on the stairs, a slip of paper, a shove */
  S.steps = safe(() => { const t = now(); for (let i = 0; i < 4; i++) { tone(t + i * .42, 'sine', 74 - i % 2 * 9, 30, .3, .75); noise(t + i * .42, .12, 'lowpass', 260, 90, 1, .5, .004); } noise(t + 1.0, .5, 'bandpass', 620, 380, 14, .22, .1); });
  S.paper = safe(() => { const t = now(); noise(t, .1, 'highpass', 2600, 4200, 1, .22, .01); noise(t + .11, .16, 'highpass', 3800, 2200, 1, .16, .02); });
  S.shove = safe(() => { const t = now(); noise(t, .16, 'bandpass', 500, 1500, 1.4, .5, .02); tone(t + .08, 'sine', 190, 90, .14, .4); });
  S.parcel = safe(() => { const t = now(); [392, 523, 659, 784, 1047].forEach((f, i) => { tone(t + i * .07, 'triangle', f, f, .3, .2); tone(t + i * .07 + .03, 'sine', f * 2, f * 2, .2, .06); }); });
  S.chop = safe(() => { const t = now(); tone(t, 'sine', 140, 38, .26, 1); noise(t, .05, 'highpass', 3000, 1200, 1, .4, .001); S.squelch(1.2); });
  S.drip = safe(() => tone(now(), 'sine', rnd(700, 1100), rnd(1300, 1700), .05, .035));
  S.splat = safe((v = .5) => noise(now(), .09, 'lowpass', 1100, 200, 2, .35 * v));
  S.sew = safe(() => { const t = now(); tone(t, 'sine', 900, 1500, .05, .16); noise(t + .05, .14, 'bandpass', 3200, 1600, 6, .16, .04); });
  S.heart = safe(() => { const t = now(); [660, 880, 1320].forEach((f, i) => tone(t + i * .07, 'sine', f, f, .22, .16)); });
  S.meat = safe(() => { const t = now(); S.squelch(.4); tone(t + .06, 'square', 330, 330, .05, .07); tone(t + .12, 'square', 440, 440, .09, .07); });
  S.win = safe(() => { const t = now(), d = 1 - S.cruelty * .06; [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(t + i * .085, 'triangle', f * (i % 2 ? d : 1), f * (i % 2 ? d : 1), .38, .22); }); });
  S.stinger = safe(() => { const t = now(); tone(t, 'sawtooth', 58, 41, 1.6, .24, .03); tone(t, 'sawtooth', 61.5, 43, 1.6, .2, .03); noise(t, 1.1, 'lowpass', 300, 60, 1, .3, .05); });
  S.bell = safe(() => { const t = now(); [880, 2217, 2960].forEach((f, i) => tone(t, 'sine', f, f, 1.1 - i * .3, .2 / (i + 1), .001)); });

  let motorNodes = null;
  S.motor = (kind, v = 1) => {
    if (!ctx || !on || motorNodes) return; const g = gain(0), f = filt('lowpass', kind === 'saw' ? 1500 : 640, 2, g), t = now();
    const a = ctx.createOscillator(), b = ctx.createOscillator(), n = ctx.createBufferSource(); a.type = 'sawtooth'; b.type = 'square';
    const base = kind === 'saw' ? 92 : 47; a.frequency.value = base; b.frequency.value = base * .503; n.buffer = noiseBuf; n.loop = true; const ng = ctx.createGain(); ng.gain.value = .35;
    a.connect(f); b.connect(f); n.connect(ng); ng.connect(f); [a, b, n].forEach(o => o.start()); g.gain.setTargetAtTime(.22 * v, t, .06); motorNodes = { g, a, b, n, base, f };
  };
  S.rev = x => { if (motorNodes) { motorNodes.a.frequency.setTargetAtTime(motorNodes.base * (1 + x), now(), .05); motorNodes.b.frequency.setTargetAtTime(motorNodes.base * .503 * (1 + x), now(), .05); motorNodes.f.frequency.setTargetAtTime(700 + 1800 * x, now(), .05); } };
  S.stopMotor = () => { if (!motorNodes) return; const m = motorNodes; motorNodes = null; m.g.gain.setTargetAtTime(0, now(), .07); [m.a, m.b, m.n].forEach(o => o.stop(now() + .5)); };

  /* A music box. The crueller you are, the more it slows and slides out of tune. */
  const scale = [0, 2, 4, 7, 9, 12, 14, 16], tune = [4, 2, 5, 4, 2, 0, 1, 2, 4, 5, 7, 5, 4, 2, 1, -1, 3, 1, 4, 3, 1, 0, 2, 4, 5, 4, 2, 1, 0, -1, 0, -1], bass = [0, -5, -3, -7];
  let step = 0, nextAt = 0;
  function note(t, semi, vol, len) {
    const c = S.cruelty, f = 523.25 * Math.pow(2, (semi - c * 3 + rnd(-1, 1) * c * .55) / 12);
    tone(t, 'sine', f, f * (1 - c * .02), len, vol, .002, music); tone(t, 'sine', f * 3.01, f * 3, len * .35, vol * .22, .001, music);
  }
  function tick() {
    if (!ctx) return; if (nextAt < now()) nextAt = now() + .08;
    while (musicOn && nextAt < now() + .3) {
      const n = tune[step % 32], beat = .3 + S.cruelty * .16;
      if (n >= 0 && Math.random() > S.cruelty * .18) note(nextAt, scale[n], .55, 1.1);
      if (step % 4 === 0) note(nextAt, bass[(step / 8 | 0) % 4] - 12 - (S.cruelty > .6 && step % 8 ? 1 : 0), .5, 1.6);
      step++; nextAt += beat * (1 + rnd(-.1, .1) * S.cruelty);
    }
    setTimeout(tick, 90);
  }
  return S;
})();
