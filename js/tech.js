// 3D-предметы информатики: компьютер с деталями, экраны, принтер, прожекторы RGB, пиксельная стена, черепашка, светофор, машина ИИ и др.
// TECH.make(kind, opt) → Promise<Group>; у группы userData.api — действия (screen, open, close, light, spin, rgb, flash, print, run, set, glow…)
(function () {
  const T = THREE;
  const TECH = (window.TECH = {});
  const FF = '"Nunito","Montserrat","Arial",sans-serif', EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  // ── материалы и формы ──
  const std = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.45, metalness: 0, envMapIntensity: 0.8 }, o));
  const gloss = (c, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.28, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.15, envMapIntensity: 1 }, o));
  const metal = (c = 0xc9ced8, o = {}) => std(c, Object.assign({ metalness: 0.85, roughness: 0.28, envMapIntensity: 1.3 }, o));
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m && m.isMaterial ? m : std(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  const grp = (...c) => { const g = new T.Group(); c.forEach((x) => x && g.add(x)); return g; };
  const geoC = {};
  function rbox(w, h, d, r = 0.04) {
    const k = [w, h, d, r].map((v) => v.toFixed(3)).join();
    if (geoC[k]) return geoC[k];
    r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    const s = new T.Shape(), x = -w / 2 + r, y = -h / 2 + r, W2 = w - 2 * r, H2 = h - 2 * r, q = Math.min(r, W2 / 2, H2 / 2) * 0.01;
    s.moveTo(x, y + q); s.lineTo(x, y + H2 - q); s.lineTo(x + W2, y + H2 - q); s.lineTo(x + W2, y + q); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: r, bevelThickness: r, curveSegments: 4 });
    g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals();
    return (geoC[k] = g);
  }
  const box = (w, h, d, m, r = 0.03) => mesh(r > 0 ? rbox(w, h, d, r) : new T.BoxGeometry(w, h, d), m);
  const cyl = (rt, rb, h, m, seg = 32) => mesh(new T.CylinderGeometry(rt, rb, h, seg), m);
  const sph = (r, m, s = 24) => mesh(new T.SphereGeometry(r, s, Math.round(s * 0.75)), m);
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  TECH.std = std; TECH.gloss = gloss; TECH.metal = metal; TECH.mesh = mesh; TECH.rbox = rbox; TECH.box = box;

  // ── холст → текстура ──
  function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw && draw(x, w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.userData = { c, x }; return t; }
  TECH.ctex = ctex;
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
  TECH.rr = rr;
  function wrapLines(x, text, maxW) { const out = []; let cur = ''; String(text).split(' ').forEach((w) => { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out; }
  function fitText(x, text, maxW, maxH, size, weight = 800, font = FF) { let lines; for (;;) { x.font = `${weight} ${size}px ${font}`; lines = wrapLines(x, text, maxW); if (lines.length * size * 1.15 <= maxH || size < 14) break; size -= 2; } return { lines, size }; }
  TECH.fitText = fitText;
  // табличка с эмодзи и подписью
  function cardTex(emoji, text, o = {}) {
    return ctex(512, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, o.top || '#ffffff'); g.addColorStop(1, o.bot || '#eef6ff');
      rr(x, 8, 8, w - 16, h - 16, 60); x.fillStyle = g; x.fill(); x.lineWidth = 14; x.strokeStyle = o.border || '#2f80ed'; x.stroke();
      x.textAlign = 'center'; x.textBaseline = 'middle';
      if (emoji) { x.font = `${text ? 230 : 300}px ${EMO}`; x.fillText(emoji, w / 2, text ? 205 : h / 2 + 10); }
      if (text) { x.fillStyle = o.fg || '#14213d'; const f = fitText(x, text, w - 70, 150, 64); f.lines.forEach((l, i) => x.fillText(l, w / 2, 410 + (i - (f.lines.length - 1) / 2) * f.size * 1.1)); }
    });
  }
  TECH.cardTex = cardTex;

  // ── экраны ──
  const PIX = { heart: ['0r0r0', 'rrrrr', 'rrrrr', '0rrr0', '00r00'], house: ['00rr00', '0rrrr0', 'rrrrrr', '0yyyy0', '0ybby0', '0yyyy0'], smile: ['00yyyy00', '0yyyyyy0', 'yykyykyy', 'yyyyyyyy', 'ykyyyyky', 'yykkkkyy', '0yyyyyy0', '00yyyy00'], tree: ['000gg000', '00gggg00', '0gggggg0', 'gggggggg', '0gggggg0', '000nn000', '000nn000', '00nnnn00'] };
  const PC = { r: '#e63946', y: '#ffc83a', b: '#2b7bd6', k: '#1b1b1b', g: '#2a9d55', n: '#8d5a3b', w: '#ffffff', '0': null };
  TECH.PIX = PIX; TECH.PC = PC;
  function drawPix(x, grid, X, Y, S) { grid.forEach((row, j) => [...row].forEach((c, i) => { if (!PC[c]) return; x.fillStyle = PC[c]; x.fillRect(X + i * S, Y + j * S, S - 2, S - 2); })); }
  function scene2D(x, w, h, kind) {
    // картинки для фото/кадрирования/ИИ
    if (kind === 'park' || kind === 'crop') {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7fd0ff'); g.addColorStop(0.62, '#d8f2ff'); g.addColorStop(0.62, '#6cc04a'); g.addColorStop(1, '#3f9e3a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(w * 0.85, h * 0.18, h * 0.09, 0, 7); x.fill();
      x.textAlign = 'center'; x.textBaseline = 'middle';
      [['🌳', 0.12, 0.5, 0.36], ['🏠', 0.3, 0.52, 0.28], ['🐱', 0.62, 0.72, 0.22], ['🚲', 0.84, 0.74, 0.2], ['🌼', 0.45, 0.86, 0.1], ['☁️', 0.4, 0.14, 0.16]].forEach(([e, a, b, s]) => { x.font = `${h * s}px ${EMO}`; x.fillText(e, w * a, h * b); });
      if (kind === 'crop') { x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.setLineDash([16, 10]); x.strokeRect(w * 0.5, h * 0.52, w * 0.24, h * 0.4); x.setLineDash([]); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, w, h * 0.52); x.fillRect(0, h * 0.92, w, h * 0.08); x.fillRect(0, h * 0.52, w * 0.5, h * 0.4); x.fillRect(w * 0.74, h * 0.52, w * 0.26, h * 0.4); }
      return;
    }
    if (kind === 'aierr') {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe0f2'); g.addColorStop(1, '#c7e8ff'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      // часы с 13
      x.fillStyle = '#fff'; x.beginPath(); x.arc(w * 0.2, h * 0.3, h * 0.17, 0, 7); x.fill(); x.lineWidth = 8; x.strokeStyle = '#5a3c8a'; x.stroke();
      x.fillStyle = '#5a3c8a'; x.font = `800 ${h * 0.05}px ${FF}`; for (let i = 1; i <= 13; i++) { const a = (i / 13) * 6.283 - 1.57; x.fillText(String(i), w * 0.2 + Math.cos(a) * h * 0.13, h * 0.3 + Math.sin(a) * h * 0.13); }
      // кошка с 5 лапами
      x.font = `${h * 0.36}px ${EMO}`; x.fillText('🐈', w * 0.62, h * 0.55);
      x.fillStyle = '#6b4a2b'; [0.5, 0.56, 0.62, 0.68, 0.74].forEach((a) => { x.fillRect(w * a, h * 0.7, w * 0.022, h * 0.12); });
      // рука с 6 пальцами
      x.fillStyle = '#f1c27d'; x.beginPath(); x.ellipse(w * 0.22, h * 0.78, w * 0.07, h * 0.1, 0, 0, 7); x.fill();
      for (let i = 0; i < 6; i++) { x.save(); x.translate(w * (0.165 + i * 0.022), h * 0.68); x.rotate((i - 2.5) * 0.12); x.fillRect(-w * 0.009, -h * 0.1, w * 0.018, h * 0.1); x.restore(); }
      x.font = `${h * 0.12}px ${EMO}`; x.fillText('🌈', w * 0.86, h * 0.2); x.fillText('🌸', w * 0.9, h * 0.85);
      return;
    }
  }
  TECH.scene2D = scene2D;
  // экран: mesh с холстом; set(mode, extra) перерисовывает
  function screen(w, h, px = 640) {
    const ph = Math.round((px * h) / w);
    const tex = ctex(px, ph);
    const mat = new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.25, envMapIntensity: 0.6 });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    const api = { mesh: m, tex, mode: 'off', extra: null, t0: 0 };
    api.set = (mode, extra) => { api.mode = mode; api.extra = extra; api.t0 = performance.now(); draw(); };
    function draw() {
      const { x } = tex.userData, W = px, H = ph, mode = api.mode, ex = api.extra;
      x.save(); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      if (mode === 'off') { x.fillStyle = '#0d1220'; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
      else {
        const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#1e6fff'); bg.addColorStop(1, '#7b3cff'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
        const win = (title, c = '#ffffff') => { rr(x, W * 0.06, H * 0.08, W * 0.88, H * 0.76, 14); x.fillStyle = c; x.fill(); x.fillStyle = '#e8eef8'; x.fillRect(W * 0.06, H * 0.08, W * 0.88, H * 0.1); x.fillStyle = '#2b3550'; x.font = `800 ${H * 0.055}px ${FF}`; x.fillText(title, W * 0.09, H * 0.155); ['#ff5f57', '#febc2e', '#28c840'].forEach((cc, i) => { x.fillStyle = cc; x.beginPath(); x.arc(W * 0.9 - i * W * 0.03, H * 0.13, H * 0.018, 0, 7); x.fill(); }); };
        const task = () => { x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(0, H * 0.9, W, H * 0.1); x.font = `${H * 0.065}px ${EMO}`; ['🗂️', '🌐', '🎨', '📝', '🐍'].forEach((e, i) => x.fillText(e, W * 0.3 + i * W * 0.09, H * 0.975)); };
        x.textBaseline = 'alphabetic';
        if (mode === 'desktop') { x.font = `${H * 0.11}px ${EMO}`; [['🗂️', 'Папка'], ['🌐', 'Браузер'], ['🎨', 'Рисунок'], ['📝', 'Текст'], ['🐍', 'Python']].forEach(([e, n], i) => { x.font = `${H * 0.11}px ${EMO}`; x.fillText(e, W * 0.05, H * (0.16 + i * 0.15)); x.fillStyle = '#fff'; x.font = `700 ${H * 0.04}px ${FF}`; x.fillText(n, W * 0.14, H * (0.14 + i * 0.15)); }); x.font = `900 ${H * 0.12}px ${FF}`; x.fillStyle = 'rgba(255,255,255,.9)'; x.textAlign = 'center'; x.fillText('🔑 Ключ', W * 0.62, H * 0.5); x.textAlign = 'left'; task(); }
        else if (mode === 'search' || mode === 'query' || mode === 'results') {
          x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
          x.textAlign = 'center'; x.font = `900 ${H * 0.13}px ${FF}`; const cs = ['#4285f4', '#ea4335', '#fbbc05', '#4285f4', '#34a853'];
          const word = 'Поиск'; let px0 = W / 2 - x.measureText(word).width / 2; x.textAlign = 'left'; [...word].forEach((ch, i) => { x.fillStyle = cs[i % 5]; x.fillText(ch, px0, mode === 'results' ? H * 0.16 : H * 0.36); px0 += x.measureText(ch).width; });
          const by = mode === 'results' ? H * 0.22 : H * 0.46; rr(x, W * 0.1, by, W * 0.8, H * 0.13, H * 0.065); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#c9d4e6'; x.stroke();
          x.fillStyle = '#2b3550'; x.font = `700 ${H * 0.06}px ${FF}`; const q = ex || (mode === 'search' ? '' : 'столица Казахстана'); x.fillText((q || '') + (mode === 'search' || (performance.now() / 500 | 0) % 2 ? '|' : ''), W * 0.15, by + H * 0.088);
          x.font = `${H * 0.07}px ${EMO}`; x.fillText('🔍', W * 0.82, by + H * 0.09);
          if (mode === 'results') { (Array.isArray(ex) ? ex : [['Астана — столица Казахстана', 'энциклопедия'], ['Астана: история города', 'сайт акимата'], ['Фото Астаны', 'фотобанк']]).forEach(([t, s], i) => { const y = H * (0.48 + i * 0.17); x.fillStyle = '#1a0dab'; x.font = `800 ${H * 0.055}px ${FF}`; x.fillText(t, W * 0.1, y); x.fillStyle = '#188038'; x.font = `600 ${H * 0.04}px ${FF}`; x.fillText(s, W * 0.1, y + H * 0.055); }); }
        }
        else if (mode === 'warn') { win('Чат класса'); x.font = `${H * 0.12}px ${EMO}`; x.fillText('💬', W * 0.12, H * 0.42); x.fillStyle = '#2b3550'; x.font = `800 ${H * 0.07}px ${FF}`; x.fillText('Завтра каникулы!!!', W * 0.26, H * 0.38); x.fillStyle = '#9aa3b5'; x.font = `600 ${H * 0.045}px ${FF}`; x.fillText('автор: неизвестно · дата: ?', W * 0.26, H * 0.46); x.font = `${H * 0.14}px ${EMO}`; x.fillText('⚠️', W * 0.42, H * 0.72); x.fillStyle = '#e4572e'; x.font = `900 ${H * 0.06}px ${FF}`; x.fillText('Проверь источник!', W * 0.53, H * 0.7); }
        else if (mode === 'ok') { win('Официальный сайт школы'); x.font = `${H * 0.13}px ${EMO}`; x.fillText('🏫', W * 0.12, H * 0.44); x.fillStyle = '#2b3550'; x.font = `800 ${H * 0.06}px ${FF}`; x.fillText('Каникулы: через неделю', W * 0.28, H * 0.38); x.fillStyle = '#188038'; x.font = `700 ${H * 0.045}px ${FF}`; x.fillText('Дата: сегодня · Автор: директор', W * 0.28, H * 0.46); x.font = `${H * 0.15}px ${EMO}`; x.fillText('✅', W * 0.44, H * 0.74); }
        else if (mode === 'paint') { win('Рисовалка'); ['✏️', '📏', '▭', '⭕', '🪣', '🔤'].forEach((e, i) => { x.font = `${H * 0.07}px ${EMO}`; x.fillText(e, W * 0.08, H * (0.28 + i * 0.1)); }); drawPix(x, PIX.smile, W * 0.36, H * 0.22, H * 0.075); ['#e63946', '#ffc83a', '#2b7bd6', '#2a9d55', '#1b1b1b'].forEach((c, i) => { x.fillStyle = c; x.fillRect(W * (0.2 + i * 0.07), H * 0.78, W * 0.05, H * 0.04); }); }
        else if (mode === 'code') { x.fillStyle = '#1e1e2e'; x.fillRect(0, 0, W, H); x.font = `700 ${H * 0.058}px Menlo,Consolas,monospace`; const L = ex || ['import turtle', 't = turtle.Turtle()', 't.forward(100)', 't.left(90)', 't.forward(100)']; L.forEach((l, i) => { x.fillStyle = '#6c7086'; x.fillText(String(i + 1), W * 0.04, H * (0.14 + i * 0.1)); x.fillStyle = /^(import|for|if|else)/.test(l.trim()) ? '#cba6f7' : /print|turtle/.test(l) ? '#89b4fa' : '#cdd6f4'; x.fillText(l, W * 0.1, H * (0.14 + i * 0.1)); }); rr(x, W * 0.72, H * 0.82, W * 0.24, H * 0.12, 10); x.fillStyle = '#22c55e'; x.fill(); x.fillStyle = '#fff'; x.font = `800 ${H * 0.05}px ${FF}`; x.fillText('▶ Запустить', W * 0.745, H * 0.9); }
        else if (mode === 'text' || mode === 'doc') { win('Документ'); x.fillStyle = '#2b3550'; x.font = `800 ${H * 0.06}px ${FF}`; x.fillText('Мой первый текст', W * 0.1, H * 0.3); x.font = `600 ${H * 0.045}px ${FF}`; const t = 'Компьютер помогает мне учиться, рисовать и программировать.'; wrapLines(x, t, W * 0.78).forEach((l, i) => x.fillText(l, W * 0.1, H * (0.4 + i * 0.07))); const n = Math.floor(((performance.now() - api.t0) / 120) % 40); x.fillRect(W * 0.1 + n * 6, H * 0.6, 3, H * 0.05); }
        else if (mode === 'binary') { x.fillStyle = '#04120a'; x.fillRect(0, 0, W, H); x.font = `800 ${H * 0.07}px Menlo,monospace`; for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { x.fillStyle = `rgba(60,255,140,${0.3 + ((i * 7 + j * 3) % 7) / 10})`; x.fillText((i * 3 + j * 5) % 3 ? '1' : '0', W * (0.04 + j * 0.07), H * (0.12 + i * 0.1)); } }
        else if (mode === 'video') { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ff9a3c'); g.addColorStop(1, '#ffd36b'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.font = `${H * 0.4}px ${EMO}`; const k = ((performance.now() - api.t0) / 30) % (W + H * 0.4); x.fillText('🐎', W - k, H * 0.66); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, H * 0.9, W, H * 0.1); x.fillStyle = '#ff3b30'; x.fillRect(0, H * 0.93, (k / (W + H * 0.4)) * W, H * 0.03); }
        else if (mode === 'save') { win('Сохранить как'); x.fillStyle = '#2b3550'; x.font = `800 ${H * 0.06}px ${FF}`; x.fillText('Имя: мой_рисунок', W * 0.1, H * 0.34); [['PNG', '#2f80ed'], ['JPG', '#ff8a00']].forEach(([t, c], i) => { rr(x, W * (0.1 + i * 0.3), H * 0.45, W * 0.24, H * 0.16, 12); x.fillStyle = c; x.fill(); x.fillStyle = '#fff'; x.font = `900 ${H * 0.08}px ${FF}`; x.fillText(t, W * (0.15 + i * 0.3), H * 0.56); }); x.fillStyle = '#22c55e'; rr(x, W * 0.66, H * 0.66, W * 0.22, H * 0.12, 10); x.fill(); x.fillStyle = '#fff'; x.font = `800 ${H * 0.05}px ${FF}`; x.fillText('💾 Сохранить', W * 0.675, H * 0.745); }
        else if (mode === 'styles') { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H); x.fillStyle = '#2b3550'; x.font = `900 ${H * 0.13}px ${FF}`; x.fillText('Жирный', W * 0.08, H * 0.28); x.font = `italic 600 ${H * 0.13}px ${FF}`; x.fillText('Курсив', W * 0.08, H * 0.52); x.font = `600 ${H * 0.13}px ${FF}`; x.fillText('Подчёркнутый', W * 0.08, H * 0.78); x.fillRect(W * 0.08, H * 0.8, x.measureText('Подчёркнутый').width, 5); x.fillStyle = '#e63946'; x.font = `800 ${H * 0.1}px ${FF}`; x.fillText('Цвет', W * 0.66, H * 0.28); x.fillStyle = '#2b3550'; x.font = `800 ${H * 0.18}px ${FF}`; x.fillText('Аа', W * 0.7, H * 0.6); }
        else if (mode === 'para') { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H); x.fillStyle = '#9aa3b5'; [[0.08, 0.6], [0.2, 0.6], [0.32, 0.6]].forEach(([a, wd], i) => { for (let k = 0; k < 3; k++) { const L = W * (wd - (k === 2 ? 0.2 : 0)); const xs = i === 0 ? W * 0.08 : i === 1 ? (W - L) / 2 : W * 0.92 - L; x.fillRect(xs, H * (0.12 + i * 0.28 + k * 0.07), L, H * 0.04); } }); x.fillStyle = '#2b3550'; x.font = `800 ${H * 0.05}px ${FF}`; x.fillText('слева', W * 0.75, H * 0.2); x.fillText('по центру', W * 0.75, H * 0.48); }
        else if (mode === 'list' || mode === 'multilist') { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H); x.fillStyle = '#2b3550'; x.font = `700 ${H * 0.065}px ${FF}`; const L = mode === 'list' ? [['1.', 'Яблоко', 0], ['2.', 'Груша', 0], ['3.', 'Банан', 0], ['•', 'Красный', 0], ['•', 'Синий', 0]] : [['1.', 'Фрукты', 0], ['a)', 'яблоко', 1], ['b)', 'груша', 1], ['2.', 'Овощи', 0], ['a)', 'морковь', 1]]; L.forEach(([m, t, lv], i) => { x.fillStyle = lv ? '#2f80ed' : '#2b3550'; x.fillText(m + ' ' + t, W * (0.1 + lv * 0.1), H * (0.18 + i * 0.16)); }); }
        else if (mode === 'insert') { win('Вставка → Рисунки'); [['📁', 'Из файла'], ['🌐', 'Из интернета'], ['📷', 'Снимок экрана']].forEach(([e, t], i) => { rr(x, W * (0.1 + i * 0.28), H * 0.32, W * 0.24, H * 0.36, 16); x.fillStyle = ['#e8f1ff', '#e8fff1', '#fff3e0'][i]; x.fill(); x.textAlign = 'center'; x.font = `${H * 0.14}px ${EMO}`; x.fillText(e, W * (0.22 + i * 0.28), H * 0.5); x.fillStyle = '#2b3550'; x.font = `800 ${H * 0.045}px ${FF}`; x.fillText(t, W * (0.22 + i * 0.28), H * 0.62); x.textAlign = 'left'; }); }
        else if (mode === 'ai') { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1a0b3d'); g.addColorStop(1, '#5a2dff'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; const em = ex || ['🐱', '🎩', '🌙']; if (em.length) { x.font = `${H * 0.36}px ${EMO}`; x.fillText(em[0] || '', W * 0.42, H * 0.6); if (em[1]) { x.font = `${H * 0.2}px ${EMO}`; x.fillText(em[1], W * 0.42, H * 0.3); } if (em[2]) { x.font = `${H * 0.26}px ${EMO}`; x.fillText(em[2], W * 0.8, H * 0.28); } if (em[3]) { x.font = `${H * 0.16}px ${EMO}`; x.fillText(em[3], W * 0.78, H * 0.75); } } else { x.fillStyle = '#c7b8ff'; x.font = `800 ${H * 0.07}px ${FF}`; x.fillText('Жду слова-запрос…', W / 2, H / 2); } }
        else if (mode === 'music') { x.fillStyle = '#101826'; x.fillRect(0, 0, W, H); for (let i = 0; i < 24; i++) { const hh = (0.2 + Math.abs(Math.sin(i * 1.7 + performance.now() / 300)) * 0.6) * H; x.fillStyle = `hsl(${i * 12},90%,60%)`; x.fillRect(W * (0.04 + i * 0.039), H - hh, W * 0.03, hh); } }
        else if (mode === 'park' || mode === 'crop' || mode === 'aierr') scene2D(x, W, H, mode);
        else if (mode === 'pic') { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); const g = PIX[ex] || PIX.heart; const S = Math.min(W, H) * 0.8 / g.length; drawPix(x, g, (W - S * g[0].length) / 2, (H - S * g.length) / 2, S); }
        else if (mode === 'table') { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.strokeStyle = '#2b3550'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(W * 0.1, H * (0.15 + i * 0.17)); x.lineTo(W * 0.9, H * (0.15 + i * 0.17)); x.stroke(); } for (let j = 0; j <= 3; j++) { x.beginPath(); x.moveTo(W * (0.1 + j * 0.2667), H * 0.15); x.lineTo(W * (0.1 + j * 0.2667), H * 0.83); x.stroke(); } x.fillStyle = '#2f80ed33'; x.fillRect(W * 0.1, H * 0.15, W * 0.8, H * 0.17); }
        else if (mode === 'ok2') { x.font = `${H * 0.4}px ${EMO}`; x.textAlign = 'center'; x.fillText('✅', W / 2, H * 0.65); }
        else if (mode === 'msg') { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#2b3550'; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = fitText(x, ex || '', W * 0.86, H * 0.8, H * 0.16); f.lines.forEach((l, i) => x.fillText(l, W / 2, H / 2 + (i - (f.lines.length - 1) / 2) * f.size * 1.15)); }
        else if (mode === 'draw' && typeof ex === 'function') ex(x, W, H);
      }
      x.restore(); tex.needsUpdate = true;
    }
    api.redraw = draw;
    api.anim = () => ['video', 'text', 'music', 'query', 'search'].includes(api.mode);
    api.set('off');
    return api;
  }
  TECH.screen = screen;

  // ── одиночные устройства ──
  function monitor(w = 0.62, h = 0.38) {
    const g = new T.Group(), dark = gloss(0x1b1f2a, { roughness: 0.35 });
    const body = box(w + 0.04, h + 0.04, 0.035, dark, 0.012); body.position.y = 0.16 + h / 2; g.add(body);
    const sc = screen(w, h); sc.mesh.position.set(0, 0.16 + h / 2, 0.0185); g.add(sc.mesh);
    const neck = box(0.05, 0.18, 0.03, metal(0x9aa3b5), 0.01); neck.position.set(0, 0.1, -0.03); g.add(neck);
    const foot = box(0.24, 0.018, 0.16, metal(0x9aa3b5), 0.008); foot.position.set(0, 0.009, -0.02); g.add(foot);
    g.userData.screen = sc; g.userData.name = 'Монитор'; return g;
  }
  function keyboard(sc = 1) {
    const g = new T.Group();
    const base = box(0.44, 0.022, 0.15, gloss(0x2b2f3a), 0.008); base.position.y = 0.011; g.add(base);
    const keyM = gloss(0xf2f4f8, { roughness: 0.4 }); const kg = rbox(0.024, 0.012, 0.024, 0.004);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { const k = new T.Mesh(kg, keyM); k.position.set(-0.195 + c * 0.03, 0.026, -0.05 + r * 0.032); g.add(k); }
    const sp = new T.Mesh(rbox(0.18, 0.012, 0.024, 0.004), keyM); sp.position.set(0, 0.026, 0.078); g.add(sp);
    g.scale.setScalar(sc); g.userData.name = 'Клавиатура'; return g;
  }
  function mouse(sc = 1) { const g = new T.Group(); const b = sph(0.035, gloss(0xf2f4f8), 20); b.scale.set(0.9, 0.55, 1.4); b.position.y = 0.02; g.add(b); const wh = cyl(0.006, 0.006, 0.01, std(0x2b2f3a), 10); wh.rotation.z = Math.PI / 2; wh.position.set(0, 0.04, -0.02); g.add(wh); g.scale.setScalar(sc); g.userData.name = 'Мышь'; return g; }
  function speaker() { const g = new T.Group(); const b = box(0.12, 0.2, 0.12, gloss(0x22252e), 0.02); b.position.y = 0.1; g.add(b); [0.14, 0.06].forEach((y, i) => { const c = cyl(i ? 0.025 : 0.04, i ? 0.025 : 0.04, 0.01, std(0x555b6a, { metalness: 0.4 }), 24); c.rotation.x = Math.PI / 2; c.position.set(0, y, 0.062); g.add(c); }); g.userData.name = 'Колонка'; return g; }
  function tower(big) {
    // системный блок с деталями; open() снимает боковую крышку
    const g = new T.Group(), P = {};
    const w = 0.22, h = 0.46, d = 0.44;
    const shell = new T.Group(); g.add(shell);
    const caseM = gloss(0x23262f, { roughness: 0.3 });
    const back = box(0.01, h, d, caseM, 0.004); back.position.set(-w / 2, h / 2, 0); shell.add(back);
    const top = box(w, 0.012, d, caseM, 0.004); top.position.set(0, h, 0); shell.add(top);
    const bot = box(w, 0.012, d, caseM, 0.004); bot.position.set(0, 0.006, 0); shell.add(bot);
    const front = box(w, h, 0.014, gloss(0x15171d), 0.004); front.position.set(0, h / 2, d / 2); shell.add(front);
    const rear = box(w, h, 0.01, caseM, 0.003); rear.position.set(0, h / 2, -d / 2); shell.add(rear);
    const pwr = cyl(0.014, 0.014, 0.006, new T.MeshStandardMaterial({ color: 0x8fd3ff, emissive: 0x22a6ff, emissiveIntensity: 1 }), 20); pwr.rotation.x = Math.PI / 2; pwr.position.set(0, h - 0.05, d / 2 + 0.008); shell.add(pwr); P.power = pwr;
    const strip = box(0.006, h * 0.7, 0.002, new T.MeshStandardMaterial({ color: 0x7b3cff, emissive: 0x7b3cff, emissiveIntensity: 1.2 }), 0); strip.position.set(w * 0.3, h / 2, d / 2 + 0.008); shell.add(strip);
    // боковая крышка (стекло с рамкой)
    const side = new T.Group(); side.position.set(w / 2, h / 2, 0); g.add(side);
    side.add(mesh(new T.BoxGeometry(0.008, h, d), new T.MeshPhysicalMaterial({ color: 0x9fb8d8, transparent: true, opacity: 0.25, roughness: 0.05, transmission: 0, metalness: 0, envMapIntensity: 1.5 })));
    P.side = side;
    // материнская плата
    const mobo = new T.Group(); mobo.position.set(-w / 2 + 0.012, 0, 0); g.add(mobo);
    const pcbTex = ctex(256, 256, (x) => { x.fillStyle = '#0f6b3a'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#d4b04a'; x.lineWidth = 1.5; for (let i = 0; i < 40; i++) { x.beginPath(); let px = Math.random() * 256, py = Math.random() * 256; x.moveTo(px, py); for (let k = 0; k < 4; k++) { if (k % 2) px += (Math.random() - 0.5) * 120; else py += (Math.random() - 0.5) * 120; x.lineTo(px, py); } x.stroke(); } });
    const pcb = mesh(new T.BoxGeometry(0.006, h * 0.86, d * 0.82), new T.MeshStandardMaterial({ map: pcbTex, roughness: 0.5 })); pcb.position.set(0, h * 0.5, 0); mobo.add(pcb); P.mobo = pcb;
    const part = (name, obj) => { obj.userData.part = name; P[name] = obj; mobo.add(obj); return obj; };
    // процессор: серебряная крышка + подпись
    const cpuT = ctex(256, 256, (x) => { const gg = x.createLinearGradient(0, 0, 256, 256); gg.addColorStop(0, '#f4f6fa'); gg.addColorStop(1, '#aab2c2'); x.fillStyle = gg; x.fillRect(0, 0, 256, 256); x.fillStyle = '#2b3550'; x.font = `900 64px ${FF}`; x.textAlign = 'center'; x.fillText('CPU', 128, 150); x.strokeStyle = '#7d8699'; x.lineWidth = 8; x.strokeRect(10, 10, 236, 236); });
    const cpu = part('cpu', new T.Group()); cpu.position.set(0.012, h * 0.66, -d * 0.08);
    cpu.add(mesh(new T.BoxGeometry(0.008, 0.075, 0.075), std(0x1d2230)));
    const cpuTop = mesh(new T.BoxGeometry(0.01, 0.06, 0.06), [std(0xb8c0cc, { metalness: 0.8, roughness: 0.25 }), new T.MeshStandardMaterial({ map: cpuT, metalness: 0.6, roughness: 0.3, envMapIntensity: 1.3 }), std(0xb8c0cc), std(0xb8c0cc), std(0xb8c0cc), std(0xb8c0cc)]); cpuTop.position.x = 0.008; cpu.add(cpuTop);
    // вентилятор (кулер) рядом с процессором
    const fan = part('fan', new T.Group()); fan.position.set(0.03, h * 0.34, -d * 0.36);
    const fr = box(0.02, 0.1, 0.1, std(0x2b2f3a), 0.008); fan.add(fr);
    const blades = new T.Group(); blades.position.x = 0.012; fan.add(blades);
    for (let i = 0; i < 7; i++) { const b = mesh(new T.BoxGeometry(0.004, 0.04, 0.016), new T.MeshStandardMaterial({ color: 0x66ccff, emissive: 0x2288ff, emissiveIntensity: 0.5 }), 0, 0.022, 0); const pv = new T.Group(); pv.rotation.x = (i / 7) * 6.28; b.rotation.x = 0.4; pv.add(b); blades.add(pv); }
    fan.userData.blades = blades;
    // оперативная память: 2 планки
    const ram = part('ram', new T.Group()); ram.position.set(0.02, h * 0.66, d * 0.12);
    for (let i = 0; i < 2; i++) { const st = mesh(new T.BoxGeometry(0.03, 0.006, 0.13), std(0x0b5a2a)); st.position.set(0, i * 0.014, 0); st.rotation.x = 0; const sb = mesh(new T.BoxGeometry(0.034, 0.008, 0.12), gloss(0xe63946)); sb.position.set(0.004, i * 0.014, 0); st.rotation.z = Math.PI / 2; sb.rotation.z = Math.PI / 2; ram.add(st, sb); }
    // видеокарта
    const gpu = part('gpu', new T.Group()); gpu.position.set(0.04, h * 0.42, 0.02);
    gpu.add(box(0.05, 0.02, 0.26, gloss(0x2b2f3a), 0.006)); [-0.06, 0.06].forEach((z) => { const f = cyl(0.03, 0.03, 0.004, std(0x4a4f5c), 24); f.rotation.z = Math.PI / 2; f.position.set(0.026, 0, z); gpu.add(f); });
    const gl = box(0.002, 0.004, 0.24, new T.MeshStandardMaterial({ color: 0x22e3ff, emissive: 0x22e3ff, emissiveIntensity: 1.2 }), 0); gl.position.set(0.026, 0.01, 0); gpu.add(gl);
    // накопитель SSD
    const ssdT = ctex(256, 128, (x) => { x.fillStyle = '#1d2230'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; x.font = `900 54px ${FF}`; x.fillText('SSD', 20, 80); x.fillStyle = '#ffc83a'; x.fillRect(170, 40, 70, 46); });
    const ssd = part('ssd', mesh(new T.BoxGeometry(0.012, 0.05, 0.09), [std(0x2b2f3a), new T.MeshStandardMaterial({ map: ssdT, roughness: 0.4 }), std(0x2b2f3a), std(0x2b2f3a), std(0x2b2f3a), std(0x2b2f3a)])); ssd.position.set(0.012, h * 0.2, d * 0.2);
    // блок питания
    const psu = part('psu', new T.Group()); psu.position.set(0.08, 0.05, -d * 0.18);
    psu.add(box(0.15, 0.08, 0.15, std(0x3a3f4c, { metalness: 0.5, roughness: 0.35 }), 0.008)); const grill = cyl(0.05, 0.05, 0.004, std(0x1d2230), 20); grill.position.y = 0.042; psu.add(grill);
    const bolt = ctex(128, 128, (x) => { x.font = `100px ${EMO}`; x.textAlign = 'center'; x.fillText('⚡', 64, 100); }); const bz = new T.Mesh(new T.PlaneGeometry(0.05, 0.05), new T.MeshBasicMaterial({ map: bolt, transparent: true })); bz.position.set(0, 0, 0.077); psu.add(bz);
    const NAME = { cpu: 'Процессор', ram: 'Оперативная память', ssd: 'Накопитель SSD', gpu: 'Видеокарта', psu: 'Блок питания', fan: 'Вентилятор', mobo: 'Материнская плата' };
    Object.keys(NAME).forEach((k) => P[k] && (P[k].userData.name = NAME[k]));
    g.userData.parts = P; g.userData.partNames = NAME; g.userData.name = 'Системный блок';
    let spin = true; const tick = (t, dt) => { if (spin) blades.rotation.x += dt * 14; };
    g.userData.tick = tick;
    g.userData.open = () => tween(0.8, (k) => { side.position.x = w / 2 + k * 0.35; side.rotation.y = -k * 0.9; side.position.z = k * 0.2; });
    g.userData.close = () => tween(0.6, (k) => { side.position.x = w / 2 + (1 - k) * 0.35; side.rotation.y = -(1 - k) * 0.9; side.position.z = (1 - k) * 0.2; });
    if (big) g.scale.setScalar(big);
    return g;
  }
  TECH.tower = tower;
  // анимация 0→1
  const tweens = [];
  function tween(d, f) { return new Promise((res) => tweens.push({ t: 0, d, f, res })); }
  TECH.tween = tween;
  TECH.tick = (dt) => { for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i]; tw.t += dt; const k = Math.min(1, tw.t / tw.d); const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; tw.f(e); if (k >= 1) { tweens.splice(i, 1); tw.res(); } } };

  // стол + стул
  function desk(w = 1.4, d = 0.7) {
    const g = new T.Group(), wood = std(0xd9b38c, { roughness: 0.5 }), legM = metal(0x8a93a6);
    const top = box(w, 0.04, d, wood, 0.012); top.position.y = 0.74; g.add(top);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const l = cyl(0.022, 0.022, 0.72, legM, 12); l.position.set(a * (w / 2 - 0.06), 0.36, b * (d / 2 - 0.06)); g.add(l); });
    g.userData.topY = 0.76; g.userData.name = 'Парта'; return g;
  }
  function chair() {
    const g = new T.Group(), seatG = new T.Group(); g.add(seatG);
    const fab = gloss(0x2f80ed, { roughness: 0.55, clearcoat: 0.2 }), dark = std(0x23262f, { roughness: 0.4 });
    const seat = box(0.46, 0.07, 0.44, fab, 0.03); seat.position.y = 0; seatG.add(seat);
    const back = box(0.44, 0.5, 0.06, fab, 0.03); back.position.set(0, 0.3, -0.2); back.rotation.x = -0.08; seatG.add(back);
    const lift = cyl(0.025, 0.025, 0.3, metal(), 12); lift.position.y = -0.17; seatG.add(lift);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28; const leg = box(0.3, 0.03, 0.05, dark, 0.01); leg.position.set(Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15); leg.rotation.y = -a; g.add(leg); const wh = sph(0.03, dark, 12); wh.position.set(Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29); g.add(wh); }
    let lvl = 1; const H = [0.34, 0.47, 0.6];
    g.userData.setH = (v, anim = true) => { lvl = v; const to = H[v]; const from = seatG.position.y; if (!anim) { seatG.position.y = to; return; } tween(0.4, (k) => (seatG.position.y = from + (to - from) * k)); };
    seatG.position.y = H[1]; g.userData.seatY = () => seatG.position.y + 0.04; g.userData.name = 'Стул'; return g;
  }
  function lamp() {
    const g = new T.Group(), m = gloss(0xffc83a);
    g.add(at(cyl(0.09, 0.11, 0.03, m, 24), 0, 0.015, 0));
    const a1 = cyl(0.012, 0.012, 0.36, metal(), 10); a1.position.set(0, 0.2, 0); a1.rotation.z = 0.3; g.add(a1);
    const a2 = cyl(0.012, 0.012, 0.3, metal(), 10); a2.position.set(-0.12, 0.42, 0); a2.rotation.z = -0.9; g.add(a2);
    const head = mesh(new T.ConeGeometry(0.08, 0.13, 24, 1, true), new T.MeshStandardMaterial({ color: 0xffc83a, side: T.DoubleSide, roughness: 0.3 })); head.position.set(-0.24, 0.48, 0); head.rotation.z = 0.9; g.add(head);
    const bulb = sph(0.035, new T.MeshStandardMaterial({ color: 0xfff6c8, emissive: 0xffe08a, emissiveIntensity: 0 }), 16); bulb.position.set(-0.27, 0.45, 0); g.add(bulb);
    const L = new T.PointLight(0xffe2a0, 0, 3.5); L.position.set(-0.3, 0.4, 0); g.add(L);
    g.userData.light = (on) => { bulb.material.emissiveIntensity = on ? 1.6 : 0; L.intensity = on ? 1.2 : 0; };
    g.userData.name = 'Лампа'; return g;
  }
  // ПК на парте
  function pc(o = {}) {
    const g = new T.Group(), dk = desk(1.5, 0.75); g.add(dk);
    const y = dk.userData.topY, P = {};
    const mon = monitor(); mon.position.set(-0.05, y, -0.12); g.add(mon); P.monitor = mon;
    const kb = keyboard(); kb.position.set(-0.05, y, 0.17); g.add(kb); P.keyboard = kb;
    const ms = mouse(); ms.position.set(0.3, y, 0.18); g.add(ms); P.mouse = ms;
    const sp1 = speaker(); sp1.position.set(-0.52, y, -0.12); sp1.rotation.y = 0.3; g.add(sp1); P.speakers = sp1;
    const sp2 = speaker(); sp2.position.set(0.42, y, -0.12); sp2.rotation.y = -0.3; g.add(sp2);
    const tw = tower(o.big ? 1.15 : 1); tw.position.set(0.88, 0, -0.05); tw.rotation.y = -Math.PI / 2 + 0.2; g.add(tw); P.case = tw;
    Object.assign(P, tw.userData.parts);
    g.userData.parts = P; g.userData.partNames = Object.assign({ monitor: 'Монитор', keyboard: 'Клавиатура', mouse: 'Мышь', speakers: 'Колонки', case: 'Системный блок' }, tw.userData.partNames);
    g.userData.screen = mon.userData.screen; g.userData.tick = tw.userData.tick;
    g.userData.open = async () => { await tw.userData.open(); };
    g.userData.close = () => tw.userData.close();
    g.userData.seat = new T.Vector3(-0.05, 0, 0.72); g.userData.name = 'Компьютер'; g.userData.focusY = 1.0;
    return g;
  }
  TECH.pcParts = ['cpu', 'ram', 'ssd', 'gpu', 'psu', 'fan'];

  // ── прочие устройства ──
  function phone() { const g = new T.Group(); const b = box(0.09, 0.18, 0.012, gloss(0x1b1f2a), 0.012); b.position.y = 0.1; g.add(b); const sc = screen(0.08, 0.165, 200); sc.set('desktop'); sc.mesh.position.set(0, 0.1, 0.0065); g.add(sc.mesh); g.userData.screen = sc; g.rotation.x = -0.25; g.userData.name = 'Смартфон'; const st = grp(g); st.scale.setScalar(2.2); st.userData = g.userData; return st; }
  function printer() {
    const g = new T.Group();
    const b = box(0.5, 0.22, 0.38, gloss(0xf2f4f8, { roughness: 0.35 }), 0.04); b.position.y = 0.11; g.add(b);
    const tr = box(0.36, 0.02, 0.18, std(0x9aa3b5), 0.006); tr.position.set(0, 0.16, 0.26); tr.rotation.x = 0.2; g.add(tr);
    const panel = box(0.12, 0.02, 0.06, gloss(0x2b2f3a), 0.008); panel.position.set(0.15, 0.225, 0.12); g.add(panel);
    ['#00b7eb', '#ff2d95', '#ffe600', '#1b1b1b'].forEach((c, i) => { const d = cyl(0.012, 0.012, 0.012, new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 }), 12); d.position.set(-0.17 + i * 0.035, 0.226, 0.14); g.add(d); });
    const paper = new T.Mesh(new T.PlaneGeometry(0.28, 0.36), new T.MeshStandardMaterial({ map: ctex(256, 330, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 330); [['#00b7eb', 40], ['#ff2d95', 110], ['#ffe600', 180], ['#1b1b1b', 250]].forEach(([c, y], i) => { x.fillStyle = c; x.beginPath(); x.arc(70 + i * 40, y, 34, 0, 7); x.fill(); }); }), side: T.DoubleSide, roughness: 0.8 }));
    paper.rotation.x = -Math.PI / 2 + 0.2; paper.position.set(0, 0.17, 0.12); paper.visible = false; g.add(paper);
    g.userData.print = async () => { paper.visible = true; await tween(1.6, (k) => { paper.position.z = 0.1 + k * 0.32; paper.position.y = 0.17 + Math.sin(k * 3) * 0.02; }); };
    g.userData.name = 'Принтер'; g.scale.setScalar(1.4); return g;
  }
  function headphones() { const g = new T.Group(); const band = mesh(new T.TorusGeometry(0.11, 0.012, 10, 32, Math.PI), gloss(0x2b2f3a)); band.position.y = 0.16; g.add(band); [-1, 1].forEach((s) => { const c = cyl(0.05, 0.05, 0.035, gloss(0xff5fa2), 24); c.rotation.z = Math.PI / 2; c.position.set(s * 0.11, 0.15, 0); g.add(c); }); g.scale.setScalar(1.6); g.userData.name = 'Наушники'; return g; }
  function mic() { const g = new T.Group(); g.add(at(cyl(0.06, 0.07, 0.015, std(0x2b2f3a), 24), 0, 0.008, 0), at(cyl(0.008, 0.008, 0.22, metal(), 10), 0, 0.12, 0)); const h = sph(0.045, std(0x9aa3b5, { metalness: 0.6, roughness: 0.4 }), 20); h.scale.y = 1.3; h.position.y = 0.27; g.add(h); g.scale.setScalar(1.8); g.userData.name = 'Микрофон'; return g; }
  function smartspeaker() { const g = new T.Group(); const b = cyl(0.08, 0.08, 0.2, std(0x5a5f6e, { roughness: 0.9 }), 32); b.position.y = 0.1; g.add(b); const top = cyl(0.08, 0.08, 0.01, gloss(0x1b1f2a), 32); top.position.y = 0.205; g.add(top); const ring = mesh(new T.TorusGeometry(0.07, 0.008, 8, 40), new T.MeshStandardMaterial({ color: 0x22e3ff, emissive: 0x22a6ff, emissiveIntensity: 1.3 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.212; g.add(ring); g.userData.tick = (t) => (ring.material.emissiveIntensity = 0.6 + Math.abs(Math.sin(t * 2)) * 1.2); g.scale.setScalar(2.2); g.userData.name = 'Умная колонка'; return g; }
  function robotvac() { const g = new T.Group(), b = new T.Group(); g.add(b); b.add(at(cyl(0.17, 0.17, 0.07, gloss(0xf2f4f8), 40), 0, 0.045, 0)); b.add(at(cyl(0.16, 0.16, 0.012, gloss(0x2b2f3a), 40), 0, 0.085, 0)); const l = cyl(0.03, 0.03, 0.02, new T.MeshStandardMaterial({ color: 0x22e3ff, emissive: 0x22e3ff, emissiveIntensity: 1 }), 16); l.position.set(0, 0.095, 0.08); b.add(l); let on = false; g.userData.spin = (v) => (on = v); g.userData.tick = (t, dt) => { if (on) { b.position.set(Math.sin(t * 0.8) * 0.6, 0, Math.cos(t * 0.8) * 0.6 - 0.6); b.rotation.y = t * 0.8 + Math.PI / 2; } }; g.scale.setScalar(1.8); g.userData.name = 'Робот-пылесос'; return g; }
  function kiosk(w = 1.9, h = 1.15) {
    const g = new T.Group(); const fr = box(w + 0.1, h + 0.1, 0.08, gloss(0x1b1f2a, { roughness: 0.3 }), 0.04); fr.position.y = 1.2 + h / 2; g.add(fr);
    const sc = screen(w, h, 900); sc.mesh.position.set(0, 1.2 + h / 2, 0.042); g.add(sc.mesh);
    const st = box(0.16, 1.2, 0.1, metal(0x9aa3b5), 0.03); st.position.set(0, 0.6, -0.03); g.add(st);
    const ft = box(0.8, 0.06, 0.5, metal(0x9aa3b5), 0.03); ft.position.y = 0.03; g.add(ft);
    g.userData.screen = sc; g.userData.name = 'Поисковая система'; g.userData.focusY = 1.8; return g;
  }
  function textboard() { const g = kiosk(2.4, 1.4); g.userData.name = 'Табло'; g.userData.screen.set('styles'); return g; }
  function shelf() { const g = new T.Group(), wood = std(0xa86b32, { roughness: 0.55 }); [0, 0.55, 1.1, 1.65].forEach((y) => g.add(at(box(1.4, 0.04, 0.35, wood, 0.01), 0, y + 0.02, 0))); [-0.7, 0.7].forEach((x) => g.add(at(box(0.04, 1.7, 0.35, wood, 0.01), x, 0.85, 0))); const cs = [0xe63946, 0x2f80ed, 0xffc83a, 0x22c08b, 0x8e6cf0, 0xff8a00]; [0, 0.55, 1.1].forEach((y, r) => { let x = -0.64; while (x < 0.6) { const bw = 0.05 + Math.random() * 0.05, bh = 0.32 + Math.random() * 0.14; const b = box(bw, bh, 0.26, gloss(cs[(Math.random() * 6) | 0], { roughness: 0.5 }), 0.006); b.position.set(x + bw / 2, y + 0.04 + bh / 2, 0); b.rotation.z = (Math.random() - 0.5) * 0.06; g.add(b); x += bw + 0.008; } }); g.userData.name = 'Книжная полка'; return g; }
  function abacus() { const g = new T.Group(), wood = std(0x8a5a2b, { roughness: 0.5 }); g.add(at(box(0.9, 0.06, 0.12, wood, 0.02), 0, 0.03, 0), at(box(0.9, 0.06, 0.12, wood, 0.02), 0, 0.66, 0)); [-0.45, 0.45].forEach((x) => g.add(at(box(0.06, 0.66, 0.12, wood, 0.02), x, 0.35, 0))); const cs = [0xe63946, 0xffc83a, 0x2f80ed, 0x22c08b, 0xff8a00]; for (let r = 0; r < 5; r++) { const y = 0.12 + r * 0.11; const rod = cyl(0.006, 0.006, 0.84, metal(), 8); rod.rotation.z = Math.PI / 2; rod.position.y = y; g.add(rod); for (let k = 0; k < 7; k++) { const b = sph(0.04, gloss(cs[r]), 16); b.scale.x = 0.7; b.position.set(-0.36 + k * 0.06 + (k > 3 ? 0.2 : 0), y, 0); g.add(b); } } g.scale.setScalar(1.3); g.userData.name = 'Счёты'; return g; }
  function gears() { const g = new T.Group(); const bx = box(0.8, 0.3, 0.45, std(0xb5833a, { metalness: 0.6, roughness: 0.35 }), 0.03); bx.position.y = 0.15; g.add(bx); const gs = []; [[-0.22, 0.12], [0, 0.1], [0.22, 0.12]].forEach(([x, r], i) => { const ge = new T.Group(); ge.position.set(x, 0.31, 0.04); const d = cyl(r, r, 0.03, std(0xd8a64a, { metalness: 0.85, roughness: 0.25 }), 24); ge.add(d); for (let k = 0; k < 12; k++) { const t = box(0.03, 0.03, 0.04, std(0xd8a64a, { metalness: 0.85, roughness: 0.25 }), 0); const a = (k / 12) * 6.28; t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); ge.add(t); } g.add(ge); gs.push([ge, i % 2 ? -1 : 1]); }); [-0.25, -0.08, 0.09, 0.26].forEach((x) => { const w = cyl(0.05, 0.05, 0.02, std(0x2b2f3a), 20); w.rotation.x = Math.PI / 2; w.position.set(x, 0.15, 0.23); g.add(w); }); let on = false; g.userData.spin = (v) => (on = v); g.userData.tick = (t, dt) => { if (on) gs.forEach(([ge, s]) => (ge.rotation.y += dt * s)); }; g.scale.setScalar(1.3); g.userData.name = 'Машина Паскаля'; return g; }
  function eniac() { const g = new T.Group(); const lamps = []; for (let i = 0; i < 4; i++) { const c = box(0.8, 2.2, 0.5, std(0x5d6476, { metalness: 0.3, roughness: 0.5 }), 0.02); c.position.set(-1.25 + i * 0.84, 1.1, 0); g.add(c); for (let r = 0; r < 8; r++) for (let k = 0; k < 5; k++) { const l = sph(0.028, new T.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xff9d00, emissiveIntensity: 0 }), 10); l.position.set(-1.25 + i * 0.84 - 0.28 + k * 0.14, 0.45 + r * 0.2, 0.26); g.add(l); lamps.push(l); } } let on = false; g.userData.light = (v) => (on = !!v); g.userData.tick = (t) => lamps.forEach((l, i) => (l.material.emissiveIntensity = on ? (Math.sin(t * 6 + i * 1.7) > 0.2 ? 1.6 : 0.2) : 0.05)); g.userData.name = 'ЭНИАК'; g.userData.focusY = 1.3; return g; }
  // пиксельная стена: кубики-пиксели (клетки можно красить)
  function pixelwall(o = {}) {
    const grid = o.grid || PIX[o.pic] || PIX.heart, n = grid.length, m = grid[0].length, S = o.cell || Math.min(0.42, 2.6 / Math.max(n, m));
    const g = new T.Group(); const fr = box(m * S + 0.3, n * S + 0.3, 0.1, std(0x26304f, { roughness: 0.4 }), 0.05); fr.position.set(0, 0.7 + (n * S) / 2, -0.06); g.add(fr);
    [-1, 1].forEach((s) => g.add(at(box(0.08, 0.75, 0.08, std(0x8a93a6), 0.02), s * (m * S / 2), 0.37, -0.06)));
    const cells = []; const cg = rbox(S * 0.92, S * 0.92, S * 0.4, S * 0.12);
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const c = grid[j][i]; const mt = gloss(o.blank ? 0xc9d3e6 : (PC[c] || '#c9d3e6'), { roughness: 0.35 }); const cu = new T.Mesh(cg, mt); cu.castShadow = true; cu.position.set((i - (m - 1) / 2) * S, 0.7 + (n - 1 - j) * S + S / 2, 0.06); cu.userData.ij = [i, j]; cu.userData.col = o.blank ? '0' : c; g.add(cu); cells.push(cu); }
    g.userData.cells = cells; g.userData.name = 'Холст из пикселей'; g.userData.focusY = 0.7 + (n * S) / 2; g.userData.S = S; g.userData.n = n; g.userData.m = m;
    g.userData.paint = (cu, c) => { cu.userData.col = c; cu.material.color.set(PC[c] || '#c9d3e6'); };
    return g;
  }
  TECH.pixelwall = pixelwall;
  // прожекторы RGB и белая стена
  function spots() {
    const g = new T.Group(); const wall = box(3.2, 2.2, 0.12, std(0xffffff, { roughness: 0.9, envMapIntensity: 0.2 }), 0.04); wall.position.set(0, 1.5, -1.2); g.add(wall);
    const col = [0xff2020, 0x20e040, 0x2060ff], st = [0, 0, 0], spots = [], cones = [];
    const disk = new T.Mesh(new T.CircleGeometry(0.75, 48), new T.MeshBasicMaterial({ color: 0x000000 })); disk.position.set(0, 1.5, -1.13); g.add(disk);
    [-1.1, 0, 1.1].forEach((x, i) => {
      const s = new T.Group(); s.position.set(x, 0, 1.1); g.add(s);
      s.add(at(cyl(0.04, 0.05, 1.1, metal(0x2b2f3a), 12), 0, 0.55, 0));
      const head = new T.Group(); head.position.y = 1.15; s.add(head); head.lookAt(new T.Vector3(-x, 0.35, -2.3).add(new T.Vector3(x, 0, 1.1).sub(new T.Vector3(x, 0, 1.1))));
      const hb = cyl(0.12, 0.16, 0.32, gloss(0x2b2f3a), 24); hb.rotation.x = Math.PI / 2; head.add(hb);
      const lens = cyl(0.14, 0.14, 0.01, new T.MeshStandardMaterial({ color: col[i], emissive: col[i], emissiveIntensity: 0.1 }), 24); lens.rotation.x = Math.PI / 2; lens.position.z = 0.165; head.add(lens);
      const cone = new T.Mesh(new T.ConeGeometry(0.75, 2.6, 32, 1, true), new T.MeshBasicMaterial({ color: col[i], transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      const cv = new T.Vector3(0, 1.5, -1.13).sub(new T.Vector3(x, 1.15, 1.1)); const L = cv.length(); cone.geometry = new T.ConeGeometry(0.75, L, 32, 1, true); cone.geometry.translate(0, -L / 2, 0); cone.geometry.rotateX(-Math.PI / 2);
      cone.position.set(x, 1.15, 1.1); cone.lookAt(0, 1.5, -1.13); cone.rotateY(Math.PI); g.add(cone); cones.push(cone);
      spots.push({ lens, head });
      head.userData.i = i; lens.userData.i = i; hb.userData.i = i;
    });
    g.userData.heads = spots.map((s) => s.head);
    g.userData.rgb = (v) => { v.forEach((on, i) => { st[i] = on ? 1 : 0; spots[i].lens.material.emissiveIntensity = on ? 2 : 0.1; cones[i].material.opacity = on ? 0.16 : 0; }); disk.material.color.setRGB(st[0], st[1], st[2]); };
    g.userData.state = () => st.slice(); g.userData.name = 'Прожекторы RGB'; g.userData.focusY = 1.4; return g;
  }
  function easel() { const g = new T.Group(), wood = std(0xb07a45, { roughness: 0.6 }); [[-0.35, 0.2], [0.35, 0.2]].forEach(([x, r]) => { const l = box(0.05, 1.8, 0.05, wood, 0.01); l.position.set(x, 0.9, 0); l.rotation.z = -Math.sign(x) * 0.1; g.add(l); }); const bl = box(0.05, 1.7, 0.05, wood, 0.01); bl.position.set(0, 0.85, -0.35); bl.rotation.x = 0.25; g.add(bl); g.add(at(box(0.9, 0.05, 0.12, wood, 0.01), 0, 0.72, 0.04)); const sc = screen(0.9, 0.7, 520); sc.mesh.position.set(0, 1.12, 0.06); g.add(sc.mesh); const fr = box(0.96, 0.76, 0.03, std(0xffffff), 0.01); fr.position.set(0, 1.12, 0.04); g.add(fr); sc.set('paint'); g.userData.screen = sc; g.userData.name = 'Мольберт'; g.userData.focusY = 1.1; return g; }
  function photo(o = {}) { const g = new T.Group(); const fr = box(2.6, 1.8, 0.1, gloss(0xffffff, { roughness: 0.3 }), 0.05); fr.position.set(0, 1.55, -0.03); g.add(fr); const sc = screen(2.4, 1.6, 900); sc.mesh.position.set(0, 1.55, 0.025); g.add(sc.mesh); [-1, 1].forEach((s) => g.add(at(box(0.08, 0.7, 0.08, metal(0x8a93a6), 0.02), s * 1.1, 0.35, -0.03))); sc.set(o.pic || 'park'); g.userData.screen = sc; g.userData.name = 'Фото'; g.userData.focusY = 1.5; return g; }
  // слои картинки
  const LAYER = {
    sky: (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5fb8ff'); g.addColorStop(1, '#dff3ff'); x.fillStyle = g; x.fillRect(0, 0, w, h); },
    hills: (x, w, h) => { x.fillStyle = '#4caf50'; x.beginPath(); x.moveTo(0, h); x.quadraticCurveTo(w * 0.25, h * 0.35, w * 0.5, h * 0.7); x.quadraticCurveTo(w * 0.75, h * 0.3, w, h * 0.65); x.lineTo(w, h); x.fill(); },
    tree: (x, w, h) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${h * 0.45}px ${EMO}`; x.fillText('🌳', w * 0.3, h * 0.62); },
    sun: (x, w, h) => { x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(w * 0.78, h * 0.25, h * 0.13, 0, 7); x.fill(); },
  };
  TECH.LAYER = LAYER;
  function layerPlate(name, w = 1.6, h = 1.1) { const t = ctex(512, 352, (x, W, H) => { LAYER[name](x, W, H); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 8; x.strokeRect(4, 4, W - 8, H - 8); }); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, transparent: true, side: T.DoubleSide, roughness: 0.2, envMapIntensity: 0.5 })); const g = grp(m); const glass = new T.Mesh(new T.BoxGeometry(w + 0.04, h + 0.04, 0.02), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05 })); g.add(glass); g.userData.name = name; return g; }
  function layers() { const g = new T.Group(); const L = ['sky', 'hills', 'tree', 'sun'].map((n, i) => { const p = layerPlate(n, 2.2, 1.5); p.position.set(0, 1.4, -0.3 + i * 0.03); g.add(p); return p; }); g.add(at(box(2.4, 0.08, 0.5, std(0xe6e9ef), 0.03), 0, 0.6, -0.25)); g.userData.open = () => tween(1, (k) => L.forEach((p, i) => { p.position.z = -0.3 + i * (0.03 + k * 0.5); p.position.x = i * k * 0.25; p.rotation.y = -k * 0.5; })); g.userData.close = () => tween(0.8, (k) => L.forEach((p, i) => { p.position.z = -0.3 + i * (0.03 + (1 - k) * 0.5); p.position.x = i * (1 - k) * 0.25; p.rotation.y = -(1 - k) * 0.5; })); g.userData.name = 'Слои'; g.userData.focusY = 1.4; return g; }
  // машина ИИ: воронка входа, мозг-нейросеть, экран выхода
  function aibox() {
    const g = new T.Group(); const body = box(1.6, 1.2, 0.9, gloss(0xf2f4f8, { roughness: 0.25 }), 0.12); body.position.y = 0.6; g.add(body);
    const band = box(1.62, 0.1, 0.92, new T.MeshStandardMaterial({ color: 0xc03bff, emissive: 0x8a2be2, emissiveIntensity: 0.8 }), 0.04); band.position.y = 0.95; g.add(band);
    const fun = mesh(new T.CylinderGeometry(0.35, 0.12, 0.4, 32, 1, true), gloss(0x2f80ed, { side: T.DoubleSide })); fun.position.set(-0.5, 1.45, 0); g.add(fun);
    const brain = new T.Group(); brain.position.set(0.1, 1.75, 0); g.add(brain);
    const dome = sph(0.45, new T.MeshPhysicalMaterial({ color: 0xe6dcff, transparent: true, opacity: 0.25, roughness: 0.05, envMapIntensity: 1.6 }), 32); brain.add(dome);
    const nodes = []; for (let i = 0; i < 18; i++) { const v = new T.Vector3().randomDirection().multiplyScalar(0.18 + Math.random() * 0.2); const n = sph(0.035, new T.MeshStandardMaterial({ color: 0xffffff, emissive: [0xc03bff, 0x22e3ff, 0xff5fa2][i % 3], emissiveIntensity: 1.2 }), 10); n.position.copy(v); brain.add(n); nodes.push(n); }
    const lp = []; for (let i = 0; i < nodes.length; i++) for (let k = i + 1; k < nodes.length; k++) if (nodes[i].position.distanceTo(nodes[k].position) < 0.24) lp.push(nodes[i].position, nodes[k].position);
    brain.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(lp), new T.LineBasicMaterial({ color: 0xd9b8ff, transparent: true, opacity: 0.8 })));
    const sc = screen(0.9, 0.6, 600); sc.mesh.position.set(0.25, 0.58, 0.452); g.add(sc.mesh); sc.set('ai', []);
    const inL = ctex(256, 96, (x) => { x.fillStyle = '#2f80ed'; x.font = `900 60px ${FF}`; x.fillText('ВХОД', 30, 70); }); const iL = new T.Mesh(new T.PlaneGeometry(0.5, 0.19), new T.MeshBasicMaterial({ map: inL, transparent: true })); iL.position.set(-0.55, 0.62, 0.452); g.add(iL);
    let on = false; g.userData.spin = (v) => (on = v); g.userData.tick = (t, dt) => { brain.rotation.y += dt * (on ? 2.4 : 0.4); nodes.forEach((n, i) => (n.material.emissiveIntensity = 0.6 + Math.abs(Math.sin(t * (on ? 8 : 2) + i)) * 1.2)); };
    g.userData.screen = sc; g.userData.inlet = new T.Vector3(-0.5, 1.6, 0); g.userData.name = 'Машина ИИ'; g.userData.focusY = 1.2; return g;
  }
  // черепашка Python на клетчатом поле: run(cmds) рисует след
  const TURN = { lt: 1, rt: -1 }, TCOL = { red: 0xe63946, blue: 0x2b7bd6, green: 0x2a9d55, black: 0x1b1b1b };
  async function turtlegrid(o = {}) {
    const g = new T.Group(), size = o.size || 5.2, U = size / 300; // 100 шагов = 1.73 м
    const gt = ctex(512, 512, (x) => { x.fillStyle = '#fffdf3'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#d7e3f5'; x.lineWidth = 2; for (let i = 0; i <= 512; i += 512 / 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); } x.strokeStyle = '#2f80ed'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 506); });
    const pl = mesh(new T.BoxGeometry(size, 0.08, size), [std(0x2f80ed), std(0x2f80ed), new T.MeshStandardMaterial({ map: gt, roughness: 0.8 }), std(0x2f80ed), std(0x2f80ed), std(0x2f80ed)]); pl.position.y = 0.04; pl.receiveShadow = true; g.add(pl);
    const origin = new T.Vector3(-size * 0.28, 0.1, size * 0.28); // turtle (0,0); +x вправо, +y «вверх» = −z
    let tm = null; try { const A = await W.spawn('turtle'); tm = A.obj; } catch (e) {}
    const tur = new T.Group(); g.add(tur); if (tm) { tm.rotation.y = Math.PI / 2; tur.add(tm); } else tur.add(mesh(new T.ConeGeometry(0.15, 0.4, 12), std(0x22c08b)));
    const trail = new T.Group(); g.add(trail); const ghost = new T.Group(); g.add(ghost);
    const st = { x: 0, y: 0, h: 0, pen: true, col: 0x1b1b1b };
    const toW = (x, y) => new T.Vector3(origin.x + x * U, 0.12, origin.z - y * U);
    const place = () => { const p = toW(st.x, st.y); tur.position.copy(p); tur.rotation.y = (st.h * Math.PI) / 180; };
    const seg = (a, b, col, parent, op = 1) => { const d = b.clone().sub(a), L = d.length(); if (L < 1e-4) return null; const m = new T.Mesh(new T.BoxGeometry(L, 0.035, 0.07), new T.MeshStandardMaterial({ color: col, transparent: op < 1, opacity: op, roughness: 0.4 })); m.position.copy(a).add(b).multiplyScalar(0.5); m.rotation.y = -Math.atan2(d.z, d.x); parent.add(m); return m; };
    const reset = () => { trail.clear(); Object.assign(st, { x: 0, y: 0, h: 0, pen: true, col: 0x1b1b1b }); place(); };
    reset();
    g.userData.reset = reset;
    g.userData.ghost = (cmds) => { ghost.clear(); const s = { x: 0, y: 0, h: 0, pen: true, col: 0x1b1b1b }; cmds.forEach((c) => { const m = c.match(/^(fd|bk)(\d+)$/), r = c.match(/^(lt|rt)(\d+)$/); if (m) { const d = (m[1] === 'fd' ? 1 : -1) * +m[2], a = (s.h * Math.PI) / 180; const nx = s.x + Math.cos(a) * d, ny = s.y + Math.sin(a) * d; if (s.pen) seg(toW(s.x, s.y), toW(nx, ny), 0x9aa3b5, ghost, 0.35); s.x = nx; s.y = ny; } else if (r) s.h += TURN[r[1]] * +r[2]; else if (c === 'pu') s.pen = false; else if (c === 'pd') s.pen = true; }); };
    g.userData.run = async (cmds, speed = 1) => {
      reset();
      for (const c of cmds) {
        const m = c.match(/^(fd|bk)(\d+)$/), r = c.match(/^(lt|rt)(\d+)$/), col = c.match(/^col:(\w+)$/);
        if (m) {
          const d = (m[1] === 'fd' ? 1 : -1) * +m[2], a = (st.h * Math.PI) / 180, x0 = st.x, y0 = st.y, x1 = x0 + Math.cos(a) * d, y1 = y0 + Math.sin(a) * d;
          let ln = null; const A = toW(x0, y0);
          await tween(Math.max(0.25, Math.abs(d) / 160) / speed, (k) => { st.x = x0 + (x1 - x0) * k; st.y = y0 + (y1 - y0) * k; place(); if (st.pen) { if (ln) trail.remove(ln); ln = seg(A, toW(st.x, st.y), st.col, trail); } });
        } else if (r) { const h0 = st.h, h1 = h0 + TURN[r[1]] * +r[2]; await tween(0.3 / speed, (k) => { st.h = h0 + (h1 - h0) * k; place(); }); }
        else if (c === 'pu') st.pen = false; else if (c === 'pd') st.pen = true; else if (col) st.col = TCOL[col[1]] || 0x1b1b1b;
      }
      return { x: st.x, y: st.y };
    };
    g.userData.trail = trail; g.userData.name = 'Черепашка Python'; g.userData.focusY = 0.3; return g;
  }
  function carousel() { const g = new T.Group(); g.add(at(cyl(2, 2.1, 0.3, gloss(0xffffff), 48), 0, 0.15, 0)); const rot = new T.Group(); rot.position.y = 0.3; g.add(rot); rot.add(at(cyl(0.12, 0.12, 2.6, metal(0xffc83a), 16), 0, 1.3, 0)); const roof = mesh(new T.ConeGeometry(2.3, 1, 12), gloss(0xff4d4d)); roof.position.y = 3; rot.add(roof); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; const p = cyl(0.04, 0.04, 2.5, metal(0xffc83a), 10); p.position.set(Math.cos(a) * 1.5, 1.25, Math.sin(a) * 1.5); rot.add(p); const h = box(0.25, 0.4, 0.7, gloss([0xff5fa2, 0x2f80ed, 0xffc83a, 0x22c08b, 0x8e6cf0, 0xff8a00][i]), 0.1); h.position.set(Math.cos(a) * 1.5, 1, Math.sin(a) * 1.5); h.rotation.y = -a; rot.add(h); h.userData.ph = i; } let on = false; g.userData.spin = (v) => (on = v); g.userData.tick = (t, dt) => { rot.rotation.y += dt * (on ? 1.2 : 0.25); rot.children.forEach((c) => { if (c.userData.ph != null) c.position.y = 1 + Math.sin(t * 3 + c.userData.ph) * 0.15; }); }; g.userData.name = 'Карусель'; g.userData.focusY = 1.5; return g; }
  function traffic() { const g = new T.Group(); g.add(at(cyl(0.07, 0.09, 2.6, metal(0x2b2f3a), 16), 0, 1.3, 0)); const bx = box(0.42, 1.1, 0.3, gloss(0x1b1f2a), 0.06); bx.position.y = 2.9; g.add(bx); const L = {}; [['red', 0xff2a2a, 3.25], ['yellow', 0xffc400, 2.9], ['green', 0x20e060, 2.55]].forEach(([k, c, y]) => { const l = sph(0.12, new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.05 }), 20); l.position.set(0, y, 0.15); l.scale.z = 0.5; g.add(l); L[k] = l; }); g.userData.light = (k) => Object.entries(L).forEach(([n, l]) => (l.material.emissiveIntensity = n === k ? 2.2 : 0.05)); g.userData.cur = () => Object.keys(L).find((n) => L[n].material.emissiveIntensity > 1); g.userData.name = 'Светофор'; g.userData.focusY = 2.4; return g; }
  function road() { const g = new T.Group(); const r = box(3, 0.04, 6, std(0x3a3f4c, { roughness: 0.9 }), 0); r.position.y = 0.02; g.add(r); for (let i = 0; i < 6; i++) { const s = box(2.4, 0.01, 0.35, std(0xffffff), 0); s.position.set(0, 0.045, -1.8 + i * 0.7); g.add(s); } g.userData.name = 'Дорога'; return g; }
  function streetlamp() { const g = new T.Group(); g.add(at(cyl(0.07, 0.1, 3.2, metal(0x2b2f3a), 16), 0, 1.6, 0)); const arm = box(0.9, 0.06, 0.08, metal(0x2b2f3a), 0.02); arm.position.set(0.4, 3.15, 0); g.add(arm); const head = box(0.5, 0.12, 0.3, gloss(0x2b2f3a), 0.04); head.position.set(0.8, 3.1, 0); g.add(head); const bulb = box(0.4, 0.03, 0.22, new T.MeshStandardMaterial({ color: 0xfff6c8, emissive: 0xffe08a, emissiveIntensity: 0 }), 0.01); bulb.position.set(0.8, 3.03, 0); g.add(bulb); const glow = new T.Mesh(new T.ConeGeometry(1.2, 3, 32, 1, true), new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); glow.position.set(0.8, 1.5, 0); g.add(glow); const sens = sph(0.06, new T.MeshStandardMaterial({ color: 0x22e3ff, emissive: 0x22a6ff, emissiveIntensity: 1 }), 12); sens.position.set(0, 3.3, 0); g.add(sens); g.userData.light = (on) => { bulb.material.emissiveIntensity = on ? 2 : 0; glow.material.opacity = on ? 0.14 : 0; }; g.userData.name = 'Умный фонарь'; g.userData.focusY = 2; return g; }
  function press() { const g = new T.Group(), wood = std(0x7a4a26, { roughness: 0.6 }), iron = metal(0x3a3f4c); [-0.6, 0.6].forEach((x) => g.add(at(box(0.15, 1.8, 0.15, wood, 0.03), x, 0.9, 0))); g.add(at(box(1.4, 0.15, 0.2, wood, 0.03), 0, 1.75, 0), at(box(1.3, 0.12, 0.8, wood, 0.03), 0, 0.7, 0)); const screw = cyl(0.05, 0.05, 0.8, iron, 12); screw.position.y = 1.3; g.add(screw); const plate = box(0.8, 0.06, 0.6, iron, 0.02); plate.position.y = 0.95; g.add(plate); const wheel = new T.Group(); wheel.position.y = 1.55; g.add(wheel); const bar = cyl(0.025, 0.025, 1, iron, 10); bar.rotation.z = Math.PI / 2; wheel.add(bar); const pap = new T.Mesh(new T.PlaneGeometry(0.6, 0.45), new T.MeshStandardMaterial({ map: ctex(256, 192, (x) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 192); x.fillStyle = '#2b1a0e'; x.font = `900 40px ${FF}`; x.fillText('АБВГД', 30, 70); x.font = `700 22px ${FF}`; x.fillText('Печатный текст', 30, 120); }) })); pap.rotation.x = -Math.PI / 2; pap.position.y = 0.77; g.add(pap); let on = false; g.userData.spin = (v) => (on = v); g.userData.tick = (t, dt) => { if (on) { wheel.rotation.y += dt * 2; plate.position.y = 0.95 - Math.abs(Math.sin(t * 2)) * 0.12; } }; g.userData.name = 'Печатный станок'; g.userData.focusY = 1.1; return g; }
  const KB = ['ЙЦУКЕНГШЩЗХ', 'ФЫВАПРОЛДЖЭ', 'ЯЧСМИТЬБЮ'];
  function bigkeyboard() { const g = new T.Group(); const base = box(5.6, 0.2, 2.1, gloss(0x2b2f3a), 0.08); base.position.y = 0.1; g.add(base); const keys = {}; KB.forEach((row, r) => [...row].forEach((ch, i) => { const k = new T.Group(); const cap = box(0.42, 0.18, 0.42, gloss(0xf4f6fa, { roughness: 0.35 }), 0.06); k.add(cap); const lt = ctex(128, 128, (x) => { x.fillStyle = '#1b1f2a'; x.font = `900 84px ${FF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 64, 70); }); const lab = new T.Mesh(new T.PlaneGeometry(0.34, 0.34), new T.MeshBasicMaterial({ map: lt, transparent: true })); lab.rotation.x = -Math.PI / 2; lab.position.y = 0.092; k.add(lab); k.position.set(-2.5 + i * 0.48 + r * 0.2, 0.3, -0.7 + r * 0.5); k.userData.ch = ch; k.userData.cap = cap; g.add(k); keys[ch] = k; })); const sp = box(2.4, 0.18, 0.4, gloss(0xf4f6fa), 0.06); sp.position.set(0, 0.3, 0.85); g.add(sp); g.userData.keys = keys; g.userData.name = 'Клавиатура'; g.userData.focusY = 0.3; return g; }
  function table3d(o = {}) { const g = new T.Group(); const rows = o.rows || 3, cols = o.cols || 3, cw = 1.1, ch = 0.9; const base = box(cols * cw + 0.3, 0.1, rows * ch + 0.3, std(0x2b3550), 0.04); base.position.y = 0.05; g.add(base); const cells = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const cell = box(cw * 0.92, 0.12, ch * 0.88, gloss(r === 0 ? 0xcfe1ff : 0xffffff, { roughness: 0.4 }), 0.04); cell.position.set((c - (cols - 1) / 2) * cw, 0.16, (r - (rows - 1) / 2) * ch); cell.userData.rc = [r, c]; g.add(cell); cells.push(cell); } g.userData.cells = cells; g.userData.cw = cw; g.userData.ch = ch; g.userData.open = async () => { const top = cells.filter((c) => c.userData.rc[0] === 0); await tween(0.8, (k) => top.forEach((c, i) => { c.scale.x = 1 + k * 0.09; c.position.x = (c.userData.rc[1] - (cols - 1) / 2) * cw * (1 - k); })); top.forEach((c, i) => { if (i) c.visible = false; else { c.scale.x = cols * 1.08; c.position.x = 0; c.material.color.set(0x2f80ed); } }); }; g.userData.name = 'Таблица'; g.userData.focusY = 0.3; return g; }
  function shield() { const g = new T.Group(); const s = new T.Shape(); s.moveTo(0, 1.2); s.quadraticCurveTo(0.6, 1.15, 0.8, 1); s.lineTo(0.75, 0.3); s.quadraticCurveTo(0.6, -0.3, 0, -0.6); s.quadraticCurveTo(-0.6, -0.3, -0.75, 0.3); s.lineTo(-0.8, 1); s.quadraticCurveTo(-0.6, 1.15, 0, 1.2); const ge = new T.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }); const m = mesh(ge, gloss(0x2bb6a0)); m.position.set(0, 1.4, -0.08); g.add(m); const lt = ctex(256, 256, (x) => { x.font = `190px ${EMO}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🔒', 128, 140); }); const l = new T.Mesh(new T.PlaneGeometry(0.9, 0.9), new T.MeshBasicMaterial({ map: lt, transparent: true })); l.position.set(0, 1.75, 0.13); g.add(l); g.add(at(cyl(0.06, 0.08, 0.8, metal(), 12), 0, 0.4, -0.05)); g.userData.name = 'Защита данных'; g.userData.focusY = 1.6; return g; }

  // ── «карточки» для миссий ──
  function cardObj(emoji, text, o = {}) { const t = cardTex(emoji, text, o); const g = new T.Group(); const b = box(0.99, 0.99, 0.08, gloss(o.edge || 0x2f80ed, { roughness: 0.3 }), 0.06); b.position.y = 0.75; g.add(b); const f = new T.Mesh(new T.PlaneGeometry(0.9, 0.9), new T.MeshStandardMaterial({ map: t, roughness: 0.35, envMapIntensity: 0.6 })); f.position.set(0, 0.75, 0.043); g.add(f); const bk = f.clone(); bk.rotation.y = Math.PI; bk.position.z = -0.043; g.add(bk); const st = cyl(0.03, 0.05, 0.3, metal(), 10); st.position.y = 0.15; g.add(st); g.add(at(cyl(0.2, 0.24, 0.05, std(0x26304f), 24), 0, 0.025, 0)); g.userData.name = text || emoji; return g; }
  function numCube(n) { const t = ctex(256, 256, (x) => { const gg = x.createLinearGradient(0, 0, 256, 256); gg.addColorStop(0, '#ffffff'); gg.addColorStop(1, '#dce9ff'); x.fillStyle = gg; x.fillRect(0, 0, 256, 256); x.fillStyle = '#1d2350'; x.font = `900 ${String(n).length > 1 ? 130 : 170}px ${FF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 128, 140); }); const m = new T.MeshStandardMaterial({ map: t, roughness: 0.35, envMapIntensity: 0.8 }); const c = mesh(rbox(0.7, 0.7, 0.7, 0.1), m); c.position.y = 0.35; const g = grp(c); g.userData.name = String(n); return g; }
  function codePlate(line) { const t = ctex(1024, 192, (x) => { x.fillStyle = '#1e1e2e'; rr(x, 4, 4, 1016, 184, 30); x.fill(); x.font = `700 64px Menlo,Consolas,monospace`; x.fillStyle = /^\s*(if|else|for)/.test(line) ? '#cba6f7' : /print/.test(line) ? '#89b4fa' : '#a6e3a1'; x.textBaseline = 'middle'; x.fillText(line, 40, 100); }); const g = new T.Group(); const b = box(2.1, 0.42, 0.08, std(0x1e1e2e), 0.05); b.position.y = 0.6; g.add(b); const f = new T.Mesh(new T.PlaneGeometry(2.05, 0.38), new T.MeshBasicMaterial({ map: t })); f.position.set(0, 0.6, 0.043); g.add(f); g.add(at(cyl(0.03, 0.04, 0.4, metal(), 10), 0, 0.2, 0)); g.userData.name = line.trim(); return g; }
  function keycap(label) { const t = ctex(256, 256, (x) => { x.fillStyle = '#ffffff'; rr(x, 6, 6, 244, 244, 40); x.fill(); x.lineWidth = 12; x.strokeStyle = '#2f80ed'; x.stroke(); x.fillStyle = label === '🔴' ? '#e63946' : '#14213d'; x.font = `${label === 'К' ? 'italic ' : ''}900 ${label.length > 1 ? 120 : 160}px ${FF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, 128, 140); }); const c = mesh(rbox(0.7, 0.35, 0.7, 0.1), gloss(0x2f80ed, { roughness: 0.3 })); c.position.y = 0.2; const g = grp(c); const top = new T.Mesh(new T.PlaneGeometry(0.62, 0.62), new T.MeshBasicMaterial({ map: t })); top.rotation.x = -Math.PI / 2; top.position.y = 0.376; g.add(top); const fr = new T.Mesh(new T.PlaneGeometry(0.6, 0.3), new T.MeshBasicMaterial({ map: t })); fr.position.set(0, 0.2, 0.351); g.add(fr); g.userData.name = label; return g; }
  function layerObj(name) { const p = layerPlate(name, 1.2, 0.82); p.position.y = 0.9; const g = grp(p); g.add(at(cyl(0.03, 0.04, 0.5, metal(), 10), 0, 0.25, 0)); g.userData.name = name; return g; }

  // ── главная фабрика ──

  // ── новые модели информатики для живых площадок ──
  function rack() { // серверная стойка с мигающими огоньками
    const g = new T.Group(); g.add(at(box(0.9, 2.1, 0.8, std(0x1c2233, { metalness: 0.5, roughness: 0.35 }), 0.04), 0, 1.05, 0));
    const leds = [];
    for (let i = 0; i < 9; i++) { const u = at(box(0.78, 0.17, 0.04, std(0x2c3550, { metalness: 0.6, roughness: 0.3 }), 0.01), 0, 0.25 + i * 0.205, 0.41); g.add(u); for (let k = 0; k < 4; k++) { const l = sph(0.018, new T.MeshStandardMaterial({ color: 0x0b0f18, emissive: [0x22ff88, 0x2fa8ff, 0xffb020, 0x22ff88][k], emissiveIntensity: 1 }), 8); l.position.set(-0.3 + k * 0.06, 0.25 + i * 0.205, 0.435); g.add(l); leds.push(l); } g.add(at(box(0.3, 0.05, 0.01, std(0x0b0f18), 0), 0.18, 0.25 + i * 0.205, 0.433)); }
    g.userData.tick = (t) => leds.forEach((l, i) => (l.material.emissiveIntensity = Math.sin(t * (3 + (i % 5)) + i * 1.3) > 0.1 ? 1.8 : 0.15));
    g.userData.name = 'Сервер (хранит сайты и данные)'; g.userData.focusY = 1.1; return g;
  }
  function router() { // Wi‑Fi роутер с антеннами и волнами
    const g = new T.Group(); g.add(at(box(0.7, 0.14, 0.45, gloss(0xf4f6fa), 0.05), 0, 0.07, 0));
    [-0.24, 0, 0.24].forEach((x, i) => { const a = at(cyl(0.022, 0.026, 0.5, std(0x1c2233), 10), x, 0.36, -0.18); a.rotation.z = (i - 1) * 0.25; g.add(a); });
    const leds = [0, 1, 2, 3, 4].map((i) => { const l = sph(0.02, new T.MeshStandardMaterial({ color: 0x111, emissive: 0x22ff88, emissiveIntensity: 1 }), 8); l.position.set(-0.2 + i * 0.1, 0.1, 0.226); g.add(l); return l; });
    const waves = [0, 1, 2].map((i) => { const w = new T.Mesh(new T.TorusGeometry(0.25 + i * 0.18, 0.015, 6, 40, Math.PI * 0.6), new T.MeshBasicMaterial({ color: 0x2fa8ff, transparent: true, opacity: 0.6 })); w.rotation.z = Math.PI * 0.2; w.position.set(0, 0.55, -0.18); g.add(w); return w; });
    g.userData.tick = (t) => { leds.forEach((l, i) => (l.material.emissiveIntensity = Math.sin(t * 7 + i * 2) > 0 ? 1.6 : 0.2)); waves.forEach((w, i) => (w.material.opacity = 0.15 + 0.6 * Math.max(0, Math.sin(t * 3 - i * 0.9)))); };
    g.scale.setScalar(1.6); g.userData.name = 'Wi‑Fi роутер (раздаёт интернет)'; g.userData.focusY = 0.6; return g;
  }
  function robotArm() { // промышленная рука-робот, двигается
    const g = new T.Group(); const org = gloss(0xff8a00, { roughness: 0.3 }), dk = std(0x2b2f3a, { metalness: 0.6, roughness: 0.3 });
    g.add(at(cyl(0.38, 0.45, 0.25, dk, 32), 0, 0.125, 0));
    const j1 = new T.Group(); j1.position.y = 0.25; g.add(j1); j1.add(at(cyl(0.22, 0.26, 0.3, org, 24), 0, 0.15, 0));
    const j2 = new T.Group(); j2.position.y = 0.3; j1.add(j2); const sh = sph(0.17, dk, 16); j2.add(sh); j2.add(at(box(0.18, 0.9, 0.18, org, 0.05), 0, 0.45, 0));
    const j3 = new T.Group(); j3.position.y = 0.9; j2.add(j3); j3.add(sph(0.13, dk, 16)); j3.add(at(box(0.14, 0.7, 0.14, org, 0.04), 0, 0.35, 0));
    const hand = new T.Group(); hand.position.y = 0.72; j3.add(hand); hand.add(at(cyl(0.09, 0.09, 0.08, dk, 16), 0, 0, 0)); [-1, 1].forEach((sx) => hand.add(at(box(0.04, 0.16, 0.05, metal(), 0.01), sx * 0.06, 0.1, 0)));
    g.userData.tick = (t) => { j1.rotation.y = Math.sin(t * 0.6) * 1.2; j2.rotation.z = 0.5 + Math.sin(t * 0.9) * 0.35; j3.rotation.z = -1.1 + Math.sin(t * 1.1 + 1) * 0.4; };
    g.userData.name = 'Робот-манипулятор (работает по программе)'; g.userData.focusY = 1.0; return g;
  }
  function drone() { // квадрокоптер, парит и крутит винтами
    const g = new T.Group(), body = new T.Group(); g.add(body);
    body.add(at(box(0.34, 0.1, 0.34, gloss(0x2f80ed), 0.04), 0, 0, 0)); const cam = sph(0.06, std(0x111111, { roughness: 0.1 }), 12); cam.position.set(0, -0.06, 0.15); body.add(cam);
    const props = [];
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { const arm = at(box(0.3, 0.03, 0.04, std(0x1c2233), 0.01), a * 0.2, 0, b * 0.2); arm.rotation.y = a * b > 0 ? -Math.PI / 4 : Math.PI / 4; body.add(arm); const p = at(box(0.26, 0.01, 0.03, std(0xffffff), 0.005), a * 0.3, 0.06, b * 0.3); body.add(p); props.push(p); body.add(at(cyl(0.03, 0.03, 0.05, std(0x1c2233), 10), a * 0.3, 0.035, b * 0.3)); });
    g.userData.tick = (t) => { body.position.y = 1.6 + Math.sin(t * 1.6) * 0.15; body.rotation.y = Math.sin(t * 0.4) * 0.6; props.forEach((p) => (p.rotation.y = t * 30)); };
    g.scale.setScalar(1.5); g.userData.name = 'Дрон (летает по программе)'; g.userData.focusY = 2.3; return g;
  }
  function chip() { // большой процессор с ножками и светящимися дорожками
    const g = new T.Group(); g.add(at(box(1.2, 0.12, 1.2, std(0x1f6b3a, { roughness: 0.5 }), 0.02), 0, 0.06, 0));
    const t = ctex(512, 512, (x) => { x.fillStyle = '#9aa3b5'; x.fillRect(0, 0, 512, 512); const gr = x.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, '#d9dee8'); gr.addColorStop(1, '#8e97a9'); x.fillStyle = gr; rr(x, 30, 30, 452, 452, 30); x.fill(); x.fillStyle = '#1d2350'; x.font = `900 120px ${FF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CPU', 256, 230); x.font = `800 44px ${FF}`; x.fillText('мозг компьютера', 256, 340); });
    const top = new T.Mesh(new T.BoxGeometry(0.8, 0.08, 0.8), [std(0xb9c0cc, { metalness: 0.8 }), std(0xb9c0cc, { metalness: 0.8 }), new T.MeshStandardMaterial({ map: t, metalness: 0.5, roughness: 0.3 }), std(0xb9c0cc), std(0xb9c0cc), std(0xb9c0cc)]); top.position.y = 0.16; top.castShadow = true; g.add(top);
    const tr = []; for (let i = 0; i < 12; i++) { const a = (i % 4) * Math.PI / 2, k = Math.floor(i / 4) - 1; const l = new T.Mesh(new T.BoxGeometry(0.03, 0.01, 0.16), new T.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffb020, emissiveIntensity: 0.4 })); l.position.set(Math.sin(a) * 0.5 + Math.cos(a) * k * 0.22, 0.125, Math.cos(a) * 0.5 - Math.sin(a) * k * 0.22); l.rotation.y = a; g.add(l); tr.push(l); }
    g.userData.tick = (tt) => tr.forEach((l, i) => (l.material.emissiveIntensity = 0.3 + Math.max(0, Math.sin(tt * 4 - i * 0.7)) * 1.6));
    g.rotation.x = 0; g.userData.name = 'Процессор CPU (мозг компьютера)'; g.userData.focusY = 0.2; return g;
  }
  function usb() { const g = new T.Group(); g.add(at(box(0.45, 1.2, 0.22, gloss(0xe63946), 0.08), 0, 1.0, 0)); g.add(at(box(0.32, 0.4, 0.14, metal(), 0.02), 0, 0.22, 0)); [-0.07, 0.07].forEach((x) => g.add(at(box(0.06, 0.06, 0.15, std(0x1c2233), 0), x, 0.3, 0))); const t = ctex(256, 128, (x) => { x.fillStyle = '#fff'; x.font = `900 60px ${FF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('16 ГБ', 128, 64); }); const p = new T.Mesh(new T.PlaneGeometry(0.4, 0.2), new T.MeshBasicMaterial({ map: t, transparent: true })); p.position.set(0, 1.1, 0.115); g.add(p); g.userData.name = 'Флешка (хранит файлы)'; g.userData.focusY = 0.9; return g; }
  function tablet() { const g = new T.Group(); const st = at(box(0.12, 0.6, 0.3, metal(), 0.02), 0, 0.3, -0.05); g.add(st); const b = at(box(1.1, 0.75, 0.05, std(0x1c2233, { roughness: 0.25 }), 0.04), 0, 0.8, 0.05); b.rotation.x = -0.25; g.add(b); const sc = screen(1.0, 0.65, 512); sc.mesh.position.set(0, 0.8, 0.08 + 0.0); sc.mesh.rotation.x = -0.25; sc.mesh.position.z = 0.081; g.add(sc.mesh); sc.set('desktop'); g.userData.screen = sc; g.userData.name = 'Планшет'; g.userData.focusY = 0.8; return g; }
  function dish() { const g = new T.Group(); g.add(at(cyl(0.06, 0.09, 1.4, metal(), 12), 0, 0.7, 0)); const d = new T.Mesh(new T.SphereGeometry(0.7, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.32), gloss(0xf4f6fa, { side: T.DoubleSide })); d.position.y = 1.5; d.rotation.x = -Math.PI * 0.7; d.castShadow = true; const hd = new T.Group(); hd.add(d); const ant = at(cyl(0.02, 0.02, 0.55, metal(), 8), 0, 1.75, 0.22); ant.rotation.x = 0.7; hd.add(ant); hd.add(at(sph(0.05, new T.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0xff2020, emissiveIntensity: 1.5 }), 10), 0, 1.98, 0.42)); g.add(hd); g.userData.tick = (t) => (hd.rotation.y = Math.sin(t * 0.3) * 0.8); g.userData.name = 'Спутниковая антенна (связь)'; g.userData.focusY = 1.5; return g; }
  TECH.decor = ['rack', 'router', 'robotArm', 'drone', 'chip', 'usb', 'tablet', 'dish'];
  TECH.make = async (kind, opt = {}) => {
    let g;
    if (kind.startsWith('model:')) { const id = kind.slice(6); g = await W.prop3d(id, opt.h); g.userData.name = (window.PROP_NAME || {})[id] || id; g.userData.model = id; }
    else if (kind.startsWith('card:')) g = cardObj(kind.slice(5), opt.label, opt);
    else if (kind.startsWith('num:')) g = numCube(kind.slice(4));
    else if (kind.startsWith('code:')) g = codePlate(kind.slice(5));
    else if (kind.startsWith('key:')) g = keycap(kind.slice(4));
    else if (kind.startsWith('layer:')) g = layerObj(kind.slice(6));
    else {
      const F = { pc: () => pc(opt), chair, lamp, desk: () => desk(), monitor: () => grp(monitor()), keyboard: () => keyboard(2.2), mouse: () => mouse(2.6), speakers: speaker, printer, headphones, mic, phone, smartspeaker, robotvac, kiosk: () => kiosk(), textboard, shelf, abacus, gears, eniac, pixelwall: () => pixelwall(opt), spots, easel, photo: () => photo(opt), layers, aibox, turtlegrid: () => turtlegrid(opt), carousel, traffic, road, streetlamp, press, bigkeyboard, table3d: () => table3d(opt), shield, tower: () => tower(opt.big), rack, router, robotArm, drone, chip, usb, tablet, dish };
      if (!F[kind]) { console.warn('TECH: нет', kind); g = grp(mesh(new T.BoxGeometry(0.4, 0.4, 0.4), 0x9aa6b8, 0, 0.2, 0)); }
      else g = await F[kind]();
      if (kind === 'monitor') { g.children[0].scale.setScalar(2); g.userData.screen = g.children[0].userData.screen; g.userData.screen.set('desktop'); g.userData.name = 'Монитор'; }
      if (kind === 'speakers') g.scale.setScalar(2.4);
    }
    g.userData.kind = kind;
    if (opt.label) g.userData.name = opt.label;
    return g;
  };
  TECH.anyTick = (root, t, dt) => { root.traverse((o) => { if (o.userData && o.userData.tick) o.userData.tick(t, dt); if (o.userData && o.userData.screen && o.userData.screen.anim && o.userData.screen.anim()) o.userData.screen.redraw(); }); };
})();
