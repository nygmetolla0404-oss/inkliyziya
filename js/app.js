// Главный сценарий: титул → игра-настройка → карта Казахстана → мир темы → станции-уроки (3D-показ + миссии) → ключ.
(function () {
  const D = window.DATA, $ = E.$, $$ = E.$$, esc = E.esc;
  const T = THREE;
  let screen = 'title';
  const guest = E.newStudent('Гость');
  const me = () => E.me || guest;

  // ───── маршрут ученика ─────
  const route = (s = me()) => { const st = s.start || 1; const out = []; for (let n = st; n <= 34; n++) out.push(n); return out; };
  const worldDone = (w, s = me()) => w.lessons.every((n) => !route(s).includes(n) || s.done.includes(n));
  const worldsRoute = (s = me()) => D.TALES.filter((w) => w.lessons.some((n) => route(s).includes(n)));
  const nextWorld = (s = me()) => worldsRoute(s).find((w) => !worldDone(w, s)) || null;
  const stars = (s = me()) => route(s).filter((n) => s.done.includes(n)).length;
  const save = () => { if (E.me) E.save(); };
  const heroFace = (s) => (s.hero === 'heroG' ? '👧' : '👦');

  // ───── экраны ─────
  function setScreen(name) {
    screen = name;
    document.body.className = document.body.className.replace(/\bm-\S+/g, '').trim() + ' m-' + name;
    $$('.screen').forEach((s) => s.classList.toggle('on', s.id === 's-' + name));
    $$('#dock button').forEach((b) => b.classList.toggle('on', b.dataset.go === name));
  }
  function show(name) {
    stopTrailer();
    if (screen === 'world' && name !== 'world') leaveWorld();
    setScreen(name);
    $('#tools').hidden = true; $('#modal').hidden = true;
    W.setPanel(0);
    if (name === 'title') { W.showMap({ title: true }); W.orbit.auto = 0.05; setTimeout(() => screen === 'title' && E.guide.say('Привет! Я Алдар, твой гид. Нажми «Играть» — и начнём путешествие по стране Информатики!'), 600); }
    if (name === 'map') drawMap();
    if (name === 'route') renderRoute();
    if (name === 'teacher') renderTeacher();
    if (name === 'ped') renderPed();
    if (name === 'author') renderAuthor();
    if (name === 'who') renderWho();
    if (name === 'trailer') playTrailer();
  }
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => show(b.dataset.go)));
  $$('[data-go]').forEach((b) => b.addEventListener('keydown', (e) => { if (e.key === 'Enter' && b.tagName !== 'BUTTON') show(b.dataset.go); }));
  $('#btnPlay').onclick = () => { if (E.me) show('map'); else if (E.students.length) show('who'); else startDiag(true); };

  // ───── кто играет ─────
  function renderWho() {
    $('#whoList').innerHTML = E.students.map((s) => `<button class="who-b" type="button" data-id="${s.id}"><span class="av" style="background:${s.color}">${heroFace(s)}</span><b>${esc(s.name)}</b><small>⭐ ${stars(s)}</small></button>`).join('') || '<p class="muted">Пока никого нет.</p>';
    $$('#whoList [data-id]').forEach((b) => (b.onclick = () => { const s = E.students.find((x) => x.id === b.dataset.id); E.setMe(s); if (!s.diag) startDiag(false); else show('map'); }));
    const C = window.CLOUD;
    $('#whoClass').innerHTML = C && C.code ? `<p class="muted">🏫 Класс: <b>${esc(C.code)}</b>${C.on ? ' · список учеников приходит от учителя' : ''}</p>` : `<details><summary>У меня есть код класса от учителя</summary><div class="inrow"><input class="field" id="wcCode" placeholder="Например K7M2-QX9P-4TAB" aria-label="Код класса" maxlength="16"><button class="btn sm gold" id="wcGo" type="button">Войти в класс</button></div></details>`;
    $('#wcGo') && ($('#wcGo').onclick = async () => { const ok = await C.join($('#wcCode').value); E.toast(ok ? 'Ты в классе! Найди своё имя.' : 'Код не подошёл или нет интернета'); renderWho(); });
  }
  // данные из облака класса пришли — обновляем открытые экраны
  if (window.CLOUD) CLOUD.onChange = () => { if (screen === 'who') renderWho(); if (screen === 'teacher') renderTeacher(); };
  $('#whoNew').onclick = () => startDiag(true);

  // ───── студия: герой и робот Бит на подиуме (фон игры-настройки) ─────
  let studio = null;
  async function showStudio() {
    const g0 = W.begin('studio'); studio = { g0 };
    const sc = W.scene; const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#6a5cff'); gr.addColorStop(0.6, '#c9b8ff'); gr.addColorStop(1, '#ffe3f1'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; sc.background = t; sc.fog = new T.Fog(0xd9c8ff, 25, 70);
    W.hemi.color.set(0xffffff); W.hemi.groundColor.set(0x8a7ad8); W.hemi.intensity = 0.8; W.sun.intensity = 1.3; W.sun.position.set(6, 12, 8); W.sun.target.position.set(0, 0, 0); W.sun.castShadow = true;
    const pod = TECH.mesh(new T.CylinderGeometry(3.2, 3.5, 0.5, 64), TECH.gloss(0xffffff, { roughness: 0.3 }), 0, 0.25, 0); W.add(pod);
    const rim = TECH.mesh(new T.TorusGeometry(3.25, 0.08, 8, 80), new T.MeshStandardMaterial({ color: 0xffc233, emissive: 0xffa000, emissiveIntensity: 0.8 }), 0, 0.5, 0); rim.rotation.x = Math.PI / 2; W.add(rim);
    const fl = TECH.mesh(new T.CircleGeometry(80, 48), TECH.std(0xb9a8ff, { roughness: 0.9 }), 0, 0, 0); fl.rotation.x = -Math.PI / 2; W.add(fl);
    for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.28, d = 9 + Math.random() * 12; const p = W.P[['crystal', 'tree', 'shroom', 'balloons', 'server'][i % 5]](Math.random); p.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 4); W.add(p); }
    const o = W.orbit; o.wantTgt.set(0, 1.25, 0); o.tgt.set(0, 1.25, 0); o.wantDist = o.dist = 6.4; o.wantPh = o.ph = 1.28; o.wantTh = o.th = -0.35; o.auto = 0; o.minPh = 0.9; o.maxPh = 1.45; o.minD = 4; o.maxD = 10;
    await studioActors();
  }
  async function studioActors() {
    if (!studio) return; const g0 = studio.g0, s = me();
    const [h, b] = await Promise.all([W.spawn(s.hero || 'heroB'), W.spawn('bit', { tint: s.color })]);
    if (W.gen() !== g0) return;
    studio.hero && W.remove(studio.hero.obj); studio.bit && W.remove(studio.bit.obj);
    studio.hero = h; studio.bit = b;
    h.obj.position.set(-0.8, 0.5, 0.3); h.obj.rotation.y = 0.25; W.add(h.obj);
    b.obj.position.set(0.9, 0.5, 0.2); b.obj.rotation.y = -0.35; W.add(b.obj); b.once('wave', 'idle', 2400); h.once('act');
  }

  // ───── ИГРА-НАСТРОЙКА (из v3, без ярлыков для ребёнка) ─────
  let R, dIdx = 0, isNew = false, dTimers = [];
  const DNAME = { hello: 'Начало', name: 'Имя', robot: 'Герой', sound: 'Звуки', color: 'Цвета', eyes: 'Буквы', read: 'Чтение', stars: 'Звёздочки', focus: 'Светофор', feel: 'О себе' };
  const DSTEPS = ['hello', 'name', 'robot', 'sound', 'color', 'eyes', 'read', 'stars', 'focus', 'feel', 'done'];
  const stopDiagTimers = () => { dTimers.forEach(clearTimeout); dTimers = []; };
  const dsay = (k) => E.guide.say(D.DIAG[k]);
  const ans = (step, q, a) => R && R.answers.push({ s: step, q, a });
  function startDiag(nw) {
    isNew = nw; R = { tools: new Set(), feats: new Set(), notes: [], answers: [] };
    if (nw) E.me = E.newStudent('');
    dIdx = 0; show('diag'); showStudio(); diagStep();
  }
  function diagNext() { dIdx++; if (DSTEPS[dIdx] === 'name' && !isNew) dIdx++; diagStep(); }
  $('#diagSkip').onclick = () => { stopDiagTimers(); if (DSTEPS[dIdx] === 'done') return; R.notes.push('пропущено: ' + DSTEPS[dIdx]); ans(DNAME[DSTEPS[dIdx]] || DSTEPS[dIdx], '—', 'пропущено'); diagNext(); };
  function diagStep() {
    stopDiagTimers();
    const k = DSTEPS[dIdx], body = $('#diagBody');
    $('#diagDots').innerHTML = DSTEPS.map((s, i) => `<i class="${i < dIdx ? 'on' : i === dIdx ? 'cur' : ''}"></i>`).join('');
    $('#diagSkip').hidden = k === 'done' || k === 'hello';
    DG[k](body);
    const f = body.querySelector('button,input'); f && f.focus({ preventScroll: true });
  }
  const DG = {};
  DG.hello = (b) => {
    b.innerHTML = `<h2>👋 Привет!</h2><p>${esc(D.DIAG.hello)}</p><p class="hintbox">🤖 ${esc(D.DIAG.bit)}</p><p><b>${esc(D.DIAG.listen)}</b></p>
    <div class="choices"><button class="ch go" id="dh1" type="button">🟢 Слышу, поехали!</button><button class="ch" id="dh2" type="button">🔊 Пробел — всё слушать</button></div>`;
    E.guide.say([D.DIAG.hello, D.DIAG.bit, D.DIAG.listen]);
    const go = (audioMode) => { document.removeEventListener('keydown', key); ans('Начало', 'Как удобнее играть?', audioMode ? 'Пробел — всё слушать' : 'Слышу, поехали'); if (audioMode) { R.tools.add('audio'); R.tools.add('voice'); R.feats.add('blind'); } diagNext(); };
    const key = (e) => { if (e.key === ' ' && DSTEPS[dIdx] === 'hello') { e.preventDefault(); go(true); } };
    document.addEventListener('keydown', key);
    $('#dh1').onclick = () => go(false); $('#dh2').onclick = () => go(true);
  };
  DG.name = (b) => {
    b.innerHTML = `<h2>✏️ Как тебя зовут?</h2><input class="field" id="dName" maxlength="24" autocomplete="off" aria-label="Твоё имя" placeholder="Имя"><div class="choices"><button class="btn gold" id="dNameOk" type="button">Дальше ➜</button></div>`;
    dsay('name');
    const ok = () => { me().name = $('#dName').value.trim() || 'Игрок'; ans('Имя', 'Как тебя зовут?', me().name); diagNext(); };
    $('#dNameOk').onclick = ok; $('#dName').onkeydown = (e) => { if (e.key === 'Enter') ok(); };
  };
  DG.robot = (b) => {
    const s = me();
    const draw = () => {
      b.innerHTML = `<h2>🧑‍🚀 Твой герой и робот Бит</h2><p>Кем ты будешь в игре?</p><div class="choices"><button class="ch ${s.hero === 'heroB' ? 'on' : ''}" type="button" data-h="heroB">👦 Мальчик</button><button class="ch ${s.hero === 'heroG' ? 'on' : ''}" type="button" data-h="heroG">👧 Девочка</button></div>
      <p>Цвет робота-напарника:</p><div class="colors">${E.COLORS.map((c) => `<button type="button" style="background:${c}" data-c="${c}" aria-label="Цвет ${c}" aria-pressed="${c === s.color}"></button>`).join('')}</div><div class="choices"><button class="btn gold" id="dRobOk" type="button">Отлично ➜</button></div>`;
      $$('[data-h]', b).forEach((x) => (x.onclick = () => { s.hero = x.dataset.h; draw(); studioActors(); }));
      $$('[data-c]', b).forEach((x) => (x.onclick = () => { s.color = x.dataset.c; draw(); studioActors(); }));
      $('#dRobOk').onclick = () => { ans('Герой', 'Кем будешь в игре?', s.hero === 'heroG' ? 'Девочка' : 'Мальчик'); diagNext(); };
    };
    draw(); dsay('robot');
  };
  DG.sound = (b) => {
    const trials = [[600, 0.35, 'Громкий звук'], [1000, 0.04, 'Тихий звук'], [3000, 0.02, 'Высокий тихий звук'], [400, 0.015, 'Низкий шёпот']];
    let i = 0, miss = 0, ctrl = true;
    const tone = (f, g) => { const a = E.ac(); if (!a) return; const o = a.createOscillator(), gn = a.createGain(); o.frequency.value = f; const t = a.currentTime; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + 0.08); gn.gain.setValueAtTime(g, t + 0.8); gn.gain.linearRampToValueAtTime(0, t + 0.9); o.connect(gn).connect(a.destination); o.start(t); o.stop(t + 0.95); };
    const draw = () => {
      const [f, g, name] = trials[i];
      b.innerHTML = `<h2>🎵 Музыкальная проверка</h2><p>${i === 0 ? 'Сначала громкий звук: проверь, что звук включён.' : 'Слушай внимательно…'}</p><p class="tag">Звук ${i + 1} из ${trials.length}: ${name}</p>
      <div class="choices"><button class="ch" id="sY" type="button">👂 Слышу</button><button class="ch" id="sN" type="button">🤷 Не слышу</button><button class="ch" id="sR" type="button">🔁 Ещё раз</button></div>`;
      dTimers.push(setTimeout(() => tone(f, g), i === 0 ? 2600 : 400));
      $('#sR').onclick = () => tone(f, g); $('#sY').onclick = () => next(true); $('#sN').onclick = () => next(false);
    };
    const next = (heard) => { E.guide.stop(); ans('Звуки', trials[i][2], heard ? 'Слышу' : 'Не слышу'); if (i === 0 && !heard) ctrl = false; if (i > 0 && !heard) miss++; i++; if (i < trials.length) draw(); else { if (!ctrl || miss >= 2) { R.tools.add('subs'); R.tools.add('visual'); if (!ctrl || miss >= 3) R.feats.add('hearing'); R.notes.push(`звуки: не услышаны ${miss + (ctrl ? 0 : 1)} из 4`); } diagNext(); } };
    dsay('sound'); draw();
  };
  function plate(cv, txt, fig, bg, seed) {
    const S0 = 420; cv.width = cv.height = S0; const x = cv.getContext('2d');
    const m = document.createElement('canvas'); m.width = m.height = S0; const mx = m.getContext('2d');
    mx.font = 'bold 220px Arial'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillText(txt, S0 / 2, S0 / 2 + 12);
    const md = mx.getImageData(0, 0, S0, S0).data; let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    x.fillStyle = '#fff8ee'; x.beginPath(); x.arc(S0 / 2, S0 / 2, S0 / 2, 0, 7); x.fill();
    for (let k = 0; k < 3200; k++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (S0 / 2 - 10), px = S0 / 2 + Math.cos(a) * r, py = S0 / 2 + Math.sin(a) * r; const inside = md[((py | 0) * S0 + (px | 0)) * 4 + 3] > 80, pal = inside ? fig : bg; x.fillStyle = pal[(rnd() * pal.length) | 0]; x.beginPath(); x.arc(px, py, 3 + rnd() * 6, 0, 7); x.fill(); }
  }
  DG.color = (b) => {
    const CTRL = [['#1d4ed8', '#2b5fe0', '#1e40af'], ['#cfcfcf', '#c2c2c2', '#b5b5b5', '#d9d9d9']], RG = [['#d9824f', '#e3925e', '#cf7a4a', '#e09560'], ['#93a956', '#a2b45f', '#8aa04e', '#a9b768']];
    const plates = [['12', CTRL, ['12', '17', '21', '15']], ['74', RG, ['74', '21', '71', '14']], ['6', RG, ['6', '8', '5', '3']]];
    let i = 0, ctrlOk = true, rgMiss = 0;
    const draw = () => {
      const [num, pal, opts] = plates[i];
      b.innerHTML = `<h2>🔢 Найди число в кружке</h2><p class="tag">Картинка ${i + 1} из ${plates.length}</p><canvas class="plate" id="pl" aria-label="Кружок из цветных точек"></canvas><div class="choices">${E.shuffle(opts, i + 3).map((o) => `<button class="ch" type="button" data-v="${o}">${o}</button>`).join('')}<button class="ch" type="button" data-v="none">Не вижу числа</button></div>`;
      plate($('#pl'), num, pal[0], pal[1], 1234 + i * 77);
      $$('[data-v]', b).forEach((x) => (x.onclick = () => { const ok = x.dataset.v === num; ans('Цвета', `Кружок ${i + 1} (число ${num})`, (x.dataset.v === 'none' ? 'Не вижу числа' : x.dataset.v) + (ok ? ' ✓' : ' ✗')); if (i === 0) ctrlOk = ok; else if (!ok) rgMiss++; i++; if (i < plates.length) draw(); else finish(); }));
    };
    const finish = () => { if (ctrlOk && rgMiss >= 1) { R.tools.add('pattern'); R.notes.push(`цветные картинки: не узнано ${rgMiss} из 2`); } if (ctrlOk && rgMiss >= 2) R.feats.add('color'); if (!ctrlOk) R.notes.push('цвета: контрольная картинка не узнана'); diagNext(); };
    dsay('color'); draw();
  };
  DG.eyes = (b) => {
    const sizes = [64, 40, 26, 17, 12], L = 'ШБНКМЕДЖ'; let i = 0, failAt = null;
    const draw = () => {
      const ch = L[(i * 3 + 1) % L.length], opts = E.shuffle([ch, ...[...L].filter((c) => c !== ch).slice(i, i + 3)], i + 5);
      b.innerHTML = `<h2>👀 Зоркий глаз</h2><p>Какая буква на табличке?</p><div class="eyeboard" style="font-size:${sizes[i]}px" aria-label="Буква на табличке">${ch}</div><div class="choices">${opts.map((o) => `<button class="ch big" type="button" data-v="${o}">${o}</button>`).join('')}<button class="ch" type="button" data-v="none">Не вижу</button></div>`;
      $$('[data-v]', b).forEach((x) => (x.onclick = () => { ans('Буквы', `Буква «${ch}», ${sizes[i]} px`, (x.dataset.v === 'none' ? 'Не вижу' : x.dataset.v) + (x.dataset.v === ch ? ' ✓' : ' ✗')); if (x.dataset.v !== ch && failAt == null) failAt = sizes[i]; i++; if (i < sizes.length && failAt == null) draw(); else finish(); }));
    };
    const finish = () => { if (failAt && failAt >= 17) { R.tools.add('big'); R.tools.add('contrast'); R.tools.add('voice'); R.notes.push(`буквы: трудно с размера ${failAt}px`); } if (failAt && failAt >= 26) R.feats.add('lowvision'); diagNext(); };
    dsay('eyes'); draw();
  };
  DG.read = (b) => {
    const items = [['Кот спит на тёплой печке.', ['🐱💤', '🐶⚽', '🐟🌊'], 0], ['Девочка рисует красное солнце.', ['👧🎨☀️', '👦🚲', '👵🍰'], 0]];
    let i = 0, bad = 0, aloud = 0, t0;
    const draw = () => {
      const [txt, opts] = items[i];
      b.innerHTML = `<h2>📖 Читалочка</h2><p class="q">${txt}</p><button class="btn ghost sm" id="rAl" type="button">🔊 Прочитать вслух</button><div class="choices">${opts.map((o, k) => `<button class="ch big" type="button" data-k="${k}" aria-label="Картинка ${k + 1}">${o}</button>`).join('')}</div>`;
      t0 = performance.now();
      $('#rAl').onclick = () => { aloud++; E.guide.say(txt); };
      $$('[data-k]', b).forEach((x) => (x.onclick = () => { const dt = performance.now() - t0; ans('Чтение', items[i][0], `картинка ${+x.dataset.k + 1} ${+x.dataset.k === items[i][2] ? '✓' : '✗'}, ${Math.round(dt / 100) / 10} с${aloud ? ', слушал вслух' : ''}`); if (+x.dataset.k !== items[i][2] || dt > 15000) bad++; i++; i < items.length ? draw() : finish(); }));
    };
    const finish = () => { if (bad || aloud) { R.tools.add('voice'); R.tools.add('spacing'); } if (bad >= 1) { R.tools.add('easy'); R.tools.add('ruler'); R.notes.push(`чтение: трудностей ${bad} из 2${aloud ? ', слушал вслух' : ''}`); } if (bad >= 2) R.feats.add('dyslexia'); diagNext(); };
    dsay('read'); draw();
  };
  DG.stars = (b) => {
    let n = 0, miss = 0; const times = []; let t0;
    b.innerHTML = `<h2>⭐ Поймай звёздочки</h2><div class="starfield" id="sf"></div><p class="tag" id="sc">Поймано: 0 из 6</p>`;
    const sf = $('#sf');
    const place = () => { sf.innerHTML = ''; const s = document.createElement('button'); s.type = 'button'; s.className = 'star'; s.textContent = '⭐'; s.setAttribute('aria-label', 'Звезда'); s.style.left = 8 + Math.random() * 80 + '%'; s.style.top = 10 + Math.random() * 74 + '%'; sf.append(s); t0 = performance.now(); s.onclick = (e) => { e.stopPropagation(); times.push(performance.now() - t0); n++; $('#sc').textContent = `Поймано: ${n} из 6`; n < 6 ? place() : finish(); }; if (R.tools.has('audio')) s.focus(); };
    sf.addEventListener('click', () => miss++);
    const finish = () => { const avg = times.reduce((a, c) => a + c, 0) / times.length; ans('Звёздочки', 'Поймать 6 звёзд', `промахов ${miss}, в среднем ${Math.round(avg / 100) / 10} с на звезду`); if (miss >= 4 || avg > 3500) { R.tools.add('bigbtn'); R.tools.add('nodrag'); R.notes.push(`звёзды: промахов ${miss}, среднее время ${Math.round(avg / 100) / 10} с`); } if (miss >= 8 || avg > 6000) R.feats.add('motor'); diagNext(); };
    dsay('stars'); place();
  };
  DG.focus = (b) => {
    const seq = [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1]; let i = -1, comm = 0, omit = 0, pressed = false;
    b.innerHTML = `<h2>🚦 Светофор</h2><p>Зелёный — жми. Красный — не жми.</p><div class="light" id="lt"></div><button class="btn gold big" id="fBtn" type="button">Жму!</button><p class="tag" id="fs">Готовься…</p>`;
    const lt = $('#lt');
    const press = () => { if (i < 0 || pressed) return; pressed = true; if (!seq[i]) comm++; lt.style.outline = '6px solid #05303b33'; };
    $('#fBtn').onclick = press;
    const key = (e) => { if (e.key === ' ' && DSTEPS[dIdx] === 'focus') { e.preventDefault(); press(); } };
    document.addEventListener('keydown', key);
    const step = () => {
      if (DSTEPS[dIdx] !== 'focus') return;
      if (i >= 0 && seq[i] && !pressed) omit++;
      i++; pressed = false; lt.style.outline = '';
      if (i >= seq.length) { document.removeEventListener('keydown', key); ans('Светофор', 'Зелёный — жми, красный — нет (12 сигналов)', `лишних нажатий ${comm}, пропусков ${omit}`); if (comm >= 3 || omit >= 5) { R.tools.add('short'); R.tools.add('breaks'); R.notes.push(`светофор: лишних нажатий ${comm}, пропусков ${omit}`); } if (comm >= 4) R.feats.add('adhd'); diagNext(); return; }
      lt.className = 'light ' + (seq[i] ? 'go' : 'stop'); $('#fs').textContent = `${i + 1} из ${seq.length}`;
      dTimers.push(setTimeout(() => { lt.className = 'light'; }, 1000)); dTimers.push(setTimeout(step, 1500));
    };
    dsay('focus').then(() => { if (DSTEPS[dIdx] === 'focus' && i < 0) step(); });
    dTimers.push(setTimeout(() => { if (i < 0) step(); }, 9000));
  };
  DG.feel = (b) => {
    const Qs = [['Какой мир тебе больше нравится?', [['🌈 Яркий и весёлый'], ['🌙 Спокойный и мягкий', ['calm']]]], ['Если что-то не получилось, ты…', [['💪 Пробую ещё'], ['😕 Немного расстраиваюсь', ['gentle']], ['😟 Сильно волнуюсь', ['gentle', 'breath'], 'anxiety']]], ['От мигания и вспышек бывает больно глазам или голове?', [['🙂 Нет'], ['😣 Да, бывает', ['noflash', 'calm'], 'photo']]], ['Как тебе удобнее отвечать?', [['🗣️ Говорить'], ['🃏 Показывать карточками', ['cards']], ['⌨️ Нажимать кнопки']]], ['Тебе нравится знать план заранее?', [['📋 Да, очень', ['schedule']], ['🤷 Мне всё равно']]]];
    let i = 0;
    const draw = () => {
      const [q, opts] = Qs[i];
      b.innerHTML = `<h2>💬 Немного о тебе</h2><p class="q">${q}</p><div class="choices">${opts.map((o, k) => `<button class="ch" type="button" data-k="${k}">${o[0]}</button>`).join('')}</div><p class="tag">${i + 1} из ${Qs.length}</p>`;
      if (i > 0) E.guide.say(q);
      $$('[data-k]', b).forEach((x) => (x.onclick = () => { const o = opts[+x.dataset.k]; ans('О себе', q, o[0]); (o[1] || []).forEach((t2) => R.tools.add(t2)); if (o[2]) R.feats.add(o[2]); i++; i < Qs.length ? draw() : diagNext(); }));
    };
    dsay('feel'); draw();
  };
  DG.done = (b) => {
    const s = me(); const dt = new Date(); s.diag = { tools: [...R.tools], feats: [...R.feats], notes: R.notes, answers: R.answers, date: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}` };
    if (!E.students.includes(s)) E.students.push(s);
    E.save(); E.setMe(s);
    const list = Object.keys(D.TOOLS).filter((k) => E.has(k));
    b.innerHTML = `<h2>🎉 Готово, ${esc(s.name)}!</h2><p>Я подобрал тебе инструменты. Их можно включать и выключать:</p>
     <div class="result-tools">${list.length ? list.map((k) => `<label><input type="checkbox" data-t="${k}" checked> ${esc(D.TOOLS[k])}</label>`).join('') : '<span class="tag">Всё стандартно — инструменты можно включить позже 🧰</span>'}</div>
     <div class="choices"><button class="btn big gold" id="dGo" type="button">🗺️ На карту страны Информатики!</button></div>`;
    $$('[data-t]', b).forEach((x) => (x.onchange = () => { s.over[x.dataset.t] = x.checked; E.save(); E.applyTools(); }));
    dsay('done'); if (studio && studio.bit) studio.bit.once('dance', 'idle', 3000);
    $('#dGo').onclick = () => show('map');
  };

  // ───── КАРТА ─────
  function drawMap() {
    const s = me(), nx = nextWorld(s), done = {};
    D.TALES.forEach((w) => { if (worldDone(w, s)) done[w.id] = true; });
    W.showMap({ route: worldsRoute(s).map((w) => w.id), done, next: nx && nx.id, focus: nx && nx.id, showNums: true, onPin: (id) => openWorld(id) });
    $('#mapWho').innerHTML = `<span class="av" style="background:${s.color}">${heroFace(s)}</span><b>${esc(s.name)}</b>`;
    $('#mapStars').innerHTML = `${ic('star')} ${stars(s)} / ${route(s).length}`;
    const tl = [...E.tools(s)].filter((k) => D.TOOLS[k]); $('#mapTools').innerHTML = `🧰 Мои инструменты${tl.length ? ' · ' + tl.length : ''}`; $('#mapTools').title = tl.map((k) => D.TOOLS[k]).join(', ') || 'стандартный режим'; $('#mapTools').onclick = () => openTools();
    E.guide.say(nx ? ['map_hello', `Следующий мир — «${nx.title}».`] : ['world_done']);
  }

  // ───── МИР ТЕМЫ ─────
  let WD = null, sets = [], level = 0, inStation = false, ctl = null, lessonsOf = [], blockedT = 0, curI = 0;
  const lessonDone = (n) => me().done.includes(n) || !route().includes(n);
  let armFinale = false;
  async function openWorld(id, o = {}) {
    const wd = E.world(id); if (!wd) return;
    if (screen === 'world') leaveWorld();
    stopTrailer(); WD = wd; setScreen('world');
    $('#worldLoad').hidden = false; $('#panel').hidden = true; $('#modal').hidden = true; W.setPanel(0); inStation = false;
    $('#wTitle').textContent = wd.title; $('#wPlace').textContent = wd.place + ' · ' + wd.geo[2];
    document.documentElement.style.setProperty('--wc', wd.color);
    lessonsOf = wd.lessons.map((n) => E.lesson(n));
    level = lessonsOf.findIndex((L) => !lessonDone(L.n)); const complete = level < 0; if (complete) level = lessonsOf.length; armFinale = !complete;
    sets = [];
    await W.showWorld(wd, { lessons: lessonsOf, done: lessonsOf.map((L) => lessonDone(L.n)), level: Math.min(level, lessonsOf.length - 1), complete, hero: me().hero || 'heroB', palColor: me().color, onStation: (i) => clickStation(i), lastGate: false });
    if (WD !== wd) return;
    W.tick((t, dt) => TECH.tick(dt));
    W.onHeroMove = heroMoved; W.onBlocked = () => { if (performance.now() - blockedT > 6000) { blockedT = performance.now(); E.guide.say('blocked'); } };
    // строим сцены всех станций: мир сразу «живой»
    for (let i = 0; i < W.stations.length; i++) { const s = await LEARN.build(W.stations[i], lessonsOf[i]); if (WD !== wd) return; sets[i] = s; ambient(s); }
    decorate(wd);
    $('#worldLoad').hidden = true;
    walkers(wd);
    drawDots();
    if (o.station != null) return startStation(o.station, o);
    if (complete) E.guide.say('Этот мир уже пройден! Можно повторить любую станцию: нажми на её флажок.');
    else if (level === 0) E.guide.say([wd.intro, 'pal', 'go_station']);
    else E.guide.say('find_flag');
  }
  // фоновая жизнь сцены: экраны светятся, персонажи иногда машут
  function ambient(set) {
    const pc = set.objs.pc; pc && pc.userData.screen && pc.userData.screen.set('desktop');
    const ks = set.objs.kiosk; ks && ks.userData.screen.set('search');
    const car = set.objs.car; car && car.userData.spin && car.userData.spin(true);
    // персонажи гуляют по своей площадке, останавливаются, машут
    const busy = () => inStation && sets[curI] === set;
    Object.values(set.actors).forEach((A) => {
      let tgt = null, wait = 1 + Math.random() * 4, was = false;
      W.tick((t, dt) => {
        if (busy()) { if (was) { was = false; tgt = null; } return; }
        if (A.sitting) return;
        was = true;
        if (!tgt) { wait -= dt; if (wait > 0) return; const a = Math.random() * 6.28, r = 1.2 + Math.random() * 3.2; tgt = A.home.clone().add(new T.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); if (Math.hypot(tgt.x, tgt.z + 2) > 7.2) tgt = A.home.clone(); A.play('walk'); return; }
        const p = A.obj.position, d = tgt.clone().sub(p); d.y = 0; const L = d.length();
        if (L < 0.08) { tgt = null; wait = 2 + Math.random() * 5; A.play('idle'); if (Math.random() < 0.35) A.once(E.pick(['wave', 'act'])); return; }
        p.addScaledVector(d.normalize(), Math.min(L, 1.15 * dt)); const ry = Math.atan2(d.x, d.z); A.obj.rotation.y += Math.atan2(Math.sin(ry - A.obj.rotation.y), Math.cos(ry - A.obj.rotation.y)) * Math.min(1, dt * 8);
      });
    });
  }
  // модели информатики по краям площадок: сервер, роутер, рука-робот, дрон, процессор…
  async function decorate(wd) {
    const spots = [[7.4, -4.8], [7.4, 4.8], [5.2, -7.0], [5.2, 7.0]], L = TECH.decor; let n = wd.id.length;
    for (const st of W.stations) {
      for (const [a, b] of spots) {
        const kind = L[n++ % L.length]; const o = await TECH.make(kind); if (WD !== wd) return;
        o.position.copy(LEARN.loc(a, b)); o.rotation.y = Math.PI + (b < 0 ? 0.5 : -0.5); st.stage.add(o);
        W.tick((t, dt) => TECH.anyTick(o, t, dt)); W.click(o, () => LEARN.onInspect && LEARN.onInspect(o, null), null);
      }
    }
  }
  // прохожие на дорожке мира: дети и взрослые идут по своим делам
  async function walkers(wd) {
    if (!W.route) return; const kinds = ['kidB', 'kidG', 'teacher', 'kidG', 'kidB', 'elder'];
    for (let i = 0; i < kinds.length; i++) {
      const A = await W.spawn(kinds[i]); if (WD !== wd) return;
      W.add(A.obj); let u = (i + 0.5) / kinds.length, dir = i % 2 ? 1 : -1; const side = (i % 3 - 1) * 1.3, sp = 0.008 + Math.random() * 0.004; A.play('walk');
      const tan = new T.Vector3(), pos = new T.Vector3();
      W.tick((t, dt) => {
        u += dir * sp * dt; if (u > 0.98 || u < 0.02) { dir = -dir; u = Math.min(0.98, Math.max(0.02, u)); }
        W.route.getPointAt(u, pos); W.route.getTangentAt(u, tan); if (dir < 0) tan.negate();
        pos.x += -tan.z * side; pos.z += tan.x * side; pos.y = W.H(pos.x, pos.z);
        A.obj.position.copy(pos); A.obj.rotation.y = Math.atan2(tan.x, tan.z);
      });
    }
  }
  function drawDots() {
    $('#lvDots').innerHTML = lessonsOf.map((L, i) => `<button type="button" class="${lessonDone(L.n) ? 'done' : i === level ? 'cur' : 'lock'}" data-i="${i}" title="${esc(L.t)}" aria-label="Станция ${i + 1}: ${esc(L.t)}">${lessonDone(L.n) ? ic('check') : i + 1}</button>`).join('') + `<button type="button" class="${level >= lessonsOf.length ? 'cur' : 'lock'} key" data-i="key" title="Ключ мира" aria-label="Ключ мира">🔑</button>`;
    $$('#lvDots [data-i]').forEach((b) => (b.onclick = () => (b.dataset.i === 'key' ? goKey() : clickStation(+b.dataset.i))));
  }
  function clickStation(i) {
    if (inStation) return;
    if (i > level) { E.guide.say('blocked'); return; }
    W.goStation(i).then((ok) => { if (ok && !inStation) startStation(i); });
  }
  function heroMoved(p) {
    if (inStation || !WD || !sets.length) return;
    if (level < W.stations.length) { const s = W.stations[level]; if (Math.hypot(p.x - s.p.x, p.z - s.p.z) < 3.2 && !W.busyWalking()) startStation(level); }
    else if (armFinale && W.goalPos && Math.hypot(p.x - W.goalPos.x, p.z - W.goalPos.z) < 4) { armFinale = false; worldFinale(); }
  }
  $('#rGo').onclick = () => { if (inStation) return; if (level < W.stations.length) clickStation(level); else goKey(); };
  function goKey() { if (level < lessonsOf.length) { E.guide.say('blocked'); return; } W.goEnd().then(() => worldFinale()); }
  $('#wBack').onclick = () => show('map');
  function leaveWorld() { if (ctl) ctl.stop = true; ctl = null; QUEST.abort(); E.guide.stop(); inStation = false; WD = null; W.hold(null); $('#panel').hidden = true; W.onHeroMove = null; lensOff(); xrayOff(); }

  // ───── ПАНЕЛЬ СТАНЦИИ ─────
  const P = { num: $('#pNum'), sub: $('#pSub'), title: $('#pTitle'), body: $('#pBody'), foot: $('#pFoot'), plan: $('#pPlan'), teacher: $('#pTeacher div') };
  function panel(o) {
    $('#panel').hidden = false;
    W.setPanel(innerWidth > 900 && !$('#panel').classList.contains('fold') ? Math.min(430, innerWidth * 0.34) : 0);
    if (o.num != null) P.num.textContent = o.num;
    if (o.sub != null) P.sub.textContent = o.sub;
    if (o.title != null) P.title.textContent = o.title;
    if (o.body != null) P.body.innerHTML = o.body;
    P.foot.innerHTML = o.foot || '';
  }
  $('#pFold').onclick = () => { const f = $('#panel').classList.toggle('fold'); W.setPanel(innerWidth > 900 && !f ? Math.min(430, innerWidth * 0.34) : 0); };
  const missionsFor = (L) => (E.has('short') ? L.missions.slice(0, 1) : L.missions);
  function plan(stage) {
    const L = lessonsOf[curI]; const ms = missionsFor(L);
    const items = [['learn', '👀 Смотрим'], ...ms.map((m, i) => ['m' + i, `⭐ Миссия ${i + 1}`]), ['key', '🏁 Готово']];
    const idx = items.findIndex((x) => x[0] === stage);
    P.plan.innerHTML = items.map(([k, l], i) => `<span class="${i < idx ? 'ok' : i === idx ? 'cur' : ''}">${l}</span>`).join('<i></i>');
  }
  async function startStation(i, o = {}) {
    if (inStation || !sets[i]) return; inStation = true; curI = i; LEARN.reset(sets[i]);
    const st = W.stations[i], L = lessonsOf[i], set = sets[i];
    W.markStation(i);
    st.flag && (st.flag.visible = false); st.L && st.L.el.classList.add('off3');
    W.setHero(st.stage.localToWorld(LEARN.loc(-1.6, -5.6)), st.stage.rotation.y + 0.5);
    LEARN.wide(set, 12, 5.6);
    P.teacher.innerHTML = `<p><b>Вместе в классе:</b> ${esc(L.team || '')}</p>`;
    if (o.phase === 'mission') return runMissions(i, o.mission || 0);
    plan('learn');
    panel({ num: i + 1, sub: `Станция ${i + 1} · урок ${L.n}`, title: L.t, body: `<div class="story">${esc(L.story)}</div>`,
      foot: `<button class="btn gold" id="sLearn" type="button">${ic('play')} Смотреть урок</button>${lessonDone(L.n) ? `<button class="btn ghost" id="sSkip" type="button">Сразу к миссии</button>` : ''}<button class="btn ghost" id="sLeave" type="button">${ic('back')} Отойти</button>` });
    $('#sLearn').onclick = () => runLearn(i);
    $('#sSkip') && ($('#sSkip').onclick = () => runMissions(i, 0));
    $('#sLeave').onclick = () => endStation(false);
    if (o.step != null) return runLearn(i, o);
    const ok = await E.guide.say(L.story);
    if (ok && inStation && curI === i && P.body.querySelector('.story') && !ctl) runLearn(i);
  }
  async function runLearn(i, o = {}) {
    if (ctl) return; const set = sets[i], L = lessonsOf[i];
    LEARN.reset(set);
    const my = (ctl = { skip: false, stop: false, i: o.step || 0 });
    const jump = (j) => { my.jump = j; my.skip = true; E.guide.stop(); };
    const render = (k, n, s) => {
      panel({ body: `<div class="steps">${L.learn.map((x, j) => `<button type="button" class="${j < k ? 'ok' : j === k ? 'cur' : ''}" data-j="${j}" aria-label="Шаг ${j + 1}">${j + 1}</button>`).join('')}</div><p class="say">${esc(s.say)}</p>`,
        foot: `<button class="ic big" id="lPrev" type="button" title="Назад" aria-label="Предыдущий шаг">${ic('left')}</button><button class="ic big" id="lRe" type="button" title="Повторить шаг" aria-label="Повторить шаг">${ic('replay')}</button><button class="ic big" id="lNext" type="button" title="Дальше" aria-label="Следующий шаг">${ic('arrowR')}</button><button class="btn gold" id="lGo" type="button">${ic('star')} К миссии</button>` });
      $$('.steps [data-j]').forEach((b) => (b.onclick = () => jump(+b.dataset.j)));
      $('#lPrev').onclick = () => jump(Math.max(0, k - 1)); $('#lRe').onclick = () => jump(k); $('#lNext').onclick = () => { my.skip = true; E.guide.stop(); };
      $('#lGo').onclick = () => { my.stop = true; E.guide.stop(); ctl = null; runMissions(i, 0); };
    };
    const ok = await LEARN.play(set, { ctl: my, onStep: render });
    if (my !== ctl) return; ctl = null;
    if (!ok) return;
    LEARN.wide(set, 12, 5.6);
    panel({ body: `<p class="say">${esc(D.LINES.learn_end)}</p>`, foot: `<button class="btn gold" id="lGo2" type="button">${ic('star')} Начать миссию</button><button class="btn ghost" id="lAgain" type="button">${ic('replay')} Посмотреть ещё раз</button>` });
    $('#lGo2').onclick = () => runMissions(i, 0); $('#lAgain').onclick = () => runLearn(i);
    await E.guide.say('learn_end');
  }
  async function runMissions(i, from = 0) {
    if (ctl) { ctl.stop = true; ctl = null; }
    const set = sets[i], L = lessonsOf[i], st = W.stations[i]; const ms = missionsFor(L);
    LEARN.reset(set);
    const stat = (me().stat[L.n] = me().stat[L.n] || { tries: 0, hints: 0 });
    for (let k = from; k < ms.length; k++) {
      if (!inStation || curI !== i) return;
      const m = ms[k]; plan('m' + k);
      panel({ num: i + 1, sub: `Станция ${i + 1} · миссия ${k + 1} из ${ms.length}`, title: L.t, body: `<p class="say mission">${esc(m.say)}</p><div class="qui" id="qui"></div>`,
        foot: `<button class="btn ghost" id="qHint" type="button">${ic('hint')} Подсказка</button><button class="btn ghost" id="qSay" type="button">${ic('replay')} Повторить</button>` });
      $('#qHint').onclick = () => QUEST.hint(); $('#qSay').onclick = () => E.guide.say(m.say);
      E.guide.say(m.say);
      const res = await QUEST.run(m, { st, set, ui: $('#qui') });
      if (!res) return; // прервано
      stat.tries += res.tries; stat.hints += res.hints; save();
      if (k < ms.length - 1 && E.has('breaks')) await breakCard();
      LEARN.reset(set);
    }
    stationDone(i);
  }
  function breakCard() {
    return new Promise((res) => {
      panel({ body: `<div class="break"><div class="breath"></div><p class="say">${esc(E.has('breath') ? D.LINES.breath : D.LINES.break)}</p></div>`, foot: `<button class="btn gold" id="bOk" type="button">${ic('check')} Я готов</button>` });
      E.guide.say(E.has('breath') ? 'breath' : 'break'); W.pal && W.pal.once('dance', 'idle', 3000);
      $('#bOk').onclick = () => res();
    });
  }
  function stationDone(i) {
    const L = lessonsOf[i], s = me();
    if (!s.done.includes(L.n)) s.done.push(L.n); save();
    plan('key'); W.celebrate(); E.sfx.win(); E.confetti(50);
    W.updateStation(i, `Урок ${L.n} · ✓`);
    const RF = ['😃 Понял', '🙂 С подсказкой', '🤔 Хочу повторить'];
    panel({ sub: `Станция ${i + 1} пройдена`, body: `<div class="win"><div class="bigstar">⭐</div><p class="say">${esc(D.LINES.level_done)}</p><p>Как прошло?</p><div class="moods">${RF.map((r, k) => `<button type="button" data-r="${k}">${r}</button>`).join('')}</div></div>`, foot: `<button class="btn gold" id="sNext" type="button">${ic('walk')} Идти дальше</button>` });
    $$('.moods [data-r]').forEach((b) => (b.onclick = () => { s.refl[L.n] = +b.dataset.r; save(); $$('.moods [data-r]').forEach((x) => x.classList.toggle('on', x === b)); }));
    E.guide.say('level_done');
    if (i === level) { level++; W.openBlocker(i); }
    drawDots();
    $('#sNext').onclick = () => endStation(true);
  }
  function endStation(moved) {
    const i = curI, st = W.stations[i];
    if (st) { st.flag && (st.flag.visible = true); st.L && st.L.el.classList.remove('off3'); }
    QUEST.abort(); if (ctl) { ctl.stop = true; ctl = null; } E.guide.stop();
    sets[i] && LEARN.reset(sets[i]);
    inStation = false; W.hold(null); $('#panel').hidden = true; W.setPanel(0);
    const back = st.p.clone(); back.addScaledVector(st.tg, moved ? 3.2 : -3.5); W.setHero(back, Math.atan2(st.tg.x, st.tg.z));
    W.follow.yaw = Math.atan2(st.tg.x, st.tg.z) + Math.PI + 0.4; W.snap();
    W.markStation(Math.min(level, W.stations.length - 1));
    if (moved) E.guide.say(level >= lessonsOf.length ? ['obstacle_gone', 'Впереди золотой ключ! Иди к нему.'] : ['obstacle_gone', 'go_station']);
  }
  function worldFinale() {
    if (inStation || !WD || level < lessonsOf.length) return; inStation = true;
    const wd = WD; W.celebrate(); E.sfx.win(); E.confetti(80);
    const done = worldsRoute().filter((w) => worldDone(w)).length, nx = nextWorld();
    $('#modal').hidden = false;
    $('#modal').innerHTML = `<div class="mbox card"><div class="bigkey">🔑</div><h2>Ключ мира «${esc(wd.title)}»!</h2><p>${esc(wd.finale)}</p><p class="muted">Ключей: ${done} из ${worldsRoute().length} · звёзд: ${stars()}</p><div class="mbtns"><button class="btn gold big" id="fMap" type="button">${ic('map')} ${nx ? 'К следующему миру' : 'На карту'}</button><button class="btn ghost" id="fStay" type="button">Остаться</button></div></div>`;
    E.guide.say([wd.finale, nx ? `Следующий мир — «${nx.title}».` : 'world_done']);
    $('#fMap').onclick = () => { $('#modal').hidden = true; show('map'); };
    $('#fStay').onclick = () => { $('#modal').hidden = true; inStation = false; const p = W.goalPos.clone(); p.x -= 7; W.goTo(p, 0.5); };
  }

  // ───── исследовательские инструменты: Лупа и Рентген ─────
  let lens = false, xray = false;
  function lensOff() { lens = false; $('#rLens').classList.remove('on'); document.body.classList.remove('lens'); }
  $('#rLens').onclick = () => { lens = !lens; $('#rLens').classList.toggle('on', lens); document.body.classList.toggle('lens', lens); E.guide.say(lens ? 'scan' : 'scan_off'); };
  LEARN.onInspect = (o, set) => {
    if (!lens) return;
    const name = o.userData.name || (o.userData.inner && o.userData.inner.userData.name) || 'Предмет';
    LEARN.glow(set, o, 1600); E.toast('🔍 ' + name); E.guide.say(name);
  };
  const xmats = [];
  function xrayOff() { xray = false; $('#rXray').classList.remove('on'); xmats.forEach(([m, op, tr, dw]) => { m.opacity = op; m.transparent = tr; m.depthWrite = dw; }); xmats.length = 0; }
  $('#rXray').onclick = () => {
    if (xray) { xrayOff(); return; }
    const i = inStation ? curI : Math.min(level, sets.length - 1); const set = sets[i]; if (!set) return;
    xray = true; $('#rXray').classList.add('on'); E.guide.say('xray');
    const inside = new Set(); Object.values(set.objs).forEach((o) => { if (o.userData.parts) TECH.pcParts.forEach((p) => o.userData.parts[p] && o.userData.parts[p].traverse((c) => inside.add(c))); });
    set.root.traverse((c) => { if (c.isMesh && !inside.has(c) && c.material) [].concat(c.material).forEach((m) => { if (xmats.some((x) => x[0] === m)) return; xmats.push([m, m.opacity, m.transparent, m.depthWrite]); m.transparent = true; m.opacity = 0.22; m.depthWrite = false; }); });
    if (set.objs.pc) LEARN.cam(set, 'pc', 4, 2);
  };

  // ───── ящик инструментов ─────
  $('#wTools').onclick = () => openTools();
  $('#toolsClose').onclick = () => ($('#tools').hidden = true);
  function openTools() {
    const s = me(), t = E.tools(s);
    $('#toolList').innerHTML = Object.entries(D.TOOLS).map(([k, n]) => `<label class="tl"><input type="checkbox" data-t="${k}" ${t.has(k) ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('');
    $$('#toolList [data-t]').forEach((x) => (x.onchange = () => { s.over[x.dataset.t] = x.checked; save(); E.applyTools(); }));
    $('#tools').hidden = false; E.guide.say('tools_tip');
  }

  // ───── джойстик ─────
  (() => {
    const j = $('#joy'), dot = j.querySelector('i'); let on = null;
    const set = (e) => { const r = j.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const L = Math.hypot(dx, dy); if (L > 1) { dx /= L; dy /= L; } dot.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; W.setJoy(dx, -dy); };
    j.addEventListener('pointerdown', (e) => { on = e.pointerId; j.setPointerCapture(e.pointerId); j.classList.add('on'); set(e); });
    j.addEventListener('pointermove', (e) => on === e.pointerId && set(e));
    const up = () => { on = null; j.classList.remove('on'); dot.style.transform = ''; W.setJoy(0, 0); };
    j.addEventListener('pointerup', up); j.addEventListener('pointercancel', up);
  })();

  // ───── МОЙ ПУТЬ ─────
  function renderRoute() {
    const s = me(), nx = nextWorld(s);
    $('#routeBody').innerHTML = `<div class="pg-in"><div class="route-hero card"><span class="av" style="background:${s.color}">${heroFace(s)}</span><div><h1>Мой путь, ${esc(s.name)}</h1><p class="muted">⭐ ${stars(s)} из ${route(s).length} · 🔑 ${worldsRoute(s).filter((w) => worldDone(w, s)).length} из ${worldsRoute(s).length}</p></div>${E.me ? '' : '<button class="btn gold" id="rDiag" type="button">Пройти игру-настройку</button>'}</div>
    <div class="route-list">${worldsRoute(s).map((w, i) => { const dn = worldDone(w, s); return `<button class="rt card ${dn ? 'done' : ''} ${nx === w ? 'next' : ''}" type="button" data-w="${w.id}" style="--c:${w.color}"><span class="n">${dn ? '🔑' : i + 1}</span><span class="t"><b>${esc(w.title)}</b><small>${esc(w.geo[2])}</small><small>${w.lessons.filter((n) => route(s).includes(n)).map((n) => `${s.done.includes(n) ? '⭐' : '☆'} ${esc(E.lesson(n).t)}`).join(' · ')}</small></span></button>`; }).join('')}</div></div>`;
    $$('#routeBody [data-w]').forEach((b) => (b.onclick = () => openWorld(b.dataset.w)));
    $('#rDiag') && ($('#rDiag').onclick = () => startDiag(true));
  }

  // ───── ПАНЕЛЬ УЧИТЕЛЯ (видит только учитель) ─────
  let tSel = null, tTab = 'stu', tOK = false;
  const CRIT = ['Понимает инструкцию', 'Выполняет цифровое действие', 'Пользуется поддержкой осознанно', 'Исправляет ошибку', 'Участвует в группе'];
  const FN = (f) => (D.FEATURES.find((x) => x.id === f) || {}).name || f;
  const MT = { ergo: 'починить рабочее место', sort: 'разнести по ящикам', bits: 'лампочки-биты', query: 'точный запрос', gates: 'ворота-ответы', order: 'расставить по порядку', find: 'найти в 3D', rgb: 'смешать свет', pixel: 'пиксельная стена', crop: 'кадрирование', ai: 'машина ИИ', spot: 'найти ошибки ИИ', code: 'программа для черепашки', ifsim: 'условие «если»', fixtext: 'исправить текст', format: 'оформить текст', type: 'набрать на клавиатуре', cells: 'таблица' };
  function renderTeacher() {
    const root = $('#teacherBody'), pin = E.LS.get('pin', null);
    if (!tOK && pin) {
      root.innerHTML = `<div class="pg-in"><div class="card box narrow"><h2>Вход для учителя</h2><input class="field" id="pinIn" type="password" inputmode="numeric" aria-label="PIN учителя" placeholder="PIN"><div class="choices"><button class="btn gold" id="pinOk" type="button">Войти</button></div><p class="muted">PIN хранится только в этом браузере.</p></div></div>`;
      const ok = () => { if ($('#pinIn').value === pin) { tOK = true; renderTeacher(); } else E.toast('Неверный PIN'); };
      $('#pinOk').onclick = ok; $('#pinIn').onkeydown = (e) => e.key === 'Enter' && ok(); $('#pinIn').focus(); return;
    }
    tOK = true; const S0 = E.students;
    if (!tSel && S0[0]) tSel = S0[0].id;
    const tabs = [['stu', '👦 Ученики и маршрут'], ['plan', '📚 Уроки и цели (34)'], ['obs', '📝 Карта наблюдения'], ['meth', '🌍 Методики']];
    root.innerHTML = `<div class="pg-in"><div class="pg-head"><h1>${ic('teacher')} Панель учителя</h1><p class="muted">Особенности учеников и коды целей видит только учитель. Ребёнок видит только «Мои инструменты».</p></div>
      <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button class="btn sm ${tTab === k ? 'gold' : 'ghost'}" type="button" role="tab" aria-selected="${tTab === k}" data-tab="${k}">${l}</button>`).join('')}</div><div id="tBody"></div></div>`;
    $$('[data-tab]', root).forEach((b) => (b.onclick = () => { tTab = b.dataset.tab; renderTeacher(); }));
    const body = $('#tBody', root);
    if (tTab === 'stu') renderStudents(body);
    if (tTab === 'plan') body.innerHTML = `<div class="card box"><div class="scroll"><table><thead><tr><th>№</th><th>Мир (видит ребёнок)</th><th>Станция-урок</th><th>Тема КТП</th><th>Код цели</th><th>Цель обучения</th><th>3D-показ</th><th>Миссии</th></tr></thead><tbody>${D.TALES.map((w) => w.lessons.map((n) => { const L = E.lesson(n); return `<tr><td><span class="chip" style="background:${w.color}33">${n}</span></td><td>${esc(w.title)}<br><small class="muted">${esc(w.geo[2])}</small></td><td>${esc(L.t)}</td><td>${esc(L.ktp || '')}${L.sor ? ' <span class="chip warn">СОР</span>' : ''}</td><td><b>${esc(L.code || '')}</b></td><td>${esc(L.goal || '')}</td><td>${L.learn.length} шагов</td><td>${L.missions.map((m) => esc(MT[m.type] || m.type)).join(', ')}</td></tr>`; }).join('')).join('')}</tbody></table></div></div>`;
    if (tTab === 'obs') renderObs(body);
    if (tTab === 'meth') body.innerHTML = `<div class="card box"><h2>Мировые методики в платформе</h2>${Object.values(D.METHODS).map((m) => `<h3>${esc(m.name)}</h3><p>${esc(m.what)}<br><span class="muted">${esc(m.src)}</span></p>`).join('')}</div>`;
  }
  function renderStudents(body) {
    const S0 = E.students, s = S0.find((x) => x.id === tSel), pin = E.LS.get('pin', null);
    const C = window.CLOUD;
    body.innerHTML = `<div class="grid2"><div class="card box"><h2>Ученики</h2>
      <details class="reg" ${S0.length ? '' : 'open'}><summary class="btn sm gold">＋ Зарегистрировать ученика</summary>
        <div class="inrow"><input class="field" id="nsName" placeholder="Имя ученика" aria-label="Имя нового ученика" maxlength="24"></div>
        <div class="inrow"><label><input type="radio" name="nsHero" value="heroB" checked> 👦 мальчик</label><label><input type="radio" name="nsHero" value="heroG"> 👧 девочка</label></div>
        <p class="muted">Особенности (видит только учитель) — карта и инструменты ребёнка настроятся сразу:</p>
        <div class="feats sm">${D.FEATURES.map((f) => `<label class="feat"><input type="checkbox" data-nf="${f.id}"><span><b>${esc(f.name)}</b><small>${esc(f.short)}</small></span></label>`).join('')}</div>
        <label class="muted">Начать с урока <select class="field" id="nsStart">${Object.values(D.LESSONS).map((L) => `<option value="${L.n}">${L.n}. ${esc(L.t)}</option>`).join('')}</select></label>
        <div class="inrow"><button class="btn gold" id="nsAdd" type="button">✓ Зарегистрировать</button></div></details>
      <div class="stu-list">${S0.map((x) => `<button class="stu ${x.id === tSel ? 'on' : ''}" type="button" data-id="${x.id}"><span class="av" style="background:${x.color}">${heroFace(x)}</span><span>${esc(x.name)}<small>⭐ ${x.done.length} · ${x.diag ? '🎮 ответы есть' : '🎮 ещё не играл'} · ${x.feats.length ? x.feats.map(FN).join(', ') : 'без особенностей'}</small></span></button>`).join('') || '<p class="muted">Пока никого. Зарегистрируйте учеников, например: Арсен, Алия.</p>'}</div>
      <h3>🏫 Класс в облаке</h3>
      ${C && C.code ? `<p>Код класса: <b class="mono">${esc(C.code)}</b> ${C.on ? '<span class="chip ok">облако подключено</span>' : '<span class="chip warn">облако недоступно здесь</span>'}</p><p class="muted">Откройте эту ссылку на компьютерах или планшетах детей — список класса появится там сам, а ответы и прогресс детей придут сюда:</p><div class="inrow"><input class="field" id="clLink" readonly value="${esc(C.link())}" aria-label="Ссылка класса"><button class="btn ghost sm" id="clCopy" type="button">📋 Копировать</button></div><button class="btn ghost sm" id="clLeave" type="button">Отключить этот браузер от класса</button>`
        : `<p class="muted">Создайте класс — данные учеников будут сохраняться в облаке и собираться у вас с любых устройств.${C && C.on ? '' : ' (Облако работает на опубликованном сайте GitHub; в этом окне — только локально.)'}</p><div class="inrow"><button class="btn gold sm" id="clNew" type="button">Создать класс</button></div><div class="inrow"><input class="field" id="clCode" placeholder="или введите код класса" aria-label="Код класса" maxlength="16"><button class="btn ghost sm" id="clJoin" type="button">Подключить</button></div>`}
      <h3>Перенос данных без интернета</h3><p class="muted">Код с данными можно перенести вручную.</p>
      <div class="inrow"><button class="btn ghost sm" id="exp" type="button">📤 Скопировать код данных</button><button class="btn ghost sm" id="imp" type="button">📥 Вставить код</button></div>
      <textarea class="field" id="ioBox" hidden aria-label="Код данных"></textarea>
      <div class="inrow"><input class="field" id="pinSet" type="password" inputmode="numeric" placeholder="${pin ? 'Новый PIN' : 'Задать PIN'}" aria-label="PIN учителя" maxlength="8"><button class="btn ghost sm" id="pinSave" type="button">🔒 Сохранить PIN</button></div>
    </div><div>${s ? studentCard(s) : '<div class="card box"><p>Выберите или зарегистрируйте ученика.</p></div>'}</div></div>`;
    $('#clNew') && ($('#clNew').onclick = async () => { const ok = await C.join(C.newCode()); E.toast(ok ? 'Класс создан' : 'Класс создан локально: облако недоступно'); renderTeacher(); });
    $('#clJoin') && ($('#clJoin').onclick = async () => { const ok = await C.join($('#clCode').value); E.toast(ok ? 'Класс подключён' : 'Код не подошёл или облако недоступно'); renderTeacher(); });
    $('#clCopy') && ($('#clCopy').onclick = () => { $('#clLink').select(); try { navigator.clipboard.writeText($('#clLink').value).then(() => E.toast('Ссылка скопирована')); } catch (e) {} });
    $('#clLeave') && ($('#clLeave').onclick = () => { C.leave(); renderTeacher(); });
    $('#nsAdd').onclick = () => { const v = $('#nsName').value.trim(); if (!v) { E.toast('Введите имя'); return; } const n = E.newStudent(v); n.hero = ($('[name=nsHero]:checked') || {}).value || 'heroB'; n.color = E.COLORS[E.students.length % E.COLORS.length]; n.feats = $$('[data-nf]').filter((c) => c.checked).map((c) => c.dataset.nf); n.start = +$('#nsStart').value || 1; E.students.push(n); tSel = n.id; E.save(); E.toast('Зарегистрирован: ' + v); renderTeacher(); };
    $('#nsName').onkeydown = (e) => e.key === 'Enter' && $('#nsAdd').click();
    $$('.stu', body).forEach((b) => (b.onclick = () => { tSel = b.dataset.id; renderTeacher(); }));
    $('#exp').onclick = () => { const box = $('#ioBox'); box.hidden = false; box.value = btoa(unescape(encodeURIComponent(JSON.stringify(E.students)))); box.select(); try { navigator.clipboard.writeText(box.value); E.toast('Код скопирован'); } catch (e) {} };
    $('#imp').onclick = () => { const box = $('#ioBox'); if (box.hidden || !box.value) { box.hidden = false; box.value = ''; box.placeholder = 'Вставьте код и нажмите ещё раз'; box.focus(); return; } try { const arr = JSON.parse(decodeURIComponent(escape(atob(box.value.trim())))); if (!Array.isArray(arr)) throw 0; arr.forEach((a) => { const i = E.students.findIndex((x) => x.id === a.id); i >= 0 ? (E.students[i] = a) : E.students.push(a); }); E.save(); E.toast('Ученики загружены'); renderTeacher(); } catch (e) { E.toast('Код не подошёл'); } };
    $('#pinSave').onclick = () => { const v = $('#pinSet').value.trim(); E.LS.set('pin', v || null); E.toast(v ? 'PIN сохранён' : 'PIN убран'); };
    if (!s) return;
    $$('[data-f]', body).forEach((x) => (x.onchange = () => { s.feats = $$('[data-f]', body).filter((c) => c.checked).map((c) => c.dataset.f); E.save(); if (E.me === s) E.applyTools(); renderTeacher(); }));
    $('#sugApply') && ($('#sugApply').onclick = () => { s.feats = [...new Set([...s.feats, ...s.diag.feats])]; E.save(); renderTeacher(); });
    $('#stStart').onchange = (e) => { s.start = +e.target.value; E.save(); renderTeacher(); };
    $('#stName').onchange = (e) => { s.name = e.target.value.trim() || s.name; E.save(); renderTeacher(); };
    $('#stNotes').onchange = (e) => { s.notes = e.target.value; E.save(); };
    $('#stPlay').onclick = () => { E.setMe(s); show('map'); };
    $('#stDiag').onclick = () => { E.setMe(s); startDiag(false); };
    $('#stReset').onclick = () => { if (confirm(`Сбросить прогресс: ${s.name}?`)) { s.done = []; s.stat = {}; s.refl = {}; E.save(); renderTeacher(); } };
    $('#stDel').onclick = () => { if (confirm(`Удалить: ${s.name}?`)) { window.CLOUD && CLOUD.remove(s.id); E.students.splice(E.students.indexOf(s), 1); if (E.me === s) E.setMe(null); tSel = null; E.save(); renderTeacher(); } };
  }
  function studentCard(s) {
    const sug = new Set((s.diag && s.diag.feats) || []), tl = E.tools(s), r = route(s);
    const RF = ['😃 понял', '🙂 с подсказкой', '🤔 повторить'];
    return `<div class="card box"><div class="inrow"><span class="av" style="background:${s.color}">${heroFace(s)}</span><input class="field" id="stName" value="${esc(s.name)}" aria-label="Имя"><button class="btn gold sm" id="stPlay" type="button">▶ Играть как ${esc(s.name)}</button><button class="btn ghost sm" id="stDiag" type="button">🎮 Игра-настройка</button></div>
      <h3>Особенности ученика <span class="muted">(видит только учитель)</span></h3>
      ${s.diag ? `<p class="muted">🎮 Игра-настройка от ${s.diag.date}: ${s.diag.notes.length ? esc(s.diag.notes.join('; ')) : 'без затруднений'}. ${sug.size ? `Игра подсказывает: <b>${[...sug].map(FN).join(', ')}</b>. Это наблюдение, а не диагноз.` : ''}</p>${sug.size ? '<button class="btn gold sm" id="sugApply" type="button">Применить подсказки игры</button>' : ''}` : '<p class="muted">Игра-настройка ещё не пройдена.</p>'}
      ${s.diag && s.diag.answers && s.diag.answers.length ? `<details open><summary><b>Ответы в игре-настройке (${s.diag.answers.length})</b></summary><div class="scroll"><table><thead><tr><th>Задание</th><th>Вопрос</th><th>Ответ ребёнка</th></tr></thead><tbody>${s.diag.answers.map((x) => (Array.isArray(x) ? { s: x[0], q: x[1], a: x[2] } : x)).map((x) => `<tr><td>${esc(x.s)}</td><td>${esc(x.q)}</td><td>${esc(x.a)}</td></tr>`).join('')}</tbody></table></div></details>` : ''}
      <div class="feats">${D.FEATURES.map((f) => `<label class="feat ${sug.has(f.id) ? 'sug' : ''}"><input type="checkbox" data-f="${f.id}" ${s.feats.includes(f.id) ? 'checked' : ''}><span><b>${esc(f.name)}</b><small>${esc(f.short)}</small><small>${esc(f.tip)}</small></span></label>`).join('')}</div>
      <h3>Включённые инструменты</h3><div>${[...tl].filter((k) => D.TOOLS[k]).map((k) => `<span class="chip ok">${esc(D.TOOLS[k])}</span>`).join(' ') || '<span class="muted">стандартный режим</span>'}</div>
      <h3>Маршрут</h3><label>Начать с урока <select class="field" id="stStart">${Object.values(D.LESSONS).map((L) => `<option value="${L.n}" ${L.n === (s.start || 1) ? 'selected' : ''}>${L.n}. ${esc(L.t)}</option>`).join('')}</select></label>
      <p class="muted">${r.length} уроков в ${worldsRoute(s).length} мирах. ${tl.has('short') ? 'Одна миссия на станции. ' : ''}${tl.has('breaks') ? 'Перерыв между миссиями. ' : ''}${tl.has('fewer') ? 'Меньше предметов и вариантов. ' : ''}${tl.has('audio') ? 'Звуковой режим: всё озвучивается, кнопки-дубли в панели. ' : ''}${tl.has('scan') ? 'Одна кнопка: Пробел — следующий, Enter — выбрать. ' : ''}</p>
      <div class="scroll"><table><thead><tr><th>Урок</th><th>Статус</th><th>Ошибок</th><th>Подсказок</th><th>Рефлексия</th></tr></thead><tbody>${r.map((n) => { const L = E.lesson(n), st = s.stat[n]; return `<tr><td>${n}. ${esc(L.t)} <small class="muted">${esc(L.code || '')}</small></td><td>${s.done.includes(n) ? '<span class="chip ok">⭐ пройден</span>' : st ? '<span class="chip warn">начат</span>' : '—'}</td><td>${st ? st.tries : ''}</td><td>${st ? st.hints : ''}</td><td>${s.refl[n] != null ? RF[s.refl[n]] : ''}</td></tr>`; }).join('')}</tbody></table></div>
      <h3>Заметки</h3><textarea class="field" id="stNotes" aria-label="Заметки">${esc(s.notes || '')}</textarea>
      <div class="inrow"><button class="btn ghost sm" id="stReset" type="button">Сбросить прогресс</button><button class="btn coral sm" id="stDel" type="button">Удалить ученика</button></div></div>`;
  }
  function renderObs(body) {
    const S0 = E.students;
    body.innerHTML = `<div class="card box"><p class="muted">0 — пока не выполняет, 1 — с помощью, 2 — самостоятельно. Сравниваем ученика с ним самим: «до» и «после».</p><div class="scroll"><table><thead><tr><th>Ученик</th>${CRIT.map((c) => `<th>${c}<br><small>до / после</small></th>`).join('')}<th>Δ</th></tr></thead><tbody>${S0.map((s) => `<tr><td><b>${esc(s.name)}</b></td>${CRIT.map((c, ci) => `<td>${['b', 'a'].map((w) => `<select data-s="${s.id}" data-c="${ci}${w}" aria-label="${esc(s.name)}: ${c}, ${w === 'b' ? 'до' : 'после'}">${['', 0, 1, 2].map((v) => `<option ${String(s.obs[ci + w] == null ? '' : s.obs[ci + w]) === String(v) ? 'selected' : ''}>${v}</option>`).join('')}</select>`).join(' ')}</td>`).join('')}<td><b>${CRIT.reduce((a, c, ci) => a + (+s.obs[ci + 'a'] || 0) - (+s.obs[ci + 'b'] || 0), 0)}</b></td></tr>`).join('')}</tbody></table></div><button class="btn ghost sm" id="csv" type="button">📋 Скопировать таблицу (CSV)</button></div>`;
    $$('select', body).forEach((x) => (x.onchange = () => { const s = S0.find((y) => y.id === x.dataset.s); s.obs[x.dataset.c] = x.value; E.save(); renderObs(body); }));
    $('#csv', body).onclick = () => { const rows = [['Ученик', ...CRIT.flatMap((c) => [c + ' до', c + ' после'])], ...S0.map((s) => [s.name, ...CRIT.flatMap((c, i) => [s.obs[i + 'b'] == null ? '' : s.obs[i + 'b'], s.obs[i + 'a'] == null ? '' : s.obs[i + 'a']])])]; navigator.clipboard && navigator.clipboard.writeText(rows.map((r) => r.join(';')).join('\n')).then(() => E.toast('Скопировано')); };
  }

  // ───── ПЕДИДЕЯ и АВТОР ─────
  function renderPed() {
    const A = D.AUTHOR;
    $('#pedBody').innerHTML = `<div class="pg-in doc">
    <article class="card box"><p class="tag">${esc(A.track)}</p><h1>${esc(A.full)}</h1><p>Автор: <b>${esc(A.name)}</b>, ${esc(A.role.toLowerCase())}, ${esc(A.org)}.</p>
    <blockquote><b>Проблемный вопрос.</b> Как на уроке информатики в 5 классе обеспечить участие каждого ученика в общей практической деятельности, сохранив единую учебную цель и предоставив вариативную поддержку?</blockquote></article>
    <article class="card box"><h2>Актуальность: один класс — разные возможности</h2><p>Дети решают одну задачу, но стартовые возможности у них разные. Одному достаточно прочитать инструкцию, другому нужно увидеть действие, третьему — услышать, четвёртому — сделать перерыв. Если все получают одинаковый текст, одно время и один способ ответа, часть класса постоянно отстаёт, а ошибка не всегда говорит о незнании предмета.</p></article>
    <article class="card box"><h2>Цель и задачи</h2><p><b>Цель:</b> создать доступную цифровую среду для формирования предметных навыков по информатике и совместной учебной деятельности учащихся 5 класса с учётом индивидуальных образовательных потребностей.</p>
    <ol><li>Превратить 34 темы КТП «Информатика и искусственный интеллект» в живой 3D-мир: 13 миров на карте Казахстана, 34 станции-урока.</li><li>Учить через показ: на каждой станции 3D-персонажи и настоящие предметы двигаются и объясняют тему (ученик садится за компьютер, открывается системный блок, загорается процессор).</li><li>Закреплять делом: миссии прямо в мире — герой берёт и носит предметы, проходит ворота, включает лампы-биты, программирует черепашку.</li><li>Мягко выявлять удобный способ работы через игру-настройку, не называя ребёнка «особенным» и не ставя диагнозов.</li><li>Дать учителю панель: ученики, особенности, маршрут, прогресс, коды целей, карта наблюдения.</li></ol></article>
    <article class="card box"><h2>Как устроен урок-станция</h2><div class="scroll"><table><thead><tr><th>Шаг</th><th>Ученик</th><th>Учитель</th></tr></thead><tbody>
    <tr><td>🚶 Дорога</td><td>Ведёт своего героя по миру вместе с роботом Битом и находит флажок станции.</td><td>Ставит цель урока.</td></tr>
    <tr><td>👀 Смотрим</td><td>3D-сцена по шагам: персонажи действуют, предметы двигаются, Алдар объясняет. Можно вернуться, повторить, покрутить камеру, взять Лупу или Рентген.</td><td>Комментирует, задаёт вопросы.</td></tr>
    <tr><td>⭐ Миссии</td><td>Две миссии руками прямо в мире. Каждое действие продублировано кнопками.</td><td>Наблюдает, видит ошибки и подсказки.</td></tr>
    <tr><td>🧘 Перерыв</td><td>Разминка или дыхание, если включено.</td><td>Регулирует темп.</td></tr>
    <tr><td>🤝 Вместе</td><td>Задание для пары или группы (в панели «Работа в классе»).</td><td>Следит за участием каждого.</td></tr>
    <tr><td>⭐ Звезда</td><td>Отмечает, как прошло. Препятствие исчезает — путь к следующей станции открыт.</td><td>Заполняет карту наблюдения.</td></tr></tbody></table></div></article>
    <article class="card box"><h2>Новизна</h2><div class="three"><div><h3>🎮 Игра-настройка</h3><p>Музыкальная проверка, «Найди число в кружке», «Зоркий глаз», «Читалочка», «Поймай звёздочки», «Светофор» и короткий разговор. Ребёнок играет, а платформа подбирает инструменты.</p></div><div><h3>🗺️ Живая страна</h3><p>Карта Казахстана с порталами: Астана, Бурабай, Караганда, Алматы, Шымкент, Туркестан, Актау, Атырау, Актобе, Байконур, Павлодар, Усть-Каменогорск, Уральск. В каждом мире — дорога, станции, препятствия и золотой ключ.</p></div><div><h3>🧰 Инструменты вместо ярлыков</h3><p>Ребёнок видит не «диагноз», а «Мои инструменты» и сам их меняет. Особенности видит только учитель.</p></div></div></article>
    <article class="card box"><h2>12 групп потребностей и инструменты</h2><div class="scroll"><table><thead><tr><th>Потребность</th><th>Инструменты</th><th>Совет учителю</th></tr></thead><tbody>${D.FEATURES.map((f) => `<tr><td><b>${esc(f.name)}</b></td><td>${f.tools.map((t2) => `<span class="chip">${esc(D.TOOLS[t2])}</span>`).join(' ')}</td><td>${esc(f.tip)}</td></tr>`).join('')}</tbody></table></div></article>
    <article class="card box"><h2>Мировые методики</h2>${Object.values(D.METHODS).map((m) => `<p><b>${esc(m.name)}.</b> ${esc(m.what)} <span class="muted">${esc(m.src)}</span></p>`).join('')}</article>
    <article class="card box"><h2>Оценка эффективности</h2><p>Входное задание → работа в мирах → итоговое задание той же сложности. Сравнивается динамика ученика с ним самим: 0 — пока не выполняет, 1 — с помощью, 2 — самостоятельно. Платформа фиксирует ошибки, подсказки и рефлексию по каждому уроку.</p><blockquote>«У каждого ребёнка есть свой ключ к успеху».</blockquote></article></div>`;
  }
  function renderAuthor() {
    const A = D.AUTHOR;
    $('#authorBody').innerHTML = `<div class="pg-in"><div class="card box author"><img src="img/author.jpg" alt="${esc(A.name)}, ${esc(A.role.toLowerCase())}"><div><p class="tag">Автор педагогической идеи</p><h1>${esc(A.name)}</h1>
    <dl class="facts"><dt>Должность</dt><dd>${esc(A.role)}</dd><dt>Организация</dt><dd>${esc(A.org)}</dd><dt>Предмет</dt><dd>${esc(A.subject)}</dd><dt>Идея</dt><dd>${esc(A.full)}</dd><dt>Направление</dt><dd>${esc(A.track)}</dd></dl>
    <blockquote>«Каждый ребёнок имеет право на доступный путь к общей цели».</blockquote>
    <p class="muted">3D-модели: Poly Haven, Quaternius, Kenney (CC0); робот — RobotExpressive (CC0). Голос Алдара — синтез речи.</p></div></div></div>`;
  }

  // ───── ТРЕЙЛЕР: снимается прямо в 3D-движке ─────
  let trRun = 0;
  function stopTrailer() { if (screen === 'trailer') { trRun++; QUEST.abort(); E.guide.stop(); W.hold(null); W.freeRoam = false; } }
  $('#trClose').onclick = () => show('title');
  async function playTrailer() {
    const my = ++trRun; const alive = () => my === trRun && screen === 'trailer';
    const shots = D.TRAILER, cap = $('#trCap');
    const say = async (k) => { cap.textContent = shots[k][1]; $('#trNum').textContent = `${k + 1} / ${shots.length}`; cap.classList.remove('on'); void cap.offsetWidth; cap.classList.add('on'); await E.guide.say(shots[k][1]); };
    // 1. карта страны
    W.showMap({ title: true, route: D.TALES.map((t) => t.id), showNums: true }); W.orbit.auto = 0.12;
    await say(0); if (!alive()) return;
    // 2–4. мир «Город программ»: прогулка, урок с компьютером, миссия
    const wd = E.world('soft'), L = wd.lessons.map((n) => E.lesson(n));
    await W.showWorld(wd, { lessons: L, done: [], level: 0, hero: 'heroG', palColor: '#ffc233' }); if (!alive()) return;
    W.tick((t, dt) => TECH.tick(dt));
    const tset = await LEARN.build(W.stations[0], L[0]); if (!alive()) return; await LEARN.build(W.stations[1], L[1]); if (!alive()) return;
    const sp = say(1); await W.goStation(0); await sp; if (!alive()) return;
    W.setHero(W.stations[0].stage.localToWorld(LEARN.loc(-1.6, -5.6)), 0);
    const c2 = { skip: false }, narr = say(2);
    for (const d of [['cam', 'pc', 6, 3], ['walk', 'kid', 'chair'], ['sit', 'kid', 'chair'], ['screen', 'pc', 'desktop'], ['open', 'pc'], ['glow', 'pc', 'cpu'], ['tag', 'pc', 'Процессор']]) { if (!alive()) return; await LEARN.act(tset, d, c2); await E.sleep(300); }
    await narr; if (!alive()) return;
    const ui = document.createElement('div'); const m = tset.L.missions[1];
    QUEST.run(m, { st: W.stations[0], set: tset, ui });
    const n4 = say(3); await E.sleep(2200);
    for (let k = 0; k < 2 && alive(); k++) {
      const its = [...ui.querySelectorAll('[data-a^="i:"]')]; if (!its.length) break;
      const lbl = its[0].textContent.trim(); its[0].click(); await E.sleep(2600); if (!alive()) return;
      const it = m.items.find((x) => x[1] === lbl); const bb = it && ui.querySelector(`[data-a="b:${it[2]}"]`); bb && bb.click(); await E.sleep(2800);
    }
    await n4; QUEST.abort(); if (!alive()) return;
    // 5. черепашка и карусель
    const wl = E.world('loop'), LL = wl.lessons.map((n) => E.lesson(n));
    await W.showWorld(wl, { lessons: LL, done: [], level: 0, hero: 'heroB', palColor: '#22c08b' }); if (!alive()) return;
    W.tick((t, dt) => TECH.tick(dt));
    const lset = await LEARN.build(W.stations[0], LL[0]); if (!alive()) return;
    W.setHero(W.stations[0].stage.localToWorld(LEARN.loc(-1.6, -5.6)), 0);
    lset.objs.car && lset.objs.car.userData.spin(true); LEARN.cam(lset, 'grid', 7.5, 5);
    const n5 = say(4); await LEARN.act(lset, ['run', 'grid', ['fd100', 'lt90', 'fd100', 'lt90', 'fd100', 'lt90', 'fd100', 'lt90']], {}); await n5; if (!alive()) return;
    // 6. финал над картой
    W.showMap({ title: true, route: D.TALES.map((t) => t.id), showNums: true }); W.orbit.auto = 0.2; E.confetti(60);
    await say(5); if (!alive()) return;
    cap.innerHTML = `<b>Ключ для каждого</b><br><button class="btn gold big" id="trPlay" type="button">${ic('play')} Играть</button>`; $('#trPlay').onclick = () => { show('title'); $('#btnPlay').click(); };
  }

  // ───── запуск ─────
  async function boot() {
    W.init(); E.applyTools();
    $('#ldInfo').textContent = 'Готовим карту Казахстана…';
    await E.sndReady;
    const hm = location.hash.match(/^#class=([A-Za-z0-9-]+)/); if (hm && window.CLOUD) { CLOUD.join(hm[1]).then((ok) => { E.toast(ok ? '🏫 Ты в классе! Выбери своё имя.' : 'Не удалось подключиться к классу'); if (ok && screen === 'title') show('who'); }); history.replaceState(null, '', location.pathname); }
    if (location.hash.startsWith('#shot')) { $('#loader').style.display='none'; return shot(decodeURIComponent(location.hash.slice(6)).split(',')); }
    show('title');
    setTimeout(() => $('#loader').classList.add('off'), 300);
  }
  // хуки для скриншотов и тестов: #shot=map | world,<id> | learn,<id>,<станция>,<шаг> | mission,<id>,<станция>,<миссия> | diag,<шаг> | teacher | ped | route | trailer
  async function shot(a) {
    const k = a[0];
    if (!E.me && k !== 'diag') { const s = E.newStudent('Аружан'); s.diag = { tools: [], feats: [], notes: [], date: '2026-12-14' }; E.students.push(s); E.setMe(s); }
    if (k === 'title') show('title');
    if (k === 'map') show('map');
    if (k === 'world') openWorld(a[1] || 'pc');
    if (k === 'learn') openWorld(a[1], { station: +a[2] || 0, step: +a[3] || 0 });
    if (k === 'mission') openWorld(a[1], { station: +a[2] || 0, phase: 'mission', mission: +a[3] || 0 });
    if (k === 'diag') { startDiag(true); dIdx = Math.max(0, DSTEPS.indexOf(a[1])); diagStep(); }
    if (k === 'teacher') { const x = E.newStudent('Алия'); x.feats = ['hearing']; x.done = [1, 2]; x.stat = { 1: { tries: 2, hints: 1 } }; x.refl = { 1: 0 }; E.students.push(x); show('teacher'); }
    if (['ped', 'route', 'author', 'trailer', 'who'].includes(k)) show(k);
  }
  window.KFE = { show, openWorld, startStation: (i, o) => startStation(i, o || {}), runMissions: (i, k) => runMissions(i, k || 0), runLearn: (i) => runLearn(i), get sets() { return sets; }, get level() { return level; }, get inStation() { return inStation; }, get screen() { return screen; }, me, startDiag, solve: () => QUEST.solve(), stationDone, endStation };
  boot();
})();
