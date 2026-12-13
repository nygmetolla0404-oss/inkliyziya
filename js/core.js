// Ядро: DOM-помощники, хранилище учеников, звуки, тосты, конфетти и аудиогид Алдар (голос + видео, сворачивание, перетаскивание).
(function () {
  const D = window.DATA;
  const E = (window.E = {});
  window.addEventListener('error', (e) => { document.title = 'ERR: ' + e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno; });
  window.addEventListener('unhandledrejection', (e) => { const m = e.reason && (e.reason.stack || e.reason.message || e.reason); console.error('unhandled', m); if (/TypeError|ReferenceError|SyntaxError/.test(String(m))) document.title = 'ERR: ' + String(m).slice(0, 160); });
  E.$ = (s, r = document) => r.querySelector(s);
  E.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  E.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  E.shuffle = (a, seed) => { a = a.slice(); let s = seed == null ? Math.random() * 1e6 : seed + 7; const rnd = () => (seed == null ? Math.random() : ((s = (s * 9301 + 49297) % 233280) / 233280)); for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  E.pick = (a) => a[(Math.random() * a.length) | 0];
  E.esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  E.world = (id) => D.TALES.find((t) => t.id === id);
  E.lesson = (n) => D.LESSONS[n] || D.LESSONS[String(n)];

  // ───── хранилище: ученики класса ─────
  const LS = (E.LS = { get: (k, d) => { try { const v = JSON.parse(localStorage.getItem('kfe4.' + k)); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('kfe4.' + k, JSON.stringify(v)); } catch (e) {} } });
  const COLORS = (E.COLORS = ['#ffc233', '#29b6f6', '#ff7a59', '#22c08b', '#8e6cf0', '#ff5fa2']);
  E.newStudent = (name) => ({ id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name || 'Гость', hero: 'heroB', color: COLORS[1], feats: [], diag: null, over: {}, start: 1, done: [], stat: {}, refl: {}, obs: {}, notes: '' });
  E.students = LS.get('students', []);
  // у каждого ученика метка времени upd: при синхронизации с облаком побеждает более свежая запись
  const HS = {}; const body = (s) => { const r = Object.assign({}, s); delete r.upd; return JSON.stringify(r); };
  E.rehash = (s) => { HS[s.id] = body(s); };
  E.students.forEach(E.rehash);
  E.save = () => { E.students.forEach((s) => { const j = body(s); if (HS[s.id] !== j) { HS[s.id] = j; s.upd = Date.now(); } }); LS.set('students', E.students); window.CLOUD && CLOUD.push(); };
  E.me = E.students.find((s) => s.id === LS.get('cur', null)) || null;
  E.setMe = (s) => { E.me = s; LS.set('cur', s ? s.id : null); E.applyTools(); };

  // ───── инструменты поддержки ─────
  E.tools = (st = E.me) => {
    const t = new Set(['sound', 'motion']);
    if (st) {
      (st.feats || []).forEach((f) => { const F = D.FEATURES.find((x) => x.id === f); F && F.tools.forEach((x) => t.add(x)); });
      ((st.diag && st.diag.tools) || []).forEach((x) => t.add(x));
      Object.entries(st.over || {}).forEach(([k, v]) => (v ? t.add(k) : t.delete(k)));
    }
    return t;
  };
  let TL = E.tools();
  E.has = (k) => TL.has(k);
  E.applyTools = () => {
    TL = E.tools();
    const keep = document.body.className.split(' ').filter((c) => c && !c.startsWith('t-'));
    document.body.className = keep.concat([...TL].map((k) => 't-' + k)).join(' ');
    const g = E.$('#guide'); if (g && (E.has('subs') || E.has('easy') || E.has('audio'))) g.classList.add('txt');
    E.$('#ruler') && (E.$('#ruler').hidden = !E.has('ruler'));
    E.onTools && E.onTools();
  };
  document.addEventListener('pointermove', (e) => { if (E.has('ruler')) { const r = E.$('#ruler'); if (r) r.style.top = e.clientY - 28 + 'px'; } });

  // ───── звуковые эффекты (WebAudio) ─────
  let AC = null, musicNode = null;
  E.ac = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; };
  function tone(f, t0, d, type = 'sine', v = 0.12) {
    const a = E.ac(); if (!a || E.muted) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f; o.connect(g); g.connect(a.destination);
    const t = a.currentTime + t0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.start(t); o.stop(t + d + 0.05);
  }
  E.tone = tone;
  E.sfx = {
    pick() { tone(660, 0, 0.12, 'triangle', 0.08); },
    drop() { tone(520, 0, 0.1, 'triangle', 0.1); tone(780, 0.05, 0.12, 'triangle', 0.08); },
    ok() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.25, 'triangle', 0.12)); },
    bad() { if (E.has('gentle')) return tone(330, 0, 0.2, 'sine', 0.05); tone(220, 0, 0.18, 'sawtooth', 0.05); tone(180, 0.1, 0.22, 'sawtooth', 0.05); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35, 'triangle', 0.13)); },
    click() { tone(880, 0, 0.05, 'square', 0.03); },
    door() { [392, 523, 659, 880].forEach((f, i) => tone(f, i * 0.07, 0.4, 'sine', 0.1)); },
    whoosh() { tone(300, 0, 0.3, 'sine', 0.05); tone(600, 0.1, 0.3, 'sine', 0.04); },
  };
  E.music = (on) => {
    LS.set('music', on);
    if (!on) { if (musicNode) { clearInterval(musicNode); musicNode = null; } return; }
    if (musicNode) return;
    const scale = [392, 440, 523, 587, 659, 784, 880]; let i = 0;
    musicNode = setInterval(() => {
      if (E.muted || G.busy || E.has('calm')) return;
      if (!AC) return;
      if (i % 4 === 0) tone(scale[(Math.random() * 3) | 0] / 2, 0, 1.6, 'sine', 0.03);
      if (Math.random() < 0.6) tone(E.pick(scale), 0, 0.9, 'triangle', 0.02);
      i++;
    }, 560);
  };

  // ───── тост, конфетти ─────
  let toastT;
  E.toast = (t) => { const el = E.$('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); E.$('#sr') && (E.$('#sr').textContent = t); };
  E.confetti = (n = 40, set = ['#ffc233', '#ff5fa2', '#22c08b', '#29b6f6', '#ffffff', '#8e6cf0']) => {
    if (E.has('calm') || E.has('noflash')) n = Math.min(n, 10);
    const fx = E.$('#fx');
    for (let k = 0; k < n; k++) {
      const i = document.createElement('i'); i.className = 'cf'; i.style.background = E.pick(set); i.style.width = 6 + Math.random() * 6 + 'px'; i.style.height = 10 + Math.random() * 10 + 'px';
      i.style.left = Math.random() * 100 + 'vw'; i.style.top = -5 + Math.random() * 30 + 'vh';
      i.style.setProperty('--dy', 60 + Math.random() * 50 + 'vh'); i.style.setProperty('--dx', (Math.random() - 0.5) * 30 + 'vw');
      i.style.animationDelay = Math.random() * 0.5 + 's';
      fx.append(i); setTimeout(() => i.remove(), 2400);
    }
  };

  // ───── АУДИОГИД АЛДАР: текст → клип из аудиоспрайта (js/sound.json) + видео на прозрачном фоне ─────
  let SND = {};
  E.sndReady = fetch('js/sound.json?v=6').then((r) => r.json()).then((j) => (SND = j)).catch(() => {});
  E.clip = (t) => SND[t];
  const audio = new Audio(); audio.preload = 'auto'; E.audio = audio;
  let token = 0, last = [], paused = false, blocked = null, clipEnd = 0, clipT = null;
  const el = () => ({ g: E.$('#guide'), sub: E.$('#gSub'), vid: E.$('#gVid'), play: E.$('#gPlay') });
  function talk(on) {
    const x = el(); G.busy = on; x.g.classList.toggle('talking', on);
    if (on && !E.has('calm')) x.vid.play().catch(() => {}); else x.vid.pause();
  }
  audio.addEventListener('timeupdate', () => { if (clipEnd && audio.currentTime >= clipEnd) endClip(); });
  audio.addEventListener('ended', () => endClip());
  function endClip() { clipEnd = 0; clearTimeout(clipT); audio.pause(); const r = audio._res; audio._res = null; r && r(); }
  let act = false; E.activated = () => act || !!(navigator.userActivation && navigator.userActivation.hasBeenActive);
  const voiceOn = () => E.has('sound') && !E.muted;
  function one(text, my) {
    return new Promise((res) => {
      const x = el(); x.sub.textContent = text; E.$('#sr') && (E.$('#sr').textContent = text);
      x.g.classList.add('has');
      const c = SND[text];
      const readMs = Math.max(1800, text.length * 62);
      const fallback = () => { talk(!voiceOn()); setTimeout(res, readMs); }; // без записи Алдар не двигается беззвучно
      if (!c || !voiceOn()) return fallback();
      const src = 'sound/' + c[0] + '.mp3';
      audio._res = res; clipEnd = c[1] + c[2] + 0.04;
      clearTimeout(clipT); clipT = setTimeout(() => { if (audio._res === res) endClip(); }, (c[2] + 2.5) * 1000);
      const go = () => { try { audio.currentTime = c[1]; } catch (e) {} };
      const start = () => { if (audio.readyState >= 1) { go(); audio.muted = false; return audio.play(); } audio.muted = true; const p = audio.play(); audio.addEventListener('loadedmetadata', () => { go(); audio.muted = E.muted; }, { once: true }); return p; };
      if (!audio.src.endsWith(src)) { audio.src = src; audio.load(); }
      // до первого касания браузер не даёт звучать голосу: ждём касания, Алдар не «говорит» беззвучно
      const ask = () => {
        talk(false);
        x.sub.innerHTML = `${E.esc(text)}<br><small class="g-tap">${ic('play')} Нажми в любом месте, чтобы услышать Алдара</small>`;
        clearTimeout(clipT);
        blocked = () => { if (my !== token) return; x.sub.textContent = text; clipT = setTimeout(() => { if (audio._res === res) endClip(); }, (c[2] + 3) * 1000); start().then(() => { if (my === token) talk(true); }).catch(() => endClip()); };
        clipT = setTimeout(() => { if (audio._res === res) { blocked = null; endClip(); } }, readMs + 20000);
      };
      if (!E.activated()) return ask();
      start().then(() => { if (my === token) talk(true); }).catch((e) => {
        if (e && e.name === 'NotAllowedError') ask();
        else { audio._res = null; clipEnd = 0; fallback(); }
      });
    });
  }
  async function run(list, my) {
    for (const t of list) {
      if (my !== token) return false;
      await one(t, my);
      if (my !== token) return false;
      talk(false); await E.sleep(220);
    }
    return my === token;
  }
  const G = (E.guide = {
    busy: false,
    // say('текст' | 'ключ LINES' | [...]) → Promise<true, если не прервали>
    say(list) {
      list = (Array.isArray(list) ? list : [list]).map((k) => (D.LINES[k] || k)).filter(Boolean);
      this.stop(); last = list; paused = false; ui();
      return (G._p = run(list, ++token));
    },
    queue(list) { const p = (G._p || Promise.resolve()).then(() => G.say(list)); G._p = p; return p; },
    text(t) { this.stop(); el().sub.textContent = t; },
    stop() { token++; clipEnd = 0; clearTimeout(clipT); audio.pause(); if (audio._res) { const r = audio._res; audio._res = null; r(); } talk(false); blocked = null; },
    replay() { if (last.length) return G.say(last); },
    min(on) { el().g.classList.toggle('min', on); },
  });
  function ui() { const p = el().play; if (p) p.innerHTML = ic(paused ? 'play' : 'pause'); }

  document.addEventListener('DOMContentLoaded', () => {
    const x = el();
    const apple = /Apple/.test(navigator.vendor) && x.vid.canPlayType('video/mp4; codecs="hvc1"');
    x.vid.src = apple ? 'media/aldar-hevc.mp4' : 'media/aldar.webm';
    x.play.onclick = () => {
      if (paused) { paused = false; audio.play().then(() => talk(true)).catch(() => {}); }
      else if (G.busy) { paused = true; audio.pause(); talk(false); }
      else G.replay();
      ui();
    };
    E.$('#gRe').onclick = () => G.replay();
    E.$('#gMute').onclick = (e) => { E.muted = !E.muted; audio.muted = E.muted; e.currentTarget.innerHTML = ic(E.muted ? 'mute' : 'sound'); if (E.muted) G.stop(); };
    E.$('#gMusic').onclick = (e) => { const on = !LS.get('music', false); E.music(on); e.currentTarget.classList.toggle('off', !on); };
    E.$('#gMusic').classList.toggle('off', !LS.get('music', false));
    // свернуть: остаётся маленький кружок, голос продолжает звучать
    const setMin = (on) => { x.g.classList.toggle('min', on); LS.set('gmin', on); };
    E.$('#gMin').onclick = () => setMin(true);
    if (LS.get('gmin', false)) x.g.classList.add('min');
    const txt = (on) => { x.g.classList.toggle('txt', on); E.$('#gTxt').classList.toggle('on', on); LS.set('gtxt', on); };
    txt(LS.get('gtxt', true)); E.$('#gTxt').onclick = () => txt(!x.g.classList.contains('txt'));
    // угол: кнопка переносит Алдара по кругу в 4 угла экрана
    const CORNERS = ['bl', 'br', 'tr', 'tl'];
    const setCorner = (c) => { CORNERS.forEach((k) => x.g.classList.remove('c-' + k)); x.g.classList.add('c-' + c); x.g.removeAttribute('style'); x.g.classList.remove('moved'); LS.set('gcorner', c); LS.set('gpos', null); };
    setCorner(LS.get('gcorner', 'bl'));
    E.$('#gCorner').onclick = () => { const i = CORNERS.indexOf(LS.get('gcorner', 'bl')); setCorner(CORNERS[(i + 1) % 4]); };
    // свободное перетаскивание за фигуру Алдара (или за кружок в свёрнутом виде)
    const who = E.$('#gWho'); let drag = null, moved = false;
    const put = (l, t) => { const r = x.g.getBoundingClientRect(); l = Math.max(0, Math.min(innerWidth - r.width, l)); t = Math.max(0, Math.min(innerHeight - r.height, t)); Object.assign(x.g.style, { left: l + 'px', top: t + 'px', right: 'auto', bottom: 'auto' }); x.g.classList.add('moved'); x.g.classList.toggle('flip', l + r.width / 2 > innerWidth / 2); };
    const sv = LS.get('gpos', null); if (sv) requestAnimationFrame(() => put(sv[0] * innerWidth, sv[1] * innerHeight));
    who.addEventListener('pointerdown', (e) => { const r = x.g.getBoundingClientRect(); drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY }; moved = false; who.setPointerCapture(e.pointerId); e.preventDefault(); });
    who.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; if (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; moved = true; x.g.classList.add('dragging'); put(e.clientX - drag.dx, e.clientY - drag.dy); });
    who.addEventListener('pointerup', () => { if (!drag) return; drag = null; x.g.classList.remove('dragging'); if (moved) { const r = x.g.getBoundingClientRect(); LS.set('gpos', [r.left / innerWidth, r.top / innerHeight]); } });
    who.addEventListener('dblclick', () => setCorner('bl'));
    who.onclick = () => { if (moved) return; if (x.g.classList.contains('min')) setMin(false); else G.replay(); };
    who.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); who.onclick(); } });
    addEventListener('resize', () => { if (x.g.classList.contains('moved')) { const r = x.g.getBoundingClientRect(); put(r.left, r.top); } });
    document.addEventListener('pointerdown', () => { act = true; E.ac(); if (blocked) { const f = blocked; blocked = null; f(); } }, true);
    document.addEventListener('keydown', () => { act = true; E.ac(); if (blocked) { const f = blocked; blocked = null; f(); } }, true);
  });

  // ───── «одна кнопка»: Пробел переводит фокус по кнопкам, Enter нажимает ─────
  document.addEventListener('keydown', (e) => {
    if (!E.has('scan') || e.key !== ' ' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    e.preventDefault();
    const root = E.$('#modal:not([hidden])') || E.$('.screen.on .scan-root') || E.$('.screen.on') || document.body;
    const f = E.$$('button:not([disabled]),input,[tabindex="0"]', root).filter((b) => b.offsetParent);
    if (!f.length) return; const i = f.indexOf(document.activeElement); f[(i + 1) % f.length].focus();
  });
})();
