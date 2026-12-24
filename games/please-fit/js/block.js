/* One living block: soft body, face, noodle limbs, feelings, wounds. */
window.Block = (function () {
  const T = THREE, H = Gore.H, rnd = Gore.rnd, PI = Math.PI;
  const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const COLORS = ['#ff6a57', '#ffb02a', '#ffe03d', '#8fd634', '#2cc98f', '#35b3f5', '#5470f7', '#a05cf2', '#ff70b3', '#ff9a62', '#12a5ad'];
  const INK = '#35101a', WOUND = .19, SKIN = .028;

  const E = {
    idle: { lu: .84, ll: 1, wi: .34, cu: .6, pu: 1 },
    happy: { lu: .95, ll: .62, by: .04, op: .55, wi: .55, cu: 1, te: .4, pu: 2 },
    joy: { lu: 1, ll: .12, by: .06, op: .8, wi: .6, cu: 1, te: .5, pu: 2 },
    snug: { lu: .55, ll: .55, by: .02, wi: .3, cu: .9, pu: 2 },
    love: { lu: 1, ll: .7, by: .06, wi: .42, cu: 1, pu: 2, op: .22 },
    worried: { lu: .95, ll: 1, br: .55, by: .02, wi: .3, cu: -.5, wo: .8, pu: 0, sh: .12 },
    terror: { lu: 1.12, ll: 1.12, br: .75, by: .07, op: .42, wi: .36, cu: -.7, te: .7, pu: 0, sh: .5, sw: 1 },
    scream: { lu: 1.18, ll: 1.18, br: .85, by: .09, op: 1.15, wi: .55, cu: -.4, te: 1, pu: 3, sh: 1, tr: 1 },
    agony: { lu: .16, ll: .16, br: -.7, by: -.03, cl: 1, wi: .6, sh: 1, tr: 1 },
    howl: { lu: .14, ll: .14, br: .5, op: 1.2, wi: .6, cu: -.5, te: 1, sh: 1, tr: 1 },
    shock: { lu: 1.2, ll: 1.2, br: .7, by: .08, op: .4, wi: .42, cu: -.4, to: 1, pu: 3, sh: .3, tr: .7 },
    pant: { lu: .62, ll: .8, br: .8, by: .02, op: .5, wi: .36, cu: -.3, te: .5, to: .6, pu: 3, sh: .3, tr: .5 },
    hurt: { lu: .62, ll: .82, br: .75, wi: .34, cu: -.75, wo: 1, pu: 1, sh: .08, tr: .22 },
    cry: { lu: .12, ll: .2, br: .85, op: .5, wi: .42, cu: -1, wo: .5, sh: .3, tr: 1 },
    brave: { lu: .7, ll: .7, br: .4, wi: .4, cu: .5, wo: .5, pu: 1, tr: .15 },
    uneasy: { lu: .92, ll: .96, br: .5, wi: .27, cu: -.3, wo: .5, pu: 1, sh: .04 },
    puppy: { lu: 1.12, ll: 1.05, br: .95, by: .06, wi: .24, cu: -.7, wo: .7, pu: 2, sh: .07, tr: .4 },
    hope: { lu: 1, ll: .86, br: .7, by: .04, wi: .34, cu: .6, wo: .5, pu: 2, sh: .05, tr: .3 },
    flinch: { lu: .1, ll: .16, br: .7, wi: .4, cu: -.6, wo: .8, sh: .3 },
    look: { lu: 1, ll: 1, by: .05, op: .15, wi: .2, cu: 0, pu: 1 }
  };
  const ZERO = { lu: .85, ll: 1, br: 0, by: 0, op: 0, wi: .35, cu: .5, te: 0, cl: 0, to: 0, wo: 0, sh: 0, tr: 0, sw: 0 };

  /* ---------- shared bits ---------- */
  let eyeTex; const eyeGeo = new T.SphereGeometry(.165, 24, 18), lidGeo = new T.SphereGeometry(.177, 22, 9, 0, 2 * PI, 0, PI / 2), ballGeo = new T.SphereGeometry(1, 14, 10), browGeo = new T.CapsuleGeometry(.024, .15, 4, 8).rotateZ(PI / 2), mouthGeo = new T.PlaneGeometry(.68, .51).rotateX(-PI / 2), cheekGeo = new T.CircleGeometry(.07, 18).rotateX(-PI / 2);
  function eyes() {
    if (eyeTex) return eyeTex;
    return eyeTex = [[.055, .11], [.115, .19], [.17, .235], [.05, .1]].map(([p, i], k) => {
      const c = Gore.canvas(256, 256), g = c.getContext('2d'); g.fillStyle = k === 3 ? '#fff2ee' : '#fff'; g.fillRect(0, 0, 256, 256);
      if (k === 3) for (let j = 0; j < 34; j++) { g.strokeStyle = `rgba(214,36,48,${rnd(.4, .9)})`; g.lineWidth = rnd(1, 3); let x = rnd(256), y = 150; g.beginPath(); g.moveTo(x, y); while (y > 256 * i + 8) { y -= rnd(8, 18); x += rnd(-9, 9); g.lineTo(x, y); } g.stroke(); }
      g.fillStyle = '#4a2413'; g.fillRect(0, 0, 256, 256 * i); g.fillStyle = '#8a4a22'; g.fillRect(0, 256 * p, 256, 256 * (i - p) * .65); g.fillStyle = '#12060a'; g.fillRect(0, 0, 256, 256 * p);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    });
  }
  const eyeMats = () => eyes().map((map, i) => Gore.mat('eye' + i, { map, roughness: .06, envMapIntensity: 1.1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 }));

  function outline(cells, insetOf) {
    const s = Puzzle.setOf(cells), has = (x, y) => s.has(x + ',' + y), start = {}; let first;
    const add = (a, b, nx, nz, k) => { const e = { a, b, nx, nz, dx: Math.sign(b[0] - a[0]), dz: Math.sign(b[1] - a[1]), i: insetOf(k), cut: insetOf(k) > SKIN + .001 }; start[a.join()] = e; first = e; };
    for (const [x, y] of cells) {
      if (!has(x, y - 1)) add([x, y], [x + 1, y], 0, 1, `h:${y}:${x}`); if (!has(x + 1, y)) add([x + 1, y], [x + 1, y + 1], -1, 0, `v:${x + 1}:${y}`);
      if (!has(x, y + 1)) add([x + 1, y + 1], [x, y + 1], 0, -1, `h:${y + 1}:${x}`); if (!has(x - 1, y)) add([x, y + 1], [x, y], 1, 0, `v:${x}:${y}`);
    }
    const ed = []; let e = first; do { ed.push(e); e = start[e.b.join()]; } while (e && e !== first && ed.length < 99);
    const pts = []; ed.forEach((e, i) => {
      const f = ed[(i + 1) % ed.length], c = e.b, same = e.dx === f.dx && e.dz === f.dz;
      const P = (nx, nz) => [c[0] + nx - .5, c[1] + nz - .5];
      if (same) { if (e.i !== f.i) { pts.push({ p: P(e.nx * e.i, e.nz * e.i), r: .02 }, { p: P(f.nx * f.i, f.nz * f.i), r: .02 }); } }
      else { const convex = e.dx * f.dz - e.dz * f.dx > 0; pts.push({ p: P(e.nx * e.i + f.nx * f.i, e.nz * e.i + f.nz * f.i), r: e.cut || f.cut ? .02 : convex ? .21 : .07 }); }
    });
    const sh = new T.Shape(), n = pts.length; for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n].p, b = pts[i].p, c = pts[(i + 1) % n].p, la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(pts[i].r, la * .45, lc * .45);
      const p = [b[0] + (a[0] - b[0]) / la * r, b[1] + (a[1] - b[1]) / la * r], q = [b[0] + (c[0] - b[0]) / lc * r, b[1] + (c[1] - b[1]) / lc * r];
      i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1]); sh.quadraticCurveTo(b[0], -b[1], q[0], -q[1]);
    }
    sh.closePath(); return sh;
  }
  function bodyGeo(cells, insetOf, tex) {
    const b = .12, src = new T.ExtrudeGeometry(outline(cells, insetOf), { depth: H - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 5, curveSegments: 6 }).rotateX(-PI / 2).translate(0, b, 0);
    const P = src.attributes.position, map = new Map(), pos = [], nor = [], ix = []; const A = v(), B = v(), C = v();
    const id = i => { const k = Math.round(P.getX(i) * 2000) + '_' + Math.round(P.getY(i) * 2000) + '_' + Math.round(P.getZ(i) * 2000); if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(0, 0, 0); } return map.get(k); };
    for (let i = 0; i < P.count; i += 3) { const a = id(i), c = id(i + 1), d = id(i + 2); if (a === c || c === d || a === d) continue; ix.push(a, c, d); A.fromBufferAttribute(P, i); B.fromBufferAttribute(P, i + 1).sub(A); C.fromBufferAttribute(P, i + 2).sub(A); B.cross(C); if (Math.abs(B.y) > .999 * B.length()) continue; for (const k of [a, c, d]) { nor[k * 3] += B.x; nor[k * 3 + 1] += B.y; nor[k * 3 + 2] += B.z; } }
    const uv = []; for (let i = 0; i < pos.length / 3; i++) { const y = pos[i * 3 + 1]; if (y > H - .001) nor.splice(i * 3, 3, 0, 1, 0); else if (y < .001) nor.splice(i * 3, 3, 0, -1, 0); uv.push((pos[i * 3] - tex.ox) / tex.S, 1 - (pos[i * 3 + 2] - tex.oz) / tex.S); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.normalizeNormals(); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); src.dispose(); return g;
  }

  function drawMouth(g, m, talk) {
    g.clearRect(0, 0, 200, 150); const cx = 100, cy = 62, w = 22 + m.wi * 50, op = Math.max(m.op, talk), c = m.cu; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 8;
    if (m.cl > .5) { g.fillStyle = '#fffdf4'; g.beginPath(); g.roundRect(cx - w, cy - 14, w * 2, 40, 12); g.fill(); g.save(); g.clip(); g.lineWidth = 4; g.beginPath(); g.moveTo(cx - w, cy + 6); g.lineTo(cx + w, cy + 6); for (let i = -2; i <= 2; i++) { g.moveTo(cx + i * w * .38, cy - 14); g.lineTo(cx + i * w * .38, cy + 26); } g.stroke(); g.restore(); g.lineWidth = 8; g.stroke(); g.beginPath(); g.roundRect(cx - w, cy - 14, w * 2, 40, 12); g.stroke(); return; }
    if (op < .1) { g.beginPath(); if (m.wo > .3) { for (let i = 0; i <= 24; i++) { const u = i / 24 * 2 - 1, y = cy + c * 22 * (1 - u * u) - c * 8 + Math.sin(i * 1.15 + performance.now() * .012) * 4.5 * m.wo; i ? g.lineTo(cx + u * w, y) : g.moveTo(cx + u * w, y); } } else { g.moveTo(cx - w, cy - c * 8); g.quadraticCurveTo(cx, cy + c * 34, cx + w, cy - c * 8); } g.stroke(); return; }
    const top = cy - op * 14 + (c < 0 ? c * 22 : c * 6), bot = cy + op * 60 + (c > 0 ? c * 10 : 0), ex = cy - c * 9 + (c < 0 ? op * 26 : 0);
    const path = () => { g.beginPath(); g.moveTo(cx - w, ex); g.bezierCurveTo(cx - w * .7, top, cx + w * .7, top, cx + w, ex); g.bezierCurveTo(cx + w * 1.05, bot, cx - w * 1.05, bot, cx - w, ex); g.closePath(); };
    path(); g.fillStyle = '#4b0713'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ff7183'; g.beginPath(); g.ellipse(cx, bot - op * 8, w * .62, op * 20 + 6, 0, 0, 7); g.fill(); g.strokeStyle = '#c9485c'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, bot); g.lineTo(cx, bot - op * 20); g.stroke();
    if (m.te > .2) { g.fillStyle = '#fffdf4'; g.strokeStyle = '#cdb9ac'; g.lineWidth = 2; const n = 5, tw = w * 2 / n, ty = Math.min(top, ex) - 8; for (let i = 0; i < n; i++) { g.beginPath(); g.roundRect(cx - w + i * tw + 1, ty, tw - 2, 20 + op * 7, 5); g.fill(); g.stroke(); } if (m.te > .85) for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(cx - w * .7 + i * w * .35, bot - op * 15 - 4, w * .33, 24, 5); g.fill(); g.stroke(); } }
    g.restore(); g.strokeStyle = INK; g.lineWidth = 7; path(); g.stroke();
    if (m.to > .3) { g.fillStyle = '#ff7183'; g.strokeStyle = INK; g.lineWidth = 5; const s = Math.sin(performance.now() * .006) * 3; g.beginPath(); g.moveTo(cx + 2, cy + op * 24); g.bezierCurveTo(cx + 2 + s, cy + 62, cx + 8, cy + 76, cx + 19 + s, cy + 72); g.bezierCurveTo(cx + 34, cy + 66, cx + 28, cy + 44, cx + 25, cy + op * 22); g.fill(); g.stroke(); }
  }

  let uid = 0;
  class Block {
    constructor(scene, s) {
      this.scene = scene; Object.assign(this, { id: ++uid, name: s.name, kind: s.kind || 'sweet', baby: !!s.baby, bone: !!s.bone, runner: !!s.runner, dead: !!s.dead, big: !!s.big, tint: s.tint, crew: s.crew || null, fact: s.fact });
      this.voice = (this.baby ? Words.baby : Words.kinds[this.kind]).pitch * rnd(.94, 1.06) * (this.big ? .62 : 1);
      const cells = s.cells, set = Puzzle.setOf(cells), cx = cells.reduce((a, c) => a + c[0], 0) / cells.length, cy = cells.reduce((a, c) => a + c[1], 0) / cells.length;
      const score = ([x, y]) => { let n = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (set.has((x + i) + ',' + (y + j))) n++; return n - Math.hypot(x - cx, y - cy) * 1.4; };
      this.pivot = s.pivot || cells.slice().sort((a, b) => score(b) - score(a))[0];
      this.rel = cells.map(c => [c[0] - this.pivot[0], c[1] - this.pivot[1]]); this.rot = s.rot || 0;
      this.wounds = new Map(s.wounds || []); this.scars = s.scars || []; this.state = 'tray'; this.at = null;
      this.pos = v(); this.home = v(); this.goal = v(); this.vel = v(); this.lag = v(); this.lagV = v(); this.scale = this.goalScale = 1; this.yo = 0; this.yv = 0; this.sq = 0; this.sv = 0; this.spinA = -this.rot * PI / 2;
      this.fear = s.fear || 0; this.pain = s.pain || 0; this.t = rnd(99); this.blink = rnd(1, 4); this.emo = null; this.emoT = 0; this.m = { ...ZERO }; this.talk = 0; this.armOut = 1; this.legOut = 1; this.walk = 0; this.shake = 0; this.focus = null; this.pose = null; this.poseT = 0; this.drip = 0;
      this.root = new T.Group(); this.spin = new T.Group(); this.up = new T.Group(); this.root.add(this.spin, this.up); scene.add(this.root);
      this.makeTexture(s.from); this.u = { uLag: { value: new T.Vector2() }, uFeed: { value: new T.Vector4(0, 0, 0, 0) }, uWet: { value: new T.Color('#8f0f1e') } }; this.ride = null;
      this.skin = new T.MeshStandardMaterial({ map: this.tex.map, roughness: this.bone ? .5 : .36, envMapIntensity: .75 }); this.skin.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, this.u); sh.vertexShader = 'uniform vec2 uLag; uniform vec4 uFeed; varying float vFeedY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.xz += uLag * min(length(position.xz), 3.2) * .5;')
          /* in the grinder: squeezed by the funnel (uFeed.xy is its centre), gone below the blades (uFeed.z) */
          .replace('#include <project_vertex>', `vec4 fw = modelMatrix * vec4(transformed, 1.); if (uFeed.w > .5) { float r = fw.y > 1.75 ? 1.16 + (fw.y - 1.75) * 5. : mix(.56, 1.16, clamp((fw.y - 1.05) / .7, 0., 1.)); vec2 fd = fw.xz - uFeed.xy; float fl = length(fd); if (fl > r) fw.xz = uFeed.xy + fd * (r / fl); }
          vFeedY = fw.y; vec4 mvPosition = viewMatrix * fw; gl_Position = projectionMatrix * mvPosition;`);
        sh.fragmentShader = 'uniform vec4 uFeed; uniform vec3 uWet; varying float vFeedY;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (uFeed.w > .5 && vFeedY < uFeed.z) discard;').replace('#include <map_fragment>', '#include <map_fragment>\n if (uFeed.w > .5) diffuseColor.rgb = mix(uWet, diffuseColor.rgb, smoothstep(uFeed.z + .05, uFeed.z + .3, vFeedY));');
        sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.2) * .42 + .05);'); };
      this.parts = []; this.build(); this.noLegs = !!s.noLegs; this.duck = [0, 0]; this.writhe = 0; if (!this.dead) { this.makeFace(); this.makeLimbs(); } else if (s.legs) this.makeLimbs(true); this.wearHat(s.hat);
    }
    get cells() { return Puzzle.rotate(this.rel, this.rot); }
    hex(k = 1) { return '#' + new T.Color(this.tint).multiplyScalar(k).getHexString(); }

    makeTexture(from) {
      let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const [x, y] of this.rel) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const S = Math.max(x1 - x0, y1 - y0) + 1, N = 320, c = Gore.canvas(N), g = c.getContext('2d'), k = N / S, ox = x0 - .5, oz = y0 - .5; this.tex = { c, g, k, ox, oz, S };
      const base = this.bone ? '#' + new T.Color('#efe6d0').lerp(new T.Color(this.tint), .16).getHexString() : this.dead ? '#' + new T.Color(this.tint).lerp(new T.Color('#8d8088'), .22).getHexString() : this.tint;
      g.fillStyle = base; g.fillRect(0, 0, N, N);
      for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(90,0,30,.035)'; g.beginPath(); g.arc(rnd(N), rnd(N), rnd(.08, .4) * k, 0, 7); g.fill(); }
      const s = Puzzle.setOf(this.rel); g.lineCap = 'round';
      for (const [x, y] of this.rel) { // soft dimples between cells, freckles
        const X = (x - .5 - ox) * k, Y = (y - .5 - oz) * k; g.strokeStyle = this.bone ? 'rgba(120,96,70,.4)' : 'rgba(80,0,30,.13)'; g.lineWidth = .035 * k;
        if (s.has((x + 1) + ',' + y)) { g.beginPath(); g.moveTo(X + k, Y + .2 * k); g.lineTo(X + k, Y + .8 * k); g.stroke(); } if (s.has(x + ',' + (y + 1))) { g.beginPath(); g.moveTo(X + .2 * k, Y + k); g.lineTo(X + .8 * k, Y + k); g.stroke(); }
        for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(80,0,30,.12)'; g.beginPath(); g.arc(X + rnd(.12, .88) * k, Y + rnd(.12, .88) * k, rnd(.012, .026) * k, 0, 7); g.fill(); }
        if (this.bone) { g.strokeStyle = 'rgba(110,84,60,.45)'; g.lineWidth = .018 * k; g.beginPath(); let a = X + rnd(k), b = Y + rnd(k); g.moveTo(a, b); for (let i = 0; i < 4; i++) g.lineTo(a += rnd(-.2, .2) * k, b += rnd(-.2, .2) * k); g.stroke(); for (const [q, w] of [[.14, .14], [.86, .86]]) { g.fillStyle = '#a99678'; g.beginPath(); g.arc(X + q * k, Y + w * k, .05 * k, 0, 7); g.fill(); g.fillStyle = '#6d5a44'; g.beginPath(); g.arc(X + q * k, Y + w * k, .022 * k, 0, 7); g.fill(); } }
      }
      if (from) { const f = from.tex, r = f.k; g.globalAlpha = this.dead ? .8 : 1; g.drawImage(f.c, (ox + from.dx - f.ox) * r, (oz + from.dz - f.oz) * r, S * r, S * r, 0, 0, N, N); g.globalAlpha = 1; }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; this.tex.map = t;
    }
    local(wx, wz) { const s = this.scale || 1, a = this.spinA, x = (wx - this.pos.x) / s, z = (wz - this.pos.z) / s, c = Math.cos(a), d = Math.sin(a); return [x * c - z * d, x * d + z * c]; }
    world(x, z, y = H * .5) { return this.spin.localToWorld(v(x, y, z)); }
    inside(wx, wz, pad = 0) { const [x, z] = this.local(wx, wz); let best = 9; for (const c of this.rel) best = Math.min(best, Math.max(Math.abs(x - c[0]), Math.abs(z - c[1]))); return best <= .5 + pad ? best : null; }
    stain(wx, wz, size, color) { if (Gore.style === 'off') return; const [x, z] = this.local(wx, wz), t = this.tex; Gore.drawSplat(t.g, (x - t.ox) * t.k, (z - t.oz) * t.k, size / this.scale * t.k, color); t.dirty = true; }

    /* wounds is a map of edge key -> side (which way is out) */
    runs(cells, edges) {
      const s = Puzzle.setOf(cells), out = [], by = {};
      for (const k of edges) { const [ax, at, i] = k.split(':'); (by[ax + ':' + at] ||= []).push(+i); }
      for (const k in by) { const [ax, a] = k.split(':'), at = +a, l = by[k].sort((p, q) => p - q); for (let i = 0; i < l.length;) { const side = j => ax === 'v' ? (s.has((at - 1) + ',' + l[j]) ? 1 : -1) : (s.has(l[j] + ',' + (at - 1)) ? 1 : -1); let j = i; const sd = side(i); while (l[j + 1] === l[j] + 1 && side(j + 1) === sd) j++; const len = l[j] - l[i] + 1; out.push(ax === 'v' ? { ax: at - .5, az: l[i] - .5, dx: 0, dz: 1, nx: sd, nz: 0, len } : { ax: l[i] - .5, az: at - .5, dx: 1, dz: 0, nx: 0, nz: sd, len }); i = j + 1; } }
      return out;
    }
    edgesOf(cells, keys) { const s = Puzzle.setOf(cells); return keys.filter(k => { const [ax, a, i] = k.split(':'), A = +a; const p = ax === 'v' ? s.has((A - 1) + ',' + i) : s.has(i + ',' + (A - 1)), q = ax === 'v' ? s.has(A + ',' + i) : s.has(i + ',' + A); return p !== q; }); }
    clearParts() { for (const p of this.parts) { this.spin.remove(p.g); p.g.traverse(o => o.geometry && o.geometry.dispose()); } this.parts = []; }
    addPart(cells, fresh, inset, full) {
      const g = new T.Group(), old = this.edgesOf(cells, [...this.wounds.keys()]), nw = this.edgesOf(cells, fresh), O = new Set(old), N = new Set(nw);
      const mesh = new T.Mesh(bodyGeo(cells, k => N.has(k) ? inset : O.has(k) ? WOUND : SKIN, this.tex), this.skin); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
      for (const r of this.runs(cells, old)) g.add(Gore.wound(r, this.hex(.95), WOUND, true)); if (inset > .04) for (const r of this.runs(cells, nw)) g.add(Gore.wound(r, this.hex(.95), inset, full));
      const p = { g, cells, mesh, runs: this.runs(cells, nw) }; this.spin.add(g); this.parts.push(p); return p;
    }
    build() { this.clearParts(); this.addPart(this.rel, [], 0); for (const s of this.scars) this.parts[0].g.add(Gore.scar(s, this.tint)); }
    static cutKeys(c) { const o = []; for (let i = c.from; i <= c.to; i++) o.push(`${c.axis}:${c.at}:${i}`); return o; }
    showGash(cut, p) { // p 0..1 : the two halves drift apart as the blade goes in
      const q = Math.min(6, Math.ceil(p * 6)); if (!this.gash || this.gash.q !== q || this.gash.cut !== cut) { this.gash = { q, cut }; this.clearParts(); if (this.faceBig) this.seatFace(false); const keys = Block.cutKeys(cut), ins = .03 + .16 * q / 6; this.addPart(cut.a, keys, ins); this.addPart(cut.b, keys, ins); }
      const n = cut.axis === 'v' ? [1, 0] : [0, 1], off = p * .05; this.parts[0].g.position.set(-n[0] * off, 0, -n[1] * off); this.parts[1].g.position.set(n[0] * off, 0, n[1] * off); const tl = p * .05; this.parts[0].g.rotation.set(n[1] * -tl, 0, n[0] * tl); this.parts[1].g.rotation.set(n[1] * tl, 0, n[0] * -tl);
    }
    dropGash(keep) { if (keep) { const c = this.gash.cut; this.scars.push(...this.runs(c.a, Block.cutKeys(c))); } this.gash = null; this.build(); }

    /* ---------- face ---------- */
    makeFace() {
      const f = this.face = new T.Group(); this.up.add(f); const M = eyeMats(), lidM = new T.MeshStandardMaterial({ color: this.bone ? '#dccfb2' : this.hex(.9), roughness: .42, side: T.DoubleSide }), k = this.baby ? 1.16 : 1; this.eyes = []; this.lidM = lidM;
      for (const s of [-1, 1]) {
        const g = new T.Group(); g.position.set(s * .195, H - .03, -.1); g.scale.setScalar(k); const b = new T.Mesh(eyeGeo, M[1]), u = new T.Mesh(lidGeo, lidM), l = new T.Mesh(lidGeo, lidM), gl = new T.Mesh(ballGeo, Gore.mat('glint', { color: '#fff', emissive: '#fff', emissiveIntensity: .9 })); gl.scale.setScalar(.026); gl.position.set(-.05, .145, -.035); u.rotation.order = l.rotation.order = 'YXZ'; g.add(b, u, l, gl);
        const br = new T.Mesh(browGeo, Gore.mat('ink', { color: INK, roughness: .7 })); br.position.set(s * .2, H + .03, -.34); f.add(g, br); this.eyes.push({ s, g, b, u, l, gl, br });
        const ch = new T.Mesh(cheekGeo, Gore.mat('cheek', { color: '#ff4d6a', transparent: true, opacity: .3, depthWrite: false, roughness: .8 })); ch.position.set(s * .34, H + .006, .12); f.add(ch);
      }
      const c = Gore.canvas(200, 150); this.mg = c.getContext('2d'); this.mt = new T.CanvasTexture(c); this.mt.colorSpace = T.SRGBColorSpace; this.mouth = new T.Mesh(mouthGeo, new T.MeshStandardMaterial({ map: this.mt, transparent: true, roughness: .35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); this.mouth.position.set(0, H + .012, .245); f.add(this.mouth); this.mk = '';
      this.seatFace(true);
    }
    seatFace(big) { this.faceBig = null; if (big && !this.wounds.size) { const s = Puzzle.setOf(this.rel); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (s.has(a + ',0') && s.has('0,' + b) && s.has(a + ',' + b)) { this.faceBig = [a / 2, b / 2]; break; } } }
    feel(name, secs = 1.4) { this.emo = name; this.emoT = secs; }
    strike(pose, secs = 1.4) { this.pose = pose; this.poseT = secs; }
    say(key, vars, mood) { if (this.dead || !Game.bubble) return; const src = this.baby ? Words.baby : Words.kinds[this.kind], list = src[key] || Words.shared[key] || [key], f = vars && vars.f || (this.friend && this.friend.name) || 'they'; let raw = Words.pick(list); if (list.length > 1) while (raw === this.lastLine) raw = Words.pick(list); this.lastLine = raw; const t = raw.replace(/\{f\}/g, f).replace(/\{n\}/g, this.name); Game.bubble(this, t); this.talk = Math.min(1.3, .35 + t.length * .03); Sound.say(t, this.voice, mood); }
    hop(h = 2.4) { if (this.yo <= .001) this.yv = h; }
    squash(k = 3) { this.sv -= k; }

    makeLimbs(legsOnly) {
      const skin = this.limbM = new T.MeshStandardMaterial({ color: this.hex(this.bone ? .95 : .88), roughness: .42 }), shoe = new T.MeshStandardMaterial({ color: this.hex(.45), roughness: .5 }); this.arms = []; this.legs = [];
      for (const s of [-1, 1]) {
        if (!legsOnly) { const n = new Gore.Noodle(skin, .062, .05), h = new T.Group(), p = new T.Mesh(ballGeo, skin); p.scale.setScalar(.09); p.castShadow = true; h.add(p); for (let i = 0; i < 3; i++) { const f = new T.Mesh(ballGeo, skin); f.scale.setScalar(.04); f.position.set((i - 1) * .055, .015, -.075); h.add(f); } this.up.add(n, h); this.arms.push({ s, n, h, p: v(s * .7, .3, .2), v: v() }); }
        const l = new Gore.Noodle(skin, .068, .055), ft = new T.Mesh(ballGeo, shoe); ft.scale.set(.095, .075, .13); ft.castShadow = true; this.up.add(l, ft); this.legs.push({ s, n: l, h: ft });
      }
    }
    wearHat(k) {
      if (this.hat) { this.up.remove(this.hat); this.hat = null; } if (!k || this.dead) return; this.hatKind = k; const g = new T.Group(), M = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: .55, ...o }), add = (geo, m, x = 0, y = 0, z = 0) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q; };
      if (k === 'party') { add(new T.ConeGeometry(.14, .34, 18), M('#ff4f8b'), 0, .17); add(new T.TorusGeometry(.1, .018, 6, 18).rotateX(PI / 2), M('#ffe14d'), 0, .1); add(ballGeo, M('#fff'), 0, .36).scale.setScalar(.05); }
      if (k === 'flower') { for (let i = 0; i < 6; i++) { const a = i * PI / 3; add(ballGeo, M('#fff'), Math.cos(a) * .085, .04, Math.sin(a) * .085).scale.set(.06, .025, .06); } add(ballGeo, M('#ffc52e'), 0, .055).scale.setScalar(.05); }
      if (k === 'beanie') { add(new T.SphereGeometry(.2, 18, 9, 0, 7, 0, PI / 2), M('#3b5bdb')); add(new T.TorusGeometry(.19, .042, 8, 22).rotateX(PI / 2), M('#f4f1ea'), 0, .02); add(ballGeo, M('#f4f1ea'), 0, .22).scale.setScalar(.06); }
      if (k === 'crown') { const m = M('#ffc83a', { metalness: .85, roughness: .25 }); add(new T.CylinderGeometry(.17, .15, .1, 20, 1, true), Object.assign(m, { side: T.DoubleSide }), 0, .05); for (let i = 0; i < 6; i++) { const a = i * PI / 3; add(new T.ConeGeometry(.045, .12, 6), m, Math.cos(a) * .165, .15, Math.sin(a) * .165); } }
      g.rotation.x = -.75; this.hat = g; this.up.add(g);
    }

    /* world position of the wound centre, for clutching and dripping */
    woundPoint() { const p = this.parts[0], all = this.runs(p.cells, this.edgesOf(p.cells, [...this.wounds.keys()])); if (this.gash) { const r = p.runs[0]; return r && [r.ax + r.dx * r.len / 2, r.az + r.dz * r.len / 2, r.nx, r.nz]; } const r = all[0]; return r ? [r.ax + r.dx * r.len / 2, r.az + r.dz * r.len / 2, r.nx, r.nz] : null; }

    update(dt, W) {
      this.t += dt; const t = this.t, drag = this.state === 'drag', board = this.state === 'board', wounded = this.wounds.size > 0;
      const k = 1 - Math.exp(-dt * (drag ? 24 : this.slow || 11)), px = this.pos.x, pz = this.pos.z, py = this.pos.y; this.pos.lerp(this.goal, k); this.scale = lerp(this.scale, this.goalScale, 1 - Math.exp(-dt * 13)); this.spinA = lerp(this.spinA, -this.rot * PI / 2, 1 - Math.exp(-dt * (this.ride ? 9 : 15))); if (this.ride) this.seatRide();
      const iv = 1 / Math.max(dt, .004); this.vel.set((this.pos.x - px) * iv, (this.pos.y - py) * iv, (this.pos.z - pz) * iv); const sp = Math.hypot(this.vel.x, this.vel.z);
      if (this.yo > 0 || this.yv > 0) { this.yv -= 17 * dt; this.yo += this.yv * dt; if (this.yo <= 0) { this.yo = 0; this.sv -= Math.min(5, -this.yv * 1.1); this.yv = 0; } }
      this.sv += (-this.sq * 260 - this.sv * 12) * dt; this.sq = clamp(this.sq + this.sv * dt, -.4, .4);
      /* jelly: the far ends trail behind the face */
      const lx = clamp(-this.vel.x * .035, -.3, .3), lz = clamp(-this.vel.z * .035, -.3, .3); this.lagV.x += ((lx - this.lag.x) * 240 - this.lagV.x * 13) * dt; this.lagV.z += ((lz - this.lag.z) * 240 - this.lagV.z * 13) * dt; this.lag.x += this.lagV.x * dt; this.lag.z += this.lagV.z * dt;
      const ca = Math.cos(this.spinA), sa = Math.sin(this.spinA); this.u.uLag.value.set(this.lag.x * ca - this.lag.z * sa, this.lag.x * sa + this.lag.z * ca);

      /* what am I feeling */
      this.emoT -= dt; this.poseT -= dt; if (this.emoT < 0) this.emo = null; if (this.poseT < 0) this.pose = null;
      let base = this.emo; if (!base) base = board ? (wounded ? 'brave' : 'snug') : drag ? (this.fear > .5 ? 'worried' : 'look') : this.pain > .55 ? 'pant' : wounded ? 'hurt' : this.fear > .45 ? 'worried' : Game.grim ? 'uneasy' : 'idle'; if (Game.threat && !this.emo && !board) base = this.fear > .15 || Game.threat > 1 ? 'terror' : 'worried'; this.pain = Math.max(0, this.pain - dt * .04); if (!Game.threat) this.fear = Math.max(this.minFear || 0, this.fear - dt * .02);
      const tg = E[base]; for (const q in ZERO) this.m[q] = lerp(this.m[q], tg[q] ?? ZERO[q] * (q === 'lu' || q === 'll' ? 1 : 0), 1 - Math.exp(-dt * 15)); const m = this.m;
      this.w2 = lerp(this.w2 || 0, this.writhe, 1 - Math.exp(-dt * 7)); const w2 = this.w2, sh = (m.sh * .45 + this.shake) * .013, jx = Math.sin(t * 47) * sh + Math.sin(t * 10.3) * .035 * w2, jz = Math.cos(t * 53) * sh + Math.sin(t * 7.1 + 1) * .02 * w2, wd = this.walk * (drag || board || this.state === 'fed' ? 0 : 1); this.shake = Math.max(0, this.shake - dt * 2);
      const br = Math.sin(t * (base === 'pant' ? 9 : 2.3)) * (base === 'pant' ? .028 : .012); if (this.dead && Math.random() < dt * .5 && !board) this.sv += rnd(.6, 1.6);
      this.root.position.set(this.pos.x + jx, this.pos.y + this.yo + Math.abs(Math.sin(t * 8.5)) * .13 * wd * this.scale, this.pos.z + jz); this.root.rotation.set(clamp(this.vel.z * .02, -.3, .3) + Math.abs(Math.sin(t * 10.3)) * .05 * w2 + (this.ride ? this.ride.tilt : 0), Math.sin(t * 10.3 + .6) * .055 * w2, clamp(-this.vel.x * .02, -.3, .3) + Math.sin(t * 8.5) * .15 * wd + Math.sin(t * 8.9) * .06 * w2 + (this.ride ? this.ride.roll : 0)); this.root.scale.set(this.scale * (1 - this.sq * .45 + br * .5), this.scale * (1 + this.sq + br), this.scale * (1 - this.sq * .45 + br * .5)); this.spin.rotation.y = this.spinA;
      if (this.tex.dirty) { this.tex.map.needsUpdate = true; this.tex.dirty = false; }

      if (wounded && !this.gash && this.state !== 'gone') { this.drip -= dt * (this.pain > .2 ? 5 : 1); if (this.drip < 0) { this.drip = rnd(.5, 1.6); const w = this.woundPoint(); if (w && Gore.style !== 'off') { const p = this.world(w[0] + w[2] * .05 + rnd(-.2, .2) * Math.abs(w[3]), w[1] + w[3] * .05 + rnd(-.2, .2) * Math.abs(w[2]), .2); if (!board) Gore.drop(p, v(rnd(-.3, .3), rnd(0, .6) * this.pain, rnd(-.3, .3)), rnd(.02, .035), Gore.color(this.tint)); if (Math.random() < .2) Sound.drip(); } } }
      if (this.dead) { if (this.legs) { this.kickT = (this.kickT ?? .2) - dt; if (this.kickT < -.55) this.kickT = rnd(.6, 3.2) + (this.age = (this.age || 0) + 1) * .5; this.legOut = lerp(this.legOut, board ? 0 : 1, 1 - Math.exp(-dt * 10)); this.moveLegs(this.kickT < 0, drag, 0); } if (this.ride) this.swallow(); return; }

      /* face */
      const f = this.face, fb = this.faceBig, fo = fb ? [fb[0] * ca + fb[1] * sa, -fb[0] * sa + fb[1] * ca] : [0, 0], fs = fb ? 1.5 : 1; this.fx = lerp(this.fx ?? fo[0], fo[0] + this.duck[0], 1 - Math.exp(-dt * 14)); this.fz = lerp(this.fz ?? fo[1], fo[1] + this.duck[1], 1 - Math.exp(-dt * 14)); this.fsc = lerp(this.fsc ?? fs, fs, .2); const fd = Math.hypot(this.fx, this.fz) * .5; f.position.set(this.fx + this.lag.x * fd, H * (1 - this.fsc), this.fz + this.lag.z * fd); f.scale.setScalar(this.fsc);
      this.blink -= dt; if (this.blink < 0) this.blink = rnd(1.6, 5); const bl = this.blink < .13 && m.lu > .4 ? .05 : 1;
      const eye = this.focus || W.eyeTarget; let dx = (eye.x - this.pos.x), dz = (eye.z - this.pos.z); const dl = Math.hypot(dx, dz) || 1, amt = Math.min(1, dl / 2.2) * .62; dx = dx / dl * amt; dz = dz / dl * amt; this.ex = lerp(this.ex || 0, dx, 1 - Math.exp(-dt * 9)); this.ez = lerp(this.ez || 0, dz, 1 - Math.exp(-dt * 9)); const M = eyeMats(), pu = tg.pu ?? 1, qj = m.sh > .4 ? .07 : 0;
      for (const e of this.eyes) { e.b.material = M[pu]; e.b.rotation.set((this.ride ? .42 - this.ride.tilt * .72 : .42 + this.ez * .8) + rnd(-qj, qj), 0, -this.ex + rnd(-qj, qj)); const lu = m.lu * bl, ll = m.ll * (bl < 1 ? .5 : 1); e.u.rotation.set(-lerp(-.1, 2.15, lu), -m.br * .42 * e.s, 0); e.l.rotation.set(lerp(.62, 2.75, ll), 0, 0); e.gl.visible = lu > .35; e.br.position.set(e.s * .2, H + .035, -.335 - m.by * 1.1); e.br.rotation.y = -m.br * .62 * e.s; }
      this.talk = Math.max(0, this.talk - dt); const tk = this.talk > 0 ? .18 + .28 * Math.abs(Math.sin(t * 17)) : 0, key = [m.op, m.wi, m.cu, m.te, m.cl, m.to, tk].map(x => Math.round(x * 14)).join() + (m.wo > .3 || m.to > .3 ? (t * 12 | 0) : ''); if (key !== this.mk) { this.mk = key; drawMouth(this.mg, m, tk); this.mt.needsUpdate = true; }
      if (m.tr > .1 && Math.random() < dt * 16 * m.tr) { const s = Math.random() < .5 ? -1 : 1; Gore.tear(this.up.localToWorld(v(this.fx + s * .3 * this.fsc, H + .06, this.fz - .02)), s); }
      if (this.hat) { this.hat.position.set(this.fx, H + .02, this.fz - .42 * this.fsc); this.hat.rotation.z = -this.lag.x * 1.5; }

      /* limbs hang off whatever edge is there after turning */
      const cs = this.cells, set = this.gash ? Puzzle.setOf(Puzzle.rotate(this.parts.find(p => p.cells.some(c => !c[0] && !c[1])).cells, this.rot)) : Puzzle.setOf(cs); const has = (x, y) => set.has(x + ',' + y); let l = 0, r = 0; while (has(l - 1, 0)) l--; while (has(r + 1, 0)) r++;
      const hide = board && this.pose !== 'cheer'; this.armOut = lerp(this.armOut, hide ? 0 : 1, 1 - Math.exp(-dt * 10)); this.legOut = lerp(this.legOut, board ? 0 : 1, 1 - Math.exp(-dt * 10)); this.walk = lerp(this.walk, clamp(sp / 2, 0, 1), .15);
      const pose = this.pose || (this.gash ? (this.pushing ? 'push' : 'flail') : base === 'terror' ? (this.id % 3 === 0 ? 'cover' : 'plead') : wounded ? 'clutch' : drag ? 'dangle' : this.fear > .45 ? 'plead' : 'idle'), wp = (pose === 'clutch' || pose === 'push') && this.woundPoint(), hs = v(), sd = v(), mid = v();
      for (const a of this.arms) {
        const s = a.s, ex = s < 0 ? l - .46 : r + .46, bob = Math.sin(t * 2.4 + s) * .04; sd.set(ex, .3, .08);
        if (pose === 'wave' && s > 0) hs.set(ex + .3, .5, -.42 + Math.sin(t * 13) * .15); else if (pose === 'cheer') hs.set(ex + s * .16, .85, -.5 + Math.sin(t * 12 + s) * .14); else if (pose === 'cover') hs.set(this.fx + s * .2 * this.fsc, H + .2, this.fz - .07); else if (pose === 'plead') hs.set(this.fx + s * .075, H + .2, this.fz + .5 + Math.sin(t * 9) * .035);
        else if (pose === 'flail') hs.set(ex + s * (.32 + .1 * Math.sin(t * 19)), .55 + .28 * Math.sin(t * 23 + s * 2), Math.sin(t * 21 + s) * .55); else if (pose === 'reach') { if (s > 0) hs.set(Math.max(ex, this.fx + .5) + .12 + Math.sin(t * 3) * .04, H + .8, this.fz + .12 + Math.sin(t * 4.3) * .05); else hs.set(ex - .2, .3, .3); } else if (pose === 'hold' && this.hold && this.hold.state !== 'gone') { const q = this.hold, hx = (q.pos.x - this.pos.x) / this.scale, hz = (q.pos.z - this.pos.z) / this.scale, hl = Math.hypot(hx, hz) || 1, far = Math.min(hl * .55, 1.15); hs.set(hx / hl * far + s * .1, H * .75 + bob, hz / hl * far + s * .06); } else if (pose === 'push' && wp) { const X = wp[0] * ca + wp[1] * sa, Z = -wp[0] * sa + wp[1] * ca, al = Math.abs(wp[2] * ca + wp[3] * sa) > .5; hs.set(X + (al ? 0 : s * .24), H + .16 + Math.sin(t * 16 + s) * .05, Z + (al ? s * .24 : 0)); } else if (wp) { const X = wp[0] * ca + wp[1] * sa, Z = -wp[0] * sa + wp[1] * ca; hs.set(X + s * .13, H + .08, Z + bob * .5); } else if (pose === 'dangle') hs.set(ex + s * .24 + this.lag.x * 1.6, .12, .3 + this.lag.z * 1.6 + bob); else if (pose === 'rim' && this.ride) { this.root.updateMatrixWorld(); hs.copy(this.up.worldToLocal(v(this.ride.g.x + s * 1.1, 1.93, this.ride.g.z + .42))).sub(sd).clampLength(0, 2.3).add(sd); } else if (pose === 'up') hs.set(ex + s * (.1 + Math.sin(t * 7 + s) * .08), .5, -1 + Math.sin(t * 11 + s * 1.7) * .14); else if (pose === 'grip') hs.set(ex + s * .42, H + .35, -.2); else hs.set(ex + s * .25, .26 + bob, .26 + bob + Math.sin(t * 11) * this.walk * .25);
        a.v.addScaledVector(hs.sub(a.p), 170 * dt); a.v.multiplyScalar(Math.exp(-dt * 13)); a.p.addScaledVector(a.v, dt); const o = this.armOut; a.n.visible = a.h.visible = o > .06; mid.lerpVectors(sd, a.p, o); a.h.position.copy(mid); a.h.scale.setScalar(Math.max(.01, o)); a.h.rotation.y = Math.atan2(-(a.p.x - sd.x), -(a.p.z - sd.z)); const b = sd.clone().lerp(mid, .5); b.x += s * .14 * o; b.y += .1 * o; a.n.aim(sd, b, mid);
      }
      if (this.noLegs) for (const g of this.legs) g.n.visible = g.h.visible = false; else this.moveLegs(!!this.gash || base === 'terror' || !!this.ride, drag, this.walk, set); if (this.ride) this.swallow();
    }
    /* riding into the grinder: ride.c is where the middle of the body is, tilt stands it up, feet first */
    mid() { let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const [x, y] of this.rel) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } const x = (x0 + x1) / 2, z = (y0 + y1) / 2, c = Math.cos(this.spinA), s = Math.sin(this.spinA), k = this.scale; return [(x * c + z * s) * k, H * .5 * k, (-x * s + z * c) * k]; }
    seatRide() { const r = this.ride, [x, y, z] = this.mid(), c = Math.cos(r.tilt), s = Math.sin(r.tilt); this.goal.set(r.c.x - x, r.c.y - (y * c - z * s), r.c.z - (y * s + z * c)); this.pos.copy(this.goal); }
    /* face, limbs and wounds are separate models: each one goes when it reaches the blades */
    swallow() {
      const cut = this.ride.cut; this.u.uFeed.value.set(this.ride.g.x, this.ride.g.z, cut || 0, cut ? 1 : 0); if (!cut) return; this.root.updateMatrixWorld(true); const low = o => o.getWorldPosition(v()).y < cut, p = v();
      for (const l of [...(this.legs || []), ...(this.dead ? [] : this.arms)]) if (l.gone ||= p.copy(l.p && !l.h.visible ? l.p : l.h.position).applyMatrix4(this.up.matrixWorld).y < cut + .02) l.n.visible = l.h.visible = false;
      if (this.face) for (const o of this.face.children) if (low(o)) o.visible = false; if (this.hat && low(this.hat)) this.hat.visible = false;
      for (const q of this.parts) q.g.traverse(o => { if (o.isMesh && o.material !== this.skin && o.visible) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (p.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld).y < cut + .04) o.visible = false; } });
    }
    moveLegs(kicking, drag, walk, set = Puzzle.setOf(this.cells)) {
      const t = this.t, sd = v(), hs = v(), mid = v(); let my = -9; for (const c of set) { const y = +c.split(',')[1]; if (y > my) my = y; } const row = [...set].map(c => c.split(',').map(Number)).filter(c => c[1] === my).map(c => c[0]).sort((a, b) => a - b), x0 = row[0], x1 = row[row.length - 1];
      for (const g of this.legs) { const s = g.s, x = s < 0 ? x0 - .2 : x1 + .2, w = Math.sin(t * 17 + (s > 0 ? PI : 0)), kick = kicking ? Math.sin(t * (this.dead ? 22 : 19) + s * 2) * (this.dead ? .07 : .12) : 0, o = this.legOut; sd.set(x, .14, my + .42); hs.set(x + s * .03 + (drag ? this.lag.x * .8 : 0), .08 + Math.max(0, w) * walk * .2 + Math.abs(kick), my + .5 + (.17 + w * walk * .15 + kick + (drag ? .08 + this.lag.z * .6 + Math.sin(t * 7 + s * 1.6) * .05 : 0)) * o); g.n.visible = g.h.visible = o > .06; g.h.position.copy(hs); mid.lerpVectors(sd, hs, .5); mid.x += s * .05; g.n.aim(sd, mid, hs); }
    }
    dispose() { this.scene.remove(this.root); this.clearParts(); this.root.traverse(o => { if (o.isMesh && o.geometry && o.geometry !== eyeGeo && o.geometry !== lidGeo && o.geometry !== ballGeo && o.geometry !== browGeo && o.geometry !== mouthGeo && o.geometry !== cheekGeo) o.geometry.dispose(); }); this.tex.map.dispose(); this.skin.dispose(); if (this.limbM) this.limbM.dispose(); if (this.mt) { this.mt.dispose(); this.mouth.material.dispose(); this.lidM.dispose(); } this.state = 'gone'; }
  }
  Block.COLORS = COLORS; return Block;
})();
