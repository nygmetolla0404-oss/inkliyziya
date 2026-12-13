// 3D-движок «Ключ для каждого» (основа — движок проекта «Ертегі»): миры информатики, герой, Бит, станции-сцены, камера уроков.
(function () {
  const T = THREE, D = window.DATA;
  T.ColorManagement.legacyMode = false;
  const W = (window.W = {});
  let R, scene, cam, root, mode = 'none';
  const ticks = [], labels = [], clicks = [];
  const ray = new T.Raycaster(), mp = new T.Vector2();
  const orbit = { th: 0, ph: 1, dist: 30, tgt: new T.Vector3(), wantTh: 0, wantPh: 1, wantDist: 30, wantTgt: new T.Vector3(), auto: 0, user: 0, minD: 5, maxD: 60, minPh: 0.2, maxPh: 2.9 };
  let panelPx = 0;
  const loader = new T.GLTFLoader(), tex = new T.TextureLoader();
  const MAN = window.MODELS || {};

  const mats = {};
  const M = (c, o = {}) => { const k = c + JSON.stringify(o); return mats[k] || (mats[k] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, metalness: 0, envMapIntensity: 0.35 }, o))); };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, Array.isArray(m) || (typeof m === 'object' && m.isMaterial) ? m : M(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  const grp = (...c) => { const g = new T.Group(); c.forEach((x) => x && g.add(x)); return g; };
  const rnd = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  W.M = M; W.mesh = mesh; W.grp = grp; W.rnd = rnd;
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf); const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, z * 4.3) * 0.15;

  // ───── МОДЕЛЬДЕР ─────
  const cache = {};
  function loadGLB(key) {
    const m = MAN[key]; if (!m) return Promise.resolve(null);
    const id = m.url || m.f;
    if (!cache[id]) cache[id] = new Promise((res) => {
      const fail = (e) => { console.warn('model', key, e); res(null); };
      if (m.url) return loader.load(m.url, res, undefined, fail);
      packed('models/' + m.f).then((b64) => { const bin = atob(b64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); loader.parse(buf.buffer, '', res, fail); }).catch(fail);
    });
    return cache[id];
  }
  // предметы Poly Haven (glTF-JSON + текстуры)
  const pcache = {};
  W.prop3d = async (id, h) => {
    if (!pcache[id]) pcache[id] = new Promise((res) => loader.load('models/' + id + '.json', res, undefined, (e) => { console.warn('prop', id, e); res(null); }));
    const g = await pcache[id]; const holder = new T.Group();
    if (!g) { holder.add(mesh(new T.BoxGeometry(0.4, 0.4, 0.4), 0x9aa6b8, 0, 0.2, 0)); return holder; }
    const o = g.scene.clone(true);
    o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; if (c.material) { c.material = c.material.clone(); c.material.envMapIntensity = 1.1; } } });
    const box = new T.Box3().setFromObject(o), sz = box.getSize(new T.Vector3());
    const k = (h || (window.PROPS3D || {})[id] || 0.6) / Math.max(sz.y, 0.01); o.scale.setScalar(k);
    o.updateMatrixWorld(true); const b2 = new T.Box3().setFromObject(o), c2 = b2.getCenter(new T.Vector3());
    o.position.x -= c2.x; o.position.z -= c2.z; o.position.y -= b2.min.y; holder.add(o); holder.userData.size = b2.getSize(new T.Vector3());
    return holder;
  };
  // file:// режимі: assets/packed/*.js (tools/pack.py) скрипт ретінде жүктеледі
  const packQ = {};
  function packed(rel) {
    window.PACK = window.PACK || {};
    if (window.PACK[rel]) return Promise.resolve(window.PACK[rel]);
    return packQ[rel] || (packQ[rel] = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = rel.replace(/^models\//, 'models/pack/') + '.js'; sc.onload = () => (window.PACK[rel] ? res(window.PACK[rel]) : rej('empty')); sc.onerror = rej; document.head.append(sc); }));
  }
  W.packed = packed;
  W.preload = (keys) => Promise.all(keys.map(loadGLB));
  W.spawn = async (key, o = {}) => {
    const m = MAN[key] || {}; const g = await loadGLB(key);
    const holder = new T.Group(), bob = new T.Group(); holder.add(bob);
    if (!g) { bob.add(fallback(key)); return actor(holder, bob, null, m); }
    const inner = T.SkeletonUtils ? T.SkeletonUtils.clone(g.scene) : g.scene.clone(true);
    const tint = o.tint || m.tint;
    inner.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true; c.receiveShadow = true; c.frustumCulled = false;
        if (c.material) {
          c.material = Array.isArray(c.material) ? c.material.map((x) => x.clone()) : c.material.clone();
          [].concat(c.material).forEach((mt) => {
            if (m.robot) { // настоящий робот: металл, цветной корпус, светящееся лицо
              if (mt.name === 'Main') { mt.color.set(tint || '#ffb020'); mt.metalness = 0.35; mt.roughness = 0.28; }
              else if (mt.name === 'Grey') { mt.color.set(0xc9d2de); mt.metalness = 0.85; mt.roughness = 0.22; }
              else if (mt.name === 'Black') { mt.color.set(0x10131c); mt.metalness = 0.4; mt.roughness = 0.15; mt.emissive && mt.emissive.set(0x0a2a55); }
              mt.envMapIntensity = 1.1; return;
            }
            if (tint && mt.color) mt.color.lerp(new T.Color(tint), 0.45); if (mt.metalness > 0.5) mt.metalness = 0.2; if (mt.map) mt.map.anisotropy = 4; mt.envMapIntensity = 0.6; });
        }
      }
    });
    if (m.rotY) inner.rotation.y = m.rotY;
    bob.add(inner);
    const box = new T.Box3().setFromObject(inner), size = box.getSize(new T.Vector3());
    inner.scale.multiplyScalar((o.h || m.h || 1.5) / (size.y || 1));
    inner.updateMatrixWorld(true);
    const b2 = new T.Box3().setFromObject(inner), c2 = b2.getCenter(new T.Vector3());
    inner.position.x -= c2.x; inner.position.z -= c2.z; inner.position.y -= b2.min.y;
    const A = actor(holder, bob, g.animations, m);
    if (m.ride) { const r = await W.spawn(m.ride, { h: 1.45 }); r.obj.position.set(0, (o.h || m.h) * 0.5, -0.05); bob.add(r.obj); A.rider = r; const pl = A.play; A.play = (k) => { pl(k); r.play('idle'); }; }
    return A;
  };
  function actor(obj, bob, list, m) {
    const A = { obj, mixer: null, cur: null, acts: {}, kind: 'idle', m };
    if (list && list.length) {
      A.mixer = new T.AnimationMixer(obj);
      const find = (n) => n && (list.find((a) => a.name === n) || list.find((a) => a.name.endsWith('|' + n)));
      const am = m.anims || {};
      Object.keys(Object.assign({ idle: 0, walk: 0, run: 0, act: 0 }, am)).forEach((k) => { const c = find(am[k]); if (c) A.acts[k] = A.mixer.clipAction(c); });
      ['act', 'wave', 'type', 'yes', 'no', 'jump'].forEach((k) => { if (A.acts[k] && !['idle', 'walk', 'sit'].some((q) => A.acts[q] === A.acts[k])) { A.acts[k].setLoop(T.LoopOnce, 1); A.acts[k].clampWhenFinished = true; } });
      if (!A.acts.idle) A.acts.idle = A.mixer.clipAction(list[0]);
      if (!A.acts.walk) A.acts.walk = A.acts.idle;

    }
    A.play = (k) => {
      A.kind = k; if (!A.mixer) return;
      const a = A.acts[k] || A.acts.idle; if (!a || a === A.cur) return;
      a.reset().fadeIn(0.25).play(); if (A.cur) A.cur.fadeOut(0.25); A.cur = a;
    };
    A.once = (k, back = 'idle', ms) => { A.play(k); const a = A.acts[k]; const d = ms || (a ? a.getClip().duration * 1000 : 900); clearTimeout(A._t); A._t = setTimeout(() => { if (A.kind === k) A.play(back); }, Math.min(4000, d)); };
    A.play('idle'); if (A.cur) A.cur.time = Math.random() * 2;
    const ph = Math.random() * 6;
    A.stop = W.tick((t, dt) => {
      if (A.mixer) A.mixer.update(dt);
      const base = m.fly ? (m.flyH || 1) + Math.sin(t * 2 + ph) * 0.15 : 0;
      if (!A.mixer || m.fly) {
        if ((A.kind === 'walk' || A.kind === 'run') && !m.fly) { bob.position.y = Math.abs(Math.sin(t * 9)) * 0.1; bob.rotation.z = Math.sin(t * 9) * 0.05; }
        else { bob.position.y = base + (m.fly ? 0 : Math.max(0, Math.sin(t * 1.6 + ph)) * 0.015); bob.rotation.z = 0; bob.scale.y = m.fly ? 1 : 1 + Math.sin(t * 2 + ph) * 0.012; }
      }
    });
    return A;
  }
  function fallback(key) {
    if (key === 'baursak') return baursak();
    const g = grp(); const b = mesh(new T.CapsuleGeometry(0.35, 0.7, 6, 12), 0x6a8ad8, 0, 0.7, 0); g.add(b); return g;
  }
  function baursak() {
    const g = grp();
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const gr = x.createRadialGradient(110, 90, 20, 128, 128, 150); gr.addColorStop(0, '#ffd98a'); gr.addColorStop(0.55, '#e99a2b'); gr.addColorStop(1, '#9a5210'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(110,55,10,${Math.random() * 0.18})`; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, Math.random() * 4, 0, 7); x.fill(); }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
    const b = mesh(new T.SphereGeometry(0.5, 40, 30), new T.MeshStandardMaterial({ map: t, roughness: 0.5, bumpMap: t, bumpScale: 0.03 }), 0, 0.48, 0); b.scale.set(1, 0.88, 1); g.add(b);
    [-1, 1].forEach((s) => { g.add(mesh(new T.SphereGeometry(0.09, 16, 12), 0xffffff, s * 0.16, 0.6, 0.41), mesh(new T.SphereGeometry(0.055, 12, 10), 0x1a1a2e, s * 0.16, 0.61, 0.49), mesh(new T.SphereGeometry(0.06, 12, 10), M(0xff6a5a, { roughness: 1 }), s * 0.28, 0.46, 0.37)); });
    const sm = mesh(new T.TorusGeometry(0.12, 0.022, 8, 16, Math.PI), 0x6b2a12, 0, 0.45, 0.44); sm.rotation.z = Math.PI; g.add(sm);
    return g;
  }

  // ───── ПРОПТАР ─────
  const P = (W.P = {
    tree(r = Math.random, c) { const s = 0.9 + r() * 0.6, g = grp(mesh(new T.CylinderGeometry(0.16 * s, 0.28 * s, 2.2 * s, 8), 0x6e4322, 0, 1.1 * s, 0)); const col = new T.Color(c || [0x1f9e3a, 0x2fb944, 0x48c43c][(r() * 3) | 0]); for (let i = 0; i < 6; i++) g.add(mesh(new T.IcosahedronGeometry((0.75 + r() * 0.5) * s, 1), M(col.clone().offsetHSL(0, 0.05, (r() - 0.5) * 0.08).getHex(), { flatShading: true }), (r() - 0.5) * 1.3 * s, (2.3 + r() * 1.2) * s, (r() - 0.5) * 1.3 * s)); return g; },
    pine(r = Math.random, snow) { const s = 0.9 + r() * 0.8, g = grp(mesh(new T.CylinderGeometry(0.12 * s, 0.2 * s, 1 * s, 7), 0x5e3519, 0, 0.5 * s, 0)); for (let i = 0; i < 4; i++) { g.add(mesh(new T.ConeGeometry((1.25 - i * 0.25) * s, 1.4 * s, 9), M(0x146b2e, { flatShading: true }), 0, (1.2 + i * 0.75) * s, 0)); if (snow) g.add(mesh(new T.ConeGeometry((0.6 - i * 0.12) * s, 0.55 * s, 9), 0xffffff, 0, (1.6 + i * 0.75) * s, 0)); } return g; },
    birch(r = Math.random) { const s = 0.9 + r() * 0.5, g = grp(mesh(new T.CylinderGeometry(0.1, 0.14, 3 * s, 8), 0xf2efe6, 0, 1.5 * s, 0)); for (let i = 0; i < 5; i++) g.add(mesh(new T.IcosahedronGeometry(0.6 * s, 1), M(0x6cc22b, { flatShading: true }), (r() - 0.5) * s, (2.8 + r() * 0.9) * s, (r() - 0.5) * s)); return g; },
    poplar(r = Math.random) { const s = 1 + r() * 0.5, g = grp(mesh(new T.CylinderGeometry(0.12, 0.18, 1.4 * s, 8), 0x5e3519, 0, 0.7 * s, 0)); const c = mesh(new T.SphereGeometry(0.9 * s, 12, 10), M(0x2c9a32, { flatShading: true }), 0, 3 * s, 0); c.scale.y = 2.3; g.add(c); return g; },
    palm(r = Math.random) { const g = grp(); let x = 0, y = 0; for (let i = 0; i < 8; i++) { g.add(mesh(new T.CylinderGeometry(0.15, 0.19, 0.55, 8), 0x9a6634, x, y + 0.27, 0)); y += 0.5; x += 0.08; } for (let i = 0; i < 8; i++) { const p = new T.Group(); p.position.set(x, y, 0); const l = mesh(new T.ConeGeometry(0.32, 2.4, 4), M(0x17a33f, { flatShading: true }), 1.1, 0, 0); l.rotation.z = Math.PI / 2.2; p.add(l); p.rotation.y = (i / 8) * 6.28; p.rotation.z = -0.35; g.add(p); } return g; },
    rock(r = Math.random, c = 0x7d818c) { const m = mesh(new T.DodecahedronGeometry(0.5 + r() * 0.8, 1), M(c, { flatShading: true, roughness: 0.95 }), 0, 0.2, 0); m.scale.set(1, 0.55 + r() * 0.3, 0.9); m.rotation.y = r() * 6; return grp(m); },
    bush(r = Math.random) { const g = grp(); for (let i = 0; i < 5; i++) g.add(mesh(new T.IcosahedronGeometry(0.45 + r() * 0.2, 1), M(0x239b35, { flatShading: true }), (r() - 0.5) * 0.9, 0.35, (r() - 0.5) * 0.9)); return g; },
    flowers(r = Math.random) { const g = grp(); const cs = [0xff1f5a, 0xffc400, 0xffffff, 0x8b3dff, 0xff5a00, 0x1f7bff]; for (let i = 0; i < 7; i++) { const x = (r() - 0.5) * 1.3, z = (r() - 0.5) * 1.3; g.add(mesh(new T.CylinderGeometry(0.02, 0.02, 0.45, 4), 0x1f7a1f, x, 0.22, z), mesh(new T.SphereGeometry(0.11, 8, 6), M(cs[(r() * cs.length) | 0], { emissive: 0x111111 }), x, 0.48, z)); } return g; },
    mountain(h = 14, snow = true) { const g = grp(mesh(new T.ConeGeometry(h * 0.62, h, 9), M(0x5d6378, { flatShading: true }), 0, h / 2, 0)); if (snow) g.add(mesh(new T.ConeGeometry(h * 0.25, h * 0.4, 9), M(0xffffff, { flatShading: true }), 0, h * 0.8, 0)); return g; },
    yurt() { return grp(mesh(new T.CylinderGeometry(1.6, 1.6, 1.4, 28), 0xf7f0e0, 0, 0.7, 0), mesh(new T.ConeGeometry(1.75, 1, 28), 0xece0c4, 0, 1.9, 0), mesh(new T.CylinderGeometry(1.62, 1.62, 0.22, 28), 0xc62828, 0, 1.05, 0), mesh(new T.CylinderGeometry(0.32, 0.32, 0.12, 14), 0xa86b32, 0, 2.42, 0), mesh(new T.BoxGeometry(0.7, 1.05, 0.12), 0xc62828, 0, 0.52, 1.58)); },
    house() { const g = grp(mesh(new T.BoxGeometry(2.4, 1.7, 2.2), 0xf4d19b, 0, 0.85, 0), mesh(new T.BoxGeometry(0.55, 1, 0.08), 0x7a4a26, 0, 0.5, 1.11), mesh(new T.BoxGeometry(0.5, 0.5, 0.08), 0x7fd3ff, 0.72, 1.05, 1.11)); const r = mesh(new T.ConeGeometry(2, 1.3, 4), 0xd63b3b, 0, 2.35, 0); r.rotation.y = Math.PI / 4; g.add(r); return g; },
    pond(rad = 2) { const g = grp(); const w = mesh(new T.CircleGeometry(rad, 32), waterMat(), 0, 0.08, 0); w.rotation.x = -Math.PI / 2; w.castShadow = false; g.add(w); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; const s = P.rock(Math.random, 0xa9adb8); s.scale.setScalar(0.45); s.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad); g.add(s); } return g; },
    haystack() { const m = mesh(new T.SphereGeometry(1, 16, 12), M(0xe9b11a, { flatShading: true }), 0, 0.7, 0); m.scale.set(1, 1.2, 1); return grp(m); },
    crystal(c = 0x2fd0ff) { const g = grp(); [[0, 0, 1.4], [0.45, 0.2, 0.9], [-0.4, -0.2, 1]].forEach(([x, z, s]) => { const m = mesh(new T.OctahedronGeometry(0.45 * s, 0), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.7, roughness: 0.2, flatShading: true }), x, 0.6 * s, z); m.scale.y = 2; g.add(m); }); return g; },
    stalag() { const s = 0.6 + Math.random(); return grp(mesh(new T.ConeGeometry(0.35 * s, 2.2 * s, 7), M(0x3f2a80, { flatShading: true }), 0, 1.1 * s, 0)); },
    shroom(c = 0x4ff7ff) { return grp(mesh(new T.CylinderGeometry(0.07, 0.09, 0.4, 8), 0xf0eaff, 0, 0.2, 0), mesh(new T.SphereGeometry(0.28, 14, 8, 0, 6.28, 0, 1.57), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6 }), 0, 0.38, 0)); },
    saxaul(r = Math.random) { const g = grp(); for (let i = 0; i < 5; i++) { const b = mesh(new T.CylinderGeometry(0.05, 0.1, 1.4, 5), 0x6e4e2e, 0, 0.6, 0); b.rotation.z = (i - 2) * 0.35; b.rotation.y = i * 1.3; g.add(b); g.add(mesh(new T.IcosahedronGeometry(0.35, 0), M(0x7fa33a, { flatShading: true }), Math.sin(i * 1.3) * 0.5, 1.2, Math.cos(i * 1.3) * 0.4)); } return g; },
    reed(r = Math.random) { const g = grp(); for (let i = 0; i < 6; i++) { const x = (r() - 0.5) * 0.6, z = (r() - 0.5) * 0.6, h = 1.1 + r() * 0.7; g.add(mesh(new T.CylinderGeometry(0.025, 0.03, h, 4), 0x5f9a2a, x, h / 2, z), mesh(new T.CapsuleGeometry(0.06, 0.25, 4, 6), 0x6e3e1e, x, h, z)); } return g; },
    cloud(s = 1) { const g = grp(); [[0, 0, 0, 1], [0.9, -0.1, 0.2, 0.75], [-0.9, -0.15, 0, 0.7], [0.3, 0.45, 0, 0.7]].forEach(([x, y, z, r]) => g.add(mesh(new T.SphereGeometry(r * s, 16, 12), M(0xffffff, { roughness: 1 }), x * s, y * s, z * s))); return g; },
    rainbow() { const g = grp(); [0xff1f3d, 0xff8a00, 0xffd400, 0x2ecc40, 0x1e90ff, 0x8a2be2].forEach((c, i) => g.add(mesh(new T.TorusGeometry(3.4 - i * 0.22, 0.12, 8, 48, Math.PI), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 })))); return g; },
    nest() { const g = grp(); const t = mesh(new T.TorusGeometry(0.6, 0.25, 8, 18), M(0x8d6e43, { flatShading: true }), 0, 0.25, 0); t.rotation.x = Math.PI / 2; g.add(t); [[-0.15, 0], [0.18, 0.1], [0, -0.2]].forEach(([x, z]) => { const e = mesh(new T.SphereGeometry(0.18, 12, 10), 0xfff3d6, x, 0.3, z); e.scale.y = 1.3; g.add(e); }); return g; },
    gate(c = 0x8e6cf0) { const g = grp(mesh(new T.BoxGeometry(0.6, 3.6, 0.6), 0x4d3a86, -1.4, 1.8, 0), mesh(new T.BoxGeometry(0.6, 3.6, 0.6), 0x4d3a86, 1.4, 1.8, 0), mesh(new T.TorusGeometry(1.4, 0.3, 8, 20, Math.PI), 0x5b4796, 0, 3.6, 0)); g.add(mesh(new T.PlaneGeometry(2.2, 3.5), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, side: T.DoubleSide }), 0, 1.8, 0)); return g; },
    portal(c = 0xffd36b) { const g = grp(); const t = mesh(new T.TorusGeometry(1.5, 0.2, 12, 36), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9 }), 0, 1.9, 0); g.add(t, mesh(new T.CircleGeometry(1.35, 32), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: T.DoubleSide }), 0, 1.9, 0)); g.userData.spin = t; return g; },
    jug() { return grp(mesh(new T.CylinderGeometry(0.45, 0.35, 0.8, 18), 0xc8743a, 0, 0.4, 0), mesh(new T.CylinderGeometry(0.12, 0.35, 0.4, 18), 0xc8743a, 0, 1, 0), mesh(new T.CylinderGeometry(0.12, 0.12, 0.5, 14), 0xc8743a, 0, 1.4, 0), mesh(new T.CylinderGeometry(0.9, 0.7, 0.12, 24), 0xffffff, 1.3, 0.08, 0.2)); },
  });
  Object.assign(P, {
    server(r = Math.random) { const g = grp(mesh(new T.BoxGeometry(1.1, 2.6, 1.1), M(0x2b3550, { roughness: 0.35, metalness: 0.4 }), 0, 1.3, 0)); for (let i = 0; i < 7; i++) { const l = mesh(new T.BoxGeometry(0.9, 0.08, 0.02), new T.MeshStandardMaterial({ color: 0x0b1020, emissive: [0x22e3ff, 0x3dff8a, 0xffc23a][i % 3], emissiveIntensity: 0.9 }), 0, 0.45 + i * 0.3, 0.56); g.add(l); } const led = g.children[1 + ((r() * 7) | 0)]; W.tick((t) => (led.material.emissiveIntensity = 0.4 + Math.abs(Math.sin(t * 4)))); return g; },
    turbine(r = Math.random) { const g = grp(mesh(new T.CylinderGeometry(0.12, 0.22, 7, 12), 0xf4f6fa, 0, 3.5, 0)); const hub = new T.Group(); hub.position.set(0, 7, 0.25); g.add(hub); hub.add(mesh(new T.SphereGeometry(0.25, 16, 12), 0xffffff)); for (let i = 0; i < 3; i++) { const b = mesh(new T.BoxGeometry(0.22, 2.6, 0.06), 0xffffff, 0, 1.3, 0); const piv = new T.Group(); piv.rotation.z = (i / 3) * 6.28; piv.add(b); hub.add(piv); } const sp = 0.8 + r(); W.tick((t, dt) => (hub.rotation.z += dt * sp)); return g; },
    dish() { const g = grp(mesh(new T.CylinderGeometry(0.15, 0.3, 1.6, 10), 0xdfe5ee, 0, 0.8, 0)); const d = mesh(new T.SphereGeometry(1.2, 24, 12, 0, 6.28, 0, 1.1), M(0xffffff, { side: T.DoubleSide, roughness: 0.4 }), 0, 2.1, 0); d.rotation.x = -2.2; g.add(d); const piv = d; W.tick((t) => (piv.rotation.z = Math.sin(t * 0.3) * 0.6)); return g; },
    solar() { const g = grp(mesh(new T.CylinderGeometry(0.07, 0.07, 1, 8), 0x8a94ad, 0, 0.5, 0)); const p = mesh(new T.BoxGeometry(2.2, 0.08, 1.3), new T.MeshStandardMaterial({ color: 0x1a3f8f, roughness: 0.15, metalness: 0.6, envMapIntensity: 1.2 }), 0, 1.05, 0); p.rotation.x = -0.5; g.add(p); return g; },
    antenna() { const g = grp(); [[-0.5, -0.5], [0.5, -0.5], [0, 0.5]].forEach(([x, z]) => { const l = mesh(new T.CylinderGeometry(0.05, 0.08, 8, 6), 0xd84a4a, x * 0.6, 4, z * 0.6); g.add(l); }); const tip = mesh(new T.SphereGeometry(0.18, 12, 8), new T.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff2020, emissiveIntensity: 1 }), 0, 8.1, 0); g.add(tip); W.tick((t) => (tip.material.emissiveIntensity = Math.sin(t * 3) > 0 ? 1.4 : 0.1)); return g; },
    lampost() { const g = grp(mesh(new T.CylinderGeometry(0.07, 0.1, 3, 10), 0x2b3550, 0, 1.5, 0), mesh(new T.SphereGeometry(0.28, 16, 12), new T.MeshStandardMaterial({ color: 0xfff6c8, emissive: 0xffe08a, emissiveIntensity: 0.7 }), 0, 3.1, 0)); return g; },
    bench() { const g = grp(mesh(new T.BoxGeometry(2, 0.1, 0.6), 0xb7793d, 0, 0.5, 0), mesh(new T.BoxGeometry(2, 0.5, 0.08), 0xb7793d, 0, 0.85, -0.28)); [-0.8, 0.8].forEach((x) => g.add(mesh(new T.BoxGeometry(0.08, 0.5, 0.5), 0x2b3550, x, 0.25, 0))); return g; },
    paintpot(r = Math.random) { const c = [0xff2d78, 0x2f80ed, 0xffd23f, 0x22c08b, 0xc03bff][(r() * 5) | 0]; const g = grp(mesh(new T.CylinderGeometry(0.4, 0.35, 0.6, 20), 0xe6e9ef, 0, 0.3, 0), mesh(new T.CylinderGeometry(0.37, 0.37, 0.05, 20), M(c, { roughness: 0.2 }), 0, 0.6, 0)); g.add(mesh(new T.SphereGeometry(0.2, 10, 8), M(c, { roughness: 0.2 }), 0.35, 0.05, 0.3)); return g; },
    balloons(r = Math.random) { const g = grp(); for (let i = 0; i < 3; i++) { const c = [0xff2d78, 0x2f80ed, 0xffd23f, 0x22c08b][(r() * 4) | 0]; const b = mesh(new T.SphereGeometry(0.4, 16, 12), M(c, { roughness: 0.25 }), (i - 1) * 0.5, 2.6 + r() * 0.6, 0); b.scale.y = 1.2; g.add(b, mesh(new T.CylinderGeometry(0.01, 0.01, 2.6, 4), 0xffffff, (i - 1) * 0.25, 1.3, 0)); } const ph = r() * 6; W.tick((t) => (g.rotation.z = Math.sin(t + ph) * 0.05)); return g; },
    tent(r = Math.random) { const c = [0xff4d4d, 0x2f80ed, 0xffb300][(r() * 3) | 0]; const g = grp(mesh(new T.CylinderGeometry(1.6, 1.6, 1.6, 12), 0xffffff, 0, 0.8, 0), mesh(new T.ConeGeometry(1.9, 1.4, 12), c, 0, 2.3, 0)); return g; },
  });
  function waterMat() { return new T.MeshStandardMaterial({ color: 0x0a84ff, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.88 }); }
  W.waterMat = waterMat;

  // ───── іске қосу ─────
  W.init = () => {
    const cv = document.getElementById('gl');
    R = new T.WebGLRenderer({ canvas: cv, antialias: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.NoToneMapping;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); W.scene = scene;
    try {
      const pm = new T.PMREMGenerator(R), es = new T.Scene();
      const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, '#9fd4ff'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(0.56, '#d8cfb8'); gr.addColorStop(1, '#6e6a5e'); x.fillStyle = gr; x.fillRect(0, 0, 8, 256);
      const st = new T.CanvasTexture(c); st.encoding = T.sRGBEncoding;
      es.add(new T.Mesh(new T.SphereGeometry(40, 32, 16), new T.MeshBasicMaterial({ map: st, side: T.BackSide })));
      [[0, 30, 0, 30, 1, 30, 3], [25, 10, 10, 1, 14, 20, 2.2], [-25, 12, -6, 1, 10, 16, 1.6], [6, 8, -28, 14, 10, 1, 1.4]].forEach(([px, py, pz, sx, sy, sz, k]) => { const b = new T.Mesh(new T.BoxGeometry(sx, sy, sz), new T.MeshBasicMaterial({ color: new T.Color(1, 1, 1).multiplyScalar(k) })); b.position.set(px, py, pz); es.add(b); });
      scene.environment = pm.fromScene(es, 0.03).texture; W.envTex = scene.environment;
    } catch (e) { console.warn('env', e); }
    cam = new T.PerspectiveCamera(50, 1, 0.1, 2000); W.cam = cam;
    W.hemi = new T.HemisphereLight(0xffffff, 0x556644, 0.9); scene.add(W.hemi);
    const sun = (W.sun = new T.DirectionalLight(0xfff4e0, 1.6)); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 }); sun.shadow.bias = -0.0006;
    scene.add(sun, sun.target);
    resize(); addEventListener('resize', resize);
    controls(cv); keys();
    let t0 = performance.now();
    R.setAnimationLoop(() => {
      const now = performance.now(), dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
      for (let i = ticks.length - 1; i >= 0; i--) ticks[i] && ticks[i](now / 1000, dt);
      if (mode === 'tale') heroStep(dt); else camOrbit(dt);
      R.render(scene, cam); placeLabels();
    });
  };
  function resize() {
    const w = innerWidth, h = innerHeight; R.setSize(w, h); cam.aspect = w / h;
    if (panelPx && w > 900) cam.setViewOffset(w, h, panelPx / 2, 0, w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  W.setPanel = (px) => { panelPx = px; resize(); };
  function camOrbit(dt) {
    if (orbit.user > 0) orbit.user -= dt; else orbit.wantTh += orbit.auto * dt;
    const k = 1 - Math.pow(0.03, dt);
    orbit.th += (orbit.wantTh - orbit.th) * k; orbit.ph += (orbit.wantPh - orbit.ph) * k; orbit.dist += (orbit.wantDist - orbit.dist) * k;
    orbit.tgt.lerp(orbit.wantTgt, k);
    const s = Math.sin(orbit.ph);
    cam.position.set(orbit.tgt.x + orbit.dist * s * Math.sin(orbit.th), orbit.tgt.y + orbit.dist * Math.cos(orbit.ph), orbit.tgt.z + orbit.dist * s * Math.cos(orbit.th));
    cam.lookAt(orbit.tgt);
  }
  function controls(cv) {
    let down = null;
    cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, th: orbit.wantTh, ph: orbit.wantPh, yaw: follow.yaw, moved: false }; });
    addEventListener('pointermove', (e) => {
      if (down) {
        const dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true;
        if (!down.moved) return;
        if (mode === 'tale' && hold) { hold.yaw = (down.hy == null ? (down.hy = hold.yaw) : down.hy) - dx * 0.006; hold.h = Math.max(0.6, Math.min(12, (down.hh == null ? (down.hh = hold.h) : down.hh) + dy * 0.02)); }
        else if (mode === 'tale') follow.yaw = down.yaw - dx * 0.006;
        else { const sp = 0.0035 * Math.max(0.4, (orbit.dist - 9) / 16); orbit.wantTh = down.th - dx * sp; orbit.wantPh = Math.max(orbit.minPh, Math.min(orbit.maxPh, down.ph - dy * sp)); orbit.user = 6; }
      } else if (e.target === cv) {
        const hit = pick(e); cv.style.cursor = hit ? 'pointer' : 'grab';
        clicks.forEach((c) => c.hover && c.hover(c === hit));
      }
    });
    addEventListener('pointerup', (e) => { if (down && !down.moved && e.target === cv) { const hit = pick(e); if (hit) hit.fn(hit.lastHit); else if (mode === 'tale' && W.onGround) { const p = groundHit(e); if (p) W.onGround(p); } } down = null; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); if (mode === 'tale' && hold) hold.dist = Math.max(2.5, Math.min(22, hold.dist * (1 + e.deltaY * 0.001))); else if (mode === 'tale') follow.dist = Math.max(5, Math.min(24, follow.dist * (1 + e.deltaY * 0.001))); else { orbit.wantDist = Math.max(orbit.minD, Math.min(orbit.maxD, orbit.wantDist * (1 + e.deltaY * 0.001))); orbit.user = 6; } }, { passive: false });
  }
  function setMouse(e) { mp.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(mp, cam); }
  function pick(e) {
    setMouse(e);
    const hits = ray.intersectObjects(clicks.map((c) => c.obj), true);
    for (const h of hits) { let o = h.object; let c = null; while (o && !(c = clicks.find((x) => x.obj === o))) o = o.parent; if (c) { c.lastHit = h; return c; } }
    return null;
  }
  function groundHit(e) { setMouse(e); const g = root && root.userData.ground; if (!g) return null; const h = ray.intersectObject(g, false)[0]; return h ? h.point : null; }
  W._clicks = clicks;
  W.click = (obj, fn, hover) => { const c = { obj, fn, hover }; clicks.push(c); return () => { const i = clicks.indexOf(c); if (i >= 0) clicks.splice(i, 1); }; };
  const v3 = new T.Vector3(), camDir = new T.Vector3(), nrm = new T.Vector3();
  function placeLabels() {
    const w = innerWidth, h = innerHeight;
    camDir.copy(cam.position).normalize();
    labels.forEach((L) => {
      L.obj.getWorldPosition(v3);
      let vis = !L.hidden;
      if (L.globe && vis) vis = nrm.copy(v3).normalize().dot(camDir) > 0.3;
      v3.project(cam); vis = vis && v3.z < 1 && Math.abs(v3.x) < 1.15 && Math.abs(v3.y) < 1.15;
      L.el.classList.toggle('hide', !vis);
      if (vis) { L.el.style.left = ((v3.x + 1) / 2) * w + 'px'; L.el.style.top = ((1 - v3.y) / 2) * h + 'px'; L.el.style.zIndex = String(1000 - ((v3.z * 1000) | 0)); }
    });
  }
  function label(obj, html, cls, fn) {
    const el = document.createElement('div'); el.className = 'lbl3d ' + (cls || ''); el.innerHTML = html;
    if (fn) el.onclick = fn;
    document.getElementById('labels').append(el);
    const L = { el, obj }; labels.push(L); return L;
  }
  W.label = label;
  W.unlabel = (L) => { const i = labels.indexOf(L); if (i >= 0) labels.splice(i, 1); L.el.remove(); };
  W.tick = (f) => { ticks.push(f); return () => { const i = ticks.indexOf(f); if (i >= 0) ticks.splice(i, 1); }; };
  let gen = 0;
  function clear() {
    gen++;
    if (root) scene.remove(root);
    ticks.length = 0; clicks.length = 0; labels.forEach((L) => L.el.remove()); labels.length = 0;
    root = new T.Group(); scene.add(root); W.root = root; W.P_live = true; W.blockers = []; hero = null; heroA = null; palA = null; W.onGround = null; joyVec.set(0, 0); dest = null;
    scene.fog = null; hold = null; W.stations = []; W.blockers = [];
  }
  W.add = (o) => { root.add(o); return o; };
  // Басқа модульдерге (js/map.js) арналған: жаңа көріністі бастау және орбита камерасы
  W.begin = (m) => { clear(); mode = m; return gen; };
  W.gen = () => gen;
  W.orbit = orbit;
  W.ll2v = (lat, lon, r) => ll2v(lat, lon, r);
  W.remove = (o) => o && o.parent && o.parent.remove(o);

  // ───── ЕРТЕГІ ӘЛЕМІ ─────
  const BIOME = {
    park: { g: ['#2aa63a', '#69d13e'], path: '#d9b06a', sky: ['#1e7cff', '#bfe6ff'], fog: 0xbfe6ff, amp: 1.6, props: [['tree', 26], ['bush', 30], ['flowers', 90], ['lampost', 10], ['bench', 8], ['antenna', 2], ['solar', 3], ['rock', 8]] },
    tech: { g: ['#5b7bd6', '#8fb0ff'], path: '#e9d9a6', sky: ['#4b2bd6', '#b9d6ff'], fog: 0xc6d8ff, amp: 1.4, props: [['server', 14], ['turbine', 6], ['dish', 4], ['solar', 10], ['poplar', 18], ['bush', 20], ['crystal', 8], ['antenna', 4]] },
    art: { g: ['#ff7ab8', '#ffd1e6'], path: '#ffe08a', sky: ['#ff5fa2', '#ffe0f2'], fog: 0xffe0f2, amp: 2, peaks: true, props: [['tree', 18], ['flowers', 110], ['paintpot', 14], ['bush', 20], ['crystalP', 10], ['pineS', 18]] },
    crystal: { g: ['#7b3cff', '#c7a6ff'], path: '#ffd36b', sky: ['#3a1a8a', '#e0c6ff'], fog: 0xd9c2ff, amp: 2, props: [['crystalP', 30], ['crystal', 26], ['shroom', 30], ['tree', 10], ['flowers', 40], ['antenna', 3]] },
    fair: { g: ['#1fa13a', '#7be04a'], path: '#e9b85a', sky: ['#ff8a00', '#ffe6b0'], fog: 0xffe6b0, amp: 1.4, props: [['tree', 20], ['balloons', 16], ['flowers', 80], ['bush', 20], ['lampost', 10], ['tent', 6]] },
    
    meadow: { g: ['#1f9e2a', '#56cc2e'], path: '#c99a52', sky: ['#0a6cff', '#a9dcff'], fog: 0xa9dcff, amp: 2.2, props: [['tree', 22], ['bush', 28], ['flowers', 90], ['rock', 12], ['haystack', 5], ['yurt', 2]] },
    forest: { g: ['#11702a', '#2fa63c'], path: '#a8783e', sky: ['#0f8f7a', '#c6ffe9'], fog: 0xb6f2dc, amp: 2.6, props: [['pine', 80], ['tree', 16], ['bush', 30], ['shroomR', 22], ['rock', 12], ['flowers', 30]] },
    steppe: { g: ['#c7900c', '#ebbf2a'], path: '#9c6630', sky: ['#ff7a12', '#ffe09a'], fog: 0xffd38a, amp: 1.6, props: [['grassY', 110], ['rock', 14], ['yurt', 4], ['bush', 6]] },
    cave: { g: ['#22145c', '#3f2296'], path: '#6a4fd6', sky: ['#04020c', '#1c1046'], fog: 0x120a30, amp: 3, dark: true, props: [['crystal', 30], ['crystalP', 24], ['stalag', 45], ['shroom', 35], ['rock', 15]] },
    desert: { g: ['#e08a12', '#f7bd45'], path: '#b8661a', sky: ['#ff6a12', '#ffd890'], fog: 0xffc77a, amp: 4.5, props: [['saxaul', 26], ['rock', 14], ['grassY', 20]] },
    lake: { g: ['#1f9e2a', '#5ad136'], path: '#c99a52', sky: ['#0077ff', '#b8e4ff'], fog: 0xb8e4ff, amp: 1.8, water: [0, -26, 16], props: [['birch', 34], ['reed', 45], ['flowers', 45], ['bush', 16], ['rock', 10]] },
    mountain: { g: ['#d6e4fa', '#ffffff'], path: '#8a94ad', sky: ['#0a4fd6', '#cfe6ff'], fog: 0xd2e4ff, amp: 3, peaks: true, props: [['pineS', 60], ['rockS', 28]] },
    island: { g: ['#e6b23e', '#f7d37a'], path: '#c08a3a', sky: ['#00a2d6', '#c4f3ff'], fog: 0xbff0ff, amp: 1.5, sea: true, props: [['palm', 34], ['rock', 14], ['bush', 14], ['flowers', 20]] },
    sky: { g: ['#f2e8ff', '#ffffff'], path: '#ffb81f', sky: ['#5a2dff', '#ffa6e0'], fog: 0xeccdff, amp: 2, clouds: true, props: [['cloudS', 45], ['flowers', 20]] },
    river: { g: ['#1f9e2a', '#56cc2e'], path: '#c99a52', sky: ['#0a78ff', '#bfe9ff'], fog: 0xbfe9ff, amp: 2, river: true, props: [['poplar', 38], ['reed', 45], ['bush', 22], ['flowers', 45], ['tree', 10]] },
  };
  const PROP = {
    server: (r) => P.server(r), turbine: (r) => P.turbine(r), dish: () => P.dish(), solar: () => P.solar(), antenna: () => P.antenna(), lampost: () => P.lampost(), bench: () => P.bench(),
    paintpot: (r) => P.paintpot(r), balloons: (r) => P.balloons(r), tent: (r) => P.tent(r),
    tree: (r) => P.tree(r), pine: (r) => P.pine(r), pineS: (r) => P.pine(r, true), birch: (r) => P.birch(r), poplar: (r) => P.poplar(r), palm: (r) => P.palm(r),
    bush: (r) => P.bush(r), flowers: (r) => P.flowers(r), rock: (r) => P.rock(r), rockS: (r) => P.rock(r, 0xc9d2e0), haystack: () => P.haystack(), yurt: () => P.yurt(),
    shroom: () => P.shroom(), shroomR: () => P.shroom(0xff2b2b), crystal: () => P.crystal(0x2fd0ff), crystalP: () => P.crystal(0xc03bff), stalag: () => P.stalag(), saxaul: (r) => P.saxaul(r), reed: (r) => P.reed(r),
    grassY: (r) => { const g = grp(); for (let i = 0; i < 7; i++) { const m = mesh(new T.ConeGeometry(0.06, 0.7 + r() * 0.4, 4), 0xc28a12, (r() - 0.5) * 0.4, 0.35, (r() - 0.5) * 0.4); m.rotation.z = (r() - 0.5) * 0.5; g.add(m); } return g; },
    cloudS: (r) => { const c = P.cloud(0.8 + r()); c.position.y = 0.3; return c; },
  };
  function skyTex(a, b) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, a); g.addColorStop(0.6, b); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }

  let hero = null, heroA = null, palA = null, route = null, B = null, Hf = () => 0, routeT = () => 0;
  const follow = { yaw: 0, dist: 11, h: 3.8 };
  const joyVec = new T.Vector2(); const keysDown = {};
  W.H = (x, z) => Hf(x, z);
  W.stations = [];
  W.blockers = [];
  // ───── МИР ТЕМЫ: дорожка, станции-сцены (уроки), препятствия, герой и Бит ─────
  const OBST = { park: ['gate', 'logs', 'rocks'], forest: ['logs', 'thorns', 'rocks'], tech: ['gate', 'crystals', 'storm'], art: ['crystals', 'gate', 'rocks'], meadow: ['logs', 'gate', 'rocks'], crystal: ['crystals', 'storm', 'gate'], island: ['rocks', 'gate', 'logs'], steppe: ['rocks', 'logs', 'gate'], fair: ['gate', 'logs', 'storm'], desert: ['dune', 'rocks', 'gate'], river: ['reeds', 'logs', 'gate'], mountain: ['ice', 'rocks', 'gate'], lake: ['reeds', 'gate', 'rocks'] };
  W.showWorld = async (wd, o = {}) => {
    clear(); mode = 'tale'; const g0 = gen;
    B = BIOME[wd.biome] || BIOME.meadow;
    scene.background = skyTex(B.sky[0], B.sky[1]);
    scene.fog = new T.Fog(B.fog, 70, 200);
    W.hemi.color.set(B.dark ? 0x8a7aff : 0xffffff); W.hemi.groundColor.set(B.dark ? 0x221144 : 0x4a5a2a);
    W.hemi.intensity = B.dark ? 0.6 : 0.7; W.sun.intensity = B.dark ? 0.5 : 1.45; W.sun.castShadow = true; W.sun.color.set(0xfff1d6);
    const N = wd.lessons.length;
    const len = 26 + N * 17;
    const pts = [];
    for (let i = 0; i <= N + 1; i++) { const k = i / (N + 1); pts.push(new T.Vector3(-len / 2 + k * len, 0, (i % 2 ? 9 : -2) + (i === 0 ? 10 : 0))); }
    route = new T.CatmullRomCurve3(pts); W.route = route;
    const rs = route.getSpacedPoints(240);
    const dPath = (x, z) => { let m = 1e9; for (let i = 0; i < rs.length; i += 2) { const d = (rs[i].x - x) ** 2 + (rs[i].z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
    W.dPath = dPath;
    routeT = (x, z) => { let m = 1e9, bi = 0; for (let i = 0; i < rs.length; i++) { const d = (rs[i].x - x) ** 2 + (rs[i].z - z) ** 2; if (d < m) { m = d; bi = i; } } return bi / (rs.length - 1); };
    const W0 = B.water;
    const R0 = Math.max(80, len / 2 + 34);
    const base = (x, z) => {
      const r = Math.hypot(x * 80 / R0, z * 1.3);
      let h = (fbm(x * 0.035 + 7, z * 0.035 + 3) - 0.45) * B.amp * 2;
      const edge = Math.max(0, r - 52); h += edge * edge * 0.012 * (B.peaks ? 3.2 : 1) * (0.6 + fbm(x * 0.05, z * 0.05));
      if (B.sea) h = r < 54 ? h * 0.6 + 0.5 : 0.5 - (r - 54) * 0.35;
      if (W0) { const d = Math.hypot(x - W0[0], z - W0[1]); if (d < W0[2] + 4) h = Math.min(h, -1.4 + Math.max(0, d - W0[2]) * 0.4); }
      if (B.river) { const d = Math.abs(z + 22 + Math.sin(x * 0.06) * 6); if (d < 7) h = Math.min(h, -1.4 + Math.max(0, d - 4) * 0.5); }
      return h;
    };
    const Hp = (x, z) => { const h = base(x, z), d = dPath(x, z); return d < 8 ? h * (d / 8) * 0.7 + 0.08 * (1 - d / 8) : h; };
    // станции: точка на дороге + площадка-сцена сбоку от дороги
    const ST = [];
    for (let i = 0; i < N; i++) {
      const t = (i + 1) / (N + 1), p = route.getPoint(t), tg = route.getTangent(t); tg.y = 0; tg.normalize();
      const side = i % 2 ? 1 : -1, sd = new T.Vector3(-tg.z, 0, tg.x).multiplyScalar(side);
      const O = p.clone().addScaledVector(sd, 6.5);
      ST.push({ t, p, tg, sd, O, h: 0 });
    }
    ST.forEach((s) => (s.h = Math.max(0.1, Hp(s.O.x, s.O.z))));
    Hf = (x, z) => {
      let h = Hp(x, z);
      for (const s of ST) { const d = Math.hypot(x - s.O.x, z - s.O.z); if (d < 13) { const k = d < 9 ? 1 : 1 - (d - 9) / 4; h = h + (s.h - h) * k * k * (3 - 2 * k); } }
      return h;
    };
    const S = 300, NN = 230, geo = new T.PlaneGeometry(S + len, S, NN, NN); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = [];
    const c1 = new T.Color(B.g[0]), c2 = new T.Color(B.g[1]), cp = new T.Color(B.path), tmp = new T.Color(), rockC = new T.Color(0x737a90), sand = new T.Color(0xe0b45a), stageC = new T.Color(0xf6efe0);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = Hf(x, z); pos.setY(i, h);
      tmp.copy(c1).lerp(c2, fbm(x * 0.08, z * 0.08));
      if (B.peaks && h > 6 && h < 20) tmp.lerp(rockC, Math.min(1, (h - 6) / 5));
      if ((B.sea || W0 || B.river) && h < 0.25 && !B.peaks) tmp.lerp(sand, 0.8);
      const dp = dPath(x, z); if (dp < 2.6) tmp.lerp(cp, (1 - dp / 2.6) * 0.9);
      cols.push(tmp.r, tmp.g, tmp.b);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const ground = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.2 }));
    ground.receiveShadow = true; root.add(ground); root.userData.ground = ground;
    if (B.sea || W0 || B.river) { const w = mesh(new T.PlaneGeometry(800, 800), waterMat(), 0, -0.3, 0); w.rotation.x = -Math.PI / 2; w.castShadow = false; root.add(w); W.tick((t) => (w.position.y = -0.3 + Math.sin(t * 0.8) * 0.06)); }
    if (B.peaks) for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28, d = R0 + 30 + Math.random() * 30; const m = P.mountain(34 + Math.random() * 26); m.position.set(Math.cos(a) * d, -2, Math.sin(a) * d * 0.8); root.add(m); }
    if (B.clouds) for (let i = 0; i < 20; i++) { const a = Math.random() * 6.28, d = 70 + Math.random() * 60; const c = P.cloud(4 + Math.random() * 4); c.position.set(Math.cos(a) * d, -6 - Math.random() * 6, Math.sin(a) * d); root.add(c); }
    for (let i = 0; i < 10; i++) { const c = P.cloud(2 + Math.random() * 2); c.position.set((Math.random() - 0.5) * 220, 26 + Math.random() * 10, -60 - Math.random() * 60); c.traverse((q) => q.isMesh && (q.castShadow = false)); root.add(c); const v = 0.6 + Math.random(); W.tick((t, dt) => { c.position.x += dt * v; if (c.position.x > 130) c.position.x = -130; }); }
    // площадки станций: цветной пол «как плата»: клетки, дорожки и контакты
    function stageTex(col) {
      const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
      const base = new T.Color(col).lerp(new T.Color(0x1d2350), 0.55), line = new T.Color(col).lerp(new T.Color(0xffffff), 0.35);
      x.fillStyle = '#' + base.getHexString(); x.fillRect(0, 0, 1024, 1024);
      x.strokeStyle = 'rgba(255,255,255,.10)'; x.lineWidth = 3; for (let i = 0; i <= 1024; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1024); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(1024, i); x.stroke(); }
      const r = rnd(col.length * 31 + 7); x.strokeStyle = '#' + line.getHexString(); x.fillStyle = '#ffd36b'; x.lineWidth = 6; x.globalAlpha = 0.55;
      for (let k = 0; k < 46; k++) { let px = ((r() * 16) | 0) * 64, py = ((r() * 16) | 0) * 64; x.beginPath(); x.moveTo(px, py); for (let s2 = 0; s2 < 3; s2++) { if (r() > 0.5) px += (r() > 0.5 ? 1 : -1) * 64 * (1 + ((r() * 3) | 0)); else py += (r() > 0.5 ? 1 : -1) * 64 * (1 + ((r() * 3) | 0)); x.lineTo(px, py); } x.stroke(); x.beginPath(); x.arc(px, py, 9, 0, 7); x.fill(); }
      x.globalAlpha = 1; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
    }
    ST.forEach((s, i) => {
      const fl = mesh(new T.CylinderGeometry(8.6, 8.9, 0.24, 64), [new T.MeshStandardMaterial({ color: 0x3a4466, roughness: 0.7 }), new T.MeshStandardMaterial({ map: stageTex(wd.color), roughness: 0.55 }), new T.MeshStandardMaterial({ color: 0x3a4466 })], s.O.x, s.h + 0.02, s.O.z); fl.castShadow = false; root.add(fl);
      const rim = mesh(new T.TorusGeometry(8.75, 0.12, 8, 80), M(new T.Color(wd.color).getHex(), { roughness: 0.4 }), s.O.x, s.h + 0.15, s.O.z); rim.rotation.x = Math.PI / 2; rim.castShadow = false; root.add(rim);
      for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.28; const d = mesh(new T.CylinderGeometry(0.12, 0.12, 0.05, 10), new T.MeshStandardMaterial({ color: 0xffffff, emissive: new T.Color(wd.color), emissiveIntensity: 0.6 }), s.O.x + Math.cos(a) * 8.2, s.h + 0.16, s.O.z + Math.sin(a) * 8.2); d.castShadow = false; root.add(d); }
    });
    const r = rnd(wd.id.length * 977 + 13);
    B.props.forEach(([k, n]) => {
      for (let i = 0; i < n; i++) {
        let x, z, ok = false;
        for (let t = 0; t < 30 && !ok; t++) { const a = r() * 6.28, d = 6 + Math.sqrt(r()) * (R0 - 6); x = Math.cos(a) * d; z = Math.sin(a) * d * 0.8; ok = dPath(x, z) > 6 && Hf(x, z) > 0 && ST.every((s) => Math.hypot(x - s.O.x, z - s.O.z) > 11); }
        if (!ok) continue;
        const pp = PROP[k](r); pp.position.set(x, Hf(x, z), z); pp.rotation.y = r() * 6.28; pp.scale.multiplyScalar(0.85 + r() * 0.5); root.add(pp);
      }
    });
    W.stations = [];
    ST.forEach((s, i) => {
      const L0 = (o.lessons || [])[i] || {};
      const p = s.p.clone(); p.y = Hf(p.x, p.z);
      const ring = mesh(new T.RingGeometry(2.6, 3, 56), new T.MeshBasicMaterial({ color: new T.Color(wd.color), transparent: true, opacity: 0.75, side: T.DoubleSide, depthWrite: false }), p.x, p.y + 0.1, p.z); ring.rotation.x = -Math.PI / 2; ring.castShadow = false; root.add(ring);
      W.tick((tt) => (ring.material.opacity = 0.4 + Math.sin(tt * 3 + i) * 0.3));
      const flag = grp(mesh(new T.CylinderGeometry(0.06, 0.06, 3.4, 8), 0xffffff, 0, 1.7, 0));
      const fl = mesh(new T.PlaneGeometry(1.1, 0.7), M(wd.color, { side: T.DoubleSide, emissive: new T.Color(wd.color), emissiveIntensity: 0.3 }), 0.55, 3, 0); flag.add(fl);
      W.tick((tt) => (fl.rotation.y = Math.sin(tt * 3 + i) * 0.25));
      const fp = p.clone().addScaledVector(s.sd, 2.6); flag.position.set(fp.x, Hf(fp.x, fp.z), fp.z); root.add(flag);
      const mk = new T.Object3D(); mk.position.set(fp.x, flag.position.y + 3.9, fp.z); root.add(mk);
      const Lb = label(mk, `<div class="tag"><b>${i + 1}. ${E.esc(L0.t || '')}</b><small>Урок ${L0.n || ''}${o.done && o.done[i] ? ' · ✓' : ''}</small></div>`, 'st', () => o.onStation && o.onStation(i));
      const stage = new T.Group(); stage.position.set(s.O.x, s.h + 0.14, s.O.z); stage.rotation.y = Math.atan2(s.sd.x, s.sd.z); root.add(stage);
      // a — вглубь сцены (от дороги), b — вбок; камера стоит со стороны дороги
      const rv = new T.Vector3(-s.sd.z, 0, s.sd.x);
      const at = (a, b, y = 0) => { const q = s.O.clone().addScaledVector(s.sd, a - 2).addScaledVector(rv, b); q.y = s.h + 0.14 + y; return q; };
      W.stations.push({ t: s.t, p, L: Lb, ring, flag, stage, O: s.O.clone().setY(s.h + 0.14), sd: s.sd.clone(), tg: s.tg.clone(), at, rv, yaw: Math.atan2(-s.sd.x, -s.sd.z), lesson: L0 });
    });
    W.blockers = [];
    const ob = OBST[wd.biome] || ['gate', 'rocks', 'logs'];
    W.stations.forEach((st, i) => {
      if (i >= N - 1 && !o.lastGate) return;
      if (o.complete || (o.done && o.done[i])) return;
      const t = st.t + 0.5 / (N + 1), p = route.getPoint(t); p.y = Hf(p.x, p.z);
      const tg = route.getTangent(t); tg.y = 0; tg.normalize();
      const k = ob[i % ob.length], obj = obstacle(k); obj.position.copy(p); obj.rotation.y = Math.atan2(tg.x, tg.z); root.add(obj);
      const mk = new T.Object3D(); mk.position.set(p.x, p.y + 3.6, p.z); root.add(mk);
      const Lb = label(mk, `<div class="tag"><b>${ic('lock')} Закрыто до конца урока ${i + 1}</b></div>`, 'st obst');
      W.blockers.push({ t, on: true, p, obj, L: Lb, i });
      if (W.blockers.length > 1) Lb.el.classList.add('later');
    });
    const gp = route.getPoint(0.985); gp.y = Hf(gp.x, gp.z); W.goalPos = gp;
    const goal = P.keyGoal(wd.color); goal.position.set(gp.x + 1.5, gp.y, gp.z - 2.5); root.add(goal);
    const gm = new T.Object3D(); gm.position.set(gp.x + 1.5, gp.y + 5, gp.z - 2.5); root.add(gm);
    label(gm, `<div class="tag"><b>🔑 Финиш</b><small>Ключ мира «${E.esc(wd.title)}»</small></div>`, 'st');
    await W.preload([o.hero, 'bit']);
    if (gen !== g0) return;
    heroA = await W.spawn(o.hero || 'heroB');
    if (gen !== g0) return;
    hero = heroA.obj; root.add(hero); W.hero = heroA;
    palA = await W.spawn('bit', { tint: o.palColor }); if (gen !== g0) return; root.add(palA.obj); W.pal = palA;
    const lv = o.complete ? N : (o.level || 0);
    const tt = o.complete ? 0.97 : Math.max(0.02, W.stations[Math.min(lv, N - 1)].t - 0.07);
    const hp = route.getPoint(tt), ahead = route.getPoint(Math.min(1, tt + 0.03));
    hero.position.set(hp.x, Hf(hp.x, hp.z), hp.z); hero.rotation.y = Math.atan2(ahead.x - hp.x, ahead.z - hp.z);
    palA.obj.position.set(hp.x - 1.6, Hf(hp.x - 1.6, hp.z + 1), hp.z + 1);
    follow.yaw = hero.rotation.y + Math.PI + 0.45; follow.dist = 11;
    snapCam = true;
    W.markStation(o.complete ? -1 : lv);
    W.onGround = (p) => goTo(p);
    o.ready && o.ready();
  };
  W.H = (x, z) => Hf(x, z);
  P.keyGoal = (color) => {
    const g = grp(); const gold = new T.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.85, roughness: 0.25, envMapIntensity: 1.4 });
    g.add(mesh(new T.CylinderGeometry(1.4, 1.7, 0.6, 32), M(0xf4efe4, { roughness: 0.5 }), 0, 0.3, 0));
    const k = new T.Group(); k.position.y = 2.6; g.add(k);
    const ringM = new T.Mesh(new T.TorusGeometry(0.55, 0.16, 16, 40), gold); ringM.position.y = 0.6; k.add(ringM);
    const shaft = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 1.6, 16), gold); shaft.position.y = -0.55; k.add(shaft);
    [[0.22, -1.1], [0.22, -0.8]].forEach(([x, y]) => { const t = new T.Mesh(new T.BoxGeometry(0.34, 0.14, 0.14), gold); t.position.set(x, y, 0); k.add(t); });
    k.traverse((c) => c.isMesh && (c.castShadow = true));
    const glow = new T.Mesh(new T.SphereGeometry(1.3, 24, 16), new T.MeshBasicMaterial({ color: new T.Color(color), transparent: true, opacity: 0.18, depthWrite: false })); glow.position.y = 2.6; g.add(glow);
    W.tick((t) => { k.rotation.y = t * 1.2; k.position.y = 2.6 + Math.sin(t * 2) * 0.15; glow.scale.setScalar(1 + Math.sin(t * 3) * 0.08); });
    return g;
  };
  function prop(k) {
    if (k === 'pond') return P.pond(2.2); if (k === 'rock') return grp(P.mountain(4)); if (k === 'crystal') return P.crystal(); if (k === 'tree') return P.tree(Math.random);
    return P[k] ? P[k]() : grp();
  }
  W.prop = prop;
  // Жолды бөгейтін кедергілер (ені ~10, жолға көлденең)
  function obstacle(k) {
    const g = new T.Group(), r = rnd(k.length * 31 + 7);
    const row = (n, f) => { for (let i = 0; i < n; i++) { const o = f(i, (i / (n - 1) - 0.5) * 10); g.add(o); } };
    if (k === 'logs') row(3, (i, x) => { const l = mesh(new T.CylinderGeometry(0.45, 0.5, 9, 12), M(0x6b4226, { roughness: 1 }), 0, 0.5 + i * 0.75, (i - 1) * 0.6); l.rotation.z = Math.PI / 2 + (r() - 0.5) * 0.15; l.rotation.y = (r() - 0.5) * 0.2; l.position.y = i === 2 ? 1.2 : 0.45; l.position.z = i === 2 ? 0 : (i - 0.5) * 0.9; return l; });
    else if (k === 'rocks' || k === 'crystals') row(6, (i, x) => { const m = k === 'rocks' ? P.rock(r, 0x8a8f9c) : P.crystal([0x2fd0ff, 0xc03bff][i % 2]); m.scale.setScalar(k === 'rocks' ? 1.6 + r() : 1.4); m.position.set(x, 0, (r() - 0.5) * 1.5); return m; });
    else if (k === 'thorns' || k === 'reeds') row(7, (i, x) => { const b = k === 'thorns' ? grp() : P.reed(r); if (k === 'thorns') { for (let j = 0; j < 5; j++) b.add(mesh(new T.IcosahedronGeometry(0.55 + r() * 0.3, 0), M(0x2d5a1e, { flatShading: true }), (r() - 0.5) * 1.2, 0.5 + r() * 0.8, (r() - 0.5) * 1.2)); for (let j = 0; j < 10; j++) { const c = mesh(new T.ConeGeometry(0.05, 0.4, 4), 0xd9c8a0, (r() - 0.5) * 1.6, 0.4 + r() * 1.3, (r() - 0.5) * 1.6); c.rotation.set(r() * 3, r() * 3, r() * 3); b.add(c); } } else b.scale.setScalar(1.8); b.position.set(x, 0, (r() - 0.5)); return b; });
    else if (k === 'dune') { const d = mesh(new T.SphereGeometry(5.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0xe9a23b, { roughness: 1 }), 0, -0.4, 0); d.scale.set(1.1, 0.45, 0.45); g.add(d); }
    else if (k === 'ice') row(5, (i, x) => { const m = mesh(new T.BoxGeometry(1.6, 1.6 + r() * 1.6, 1.4), new T.MeshStandardMaterial({ color: 0xbfe9ff, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }), x, 1, (r() - 0.5)); m.rotation.y = r(); return m; });
    else if (k === 'storm') { for (let i = 0; i < 5; i++) { const c = P.cloud(1.2); c.position.set((i - 2) * 2.2, 1.6 + r(), 0); c.traverse((o) => o.material && (o.material = M(0x6b7088, { roughness: 1 }))); g.add(c); } const bolt = mesh(new T.ConeGeometry(0.15, 1.6, 4), new T.MeshBasicMaterial({ color: 0xfff16b }), 0, 0.8, 0.3); g.add(bolt); }
    else { // gate
      const st = M(0x6c5a8f, { roughness: 0.8 });
      [-3.4, 3.4].forEach((x) => g.add(mesh(new T.BoxGeometry(0.9, 4.4, 0.9), st, x, 2.2, 0)));
      g.add(mesh(new T.BoxGeometry(7.8, 0.8, 1), st, 0, 4.6, 0));
      const door = mesh(new T.PlaneGeometry(5.9, 4.2), new T.MeshStandardMaterial({ color: 0x9b6cff, emissive: 0x6a3cff, emissiveIntensity: 0.6, transparent: true, opacity: 0.7, side: T.DoubleSide }), 0, 2.1, 0); door.castShadow = false; g.add(door); g.userData.door = door;
    }
    return g;
  }
  W.openBlocker = (i) => {
    const b = W.blockers.find((x) => x.i === i && x.on); if (!b) return false;
    b.on = false; if (b.L) W.unlabel(b.L); const nx = W.blockers.find((x) => x.on); if (nx && nx.L) nx.L.el.classList.remove('later');
    let e = 0; const o = b.obj, y0 = o.position.y;
    W.sparkle(b.p, 0x7cffb0, 40);
    const stop = W.tick((t, dt) => { e += dt; const k = Math.min(1, e / 1.4); o.position.y = y0 - k * k * 6; o.rotation.z = k * 0.3; o.scale.setScalar(1 - k * 0.6); if (k >= 1) { W.remove(o); stop(); } });
    return true;
  };
  W.markStation = (i) => W.stations.forEach((s, k) => s.L.el.classList.toggle('cur', k === i));
  W.updateStation = (i, sub) => { const s = W.stations[i]; if (s) s.L.el.querySelector('small').textContent = sub; };

  // ───── қозғалыс ─────
  let dest = null, destCb = null, snapCam = false;
  function goTo(p, cb, stop = 1.2) { if (destCb) { const c = destCb; destCb = null; c(false); } dest = { p: new T.Vector3(p.x, 0, p.z), stop }; destCb = cb || null; }
  W.goTo = (p, stop) => new Promise((res) => (hero ? goTo(p, res, stop) : res(false)));
  W.follow = follow;
  W.setHero = (p, yaw) => { if (!hero) return; hero.position.set(p.x, Hf(p.x, p.z), p.z); if (yaw != null) hero.rotation.y = yaw; };
  W.goStation = (i) => { const s = W.stations[i]; return W.goTo(new T.Vector3(s.p.x - 1, 0, s.p.z + 1.4), 0.5); };
  W.goEnd = () => W.goTo(route.getPoint(0.975), 0.4);
  W.heroPos = () => (hero ? hero.position.clone() : new T.Vector3());
  W.setJoy = (x, y) => joyVec.set(x, y);
  W.busyWalking = () => !!dest;
  function keys() {
    addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (mode === 'tale' && /Arrow|Space/.test(e.code)) e.preventDefault(); keysDown[e.code] = true; if (e.code === 'Space' || e.code === 'KeyE') W.onAction && W.onAction(); });
    addEventListener('keyup', (e) => (keysDown[e.code] = false));
    addEventListener('blur', () => Object.keys(keysDown).forEach((k) => (keysDown[k] = false)));
  }
  const fwd = new T.Vector3(), rgt = new T.Vector3(), mv = new T.Vector3(), camT = new T.Vector3(), camP = new T.Vector3(), dv = new T.Vector3(), lookT = new T.Vector3();
  let hold = null;
  // камера урока: смотрит на точку tgt с направления yaw; мышью можно крутить
  W.hold = (tgt, yaw, dist = 7, h = 3) => { if (!tgt) { hold = null; return; } hold = { tgt: tgt.clone(), yaw, dist, h }; };
  W.holding = () => hold;
  W.snap = () => { snapCam = true; };
  function heroStep(dt) {
    if (!hero) { cam.position.set(-20, 30, 60); cam.lookAt(0, 0, 0); return; }
    let ix = joyVec.x, iy = joyVec.y;
    if (keysDown.KeyW || keysDown.ArrowUp) iy += 1; if (keysDown.KeyS || keysDown.ArrowDown) iy -= 1;
    if (keysDown.KeyA || keysDown.ArrowLeft) ix -= 1; if (keysDown.KeyD || keysDown.ArrowRight) ix += 1;
    const len = Math.min(1, Math.hypot(ix, iy));
    mv.set(0, 0, 0);
    const speed = heroA.m.speed || 5;
    const manual = len > 0.08;
    if (manual) {
      if (dest) { const cb = destCb; dest = null; destCb = null; cb && cb(false); }
      fwd.set(-Math.sin(follow.yaw), 0, -Math.cos(follow.yaw)); rgt.set(-fwd.z, 0, fwd.x);
      mv.addScaledVector(fwd, iy).addScaledVector(rgt, ix).normalize().multiplyScalar(speed * len * dt);
    } else if (dest) {
      dv.set(dest.p.x - hero.position.x, 0, dest.p.z - hero.position.z); const L = dv.length();
      if (L <= dest.stop) { dest = null; const cb = destCb; destCb = null; cb && cb(true); }
      else mv.copy(dv).normalize().multiplyScalar(Math.min(L, speed * dt));
    }
    const moving = mv.lengthSq() > 1e-7;
    if (moving) {
      const nx = hero.position.x + mv.x, nz = hero.position.z + mv.z;
      const lim = W.blockers.reduce((m, b) => (b.on ? Math.min(m, b.t - 0.018) : m), 2);
      const okT = W.freeRoam || lim > 1.5 || routeT(nx, nz) <= Math.max(lim, routeT(hero.position.x, hero.position.z));
      if (Math.hypot(nx, nz * 1.3) < 78 && Hf(nx, nz) > -0.9 && okT) { hero.position.x = nx; hero.position.z = nz; }
      else if (!okT && W.onBlocked) W.onBlocked();
      const want = Math.atan2(mv.x, mv.z); let dr = want - hero.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); hero.rotation.y += dr * Math.min(1, dt * 10);
      if (!manual) { let dy = Math.atan2(-mv.x, -mv.z) - follow.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); follow.yaw += dy * dt * 1.4; }
    }
    hero.position.y = Hf(hero.position.x, hero.position.z);
    if (heroA.kind !== 'act' || moving) heroA.play(moving ? 'walk' : 'idle');
    if (palA) {
      dv.set(hero.position.x - palA.obj.position.x, 0, hero.position.z - palA.obj.position.z); const L = dv.length();
      const pm = L > 2.2; if (pm) { palA.obj.position.addScaledVector(dv.normalize(), Math.min(L - 2.2, speed * 1.1 * dt)); palA.obj.rotation.y = Math.atan2(dv.x, dv.z); }
      palA.obj.position.y = Hf(palA.obj.position.x, palA.obj.position.z); palA.play(pm ? 'walk' : 'idle');
    }
    if (hold) { camT.copy(hold.tgt); camP.set(camT.x + Math.sin(hold.yaw) * hold.dist, camT.y + hold.h, camT.z + Math.cos(hold.yaw) * hold.dist); }
    else {
    camT.set(hero.position.x, hero.position.y + 1.4, hero.position.z);
    camP.set(camT.x + Math.sin(follow.yaw) * follow.dist, camT.y + follow.h * (follow.dist / 11), camT.z + Math.cos(follow.yaw) * follow.dist);
    }
    const gy = Hf(camP.x, camP.z) + 1.5; if (camP.y < gy) camP.y = gy;
    if (snapCam) { cam.position.copy(camP); lookT.copy(camT); snapCam = false; } else { const k = 1 - Math.pow(hold ? 0.03 : 0.003, dt); cam.position.lerp(camP, k); lookT.lerp(camT, k); }
    cam.lookAt(lookT);
    W.sun.position.set(hero.position.x + 25, hero.position.y + 45, hero.position.z + 18); W.sun.target.position.copy(hero.position);
    W.onHeroMove && W.onHeroMove(hero.position);
  }
  W.carry = (obj) => { obj.userData.carried = true; const stop = W.tick((t) => { if (!obj.userData.carried || !hero) return stop(); obj.position.set(hero.position.x, hero.position.y + (heroA.m.carryY || 2.3) + Math.sin(t * 4) * 0.08, hero.position.z); obj.rotation.y += 0.03; }); };
  W.flyTo = (obj, to, dur = 0.6, arc = 2) => new Promise((res) => { const from = obj.position.clone(); let e = 0; const stop = W.tick((t, dt) => { e += dt; const k = Math.min(1, e / dur); obj.position.lerpVectors(from, to, k); obj.position.y += Math.sin(k * Math.PI) * arc; if (k >= 1) { stop(); res(); } }); });
  W.shake = (obj) => { const x0 = obj.position.x; let e = 0; const stop = W.tick((t, dt) => { e += dt; obj.position.x = x0 + Math.sin(e * 50) * 0.12 * Math.max(0, 1 - e / 0.4); if (e > 0.4) { obj.position.x = x0; stop(); } }); };
  W.pop = (obj, amt = 0.3) => { let e = 0; const s0 = obj.scale.x; const stop = W.tick((t, dt) => { e += dt; obj.scale.setScalar(s0 * (1 + Math.sin(Math.min(1, e / 0.3) * Math.PI) * amt)); if (e > 0.3) { obj.scale.setScalar(s0); stop(); } }); };
  W.sparkle = (p, c = 0xffd23f, n = 30) => {
    for (let i = 0; i < n; i++) {
      const s = new T.Mesh(new T.OctahedronGeometry(0.1), new T.MeshBasicMaterial({ color: [c, 0xffffff, 0xff2d78, 0x2fd0ff][i % 4] }));
      s.position.copy(p); s.position.y += 1; root.add(s);
      const v = new T.Vector3((Math.random() - 0.5) * 6, 4 + Math.random() * 5, (Math.random() - 0.5) * 6); let life = 0;
      const stop = W.tick((t, dt) => { life += dt; v.y -= 12 * dt; s.position.addScaledVector(v, dt); s.rotation.x += dt * 8; if (life > 1.4) { root.remove(s); stop(); } });
    }
  };
  W.celebrate = () => { if (!hero) return; W.sparkle(hero.position); heroA.once('act'); if (palA) palA.once('dance', 'idle', 2200); };
  W.mode = () => mode;
})();
