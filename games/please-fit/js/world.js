/* The room: camera, light, table, tin, tools and the grinder. */
window.World = (function () {
  const T = THREE, PI = Math.PI, H = Gore.H, rnd = Gore.rnd, v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t;
  const W = { eyeTarget: v(0, 2, 3), pointer: v(), shake: 0, still: false };
  const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .5, ...o });
  const mesh = (g, m, x = 0, y = 0, z = 0, sh = true) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = sh; return q; };
  const FLAT = -PI / 2;

  const THEMES = [
    { bg: '#e9a9a4', sky: '#fff3ea', ground: '#d98f8c', amb: .95, key: 1.9, keyC: '#ffedd6', metal: '#c9d3d6', rim: .28, table: 'gingham', a: '#f6d3cb', b: '#d8655f' },
    { bg: '#7fb3ac', sky: '#eefcff', ground: '#6b9b95', amb: .8, key: 1.6, keyC: '#fffaf0', metal: '#d8c08f', rim: .3, table: 'tile', a: '#93cdbf', b: '#5fa698' },
    { bg: '#23606b', sky: '#dff8ff', ground: '#1c4e57', amb: .8, key: 2.3, keyC: '#f0fbff', metal: '#dfe7ea', rim: .18, table: 'drape', a: '#3a8a94', b: '#2f7680' },
    { bg: '#33222b', sky: '#d9c3ff', ground: '#4a2e2a', amb: .75, key: 2.3, keyC: '#ffd9a0', metal: '#a58a72', rim: .5, table: 'plank', a: '#7a5341', b: '#5d3c30' },
    { bg: '#3a0d10', sky: '#ffb199', ground: '#701c12', amb: 1.05, key: 2.4, keyC: '#ffc79a', metal: '#6f6a70', rim: .35, table: 'iron', a: '#4a3238', b: '#ff5a1f' },
    { bg: '#9fc6d8', sky: '#f2fbff', ground: '#86aebf', amb: .72, key: 1.25, keyC: '#eaf7ff', metal: '#e6eef2', rim: .2, table: 'frost', a: '#8fb9cc', b: '#8fb6c8' },
    { bg: '#4a1420', sky: '#ffd9c0', ground: '#5b1a26', amb: .85, key: 2.2, keyC: '#ffdfae', metal: '#d8b768', rim: .24, table: 'cloth', a: '#8a2436', b: '#7a1626' }
  ];
  W.THEMES = THEMES;

  W.init = canvas => {
    const r = W.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const s = W.scene = new T.Scene(); W.cam = new T.PerspectiveCamera(32, 1, .1, 90); W.probe = W.cam.clone();
    W.hemi = new T.HemisphereLight('#fff', '#888', 1.4); s.add(W.hemi); const k = W.key = new T.DirectionalLight('#fff', 2.3); k.position.set(-4.5, 11, -3.5); k.castShadow = true; k.shadow.mapSize.set(1536, 1536); Object.assign(k.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 26 }); k.shadow.bias = -.0006; k.shadow.normalBias = .025; k.shadow.radius = 5; s.add(k);
    W.torch = new T.PointLight('#ffdca8', 0, 7.5, 1.4); W.torch.position.set(0, 2.6, 0); s.add(W.torch);
    /* soft studio reflections so wet things look wet */
    const e = new T.Scene(); e.background = new T.Color('#8f8a90'); const box = (c, i, x, y, z, w, h, d) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); q.position.set(x, y, z); e.add(q); }; box('#fff', 7, -3, 8, -3, 5, .2, 3); box('#ffe9d2', 3, 7, 3, 1, .2, 4, 5); box('#cfe6ff', 2.4, -7, 2, 3, .2, 4, 4); box('#5a4048', 1, 0, -5, 0, 20, .2, 20);
    const pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(e, .03).texture; pm.dispose();
    W.table = mesh(new T.PlaneGeometry(64, 64).rotateX(FLAT), M('#fff', { roughness: .72 })); W.table.castShadow = false; s.add(W.table);
    Gore.init(s); W.look = { t: v(), d: 14, a: .5, y: 0 }; W.goal = { t: v(), d: 14, a: .5, y: 0 }; W.camK = 4; W.resize();
  };
  W.resize = () => { const w = innerWidth, h = innerHeight; W.w = w; W.h = h; W.r.setSize(w, h, false); W.cam.aspect = W.probe.aspect = w / h; W.cam.updateProjectionMatrix(); W.probe.updateProjectionMatrix(); };

  const place = (cam, L) => { cam.position.set(L.t.x + Math.sin(L.y) * Math.sin(L.a) * L.d, L.t.y + Math.cos(L.a) * L.d, L.t.z + Math.cos(L.y) * Math.sin(L.a) * L.d); cam.lookAt(L.t); };
  /* find the shot that keeps a patch of table inside the clear part of the screen */
  W.shot = (x0, z0, x1, z1, pad, tilt = .5, yaw = 0, hgt = .5) => {
    const L = { t: v((x0 + x1) / 2, 0, (z0 + z1) / 2), d: 12, a: tilt, y: yaw }, l = -1 + 2 * pad.l / W.w, r = 1 - 2 * pad.r / W.w, b = -1 + 2 * pad.b / W.h, t = 1 - 2 * pad.t / W.h, tan = Math.tan(W.cam.fov * PI / 360), p = v();
    for (let i = 0; i < 26; i++) { place(W.probe, L); W.probe.updateMatrixWorld(); let a = 9, c = -9, e = 9, f = -9; for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [0, hgt]) { p.set(x, y, z).project(W.probe); a = Math.min(a, p.x); c = Math.max(c, p.x); e = Math.min(e, p.y); f = Math.max(f, p.y); }
      const s = Math.max((c - a) / (r - l), (f - e) / (t - b)); L.t.x += ((a + c) / 2 - (l + r) / 2) * L.d * tan * W.cam.aspect * .8; L.t.z -= ((e + f) / 2 - (b + t) / 2) * L.d * tan / Math.cos(tilt) * .8; L.d *= Math.pow(s, .8); }
    return L;
  };
  W.go = (L, k = 4, snap) => { W.goal = L; W.camK = k; if (snap) W.look = { t: L.t.clone(), d: L.d, a: L.a, y: L.y }; };
  W.kick = x => { if (!W.still) W.shake = Math.min(1, W.shake + x); };

  W.update = dt => {
    const k = 1 - Math.exp(-dt * W.camK), L = W.look, G = W.goal; L.t.lerp(G.t, k); L.d = lerp(L.d, G.d, k); L.a = lerp(L.a, G.a, k); L.y = lerp(L.y, G.y, k); place(W.cam, L);
    if (W.shake > .002) { const s = W.shake * W.shake * .5 * Math.min(1, L.d / 9); W.cam.position.x += rnd(-s, s); W.cam.position.y += rnd(-s, s); W.cam.rotation.z += rnd(-s, s) * .06; W.shake *= Math.exp(-dt * 6); }
    const th = W.theme || THEMES[0], n = W.night ? 1 : 0; W.nightK = lerp(W.nightK || 0, n, 1 - Math.exp(-dt * 2.5)); let q = 1 - W.nightK * .93; if (th.table === 'plank' && !W.still) q *= .94 + .06 * Math.sin(performance.now() * .004) * Math.sin(performance.now() * .0173);
    W.hemi.intensity = th.amb * q; W.key.intensity = th.key * q; W.torch.intensity = W.nightK * 30; W.torch.position.x = lerp(W.torch.position.x, W.pointer.x, .15); W.torch.position.z = lerp(W.torch.position.z, W.pointer.z + .5, .15); W.scene.background.copy(W.bg).multiplyScalar(1 - W.nightK * .9); if (W.scene.fog) { W.scene.fog.color.copy(W.scene.background); W.scene.fog.near = L.d * 1.5; W.scene.fog.far = L.d * 3.4; }
    const ei = 1 - W.nightK * .88; if (W.envI !== ei) { W.envI = ei; W.scene.traverse(o => { if (o.material && o.material.isMeshStandardMaterial) { o.material.userData.e ??= o.material.envMapIntensity; o.material.envMapIntensity = o.material.userData.e * ei; } }); }
    if (W.grinder) W.grinder.tick(dt);
  };
  W.render = () => W.r.render(W.scene, W.cam);
  W.toScreen = p => { const q = p.clone().project(W.cam); return [(q.x + 1) / 2 * W.w, (1 - q.y) / 2 * W.h]; };
  const ray = new T.Raycaster(), pl = new T.Plane(v(0, 1, 0), 0), nd = new T.Vector2();
  W.pick = (x, y, h = .3) => { nd.set(x / W.w * 2 - 1, 1 - y / W.h * 2); ray.setFromCamera(nd, W.cam); pl.constant = -h; const p = v(); return ray.ray.intersectPlane(pl, p) || p; };

  /* ---------- looks ---------- */
  function tableTex(th) {
    const N = 512, c = Gore.canvas(N), g = c.getContext('2d'); let rep = 12; g.fillStyle = th.a; g.fillRect(0, 0, N, N);
    const speck = (n, col, r) => { for (let i = 0; i < n; i++) { g.fillStyle = col; g.beginPath(); g.arc(rnd(N), rnd(N), rnd(r), 0, 7); g.fill(); } };
    if (th.table === 'gingham') { rep = 16; g.fillStyle = th.b; g.globalAlpha = .42; for (let i = 0; i < 2; i++) { g.fillRect(i * 256, 0, 128, N); g.fillRect(0, i * 256, N, 128); } g.globalAlpha = .1; g.strokeStyle = '#7a2b2b'; g.lineWidth = 1; for (let i = 0; i < N; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, N); g.moveTo(0, i); g.lineTo(N, i); g.stroke(); } g.globalAlpha = 1; }
    if (th.table === 'tile') { rep = 11; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? th.a : '#b4ddd2'; g.fillRect(i * 256, j * 256, 256, 256); g.strokeStyle = th.b; g.lineWidth = 9; g.strokeRect(i * 256, j * 256, 256, 256); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4; g.strokeRect(i * 256 + 10, j * 256 + 10, 236, 236); } speck(60, 'rgba(90,60,40,.08)', 10); }
    if (th.table === 'drape') { rep = 9; for (let i = 0; i < 26; i++) { const x = rnd(N), gr = g.createLinearGradient(x, 0, x + 60, 0); gr.addColorStop(0, 'rgba(0,30,40,0)'); gr.addColorStop(.5, i % 2 ? 'rgba(0,30,40,.12)' : 'rgba(210,255,255,.1)'); gr.addColorStop(1, 'rgba(0,30,40,0)'); g.fillStyle = gr; g.fillRect(x, 0, 60, N); } g.strokeStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < N; i += 5) { g.beginPath(); g.moveTo(0, i); g.lineTo(N, i); g.stroke(); } }
    if (th.table === 'plank') { rep = 9; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? th.a : '#6c4838'; g.fillRect(0, i * 128, N, 128); for (let j = 0; j < 26; j++) { g.strokeStyle = `rgba(40,16,10,${rnd(.08, .25)})`; g.lineWidth = rnd(1, 3); const y = i * 128 + rnd(128); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + rnd(-8, 8), 340, y + rnd(-8, 8), N, y); g.stroke(); } g.fillStyle = '#2c1713'; g.fillRect(0, i * 128, N, 5); } }
    if (th.table === 'iron') { rep = 7; speck(500, 'rgba(0,0,0,.16)', 9); speck(300, 'rgba(255,190,150,.05)', 7); for (let i = 0; i < 5; i++) { let x = rnd(N), y = rnd(N); g.shadowColor = '#ff7a2a'; g.shadowBlur = 14; g.strokeStyle = th.b; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) g.lineTo(x += rnd(-55, 55), y += rnd(-55, 55)); g.stroke(); g.shadowBlur = 0; } }
    if (th.table === 'frost') { rep = 8; for (let i = 0; i < 40; i++) { const x = rnd(N), y = rnd(N), r = rnd(40, 120), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 3 ? 'rgba(255,255,255,.17)' : 'rgba(60,115,145,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.save(); g.translate(ox, oy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); } } speck(220, 'rgba(255,255,255,.45)', 2.5); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; for (let i = 0; i < 9; i++) { let x = rnd(N), y = rnd(N); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) g.lineTo(x += rnd(-40, 40), y += rnd(-40, 40)); g.stroke(); } }
    if (th.table === 'cloth') { rep = 12; g.strokeStyle = 'rgba(255,205,140,.2)'; g.lineWidth = 3; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 128 + 64, Y = y * 128 + 64; g.beginPath(); g.moveTo(X, Y - 60); g.lineTo(X + 60, Y); g.lineTo(X, Y + 60); g.lineTo(X - 60, Y); g.closePath(); g.stroke(); g.beginPath(); g.arc(X, Y, 15, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(40,0,10,.1)'; g.lineWidth = 1; for (let i = 0; i < N; i += 4) { g.beginPath(); g.moveTo(0, i); g.lineTo(N, i); g.stroke(); } }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  W.setTheme = i => { const th = W.theme = THEMES[i % THEMES.length]; if (W.table.material.map) W.table.material.map.dispose(); W.table.material.map = tableTex(th); W.table.material.needsUpdate = true; W.bg = new T.Color(th.bg); W.scene.background = W.bg.clone(); W.scene.fog = new T.Fog(th.bg, 20, 44); W.hemi.color.set(th.sky); W.hemi.groundColor.set(th.ground); W.key.color.set(th.keyC); W.envI = null; };

  const rr = (x, y, w, h, r, P = new T.Shape()) => { P.moveTo(x + r, y); P.lineTo(x + w - r, y); P.quadraticCurveTo(x + w, y, x + w, y + r); P.lineTo(x + w, y + h - r); P.quadraticCurveTo(x + w, y + h, x + w - r, y + h); P.lineTo(x + r, y + h); P.quadraticCurveTo(x, y + h, x, y + h - r); P.lineTo(x, y + r); P.quadraticCurveTo(x, y, x + r, y); return P; };
  W.buildTin = (board, bx, bz) => {
    if (W.tin) { W.scene.remove(W.tin); W.tin.traverse(o => o.geometry && o.geometry.dispose()); } const g = W.tin = new T.Group(), { w, h, holes } = board, th = W.theme; W.bx = bx; W.bz = bz;
    const s = rr(-.42, -h - .42, w + .84, h + .84, .4); s.holes.push(rr(-.03, -h - .03, w + .06, h + .06, .14, new T.Path())); const m = M(th.metal, { metalness: .75, roughness: th.rim, envMapIntensity: 1 });
    const fr = mesh(new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelThickness: .07, bevelSize: .06, bevelSegments: 4, curveSegments: 8 }).rotateX(FLAT).translate(bx, .07, bz), m); g.add(fr);
    const top = new T.Mesh(Gore.worldUV(new T.ShapeGeometry(s).rotateX(FLAT).translate(bx, .443, bz)), Gore.stainMat); g.add(top);
    const c = Gore.canvas(w * 64, h * 64), k = c.getContext('2d'); k.fillStyle = '#cfae86'; k.fillRect(0, 0, w * 64, h * 64); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { k.fillStyle = (x + y) % 2 ? '#dcc09a' : '#ead4b2'; k.beginPath(); k.roundRect(x * 64 + 3, y * 64 + 3, 58, 58, 9); k.fill(); } for (let i = 0; i < 14; i++) { k.fillStyle = `rgba(128,62,30,${rnd(.04, .13)})`; k.beginPath(); k.arc(rnd(w * 64), rnd(h * 64), rnd(3, 14), 0, 7); k.fill(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const fl = mesh(new T.PlaneGeometry(w + .1, h + .1).rotateX(FLAT), M('#fff', { map: t, roughness: .8 }), bx + w / 2, .02, bz + h / 2); fl.castShadow = false; g.add(fl);
    const so = new T.Mesh(Gore.worldUV(new T.PlaneGeometry(w + .06, h + .06).rotateX(FLAT).translate(bx + w / 2, .027, bz + h / 2)), Gore.stainMat); so.receiveShadow = true; g.add(so);
    for (const q of holes) { const [x, y] = q.split(',').map(Number), b = mesh(new T.ExtrudeGeometry(rr(-.46, -.46, .92, .92, .16), { depth: .36, bevelEnabled: true, bevelThickness: .08, bevelSize: .02, bevelSegments: 3 }).rotateX(FLAT), m, bx + x + .5, .03, bz + y + .5); g.add(b); for (const [a, d] of [[-.28, -.28], [.28, -.28], [-.28, .28], [.28, .28]]) g.add(mesh(new T.SphereGeometry(.05, 10, 6), m, bx + x + .5 + a, .48, bz + y + .5 + d)); }
    for (const [x, y] of [[-.2, -.2], [w + .2, -.2], [-.2, h + .2], [w + .2, h + .2]]) g.add(mesh(new T.SphereGeometry(.075, 12, 8), m, bx + x, .43, bz + y));
    /* where a hinted piece belongs */
    W.ghost = new T.Group(); g.add(W.ghost); W.scene.add(g); W.envI = null;
  };
  W.showGhost = (cells, color) => { W.ghost.clear(); if (cells) for (const [x, y] of cells) { const q = new T.Mesh(new T.PlaneGeometry(.86, .86).rotateX(FLAT), new T.MeshBasicMaterial({ color, transparent: true, opacity: .55, depthWrite: false })); q.position.set(W.bx + x + .5, .05, W.bz + y + .5); W.ghost.add(q); } };

  /* ---------- tools. x runs along the cut, y is up, the edge sits at y = 0 ---------- */
  const steel = () => M('#e6edf0', { metalness: .45, roughness: .22 }), wood = () => M('#8c5230', { roughness: .6 });
  const smear = (w, h) => { const c = Gore.canvas(256, 64), g = c.getContext('2d'); if (Gore.style !== 'off') for (let i = 0; i < 26; i++) Gore.drawSplat(g, rnd(256), 64 - rnd(26), rnd(16, 46), Gore.color('#c1121f'), undefined, rnd(1, 2)); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .15, side: T.DoubleSide, opacity: 0, depthWrite: false }); return m; };
  const TOOLS = {
    saw() { const g = new T.Group(), s = new T.Shape(), L = 2.5; s.moveTo(-L / 2, .44); for (let i = 0; i < 25; i++) { s.lineTo(-L / 2 + i * .1, 0 + (i / 25) * .0); s.lineTo(-L / 2 + i * .1 + .06, .085); } s.lineTo(L / 2, 0); s.lineTo(L / 2, .56); s.closePath(); g.add(mesh(new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }).translate(0, 0, -.015), steel())); g.add(mesh(new T.CapsuleGeometry(.075, .5, 6, 12), wood(), L / 2 + .3, .35, 0), mesh(new T.TorusGeometry(.21, .065, 10, 20), wood(), L / 2 + .16, .36, 0)); g.smear = smear(); for (const z of [-.02, .02]) { const q = new T.Mesh(new T.PlaneGeometry(L, .4), g.smear); q.position.set(0, .2, z); g.add(q); } return g; },
    cleaver() { const g = new T.Group(), s = rr(-.62, 0, 1.24, .74, .07); const h = new T.Path(); h.absarc(-.45, .58, .07, 0, 7); s.holes.push(h); g.add(mesh(new T.ExtrudeGeometry(s, { depth: .045, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }).translate(0, .015, -.022), steel())); const w = mesh(new T.CapsuleGeometry(.075, .62, 6, 12).rotateZ(PI / 2), wood(), 1.02, .58, 0); g.add(w); for (const x of [.86, 1.02, 1.18]) g.add(mesh(new T.CylinderGeometry(.025, .025, .17, 8).rotateX(PI / 2), steel(), x, .58, 0)); g.smear = smear(); for (const z of [-.045, .045]) { const q = new T.Mesh(new T.PlaneGeometry(1.2, .6), g.smear); q.position.set(0, .31, z); g.add(q); } return g; },
    chainsaw() { const g = new T.Group(), bar = rr(-2.45, .02, 3.15, .36, .17); g.add(mesh(new T.ExtrudeGeometry(bar, { depth: .06, bevelEnabled: false }).translate(0, 0, -.03), steel())); const ch = g.chain = []; const dark = M('#3a3a40', { metalness: .6, roughness: .4 }); for (let i = 0; i < 66; i++) { const q = mesh(new T.BoxGeometry(.06, .05, .09), dark); g.add(q); ch.push(q); } const red = M('#e8451e', { roughness: .32 }); g.add(mesh(new T.ExtrudeGeometry(rr(.62, -.06, .82, .56, .12), { depth: .36, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3 }).translate(0, 0, -.18), red), mesh(new T.TorusGeometry(.24, .05, 8, 20, PI).rotateY(0), M('#26262b'), .92, .5, 0), mesh(new T.CapsuleGeometry(.055, .42, 5, 10).rotateZ(PI / 2 - .3), M('#26262b'), 1.68, .22, 0), mesh(new T.CylinderGeometry(.12, .12, .42, 16).rotateX(PI / 2), M('#f4f1ea'), 1.05, .2, 0)); g.smear = smear(); for (const z of [-.036, .036]) { const q = new T.Mesh(new T.PlaneGeometry(2.9, .34), g.smear); q.position.set(-.9, .2, z); g.add(q); } g.spin = t => ch.forEach((q, i) => { let u = ((i / 66 + t) % 1) * 6.9; const X = 2.95, y0 = .02, y1 = .38; if (u < X) q.position.set(-2.28 + u, y0, 0), q.rotation.z = 0; else if (u < X + .5) { const a = (u - X) / .5 * PI; q.position.set(.67 + Math.sin(a) * .18, .2 - Math.cos(a) * .18, 0); q.rotation.z = a; } else if (u < 2 * X + .5) q.position.set(.67 - (u - X - .5), y1, 0), q.rotation.z = 0; else { const a = (u - 2 * X - .5) / .5 * PI; q.position.set(-2.28 - Math.sin(a) * .18, .2 + Math.cos(a) * .18, 0); q.rotation.z = a; } }); g.spin(0); return g; },
    hands() { const g = new T.Group(); g.hands = [-1, 1].map(s => { const h = new T.Group(), m = M('#ffd84a', { roughness: .28 }); const p = mesh(new T.SphereGeometry(1, 18, 12), m); p.scale.set(.34, .16, .3); h.add(p); for (let i = 0; i < 4; i++) { const f = mesh(new T.CapsuleGeometry(.075, .26, 5, 10).rotateX(PI / 2), m, (i - 1.5) * .165, -.08, -s * .32); f.rotation.x = s * .75; h.add(f); } const th = mesh(new T.CapsuleGeometry(.075, .2, 5, 10).rotateZ(1.1), m, s * .36, -.02, -s * .05); h.add(th); const cuff = mesh(new T.CylinderGeometry(.2, .27, .5, 18).rotateX(PI / 2), m, 0, .06, s * .5); h.add(cuff); h.position.z = s * .5; h.s = s; g.add(h); return h; }); return g; },
    scissors() {
      const g = new T.Group(), red = M('#d8342c', { roughness: .3 }); g.smear = smear(); g.half = [-1, 1].map(k => {
        const h = new T.Group(), s = new T.Shape(); s.moveTo(.16, -.1); s.lineTo(-1.5, k > 0 ? .1 : -.1); s.lineTo(-1.42, k > 0 ? .17 : -.17); s.quadraticCurveTo(-.7, k * .26, .16, k * .17); s.closePath();
        h.add(mesh(new T.ExtrudeGeometry(s, { depth: .035, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }).translate(0, 0, k > 0 ? 0 : -.04), steel()), mesh(new T.CapsuleGeometry(.055, .5, 5, 10).rotateZ(PI / 2 + k * .3), steel(), .42, -k * .12, k * .02)); const r = mesh(new T.TorusGeometry(.2, .062, 10, 22), red, .86, -k * .26, k * .02); r.scale.x = 1.3; h.add(r);
        const q = new T.Mesh(new T.PlaneGeometry(1.3, .22), g.smear); q.position.set(-.72, k * .1, k > 0 ? .055 : -.06); h.add(q); g.add(h); h.k = k; return h;
      }); g.add(mesh(new T.CylinderGeometry(.06, .06, .13, 14).rotateX(PI / 2), steel())); g.open = a => g.half.forEach(h => { h.rotation.z = -h.k * a; }); g.open(.3); return g;
    },
    razor() {
      const g = new T.Group(), s = new T.Shape(); s.moveTo(-.72, 0); s.lineTo(.62, 0); s.lineTo(.8, .16); s.lineTo(.8, .3); s.lineTo(-.6, .36); s.quadraticCurveTo(-.78, .34, -.72, 0); g.add(mesh(new T.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 }).translate(0, 0, -.011), steel())); g.add(mesh(new T.BoxGeometry(1.42, .06, .075), steel(), .02, .35, 0));
      const h = mesh(new T.CapsuleGeometry(.085, 1.15, 6, 12).rotateZ(PI / 2 - .55), M('#f3e6c8', { roughness: .3 }), 1.36, .62, 0); h.scale.z = .75; g.add(h); for (const x of [.86, 1.36, 1.86]) g.add(mesh(new T.CylinderGeometry(.026, .026, .16, 8).rotateX(PI / 2), M('#c9a24a', { metalness: .7, roughness: .3 }), x, .62 + (x - 1.36) * .61, 0)); g.smear = smear(); for (const z of [-.022, .022]) { const q = new T.Mesh(new T.PlaneGeometry(1.4, .3), g.smear); q.position.set(0, .16, z); g.add(q); } return g;
    },
    wire() {
      const g = new T.Group(), w = g.wire = mesh(new T.CylinderGeometry(.014, .014, 1, 6).rotateZ(PI / 2), steel()); g.add(w); g.ends = [-1, 1].map(s => { const h = mesh(new T.CapsuleGeometry(.085, .5, 6, 12).rotateX(PI / 2), wood()); h.s = s; g.add(h); return h; });
      g.smear = smear(); g.pull = x => { w.scale.set(x * 2, 1, 1); g.ends.forEach(h => { h.position.x = h.s * (x + .06); }); }; g.pull(1.2); return g;
    },
    axe() {
      const g = new T.Group(), s = new T.Shape(); s.moveTo(-.5, .3); s.quadraticCurveTo(0, .16, .5, .3); s.quadraticCurveTo(.2, .46, .17, .86); s.lineTo(-.17, .86); s.quadraticCurveTo(-.2, .46, -.5, .3); g.add(mesh(new T.ExtrudeGeometry(s, { depth: .15, bevelEnabled: true, bevelSize: .012, bevelThickness: .02, bevelSegments: 2 }).translate(0, 0, -.075), M('#c22a24', { metalness: .2, roughness: .35 })));
      const e = new T.Shape(); e.moveTo(-.66, .12); e.quadraticCurveTo(0, -.12, .66, .12); e.lineTo(.5, .3); e.quadraticCurveTo(0, .16, -.5, .3); e.closePath(); g.add(mesh(new T.ExtrudeGeometry(e, { depth: .07, bevelEnabled: true, bevelSize: .01, bevelThickness: .035, bevelSegments: 2 }).translate(0, .02, -.035), M('#e9eef2', { metalness: .55, roughness: .22 })));
      g.add(mesh(new T.CapsuleGeometry(.085, 2.3, 6, 12).rotateZ(PI / 2 - .12), wood(), 1.05, .82, 0)); g.smear = smear(); for (const z of [-.105, .105]) { const q = new T.Mesh(new T.PlaneGeometry(1, .5), g.smear); q.position.set(0, .28, z); g.add(q); } return g;
    },
    bonesaw() {
      const g = new T.Group(), d = new T.Group(), s = new T.Shape(), N = 30; for (let i = 0; i < N; i++) { const a = i / N * PI * 2, b = (i + .72) / N * PI * 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * .56, Math.sin(a) * .56); s.lineTo(Math.cos(b) * .65, Math.sin(b) * .65); } s.closePath(); d.add(mesh(new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }).translate(0, 0, -.015), steel())); g.smear = smear(); for (const z of [-.02, .02]) { const q = new T.Mesh(new T.CircleGeometry(.6, 24), g.smear); q.position.z = z; d.add(q); } d.position.y = .62; g.add(d);
      const y = M('#ffc22e', { roughness: .35 }), k = M('#26262b'); g.add(mesh(new T.CylinderGeometry(.2, .24, .46, 18).rotateX(PI / 2), y, 0, .62, -.26), mesh(new T.CylinderGeometry(.09, .09, .1, 12).rotateX(PI / 2), k, 0, .62, .04), mesh(new T.CapsuleGeometry(.12, .85, 6, 12).rotateZ(PI / 2 - .35), y, .62, .92, -.26), mesh(new T.CapsuleGeometry(.09, .3, 6, 12).rotateZ(PI / 2 - .35), k, 1.16, 1.12, -.26)); const c = new T.Shape(); c.absarc(0, 0, .74, .1, PI - .1); c.absarc(0, 0, .6, PI - .1, .1, true); g.add(mesh(new T.ExtrudeGeometry(c, { depth: .1, bevelEnabled: false }).translate(0, .62, -.05), y)); g.spin = t => { d.rotation.z = -t * 9; }; return g;
    },
    guillotine() {
      const g = new T.Group(), b = g.blade = new T.Group(), s = new T.Shape(); s.moveTo(-.5, .2); s.lineTo(.5, 0); s.lineTo(.5, .74); s.lineTo(-.5, .74); s.closePath(); const pl = mesh(new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }).translate(0, 0, -.025), steel()), wt = mesh(new T.BoxGeometry(1, .2, .22), M('#3a3a40', { metalness: .6, roughness: .4 }), 0, .82, 0); g.smear = smear(); b.add(pl, wt); for (const z of [-.03, .03]) { const q = new T.Mesh(new T.PlaneGeometry(1, .5), g.smear); q.position.set(0, .3, z); b.add(q); } g.add(b);
      const posts = [-1, 1].map(k => { const p = mesh(new T.BoxGeometry(.17, 2.9, .26), wood(), k, .75, 0); g.add(p); return p; }), top = mesh(new T.BoxGeometry(1, .2, .32), wood(), 0, 2.24, 0); g.add(top); g.fit = w => { posts.forEach((p, i) => { p.position.x = (i ? 1 : -1) * (w / 2 + .1); }); top.scale.x = w + .5; b.scale.x = w; }; g.fit(1.4); return g;
    },
    needle() { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.018, .004, .6, 8), steel(), 0, .3, 0), mesh(new T.TorusGeometry(.03, .01, 6, 12), steel(), 0, .62, 0)); return g; }
  };
  W.tool = k => { const g = TOOLS[k](); W.scene.add(g); W.envI = null; return g; };
  W.dropTool = g => { W.scene.remove(g); g.traverse(o => o.geometry && o.geometry.dispose()); };

  /* ---------- the grinder ---------- */
  W.makeGrinder = (x, z) => {
    const g = new T.Group(), iron = M('#8d9aa3', { metalness: .8, roughness: .32 }), dark = M('#2b1116', { roughness: .3 });
    const pts = [[.5, .95], [.62, 1.05], [1.2, 1.75], [1.28, 1.8], [1.3, 1.88], [1.22, 1.88], [1.12, 1.76], [.55, 1.06], [.44, .98]].map(p => new T.Vector2(...p)); g.add(mesh(new T.LatheGeometry(pts, 36), Object.assign(iron.clone(), { side: T.DoubleSide })), mesh(new T.CircleGeometry(.5, 24).rotateX(FLAT), dark, 0, .98, 0), mesh(new T.CylinderGeometry(.62, .62, 1.3, 28).rotateX(PI / 2), iron, 0, .62, .1), mesh(new T.CylinderGeometry(.72, .72, .16, 28).rotateX(PI / 2), iron, 0, .62, .78));
    const face = mesh(new T.CircleGeometry(.58, 26), M('#5b636a', { metalness: .7, roughness: .4 }), 0, .62, .865); g.add(face); for (let i = 0; i < 19; i++) { const r = i === 0 ? 0 : i < 7 ? .22 : .43, a = i < 7 ? i * PI / 3 : (i - 7) * PI / 6; g.add(mesh(new T.CircleGeometry(.055, 12), dark, Math.cos(a) * r, .62 + Math.sin(a) * r, .87, false)); }
    g.add(mesh(new T.BoxGeometry(.9, .2, 1.1), iron, 0, .1, 0)); const cr = new T.Group(); cr.position.set(.75, .62, 0); cr.add(mesh(new T.CylinderGeometry(.06, .06, .4, 10).rotateZ(PI / 2), iron, .1), mesh(new T.BoxGeometry(.07, .85, .12), iron, .32, .36, 0), mesh(new T.CapsuleGeometry(.08, .22, 5, 10).rotateZ(PI / 2), M('#b8342b', { roughness: .4 }), .5, .75, 0)); g.add(cr);
    const bl = new T.Group(); bl.position.y = 1.12; for (let i = 0; i < 5; i++) { const a = i * 1.257, b = mesh(new T.ConeGeometry(.09, .46, 4), steel(), Math.cos(a) * .27, 0, Math.sin(a) * .27); b.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); bl.add(b); } bl.add(mesh(new T.ConeGeometry(.14, .3, 8), steel(), 0, .06, 0)); g.add(bl);
    g.position.set(x, 0, z); g.scale.setScalar(.01); W.scene.add(g); W.envI = null; const o = W.grinder = { g, x, z, on: 0, s: .01, want: 1, worms: [], tick(dt) {
      o.s = lerp(o.s, o.want, 1 - Math.exp(-dt * 7)); o.t = (o.t || 0) + dt; o.j = lerp(o.j || 0, o.on ? .011 : 0, 1 - Math.exp(-dt * 8)); const j = Math.sin(o.t * 52) * o.j; g.scale.set(o.s, o.s * (1 + j), o.s); g.position.x = o.x + j; bl.rotation.y += dt * (o.on ? 22 : 1.2); cr.rotation.x += dt * (o.on ? 13 : 0);
      if (o.on && Math.random() < dt * 26) { const r = Math.random() < .3 ? .22 : .43, a = rnd(6.28), p = v(o.x + Math.cos(a) * r, .62 + Math.sin(a) * r, o.z + .9), w = new Gore.Noodle(Math.random() < .5 ? Gore.gut() : Gore.vein(), .05, .045, 6, 6); W.scene.add(w); o.worms.push({ w, p, l: .02, t: 0, f: 0, b: rnd(-.3, .3), y: 0, d: 0 }); }
      for (let i = o.worms.length - 1; i >= 0; i--) { const q = o.worms[i]; q.t += dt; if (q.t < .5) q.l += dt * 1.2; else { q.f += dt * 9; q.y -= q.f * dt; } const y = Math.max(.05 - q.p.y, q.y); const A = v(q.p.x, q.p.y + y, q.p.z + (q.t > .5 ? .08 : 0)), fl = q.t > .5 && y <= .06 - q.p.y; const B = fl ? v(A.x + q.b, .05, A.z + q.l * .8) : v(A.x + q.b * .4, Math.max(.05, A.y - q.l * .75), A.z + q.l * .45); q.w.aim(A, v((A.x + B.x) / 2 + q.b * .4, Math.max(.06, (A.y + B.y) / 2 + .05), A.z + q.l * .5), B); if (fl && !q.d) { q.d = 1; Gore.stain(A.x, A.z + .1, rnd(.4, .8), Gore.color('#c1121f')); } if (q.t > 6) { W.scene.remove(q.w); q.w.geometry.dispose(); o.worms.splice(i, 1); } }
      if (o.want < .02 && o.s < .03) { for (const q of o.worms) W.scene.remove(q.w); W.scene.remove(g); W.grinder = null; }
    } }; return o;
  };
  return W;
})();
