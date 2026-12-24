/* Every sound is synthesised, so there are no audio files to load. */
window.Sound = (function () {
  let ctx, out, sfx, music, noiseBuf, on = true, musicOn = true;
  const S = { cruelty: 0 };
  const now = () => ctx.currentTime;
  const rnd = (a, b) => a + Math.random() * (b - a);

  S.start = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    out = ctx.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; out.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = on ? .8 : 0; sfx.connect(out);
    music = ctx.createGain(); music.gain.value = musicOn ? .16 : 0; music.connect(out);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    tick();
  };
  S.set = (s, m) => { on = s; musicOn = m; if (ctx) { sfx.gain.setTargetAtTime(on ? .8 : 0, now(), .03); music.gain.setTargetAtTime(musicOn ? .16 : 0, now(), .1); } };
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
  S.scream = safe((pitch = 1, dur = .9, force = 1) => {
    const t = now(), f = 390 * pitch * rnd(.92, 1.1);
    voice(t, f, dur, .55 * force, 950, 1750, 1.55, .07); voice(t, f * 1.008, dur, .4 * force, 1200, 2700, 1.6, .1); noise(t, dur * .8, 'bandpass', 2600, 1700, 1.5, .07 * force, .05);
  });
  S.grunt = safe((pitch = 1) => { const t = now(); voice(t, 240 * pitch * rnd(.9, 1.1), .28, .45, 500, 1100, .8, .08); });
  S.whimper = safe((pitch = 1) => { let t = now(); for (let i = 0; i < 3; i++) { voice(t, 430 * pitch * (1 - i * .08), .13, .2, 400, 1500, .82, .02, 'triangle'); t += rnd(.15, .22); } });
  S.giggle = safe((pitch = 1) => { let t = now(); for (let i = 0; i < 4; i++) { voice(t, 380 * pitch * (1.1 - i * .05), .07, .3, 750, 1500, 1.2, 0, 'triangle'); t += .095; } });
  S.gasp = safe((pitch = 1) => { noise(now(), .22, 'bandpass', 900 * pitch, 2600 * pitch, 2, .16, .08); });
  S.purr = safe((pitch = 1) => { tone(now(), 'triangle', 190 * pitch, 260 * pitch, .3, .16, .06); });
  S.pick = safe(() => { const t = now(); tone(t, 'sine', 210, 470, .1, .22); noise(t, .06, 'lowpass', 900, 300, 1, .12); });
  S.turn = safe(() => { noise(now(), .12, 'bandpass', 500, 1500, 2, .14, .03); });
  S.place = safe(() => { const t = now(); tone(t, 'sine', 170, 62, .16, .6); noise(t, .09, 'lowpass', 1300, 250, 1, .3); tone(t + .05, 'triangle', 520, 640, .09, .1); });
  S.bad = safe(() => { const t = now(); tone(t, 'triangle', 190, 130, .13, .24); });
  S.tap = safe(() => tone(now(), 'triangle', 620, 760, .05, .1));
  S.squelch = safe((v = 1) => { const t = now(); noise(t, rnd(.1, .2), 'bandpass', rnd(300, 650), rnd(900, 1700), 4, .6 * v, .02); noise(t + .03, .16, 'lowpass', 520, 130, 6, .5 * v); tone(t, 'sine', rnd(120, 180), 60, .15, .3 * v); });
  S.crack = safe((v = 1) => { let t = now(); for (let i = 0; i < 4; i++) { noise(t, .025, 'highpass', 1700, 900, 1, .75 * v, .001); tone(t, 'square', rnd(260, 420), 90, .03, .2 * v, .001); t += rnd(.012, .05); } });
  S.snap = safe(() => { const t = now(); tone(t, 'triangle', rnd(700, 1100), 200, .07, .22, .001); noise(t, .03, 'highpass', 2500, 1500, 1, .2, .001); });
  S.rasp = safe((v = 1) => { const t = now(); noise(t, .1, 'bandpass', rnd(1500, 2100), rnd(2300, 3000), 3, .34 * v, .015); noise(t, .1, 'bandpass', 420, 300, 5, .4 * v, .01); });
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
