// Облако класса (Firebase Firestore). Учитель создаёт класс и получает код; дети открывают ссылку с кодом
// на своих устройствах — регистрация, особенности, ответы игры-настройки и прогресс сразу приходят учителю.
// Без интернета (или внутри песочницы, где облако недоступно) всё работает локально в браузере.
(function () {
  const CFG = {
    apiKey: 'AIzaSyAMT1nmaEmg-NUgTMJ_-LqrnlMcTAxsFl4',
    authDomain: 'kluch-dlya-kazhdogo.firebaseapp.com',
    projectId: 'kluch-dlya-kazhdogo',
    storageBucket: 'kluch-dlya-kazhdogo.firebasestorage.app',
    messagingSenderId: '473385615592',
    appId: '1:473385615592:web:f455cd5ca1bb2c7a5a895d',
  };
  const V = '10.12.2';
  const C = (window.CLOUD = { on: false, code: E.LS.get('class', null), onChange: null });
  let db = null, unsub = null;
  const sent = {};
  const load = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  C.ready = (async () => {
    if (location.protocol === 'file:' || location.hash.startsWith('#shot')) return false;
    try {
      await withTimeout(load(`https://www.gstatic.com/firebasejs/${V}/firebase-app-compat.js`), 25000);
      await withTimeout(load(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore-compat.js`), 25000);
      firebase.initializeApp(CFG); db = firebase.firestore(); C.on = true;
      if (C.code) C.listen();
      return true;
    } catch (e) { console.warn('Облако недоступно, работаем локально', e && e.message); return false; }
  })();
  const col = () => db.collection('classes').doc(C.code).collection('students');
  // код класса: 12 знаков без похожих букв, например K7M2-QX9P-4TAB
  C.newCode = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; const r = crypto.getRandomValues(new Uint8Array(12)); let s = ''; r.forEach((b, i) => { s += A[b % A.length]; if (i === 3 || i === 7) s += '-'; }); return s; };
  C.norm = (code) => String(code || '').toUpperCase().replace(/[^A-Z0-9-]/g, '');
  C.link = (code = C.code) => location.origin + location.pathname + '#class=' + code;
  C.join = async (code) => {
    code = C.norm(code); if (code.replace(/-/g, '').length < 12) return false;
    C.code = code; E.LS.set('class', code);
    const ok = await C.ready; if (!ok) return false;
    try { await db.collection('classes').doc(code).set({ t: Date.now() }, { merge: true }); } catch (e) { console.warn('class', e); }
    C.listen(); C.push(true); return true;
  };
  C.leave = () => { unsub && unsub(); unsub = null; C.code = null; E.LS.set('class', null); };
  C.listen = () => {
    if (!db || !C.code) return; unsub && unsub();
    unsub = col().onSnapshot((snap) => {
      let ch = false;
      snap.docChanges().forEach((c) => {
        const r = c.doc.data(); const i = E.students.findIndex((x) => x.id === c.doc.id);
        if (c.type === 'removed') { if (i >= 0) { E.students.splice(i, 1); ch = true; } return; }
        sent[r.id] = JSON.stringify(r);
        if (i < 0) { E.students.push(r); E.rehash(r); ch = true; }
        else if ((r.upd || 0) > (E.students[i].upd || 0)) { const s = E.students[i]; Object.keys(s).forEach((k) => delete s[k]); Object.assign(s, r); E.rehash(s); ch = true; }
      });
      if (ch) { E.LS.set('students', E.students); if (E.me) E.applyTools(); C.onChange && C.onChange(); }
    }, (e) => console.warn('cloud listen', e));
  };
  C.push = (all) => {
    if (!db || !C.code) return;
    E.students.forEach((s) => { const j = JSON.stringify(s); if (!all && sent[s.id] === j) return; sent[s.id] = j; col().doc(s.id).set(JSON.parse(j)).catch((e) => console.warn('cloud push', e)); });
  };
  C.remove = (id) => { if (db && C.code) col().doc(id).delete().catch(() => {}); };
})();
