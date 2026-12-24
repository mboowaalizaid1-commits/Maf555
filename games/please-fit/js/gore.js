/* Wet things: blood, stains, chunks, bendy limbs, sinew and wounds. */
window.Gore = (function () {
  const T = THREE, G = { style: 'red', H: .6 }, H = G.H;
  const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const REDS = ['#a50a1b', '#c1121f', '#8a0615'];
  const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  G.rnd = rnd; G.canvas = canvas;
  G.color = tint => G.style === 'candy' ? '#' + new T.Color(tint).multiplyScalar(.62).getHexString() : REDS[Math.random() * 3 | 0];

  /* ---------- splat sprites ---------- */
  const cache = {};
  function splat(color) {
    const i = Math.random() * 7 | 0, k = color + i; if (cache[k]) return cache[k];
    const c = canvas(160), g = c.getContext('2d'); g.translate(80, 80); g.fillStyle = color;
    const n = 13 + (Math.random() * 7 | 0), pts = [];
    for (let j = 0; j < n; j++) { const a = j / n * 6.283, r = rnd(25, 34) * (Math.random() < .22 ? 1.5 : 1); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const blob = () => { g.beginPath(); g.arc(0, 0, 23, 0, 7); g.fill(); for (const [x, y] of pts) { const d = Math.hypot(x, y), r = rnd(5, 11) * (d > 38 ? .6 : 1); g.beginPath(); g.ellipse(x * .82, y * .82, r * 1.35, r, Math.atan2(y, x), 0, 7); g.fill(); } };
    blob();
    for (let j = 0; j < 13; j++) { const a = rnd(6.283), d = rnd(40, 74), r = rnd(1.5, 6) * (1.4 - d / 80); g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, r * 1.7, r, a, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-atop';
    const s = g.createRadialGradient(0, 0, 4, 0, 0, 44); s.addColorStop(0, 'rgba(40,0,8,.42)'); s.addColorStop(.75, 'rgba(60,0,10,.05)'); s.addColorStop(1, 'rgba(30,0,5,.35)'); g.fillStyle = s; g.fillRect(-80, -80, 160, 160);
    g.strokeStyle = 'rgba(255,220,220,.34)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(-3, -3, 19, 3.5, 4.7); g.stroke();
    return cache[k] = c;
  }
  G.drawSplat = (g, x, y, size, color, ang = rnd(6.283), stretch = 1) => { g.save(); g.translate(x, y); g.rotate(ang); g.scale(stretch, 1 / Math.sqrt(stretch)); g.drawImage(splat(color), -size / 2, -size / 2, size, size); g.restore(); };

  /* ---------- the stain layer shared by table, tin and rim ---------- */
  const SPAN = 20, PX = 1280; let stains, sg, dirty = false, frame = 0;
  G.worldUV = geo => { const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / SPAN + .5; uv[i * 2 + 1] = .5 - p.getZ(i) / SPAN; } geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); return geo; };
  G.stain = (x, z, size, color, ang, stretch) => { if (G.style === 'off') return; const s = PX / SPAN; G.drawSplat(sg, (x + SPAN / 2) * s, (z + SPAN / 2) * s, size * s, color, ang, stretch); dirty = true; };
  G.ageStains = (k = .5) => { sg.save(); sg.globalCompositeOperation = 'destination-out'; sg.fillStyle = `rgba(0,0,0,${k})`; sg.fillRect(0, 0, PX, PX); sg.globalCompositeOperation = 'source-atop'; sg.fillStyle = 'rgba(70,25,14,.4)'; sg.fillRect(0, 0, PX, PX); sg.restore(); dirty = true; };
  G.clearStains = () => { sg.clearRect(0, 0, PX, PX); dirty = true; };

  /* ---------- droplets and chunks ---------- */
  const MAX = 460, CH = 70; let drops, chunks; const D = [], C = []; const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = v(), up = v(0, 1, 0), tmp = v(), col = new T.Color();
  G.hit = null; // set by the game: (x,y,z,size,color) => true when a block caught the drop
  G.init = scene => {
    const c = canvas(PX); sg = c.getContext('2d'); stains = new T.CanvasTexture(c); stains.colorSpace = T.SRGBColorSpace; stains.anisotropy = 4;
    G.stainMat = new T.MeshStandardMaterial({ map: stains, transparent: true, roughness: .16, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const pl = new T.Mesh(new T.PlaneGeometry(SPAN, SPAN).rotateX(-Math.PI / 2), G.stainMat); pl.position.y = .006; pl.receiveShadow = true; scene.add(pl);
    drops = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: .08, envMapIntensity: 1.3 }), MAX);
    const cg = new T.IcosahedronGeometry(1, 1), p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const k = .72 + .5 * Math.abs(Math.sin(p.getX(i) * 7 + p.getY(i) * 11 + p.getZ(i) * 5)); p.setXYZ(i, p.getX(i) * k * 1.25, p.getY(i) * k * .8, p.getZ(i) * k); } cg.computeVertexNormals();
    chunks = new T.InstancedMesh(cg, new T.MeshStandardMaterial({ roughness: .22 }), CH);
    for (const im of [drops, chunks]) { im.frustumCulled = false; im.castShadow = true; im.count = 0; im.setColorAt(0, col.set('#fff')); scene.add(im); }
    drops.instanceColor.setUsage(T.DynamicDrawUsage);
  };
  G.drop = (pos, vel, size, color, kind = 'blood') => { if (D.length >= MAX) D.shift(); D.push({ p: pos.clone(), v: vel, s: size, c: color, kind, life: 3 }); };
  const FLUFF = ['#fff6ee', '#ffe3ec', '#e8f4ff'];
  G.burst = (pos, n, o = {}) => {
    const off = G.style === 'off'; if (off) n = Math.ceil(n * .5);
    for (let i = 0; i < n; i++) {
      const a = rnd(6.283), sp = rnd(.4, 1) * (o.speed || 3), d = o.dir ? o.dir.clone().multiplyScalar(sp).add(v(rnd(-1, 1), rnd(-.3, 1), rnd(-1, 1)).multiplyScalar(sp * (o.spread ?? .5))) : v(Math.cos(a) * sp * .6, rnd(.6, 1.3) * sp, Math.sin(a) * sp * .6);
      G.drop(tmp.copy(pos).add(v(rnd(-.08, .08), rnd(.06), rnd(-.08, .08))), d, rnd(.018, .058) * (o.size || 1) * (off ? 1.7 : 1), off ? FLUFF[i % 3] : G.color(o.tint), off ? 'fluff' : 'blood');
    }
  };
  G.tear = (pos, dir) => G.drop(pos, v(dir * rnd(.5, 1.3), rnd(1, 1.9), rnd(-.2, .7)), rnd(.022, .04), '#a9e2ff', 'tear');
  G.confetti = (pos, n) => { for (let i = 0; i < n; i++) G.drop(pos, v(rnd(-2.4, 2.4), rnd(3, 6.5), rnd(-2.4, 2.4)), rnd(.03, .055), ['#ffd23f', '#ff6b9a', '#58c7ff', '#8be04e', '#fff'][i % 5], 'fluff'); };
  G.gibs = (pos, n, o = {}) => {
    for (let i = 0; i < n; i++) { if (C.length >= CH) C.shift(); const off = G.style === 'off'; const r = Math.random();
      C.push({ p: pos.clone(), v: (o.dir ? o.dir.clone().multiplyScalar(rnd(1, 3)) : v()).add(v(rnd(-1.6, 1.6), rnd(1.4, 3.6), rnd(-1.6, 1.6)).multiplyScalar(o.speed || 1)), r: v(rnd(6), rnd(6), rnd(6)), w: v(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), s: rnd(.045, .1) * (o.size || 1), c: off ? FLUFF[i % 3] : r < .5 ? '#b3202e' : r < .75 ? '#e08a8f' : r < .88 ? '#efe2c6' : G.color(o.tint), life: rnd(5, 9), rest: false }); }
  };
  G.clear = () => { D.length = C.length = 0; };
  G.update = dt => {
    for (let i = D.length - 1; i >= 0; i--) {
      const d = D[i]; d.life -= dt; const f = d.kind === 'fluff'; d.v.y -= (f ? 5 : 11) * dt; if (f) d.v.multiplyScalar(1 - 1.6 * dt); d.p.addScaledVector(d.v, dt);
      let dead = d.life < 0;
      if (d.v.y < 0 && d.kind === 'blood' && d.p.y < H + .25 && G.hit && G.hit(d.p.x, d.p.y, d.p.z, d.s, d.c)) dead = true;
      if (d.p.y < .01) { dead = true; if (d.kind === 'blood') { const h = Math.hypot(d.v.x, d.v.z); G.stain(d.p.x, d.p.z, d.s * rnd(9, 15), d.c, Math.atan2(d.v.z, d.v.x), 1 + Math.min(1.7, h * .32)); if (Math.random() < .06) Sound.splat(.3); } }
      if (dead) D.splice(i, 1);
    }
    D.forEach((d, i) => { const sp = d.v.length(); q.setFromUnitVectors(up, tmp.copy(d.v).multiplyScalar(1 / (sp || 1))); const st = d.kind === 'fluff' ? 1 : 1 + Math.min(1.6, sp * .16); m4.compose(d.p, q, sc.set(d.s, d.s * st, d.s)); drops.setMatrixAt(i, m4); drops.setColorAt(i, col.set(d.c)); });
    drops.count = D.length; drops.instanceMatrix.needsUpdate = true; if (drops.instanceColor) drops.instanceColor.needsUpdate = true;
    for (let i = C.length - 1; i >= 0; i--) {
      const c = C[i]; c.life -= dt; if (c.life < 0) { C.splice(i, 1); continue; } if (c.rest) continue;
      c.v.y -= 12 * dt; c.p.addScaledVector(c.v, dt); c.r.addScaledVector(c.w, dt);
      if (c.p.y < c.s * .7) { c.p.y = c.s * .7; if (G.style !== 'off') G.stain(c.p.x, c.p.z, c.s * 5, G.color()); if (Math.abs(c.v.y) < 1.1) c.rest = true; c.v.set(c.v.x * .5, -c.v.y * .32, c.v.z * .5); c.w.multiplyScalar(.5); }
    }
    C.forEach((c, i) => { q.setFromEuler(e.set(c.r.x, c.r.y, c.r.z)); const s = c.s * Math.min(1, c.life); m4.compose(c.p, q, sc.set(s, s, s)); chunks.setMatrixAt(i, m4); chunks.setColorAt(i, col.set(c.c)); });
    chunks.count = C.length; chunks.instanceMatrix.needsUpdate = true; if (chunks.instanceColor) chunks.instanceColor.needsUpdate = true;
    if (dirty && ++frame % 2 === 0) { stains.needsUpdate = true; dirty = false; }
  };

  /* ---------- a bendy tube you can re-aim every frame ---------- */
  const a = v(), b = v(), t = v(), n1 = v(), n2 = v(), ref = v();
  class Noodle extends T.Mesh {
    constructor(mat, r0, r1 = r0, seg = 7, rad = 7) {
      const g = new T.BufferGeometry(), N = (seg + 1) * (rad + 1); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N * 3), 3));
      const ix = []; for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const k = i * (rad + 1) + j; ix.push(k, k + 1, k + rad + 1, k + 1, k + rad + 2, k + rad + 1); } g.setIndex(ix);
      super(g, mat); Object.assign(this, { r0, r1, seg, rad }); this.frustumCulled = false; this.castShadow = true;
    }
    aim(p0, p1, p2, thin = 1) {
      const P = this.geometry.attributes.position, Nn = this.geometry.attributes.normal; let k = 0;
      for (let i = 0; i <= this.seg; i++) {
        const s = i / this.seg, u = 1 - s; a.copy(p0).multiplyScalar(u * u).addScaledVector(p1, 2 * u * s).addScaledVector(p2, s * s);
        t.copy(p1).sub(p0).multiplyScalar(u).addScaledVector(b.copy(p2).sub(p1), s).normalize(); ref.set(0, 1, 0); if (Math.abs(t.y) > .92) ref.set(1, 0, 0);
        n1.crossVectors(t, ref).normalize(); n2.crossVectors(t, n1); const mid = thin < 1 ? 1 - (1 - thin) * Math.sin(s * Math.PI) : 1, r = (this.r0 + (this.r1 - this.r0) * s) * mid;
        for (let j = 0; j <= this.rad; j++) { const an = j / this.rad * 6.2832, c = Math.cos(an), d = Math.sin(an), nx = n1.x * c + n2.x * d, ny = n1.y * c + n2.y * d, nz = n1.z * c + n2.z * d; P.setXYZ(k, a.x + nx * r, a.y + ny * r, a.z + nz * r); Nn.setXYZ(k++, nx, ny, nz); }
      }
      P.needsUpdate = Nn.needsUpdate = true;
    }
  }
  G.Noodle = Noodle;

  /* ---------- the inside of somebody ---------- */
  let meatTex = {}, mats = {};
  function meat() {
    const k = G.style === 'off' ? 'off' : 'red'; if (meatTex[k]) return meatTex[k];
    const c = canvas(256, 128), g = c.getContext('2d');
    if (k === 'off') { g.fillStyle = '#fff3ea'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 240; i++) { g.fillStyle = ['#fff', '#ffe0ea', '#f3e2d6'][i % 3]; g.beginPath(); g.arc(rnd(256), rnd(128), rnd(4, 13), 0, 7); g.fill(); } }
    else {
      const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#c4202f'); gr.addColorStop(.55, '#9d1020'); gr.addColorStop(1, '#4d0410'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 170; i++) { g.strokeStyle = ['rgba(226,92,98,.55)', 'rgba(90,4,16,.5)', 'rgba(246,205,184,.42)'][i % 3]; g.lineWidth = rnd(1, 3.4); const x = rnd(256), y = rnd(22, 128); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd(-9, 9), y + rnd(6, 16), x + rnd(-14, 14), y + rnd(14, 34)); g.stroke(); }
      g.fillStyle = '#f7deb4'; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= 256; x += 8) g.lineTo(x, 19 + Math.sin(x * .098) * 4 + rnd(-3, 3)); g.lineTo(256, 0); g.fill();
      for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? 'rgba(255,246,214,.8)' : 'rgba(222,160,110,.45)'; g.beginPath(); g.arc(rnd(256), rnd(2, 17), rnd(2, 5), 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,190,180,.6)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, 25 + Math.sin(x * .098) * 4); g.stroke();
      for (let i = 0; i < 7; i++) { const x = rnd(256), y = rnd(45, 100), r = rnd(4, 8); g.fillStyle = '#3d0410'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#e58f8f'; g.lineWidth = 2.5; g.stroke(); }
    }
    const tx = new T.CanvasTexture(c); tx.wrapS = T.RepeatWrapping; tx.colorSpace = T.SRGBColorSpace; return meatTex[k] = tx;
  }
  G.mat = (name, o) => mats[name] ||= new T.MeshStandardMaterial(o);
  G.wet = () => G.mat('wet' + (G.style === 'off'), { map: meat(), roughness: .17, side: T.DoubleSide, envMapIntensity: 1.2 });
  G.bone = () => G.mat('bone', { color: '#f3e8cd', roughness: .45 });
  G.gut = () => G.style === 'off' ? G.mat('gutoff', { color: '#ffd7e2', roughness: .9 }) : G.mat('gut', { color: '#d9717a', roughness: .14, envMapIntensity: 1.3 });
  G.sinew = () => G.style === 'off' ? G.mat('sinoff', { color: '#ffffff', roughness: .9 }) : G.mat('sinew', { color: '#f3cdbd', roughness: .22 });
  G.vein = () => G.style === 'off' ? G.sinew() : G.mat('vein', { color: '#a01424', roughness: .15 });

  /* run: {ax,az,dx,dz,nx,nz,len} : start, direction, outward normal, in the block's own space */
  G.wound = (run, skin, inset, full) => {
    const g = new T.Group(), L = run.len, nu = Math.max(8, Math.round(L * 13)), nv = 7, pos = [], uv = [], ix = [], seed = rnd(99);
    const at = (u, o, y) => [run.ax + run.dx * u + run.nx * (o - inset), y, run.az + run.dz * u + run.nz * (o - inset)];
    const n = (x, y) => Math.sin(x * 9.1 + seed) * Math.sin(y * 7.3 + seed * 2) + .5 * Math.sin(x * 23 + y * 5 + seed);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu * (L - .09) + .045, w = j / nv, o = Math.pow(w, .62) * inset * .97 + n(u, w * 2) * inset * .16 * Math.sin(w * 3.1); pos.push(...at(u, o, (H - .02) * (1 - w) + .02)); uv.push(u * .8 + seed, 1 - w); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const k = i * (nv + 1) + j; ix.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
    const m = new T.Mesh(geo, G.wet()); m.castShadow = m.receiveShadow = true; g.add(m);
    /* ragged skin along the rim */
    const fp = [], fx = [], teeth = Math.round(L * 11); for (let i = 0; i <= teeth; i++) { const u = .03 + i / teeth * (L - .06), out = i % 2 ? rnd(.3, .75) * inset : rnd(.02, .14) * inset; fp.push(...at(u, -.035, H + .004), ...at(u, out, H - .012 - out * .35)); if (i < teeth) { const k = i * 2; fx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setIndex(fx); fg.computeVertexNormals(); const fm = new T.Mesh(fg, new T.MeshStandardMaterial({ color: skin, roughness: .4, side: T.DoubleSide })); g.add(fm);
    if (inset > .1) {
      const bones = L > 1.5 ? Math.round(L) : 1;
      for (let i = 0; i < bones; i++) {
        const u = L * (i + .5) / bones + rnd(-.1, .1), len = inset + rnd(.05, .12), r = rnd(.062, .08), o = new T.Group();
        const s = new T.Mesh(new T.CylinderGeometry(r, r * 1.12, len, 10), G.bone()); s.position.y = len / 2; const mw = new T.Mesh(new T.CircleGeometry(r * .62, 10).rotateX(-Math.PI / 2), G.mat('marrow', { color: '#7a0d1a', roughness: .2 })); mw.position.y = len + .003; o.add(s, mw);
        for (let k = 0; k < 4; k++) { const c = new T.Mesh(new T.ConeGeometry(.02, rnd(.05, .1), 4), G.bone()); const an = k * 1.57 + rnd(.6); c.position.set(Math.cos(an) * r * .82, len + .02, Math.sin(an) * r * .82); o.add(c); }
        o.position.set(...at(u, -.02, H * rnd(.5, .62))); o.quaternion.setFromUnitVectors(up, v(run.nx, .55, run.nz).normalize()); o.traverse(z => { z.castShadow = true; }); g.add(o);
      }
      if (full) {
        for (let i = 0; i < Math.round(3 * L); i++) { const u = rnd(.15, L - .15), y = rnd(.2, H - .1), p = [v(...at(u, inset * .5, y)), v(...at(u + rnd(-.08, .08), inset + rnd(.03, .1), y - .06)), v(...at(u + rnd(-.12, .12), inset + rnd(0, .1), rnd(.03, .1)))]; g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 8, rnd(.008, .018), 5), i % 2 ? G.sinew() : G.vein())); }
        if (Math.random() < .6) { const u0 = rnd(.25, L - .3), p = []; for (let i = 0; i < 9; i++) p.push(v(...at(u0 + Math.sin(i * 1.7) * .13, inset * .6 + (i < 2 ? 0 : .06 + i * .012 + Math.cos(i * 1.7) * .05), Math.max(.05, .34 - i * .055)))); const gm = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 40, .042, 7), G.gut()); gm.castShadow = true; g.add(gm); g.userData.gut = gm; }
      }
    }
    return g;
  };
  /* sewn shut: pink ridge and black thread */
  G.scar = (run, skin) => {
    const g = new T.Group(), rot = Math.atan2(-run.dz, run.dx), cx = run.ax + run.dx * run.len / 2, cz = run.az + run.dz * run.len / 2;
    const ridge = new T.Mesh(new T.CapsuleGeometry(.03, run.len - .14, 4, 8).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ color: new T.Color(skin).lerp(new T.Color('#c4404f'), .6), roughness: .35 })); ridge.scale.y = .6; ridge.position.set(cx, H + .002, cz); ridge.rotation.y = rot; g.add(ridge);
    const th = G.mat('thread', { color: '#241018', roughness: .8 }), n = Math.max(3, Math.round(run.len * 5));
    for (let i = 0; i < n; i++) { const u = (i + .5) / n * (run.len - .12) + .06, s = new T.Mesh(new T.CapsuleGeometry(.013, .17, 3, 6).rotateX(Math.PI / 2), th); s.position.set(run.ax + run.dx * u, H + .024, run.az + run.dz * u); s.rotation.y = rot + rnd(-.35, .35); g.add(s); }
    return g;
  };

  /* ---------- sinew stretched between two halves, snapping one by one ---------- */
  G.Strands = class {
    constructor(scene, ends, n) { // ends(i) -> [Vector3, Vector3] in world space
      this.scene = scene; this.list = [];
      for (let i = 0; i < n; i++) { const thick = i % 5 === 0, m = i % 3 === 0 ? G.vein() : i % 5 === 0 ? G.gut() : G.sinew(), k = new Noodle(m, thick ? .04 : rnd(.011, .024), undefined, 7, 5), k2 = new Noodle(m, k.r0, k.r0 * .4, 5, 5); k2.visible = false; scene.add(k, k2); this.list.push({ k, k2, i, at: rnd(.22, 1.15), gone: 0, sag: rnd(.02, .12), wob: rnd(6) }); }
      this.ends = ends;
    }
    update(dt, dist, onSnap) {
      const mid = v();
      for (const s of this.list) {
        if (s.gone > 1) continue; const [A, B] = this.ends(s.i, this.list.length); mid.addVectors(A, B).multiplyScalar(.5); mid.y -= Math.max(0, s.sag * (1 - dist)); mid.x += Math.sin(performance.now() * .03 + s.wob) * .012 * dist;
        if (!s.gone && dist > s.at) { s.gone = .001; onSnap && onSnap(mid); }
        if (!s.gone) s.k.aim(A, mid, B, Math.max(.25, 1 - dist * .75));
        else { s.gone += dt * 2.4; const l = Math.max(.05, .5 - s.gone * .42), a2 = v().lerpVectors(A, B, l), b2 = v().lerpVectors(B, A, l); const w = Math.sin(s.gone * 26) * .1 * (1 - s.gone); a2.y += w - s.gone * .15; b2.y -= w + s.gone * .15; s.k2.visible = true; s.k.r1 = s.k.r0 * .4; s.k.aim(A, v().lerpVectors(A, a2, .5), a2); s.k2.aim(B, v().lerpVectors(B, b2, .5), b2); if (s.gone > 1) s.k.visible = s.k2.visible = false; }
      }
    }
    dispose() { for (const s of this.list) { this.scene.remove(s.k, s.k2); s.k.geometry.dispose(); s.k2.geometry.dispose(); } this.list = []; }
  };
  return G;
})();
