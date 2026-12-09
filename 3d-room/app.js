/* 우리 3D 단톡방 — 정적 웹판
   서버 없이 돕니다: 대화는 이 브라우저(localStorage), AI 토론은 브라우저에서 구글 Gemini로 바로 요청.
   (원래 앱: mini-apps/yebon-3d-room — Flask+SQLite 백엔드를 이 파일로 옮겨 담았습니다.) */
(function () {
  "use strict";

  /* ================= 캐릭터 · 테마 ================= */
  const CHARS = {
    yebon:  { name: '예본',  role: '방주인 · 우리들의 엄마', img: 'assets/char_yebon.webp',  face: 'assets/face_yebon.webp' },
    dex:    { name: '덱스',  role: '정리 팀장',              img: 'assets/char_dex.webp',    face: 'assets/face_dex.webp' },
    ridex:  { name: 'Ridex', role: '힙한 아이디어파',         img: 'assets/char_ridex.webp',  face: 'assets/face_ridex.webp' },
    rommi:  { name: 'Rommi', role: '감성·공감파',             img: 'assets/char_rommi.webp',  face: 'assets/face_rommi.webp' },
    cheese: { name: '치즈',  role: '냉철한 팩트체크냥',       img: 'assets/char_cheese.webp', face: 'assets/face_cheese.webp' }
  };
  const THEMES = [
    { k: 'wood',      label: '🪵 원목',     accent: '#e0913f', soft: '#fdf0dd' },
    { k: 'princess',  label: '👑 공주풍',   accent: '#e58fa8', soft: '#fdeef2' },
    { k: 'themepark', label: '🎡 놀이동산', accent: '#39a9c9', soft: '#e6f6fb' },
    { k: 'dragon',    label: '🐉 청룡',     accent: '#37648f', soft: '#e8eff6' }
  ];
  const POS = {
    lounge: {
      yebon: { x: 17, b: 14, h: 28 }, dex: { x: 34, b: 17, h: 22 }, ridex: { x: 50, b: 10, h: 18 },
      rommi: { x: 65, b: 17, h: 23 }, cheese: { x: 83, b: 11, h: 15 }
    },
    meeting: {
      ridex: { x: 23, b: 11, h: 18 }, dex: { x: 36, b: 22, h: 20 }, cheese: { x: 45, b: 8, h: 13 },
      yebon: { x: 69, b: 19, h: 24 }, rommi: { x: 83, b: 10, h: 21 }
    }
  };
  const ORDER = ['yebon', 'ridex', 'rommi', 'cheese', 'dex'];
  const SPEAK_ORDER = ['ridex', 'rommi', 'cheese'];

  /* ================= 저장소 ================= */
  const DB_KEY = 'yb3d_db_v1';
  const KEY_STORE = 'yb3d_gemini_key';
  const MAX_MSGS = 90;

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  function nowSec() { return Date.now() / 1000; }
  function uid() { return 's' + Math.random().toString(16).slice(2, 8) + Date.now().toString(16).slice(-6); }
  function msgId() { return Date.now() * 1000 + Math.floor(Math.random() * 1000); }

  let DB = loadDB();

  function loadDB() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && Array.isArray(d.sessions) && d.msgs) return d;
      }
    } catch (e) {}
    return { sessions: [], msgs: {} };
  }

  /** 저장 — 용량이 차면 오래된 사진부터 솎아내며 다시 시도한다. */
  function saveDB() {
    for (const sid of Object.keys(DB.msgs)) {
      if (DB.msgs[sid].length > MAX_MSGS) DB.msgs[sid] = DB.msgs[sid].slice(-MAX_MSGS);
    }
    if (store.set(DB_KEY, JSON.stringify(DB))) return true;

    // 사진(dataURL)이 용량을 잡아먹는다 → 오래된 사진부터 지우고 재시도
    const buckets = Object.keys(DB.msgs).map(sid => ({ sid: sid, list: DB.msgs[sid].slice() }));
    let dropped = 0;
    for (let round = 0; round < 400; round++) {
      let target = null;
      for (const b of buckets) {
        const m = b.list.find(x => x.image);
        if (m) { target = m; break; }
      }
      if (!target) break;
      target.image = null;
      dropped++;
      if (store.set(DB_KEY, JSON.stringify(DB))) {
        if (dropped) toast(dropped + '장의 오래된 사진을 정리하고 저장했어요.');
        return true;
      }
    }
    return false;
  }

  function sessionById(sid) { return DB.sessions.find(s => s.id === sid) || null; }
  function sortedSessions() { return DB.sessions.slice().sort((a, b) => b.updated_at - a.updated_at); }

  function addMessage(sid, sender, content, image, link) {
    if (!DB.msgs[sid]) DB.msgs[sid] = [];
    const m = { id: msgId(), sender: sender, content: content || '', image: image || null, link: link || null, at: nowSec() };
    DB.msgs[sid].push(m);
    const s = sessionById(sid);
    if (s) s.updated_at = m.at;
    return m;
  }

  function ensureSession() {
    const list = sortedSessions();
    if (list.length) return list[0].id;
    const sid = uid();
    const t = nowSec();
    DB.sessions.push({ id: sid, title: '우리들의 첫 대화', created_at: t, updated_at: t });
    DB.msgs[sid] = [];
    addMessage(sid, 'dex', '단톡방 개설 완료! 여기는 우리 다섯이 모이는 3D 방이야. 아래 칩으로 멤버를 고르고 이야기를 걸어줘. 전체 토론을 누르면 Ridex·Rommi·치즈가 떠들고 마지막에 내가 정리할게.');
    saveDB();
    return sid;
  }

  /* ================= 상태 ================= */
  let state = {
    theme: store.get('yb3d_theme', 'wood'),
    mode: store.get('yb3d_mode', 'lounge'),
    member: store.get('yb3d_member', 'all'),
    session: null,
    messages: [],
    hasKey: !!store.get(KEY_STORE, ''),
    pendingImage: null,
    pendingLink: null,
    busy: false,
    sheetExpanded: false
  };
  if (!THEMES.some(t => t.k === state.theme)) state.theme = 'wood';
  if (!POS[state.mode]) state.mode = 'lounge';

  const $ = s => document.querySelector(s);
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h !== undefined) n.innerHTML = h; return n; };
  const esc = s => String(s || '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ================= 테마 / 모드 ================= */
  function themeByKey(k) { return THEMES.find(t => t.k === k) || THEMES[0]; }

  function applyTheme() {
    const th = themeByKey(state.theme);
    document.documentElement.style.setProperty('--accent', th.accent);
    document.documentElement.style.setProperty('--accent-soft', th.soft);
    document.querySelectorAll('#themes .pill').forEach(p => p.classList.toggle('on', p.dataset.k === state.theme));
    $('#room').style.backgroundImage = 'url("assets/room_' + state.theme + '_' + state.mode + '.webp")';
  }

  function buildThemes() {
    const box = $('#themes'); box.innerHTML = '';
    THEMES.forEach(t => {
      const b = el('button', 'pill' + (t.k === state.theme ? ' on' : ''), t.label);
      b.dataset.k = t.k;
      b.onclick = () => { state.theme = t.k; store.set('yb3d_theme', t.k); applyTheme(); };
      box.appendChild(b);
    });
  }

  function applyMode() {
    const pos = POS[state.mode];
    Object.keys(pos).forEach(k => {
      const p = pos[k], node = document.querySelector('.char[data-k="' + k + '"]');
      if (!node) return;
      node.style.left = p.x + '%';
      node.style.bottom = p.b + '%';
      node.style.setProperty('--h', p.h + '%');
      node.style.zIndex = Math.round(100 - p.b);
    });
    $('#btnMode').textContent = state.mode === 'lounge' ? '🛋️' : '🪑';
    $('#btnMode').title = state.mode === 'lounge' ? '원탁 회의실로' : '라운지로';
  }

  $('#btnMode').onclick = () => {
    state.mode = state.mode === 'lounge' ? 'meeting' : 'lounge';
    store.set('yb3d_mode', state.mode);
    applyMode();
    applyTheme();
    document.querySelectorAll('.tag').forEach(t => t.remove());
  };

  function buildChars() {
    const box = $('#chars'); box.innerHTML = '';
    ORDER.forEach(k => {
      const c = CHARS[k];
      const d = el('div', 'char breathe');
      d.dataset.k = k;
      d.style.setProperty('--h', '18%');
      d.style.left = '50%'; d.style.bottom = '10%';
      d.innerHTML = '<img src="' + c.img + '" alt="' + esc(c.name) + '">';
      d.addEventListener('click', ev => { ev.stopPropagation(); showTag(k); demoSpeak(k); });
      box.appendChild(d);
    });
    applyMode();
  }

  let tagTimer = null;
  function showTag(k) {
    document.querySelectorAll('.tag').forEach(t => t.remove());
    const c = CHARS[k], node = document.querySelector('.char[data-k="' + k + '"]');
    if (!node) return;
    const t = el('div', 'tag show', '<b>' + esc(c.name) + '</b><span>' + esc(c.role) + '</span>');
    t.style.left = node.style.left;
    t.style.bottom = 'calc(' + node.style.bottom + ' + ' + node.style.getPropertyValue('--h') + ' + 1%)';
    $('#room').appendChild(t);
    clearTimeout(tagTimer);
    tagTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ================= 말하는 연출 ================= */
  let speakingNow = null;
  function setSpeaking(k, on) {
    const node = document.querySelector('.char[data-k="' + k + '"]');
    if (!node) return;
    node.classList.toggle('speak', !!on);
    node.classList.toggle('breathe', !on);
  }
  function clearSpeaking() {
    document.querySelectorAll('.char.speak').forEach(n => { n.classList.remove('speak'); n.classList.add('breathe'); });
    speakingNow = null;
  }
  function speakFor(k) {
    if (speakingNow && speakingNow !== k) setSpeaking(speakingNow, false);
    speakingNow = k;
    setSpeaking(k, true);
  }
  function demoSpeak(k) {
    setSpeaking(k, true);
    setTimeout(() => setSpeaking(k, false), 900);
  }

  /* ================= 메시지 그리기 ================= */
  function fmtTime(ts) {
    try {
      const d = new Date((ts || 0) * 1000);
      const h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0');
      return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + m;
    } catch (e) { return ''; }
  }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } }

  function renderMsg(m, animate) {
    const isMe = m.sender === 'user';
    const row = el('div', 'mrow' + (isMe ? ' me' : ''));
    if (!isMe) {
      const c = CHARS[m.sender] || CHARS.dex;
      row.appendChild(el('div', 'av', '<img src="' + c.face + '" alt="">'));
    }
    const wrap = el('div', 'bwrap');
    if (!isMe) {
      const c = CHARS[m.sender] || CHARS.dex;
      wrap.appendChild(el('div', 'who', esc(c.name) + ' · ' + esc(c.role.split('·')[0].trim())));
    }
    const b = el('div', 'bubble');
    if (m.image) {
      const im = el('img'); im.src = m.image; im.alt = '첨부 사진';
      im.onclick = () => openViewer(m.image);
      b.appendChild(im);
    }
    if (m.content) b.appendChild(document.createTextNode(m.content));
    if (m.link) {
      const a = el('a', 'lnk', '🔗 ' + esc(hostOf(m.link)));
      a.href = m.link; a.target = '_blank'; a.rel = 'noopener';
      if (m.content) b.appendChild(document.createElement('br'));
      b.appendChild(a);
    }
    wrap.appendChild(b);
    row.appendChild(wrap);
    if (animate) {
      row.style.opacity = '0'; row.style.transform = 'translateY(6px)'; row.style.transition = 'all .28s ease';
      requestAnimationFrame(() => { row.style.opacity = '1'; row.style.transform = 'none'; });
    }
    $('#msgs').appendChild(row);
    return row;
  }

  function renderAll() {
    const box = $('#msgs'); box.innerHTML = '';
    if (!state.messages.length) {
      box.appendChild(el('div', 'empty', '아직 대화가 없어요. 아래 칩으로 멤버를 고르고 말을 걸어보세요!'));
    }
    state.messages.forEach(m => renderMsg(m, false));
    scrollBottom(true);
  }
  function scrollBottom(instant) {
    const b = $('#msgs');
    b.scrollTop = b.scrollHeight;
    if (instant) b.style.scrollBehavior = 'auto';
    setTimeout(() => { b.scrollTop = b.scrollHeight; b.style.scrollBehavior = 'smooth'; }, 30);
  }

  function typingRow() {
    const row = el('div', 'mrow');
    const c = CHARS[state.member === 'all' ? 'ridex' : state.member] || CHARS.ridex;
    row.appendChild(el('div', 'av', '<img src="' + c.img + '" alt="">'));
    const wrap = el('div', 'bwrap');
    wrap.appendChild(el('div', 'who', '입력 중…'));
    wrap.appendChild(el('div', 'bubble', '<div class="typing"><i></i><i></i><i></i></div>'));
    row.appendChild(wrap);
    $('#msgs').appendChild(row);
    scrollBottom();
    return row;
  }

  function openViewer(src) { $('#viewerImg').src = src; $('#viewer').classList.add('on'); }
  $('#viewer').onclick = () => $('#viewer').classList.remove('on');

  /* ================= 멤버 칩 ================= */
  const MEMBERS = [
    { k: 'all', label: '전체 토론' },
    { k: 'ridex', label: 'Ridex' },
    { k: 'rommi', label: 'Rommi' },
    { k: 'cheese', label: '치즈' },
    { k: 'dex', label: '덱스 팀장' }
  ];
  function buildChips() {
    const box = $('#chips'); box.innerHTML = '';
    MEMBERS.forEach(m => {
      const b = el('button', 'chip' + (m.k === state.member ? ' on' : ''), m.label);
      b.onclick = () => {
        state.member = m.k; store.set('yb3d_member', m.k);
        box.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b));
      };
      box.appendChild(b);
    });
  }

  /* ================= 시트 ================= */
  function setSheet(expanded) {
    state.sheetExpanded = expanded;
    const sh = $('#sheet');
    sh.style.height = '';
    sh.classList.toggle('expanded', expanded);
    $('#btnSize').textContent = expanded ? '작게' : '크게';
    setTimeout(scrollBottom, 320);
  }
  $('#btnSize').onclick = () => setSheet(!state.sheetExpanded);
  ['#btnSize', '#btnSummary'].forEach(id => {
    $(id).addEventListener('pointerdown', e => e.stopPropagation());
  });

  (function drag() {
    const h = $('#handle'), sh = $('#sheet');
    let startY = 0, startH = 0, dragging = false, vh = 0, moved = false;
    h.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      dragging = true; moved = false; startY = e.clientY; vh = window.innerHeight;
      startH = sh.getBoundingClientRect().height;
      sh.classList.add('dragging');
      try { h.setPointerCapture(e.pointerId); } catch (err) {}
    });
    h.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dy = startY - e.clientY;
      if (Math.abs(dy) > 6) moved = true;
      const px = Math.min(vh * 0.9, Math.max(vh * 0.18, startH + dy));
      sh.style.height = px + 'px';
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      sh.classList.remove('dragging');
      const ratio = sh.getBoundingClientRect().height / window.innerHeight;
      setSheet(ratio > 0.56);
    };
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
    h.addEventListener('click', e => {
      if (e.target.closest('button')) return;
      if (!moved) setSheet(!state.sheetExpanded);
    });
  })();

  /* ================= 입력 ================= */
  function refreshSend() {
    const v = $('#input').value.trim();
    $('#btnSend').disabled = state.busy || !(v || state.pendingImage || state.pendingLink);
  }
  $('#input').addEventListener('input', refreshSend);
  $('#input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  });
  $('#btnSend').onclick = () => send();

  $('#btnSummary').onclick = () => {
    if (state.busy) return;
    state.member = 'dex'; store.set('yb3d_member', 'dex'); buildChips();
    $('#input').value = '지금까지 이야기한 내용, 핵심만 정리해줘.';
    send();
  };

  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600);
  }

  /* 사진 압축 — webp 못 쓰는 브라우저도 있어 jpeg로 */
  function compress(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = img.width, h = img.height;
          const max = 720;
          if (Math.max(w, h) > max) { const s = max / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          let q = 0.6, out = cv.toDataURL('image/jpeg', q);
          while (out.length > 90000 && q > 0.3) { q -= 0.08; out = cv.toDataURL('image/jpeg', q); }
          resolve(out);
        };
        img.onerror = reject; img.src = fr.result;
      };
      fr.onerror = reject; fr.readAsDataURL(file);
    });
  }

  $('#btnAttach').onclick = () => $('#file').click();
  $('#file').addEventListener('change', async e => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const data = await compress(f);
      state.pendingImage = data;
      $('#pvImg').src = data;
      $('#pvText').textContent = '사진 첨부됨 · ' + Math.round(data.length * 0.75 / 1024) + 'KB';
      $('#preview').classList.add('on');
      refreshSend();
    } catch (err) { toast('사진을 읽지 못했어요.'); }
  });
  $('#pvX').onclick = () => {
    state.pendingImage = null; $('#preview').classList.remove('on'); refreshSend();
  };

  $('#btnLink').onclick = () => { $('#linkField').value = state.pendingLink || ''; openScrim('scrimLink'); $('#linkField').focus(); };
  $('#btnLinkOk').onclick = () => {
    let v = $('#linkField').value.trim();
    if (!v) return closeScrim('scrimLink');
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    state.pendingLink = v;
    closeScrim('scrimLink');
    toast('링크를 붙였어요. 메시지와 함께 보낼 수 있어요.');
    refreshSend();
  };

  /* ================= AI (Gemini 직접 호출) ================= */
  const MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash-lite', 'gemini-1.5-flash'];

  const SYS_PROMPT = [
    "너는 '우리 3D 단톡방'의 다섯 캐릭터가 나누는 단체 카톡을 연기하는 작가다.",
    '등장인물(키):',
    '- ridex: 힙한 아이디어파. 20대 초반 감성, 트렌드와 새로운 시도에 목말라 있다. 말이 빠르고 퉁명스럽지만 애정이 있다. 이모지 1개 정도.',
    '- rommi: 감성·공감파. 다정하고 포근한 말투. 상대 기분을 먼저 살피고 따뜻하게 다독인다. 이모지 1~2개.',
    '- cheese: 냉철한 팩트체크냥(고양이). 시니컬하고 짧게 끊어 말하며, 숫자·사실·반례를 짚는다. 살짝 츤데레. 냥체를 조금 섞는다.',
    '- dex: 정리 팀장. 차분하고 구조적. 앞선 발언을 요약해 결론과 다음 행동을 정리한다.',
    '- yebon: 방주인. 사용자 본인이라 AI가 대신 말하지 않는다.',
    '',
    '규칙:',
    '1. 반드시 JSON 배열만 출력한다. 형식: [{"speaker":"ridex","text":"..."}]',
    '2. 서로의 바로 앞 발언을 받아치며 티키타카한다. 각 발언은 1~3문장, 한국어 반말/구어체.',
    "3. '전체 토론'이면 ridex, rommi, cheese가 번갈아 3~4개 발언하고 마지막에 dex가 핵심을 2~3문장으로 정리한다.",
    '4. 특정 멤버만 지목되면 그 멤버가 중심이 되어 1~3개 발언하고, dex가 지목되면 요약/정리만 한다.',
    '5. 사용자가 사진을 올리면 사진 내용을 실제로 언급한다.',
    '6. 사용자가 링크를 보내면 링크 주소를 읽고 무슨 내용일지 짐작해 반응한다.',
    '7. 이모지는 발언당 0~2개. 과하지 않게. 설명이나 머리말 없이 JSON만.'
  ].join('\n');

  function historyText(limit) {
    const list = state.messages.slice(-(limit || 12));
    return list.map(m => {
      const name = { yebon: '예본(사용자)', dex: 'dex', ridex: 'ridex', rommi: 'rommi', cheese: 'cheese', user: '예본(사용자)' }[m.sender] || m.sender;
      const extra = [];
      if (m.image) extra.push('[사진 첨부]');
      if (m.link) extra.push('[링크: ' + m.link + ']');
      return name + ': ' + (m.content || '').trim() + ' ' + extra.join(' ');
    }).join('\n');
  }

  function buildPayload(model, text, image, link, members) {
    let want;
    if (members.indexOf('all') !== -1) {
      want = '전체 토론: ridex, rommi, cheese가 티키타카한 뒤 마지막에 dex가 정리.';
    } else {
      want = '이번에는 ' + members.join(', ') + ' 중심으로 답해줘.' + (members.indexOf('dex') === -1 ? ' 마지막에 dex가 한 줄 정리.' : '');
    }
    const ask = ['지금 사용자가 보낸 메시지:', (text || '(사진/링크만 보냄)')];
    if (link) ask.push('링크: ' + link);
    ask.push('요청: ' + want);
    ask.push('직전 대화:\n' + historyText(12));

    const parts = [{ text: ask.join('\n') }];
    if (image) {
      const base64 = String(image).split(',')[1] || '';
      const mime = (String(image).match(/^data:([^;]+);/) || [])[1] || 'image/jpeg';
      if (base64) parts.push({ inline_data: { mime_type: mime, data: base64 } });
    }
    const cfg = { temperature: 0.95, maxOutputTokens: 800, responseMimeType: 'application/json' };
    if (model.indexOf('2.5') !== -1) cfg.thinkingConfig = { thinkingBudget: 0 };
    return {
      system_instruction: { parts: [{ text: SYS_PROMPT }] },
      contents: [{ role: 'user', parts: parts }],
      generationConfig: cfg
    };
  }

  /* 구글 제미나이 REST — 키는 주소(?key=)에 붙여 보낸다.
     커스텀 헤더(x-goog-api-key)는 아이폰 사파리에서 CORS preflight에 막히는 경우가 있어,
     구글 공식 예제와 같은 ?key= 방식을 기본으로 쓴다. (주소는 이 폰 안에서만 쓰임) */
  async function geminiFetch(key, model, payload, timeoutMs) {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model +
      ':generateContent?key=' + encodeURIComponent(key);
    const ctl = ('AbortController' in window) ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs || 30000) : null;
    try {
      return await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctl ? ctl.signal : undefined
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /** 실패한 응답에서 구글이 준 이유(HTTP 상태 · 오류 코드 · 메시지)를 짧게 뽑아낸다. */
  async function errDetail(res) {
    try {
      const text = await res.text();
      let e = null;
      try { const j = JSON.parse(text); e = (j && j.error) || null; } catch (x) { e = null; }
      if (!e) return String(text || '').replace(/\s+/g, ' ').slice(0, 100);
      const bits = [];
      if (e.status) bits.push(String(e.status));
      const d = (e.details || [])[0];
      if (d && d.reason) bits.push(String(d.reason));
      if (e.message) bits.push(String(e.message).replace(/\s+/g, ' ').slice(0, 90));
      return bits.join(' · ');
    } catch (x) { return ''; }
  }

  function parseChatJson(chunks) {
    let s = String(chunks || '').trim();
    if (s.indexOf('```') === 0) {
      s = s.replace(/^```[a-zA-Z]*\n?/, '').replace(/```$/, '').trim();
    }
    let data;
    try { data = JSON.parse(s); }
    catch (e) {
      const m = s.match(/\[[\s\S]*\]/);
      if (!m) throw e;
      data = JSON.parse(m[0]);
    }
    if (data && !Array.isArray(data) && typeof data === 'object') {
      data = data.messages || data.replies || [data];
    }
    const out = [];
    (Array.isArray(data) ? data : []).forEach(item => {
      if (typeof item === 'string') { out.push({ speaker: 'dex', text: item }); return; }
      if (!item || typeof item !== 'object') return;
      let sp = String(item.speaker || item.name || 'dex').toLowerCase().trim();
      sp = { '덱스': 'dex', '라이덱스': 'ridex', '로미': 'rommi', '치즈': 'cheese', '예본': 'yebon' }[sp] || sp;
      if (!CHARS[sp] || sp === 'yebon') sp = 'dex';
      out.push({ speaker: sp, text: String(item.text || item.message || '').trim() });
    });
    return out.filter(r => r.text);
  }

  /** 실시간 AI 토론 — 실패하면 throw(부르는 쪽이 체험 모드로 넘어간다). */
  async function askAI(key, text, image, link, members) {
    let lastErr = null;
    for (const model of MODELS) {
      let res;
      try {
        res = await geminiFetch(key, model, buildPayload(model, text, image, link, members), 28000);
      } catch (e) {
        lastErr = e;
        if (e && e.name === 'AbortError') throw new Error('timeout');
        continue;
      }
      if (res.status === 200) {
        const body = await res.json();
        const cand = (body.candidates || [])[0] || {};
        const chunks = ((cand.content || {}).parts || []).map(p => p.text || '').join('');
        const replies = parseChatJson(chunks);
        if (!replies.length) throw new Error('empty');
        return replies;
      }
      lastErr = new Error('gemini ' + res.status);
      lastErr.status = res.status;
      if (res.status === 400 || res.status === 401 || res.status === 403) throw lastErr;
      // 429·404·5xx는 다음 모델로 한 번 더
    }
    throw lastErr || new Error('gemini fail');
  }

  /** 키 저장 — 테스트 없이도 부를 수 있다(테스트가 막혀도 채팅에서 바로 시도해 보도록). */
  function saveKey(k) {
    if (!k) { toast('키를 입력해줘요.'); return false; }
    store.set(KEY_STORE, k);
    state.hasKey = !!store.get(KEY_STORE, '');
    if (!state.hasKey) {
      toast('이 브라우저에 키를 저장하지 못했어요. (사생활 보호 모드일 수 있어요)');
      return false;
    }
    $('#demoBadge').hidden = true;
    $('#keyField').value = '';
    $('#keyState').textContent = '✓ 키를 저장했어요. 대화방에서 바로 말을 걸어봐요!';
    $('#keyState').style.color = '#5f8f63';
    setTimeout(() => closeScrim('scrimSettings'), 1000);
    return true;
  }

  async function testKey(key) {
    const tried = [];
    for (const model of MODELS) {
      let res;
      try {
        res = await geminiFetch(key, model, {
          contents: [{ role: 'user', parts: [{ text: 'OK라고만 답해줘' }] }],
          generationConfig: { maxOutputTokens: 20 }
        }, 12000);
      } catch (e) {
        const why = (e && e.name === 'AbortError') ? '응답 시간 초과' : ((e && e.message) || '네트워크 오류');
        return { ok: false, status: 0, msg: '구글까지 연결이 안 됐어요. 와이파이를 확인하고 다시 눌러줘. (' + why + ')' };
      }
      if (res.status === 200) {
        return { ok: true, status: 200, msg: model + ' 연결 성공! 이제 실시간 AI 토론이 켜져요.' };
      }
      const detail = await errDetail(res);
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        return { ok: false, status: res.status, msg: '키가 거부됐어요 (HTTP ' + res.status + ')' + (detail ? ' — ' + detail : '') + '. AI Studio에서 다시 복사하거나, 아래 \'테스트 없이 바로 저장\'도 해볼 수 있어요.' };
      }
      if (res.status === 429) {
        return { ok: false, status: 429, msg: '오늘 무료 사용량이 넘었어요 (HTTP 429). 키 자체는 괜찮을 수 있어요 — \'테스트 없이 바로 저장\'을 눌러두면 잠시 뒤 바로 대화돼요.' };
      }
      tried.push(model + '→' + res.status + (detail ? '(' + detail + ')' : ''));
      // 404(없는 모델)·5xx는 다음 모델로 넘어간다
    }
    return { ok: false, status: null, msg: '지금 모델들이 응답을 안 해요. (' + tried.join(', ') + ') \'테스트 없이 바로 저장\'을 눌러두면 나중에 그대로 써요.' };
  }

  /* ================= 체험 모드 답변 ================= */
  const DEMO = {
    ridex: [
      '‘{topic}’ — 오, 이런 건 그냥 넘기면 아깝지 ㅋㅋ 나는 바로 해보는 쪽.',
      '‘{topic}’? 나는 새로 시작하는 쪽이 끌려. 일단 하나만 툭 던져보자.',
      '잠깐, ‘{topic}’를 정면으로 가면 재미없어. 반대로 뒤집으면 오히려 힙해.'
    ],
    rommi: [
      'ridex 말도 좋은데, ‘{topic}’는 마음이 급하면 놓치는 게 생기더라 ☺️',
      '‘{topic}’ 이야기 들으면서, 나는 네 마음이 먼저 궁금했어 🌱',
      '잘하고 싶은 마음이 먼저 느껴진다. ‘{topic}’, 천천히 가도 돼.'
    ],
    cheese: [
      '냥. 둘 다 맞는 말인데 근거가 없어. ‘{topic}’는 조건부터 정하자냥.',
      '기다려. ‘{topic}’에서 제일 위험한 건 시간이 아니라 확인 안 한 숫자야.',
      '좋은 말인 건 알겠는데, ‘{topic}’의 반대 경우는 생각해봤냥?'
    ],
    dex: [
      "정리할게! ① 주제: ‘{topic}’ ② 세 의견: 빠르게(ridex)·마음을 먼저(rommi)·근거부터(치즈) ③ 그래서 오늘 결정할 건 딱 하나야. 뭐로 갈까?",
      "팀장 정리 📋 ‘{topic}’ — 공통점은 '작게 시작하자'야. 다음 행동 하나만 고르자. 내일까지 어때?",
      "핵심만! ‘{topic}’는 (1) 지금 할 수 있는 것 (2) 확인이 필요한 것 (3) 나중에 해도 되는 것, 셋으로 나뉘어. 어디부터 볼까?"
    ]
  };
  const DEMO_SINGLE = {
    ridex: [
      '나 불렀지? ‘{topic}’ — 지금이 타이밍이야. 이렇게 가보자 ㅋㅋ',
      '‘{topic}’? 오케이, 내가 보기엔 새로운 쪽으로 한 번 꺾어야 해.'
    ],
    rommi: [
      '불러줬구나 ☺️ ‘{topic}’ 이야기, 천천히 들려줘. 나는 네 편이야.',
      '‘{topic}’… 그것만 생각해도 마음이 쓰였겠다. 같이 정리해보자 🌷'
    ],
    cheese: [
      '냥. ‘{topic}’. 두 문장이면 판단할 수 있는데 지금은 한 문장이네.',
      '‘{topic}’라. 확인할 것 세 개만 꼽아줘. 그중 하나는 틀렸을 거다냥.'
    ],
    dex: [
      '접수! ‘{topic}’ 건은 내가 정리할게. 결정할 것과 안 해도 되는 걸 나눠보자.'
    ]
  };

  function shortTopic(text, hasImage, link) {
    const t = String(text || '').replace(/\s+/g, ' ').trim().replace(/[?？!~]+$/, '');
    if (!t) {
      if (hasImage && link) return '사진이랑 링크';
      if (hasImage) return '방금 올린 사진';
      if (link) return '그 링크';
      return '이번 이야기';
    }
    return t.length <= 30 ? t : t.slice(0, 30) + '…';
  }

  function seededPick(list, seed) {
    const i = Math.abs(seed) % list.length;
    return list[i];
  }

  function demoReplies(text, members, hasImage, link) {
    const topic = shortTopic(text, hasImage, link);
    let seed = 0;
    const src = (text || '') + String((text || '').length);
    for (let i = 0; i < src.length; i++) seed = (seed * 31 + src.charCodeAt(i)) % 100003;
    let out = [];
    if (hasImage) {
      out.push({ speaker: 'rommi', text: '사진 잘 봤어! 분위기가 그대로 느껴져서 좋다 ☺️' });
      out.push({ speaker: 'cheese', text: '사진 봤다냥. 안에 뭐가 몇 개인지부터 세어보자.' });
    }
    if (link) {
      out.push({ speaker: 'cheese', text: '링크 왔다냥. ' + link.slice(0, 60) + ' — 열어보기 전에 뭐가 궁금한지부터 정하자.' });
    }
    if (members.indexOf('all') !== -1) {
      SPEAK_ORDER.forEach((sp, i) => out.push({ speaker: sp, text: seededPick(DEMO[sp], seed + i * 7).replace('{topic}', topic) }));
      out.push({ speaker: 'dex', text: seededPick(DEMO.dex, seed + 3).replace('{topic}', topic) });
    } else {
      members.forEach((sp, i) => {
        if (sp === 'dex') return;
        out.push({ speaker: sp, text: seededPick(DEMO_SINGLE[sp], seed + i * 5).replace('{topic}', topic) });
      });
      if (members.indexOf('dex') !== -1 || members.length > 1) {
        out.push({ speaker: 'dex', text: seededPick(DEMO.dex, seed + 2).replace('{topic}', topic) });
      }
    }
    if (out.length > 5) {
      const tail = out[out.length - 1];
      out = out.slice(0, 4).concat(tail.speaker === 'dex' ? [tail] : []);
    }
    return out.slice(0, 5);
  }

  /* ================= 전송 ================= */
  async function send() {
    if (state.busy) return;
    const text = $('#input').value.trim();
    const img = state.pendingImage, link = state.pendingLink;
    if (!text && !img && !link) return;
    if (!state.session) { state.session = ensureSession(); state.messages = DB.msgs[state.session]; }

    state.busy = true; refreshSend();
    $('#input').value = '';
    state.pendingImage = null; state.pendingLink = null;
    $('#preview').classList.remove('on');

    const local = addMessage(state.session, 'user', text, img, link);
    state.messages = DB.msgs[state.session];
    renderMsg(local, true);
    scrollBottom();
    saveDB();

    const tr = typingRow();
    const members = [state.member === 'all' ? 'all' : state.member];
    const key = store.get(KEY_STORE, '');

    let replies = [];
    let note = '';
    if (key) {
      try {
        replies = await askAI(key, text, img, link, members);
      } catch (e) {
        const why = e && e.status ? 'gemini ' + e.status : ((e && e.message) || 'unknown');
        note = 'AI 응답을 못 받아 체험 모드로 대신했어요. (' + why + ')';
        if (e && (e.status === 400 || e.status === 401 || e.status === 403)) {
          note = 'API 키가 거부됐어요. ⚙️에서 키를 다시 넣어줘. (gemini ' + e.status + ')';
        }
      }
    }

    tr.remove();
    if (!replies.length) replies = demoReplies(text, members, !!img, link);

    for (const r of replies) {
      const sender = CHARS[r.speaker] ? r.speaker : 'dex';
      const m = addMessage(state.session, sender, r.text);
      state.messages = DB.msgs[state.session];
      renderMsg(m, true);
      speakFor(sender);
      scrollBottom();
      await wait(480);
    }
    clearSpeaking();
    saveDB();

    $('#demoBadge').hidden = !!key;
    if (note) toast(note);
    if (!key && !note) $('#demoBadge').hidden = false;

    state.busy = false; refreshSend(); scrollBottom();
  }

  /* ================= 대화방 ================= */
  function openScrim(id) { $('#' + id).classList.add('on'); }
  function closeScrim(id) { $('#' + id).classList.remove('on'); }
  document.querySelectorAll('.scrim').forEach(s => {
    s.addEventListener('click', e => { if (e.target === s) s.classList.remove('on'); });
  });
  document.querySelectorAll('[data-close]').forEach(b => {
    b.addEventListener('click', () => b.closest('.scrim').classList.remove('on'));
  });

  $('#btnRooms').onclick = () => { renderSessions(); openScrim('scrimSessions'); };

  function renderSessions() {
    const box = $('#slist'); box.innerHTML = '';
    const list = sortedSessions();
    if (!list.length) box.appendChild(el('div', 'empty', '아직 대화방이 없어요.'));
    list.forEach(s => {
      const row = el('div', 'sitem' + (s.id === state.session ? ' on' : ''));
      const t = el('div', 't', esc(s.title) + '<div class="d">최근 ' + fmtTime(s.updated_at) + ' · ' + ((DB.msgs[s.id] || []).length) + '줄</div>');
      const del = el('button', 'del', '🗑');
      let armed = false;
      del.onclick = ev => {
        ev.stopPropagation();
        if (!armed) {
          armed = true; del.textContent = '정말?';
          setTimeout(() => { armed = false; del.textContent = '🗑'; }, 2600);
          return;
        }
        armed = false;
        deleteSession(s.id);
      };
      row.append(t, del);
      row.onclick = () => loadSession(s.id);
      box.appendChild(row);
    });
  }

  function deleteSession(id) {
    DB.sessions = DB.sessions.filter(s => s.id !== id);
    delete DB.msgs[id];
    saveDB();
    if (state.session === id) {
      state.session = null; state.messages = [];
      const sid = ensureSession();
      state.session = sid; state.messages = DB.msgs[sid];
      $('#roomName').textContent = (sessionById(sid) || {}).title || '우리 3D 단톡방';
      renderAll();
    }
    renderSessions();
    toast('대화방을 지웠어요.');
  }

  function loadSession(id) {
    if (!sessionById(id)) return;
    state.session = id;
    state.messages = DB.msgs[id] || (DB.msgs[id] = []);
    $('#roomName').textContent = sessionById(id).title;
    renderAll(); closeScrim('scrimSessions');
  }

  $('#btnNewRoom').onclick = () => {
    const now = new Date();
    const title = (now.getMonth() + 1) + '/' + now.getDate() + ' ' + ['일', '월', '화', '수', '목', '금', '토'][now.getDay()] + '요일 대화';
    const sid = uid();
    const t = nowSec();
    DB.sessions.push({ id: sid, title: title, created_at: t, updated_at: t });
    DB.msgs[sid] = [];
    addMessage(sid, 'dex', '새 대화 시작! 오늘은 무슨 이야기를 해볼까? 칩에서 멤버를 골라줘.');
    saveDB();
    state.session = sid;
    state.messages = DB.msgs[sid];
    $('#roomName').textContent = title;
    renderAll(); closeScrim('scrimSessions'); scrollBottom(true);
  };

  /* ================= 설정 ================= */
  $('#btnSettings').onclick = () => {
    $('#keyField').value = '';
    $('#btnSaveKey').disabled = false;
    $('#keyState').textContent = state.hasKey ? '✓ 지금 AI 키가 연결돼 있어요.' : '지금은 체험 모드예요.';
    $('#keyState').style.color = state.hasKey ? '#5f8f63' : '#9c8d79';
    openScrim('scrimSettings');
  };

  $('#btnSaveKey').onclick = async () => {
    const k = $('#keyField').value.trim();
    if (!k) { toast('키를 입력해줘요.'); return; }
    const btn = $('#btnSaveKey');
    btn.disabled = true;
    $('#keyState').textContent = '확인하는 중…'; $('#keyState').style.color = '#9c8d79';
    let r;
    try { r = await testKey(k); }
    catch (e) { r = { ok: false, msg: '테스트 중 문제가 생겼어요. (' + ((e && e.message) || 'unknown') + ')' }; }
    finally { btn.disabled = false; }
    $('#keyState').textContent = (r.ok ? '✓ ' : '⚠️ ') + r.msg;
    $('#keyState').style.color = r.ok ? '#5f8f63' : '#c08050';
    // 테스트가 통과하면 저장 — 막혔을 때는 입력한 키를 그대로 두고 '테스트 없이 바로 저장'을 누르게 안내
    if (r.ok) saveKey(k);
  };

  $('#btnSaveKeyNoTest').onclick = () => {
    saveKey($('#keyField').value.trim());
  };

  $('#btnClearKey').onclick = () => {
    store.del(KEY_STORE);
    state.hasKey = false;
    $('#demoBadge').hidden = false;
    $('#keyState').textContent = '키를 지웠어요. 체험 모드로 돌아갑니다.';
    $('#keyState').style.color = '#9c8d79';
  };

  /* ================= 이미지 요청 문구 ================= */
  $('#btnGen').onclick = () => {
    const typed = $('#input').value.trim();
    const last = state.messages.slice().reverse().find(m => m.sender === 'user' && m.content);
    const base = typed || (last ? last.content : '');
    const recent = state.messages.slice(-4).filter(m => m.content)
      .map(m => (CHARS[m.sender] ? CHARS[m.sender].name : '예본') + ': ' + m.content).join(' / ');
    $('#genField').value = base
      ? base + ' 분위기로, 우리 3D 단톡방 감성의 아기자기한 3D 일러스트'
      : '우리 3D 단톡방에서 나온 아이디어로, 아기자기한 3D 일러스트';
    $('#genField').dataset.recent = recent;
    $('#genPreview').hidden = true;
    $('#btnGenCopy').textContent = '요청 문구 보기';
    openScrim('scrimGen');
  };

  function genPromptText() {
    const desc = $('#genField').value.trim();
    const recent = $('#genField').dataset.recent || '';
    return '3D 단톡방에서 나온 아이디어로 이미지 만들어줘: ' + desc + (recent ? ' (최근 대화: ' + recent.slice(0, 140) + ')' : '');
  }

  $('#btnGenCopy').onclick = () => {
    const box = $('#genPreview');
    if (box.hidden) {
      box.textContent = genPromptText();
      box.hidden = false;
      $('#btnGenCopy').textContent = '문구 접기';
      toast('문구를 길게 눌러 복사할 수 있어요.');
    } else {
      box.hidden = true;
      $('#btnGenCopy').textContent = '요청 문구 보기';
    }
  };

  $('#btnGenSend').onclick = async () => {
    const text = genPromptText();
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; }
    } catch (e) { ok = false; }
    if (!ok) {
      $('#genPreview').textContent = text;
      $('#genPreview').hidden = false;
      $('#btnGenCopy').textContent = '문구 접기';
      toast('자동 복사가 막혔어요. 문구를 길게 눌러 복사해줘요.');
      return;
    }
    closeScrim('scrimGen');
    toast('요청 문구를 복사했어요. 피클 채팅에 붙여넣으면 그림을 만들어줘요.');
  };

  /* 넷리파이가 넣는 배지(#nl-badge-frame)가 오른쪽 아래를 차지하면 body에 표시를 남겨
     전송 버튼이 가려지지 않도록 입력줄을 그만큼 위로 올린다. 배지를 닫으면 원래대로 돌아간다. */
  (function watchNetlifyBadge() {
    let observer = null;
    function sync() {
      const f = document.getElementById('nl-badge-frame');
      let showing = false;
      if (f) {
        const cs = window.getComputedStyle(f);
        showing = cs.display !== 'none' && cs.visibility !== 'hidden' &&
          (f.style.clipPath || '').indexOf('M0 0Z') === -1;
        if (showing && observer === null) {
          observer = new MutationObserver(sync);
          observer.observe(f, { attributes: true, attributeFilter: ['style', 'class'] });
        }
      }
      document.body.classList.toggle('nl-badge', showing);
    }
    new MutationObserver(sync).observe(document.body, { childList: true });
    setInterval(sync, 2000);
    sync();
  })();

  /* ================= 레이아웃 ================= */
  function layoutSheet() {
    const sh = $('#sheet');
    if (window.matchMedia('(min-width:820px)').matches) { sh.style.removeProperty('--collapsed'); return; }
    const r = $('#room').getBoundingClientRect();
    const h = Math.max(210, Math.round(window.innerHeight - r.bottom));
    sh.style.setProperty('--collapsed', h + 'px');
  }
  window.addEventListener('resize', layoutSheet);
  window.addEventListener('orientationchange', () => setTimeout(layoutSheet, 200));

  /* ================= 시작 ================= */
  function boot() {
    state.session = ensureSession();
    state.messages = DB.msgs[state.session];
    buildThemes(); buildChars(); buildChips(); applyTheme(); setSheet(false);
    $('#roomName').textContent = (sessionById(state.session) || {}).title || '우리 3D 단톡방';
    $('#demoBadge').hidden = state.hasKey;
    renderAll();
    refreshSend();
    layoutSheet();
    setTimeout(layoutSheet, 120);
    layoutSheet();
  }

  boot();
})();
