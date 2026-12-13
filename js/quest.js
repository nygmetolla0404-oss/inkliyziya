// Миссии прямо в 3D-мире: герой ходит по площадке станции, берёт и носит предметы, включает лампы, проходит ворота, программирует черепашку.
// Каждое 3D-действие продублировано кнопками в панели (клавиатура, одна кнопка, звуковой режим).
(function () {
  const T = THREE;
  const Q = (window.QUEST = {});
  const loc = (a, b, y) => LEARN.loc(a, b, y);
  const esc = (s) => E.esc(s);
  const H = () => window.DATA.HINTS || {};
  let S = null; // текущая миссия
  // ───── общие помощники ─────
  function begin(ctx) {
    const g = new T.Group(); ctx.st.stage.add(g);
    S = { ctx, g, offs: [], labels: [], world: [], tries: 0, hints: 0, holding: null, busy: false, done: false, hidden: [] };
    W.freeRoam = true;
    return S;
  }
  function end() {
    if (!S) return; const s = S; S = null;
    s.offs.forEach((f) => f()); s.labels.forEach((L) => W.unlabel(L)); s.world.forEach((o) => W.remove(o)); W.remove(s.g);
    s.hidden.forEach((o) => (o.visible = true));
    s.cleanup && s.cleanup();
    W.freeRoam = false;
  }
  Q.abort = () => { if (S) { const r = S.resolve; end(); r && r(null); } };
  const toW = (p) => S.ctx.st.stage.localToWorld(p.clone());
  const faceYaw = () => S.ctx.st.stage.rotation.y + Math.PI;
  function hideSet(keep = []) {
    const set = S.ctx.set; if (!set) return;
    Object.entries(set.objs).forEach(([k, o]) => { if (!keep.includes(k) && o.visible) { o.visible = false; S.hidden.push(o); } });
    Object.entries(set.actors).forEach(([k, A]) => { if (!keep.includes(k) && A.obj.visible) { A.obj.visible = false; S.hidden.push(A.obj); } });
  }
  function put(o, a, b, y = 0) { o.position.copy(loc(a, b, y)); o.rotation.y = Math.PI; S.g.add(o); return o; }
  function heightOf(o) { const b = new T.Box3().setFromObject(o); return b.isEmpty() ? 1 : b.max.y - b.min.y; }
  function fit(o, max = 1) { const b = new T.Box3().setFromObject(o), s = b.getSize(new T.Vector3()); const k = max / Math.max(s.x, s.y, s.z, 0.01); if (k < 1) o.scale.multiplyScalar(k); return o; }
  function lab(o, html, cls = '', y) {
    const mk = new T.Object3D(); mk.position.y = y != null ? y : heightOf(o) / (o.scale.y || 1) + 0.25; o.add(mk);
    const L = W.label(mk, html, 'ql ' + cls); S.labels.push(L); return L;
  }
  function relabel(L, html, cls) { if (!L) return; L.el.innerHTML = html; if (cls != null) L.el.className = 'lbl3d ql ' + cls; }
  function click(o, fn, hover = true) { const off = W.click(o, (h) => { if (!S || S.busy) return; fn(h); }, hover ? (on) => { o.userData._hov = on; } : null); S.offs.push(off); }
  function good(text) { E.sfx.ok(); if (W.hero) W.sparkle(W.hero.obj.position, 0x7cffb0, 16); if (text !== false) E.guide.say(text || E.pick(['good1', 'good2', 'good3', 'good4'])); }
  function bad(text) { S.tries++; E.sfx.bad(); if (W.pal) W.pal.once('no'); E.guide.say(text || (E.has('gentle') ? 'try2' : E.pick(['try1', 'try2', 'try3']))); if (S.tries >= 3 && !S.autoHinted) { S.autoHinted = true; setTimeout(() => S && hint(), 2600); } }
  function finish() {
    if (!S || S.done) return; S.done = true; const s = S; E.sfx.win(); W.celebrate(); E.confetti(36);
    setTimeout(() => { const r = s.resolve; const res = { tries: s.tries, hints: s.hints }; if (S === s) end(); r && r(res); }, 1600);
  }
  function hint() { if (!S) return; S.hints++; const t = H()[S.m.type]; if (t) E.guide.say(t); S.hintFx && S.hintFx(); }
  Q.hint = () => hint();
  // герой идёт к локальной точке сцены (останавливается перед ней)
  async function heroTo(p, front = 0.95) { if (!W.hero) return; const q = p.clone(); q.z -= front; S.busy = true; await W.goTo(toW(q), 0.25); if (S) S.busy = false; if (W.hero) W.hero.obj.rotation.y = S ? S.ctx.st.stage.rotation.y : 0; }
  // взять предмет: летит на голову герою
  async function pick(item) {
    if (S.holding && S.holding !== item) await giveBack(S.holding);
    const t = item.userData.thing; await heroTo(item.userData.home);
    if (!S) return; E.sfx.pick(); W.add(t); t.scale.setScalar(t.userData.s0 * 0.6); W.carry(t); S.holding = item; item.userData.inHand = true; W.hero && W.hero.once('act');
    syncUI();
  }
  // положить в точку (мировую)
  async function drop(item, local, scale = 0.75) {
    const t = item.userData.thing; t.userData.carried = false; const to = toW(local);
    await W.flyTo(t, to, 0.5, 1); t.rotation.y = faceYaw(); t.scale.setScalar(t.userData.s0 * scale); E.sfx.drop(); S.holding = null; item.userData.inHand = false;
  }
  async function giveBack(item) {
    const t = item.userData.thing; t.userData.carried = false; const home = item.userData.thingHome;
    await W.flyTo(t, toW(home), 0.6, 1.4); item.userData.slotG.add(t); t.position.copy(item.userData.thingLocal); t.rotation.set(0, 0, 0); t.scale.setScalar(t.userData.s0); S.holding = null; item.userData.inHand = false; syncUI();
  }
  // предмет на постаменте; t — то, что носим
  async function item(kind, label, a, b, o = {}) {
    let thing;
    if (kind.startsWith('card:') || kind.startsWith('num:') || kind.startsWith('code:') || kind.startsWith('layer:')) thing = await TECH.make(kind, { label });
    else { thing = await TECH.make(kind, {}); fit(thing, o.max || 0.9); }
    const g = new T.Group(); put(g, a, b);
    let base = null;
    if (!(kind.startsWith('card:') || kind.startsWith('code:') || kind.startsWith('layer:'))) { base = LEARN.pedestal(0.7, 0.4, o.ped || 0xffffff); g.add(base); thing.position.y = base.userData.topY; }
    g.add(thing); thing.userData.s0 = thing.scale.x;
    g.userData = { kind, label, thing, home: g.position.clone(), slotG: g, thingLocal: thing.position.clone(), thingHome: g.position.clone().add(thing.position), base };
    thing.userData.name = label;
    g.userData.L = lab(g, `<b>${esc(label)}</b>`, 'item', heightOf(g) + 0.15);
    return g;
  }
  function row(n, a = 0.7, sp = 1.9, maxPerRow = 6) {
    const out = []; const rows = Math.ceil(n / maxPerRow);
    for (let i = 0; i < n; i++) { const r = Math.floor(i / maxPerRow), k = Math.min(maxPerRow, n - r * maxPerRow), j = i - r * maxPerRow; out.push([a - r * 1.3 + (j % 2 ? 0.15 : 0), (j - (k - 1) / 2) * sp]); }
    return rows > 1 ? out.map(([x, y]) => [x + 1.3, y]) : out;
  }
  // табличка-доска с текстом на холсте
  function board(w, h, draw, px = 1024, legs = true, draw2) { if (draw2) draw = draw2; const sc = TECH.screen(w, h, px); sc.set('draw', draw); const g = new T.Group(); const fr = TECH.box(w + 0.16, h + 0.16, 0.08, TECH.gloss(0x2b3550), 0.04); g.add(fr); sc.mesh.position.z = 0.045; g.add(sc.mesh); if (legs) [-1, 1].forEach((s) => { const l = TECH.mesh(new T.CylinderGeometry(0.04, 0.05, 1.4, 10), TECH.metal(), s * (w / 2 - 0.2), -h / 2 - 0.7, -0.02); g.add(l); }); g.userData.screen = sc; g.userData.redraw = (d) => sc.set('draw', d || draw); return g; }
  function qBoard(text, a = 5.4, b = 0, w = 3.4, h = 1.1, y = 2.2, legs = true) {
    const g = board(w, h, null, 1024, legs,  (x, W2, H2) => { const gr = x.createLinearGradient(0, 0, W2, H2); gr.addColorStop(0, '#2f80ed'); gr.addColorStop(1, '#8e6cf0'); x.fillStyle = gr; x.fillRect(0, 0, W2, H2); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = TECH.fitText(x, text, W2 * 0.9, H2 * 0.85, H2 * 0.34); f.lines.forEach((l, i) => x.fillText(l, W2 / 2, H2 / 2 + (i - (f.lines.length - 1) / 2) * f.size * 1.15)); });
    put(g, a, b, y); return g;
  }
  // ── панель миссии: заголовок, кнопки-дубли ──
  let uiFn = null;
  function syncUI() { uiFn && uiFn(); }
  function ui(render) { uiFn = () => { const el = S && S.ctx.ui; if (!el) return; el.innerHTML = render(); E.$$('[data-a]', el).forEach((b) => (b.onclick = () => { if (!S || S.busy) return; S.act && S.act(b.dataset.a, b); })); }; syncUI(); }
  const btn = (a, html, cls = '', extra = '') => `<button class="qb ${cls}" type="button" data-a="${esc(a)}" ${extra}>${html}</button>`;
  const PAT = ['●', '▲', '■', '★', '◆', '♥'];

  // камера охватывает все видимые предметы миссии (ничего не уходит за край экрана)
  function frame(extra = []) {
    if (!S) return; const st = S.ctx.st, stage = st.stage, lb = new T.Box3(), wb = new T.Box3(), v = new T.Vector3(); stage.updateMatrixWorld(true);
    const add = (o) => { if (!o || !o.visible) return; wb.setFromObject(o); if (wb.isEmpty()) return; for (let i = 0; i < 8; i++) { v.set(i & 1 ? wb.max.x : wb.min.x, i & 2 ? wb.max.y : wb.min.y, i & 4 ? wb.max.z : wb.min.z); lb.expandByPoint(stage.worldToLocal(v.clone())); } };
    S.g.children.forEach(add); if (S.ctx.set) S.ctx.set.root.children.forEach(add); extra.forEach(add);
    if (lb.isEmpty()) return LEARN.wide(S.ctx.set || { st }, 12.5, 6.2);
    const c = lb.getCenter(new T.Vector3()), sz = lb.getSize(new T.Vector3());
    const pw = innerWidth > 900 ? Math.min(430, innerWidth * 0.34) : 0, asp = Math.max(0.5, (innerWidth - pw) / innerHeight), vf = (50 * Math.PI) / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * asp);
    const dW = (sz.x / 2) / Math.tan(hf / 2), dH = (sz.y * 0.75 + sz.z * 0.35) / Math.tan(vf / 2);
    const dist = Math.max(5.5, Math.max(dW, dH) * 1.12 + sz.z * 0.5);
    const tgt = stage.localToWorld(new T.Vector3(c.x, Math.min(c.y, 1.6), c.z));
    W.hold(tgt, st.yaw, dist, dist * 0.42);
  }
  Q.frame = () => frame();
  // ───── типы миссий ─────
  const M = {};
  // Сортировка по ящикам: взять предмет → отнести в ящик
  function binObj(name, col, i) {
    const g = new T.Group(), c = new T.Color(col), m = TECH.gloss(c.getHex(), { roughness: 0.35 }), w = 2.2, d = 1.2, h = 0.7;
    g.add(TECH.mesh(new T.BoxGeometry(w, 0.08, d), m, 0, 0.04, 0));
    [[0, h / 2, d / 2, w, h, 0.08], [0, h / 2, -d / 2, w, h, 0.08], [w / 2, h / 2, 0, 0.08, h, d], [-w / 2, h / 2, 0, 0.08, h, d]].forEach(([x, y, z, sx, sy, sz]) => g.add(TECH.mesh(new T.BoxGeometry(sx, sy, sz), m, x, y, z)));
    const t = TECH.ctex(512, 160, (x) => { x.fillStyle = '#fff'; TECH.rr(x, 6, 6, 500, 148, 30); x.fill(); x.fillStyle = col; x.font = '900 64px Nunito,Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = TECH.fitText(x, (E.has('pattern') ? PAT[i] + ' ' : '') + name, 470, 130, 64); x.font = `900 ${f.size}px Nunito,Arial`; f.lines.forEach((l, k) => x.fillText(l, 256, 82 + (k - (f.lines.length - 1) / 2) * f.size * 1.1)); });
    const sign = new T.Mesh(new T.PlaneGeometry(1.9, 0.6), new T.MeshBasicMaterial({ map: t })); sign.position.set(0, h + 0.5, d / 2 - 0.1); g.add(sign);
    [-0.8, 0.8].forEach((x) => g.add(TECH.mesh(new T.CylinderGeometry(0.03, 0.03, 0.6, 8), TECH.metal(), x, h + 0.2, d / 2 - 0.12)));
    g.userData.n = 0; return g;
  }
  M.sort = async (m) => {
    hideSet();
    let items = m.items.slice(); if (E.has('fewer')) items = E.shuffle(items).filter((x, i, a) => a.filter((y) => y[2] === x[2]).indexOf(x) < 2);
    const bins = m.bins.map(([n, c], i) => { const b = binObj(n, c, i); put(b, 3.6, (i - (m.bins.length - 1) / 2) * 3.1); b.userData.i = i; b.userData.name = n; return b; });
    const pos = row(items.length, 0.6, 1.75);
    const its = await Promise.all(E.shuffle(items).map(([k, l, bin], i) => item(k, l, pos[i][0], pos[i][1]).then((g) => ((g.userData.bin = bin), g))));
    let left = its.length;
    const pickIt = async (g) => { if (g.userData.placed) return; await pick(g); };
    const toBin = async (b) => {
      const it = S.holding; if (!it) { E.guide.say('carry_tip'); return; }
      await heroTo(b.position, 1.2); if (!S) return;
      if (it.userData.bin === b.userData.i) {
        const k = b.userData.n++; await drop(it, b.position.clone().add(new T.Vector3((k % 3 - 1) * 0.6, 0.25, (Math.floor(k / 3) - 0.5) * 0.4)), 0.55);
        it.userData.placed = true; W.unlabel(it.userData.L); S.labels.splice(S.labels.indexOf(it.userData.L), 1); left--; good(left ? 'good' + (1 + (left % 4)) : false); syncUI();
        if (!left) finish();
      } else { bad('wrong_bin'); await giveBack(it); }
    };
    its.forEach((g) => click(g, () => pickIt(g)));
    bins.forEach((b) => click(b, () => toBin(b)));
    S.hintFx = () => { const it = S.holding || its.find((g) => !g.userData.placed); if (!it) return; LEARN.glow(null, S.holding ? bins[it.userData.bin] : it.userData.thing, 3000); };
    S.act = (a) => { const [t, i] = a.split(':'); if (t === 'i') pickIt(its[+i]); else toBin(bins[+i]); };
    ui(() => `<div class="qrow"><small>Предметы:</small>${its.map((g, i) => g.userData.placed ? '' : btn('i:' + i, esc(g.userData.label), S.holding === g ? 'on' : '')).join('')}</div>
      <div class="qrow"><small>${S.holding ? 'Куда положить «' + esc(S.holding.userData.label) + '»?' : 'Ящики:'}</small>${bins.map((b, i) => btn('b:' + i, (E.has('pattern') ? PAT[i] + ' ' : '') + esc(b.userData.name), 'bin', `style="--c:${m.bins[i][1]}"`)).join('')}</div>`);
  };
  // Двоичные лампочки: горит — 1, не горит — 0
  M.bits = async (m) => {
    hideSet();
    const n = m.n || 4, vals = [...Array(n)].map((_, i) => 2 ** (n - 1 - i)), on = vals.map(() => false);
    const sum = () => vals.reduce((a, v, i) => a + (on[i] ? v : 0), 0);
    const disp = board(3.2, 1.2, (x, W2, H2) => { x.fillStyle = '#0b1530'; x.fillRect(0, 0, W2, H2); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7cffb0'; x.font = `900 ${H2 * 0.36}px Menlo,monospace`; x.fillText(on.map((v) => (v ? '1' : '0')).join(' '), W2 / 2, H2 * 0.34); x.fillStyle = '#fff'; x.font = `800 ${H2 * 0.2}px Nunito,Arial`; x.fillText(`Число: ${sum()}   ·   Цель: ${m.target}`, W2 / 2, H2 * 0.76); });
    put(disp, 4.8, 0, 2.1);
    const bulbs = vals.map((v, i) => {
      const g = new T.Group(); put(g, 2.4, (i - (n - 1) / 2) * 1.7);
      const p = LEARN.pedestal(0.9, 0.38); g.add(p);
      const glass = new T.Mesh(new T.SphereGeometry(0.34, 32, 24), new T.MeshPhysicalMaterial({ color: 0xfff6d0, emissive: 0xffc23a, emissiveIntensity: 0, roughness: 0.1, transparent: true, opacity: 0.85, envMapIntensity: 1.4 })); glass.position.y = 1.4; g.add(glass);
      g.add(TECH.mesh(new T.CylinderGeometry(0.16, 0.18, 0.22, 20), TECH.metal(0xb8c0cc), 0, 1.05, 0));
      const L = new T.PointLight(0xffd36b, 0, 3.5); L.position.y = 1.4; g.add(L);
      g.userData = { glass, L, i };
      g.userData.lb = lab(g, `<b class="bv">${v}</b>`, 'bit', 0.55);
      click(g, () => toggle(i));
      return g;
    });
    const draw = () => { bulbs.forEach((g, i) => { g.userData.glass.material.emissiveIntensity = on[i] ? 1.6 : 0; g.userData.L.intensity = on[i] ? 1.4 : 0; relabel(g.userData.lb, `<b class="bv">${vals[i]}</b><small>${on[i] ? '1' : '0'}</small>`, 'bit' + (on[i] ? ' on' : '')); }); disp.userData.redraw(); syncUI(); };
    const toggle = async (i) => { await heroTo(bulbs[i].position, 0.9); if (!S) return; on[i] = !on[i]; E.sfx.click(); W.hero && W.hero.once('act'); draw(); if (sum() === m.target) { good(); finish(); } };
    S.hintFx = () => vals.forEach((v, i) => { if (((m.target & v) > 0) !== on[i]) LEARN.glow(null, bulbs[i], 3000); });
    S.act = (a) => toggle(+a);
    ui(() => `<div class="qrow"><small>Лампочки (нажми, чтобы включить):</small>${vals.map((v, i) => btn(i, `💡 ${v} — ${on[i] ? 'горит (1)' : 'не горит (0)'}`, on[i] ? 'on' : '')).join('')}</div><p class="qnote">Сейчас: <b>${sum()}</b> · Нужно: <b>${m.target}</b></p>`);
    draw();
  };
  // Точный запрос: отнести главные слова в строку поиска
  function wordBlock(w, col = '#2f80ed') { const t = TECH.ctex(512, 170, (x) => { x.fillStyle = '#fff'; TECH.rr(x, 4, 4, 504, 162, 40); x.fill(); x.lineWidth = 12; x.strokeStyle = col; x.stroke(); x.fillStyle = '#14213d'; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = TECH.fitText(x, w, 460, 140, 80); x.font = `900 ${f.size}px Nunito,Arial`; f.lines.forEach((l, k) => x.fillText(l, 256, 90 + (k - (f.lines.length - 1) / 2) * f.size)); }); const g = new T.Group(); const m = TECH.mesh(TECH.rbox(1.5, 0.52, 0.16, 0.06), TECH.gloss(new T.Color(col).getHex(), { roughness: 0.3 })); m.position.y = 0.32; m.rotation.x = -0.25; g.add(m); const f = new T.Mesh(new T.PlaneGeometry(1.42, 0.47), new T.MeshBasicMaterial({ map: t })); f.position.set(0, 0.32 + 0.02, 0.085); f.rotation.x = -0.25; f.position.z += 0; g.add(f); const b = f.clone(); b.rotation.y = Math.PI; b.position.z = -0.085; g.add(b); g.userData.name = w; return g; }
  function bigButton(text, col = 0xff4d4d) { const g = new T.Group(); const p = LEARN.pedestal(0.8, 0.45); g.add(p); const b = TECH.mesh(new T.CylinderGeometry(0.32, 0.36, 0.16, 40), TECH.gloss(col), 0, p.userData.topY + 0.08, 0); g.add(b); g.userData.cap = b; g.userData.press = () => TECH.tween(0.25, (k) => (b.position.y = p.userData.topY + 0.08 - Math.sin(k * Math.PI) * 0.06)); g.userData.name = text; return g; }
  M.query = async (m) => {
    hideSet();
    let words = m.words.slice(); if (E.has('fewer')) words = words.filter((w) => w[1]).concat(words.filter((w) => !w[1]).slice(0, 2));
    const kiosk = await TECH.make('kiosk'); put(kiosk, 4.2, 0); const sc = kiosk.userData.screen; const chosen = [];
    const showQ = () => sc.set('query', chosen.map((g) => g.userData.w).join(' '));
    showQ(); lab(kiosk, `<b>${esc(m.goal)}</b>`, 'goal', 2.75);
    const tray = new T.Group(); put(tray, 3.0, 0); tray.add(TECH.mesh(new T.BoxGeometry(4.8, 0.7, 0.6), TECH.gloss(0x2b3a67), 0, 0.35, 0));
    const pos = row(words.length, 0.5, 1.6, 7);
    const blocks = E.shuffle(words).map(([w, ok], i) => { const g = wordBlock(w); const holder = new T.Group(); put(holder, pos[i][0], pos[i][1]); const p = LEARN.pedestal(0.6, 0.34); holder.add(p); g.position.y = p.userData.topY; holder.add(g); g.userData.s0 = 1; holder.userData = { w, ok, thing: g, home: holder.position.clone(), slotG: holder, thingLocal: g.position.clone(), thingHome: holder.position.clone().add(g.position) }; click(holder, () => add(holder)); click(g, () => (holder.userData.inQ ? remove(holder) : add(holder))); return holder; });
    const relay = () => chosen.forEach((h, k) => { const t = h.userData.thing; const p = loc(3.0, (k - (chosen.length - 1) / 2) * 1.4, 0.72); W.flyTo(t, toW(p), 0.3, 0.2); });
    async function add(h) { if (h.userData.inQ) return remove(h); await pick(h); if (!S) return; await heroTo(loc(3.0, 0), 1.0); if (!S) return; h.userData.inQ = true; chosen.push(h); await drop(h, loc(3.0, (chosen.length - 1 - (chosen.length - 1) / 2) * 1.4, 0.72), 1); relay(); showQ(); syncUI(); }
    async function remove(h) { if (!h.userData.inQ) return; chosen.splice(chosen.indexOf(h), 1); h.userData.inQ = false; await giveBack(h); relay(); showQ(); syncUI(); }
    const go = bigButton('Найти'); put(go, 2.6, 3.4); lab(go, '<b>🔍 Найти</b>', 'btn3', 1.5);
    const find = async () => {
      await heroTo(go.position, 0.9); if (!S) return; go.userData.press(); E.sfx.click();
      const need = words.filter((w) => w[1]).map((w) => w[0]).sort().join('|'), got = chosen.map((h) => h.userData.w).sort().join('|');
      if (got === need) { sc.set('results', [[m.goal.replace('?', '') + ' — ответ найден', 'энциклопедия'], ['Интересные факты', 'научный журнал'], ['Картинки по запросу', 'фотобанк']]); good(); finish(); }
      else if (chosen.some((h) => !h.userData.ok)) bad('Убери лишние слова: вежливые слова поисковику не нужны.');
      else bad('Не хватает главного слова. Подумай, о чём вопрос.');
    };
    click(go, find);
    S.hintFx = () => blocks.forEach((h) => { if (h.userData.ok !== !!h.userData.inQ) LEARN.glow(null, h.userData.thing, 3000); });
    S.act = (a) => (a === 'go' ? find() : blocks[+a].userData.inQ ? remove(blocks[+a]) : add(blocks[+a]));
    ui(() => `<p class="qnote">Вопрос: <b>${esc(m.goal)}</b></p><div class="qrow"><small>Слова:</small>${blocks.map((h, i) => btn(i, esc(h.userData.w), h.userData.inQ ? 'on' : '')).join('')}</div><div class="qrow"><small>Строка поиска: «${esc(chosen.map((h) => h.userData.w).join(' '))}»</small>${btn('go', '🔍 Найти', 'go')}</div>`);
  };
  // Ворота с ответами: пройти через правильные
  function gateObj(col, emoji, text) {
    const g = new T.Group(), st = TECH.gloss(col, { roughness: 0.3 });
    [-1, 1].forEach((s) => g.add(TECH.mesh(TECH.rbox(0.4, 3, 0.4, 0.08), st, s * 1.2, 1.5, 0)));
    g.add(TECH.mesh(TECH.rbox(2.9, 0.4, 0.5, 0.1), st, 0, 3.1, 0));
    const pl = new T.Mesh(new T.PlaneGeometry(2.0, 2.9), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.28, side: T.DoubleSide, depthWrite: false })); pl.position.y = 1.45; g.add(pl);
    const t = TECH.cardTex(emoji, text, { border: '#' + new T.Color(col).getHexString() }); const card = new T.Mesh(new T.PlaneGeometry(1.25, 1.25), new T.MeshBasicMaterial({ map: t, transparent: true })); card.position.set(0, 4.05, 0.05); g.add(card);
    g.userData.pl = pl; return g;
  }
  M.gates = async (m) => {
    hideSet();
    let opts = m.tf ? [['card:✅', 'Верно'], ['card:❌', 'Неверно']] : m.opts.map((o) => o.slice());
    let ans = m.a; if (!m.tf && E.has('fewer') && opts.length > 2) { const keep = [ans, (ans + 1) % opts.length]; opts = keep.map((k) => m.opts[k]); ans = 0; }
    const cols = [0x2f80ed, 0xff8a00, 0xc03bff, 0x22c08b];
    qBoard(m.q, 6.4, 0, 5.2, 1.3, 5.4, false);
    const gates = opts.map(([k, txt], i) => { const g = gateObj(m.tf ? (i ? 0xff5a5a : 0x22c08b) : cols[i], k.slice(5), txt); put(g, 3.0, (i - (opts.length - 1) / 2) * 3.8); g.userData.i = i; g.userData.txt = txt; click(g, () => pass(i)); return g; });
    const pass = async (i) => {
      const g = gates[i]; await heroTo(g.position, 1.0); if (!S) return;
      if (i === ans) { S.busy = true; await W.goTo(toW(g.position.clone().add(new T.Vector3(0, 0, 1.6))), 0.2); if (!S) return; S.busy = false; g.userData.pl.material.color.set(0x7cffb0); g.userData.pl.material.opacity = 0.6; good(); finish(); }
      else { g.userData.pl.material.color.set(0xff3030); W.shake(g); bad(m.tf ? null : 'not_this'); setTimeout(() => S && g.userData.pl.material.color.set(m.tf ? (i ? 0xff5a5a : 0x22c08b) : cols[i]), 900); }
    };
    S.hintFx = () => LEARN.glow(null, gates[ans], 3000);
    S.act = (a) => pass(+a);
    ui(() => `<p class="qnote"><b>${esc(m.q)}</b></p><div class="qrow">${gates.map((g, i) => btn(i, '🚪 ' + esc(g.userData.txt))).join('')}</div>`);
  };
  // Порядок: расставить по постаментам 1, 2, 3…
  M.order = async (m) => {
    hideSet();
    const k = m.items.length, isCode = m.items[0][0].startsWith('code:'), isLayer = !!m.layers;
    const slots = m.items.map((_, i) => {
      const g = new T.Group();
      if (isCode) { put(g, 4.2, 0, 3.0 - i * 0.55); const back = TECH.mesh(new T.BoxGeometry(2.4, 0.48, 0.05), new T.MeshStandardMaterial({ color: 0x2b3550, transparent: true, opacity: 0.6 }), 0, 0.24, -0.05); g.add(back); g.userData.L = lab(g, `<b class="num">${i + 1}</b>`, 'slotn', 0.24); g.userData.L.el.classList.add('left'); }
      else { put(g, 3.6, (i - (k - 1) / 2) * 2.1); const p = LEARN.pedestal(0.35, 0.6, 0x4a3f8f); g.add(p); g.userData.L = lab(g, `<b class="num">${i + 1}</b>${isLayer ? `<small>${i === 0 ? 'нижний' : i === k - 1 ? 'верхний' : ''}</small>` : ''}`, 'slotn', 0.9); }
      g.userData.i = i; return g;
    });
    if (isCode) { const bd = TECH.mesh(new T.BoxGeometry(2.8, k * 0.55 + 0.4, 0.08), TECH.gloss(0x1e1e2e), 0, 0, 0); const bg = new T.Group(); put(bg, 4.3, 0, 3.24 - (k - 1) * 0.275); bg.add(bd); }
    const pos = row(k, 0.5, isCode ? 2.4 : 1.8, isCode ? 3 : 6);
    const its = await Promise.all(E.shuffle(m.items.map((x, i) => [x, i])).map(([[kind, label], i], j) => item(kind, label, pos[j][0], pos[j][1], { max: 1.0 }).then((g) => ((g.userData.ord = i), g))));
    let placed = 0;
    const toSlot = async (sl) => {
      const it = S.holding; if (!it) { E.guide.say('carry_tip'); return; }
      await heroTo(isCode ? loc(3.0, 0) : sl.position, isCode ? 0.2 : 1.1); if (!S) return;
      if (it.userData.ord === sl.userData.i) {
        await drop(it, isCode ? sl.position.clone().add(new T.Vector3(0, -0.31, 0.1)) : sl.position.clone().add(new T.Vector3(0, 0.38, 0)), isCode ? 0.92 : 0.85);
        it.userData.placed = true; W.unlabel(it.userData.L); placed++; relabel(sl.userData.L, `<b class="num ok">${sl.userData.i + 1}</b>`, 'slotn'); good(placed < k ? 'good' + (1 + (placed % 4)) : false); syncUI();
        if (placed === k) {
          if (isLayer) { const ctr = loc(4.6, 0, 1.0); for (const g of its) { const t = g.userData.thing; await W.flyTo(t, toW(ctr.clone().add(new T.Vector3(0, 0, -g.userData.ord * 0.06))), 0.5, 0.6); t.scale.setScalar(t.userData.s0 * 1.6); } }
          finish();
        }
      } else { bad('Этот шаг стоит на другом месте. Подумай, что идёт раньше.'); await giveBack(it); }
    };
    its.forEach((g) => click(g, () => !g.userData.placed && pick(g)));
    slots.forEach((s) => click(s, () => toSlot(s)));
    S.hintFx = () => { const nx = its.filter((g) => !g.userData.placed).sort((a, b) => a.userData.ord - b.userData.ord)[0]; if (nx) { LEARN.glow(null, S.holding ? slots[S.holding.userData.ord] : nx.userData.thing, 3000); } };
    S.act = (a) => { const [t, i] = a.split(':'); if (t === 'i') pick(its[+i]); else toSlot(slots[+i]); };
    ui(() => `<div class="qrow"><small>Возьми:</small>${its.map((g, i) => g.userData.placed ? '' : btn('i:' + i, esc(g.userData.label.trim()), S.holding === g ? 'on' : '')).join('')}</div><div class="qrow"><small>Поставь на место:</small>${slots.map((s, i) => btn('s:' + i, '№ ' + (i + 1))).join('')}</div>`);
  };
  // Найти нужные предметы
  M.find = async (m) => {
    if (m.pc) return M.findpc(m);
    hideSet();
    let items = m.items.slice(); if (E.has('fewer')) items = items.filter((x) => x[2]).slice(0, 2).concat(items.filter((x) => !x[2]).slice(0, 2));
    const pos = row(items.length, 1.6, 2.0);
    const its = await Promise.all(E.shuffle(items).map(([k, l, ok], i) => item(k, l, pos[i][0], pos[i][1], { max: 1.1 }).then((g) => ((g.userData.ok = ok), g))));
    let left = its.filter((g) => g.userData.ok).length;
    const choose = async (g) => {
      if (g.userData.found) return; await heroTo(g.position, 1.0); if (!S) return;
      if (g.userData.ok) { g.userData.found = true; left--; LEARN.glow(null, g.userData.thing, 1500); relabel(g.userData.L, `<b>✓ ${esc(g.userData.label)}</b>`, 'item ok'); good(left ? 'good' + (1 + (left % 4)) : false); syncUI(); if (!left) finish(); }
      else { W.shake(g); relabel(g.userData.L, `<b>✗ ${esc(g.userData.label)}</b>`, 'item bad'); bad('not_this'); }
    };
    its.forEach((g) => click(g, () => choose(g)));
    S.hintFx = () => { const g = its.find((x) => x.userData.ok && !x.userData.found); g && LEARN.glow(null, g.userData.thing, 3000); };
    S.act = (a) => choose(its[+a]);
    ui(() => `<div class="qrow">${its.map((g, i) => btn(i, (g.userData.found ? '✓ ' : '') + esc(g.userData.label), g.userData.found ? 'on' : '')).join('')}</div><p class="qnote">Осталось найти: <b>${left}</b></p>`);
  };
  // Найти детали внутри открытого компьютера
  M.findpc = async (m) => {
    S.ownCam = true;
    const set = S.ctx.set, pc = set.objs.pc; hideSet(['pc']);
    if (!pc.userData.isOpen) { pc.userData.isOpen = true; await pc.userData.open(); }
    const tw = pc.userData.parts.case; const c = new T.Vector3(); tw.getWorldPosition(c); c.y += 0.32 * (tw.scale.y || 1);
    const ax = new T.Vector3(); tw.localToWorld(ax.set(1, 0, 0)); ax.sub(new T.Vector3().setFromMatrixPosition(tw.matrixWorld)); ax.y = 0; ax.normalize();
    const yaw = Math.atan2(ax.x, ax.z) + 0.35; W.hold(c, yaw, 1.7, 0.45);
    S.cleanup = () => LEARN.wide(set);
    const P = pc.userData.parts, NAMES = pc.userData.partNames, parts = TECH.pcParts;
    let k = 0; const cur = () => m.seq[k];
    const ask = () => { if (k < m.seq.length) E.guide.say(cur()[1]); syncUI(); };
    const choose = (p) => {
      if (k >= m.seq.length) return;
      if (p === cur()[0]) { LEARN.glow(null, P[p], 1800); E.sfx.ok(); const mk = lab(P[p], `<b>✓ ${esc(NAMES[p])}</b>`, 'item ok', 0.12); k++; if (k >= m.seq.length) { good(); finish(); } else { E.guide.say([E.pick(['good1', 'good3']), cur()[1]]); syncUI(); } }
      else { W.shake(P[p]); E.toast('Это — ' + NAMES[p]); bad('Это ' + NAMES[p].toLowerCase() + '. ' + cur()[1]); }
    };
    parts.forEach((p) => P[p] && click(P[p], () => choose(p)));
    S.hintFx = () => k < m.seq.length && LEARN.glow(null, P[cur()[0]], 3000);
    S.act = (a) => choose(a);
    const order = E.shuffle(parts.slice(), 3);
    ui(() => `<p class="qnote">${k < m.seq.length ? '🔎 ' + esc(cur()[1]) : '✓ Все детали найдены!'}</p><div class="qrow">${order.map((p) => btn(p, esc(NAMES[p]))).join('')}</div><p class="qnote small">Можно крутить камеру мышью или пальцем.</p>`);
    ask();
  };
  // Смешать свет прожекторов RGB
  M.rgb = async (m) => {
    const set = S.ctx.set; hideSet(['spots']); let sp = set.objs.spots, temp = false;
    if (!sp) { sp = await TECH.make('spots', {}); if (!S) return; put(sp, 1.4, 0); set.objs.spots = sp; temp = true; }
    const st = [0, 0, 0]; sp.userData.rgb(st);
    LEARN.cam(set, 'spots', 7, 2.6);
    S.cleanup = () => { sp.userData.rgb([0, 0, 0]); if (temp) delete set.objs.spots; };
    const N = ['🔴 Красный', '🟢 Зелёный', '🔵 Синий'];
    const tog = (i) => { st[i] = st[i] ? 0 : 1; sp.userData.rgb(st); E.sfx.click(); syncUI(); if (st.join() === m.target.join()) { good(); finish(); } };
    sp.userData.heads.forEach((h, i) => click(h, () => tog(i)));
    S.hintFx = () => m.target.forEach((v, i) => v !== st[i] && LEARN.glow(null, sp.userData.heads[i], 3000));
    S.act = (a) => tog(+a);
    ui(() => `<p class="qnote">Нужен цвет: <b>${esc(m.name)}</b></p><div class="qrow">${N.map((n, i) => btn(i, n + (st[i] ? ' — вкл' : ' — выкл'), st[i] ? 'on' : '')).join('')}</div>`);
  };
  // Пиксели: закрасить клетки по образцу
  M.pixel = async (m) => {
    hideSet();
    const grid = m.grid, n = grid.length, w = grid[0].length;
    const wall = TECH.pixelwall({ grid, blank: true, cell: Math.min(0.5, 3.2 / Math.max(n, w)) }); put(wall, 3.4, 0.6);
    const target = grid.map((r) => [...r]);
    if (m.guide) wall.userData.cells.forEach((cu) => { const [i, j] = cu.userData.ij; const c = target[j][i]; if (c !== '0') cu.material.color.set(new T.Color(TECH.PC[c]).lerp(new T.Color(0xffffff), 0.82)); });
    // образец
    const ref = board(1.5, 1.5, (x, W2, H2) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W2, H2); const S2 = Math.min(W2, H2) * 0.86 / Math.max(n, w); target.forEach((r, j) => r.forEach((c, i) => { x.fillStyle = TECH.PC[c] || '#eef1f6'; x.fillRect((W2 - S2 * w) / 2 + i * S2, (H2 - S2 * n) / 2 + j * S2, S2 - 2, S2 - 2); })); }, 512);
    put(ref, 3.2, -4.0, 1.6); lab(ref, '<b>Образец</b>', 'goal', 1.0);
    const pal = [...new Set(grid.join('').replace(/0/g, ''))].concat('0');
    let col = pal[0];
    const pots = pal.map((c, i) => { const g = new T.Group(); put(g, 1.0, (i - (pal.length - 1) / 2) * 1.3 + 0.6); const p = TECH.mesh(new T.CylinderGeometry(0.32, 0.28, 0.5, 28), TECH.gloss(0x2b3a67), 0, 0.25, 0); g.add(p); const top = TECH.mesh(new T.CylinderGeometry(0.29, 0.29, 0.05, 28), TECH.gloss(c === '0' ? 0xffffff : new T.Color(TECH.PC[c]).getHex(), { roughness: 0.15 }), 0, 0.5, 0); g.add(top); if (c === '0') g.add(TECH.mesh(TECH.rbox(0.36, 0.14, 0.22, 0.04), TECH.gloss(0xff9fc0), 0, 0.6, 0)); g.userData.c = c; g.userData.L = lab(g, `<b>${c === '0' ? '🧽 Ластик' : NAMEC[c] || c}</b>`, 'item', 0.95); click(g, () => setCol(c)); return g; });
    const setCol = (c) => { col = c; pots.forEach((g) => { g.position.y = g.userData.c === c ? 0.15 : 0; relabel(g.userData.L, `<b>${g.userData.c === c ? '👉 ' : ''}${g.userData.c === '0' ? '🧽 Ластик' : NAMEC[g.userData.c] || g.userData.c}</b>`, 'item' + (g.userData.c === c ? ' ok' : '')); }); E.sfx.pick(); syncUI(); };
    const cur = target.map((r) => r.map(() => '0'));
    const paint = (i, j) => {
      const cu = wall.userData.cells.find((q) => q.userData.ij[0] === i && q.userData.ij[1] === j); if (!cu) return;
      const c = cur[j][i] === col ? '0' : col; cur[j][i] = c;
      if (c === '0') { const tc = target[j][i]; cu.material.color.set(m.guide && tc !== '0' ? new T.Color(TECH.PC[tc]).lerp(new T.Color(0xffffff), 0.82) : new T.Color(0xf4f6fa)); } else cu.material.color.set(TECH.PC[c]);
      W.pop(cu, 0.25); E.sfx.click(); syncUI();
      if (cur.every((r, jj) => r.every((v, ii) => v === target[jj][ii]))) { good(); finish(); }
    };
    wall.userData.cells.forEach((cu) => click(cu, () => paint(...cu.userData.ij)));
    LEARN.wide(S.ctx.set, 9.5, 3.4);
    S.hintFx = () => { const bad1 = wall.userData.cells.find((cu) => { const [i, j] = cu.userData.ij; return cur[j][i] !== target[j][i]; }); if (bad1) { const [i, j] = bad1.userData.ij; setCol(target[j][i]); LEARN.glow(null, bad1, 2500); } };
    S.act = (a) => { if (a.startsWith('c:')) setCol(a.slice(2)); else { const [i, j] = a.split(',').map(Number); paint(i, j); } };
    ui(() => `<div class="qrow"><small>Краска:</small>${pal.map((c) => btn('c:' + c, c === '0' ? '🧽 Ластик' : `<i class="sw" style="background:${TECH.PC[c]}"></i>${NAMEC[c] || c}`, c === col ? 'on' : '')).join('')}</div>
      <div class="pxg" style="grid-template-columns:repeat(${w},1fr)">${cur.map((r, j) => r.map((v, i) => `<button type="button" data-a="${i},${j}" aria-label="Клетка ${j + 1}-${i + 1}${v !== '0' ? ', ' + (NAMEC[v] || '') : ''}" style="background:${v !== '0' ? TECH.PC[v] : m.guide && target[j][i] !== '0' ? TECH.PC[target[j][i]] + '33' : '#fff'}"></button>`).join('')).join('')}</div>`);
  };
  const NAMEC = { r: 'Красная', y: 'Жёлтая', b: 'Синяя', k: 'Чёрная', g: 'Зелёная', n: 'Коричневая', w: 'Белая' };
  // Кадрирование: двигать рамку
  M.crop = async (m) => {
    S.ownCam = true;
    const set = S.ctx.set; hideSet(['photo']); const ph = set.objs.photo, sc = ph.userData.screen;
    LEARN.cam(set, 'photo', 4.6, 1.2);
    const f = { x: 0.1, y: 0.1, w: 0.5, h: 0.5 };
    const cat = { x0: 0.55, x1: 0.7, y0: 0.6, y1: 0.84 };
    const draw = () => sc.set('draw', (x, W2, H2) => { TECH.scene2D(x, W2, H2, 'park'); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, W2, f.y * H2); x.fillRect(0, (f.y + f.h) * H2, W2, H2); x.fillRect(0, f.y * H2, f.x * W2, f.h * H2); x.fillRect((f.x + f.w) * W2, f.y * H2, W2, f.h * H2); x.strokeStyle = '#fff'; x.lineWidth = 8; x.setLineDash([22, 12]); x.strokeRect(f.x * W2, f.y * H2, f.w * W2, f.h * H2); x.setLineDash([]); });
    const ok = () => f.x <= cat.x0 && f.x + f.w >= cat.x1 && f.y <= cat.y0 && f.y + f.h >= cat.y1 && f.w * f.h <= 0.11;
    const mv = (a) => { const s = 0.05; if (a === 'l') f.x -= s; if (a === 'r') f.x += s; if (a === 'u') f.y -= s; if (a === 'd') f.y += s; if (a === '+') { f.w += s; f.h += s; } if (a === '-') { f.w = Math.max(0.15, f.w - s); f.h = Math.max(0.15, f.h - s); } f.w = Math.min(1, f.w); f.h = Math.min(1, f.h); f.x = Math.max(0, Math.min(1 - f.w, f.x)); f.y = Math.max(0, Math.min(1 - f.h, f.y)); E.sfx.click(); draw(); syncUI(); };
    const cut = () => {
      if (ok()) { sc.set('draw', (x, W2, H2) => { const c = document.createElement('canvas'); c.width = W2; c.height = H2; TECH.scene2D(c.getContext('2d'), W2, H2, 'park'); x.drawImage(c, f.x * W2, f.y * H2, f.w * W2, f.h * H2, 0, 0, W2, H2); }); good(); finish(); }
      else if (f.w * f.h > 0.11) bad('Рамка слишком большая: в кадр попало лишнее. Нажми минус.');
      else bad('Котёнок не целиком в рамке. Подвинь рамку.');
    };
    const key = (e) => { const k = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', '+': '+', '=': '+', '-': '-' }[e.key]; if (k && S && S.m.type === 'crop') { e.preventDefault(); e.stopPropagation(); mv(k); } if (e.key === 'Enter' && S && S.m.type === 'crop') cut(); };
    addEventListener('keydown', key, true); S.cleanup = () => { removeEventListener('keydown', key, true); sc.set('park'); };
    S.hintFx = () => E.toast('Котёнок внизу справа. Сделай рамку маленькой (−) и подвинь вправо и вниз.');
    S.act = (a) => (a === 'cut' ? cut() : mv(a));
    ui(() => `<div class="arrows">${btn('u', '⬆️')}<span>${btn('l', '⬅️')}${btn('r', '➡️')}</span>${btn('d', '⬇️')}</div><div class="qrow">${btn('-', '➖ Меньше')}${btn('+', '➕ Больше')}${btn('cut', '✂️ Обрезать', 'go')}</div><p class="qnote small">Стрелки на клавиатуре тоже работают.</p>`);
    draw();
  };
  // Машина ИИ: что на входе — то на выходе
  M.ai = async (m) => {
    const set = S.ctx.set; hideSet(['ai']); const box = set.objs.ai, sc = box.userData.screen; sc.set('ai', []);
    let words = m.words.slice(); if (E.has('fewer')) words = words.filter((w) => w[2]).concat(words.filter((w) => !w[2]).slice(0, 1));
    const sample = board(1.4, 1.0, (x, W2, H2) => { x.fillStyle = '#1a0b3d'; x.fillRect(0, 0, W2, H2); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${H2 * 0.36}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`; x.fillText(m.target.join(''), W2 / 2, H2 / 2); }, 512);
    put(sample, 3.0, -3.6, 1.5); lab(sample, '<b>Образец</b>', 'goal', 0.95);
    const pos = row(words.length, 0.4, 1.7);
    const its = await Promise.all(E.shuffle(words).map(([w, e, ok], i) => item('card:' + e, w, pos[i][0], pos[i][1]).then((g) => Object.assign(g.userData, { w, e, ok }) && g)));
    const input = [];
    const inL = lab(box, '<b>Вход: …</b>', 'goal', 2.6);
    const showIn = () => { relabel(inL, `<b>Вход: ${input.length ? esc(input.map((g) => g.userData.w).join(' ')) : '…'}</b>`, 'goal'); syncUI(); };
    const feed = async (g) => {
      if (g.userData.used) return; await pick(g); if (!S) return; await heroTo(loc(2.4, 0.8), 1.2); if (!S) return;
      const inlet = box.localToWorld(box.userData.inlet.clone()); const t = g.userData.thing; t.userData.carried = false; await W.flyTo(t, inlet, 0.5, 0.8); t.visible = false; S.holding = null; g.userData.used = true; g.visible = false; input.push(g); E.sfx.whoosh(); showIn();
    };
    const reset = () => { input.forEach((g) => { g.visible = true; g.userData.used = false; const t = g.userData.thing; t.visible = true; g.userData.slotG.add(t); t.position.copy(g.userData.thingLocal); t.scale.setScalar(t.userData.s0); }); input.length = 0; sc.set('ai', []); showIn(); };
    const go = bigButton('Создать', 0xc03bff); put(go, 2.2, 3.4); lab(go, '<b>✨ Создать</b>', 'btn3', 1.5);
    const make = async () => {
      if (!input.length) { E.guide.say('Сначала положи слова во вход машины.'); return; }
      await heroTo(go.position, 0.9); if (!S) return; go.userData.press(); box.userData.spin(true); E.sfx.whoosh(); S.busy = true; await E.sleep(1600); if (!S) return; S.busy = false; box.userData.spin(false);
      sc.set('ai', input.map((g) => g.userData.e));
      const okSet = input.map((g) => g.userData.e).sort().join() === m.target.slice().sort().join();
      if (okSet) { good('Получилось как на образце! Что на входе — то и на выходе.'); finish(); }
      else { bad('Картинка не как на образце. Посмотри: какие слова дали неправильный результат?'); setTimeout(() => S && reset(), 2600); }
    };
    click(go, make); its.forEach((g) => click(g, () => feed(g)));
    S.hintFx = () => { const g = its.find((x) => x.userData.ok && !x.userData.used); g && LEARN.glow(null, g.userData.thing, 3000); };
    S.act = (a) => (a === 'go' ? make() : a === 'reset' ? reset() : feed(its[+a]));
    ui(() => `<p class="qnote">Образец: <span class="emo">${m.target.join(' ')}</span></p><div class="qrow"><small>Слова:</small>${its.map((g, i) => g.userData.used ? '' : btn(i, esc(g.userData.w))).join('')}</div><div class="qrow"><small>Вход: «${esc(input.map((g) => g.userData.w).join(' '))}»</small>${btn('go', '✨ Создать', 'go')}${btn('reset', '↺ Очистить')}</div>`);
  };
  // Найти ошибки ИИ на картинке
  M.spot = async (m) => {
    S.ownCam = true;
    const set = S.ctx.set; hideSet(['photo']); const ph = set.objs.photo, sc = ph.userData.screen;
    LEARN.cam(set, 'photo', 4.6, 1.2);
    const Z = [{ n: 'Часы с числом 13', x: 0.2, y: 0.3, r: 0.17, k: 'clock' }, { n: 'Пятая лапа у кошки', x: 0.62, y: 0.76, r: 0.15, k: 'cat' }, { n: 'Шесть пальцев на руке', x: 0.22, y: 0.74, r: 0.13, k: 'hand' }];
    const found = new Set(), misses = [];
    const draw = () => sc.set('draw', (x, W2, H2) => { TECH.scene2D(x, W2, H2, 'aierr'); x.lineWidth = 10; Z.forEach((z) => { if (!found.has(z.k)) return; x.strokeStyle = '#ff2d55'; x.beginPath(); x.ellipse(z.x * W2, z.y * H2, z.r * W2 * 0.75, z.r * H2, 0, 0, 7); x.stroke(); }); x.font = `900 ${H2 * 0.08}px Nunito`; x.fillStyle = '#9aa3b5'; misses.forEach(([u, v]) => x.fillText('✗', u * W2 - 10, v * H2 + 10)); });
    const hit = (u, v) => {
      const z = Z.find((q) => !found.has(q.k) && Math.hypot((u - q.x) * 1.5, v - q.y) < q.r);
      if (z) { found.add(z.k); E.sfx.ok(); E.toast('Нашёл: ' + z.n); draw(); syncUI(); if (found.size === Z.length) { good(); finish(); } else E.guide.say(E.pick(['good1', 'good3'])); }
      else if (!Z.some((q) => found.has(q.k) && Math.hypot((u - q.x) * 1.5, v - q.y) < q.r)) { misses.push([u, v]); draw(); bad('Здесь всё правильно. Ищи то, чего не бывает.'); }
    };
    click(sc.mesh, (h) => { if (h && h.uv) hit(h.uv.x, 1 - h.uv.y); });
    S.cleanup = () => sc.set('aierr');
    S.hintFx = () => { const z = Z.find((q) => !found.has(q.k)); if (z) E.toast('Подсказка: ' + { clock: 'посмотри на часы', cat: 'посчитай лапы у кошки', hand: 'посчитай пальцы' }[z.k]); };
    const OPTS = E.shuffle([['clock', '🕐 Часы'], ['cat', '🐈 Кошка'], ['hand', '✋ Рука'], ['rainbow', '🌈 Радуга'], ['flower', '🌸 Цветок']], 5);
    S.act = (a) => { const z = Z.find((q) => q.k === a); if (z) hit(z.x, z.y); else { E.sfx.bad(); S.tries++; E.guide.say('Здесь всё правильно. Ищи то, чего не бывает.'); } };
    ui(() => `<p class="qnote">Найдено ошибок: <b>${found.size} из 3</b></p><div class="qrow"><small>Или выбери, где ошибка:</small>${OPTS.map(([k, l]) => btn(k, l, found.has(k) ? 'on' : '')).join('')}</div>`);
    draw();
  };
  // Программа для черепашки (Python turtle)
  const RU = { fd: 'вперёд', bk: 'назад', lt: 'налево', rt: 'направо' };
  const tokPy = (k) => { if (k === 'pu') return 't.penup()'; if (k === 'pd') return 't.pendown()'; const c = k.match(/^col:(\w+)$/); if (c) return `t.color('${c[1]}')`; const m = k.match(/^(fd|bk|lt|rt)(\d+)$/); return m ? `t.${{ fd: 'forward', bk: 'backward', lt: 'left', rt: 'right' }[m[1]]}(${m[2]})` : k; };
  const tokRu = (k) => { if (k === 'pu') return 'перо вверх'; if (k === 'pd') return 'перо вниз'; const c = k.match(/^col:(\w+)$/); if (c) return 'цвет ' + { red: 'красный', blue: 'синий', green: 'зелёный', black: 'чёрный' }[c[1]]; const m = k.match(/^(fd|bk|lt|rt)(\d+)$/); return m ? `${RU[m[1]]} ${m[2]}` : k; };
  Q.tokPy = tokPy; Q.tokRu = tokRu;
  const expand = (p) => (Array.isArray(p) ? p : [].concat(...Array(p.n).fill(p.body)));
  function segs(toks) { let x = 0, y = 0, h = 0, pen = true, col = 'black'; const out = new Set(); toks.forEach((k) => { const m = k.match(/^(fd|bk)(\d+)$/), r = k.match(/^(lt|rt)(\d+)$/), c = k.match(/^col:(\w+)$/); if (m) { const d = (m[1] === 'fd' ? 1 : -1) * +m[2], a = (h * Math.PI) / 180, nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d; if (pen) { const A = [Math.round(x), Math.round(y)], B = [Math.round(nx), Math.round(ny)]; const s = [A, B].sort((p, q) => p[0] - q[0] || p[1] - q[1]); out.add(s.join(';') + ':' + col); } x = nx; y = ny; } else if (r) h += (r[1] === 'lt' ? 1 : -1) * +r[2]; else if (k === 'pu') pen = false; else if (k === 'pd') pen = true; else if (c) col = c[1]; }); return out; }
  Q.segs = segs;
  M.code = async (m) => {
    const set = S.ctx.set, grid = set.objs.grid; hideSet(['grid', 'car', 'pc']);
    LEARN.cam(set, 'grid', 6.8, 5.2);
    const loop = !!m.loop; const prg = m.start ? JSON.parse(JSON.stringify(m.start)) : loop ? { n: 2, body: [] } : [];
    const target = expand(m.target);
    grid.userData.reset(); if (m.guide) grid.userData.ghost(target); else grid.userData.ghost([]);
    S.cleanup = () => { grid.userData.ghost([]); grid.userData.reset(); };
    const lines = () => (loop ? prg.body : prg);
    const run = async () => {
      if (!lines().length) { E.guide.say('Сначала добавь команды.'); return; }
      S.busy = true; E.sfx.click(); await grid.userData.run(expand(prg)); if (!S) return; S.busy = false;
      const a = segs(target), b = segs(expand(prg)); const ok = a.size === b.size && [...a].every((s) => b.has(s));
      if (ok) { good(); finish(); } else bad('Рисунок не совпал с образцом. Посмотри, какая команда лишняя или пропущена.');
    };
    S.act = (a) => {
      if (a === 'run') return run();
      if (a === 'clr') { if (loop) prg.body = []; else prg.length = 0; grid.userData.reset(); }
      else if (a.startsWith('n:')) prg.n = +a.slice(2);
      else if (a.startsWith('del:')) lines().splice(+a.slice(4), 1);
      else if (a.startsWith('add:')) { if (lines().length < 14) lines().push(a.slice(4)); E.sfx.pick(); }
      syncUI();
    };
    S.hintFx = () => { const want = loop ? m.target.body : target; const have = lines(); const i = have.findIndex((k, j) => k !== want[j]); E.toast('Подсказка: ' + (i < 0 ? (have.length < want.length ? 'следующая команда — ' + tokRu(want[have.length]) : loop ? 'проверь число повторов' : 'убери лишнюю команду') : 'строка ' + (i + 1) + ' должна быть «' + tokRu(want[i]) + '»')); };
    ui(() => `<div class="code" aria-label="Программа"><div class="cl0">import turtle</div><div class="cl0">t = turtle.Turtle()</div>${loop ? `<div class="cl0">for i in range(<b>${prg.n}</b>):</div>` : ''}${lines().map((k, i) => `<button type="button" class="cl" data-a="del:${i}" aria-label="Удалить: ${tokRu(k)}">${loop ? '&nbsp;&nbsp;&nbsp;&nbsp;' : ''}${tokPy(k)} <span>✕</span></button>`).join('') || '<i># добавь команды</i>'}</div>
      ${loop ? `<div class="qrow"><small>Повторить раз:</small>${[2, 3, 4, 5, 6].map((n) => btn('n:' + n, n, prg.n === n ? 'on' : '')).join('')}</div>` : ''}
      <div class="qrow"><small>Команды:</small>${m.blocks.map((k) => btn('add:' + k, `<b>${tokRu(k)}</b>`, 'cmd')).join('')}</div>
      <div class="qrow">${btn('run', '▶ Запустить', 'go')}${btn('clr', '↺ Очистить')}</div>`);
  };
  // Условие «если — то — иначе»
  M.ifsim = async (m) => {
    S.ownCam = true;
    const set = S.ctx.set; const pr = { yes: null, no: null };
    const traffic = m.scene === 'traffic';
    hideSet(traffic ? ['tl', 'road'] : ['lamp']);
    const bot = await W.spawn('bit2'); bot.obj.position.copy(traffic ? loc(0.9, 1.0) : loc(1.4, 0.6)); bot.obj.rotation.y = traffic ? 0 : Math.PI; S.g.add(bot.obj);
    S.cleanup = () => { bot.stop && bot.stop(); W.hemi.intensity = hemi0; W.sun.intensity = sun0; set.objs.tl && set.objs.tl.userData.light('red'); set.objs.lamp && set.objs.lamp.userData.light(0); };
    const hemi0 = W.hemi.intensity, sun0 = W.sun.intensity;
    if (traffic) LEARN.cam(set, 'road', 8, 4.2); else LEARN.cam(set, 'lamp', 8, 3.2);
    const doAct = async (a) => {
      if (/идти/.test(a)) { bot.play('walk'); const p0 = bot.obj.position.clone(); await TECH.tween(1.6, (k) => bot.obj.position.lerpVectors(p0, p0.clone().add(new T.Vector3(0, 0, 3.2)), k)); bot.play('idle'); bot.obj.position.copy(p0); }
      else if (/стоять/.test(a)) { bot.play('idle'); E.toast('✋ Робот стоит и ждёт'); await E.sleep(1400); }
      else if (/прыгать/.test(a)) { bot.once('jump'); await E.sleep(1400); }
      else if (/включить/.test(a)) { set.objs.lamp.userData.light(1); await E.sleep(1200); }
      else if (/выключить/.test(a)) { set.objs.lamp.userData.light(0); await E.sleep(1200); }
      else if (/мигать/.test(a)) { for (let i = 0; i < 4; i++) { set.objs.lamp.userData.light(i % 2 === 0); await E.sleep(260); } }
    };
    const runIt = async () => {
      if (!pr.yes || !pr.no) { E.guide.say('Выбери действие для «то» и для «иначе».'); return; }
      S.busy = true;
      for (const cond of [true, false]) {
        if (!S) return;
        if (traffic) set.objs.tl.userData.light(cond ? 'green' : 'red'); else { W.hemi.intensity = cond ? 0.18 : hemi0; W.sun.intensity = cond ? 0.15 : sun0; }
        E.toast(traffic ? (cond ? '🟢 Свет зелёный' : '🔴 Свет красный') : cond ? '🌙 Темно' : '☀️ Светло');
        await E.sleep(700); await doAct(cond ? pr.yes : pr.no); await E.sleep(400);
      }
      if (!S) return; S.busy = false;
      if (pr.yes === m.yes && pr.no === m.no) { good(); finish(); }
      else bad(traffic ? 'Опасно! Робот должен идти только на зелёный, а на красный — стоять.' : 'Подумай: когда лампа нужна, а когда нет?');
    };
    S.act = (a) => { if (a === 'run') return runIt(); const [k, v] = a.split(':'); pr[k] = v; E.sfx.pick(); syncUI(); };
    S.hintFx = () => E.toast(`Подсказка: если ${m.cond} — ${m.yes}, иначе — ${m.no}`);
    ui(() => `<div class="code ifc"><div class="cl0">если <b>${esc(m.cond)}</b>:</div><div class="qrow ind">${m.acts.map((a) => btn('yes:' + a, esc(a), pr.yes === a ? 'on' : '')).join('')}</div><div class="cl0">иначе:</div><div class="qrow ind">${m.acts.map((a) => btn('no:' + a, esc(a), pr.no === a ? 'on' : '')).join('')}</div></div><div class="qrow">${btn('run', '▶ Запустить', 'go')}</div>`);
  };
  // Табло со словами (для исправления и оформления текста)
  function wordTiles(words, a, b, y, opts = {}) {
    const g = new T.Group(); put(g, a, b, y); const back = TECH.box(6.4, 2.6, 0.1, TECH.gloss(0x2b3550), 0.05); back.position.y = 1.0; g.add(back);
    const tiles = []; let x = -2.9, line = 0; const maxW = 2.9;
    words.forEach((w, i) => {
      const txt = w[0], wd = Math.max(0.36, txt.length * 0.13 + 0.16);
      if (x + wd > maxW) { x = -2.9; line++; }
      const sc = TECH.screen(wd, 0.4, Math.round(wd * 260)); const t = new T.Group(); t.add(sc.mesh); t.position.set(x + wd / 2, 1.95 - line * 0.55, 0.07); g.add(t); x += wd + 0.1;
      t.userData = { i, sc, wd, txt, style: '' }; tiles.push(t);
    });
    return { g, tiles };
  }
  function drawTile(t, o = {}) { const txt = o.txt || t.userData.txt, st = o.style || ''; t.userData.sc.set('draw', (x, W2, H2) => { x.fillStyle = o.sel ? '#fff3b0' : o.ok ? '#d9ffe8' : '#ffffff'; x.fillRect(0, 0, W2, H2); if (o.sel) { x.strokeStyle = '#ffb300'; x.lineWidth = 10; x.strokeRect(4, 4, W2 - 8, H2 - 8); } x.fillStyle = st.includes('red') ? '#e63946' : o.ok ? '#11804a' : '#14213d'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${st.includes('i') ? 'italic ' : ''}${st.includes('b') ? 900 : 600} ${H2 * 0.58}px Nunito,Arial`; x.fillText(txt, W2 / 2, H2 * 0.54, W2 * 0.94); if (o.wavy) { x.strokeStyle = '#ff2d55'; x.lineWidth = 3; x.beginPath(); for (let k = 0; k < W2; k += 8) x.lineTo(k, H2 * 0.86 + Math.sin(k / 4) * 3); x.stroke(); } }); }
  M.fixtext = async (m) => {
    const set = S.ctx.set; hideSet(['press']);
    const { g, tiles } = wordTiles(m.words, 3.6, 0, 0.6); const errs = tiles.filter((t) => m.words[t.userData.i].length > 1);
    tiles.forEach((t) => drawTile(t, { wavy: E.has('visual') && errs.includes(t) && false }));
    W.hold(toW(loc(3.6, 0, 1.9)), S.ctx.st.yaw, 6.4, 0.8);
    let left = errs.length;
    const hit = (t) => {
      if (t.userData.fixed) return; const w = m.words[t.userData.i];
      if (w.length > 1) { t.userData.fixed = true; t.userData.txt = w[1]; drawTile(t, { ok: true }); W.pop(t, 0.3); left--; E.sfx.ok(); syncUI(); if (!left) { good(); finish(); } else E.guide.say(E.pick(['good1', 'good3'])); }
      else { W.shake(t); bad('Это слово написано верно. Ищи ошибку: большая буква или неправильная буква.'); }
    };
    tiles.forEach((t) => click(t, () => hit(t)));
    S.hintFx = () => { const t = errs.find((q) => !q.userData.fixed); if (t) { drawTile(t, { wavy: true }); LEARN.glow(null, t, 2500); } };
    S.act = (a) => hit(tiles[+a]);
    ui(() => `<p class="qnote">Осталось ошибок: <b>${left}</b></p><div class="words">${tiles.map((t, i) => btn(i, esc(t.userData.txt), t.userData.fixed ? 'on' : '', `aria-label="Слово: ${esc(t.userData.txt)}"`)).join('')}</div>`);
  };
  M.format = async (m) => {
    hideSet();
    const { g, tiles } = wordTiles(m.words, 3.8, 0, 0.6); let sel = null;
    const ref = board(4.6, 0.8, null, 1024, false, (x, W2, H2) => { x.fillStyle = '#fffdf3'; x.fillRect(0, 0, W2, H2); x.textBaseline = 'middle'; const fnt = (st, z) => `${st.includes('i') ? 'italic ' : ''}${st.includes('b') ? 900 : 600} ${z}px Nunito,Arial`; let z = H2 * 0.5, tot = 0; const meas = () => { tot = 0; m.words.forEach(([w, st]) => { x.font = fnt(st, z); tot += x.measureText(w + ' ').width; }); }; meas(); while (tot > W2 - 40 && z > 10) { z *= 0.92; meas(); } let px = (W2 - tot) / 2; m.words.forEach(([w, st]) => { x.font = fnt(st, z); x.fillStyle = st.includes('red') ? '#e63946' : '#14213d'; x.fillText(w, px, H2 / 2); px += x.measureText(w + ' ').width; }); });
    put(ref, 3.85, 0, 3.75); lab(ref, '<b>Образец</b>', 'goal', 0.55);
    const redraw = () => tiles.forEach((t) => drawTile(t, { style: t.userData.style, sel: t === sel, ok: t.userData.style === m.words[t.userData.i][1] && m.words[t.userData.i][1] !== '' }));
    const keys = [['b', 'Ж', 'Жирный'], ['i', 'К', 'Курсив'], ['red', '🔴', 'Красный цвет']].map(([k, l, n], i) => { const kc = TECH.make('key:' + l); return kc.then((o) => { const h = new T.Group(); put(h, 1.2, (i - 1) * 1.6 - 0.6); const p = LEARN.pedestal(0.7, 0.42); h.add(p); o.position.y = p.userData.topY; h.add(o); h.userData = { k, n }; lab(h, `<b>${n}</b>`, 'item', 1.4); click(h, () => style(k)); return h; }); });
    await Promise.all(keys);
    W.hold(toW(loc(2.8, 0, 1.6)), S.ctx.st.yaw, 7.5, 1.6);
    const check = () => { if (tiles.every((t) => t.userData.style === m.words[t.userData.i][1])) { sel = null; redraw(); good(); finish(); } };
    const pickW = (t) => { sel = t; E.sfx.pick(); redraw(); syncUI(); };
    const style = (k) => { if (!sel) { E.guide.say('Сначала нажми на слово на табло.'); return; } const s = sel.userData.style; sel.userData.style = s === k ? '' : k; E.sfx.click(); redraw(); syncUI(); check(); };
    tiles.forEach((t) => click(t, () => pickW(t)));
    S.hintFx = () => { const t = tiles.find((q) => q.userData.style !== m.words[q.userData.i][1]); if (t) { pickW(t); E.toast('Слово «' + t.userData.txt + '»: ' + ({ b: 'жирный (Ж)', i: 'курсив (К)', red: 'красный цвет', '': 'без оформления — нажми ту же кнопку ещё раз' }[m.words[t.userData.i][1]])); } };
    S.act = (a) => (a.startsWith('w:') ? pickW(tiles[+a.slice(2)]) : style(a.slice(2)));
    ui(() => `<div class="words">${tiles.map((t, i) => btn('w:' + i, esc(t.userData.txt), t === sel ? 'on' : '')).join('')}</div><div class="qrow"><small>Оформить:</small>${btn('s:b', '<b>Ж</b> жирный')}${btn('s:i', '<i>К</i> курсив')}${btn('s:red', '🔴 цвет')}</div>`);
    redraw();
  };
  // Набрать слово на большой клавиатуре
  M.type = async (m) => {
    const set = S.ctx.set; hideSet(['kb', 'board']); const kb = set.objs.kb, bd = set.objs.board; const word = m.word; let k = 0;
    const show = () => { bd.userData.screen.set('draw', (x, W2, H2) => { x.fillStyle = '#fffdf3'; x.fillRect(0, 0, W2, H2); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${H2 * 0.2}px Menlo,monospace`; const s = word.split('').map((c, i) => (i < k ? c : '_')).join(' '); x.fillStyle = '#14213d'; x.fillText(s, W2 / 2, H2 * 0.45); x.font = `700 ${H2 * 0.08}px Nunito`; x.fillStyle = '#7c7f9e'; x.fillText('Слово: ' + word, W2 / 2, H2 * 0.8); }); syncUI(); };
    const keys = kb.userData.keys; let glowT = null;
    const nextGlow = () => { if (k < word.length && (E.has('visual') || E.has('easy') || S.hints)) { const kk = keys[word[k]]; kk && LEARN.glow(null, kk.userData.cap, 1800); } };
    const press = (ch) => {
      const kk = keys[ch]; if (kk) TECH.tween(0.2, (t) => (kk.position.y = 0.3 - Math.sin(t * Math.PI) * 0.08));
      if (ch === word[k]) { k++; E.sfx.click(); show(); if (k >= word.length) { good(); finish(); } else nextGlow(); }
      else { kk && W.shake(kk); bad('Не та буква. Нужна буква «' + word[k] + '».'); }
    };
    Object.values(keys).forEach((kk) => click(kk, () => press(kk.userData.ch)));
    const onKey = (e) => { if (!S || S.m.type !== 'type') return; const ch = (e.key || '').toUpperCase(); if (keys[ch]) { e.preventDefault(); press(ch); } };
    addEventListener('keydown', onKey); S.cleanup = () => { removeEventListener('keydown', onKey); bd.userData.screen.set('styles'); };
    W.hold(toW(loc(1.6, -2.4, 0.4)), S.ctx.st.yaw, 5.2, 3.2);
    S.hintFx = () => { const kk = keys[word[k]]; kk && LEARN.glow(null, kk.userData.cap, 3000); };
    S.act = (a) => press(a);
    ui(() => `<p class="qnote">Набери: <b class="mono">${word.split('').map((c, i) => (i < k ? c : '_')).join(' ')}</b></p><div class="kbd">${['ЙЦУКЕНГШЩЗХ', 'ФЫВАПРОЛДЖЭ', 'ЯЧСМИТЬБЮ'].map((r) => `<div>${[...r].map((c) => btn(c, c)).join('')}</div>`).join('')}</div><p class="qnote small">Можно печатать и на настоящей клавиатуре.</p>`);
    show(); nextGlow();
  };
  // Таблица: разложить по ячейкам
  M.cells = async (m) => {
    hideSet(['cab']);
    const R = m.rows.length, C = m.cols.length;
    const tab = await TECH.make('table3d', { rows: R + 1, cols: C + 1 }); put(tab, 3.4, 0.6);
    const cw = tab.userData.cw, ch = tab.userData.ch;
    const cellAt = (r, c) => tab.userData.cells.find((q) => q.userData.rc[0] === r && q.userData.rc[1] === c);
    const head = (cell, text, col) => { const t = TECH.ctex(256, 128, (x) => { x.fillStyle = col; x.fillRect(0, 0, 256, 128); x.fillStyle = '#14213d'; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = TECH.fitText(x, text, 230, 100, 46); x.font = `900 ${f.size}px Nunito`; f.lines.forEach((l, k) => x.fillText(l, 128, 66 + (k - (f.lines.length - 1) / 2) * f.size)); }); const p = new T.Mesh(new T.PlaneGeometry(cw * 0.86, ch * 0.8), new T.MeshBasicMaterial({ map: t })); p.rotation.x = -Math.PI / 2; p.position.y = 0.07; cell.add(p); };
    head(cellAt(0, 0), '', '#e8eef8'); m.cols.forEach((n, c) => head(cellAt(0, c + 1), n, '#cfe1ff')); m.rows.forEach((n, r) => head(cellAt(r + 1, 0), n, '#ffe9b0'));
    W.hold(toW(loc(3.0, 0.4, 0.3)), S.ctx.st.yaw, 6.4, 5.2);
    const pos = row(m.items.length, 0.3, 1.7);
    const its = await Promise.all(E.shuffle(m.items).map(([k, l, r, c], i) => item(k, l, pos[i][0], pos[i][1]).then((g) => Object.assign(g.userData, { r, c }) && g)));
    let left = its.length;
    const toCell = async (cell) => {
      const it = S.holding; if (!it) { E.guide.say('carry_tip'); return; }
      const [r, c] = cell.userData.rc; if (!r || !c) return;
      const wpos = new T.Vector3(); cell.getWorldPosition(wpos); const lp = S.ctx.st.stage.worldToLocal(wpos.clone());
      await heroTo(lp, 1.2); if (!S) return;
      if (it.userData.r === r - 1 && it.userData.c === c - 1) { await drop(it, lp.clone().add(new T.Vector3(0, 0.18, 0)), 0.42); it.userData.placed = true; W.unlabel(it.userData.L); left--; good(left ? 'good' + (1 + (left % 4)) : false); syncUI(); if (!left) finish(); }
      else { bad('Посмотри ещё раз: строка слева, столбец сверху.'); await giveBack(it); }
    };
    its.forEach((g) => click(g, () => !g.userData.placed && pick(g)));
    tab.userData.cells.forEach((cell) => click(cell, () => toCell(cell)));
    S.hintFx = () => { if (S.holding) { LEARN.glow(null, cellAt(S.holding.userData.r + 1, S.holding.userData.c + 1), 3000); } else { const g = its.find((x) => !x.userData.placed); g && LEARN.glow(null, g.userData.thing, 3000); } };
    S.act = (a) => { const [t, i, j] = a.split(':'); if (t === 'i') pick(its[+i]); else toCell(cellAt(+i, +j)); };
    ui(() => `<div class="qrow"><small>Возьми:</small>${its.map((g, i) => g.userData.placed ? '' : btn('i:' + i, esc(g.userData.label), S.holding === g ? 'on' : '')).join('')}</div><table class="qtab"><tr><th></th>${m.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${m.rows.map((r, ri) => `<tr><th>${esc(r)}</th>${m.cols.map((c, ci) => `<td>${btn(`c:${ri + 1}:${ci + 1}`, '⬇', '', `aria-label="${esc(r)}, ${esc(c)}"`)}</td>`).join('')}</tr>`).join('')}</table>`);
  };
  // Эргономика: починить рабочее место
  M.ergo = async (m) => {
    S.ownCam = true;
    const set = S.ctx.set; hideSet(['pc', 'chair', 'lamp', 'kid']);
    const pc = set.objs.pc, ch = set.objs.chair, lp = set.objs.lamp, kid = set.actors.kid;
    const mon = pc.userData.parts.monitor; const mz0 = mon.position.z; const lp0 = lp.position.clone();
    const st = { chair: 0, screen: 0, lamp: 0 }, OK = { chair: 1, screen: 1, lamp: 1 };
    const NAMES = { chair: ['низко', 'в самый раз', 'высоко'], screen: ['слишком близко', '50–70 см', 'слишком далеко'], lamp: ['свет справа', 'свет слева'] };
    const apply = () => {
      ch.userData.setH(st.chair === 0 ? 0 : st.chair === 1 ? 1 : 2);
      const z = [0.3, 0, -0.18][st.screen]; TECH.tween(0.4, (k) => (mon.position.z = mon.position.z + (mz0 + z - mon.position.z) * k));
      lp.position.set(pc.position.x + (st.lamp === 1 ? 1 : -1) * Math.abs(lp0.x - pc.position.x), lp0.y, lp0.z);
      lp.userData.light(true);
      if (kid && kid.sitting) kid.obj.position.y = [-0.13, 0.02, 0.15][st.chair];
      L.chair && relabel(L.chair, `<b>🪑 Стул: ${NAMES.chair[st.chair]} ${st.chair === OK.chair ? '✓' : '✗'}</b>`, 'item ' + (st.chair === OK.chair ? 'ok' : 'bad'));
      L.screen && relabel(L.screen, `<b>🖥️ Экран: ${NAMES.screen[st.screen]} ${st.screen === OK.screen ? '✓' : '✗'}</b>`, 'item ' + (st.screen === OK.screen ? 'ok' : 'bad'));
      L.lamp && relabel(L.lamp, `<b>💡 Лампа: ${NAMES.lamp[st.lamp]} ${st.lamp === OK.lamp ? '✓' : '✗'}</b>`, 'item ' + (st.lamp === OK.lamp ? 'ok' : 'bad'));
      syncUI();
    };
    // лампа стоит справа от ученика (неправильно), начинаем с неудобного места
    st.chair = 0; st.screen = 0; st.lamp = 0;
    const L = {}; L.chair = lab(ch, '', 'item', 1.2); L.screen = lab(mon, '', 'item', 0.75); L.lamp = lab(lp, '', 'item', 0.95);
    if (kid && !kid.sitting) { await LEARN.act(set, ['sit', 'kid', 'chair'], {}); }
    LEARN.cam(set, 'pc', 5.4, 2.6);
    S.cleanup = () => { mon.position.z = mz0; lp.position.copy(lp0); ch.userData.setH(1); };
    const cyc = (k) => { st[k] = (st[k] + 1) % NAMES[k].length; E.sfx.click(); apply(); if (Object.keys(OK).every((q) => st[q] === OK[q])) { if (kid) kid.once('act', 'sit'); good('Теперь ученику удобно: спина прямая, экран на месте, свет слева!'); finish(); } };
    click(ch, () => cyc('chair')); click(mon, () => cyc('screen')); click(lp, () => cyc('lamp'));
    S.hintFx = () => { const k = Object.keys(OK).find((q) => st[q] !== OK[q]); k && LEARN.glow(null, { chair: ch, screen: mon, lamp: lp }[k], 3000); };
    S.act = (a) => cyc(a);
    ui(() => `<div class="qrow">${btn('chair', `🪑 Стул: ${NAMES.chair[st.chair]}`, st.chair === OK.chair ? 'on' : '')}${btn('screen', `🖥️ Экран: ${NAMES.screen[st.screen]}`, st.screen === OK.screen ? 'on' : '')}${btn('lamp', `💡 Лампа: ${NAMES.lamp[st.lamp]}`, st.lamp === OK.lamp ? 'on' : '')}</div><p class="qnote small">Нажимай на стул, экран и лампу в 3D или на кнопки.</p>`);
    apply();
  };

  // ───── запуск миссии ─────
  // ctx: {st, set, ui: element}
  Q.run = (m, ctx) => new Promise(async (resolve) => {
    if (S) end();
    const s = begin(ctx); s.m = m; s.resolve = resolve;
    // герой выходит на площадку
    if (W.hero) { const p = toW(loc(-0.6, 0)); W.setHero(p, ctx.st.stage.rotation.y); }
    LEARN.wide(ctx.set || { st: ctx.st }, 12.5, 6.2);
    try { await (M[m.type] || M.find)(m); if (S === s && !s.ownCam) frame(); } catch (e) { console.error('quest', m.type, e); E.toast('Миссия не загрузилась'); const r = s.resolve; end(); r && r({ tries: 0, hints: 0, error: true }); }
  });
  Q.active = () => !!S;
  Q.solve = () => { if (S) finish(); }; // для учителя / тестов
  Q.types = M;
})();
