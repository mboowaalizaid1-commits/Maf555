/* The saddest moment of each level, kept as a picture and a short clip, ready to send to somebody.
   Pictures are taken from the game canvas. Clips are recorded from a small second canvas, with the game's sound. */
window.Share = (() => {
  const S = {}, INK = '#35101a', PAPER = '#fff3ea', BLOOD = '#b3122a', make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const FONT = 'Rubik, "Arial Rounded MT Bold", system-ui, sans-serif';
  let view, bubbles, queue = [], best = null, roll = null, clip = null, busy = Promise.resolve(), canClip = false, slow = 0, seen = 0, saver = null;

  S.on = true;
  S.init = (canvas, list) => {
    view = canvas; bubbles = list; canClip = !!(window.MediaRecorder && canvas.captureStream);
    try { if (window.claude && claude.use) claude.use('downloads').then(d => { saver = d; }, () => {}); } catch (e) {}
  };
  S.reset = () => { queue = []; best = clip = null; if (roll) stop(true); };

  /* ---------- drawing ---------- */
  function wrap(g, text, width) { const out = []; let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (line && g.measureText(t).width > width) { out.push(line); line = w; } else line = t; } out.push(line); return out; }
  /* the tallest 9:16 slice of the game, speech bubbles included */
  function scene(c, floor = 1) {
    const g = c.getContext('2d'), vw = innerWidth, vh = innerHeight, k = Math.max(c.width / vw, c.height / vh), ox = (vw - c.width / k) / 2, oy = (vh - c.height / k) * .3, px = view.width / vw;
    g.drawImage(view, ox * px, oy * px, c.width / k * px, c.height / k * px, 0, 0, c.width, c.height);
    for (const o of bubbles) {
      if (!o.el.classList.contains('on')) continue; const r = o.el.getBoundingClientRect(), loud = o.el.classList.contains('loud'), under = o.el.classList.contains('under'), w = r.width * k, h = r.height * k; let x = (r.left - ox) * k; let y = (r.top - oy) * k; const mid = x + w / 2, low = c.height * floor; if (mid < 0 || mid > c.width || y > low) continue; if (floor < 1) y = Math.min(y, low - h - 8); x = Math.max(8, Math.min(c.width - w - 8, x));
      g.fillStyle = loud ? BLOOD : '#fff'; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 16 * k); else g.rect(x, y, w, h); g.fill(); const ty = under ? y : y + h, s = under ? -1 : 1; g.beginPath(); g.moveTo(mid - 9 * k, ty - s * k); g.lineTo(mid + 9 * k, ty - s * k); g.lineTo(mid, ty + s * 9 * k); g.fill();
      g.fillStyle = loud ? '#fff' : INK; const f = (loud || under ? 17 : 15) * k; g.font = `${loud ? 800 : 500} ${f}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = wrap(g, o.text, w - 20 * k); L.forEach((t, i) => g.fillText(t, x + w / 2, y + h / 2 + (i - (L.length - 1) / 2) * f * 1.25));
    }
  }
  /* a web address is only worth printing once the game has a home of its own */
  const home = () => /^https?:$/.test(location.protocol) && !/(^|\.)(claude\.ai|claudeusercontent\.com|localhost)$|^127\./.test(location.hostname) ? (location.host + location.pathname).replace(/\/(index\.html)?$/, '') : '';
  function poster(m) {
    const c = make(1080, 1920), g = c.getContext('2d'), P = 72; g.drawImage(m.shot, 0, 0, 1080, 1920); g.textBaseline = 'alphabetic'; g.textAlign = 'center'; if (m.top) { g.fillStyle = PAPER; g.font = `800 76px ${FONT}`; g.fillText(m.top, 540, 220); } g.textAlign = 'left';
    g.font = `800 78px ${FONT}`; const head = wrap(g, m.title, 1080 - P * 2), subs = []; g.font = `500 40px ${FONT}`; for (const t of m.lines) subs.push(...wrap(g, t, 1080 - P * 2)); const H = 92 + head.length * 84 + (subs.length ? 14 + subs.length * 52 : 0) + 118, y0 = 1920 - H;
    g.fillStyle = PAPER; g.fillRect(0, y0, 1080, H); g.beginPath(); for (let x = 0; x <= 1080; x += 60) g.lineTo(x, y0 - (x / 60 % 2 ? 22 : 0)); g.lineTo(1080, y0 + 2); g.lineTo(0, y0 + 2); g.fill();
    let y = y0 + 112; g.fillStyle = INK; g.font = `800 78px ${FONT}`; for (const t of head) { g.fillText(t, P, y); y += 84; } y -= 6; g.fillStyle = '#7c3a44'; g.font = `500 40px ${FONT}`; for (const t of subs) { g.fillText(t, P, y); y += 52; }
    g.fillStyle = BLOOD; g.font = `64px "Rubik Wet Paint", ${FONT}`; g.fillText('Please Fit', P, 1920 - 54); const h = home(); if (h) { g.fillStyle = INK; g.font = `500 34px ${FONT}`; g.textAlign = 'right'; g.fillText(h, 1080 - P, 1920 - 58); }
    return c;
  }

  /* ---------- moments: the highest score is the one worth keeping ---------- */
  S.snap = (score, delay, title, lines = []) => { queue.push({ score, t: delay, title, lines }); };
  /* a drawn scene instead of a photograph, for the endings */
  S.card = (svg, title, lines) => {
    const shot = make(810, 1440), g = shot.getContext('2d'), bg = (svg.match(/height="240" fill="(#[0-9a-f]+)"/) || [])[1] || INK, m = best = { score: 999, title, lines, shot, head: 'Your ending', top: 'How did yours end?' }; g.fillStyle = bg; g.fillRect(0, 0, 810, 1440); const im = new Image();
    m.ready = new Promise(r => { im.onload = () => { g.drawImage(im, 0, 0, 720, 480, -97, 235, 1005, 670); r(); }; im.onerror = r; }); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="720" height="480" '));
  };
  S.addLine = t => { if (best) best.lines.push(t); };

  /* ---------- clips ---------- */
  /* H.264 first: it is what phones and TikTok like best. VP9 inside an mp4 is the one nobody can open, so it goes last. */
  const TYPES = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,opus', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  S.roll = (name, ask) => {
    if (!S.on || !canClip || roll || slow > 45) return; const type = TYPES.find(t => MediaRecorder.isTypeSupported(t)); if (!type) return;
    try {
      const c = make(540, 960), stream = c.captureStream(30), snd = Sound.stream(); if (snd) for (const t of snd.getAudioTracks()) stream.addTrack(t.clone()); const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 3.2e6 }), data = []; scene(c);
      const r = roll = { c, rec, stream, name, ask, t: 0, end: Infinity, score: 0 }; rec.ondataavailable = e => { if (e.data.size) data.push(e.data); };
      busy = new Promise(done => { rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); if (!r.drop && r.score && data.length && (!clip || r.score > clip.score)) clip = { score: r.score, blob: new Blob(data, { type: type.split(';')[0] }), name: r.name }; done(); }; }); rec.start(1000);
    } catch (e) { roll = null; canClip = false; }
  };
  S.wrap = (delay, name) => { if (roll && roll.name === name && roll.end === Infinity) roll.end = roll.t + delay; };
  function stop(drop) { const r = roll; roll = null; r.drop = drop; try { r.rec.stop(); } catch (e) {} }
  const CARD = 1.9;
  function film(dt) {
    const r = roll, g = r.c.getContext('2d'); r.t += dt; if (r.t > 24 && r.end === Infinity) { const { name, ask } = r; stop(true); S.roll(name, ask); return; }
    if (r.t < r.end) { scene(r.c, .93); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `34px "Rubik Wet Paint", ${FONT}`; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = PAPER; g.fillStyle = BLOOD; g.strokeText('Please Fit', 24, 930); g.fillText('Please Fit', 24, 930); return; }
    if (r.t > r.end + CARD) return stop(false); g.fillStyle = PAPER; g.fillRect(0, 0, 540, 960); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.font = `800 50px ${FONT}`; const L = wrap(g, r.ask, 450); L.forEach((t, i) => g.fillText(t, 270, 430 + (i - L.length / 2) * 58)); g.fillStyle = BLOOD; g.font = `58px "Rubik Wet Paint", ${FONT}`; g.fillText('Please Fit', 270, 610); const h = home(); if (h) { g.fillStyle = INK; g.font = `500 24px ${FONT}`; g.fillText(h, 270, 660); }
  }

  /* called straight after every render, while the picture is still in the canvas */
  S.after = (dt, raw) => {
    if (roll) { seen++; if (!S.force && seen > 30) { slow = Math.max(0, slow + (raw > .042 ? 1 : -.5)); if (slow > 45) { stop(true); } } } // a phone that can't keep up stops recording and just plays
    if (roll) film(dt);
    for (const q of queue.slice()) if ((q.t -= dt) <= 0) { queue.splice(queue.indexOf(q), 1); if (roll) roll.score = Math.max(roll.score, q.score); if (best && best.score >= q.score) continue; const shot = best ? best.shot : make(810, 1440); scene(shot, .73); best = /* leaves room for the caption */ { ...q, shot }; }
  };

  /* ---------- the share page ---------- */
  S.has = () => !!best; S.heading = () => best.head ? best.head : best.score > 30 ? 'Your saddest moment' : 'Your kindest moment'; S.title = () => best && best.title; S.thumb = () => { const c = make(162, 288); c.getContext('2d').drawImage(best.shot, 0, 0, 162, 288); return c.toDataURL('image/jpeg', .8); };
  S.files = async () => {
    const m = best; await m.ready; try { await Promise.race([Promise.all([document.fonts.load(`800 78px Rubik`), document.fonts.load(`500 40px Rubik`), document.fonts.load('64px "Rubik Wet Paint"')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    const blob = await new Promise(r => poster(m).toBlob(r, 'image/jpeg', .92)); return { image: new File([blob], 'please-fit.jpg', { type: 'image/jpeg' }) };
  };
  S.clipFile = async () => { if (roll) { roll.end = Math.min(roll.end, roll.t); } await busy; return clip && new File([clip.blob], 'please-fit.' + (/mp4/.test(clip.blob.type) ? 'mp4' : 'webm'), { type: clip.blob.type }); };
  S.rolling = () => !!roll;
  const inClaude = () => !!window.claude || /(^|\.)claudeusercontent\.com$/.test(location.hostname);
  S.canShare = f => { try { return !inClaude() && !!(navigator.canShare && navigator.share && navigator.canShare({ files: [f] })); } catch (e) { return false; } };
  S.canSave = () => !!saver || !inClaude();
  /* these say what really happened: 'done', 'cancelled' or 'failed' */
  S.share = async f => { try { await navigator.share({ files: [f] }); return 'done'; } catch (e) { return e.name === 'AbortError' ? 'cancelled' : 'failed'; } };
  S.save = async f => {
    if (saver) { try { await saver.save({ filename: f.name, data: f }); return 'done'; } catch (e) { return e && e.code === 'declined' ? 'cancelled' : 'failed'; } } if (inClaude()) return 'failed';
    const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); return 'started';
  };
  return S;
})();
