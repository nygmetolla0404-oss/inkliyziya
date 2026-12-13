// Сцена урока на площадке станции: предметы и персонажи из L.set, показ по шагам L.learn (голос Алдара + действия в 3D).
// Координаты (a, b): a — вглубь сцены от камеры, b — вбок (+ вправо). Локально в группе станции: x = −b, z = a − 2.
(function () {
  const T = THREE;
  const LEARN = (window.LEARN = {});
  const SMALL = new Set(['abacus', 'gears', 'printer', 'smartspeaker', 'headphones', 'mic', 'phone', 'speakers', 'keyboard', 'mouse', 'monitor']);
  const loc = (a, b, y = 0) => new T.Vector3(-b, y, a - 2);
  LEARN.loc = loc;
  // постамент для маленьких предметов
  function pedestal(h = 0.78, r = 0.42, col = 0x2b3a67) {
    const g = new T.Group();
    const m = TECH.mesh(new T.CylinderGeometry(r, r * 1.12, h, 40), TECH.gloss(col, { roughness: 0.35 }), 0, h / 2, 0); g.add(m);
    const top = TECH.mesh(new T.CylinderGeometry(r + 0.04, r + 0.04, 0.05, 40), TECH.gloss(0xf2c14e, { metalness: 0.5, roughness: 0.3 }), 0, h + 0.02, 0); g.add(top);
    g.userData.topY = h + 0.045; return g;
  }
  LEARN.pedestal = pedestal;
  // предмет на постаменте (если маленький)
  async function makeObj(kind, opt = {}) {
    const o = await TECH.make(kind, opt);
    let small = SMALL.has(kind);
    if (kind.startsWith('model:')) { const h = (o.userData.size && o.userData.size.y) || 0.5; small = h < 0.95; }
    if (!small || opt.floor) return o;
    const g = new T.Group(), p = pedestal(); g.add(p); o.position.y = p.userData.topY; g.add(o);
    g.userData = Object.assign({}, o.userData); g.userData.inner = o; g.userData.ped = p; g.userData.focusY = p.userData.topY + 0.3;
    return g;
  }
  LEARN.makeObj = makeObj;
  // экран-накладка для моделей без экрана (телевизор)
  function addOverlayScreen(o) {
    const s = o.userData.size || new T.Vector3(1, 1, 1);
    const sc = TECH.screen(s.x * 0.74, s.y * 0.6, 512); sc.mesh.position.set(0, s.y * 0.55, s.z / 2 + 0.01); o.add(sc.mesh); o.userData.screen = sc; return sc;
  }
  // ── собрать сцену ──
  LEARN.build = async (st, L) => {
    const set = { st, L, root: new T.Group(), objs: {}, actors: {}, tags: {}, marks: [] };
    st.stage.add(set.root);
    const jobs = L.set.map(async ([key, kind, a, b, opt]) => {
      try {
        if (kind.startsWith('actor:')) {
          const A = await W.spawn(kind.slice(6));
          A.obj.position.copy(loc(a, b)); A.obj.rotation.y = Math.PI; set.root.add(A.obj); A.home = loc(a, b); A.key = key;
          set.actors[key] = A; A.obj.userData.name = { kidG: 'Алия', kidB: 'Арман', teacher: 'Учитель', bit2: 'Робот' }[kind.slice(6)] || '';
          return;
        }
        const o = await makeObj(kind, opt || {});
        o.position.copy(loc(a, b)); o.rotation.y = kind === 'chair' ? 0 : Math.PI;
        o.userData.key = key; set.objs[key] = o; set.root.add(o);
      } catch (e) { console.warn('set', key, e); }
    });
    await Promise.all(jobs);
    // стул ставим к компьютеру
    const pc = set.objs.pc, ch = set.objs.chair;
    if (pc && ch && pc.userData.seat && pc.position.distanceTo(ch.position) < 2.4) { const s = pc.userData.seat.clone().applyAxisAngle(new T.Vector3(0, 1, 0), pc.rotation.y).add(pc.position); ch.position.set(s.x, 0, s.z); }
    if (set.objs.tv && !set.objs.tv.userData.screen) { const inner = set.objs.tv.userData.inner || set.objs.tv; addOverlayScreen(inner); set.objs.tv.userData.screen = inner.userData.screen; }
    set.objs.pc && set.objs.pc.userData.screen && set.objs.pc.userData.screen.set('off');
    set.stop = W.tick((t, dt) => TECH.anyTick(set.root, t, dt));
    // всё кликабельно для «Лупы»
    Object.values(set.objs).forEach((o) => W.click(o, () => LEARN.onInspect && LEARN.onInspect(o, set), null));
    Object.values(set.actors).forEach((A) => W.click(A.obj, () => LEARN.onInspect && LEARN.onInspect(A.obj, set), null));
    return set;
  };
  // мировая точка объекта/части
  const wp = (o, y) => { const v = new T.Vector3(); o.getWorldPosition(v); if (y != null) v.y += y; return v; };
  LEARN.wp = wp;
  function target(set, key, part) {
    let o = set.objs[key] || (set.actors[key] && set.actors[key].obj);
    if (o && part && o.userData.parts && o.userData.parts[part]) o = o.userData.parts[part];
    return o;
  }
  LEARN.target = target;
  const focusY = (o) => (o.userData.focusY != null ? o.userData.focusY : (() => { const b = new T.Box3().setFromObject(o); return Math.max(0.5, (b.max.y - b.min.y) * 0.55); })());
  LEARN.cam = (set, key, dist = 6, h = 3, part) => {
    const st = set.st; const o = target(set, key, part); if (!o) return;
    const p = part ? wp(o) : wp(o, focusY(o) * (o.scale.y || 1));
    W.hold(p, st.yaw, dist, h);
  };
  LEARN.wide = (set, dist = 12, h = 6) => { const st = set.st; W.hold(st.O.clone().add(new T.Vector3(0, 1, 0)).addScaledVector(st.sd, 0.2), st.yaw, dist, h); };

  // ── подсветка ──
  function glow(set, o, ms = 3200) {
    if (!o) return;
    const mats = [];
    o.traverse((c) => { if (c.isMesh && c.material) [].concat(c.material).forEach((m) => { if (m.emissive && !mats.includes(m)) mats.push(m); }); });
    mats.forEach((m) => { if (!m.userData.g0) m.userData.g0 = { c: m.emissive.getHex(), i: m.emissiveIntensity }; });
    // стрелка над объектом
    const b = new T.Box3().setFromObject(o), top = new T.Vector3((b.min.x + b.max.x) / 2, b.max.y + 0.35, (b.min.z + b.max.z) / 2);
    const ar = new T.Mesh(new T.ConeGeometry(0.12, 0.3, 16), new T.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffa000, emissiveIntensity: 0.8 })); ar.rotation.x = Math.PI; W.add(ar);
    const ring = new T.Mesh(new T.TorusGeometry(0.16, 0.025, 8, 24), new T.MeshBasicMaterial({ color: 0xffd23f })); ring.rotation.x = Math.PI / 2; W.add(ring);
    let e = 0; const stop = W.tick((t, dt) => {
      e += dt; const k = 0.5 + 0.5 * Math.sin(e * 7);
      mats.forEach((m) => { m.emissive.setHex(0xffc23a); m.emissiveIntensity = (m.userData.g0.i || 0) + 0.18 + k * 0.4; });
      ar.position.set(top.x, top.y + 0.15 + Math.abs(Math.sin(e * 4)) * 0.18, top.z); ring.position.set(top.x, top.y - 0.08, top.z); ring.scale.setScalar(1 + k * 0.4);
      if (e * 1000 > ms) { mats.forEach((m) => { m.emissive.setHex(m.userData.g0.c); m.emissiveIntensity = m.userData.g0.i; }); W.remove(ar); W.remove(ring); stop(); }
    });
  }
  LEARN.glow = glow;
  // ── 3D-подписи ──
  function tag(set, key, text, o) {
    o = o || target(set, key); if (!o) return;
    if (set.tags[key]) W.unlabel(set.tags[key]);
    const b = new T.Box3().setFromObject(o); const mk = new T.Object3D(); mk.position.set((b.min.x + b.max.x) / 2, b.max.y + 0.5, (b.min.z + b.max.z) / 2);
    W.add(mk); set.marks.push(mk);
    set.tags[key] = W.label(mk, `<div class="tag3"><b>${E.esc(text)}</b></div>`, 'note3d');
  }
  LEARN.tag = tag;
  LEARN.untag = (set) => { Object.values(set.tags).forEach((L) => W.unlabel(L)); set.tags = {}; set.marks.forEach((m) => W.remove(m)); set.marks = []; };
  // ── частицы: буквы, ноты, нули-единицы, пиксели ──
  const EMIT = { letters: ['А', 'Б', 'В', 'Г', 'Д', 'Ж'], notes: ['♪', '♫', '♬'], bits: ['0', '1'], digits: ['1', '2', '3', '5', '7', '9'], stars: ['⭐', '✨'], words: ['Абай', 'урок', 'текст', 'слово'], pixels: ['■'] };
  const EC = ['#ff3b5c', '#2f80ed', '#22c08b', '#ffb300', '#c03bff', '#00b7eb'];
  function sprite(txt, col) { const t = TECH.ctex(128, 128, (x) => { x.font = `900 ${txt.length > 2 ? 40 : 92}px "Nunito",Arial,"Apple Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = 'rgba(255,255,255,.95)'; x.strokeText(txt, 64, 70); x.fillStyle = col; x.fillText(txt, 64, 70); }); return new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); }
  function emit(set, o, kind, sec = 3.2) {
    if (!o) return; const list = EMIT[kind] || EMIT.stars; const c = wp(o, focusY(o) + 0.2);
    const calm = E.has('calm'); let e = 0, acc = 0; const parts = [];
    const stop = W.tick((t, dt) => {
      e += dt; acc += dt;
      if (e < sec && acc > (calm ? 0.3 : 0.12)) { acc = 0; const col = E.pick(EC); const s = kind === 'pixels' ? new T.Mesh(new T.BoxGeometry(0.16, 0.16, 0.16), new T.MeshStandardMaterial({ color: col, roughness: 0.3 })) : sprite(E.pick(list), col); s.scale.setScalar(kind === 'pixels' ? 1 : 0.42); s.position.copy(c); W.add(s); parts.push({ s, v: new T.Vector3((Math.random() - 0.5) * 1.4, 1 + Math.random() * 1.2, (Math.random() - 0.5) * 1.4), life: 0 }); }
      for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life += dt; p.s.position.addScaledVector(p.v, dt); p.v.y -= 0.25 * dt; if (p.s.material) p.s.material.opacity = Math.max(0, 1 - p.life / 2.2); p.s.rotation.y += dt * 2; if (p.life > 2.2) { W.remove(p.s); parts.splice(i, 1); } }
      if (e > sec && !parts.length) stop();
    });
  }
  LEARN.emit = emit;
  function flash(set, o) {
    const fx = E.$('#flash'); if (fx && !E.has('noflash')) { fx.classList.remove('on'); void fx.offsetWidth; fx.classList.add('on'); }
    E.tone(1800, 0, 0.06, 'square', 0.04);
    if (!o) return; const L = new T.PointLight(0xffffff, E.has('noflash') ? 0.6 : 3, 8); L.position.copy(wp(o, focusY(o))); W.add(L); setTimeout(() => W.remove(L), 220);
  }
  // ── передвижение персонажа по сцене ──
  function walkTo(set, A, toLocal, ctl, face) {
    return new Promise((res) => {
      const p0 = A.obj.position.clone(), d = toLocal.clone().sub(p0); d.y = 0; const L = d.length();
      if (L < 0.05) { if (face != null) A.obj.rotation.y = face; return res(); }
      const sp = (A.m && A.m.speed ? Math.min(2.2, A.m.speed * 0.5) : 1.6);
      A.play('walk'); A.obj.rotation.y = Math.atan2(d.x, d.z);
      let e = 0; const dur = L / sp;
      const stop = W.tick((t, dt) => {
        e += dt; const k = ctl && ctl.skip ? 1 : Math.min(1, e / dur);
        A.obj.position.lerpVectors(p0, toLocal, k);
        if (k >= 1) { stop(); A.play('idle'); if (face != null) A.obj.rotation.y = face; res(); }
      });
    });
  }
  LEARN.walkTo = walkTo;
  // точка «перед объектом» в локальных координатах сцены (со стороны камеры)
  function frontOf(set, o, dist = 0.9) { const p = o.position.clone(); p.z -= dist; p.y = 0; return p; }

  // ── выполнить одно действие ──
  async function act(set, d, ctl) {
    const [cmd, key, ...rest] = d; const o = target(set, key); const A = set.actors[key];
    switch (cmd) {
      case 'cam': return LEARN.cam(set, key, rest[0], rest[1], rest[2]);
      case 'walk': {
        if (!A) return; let to;
        if (Array.isArray(rest[0])) to = loc(rest[0][0], rest[0][1]);
        else { const t2 = target(set, rest[0]); if (!t2) return; to = frontOf(set, t2, t2.userData.kind === 'chair' ? 0.75 : 1.0); if (t2.userData.kind === 'chair') to.x += 0.55; }
        return walkTo(set, A, to, ctl, Math.PI);
      }
      case 'sit': {
        const ch = target(set, rest[0]); if (!A || !ch) return;
        await walkTo(set, A, ch.position.clone().add(new T.Vector3(0.55, 0, -0.1)), ctl);
        A.obj.position.set(ch.position.x, 0.02, ch.position.z - 0.02); A.obj.rotation.y = 0; A.play(A.acts.sit ? 'sit' : 'idle'); A.sitting = true;
        return;
      }
      case 'stand': { if (!A) return; A.play('idle'); A.sitting = false; const p = A.obj.position.clone(); p.x += 0.7; p.z -= 0.5; A.obj.rotation.y = Math.PI; await walkTo(set, A, p, ctl, Math.PI); return; }
      case 'play': { if (!A) return; if (A.sitting && rest[0] !== 'type') return; A.once(rest[0] || 'act', A.sitting ? 'sit' : 'idle'); return; }
      case 'type': { if (!A) return; const sc = o2screen(set, rest[0]); A.once('type', A.sitting ? 'sit' : 'idle', 1600); for (let i = 0; i < 6; i++) setTimeout(() => E.sfx.click(), i * 140); if (sc && sc.mode === 'off') sc.set('desktop'); return; }
      case 'glow': { const t2 = rest[0] ? target(set, key, rest[0]) : o; if (o && o.userData.open && rest[0] && ['cpu', 'ram', 'ssd', 'gpu', 'psu', 'fan'].includes(rest[0]) && !o.userData.isOpen) { o.userData.isOpen = true; await o.userData.open(); } if (rest[0] && o && o.userData.parts) LEARN.cam(set, key, ['cpu', 'ram', 'ssd', 'gpu', 'psu', 'fan'].includes(rest[0]) ? 2.6 : 3.4, 1.2, rest[0]); glow(set, t2); return; }
      case 'tag': return tag(set, key, rest[0]);
      case 'open': if (o && o.userData.open) { o.userData.isOpen = true; await o.userData.open(); } return;
      case 'close': if (o && o.userData.close) { o.userData.isOpen = false; await o.userData.close(); } return;
      case 'screen': { const sc = o2screen(set, key); if (sc) sc.set(rest[0], rest[1]); return; }
      case 'emit': return emit(set, o, rest[0]);
      case 'show': if (o) { o.visible = true; W.pop(o, 0.2); } return;
      case 'hide': if (o) o.visible = false; return;
      case 'spin': o && o.userData.spin && o.userData.spin(!!rest[0]); return;
      case 'light': o && o.userData.light && o.userData.light(rest[0]); return;
      case 'run': if (o && o.userData.run) await o.userData.run(rest[0], ctl && ctl.skip ? 6 : 1); return;
      case 'rgb': o && o.userData.rgb && o.userData.rgb(rest[0]); return;
      case 'flash': return flash(set, o);
      case 'print': if (o && o.userData.print) await o.userData.print(); return;
      default: console.warn('learn: нет действия', cmd);
    }
  }
  function o2screen(set, key) { const o = target(set, key); return o && (o.userData.screen || (o.userData.inner && o.userData.inner.userData.screen)); }
  LEARN.act = act;
  // ── проиграть шаги урока ──
  // o: {from, onStep(i, n, step), ctl}
  LEARN.play = async (set, o = {}) => {
    const L = set.L, steps = L.learn, ctl = (o.ctl = o.ctl || { skip: false, stop: false, i: o.from || 0 });
    while (ctl.i < steps.length && !ctl.stop) {
      const i = ctl.i, s = steps[i]; ctl.skip = false;
      o.onStep && o.onStep(i, steps.length, s);
      const voice = E.guide.say(s.say);
      const acts = (async () => { for (const d of s.do) { if (ctl.stop) return; await act(set, d, ctl); if (d[0] !== 'cam') await E.sleep(ctl.skip ? 0 : 250); } })();
      await Promise.all([voice, acts]);
      if (ctl.stop) break;
      if (ctl.jump != null) { ctl.i = ctl.jump; ctl.jump = null; continue; }
      if (ctl.wait) await new Promise((r) => (ctl.resume = r));
      if (ctl.jump != null) { ctl.i = ctl.jump; ctl.jump = null; continue; }
      await E.sleep(ctl.skip ? 50 : 700);
      ctl.i++;
    }
    return !ctl.stop;
  };
  // вернуть сцену в исходное положение (для повтора)
  LEARN.reset = (set) => {
    LEARN.untag(set);
    Object.values(set.actors).forEach((A) => { A.obj.position.copy(A.home); A.obj.rotation.y = Math.PI; A.play('idle'); A.sitting = false; });
    Object.values(set.objs).forEach((o) => { const sc = o.userData.screen; if (sc && o.userData.kind !== 'easel' && o.userData.kind !== 'photo' && o.userData.kind !== 'textboard') sc.set(o.userData.kind === 'aibox' ? 'ai' : 'off', o.userData.kind === 'aibox' ? [] : undefined); if (o.userData.isOpen && o.userData.close) { o.userData.close(); o.userData.isOpen = false; } o.userData.light && o.userData.light(o.userData.kind === 'traffic' ? 'red' : 0); o.userData.spin && o.userData.spin(false); o.userData.rgb && o.userData.rgb([0, 0, 0]); o.userData.reset && o.userData.reset(); });
  };
  LEARN.dispose = (set) => { if (!set) return; LEARN.untag(set); set.stop && set.stop(); W.remove(set.root); };
})();
