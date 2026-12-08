/* ============================================================
   삶과 철학 · 기말 문제은행 — 앱 로직
   ============================================================ */
(function () {
  'use strict';

  // ---------------------------------------------------------------- 데이터
  const QB = window.QUESTION_BANK || { meta: {}, questions: [] };
  const CB = window.CONCEPTS || { meta: {}, weeks: [] };
  const CFG = window.APP_CONFIG || {};
  const SHEET_URL = String(CFG.SHEET_URL || '').trim();

  const QUESTIONS = QB.questions || [];
  const QMAP = {};
  QUESTIONS.forEach((q) => { QMAP[q.id] = q; });

  const CONCEPTS = {};
  const WEEK_TITLE = {};
  (CB.weeks || []).forEach((w) => {
    WEEK_TITLE[w.week] = w.title;
    (w.concepts || []).forEach((c) => {
      CONCEPTS[c.id] = Object.assign({}, c, { week: w.week, weekTitle: w.title });
    });
  });
  const WEEKS = Array.from(new Set(QUESTIONS.map((q) => q.week))).sort((a, b) => a - b);
  const IS_SAMPLE = !!((QB.meta && QB.meta.sample) || (CB.meta && CB.meta.sample));
  const TYPE_LABEL = { mc: '객관식', ox: 'OX', short: '단답형', blank: '빈칸', essay: '서술형' };

  const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="lpgSide" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d5cff"/><stop offset=".55" stop-color="#a855f7"/><stop offset="1" stop-color="#ec4899"/></linearGradient><linearGradient id="lphSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="64" height="64" rx="17" fill="url(#lpgSide)"/><rect width="64" height="64" rx="17" fill="url(#lphSide)"/><path d="M14 33 C14 20 22 12 32 12 C42 12 50 20 50 33 C50 35.5 48.5 36.5 46.5 35.6 C44.5 34.7 43 36.6 41 36.6 C39 36.6 38 34.8 36 34.8 C34 34.8 33.5 36.6 32 36.6 C30.5 36.6 30 34.8 28 34.8 C26 34.8 25 36.6 23 36.6 C21 36.6 19.5 34.7 17.5 35.6 C15.5 36.5 14 35.5 14 33 Z" fill="#fff"/><g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".95"><path d="M21 39 C19 43 23 45 21 49"/><path d="M28 39.5 C26 44 30 47 28 52"/><path d="M36 39.5 C38 44 34 47 36 52"/><path d="M43 39 C45 43 41 45 43 49"/></g><circle cx="25.5" cy="26" r="2.4" fill="#2a1d5c"/><circle cx="38.5" cy="26" r="2.4" fill="#2a1d5c"/><circle cx="26.3" cy="25.2" r=".8" fill="#fff"/><circle cx="39.3" cy="25.2" r=".8" fill="#fff"/><ellipse cx="21.5" cy="30" rx="2.6" ry="1.5" fill="#ff8fc6" opacity=".8"/><ellipse cx="42.5" cy="30" rx="2.6" ry="1.5" fill="#ff8fc6" opacity=".8"/><path d="M30 29.5 Q32 31.5 34 29.5" fill="none" stroke="#2a1d5c" stroke-width="1.6" stroke-linecap="round"/><path d="M19 22 C20.5 18 24 15.5 27 15" fill="none" stroke="#e9e4ff" stroke-width="2" stroke-linecap="round"/><g fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.3"><circle cx="51.5" cy="45" r="2.2"/><circle cx="55" cy="38.5" r="1.3"/></g></svg>'; // 귀여운 해파리

  const ICONS = {
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z"/>',
    star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    help: '<path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-6"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
  };
  const icon = (n, cls) => `<svg class="icon ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  // ---------------------------------------------------------------- 저장소
  const STORE_KEY = 'lp-state-v1';

  function defaults() {
    return {
      progress: {},          // qid → { a: 시도, c: 정답, w: 오답, s: 연속정답, m: 마스터, t: 마지막 시각 }
      session: null,         // 진행 중인 풀이
      settings: { theme: null, nick: '', uid: '', hide: false, starOnly: false, limit: 20 },
      life: null,            // 초기화해도 지워지지 않는 누적 기록 { a: 풀이 수, c: 정답 수, w: { qid: 오답 수 } }
      reports: [],           // 아직 시트로 못 보낸 신고
      wrongTab: 'pending',
    };
  }
  function load() {
    const d = defaults();
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (s && typeof s === 'object') {
        return Object.assign(d, s, { settings: Object.assign(d.settings, s.settings || {}) });
      }
    } catch (e) { /* 손상된 저장값은 무시 */ }
    return d;
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 공간 부족 등 */ }
  }

  let state = load();
  if (!state.settings.uid) {
    state.settings.uid = 'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }
  if (![20, 50, 0].includes(state.settings.limit)) state.settings.limit = 20;
  Object.keys(state.progress || {}).forEach((id) => { const p = state.progress[id]; if (p && !p.m && p.s >= 2) p.m = true; });
  if (!state.life || typeof state.life !== 'object') {
    // 예전 저장값에는 누적 기록이 없으니 지금까지의 기록으로 채움
    const life = { a: 0, c: 0, w: {} };
    Object.keys(state.progress || {}).forEach((id) => {
      const p = state.progress[id];
      life.a += p.a || 0;
      life.c += p.c || 0;
      if (p.w) life.w[id] = p.w;
    });
    state.life = life;
  }
  save();

  // ---------------------------------------------------------------- 유틸
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const view = $('#view');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }
  // {{용어}} / ==형광펜== / **굵게** 를 HTML로
  function rich(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/==(.+?)==/g, '<mark class="point">$1</mark>')
      .replace(/\{\{(.+?)\}\}/g, '<span class="term" tabindex="0">$1</span>');
  }
  function plain(s) {
    return String(s || '')
      .replace(/\*\*|==/g, '')
      .replace(/\{\{\d+\}\}/g, '( ___ )')
      .replace(/\{\{(.+?)\}\}/g, '$1');
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function norm(s) {
    return String(s == null ? '' : s)
      .normalize('NFC')
      .toLowerCase()
      .replace(/[\s.,·・'"`‘’“”()[\]{}<>《》『』「」\-_~!?:;/]/g, '');
  }
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }
  // 정답 판정: ok(정답) / near(한 글자 차이 → 오타 의심)
  function matchAny(input, answers) {
    const n = norm(input);
    if (!n) return { ok: false, near: false };
    let near = false;
    for (const a of answers) {
      const na = norm(a);
      if (na === n) return { ok: true, near: false };
      if (na.length >= 3 && Math.abs(na.length - n.length) <= 1 && lev(na, n) <= 1) near = true;
    }
    return { ok: false, near };
  }
  function relTime(ms) {
    if (!ms) return '-';
    const s = Math.floor((Date.now() - ms) / 1000);
    if (s < 60) return '방금';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    return Math.floor(s / 86400) + '일 전';
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }
  let modalLocked = false; // 닉네임을 정하기 전에는 모달을 닫을 수 없음
  function openModal(html, onMount, opts) {
    modalLocked = !!(opts && opts.locked);
    $('#modal').classList.toggle('locked', modalLocked);
    $('#modalBody').innerHTML = html;
    $('#modal').hidden = false;
    if (onMount) onMount($('#modalBody'));
  }
  function closeModal(force) {
    if (modalLocked && force !== true) return;
    modalLocked = false;
    $('#modal').classList.remove('locked');
    $('#modal').hidden = true;
    $('#modalBody').innerHTML = '';
  }
  $('#modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#modal').hidden) closeModal();
  });

  // ---------------------------------------------------------------- 기록
  function prog(qid) { return state.progress[qid]; }
  function isPending(qid) { const p = prog(qid); return !!(p && p.w > 0 && !p.m && !p.x); }
  function wrongPendingIds() { return QUESTIONS.filter((q) => isPending(q.id)).map((q) => q.id); }

  function stats() {
    let solved = 0, attempts = 0, correct = 0, mastered = 0, pending = 0;
    QUESTIONS.forEach((q) => {
      const p = prog(q.id);
      if (!p) return;
      solved++;
      attempts += p.a;
      correct += p.c;
      if (p.m) mastered++;
      if (p.w > 0 && !p.m && !p.x) pending++;
    });
    return {
      total: QUESTIONS.length, solved, attempts, correct, mastered, pending,
      acc: attempts ? Math.round((correct / attempts) * 100) : 0,
      lifeA: state.life.a, lifeC: state.life.c,
      lifeAcc: state.life.a ? Math.round((state.life.c / state.life.a) * 100) : 0,
    };
  }

  // 마스터에 필요한 연속 정답 수: 항상 2번
  function needStreak() { return 2; }

  function record(qid, ok) {
    const p = state.progress[qid] || (state.progress[qid] = { a: 0, c: 0, w: 0, s: 0, m: false, t: 0 });
    p.a++;
    p.t = Date.now();
    state.life.a++;
    if (ok) state.life.c++;
    else state.life.w[qid] = (state.life.w[qid] || 0) + 1;
    if (ok) {
      p.c++;
      p.s++;
      if (p.s >= needStreak(p)) p.m = true;
    } else {
      p.w++;
      p.x = false; // 다시 틀리면 오답노트로 돌아옴
      p.s = 0;
      p.m = false;
    }
    save();
    scheduleSync();
    updateChrome();
  }

  // ---------------------------------------------------------------- 랭킹 동기화
  async function post(body) {
    const r = await fetch(SHEET_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // 사전 요청(preflight) 없이 보내기 위해
      body: JSON.stringify(body),
    });
    return r.json();
  }
  let syncTimer;
  function scheduleSync() {
    if (!SHEET_URL || !state.settings.nick) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncNow, 2500);
  }
  async function syncNow() {
    if (!SHEET_URL || !state.settings.nick) return;
    const st = stats();
    const wrong = {};
    QUESTIONS.forEach((q) => { const n = state.life.w[q.id]; if (n) wrong[q.id] = n; });
    try {
      await post({
        action: 'sync',
        uid: state.settings.uid,
        nick: state.settings.nick,
        solved: st.solved, attempts: st.lifeA, correct: st.lifeC,
        mastered: st.mastered, total: st.total, wrong,
      });
      // 연결 전에 쌓인 신고 보내기
      while (state.reports.length) {
        await post(Object.assign({ action: 'report' }, state.reports[0]));
        state.reports.shift();
        save();
      }
    } catch (e) { /* 다음 기회에 다시 시도 */ }
  }

  // ---------------------------------------------------------------- 사이드바
  function currentTheme() { return document.documentElement.getAttribute('data-theme') || 'light'; }
  function updateChrome() {
    $('#themeLabel').textContent = currentTheme() === 'dark' ? '라이트 모드' : '다크 모드';
    $('#nickLabel').textContent = state.settings.nick || '닉네임 설정';
    const n = wrongPendingIds().length;
    const b = $('#wrongBadge');
    b.hidden = !n;
    b.textContent = n;
    const st = stats();
    $('#sideCount').textContent = `${st.mastered} / ${st.total}`;
    $('#sideBar').style.width = (st.total ? Math.round((st.mastered / st.total) * 100) : 0) + '%';
    $('#sideSub').textContent = st.lifeA ? `누적 ${st.lifeA}번 풀이 · 오답 대기 ${st.pending}문제` : '아직 푼 문제가 없어요';
  }
  $('#brandMark').innerHTML = LOGO;
  $('#themeBtn').addEventListener('click', () => {
    const t = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    state.settings.theme = t;
    save();
    updateChrome();
  });
  $('#nickBtn').addEventListener('click', openSettings);

  function openSettings() {
    openModal(`
      <h2>내 설정</h2>
      <p>랭킹에 보일 닉네임이에요. 친구들이 알아볼 수 있게 정해주세요.</p>
      <input class="field" id="nickInput" maxlength="12" placeholder="닉네임 (최대 12자)" value="${esc(state.settings.nick)}">
      <div class="modal-actions">
        <button class="btn btn-ghost" data-close>취소</button>
        <button class="btn btn-primary" id="nickSave">저장</button>
      </div>
      <div class="danger-zone">
        <div class="fb-label">기록 관리</div>
        <p style="font-size:14px">푼 문제, 오답 대기, 마스터를 골라서 초기화하고 다시 풀 수 있어요.</p>
        <button class="btn btn-ghost btn-sm" id="resetBtn">${icon('repeat', 'icon-sm')} 기록 초기화하기</button>
      </div>
    `, (root) => {
      const input = $('#nickInput', root);
      input.focus();
      input.select();
      const saveNick = () => {
        const v = input.value.trim().slice(0, 12);
        if (!v) { toast('닉네임을 입력해 주세요'); return; }
        state.settings.nick = v;
        save();
        closeModal();
        updateChrome();
        toast('닉네임을 저장했어요');
        syncNow();
        if (location.hash.startsWith('#/ranking')) route();
      };
      $('#nickSave', root).addEventListener('click', saveNick);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) saveNick();
      });
      $('#resetBtn', root).addEventListener('click', openReset);
    });
  }

  // 처음 들어오면 닉네임부터 (닫기 불가)
  function askNick() {
    openModal(`
      <div class="nick-hero">${LOGO}</div>
      <h2>환영해요! 닉네임을 정해주세요</h2>
      <p>랭킹과 기록에 이 이름으로 보여요. 친구들이 알아볼 수 있게 정해주세요.</p>
      <div style="display:flex;gap:8px">
        <input class="field" id="nickNew" maxlength="12" placeholder="닉네임 (최대 12자)" autocomplete="off">
        <button class="btn btn-accent" id="nickNewBtn">시작하기</button>
      </div>
      <p class="nick-note">나중에 사이드바 아래 닉네임을 눌러 바꿀 수 있어요.</p>
    `, (root) => {
      const input = $('#nickNew', root);
      setTimeout(() => input.focus(), 30);
      const done = () => {
        const v = input.value.trim().slice(0, 12);
        if (!v) { toast('닉네임을 입력해 주세요'); input.focus(); return; }
        state.settings.nick = v;
        save();
        closeModal(true);
        updateChrome();
        toast(`반가워요, ${v}님!`);
        syncNow();
        route();
      };
      $('#nickNewBtn', root).addEventListener('click', done);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) done();
      });
    }, { locked: true });
  }

  // ---------------------------------------------------------------- 기록 초기화
  const RESETS = {
    solved: {
      title: '푼 문제 초기화',
      desc: '모든 문제를 안 푼 상태로 되돌려요. 오답 대기와 마스터도 같이 비워져요.',
      icon: 'chart', tint: 't-sky',
      count: (st) => st.solved,
      run: () => { state.progress = {}; },
    },
    pending: {
      title: '오답 대기 초기화',
      desc: '오답노트를 비워요. 문제는 푼 문제로 남아요.',
      icon: 'repeat', tint: 't-rose',
      count: (st) => st.pending,
      run: () => {
        Object.keys(state.progress).forEach((id) => {
          const p = state.progress[id];
          if (p.w > 0 && !p.m) { p.w = 0; p.s = 0; }
        });
      },
    },
    mastered: {
      title: '마스터 초기화',
      desc: '마스터 표시를 지워서 다시 2번 연속 맞혀야 해요. 틀린 적 있는 문제는 오답 대기로 돌아가요.',
      icon: 'star', tint: 't-amber',
      count: (st) => st.mastered,
      run: () => {
        Object.keys(state.progress).forEach((id) => {
          const p = state.progress[id];
          if (p.m) { p.m = false; p.s = 0; }
        });
      },
    },
  };
  function openReset() {
    const st = stats();
    openModal(`
      <h2>기록 초기화</h2>
      <p>초기화한 문제는 다시 풀 수 있게 돌아가요. 누적 풀이 수(${st.lifeA}번)와 랭킹 기록은 그대로 남아요.</p>
      <div class="reset-list">
        ${Object.keys(RESETS).map((k) => {
          const r = RESETS[k];
          const n = r.count(st);
          return `<div class="reset-row">
            <span class="ico-box ${r.tint}">${icon(r.icon)}</span>
            <div class="reset-text"><b>${r.title}</b><span>${r.desc}</span></div>
            <button class="btn btn-ghost btn-sm" data-reset="${k}" ${n ? '' : 'disabled'}>${n}문제 초기화</button>
          </div>`;
        }).join('')}
      </div>
    `, (root) => {
      $$('[data-reset]', root).forEach((b) => b.addEventListener('click', () => {
        const r = RESETS[b.dataset.reset];
        const n = r.count(stats());
        if (!window.confirm(`${r.title}: ${n}문제를 초기화할까요? 되돌릴 수 없어요.`)) return;
        r.run();
        state.session = null; // 풀던 세트는 기록이 바뀌었으니 버림
        save();
        closeModal();
        updateChrome();
        syncNow();
        route();
        toast(`${r.title} 완료 · ${n}문제를 다시 풀 수 있어요`);
      }));
    });
  }

  // ---------------------------------------------------------------- 라우터
  let cleanup = null;
  const ROUTES = {
    '': renderHome,
    concepts: renderConcepts,
    practice: renderPractice,
    quiz: renderQuiz,
    wrong: renderWrong,
    ranking: renderRanking,
    cram: renderCram,
  };
  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    cur = null;
    const h = location.hash.replace(/^#\/?/, '');
    const parts = h.split('/');
    const name = ROUTES[parts[0]] ? parts[0] : '';
    const param = decodeURIComponent(parts.slice(1).join('/'));
    $$('.nav a').forEach((a) => {
      a.classList.toggle('active', a.dataset.route === (name === 'quiz' ? 'practice' : name));
    });
    closeModal();
    window.scrollTo(0, 0);
    ROUTES[name](param);
    updateChrome();
  }
  function go(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }
  window.addEventListener('hashchange', route);

  // 공통 클릭 동작
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'start') {
      startSession(el.dataset.mode, {
        week: el.dataset.week ? Number(el.dataset.week) : undefined,
        concept: el.dataset.concept,
        type: el.dataset.type,
        ids: el.dataset.ids ? el.dataset.ids.split(',') : undefined,
        label: el.dataset.label,
      });
    } else if (act === 'go') {
      go(el.dataset.to);
    } else if (act === 'concept') {
      showConceptModal(el.dataset.id);
    } else if (act === 'report') {
      openReport(el.dataset.id);
    } else if (act === 'exclude') {
      const p = prog(el.dataset.id);
      if (p) { p.x = true; save(); updateChrome(); }
      toast('오답노트에서 뺐어요. 다시 틀리면 돌아와요');
      if (location.hash.startsWith('#/wrong') || location.hash.startsWith('#/cram')) route();
      else { el.disabled = true; el.textContent = '오답노트에서 뺐어요'; }
    } else if (act === 'discard') {
      state.session = null;
      save();
      route();
    }
  });

  // ---------------------------------------------------------------- 공통 조각
  function sampleBanner() {
    if (!IS_SAMPLE) return '';
    return `<div class="banner" style="margin-top:14px">
      ${icon('sparkle')}
      <span><b>샘플 데이터</b>로 보여주는 중이에요. 강의자료가 들어오면 진짜 문제와 개념으로 바뀌어요.</span>
    </div>`;
  }
  function resumeCard() {
    const s = state.session;
    if (!s) return '';
    const left = s.queue.length;
    return `<div class="card resume">
      <span class="resume-dot"></span>
      <div><b>${esc(s.label)}</b> 풀던 중이에요 <span class="qitem-stat">· 남은 문제 ${left}</span></div>
      <button class="btn btn-ghost btn-sm" data-act="discard">버리기</button>
      <button class="btn btn-primary btn-sm" data-act="go" data-to="#/quiz">이어서 풀기 ${icon('arrow', 'icon-sm')}</button>
    </div>`;
  }
  function answerHTML(q) {
    switch (q.type) {
      case 'mc': return esc(q.choices[q.answer]); // 보기 순서를 섞어서 보여주므로 번호는 붙이지 않음
      case 'ox': return q.answer ? 'O' : 'X';
      case 'short': return esc(q.answers[0]) + (q.answers.length > 1
        ? ` <span class="qitem-stat">(인정: ${q.answers.slice(1).map(esc).join(', ')})</span>` : '');
      case 'blank': return filledBlank(q);
      case 'essay': return `<div class="fb-model">${esc(q.model)}</div>`;
      default: return '';
    }
  }
  function filledBlank(q) {
    return esc(q.q).replace(/\{\{(\d+)\}\}/g, (m, n) => {
      const b = q.blanks[Number(n) - 1] || [''];
      return `<u style="text-decoration-color:var(--ok);text-underline-offset:4px">${esc(b[0])}</u>`;
    });
  }

  function conceptCard(c, opts) {
    opts = opts || {};
    const qn = QUESTIONS.filter((q) => q.conceptId === c.id).length;
    return `<article class="card concept" ${opts.modal ? '' : `id="${esc(c.id)}"`}>
      <div class="concept-head">
        <div>
          <h3 class="concept-title">${esc(c.title)}</h3>
          ${c.thinker ? `<div class="concept-thinker">${esc(c.thinker)}</div>` : ''}
        </div>
        ${c.star ? `<span class="chip chip-gold">${icon('star', 'icon-sm')} 시험 포인트</span>` : ''}
      </div>
      ${c.oneLine ? `<div class="c-oneline"><span>한 줄 요약</span>${rich(c.oneLine)}</div>` : ''}
      ${c.easy ? `<div class="c-easy"><div class="c-label">${icon('sparkle', 'icon-sm')} 쉽게 말하면</div><p>${rich(c.easy)}</p></div>` : ''}
      <div class="concept-body">
        ${c.easy ? '<div class="c-label">교재 내용</div>' : ''}
        ${(c.body || []).map((p) => `<p>${rich(p)}</p>`).join('')}
      </div>
      ${c.exps && c.exps.length ? `<div class="c-exps"><div class="c-label">${icon('zap', 'icon-sm')} 사고실험 · 서술형 대비</div>${c.exps.map((x) => `
        <div class="exp">
          <div class="exp-name">${esc(x.name)}</div>
          <div class="exp-story"><b>상황</b>${esc(x.story)}</div>
          <div class="exp-mean"><b>그래서?</b><span class="exp-ans">${esc(x.meaning)}</span></div>
        </div>`).join('')}</div>` : ''}
      ${c.points && c.points.length ? `<div class="c-points"><div class="c-label">${icon('help', 'icon-sm')} 헷갈리지 말기</div><ul class="concept-points">${c.points.map((p) => `<li>${rich(p)}</li>`).join('')}</ul></div>` : ''}
      ${!opts.modal && qn ? `<div class="concept-foot">
        <button class="btn btn-soft btn-sm" data-act="start" data-mode="concept" data-concept="${esc(c.id)}">${icon('pencil', 'icon-sm')} 이 개념 문제 풀기 · ${qn}</button>
      </div>` : ''}
    </article>`;
  }
  function showConceptModal(id) {
    const c = CONCEPTS[id];
    if (!c) return;
    openModal(`
      <p class="eyebrow">${c.week}주차 · ${esc(c.weekTitle)}</p>
      ${conceptCard(c, { modal: true })}
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="go" data-to="#/concepts/${encodeURIComponent(id)}">개념정리에서 보기</button>
        <button class="btn btn-primary" data-close>닫기</button>
      </div>
    `);
  }
  function openReport(qid) {
    const q = QMAP[qid];
    if (!q) return;
    openModal(`
      <h2>문제 신고</h2>
      <p>정답이 틀렸거나 문제가 이상하면 알려주세요. 바로 고칠게요.</p>
      <div class="fb-model" style="margin-bottom:12px;font-size:14px">${esc(plain(q.q))}</div>
      <textarea class="field" id="reportMsg" placeholder="예: 2번 빈칸 정답이 강의자료랑 달라요"></textarea>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-close>취소</button>
        <button class="btn btn-primary" id="reportSend">보내기</button>
      </div>
    `, (root) => {
      $('#reportMsg', root).focus();
      $('#reportSend', root).addEventListener('click', async () => {
        const msg = $('#reportMsg', root).value.trim();
        if (!msg) { toast('내용을 적어주세요'); return; }
        const rep = { nick: state.settings.nick || '익명', qid, question: plain(q.q).slice(0, 200), message: msg.slice(0, 500) };
        closeModal();
        if (SHEET_URL) {
          try { await post(Object.assign({ action: 'report' }, rep)); toast('신고를 보냈어요. 고마워요!'); return; } catch (e) { /* 아래에서 보관 */ }
        }
        state.reports.push(rep);
        save();
        toast(SHEET_URL ? '전송에 실패해서 저장해뒀어요. 다음에 다시 보낼게요' : '신고를 저장했어요. 시트가 연결되면 전송돼요');
      });
    });
  }

  // ---------------------------------------------------------------- 홈
  function renderHome() {
    const st = stats();
    const C = 2 * Math.PI * 46;
    const pct = st.total ? st.mastered / st.total : 0;
    const countType = (types) => QUESTIONS.filter((q) => types.includes(q.type)).length;
    const step = (n, ic, tint, title, desc, attrs, go) => `
      <button class="card step" ${attrs}>
        <span class="step-top"><span class="ico-box ${tint}">${icon(ic)}</span><span class="step-num">STEP ${n}</span></span>
        <span class="step-title">${title}</span>
        <span class="step-desc">${desc}</span>
        <span class="step-go">${go} ${icon('arrow')}</span>
      </button>`;
    const stat = (ic, tint, label, value, hint) => `
      <div class="card stat">
        <span class="ico-box ${tint}">${icon(ic)}</span>
        <div><div class="stat-label">${label}</div><div class="stat-value">${value}</div></div>
        <div class="stat-hint">${hint}</div>
      </div>`;

    view.innerHTML = `
      ${resumeCard()}
      <div class="bento">
        <section class="hero">
          <span class="hero-pill"><i>✦</i> 기말고사 대비 · 하루 완성</span>
          <h1 class="display">삶과 <span>철학</span></h1>
          <p class="hero-sub">개념정리로 훑고, 문제로 확인하고, 틀린 건 맞힐 때까지. 친구들과 같이 끝내는 기말 문제은행.</p>
          <div class="hero-actions">
            ${state.session
              ? `<button class="btn btn-lg btn-white" data-act="go" data-to="#/quiz">${icon('play')} 이어서 풀기</button>`
              : `<button class="btn btn-lg btn-white" data-act="start" data-mode="exam">${icon('play')} 모의고사 시작</button>`}
            <button class="btn btn-lg btn-glass" data-act="go" data-to="#/concepts">${icon('book')} 개념정리</button>
          </div>
        </section>
        <div class="card tile">
          <div class="tile-label">${icon('target')} 마스터 진도</div>
          <div class="mastery" style="margin-top:14px">
            <div class="ring-wrap">
              <svg class="ring" viewBox="0 0 112 112">
                <circle class="ring-bg" cx="56" cy="56" r="46"/>
                <circle class="ring-fg" id="ringFg" cx="56" cy="56" r="46" stroke-dasharray="${C}" stroke-dashoffset="${C}"/>
              </svg>
              <div class="ring-center">${Math.round(pct * 100)}%<small>완료</small></div>
            </div>
            <div>
              <div class="mastery-big">${st.mastered}<small> / ${st.total}</small></div>
              <div class="mastery-hint">2번 연속 맞히면<br>마스터로 쳐요</div>
            </div>
          </div>
        </div>
        <div class="card tile quote-tile">
          <span class="quote-mark">“</span>
          <blockquote class="quote">검토되지 않은 삶은<br>살 가치가 없다.<cite>소크라테스 · 『소크라테스의 변론』</cite></blockquote>
        </div>
      </div>

      <div class="stats">
        ${stat('chart', 't-sky', '푼 문제', `${st.solved}<small>/ ${st.total}</small>`, `누적 ${st.lifeA}번 풀이`)}
        ${stat('check', 't-green', '정답률', `${st.acc}<small>%</small>`, `${st.correct} / ${st.attempts}`)}
        ${stat('repeat', 't-rose', '오답 대기', `${st.pending}<small>문제</small>`, '2번 연속 맞혀야 빠져요')}
      </div>
      ${sampleBanner()}

      <h2 class="section-title">오늘의 공부 순서 <small>위에서부터 차례대로</small></h2>
      <div class="steps">
        ${step(1, 'book', 't-green', '개념정리 읽기', '가리기 모드를 켜고 핵심 용어를 떠올리며 한 바퀴', 'data-act="go" data-to="#/concepts"', '읽으러 가기')}
        ${step(2, 'zap', 't-amber', '워밍업', `퀴즈 원문 객관식 ${countType(['mc', 'ox', 'short'])}문제로 개념 다지기`, 'data-act="start" data-mode="warmup"', '시작하기')}
        ${step(3, 'pencil', 't-violet', '실전 모의고사', '실제 시험처럼 빈칸 20 + 서술형 5. 여러 판 돌리기', 'data-act="start" data-mode="exam"', '시작하기')}
        ${step(4, 'repeat', 't-rose', '오답 반복', st.pending ? `틀린 ${st.pending}문제를 2번 연속 맞힐 때까지` : '틀린 문제가 생기면 여기서 반복해요', 'data-act="start" data-mode="wrong"', '시작하기')}
      </div>
    `;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const r = $('#ringFg');
      if (r) r.style.strokeDashoffset = C * (1 - pct);
    }));
  }

  // ---------------------------------------------------------------- 개념정리
  function renderConcepts(param) {
    const s = state.settings;
    const topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'to-top';
    topBtn.setAttribute('aria-label', '맨 위로');
    topBtn.title = '맨 위로 (T)';
    topBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';
    document.body.appendChild(topBtn);
    const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    const onScroll = () => topBtn.classList.toggle('show', window.scrollY > 400);
    const onKey = (e) => {
      if ((e.key === 't' || e.key === 'T' || e.key === 'ㅅ') && !e.ctrlKey && !e.metaKey && !e.altKey
        && !/^(INPUT|TEXTAREA)$/.test((e.target.tagName || '')) && $('#modal').hidden) toTop();
    };
    topBtn.addEventListener('click', toTop);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('keydown', onKey);
    cleanup = () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('keydown', onKey);
      topBtn.remove();
    };
    if (param && CONCEPTS[param] && s.starOnly && !CONCEPTS[param].star) {
      s.starOnly = false;
      save();
    }
    view.innerHTML = `
      <div class="page-head">
        <p class="eyebrow">Concepts</p>
        <h1 class="page-title">개념정리</h1>
        <p class="page-sub">가리기 모드를 켜면 핵심 용어가 가려져요. 눌러서 하나씩 확인하세요.</p>
      </div>
      <div class="toolbar">
        <label class="search">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
          <input id="cSearch" placeholder="개념, 사상가, 키워드 검색" autocomplete="off">
        </label>
        <button class="toggle ${s.hide ? 'on' : ''}" id="hideT" type="button"><span class="switch"></span>가리기 모드</button>
        <button class="toggle ${s.starOnly ? 'on' : ''}" id="starT" type="button"><span class="switch"></span>시험 포인트만</button>
        <button class="btn btn-ghost btn-sm" id="revealAll" type="button" ${s.hide ? '' : 'hidden'}>모두 보이기</button>
      </div>
      <div class="concepts-layout">
        <div id="cList" class="${s.hide ? 'hide-mode' : ''}"></div>
        <nav class="toc">
          <div class="toc-title">목차</div>
          ${(CB.weeks || []).map((w) => `<a href="javascript:void 0" data-scroll="week-${w.week}">${w.week}주차<span>${esc(w.title)}</span></a>`).join('')}
        </nav>
      </div>
    `;

    const list = $('#cList');
    const draw = () => {
      const qn = norm($('#cSearch').value);
      const html = (CB.weeks || []).map((w) => {
        const cs = (w.concepts || []).filter((c) => {
          if (s.starOnly && !c.star) return false;
          if (!qn) return true;
          return norm([c.title, c.thinker, c.oneLine, c.easy, (c.body || []).join(' '), (c.points || []).join(' '), (c.exps || []).map((x) => x.name + ' ' + x.story + ' ' + x.meaning).join(' ')].join(' ')).includes(qn);
        });
        const tables = qn ? [] : (w.tables || []);
        if (!cs.length && !tables.length) return '';
        return `<section class="week" id="week-${w.week}">
          <div class="week-head"><span class="week-num">Week ${w.week}</span><h2 class="week-title">${esc(w.title)}</h2></div>
          ${w.summary ? `<p class="week-summary">${rich(w.summary)}</p>` : ''}
          ${cs.map((c) => conceptCard(CONCEPTS[c.id])).join('')}
          ${tables.map((t) => `<div class="card compare">
            <div class="compare-title">${icon('table', 'icon-sm')} ${esc(t.title)}</div>
            <table>
              <thead><tr>${t.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
              <tbody>${t.rows.map((r) => `<tr>${r.map((cell, i) => (i === 0 ? `<th>${rich(cell)}</th>` : `<td>${rich(cell)}</td>`)).join('')}</tr>`).join('')}</tbody>
            </table>
          </div>`).join('')}
        </section>`;
      }).join('');
      list.innerHTML = html || '<div class="empty"><div class="empty-title">찾는 개념이 없어요</div>다른 단어로 검색해 보세요</div>';
    };
    draw();

    $('#cSearch').addEventListener('input', draw);
    $('#hideT').addEventListener('click', (e) => {
      s.hide = !s.hide;
      save();
      e.currentTarget.classList.toggle('on', s.hide);
      list.classList.toggle('hide-mode', s.hide);
      $('#revealAll').hidden = !s.hide;
      $$('.term.revealed, .exp-ans.revealed', list).forEach((t) => t.classList.remove('revealed'));
    });
    $('#starT').addEventListener('click', (e) => {
      s.starOnly = !s.starOnly;
      save();
      e.currentTarget.classList.toggle('on', s.starOnly);
      draw();
    });
    $('#revealAll').addEventListener('click', () => {
      const terms = $$('.term, .exp-ans', list);
      const allShown = terms.every((t) => t.classList.contains('revealed'));
      terms.forEach((t) => t.classList.toggle('revealed', !allShown));
      $('#revealAll').textContent = allShown ? '모두 보이기' : '다시 가리기';
    });
    const toggleTerm = (t) => { if (list.classList.contains('hide-mode')) t.classList.toggle('revealed'); };
    list.addEventListener('click', (e) => { const t = e.target.closest('.term, .exp-ans'); if (t) toggleTerm(t); });
    list.addEventListener('keydown', (e) => {
      const t = e.target.closest('.term');
      if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleTerm(t); }
    });
    $$('.toc a').forEach((a) => a.addEventListener('click', () => {
      const el = document.getElementById(a.dataset.scroll);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));

    if (param && CONCEPTS[param]) {
      const el = document.getElementById(param);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('flash');
          setTimeout(() => el.classList.remove('flash'), 1800);
        }, 60);
      }
    }
  }

  // ---------------------------------------------------------------- 문제 풀기: 모드 선택
  function renderPractice() {
    const count = (fn) => QUESTIONS.filter(fn).length;
    const pendingIds = wrongPendingIds();
    const pending = pendingIds.filter((id) => QMAP[id].type !== 'essay').length;
    const pendingEssay = pendingIds.length - pending;
    const unseen = count((q) => !prog(q.id));
    const mode = (m, ic, tint, stepLbl, title, desc, n, extra) => `
      <button class="card mode ${extra || ''}" data-act="start" data-mode="${m}">
        <span class="mode-head"><span class="ico-box ${tint}">${icon(ic)}</span><span class="mode-step">${stepLbl}</span></span>
        <span class="mode-title">${title}</span>
        <span class="mode-desc">${desc}</span>
        <span class="mode-foot"><span class="mode-count"><b>${n}</b> 문제</span><span class="mode-go">시작 ${icon('arrow')}</span></span>
      </button>`;
    // 유형 하나만 전부 모아 풀기 (문제 수 설정과 상관없이 해당 유형 전부)
    const typeCard = (t, ic, tint, title, desc) => `
      <button class="card mode compact" data-act="start" data-mode="type" data-type="${t}">
        <span class="ico-box ${tint}">${icon(ic)}</span>
        <span><span class="mode-title" style="display:block">${title}</span><span class="mode-desc">${desc}</span></span>
        <span class="mode-count"><b>${count((q) => q.type === t)}</b> 문제</span>
      </button>`;
    const compact = (m, ic, tint, title, desc, n) => `
      <button class="card mode compact" data-act="start" data-mode="${m}">
        <span class="ico-box ${tint}">${icon(ic)}</span>
        <span><span class="mode-title" style="display:block">${title}</span><span class="mode-desc">${desc}</span></span>
        <span class="mode-count"><b>${n}</b> 문제</span>
      </button>`;
    const TYPE_SHORT = { mc: '객', ox: 'OX', short: '단', blank: '빈', essay: '서' };

    view.innerHTML = `
      <div class="page-head">
        <p class="eyebrow">Practice</p>
        <h1 class="page-title">문제 풀기</h1>
        <p class="page-sub">모드를 골라 시작하세요. 풀던 문제와 기록은 자동 저장돼요.</p>
      </div>
      ${resumeCard()}
      <div class="option-row">
        <span class="option-label">한 번에 풀 문제 수</span>
        <div class="seg" id="limitSeg">
          ${[20, 50, 0].map((n) => `<button type="button" data-n="${n}" class="${state.settings.limit === n ? 'on' : ''}">${n ? n + '문제' : '전부'}</button>`).join('')}
        </div>
        <span class="qitem-stat" style="margin-left:auto">문제은행 전체 ${QUESTIONS.length}문제 · 푼 문제 ${count((q) => !!prog(q.id))}</span>
        <button class="btn btn-ghost btn-sm" id="resetOpen" type="button">${icon('repeat', 'icon-sm')} 기록 초기화</button>
      </div>
      <div class="modes">
        ${mode('warmup', 'zap', 't-amber', 'STEP 1', '워밍업', '퀴즈 원문 객관식으로 개념 다지기', count((q) => ['mc', 'ox', 'short'].includes(q.type)))}
        ${mode('exam', 'pencil', 't-violet', 'STEP 2 · 추천', '실전 모의고사', '빈칸 20 + 서술형 5 · 안 푼 문제부터 나와요', 25, 'featured')}
        ${mode('wrong', 'repeat', 't-rose', 'STEP 3', '오답 반복', '빈칸·객관식 오답을 2번 연속 맞힐 때까지 (서술형은 따로)', pending)}
      </div>
      <div class="modes-sub">
        ${compact('top-wrong', 'target', 't-rose', '많이 틀린 문제 TOP 10', '내가 가장 많이 틀린 10문제', topWrongIds(10).length)}
        ${compact('essay-top', 'star', 't-amber', '서술형 핵심 10', '가장 나올 만한 사고실험 10개 주제', ESSAY_TOP.filter((id) => QMAP[id]).length)}
        ${typeCard('essay', 'pencil', 't-rose', '서술형만 모아 풀기', '사고실험이 의미하는 것 쓰기')}
        ${compact('wrong-essay', 'repeat', 't-rose', '서술형 오답 반복', '틀리거나 애매했던 서술형만', pendingEssay)}
        ${typeCard('mc', 'check', 't-amber', '객관식만 모아 풀기', '퀴즈 원문 객관식')}
        ${typeCard('blank', 'target', 't-violet', '빈칸만 모아 풀기', '시험과 같은 괄호 넣기')}
        ${compact('all', 'shuffle', 't-sky', '전체 섞기', '모든 유형을 무작위로', QUESTIONS.length)}
        ${compact('unseen', 'sparkle', 't-green', '안 푼 문제', '아직 한 번도 안 푼 문제만', unseen)}
      </div>

      <h2 class="section-title">주차별로 풀기</h2>
      <div class="week-chips">
        ${WEEKS.map((w) => `<button class="card week-chip" data-act="start" data-mode="week" data-week="${w}">
          <span class="wk">${w}</span><div><b>${w}주차</b><span>${esc(WEEK_TITLE[w] || '')} · ${count((q) => q.week === w)}문제</span></div>
        </button>`).join('')}
      </div>

      <h2 class="section-title">유형별로 풀기</h2>
      <div class="week-chips">
        ${Object.keys(TYPE_LABEL).filter((t) => count((q) => q.type === t)).map((t) => `
          <button class="card week-chip" data-act="start" data-mode="type" data-type="${t}">
            <span class="wk" style="font-size:12px">${TYPE_SHORT[t]}</span><div><b>${TYPE_LABEL[t]}</b><span>${count((q) => q.type === t)}문제</span></div>
          </button>`).join('')}
      </div>
    `;
    $('#resetOpen').addEventListener('click', openReset);
    $$('#limitSeg button').forEach((b) => b.addEventListener('click', () => {
      state.settings.limit = Number(b.dataset.n);
      save();
      $$('#limitSeg button').forEach((x) => x.classList.toggle('on', x === b));
    }));
  }

  // 시험에 나올 가능성이 가장 높은 서술형 (퀴즈에 나왔고 강의에서 강조): 10개 주제
  const ESSAY_TOP = ['e-veil', 'e-idol', 'e-drowning', 'e-chickengame', 'e-bat', 'e-mary', 'e-chinese', 'e-zombie', 'e-inverted', 'e-vat', 'e-clock-stopped', 'e-watch'];

  // 내가 가장 많이 틀린 문제 (틀린 횟수 많은 순, 같으면 최근 순). 오답노트에서 제외한 문제는 뺌
  function topWrongIds(n) {
    return QUESTIONS.filter((q) => { const p = prog(q.id); return p && p.w > 0 && !p.x; })
      .sort((a, b) => (prog(b.id).w - prog(a.id).w) || (prog(b.id).t - prog(a.id).t))
      .slice(0, n).map((q) => q.id);
  }

  function startSession(mode, opts) {
    opts = opts || {};
    let ids = [];
    let label = '';
    let repeat = false;
    let limited = false;
    let ordered = false;
    const pick = (fn) => QUESTIONS.filter(fn).map((q) => q.id);
    // 우선순위: 안 푼 문제(무작위) → 아직 마스터 못 한 문제(오래전에 푼 순) → 마스터한 문제(오래전에 푼 순)
    const byPriority = (list) => {
      const key = (id) => { const p = prog(id); return p ? [p.m ? 2 : 1, p.t || 0] : [0, 0]; };
      return shuffle(list).sort((a, b) => { const A = key(a), B = key(b); return A[0] - B[0] || A[1] - B[1]; });
    };
    switch (mode) {
      case 'all': ids = pick(() => true); label = '전체 섞기'; limited = true; break;
      case 'warmup': ids = pick((q) => ['mc', 'ox', 'short'].includes(q.type)); label = '워밍업'; limited = true; break;
      case 'exam': // 실제 시험 구성: 빈칸 20 + 서술형 5 (빈칸 먼저, 서술형 나중)
        ids = shuffle(byPriority(pick((q) => q.type === 'blank')).slice(0, 20))
          .concat(shuffle(byPriority(pick((q) => q.type === 'essay')).slice(0, 5)));
        label = '실전 모의고사'; ordered = true; break;
      case 'essay': ids = pick((q) => q.type === 'essay'); label = '서술형 집중'; limited = true; break;
      case 'unseen': ids = pick((q) => !prog(q.id)); label = '안 푼 문제'; limited = true; break;
      case 'week': ids = pick((q) => q.week === opts.week); label = `${opts.week}주차`; break;
      case 'type': ids = pick((q) => q.type === opts.type); label = (TYPE_LABEL[opts.type] || '유형별') + '만 모아 풀기'; break;
      case 'concept': ids = pick((q) => q.conceptId === opts.concept); label = (CONCEPTS[opts.concept] || {}).title || '개념별'; break;
      case 'wrong': ids = wrongPendingIds().filter((id) => QMAP[id].type !== 'essay'); label = '오답 반복 (빈칸·객관식)'; repeat = true; break;
      case 'top-wrong': ids = topWrongIds(10); label = '많이 틀린 문제 TOP 10'; ordered = true; break;
      case 'essay-top': ids = ESSAY_TOP.filter((id) => QMAP[id]); label = '서술형 핵심 10'; break;
      case 'wrong-essay': ids = wrongPendingIds().filter((id) => QMAP[id].type === 'essay'); label = '서술형 오답 반복'; repeat = true; break;
      case 'custom': ids = (opts.ids || []).filter((id) => QMAP[id]); label = opts.label || '선택한 문제'; repeat = true; break;
      default: return;
    }
    if (!ids.length) {
      toast(mode === 'top-wrong' ? '아직 틀린 문제가 없어요' : mode === 'wrong' ? '빈칸·객관식 오답이 없어요 👏' : mode === 'wrong-essay' ? '서술형 오답이 없어요 👏' : '풀 문제가 없어요');
      return;
    }
    if (!ordered) ids = shuffle(ids);
    if (limited && state.settings.limit > 0) ids = ids.slice(0, state.settings.limit);
    state.session = { mode, label, repeat, queue: ids, total: ids.length, results: [], answered: null, started: Date.now() };
    save();
    closeModal();
    go('#/quiz');
  }

  // ---------------------------------------------------------------- 퀴즈
  let cur = null; // 지금 화면의 문제 { qid, phase: 'answer' | 'feedback' | 'self', deferred }

  function renderQuiz() {
    const s = state.session;
    if (!s) { go('#/practice'); return; }
    if (s.answered && s.queue[0] === s.answered) { advance(); return; } // 답한 뒤 새로고침한 경우
    if (!s.queue.length) { renderSummary(); return; }
    const q = QMAP[s.queue[0]];
    if (!q) { s.queue.shift(); save(); renderQuiz(); return; }

    cur = { qid: q.id, phase: 'answer', deferred: false };
    const done = s.total - s.queue.length;
    const looping = s.repeat || (s.missed && s.missed.length);
    const pct = Math.max(0, Math.min(1, done / s.total));
    const countText = looping
      ? `남은 문제 ${s.queue.length} · 푼 횟수 ${s.results.length}`
      : `${done + 1} / ${s.total}`;
    const concept = CONCEPTS[q.conceptId];

    let body = '';
    let hints = '';
    if (q.type === 'mc') {
      const order = shuffle(q.choices.map((_, i) => i));
      body = `<p class="qtext">${rich(q.q)}</p>
        <div class="choices">${order.map((i, pos) => `
          <button class="choice" data-i="${i}"><span class="num">${pos + 1}</span><span>${esc(q.choices[i])}</span></button>`).join('')}
        </div>`;
      hints = `<kbd>1</kbd>~<kbd>${q.choices.length}</kbd> 보기 선택`;
    } else if (q.type === 'ox') {
      body = `<p class="qtext">${rich(q.q)}</p>
        <div class="ox"><button class="o" data-v="1" aria-label="O"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg></button><button class="x" data-v="0" aria-label="X"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`;
      hints = '<kbd>O</kbd> <kbd>X</kbd> 키로 선택';
    } else if (q.type === 'short') {
      body = `<p class="qtext">${rich(q.q)}</p>
        <input class="answer-input" id="ans" placeholder="정답을 입력하세요" autocomplete="off" spellcheck="false">
        <div class="qactions"><span class="hint">띄어쓰기는 상관없어요</span><button class="btn btn-accent" id="submitBtn">제출하기</button></div>`;
      hints = '<kbd>Enter</kbd> 제출';
    } else if (q.type === 'blank') {
      const text = esc(q.q).replace(/\{\{(\d+)\}\}/g, (m, n) =>
        `<input class="blank-input" data-b="${Number(n) - 1}" autocomplete="off" spellcheck="false" aria-label="빈칸 ${n}">`);
      body = `<p class="qtext blank-text">${text}</p>
        <div class="qactions"><span class="hint">빈칸 ${q.blanks.length}개 · 띄어쓰기는 상관없어요</span><button class="btn btn-accent" id="submitBtn">제출하기</button></div>`;
      hints = '<kbd>Enter</kbd> 다음 빈칸 / 제출';
    } else if (q.type === 'essay') {
      body = `${q.story ? `<div class="q-story"><span class="q-story-name">${esc(q.storyName || '상황')}</span>${esc(q.story)}</div>` : ''}<p class="qtext">${rich(q.q)}</p>
        <textarea class="answer-input" id="ans" placeholder="시험지에 쓰듯이 답을 적어보세요. 다 쓰면 모범답안과 비교해요."></textarea>
        <div class="qactions"><span class="hint">핵심 키워드가 들어갔는지 자동으로 체크해요</span><button class="btn btn-accent" id="submitBtn">제출하기</button></div>`;
      hints = '<kbd>Ctrl</kbd>+<kbd>Enter</kbd> 제출';
    }
    // 사고실험을 번호로만 언급하는 문제에는 사고실험 내용을 위에 보여 줌
    if (q.story && q.type !== 'essay') body = `<div class="q-story"><span class="q-story-name">${esc(q.storyName || '사고실험 내용')}</span>${esc(q.story)}</div>` + body;

    view.innerHTML = `
      <div class="quiz">
        <div class="quiz-top">
          <span class="quiz-mode">${esc(s.label)}</span>
          <span class="quiz-count">${countText}</span>
          <button class="btn btn-ghost btn-sm" id="quitBtn">그만하기</button>
        </div>
        <div class="progress"><div style="width:${Math.round(pct * 100)}%"></div></div>
        <div class="card qcard">
          <div class="qmeta">
            <span class="chip chip-accent">${TYPE_LABEL[q.type]}</span>
            <span class="chip">${q.week}주차</span>
            ${prog(q.id) && prog(q.id).w ? `<span class="chip chip-bad">전에 ${prog(q.id).w}번 틀림</span>` : ''}
          </div>
          ${body}
          <div id="fb"></div>
        </div>
        <div class="shortcuts" id="shortcuts">${hints}</div>
      </div>
    `;

    $('#quitBtn').addEventListener('click', () => {
      toast('풀던 곳을 저장했어요. 홈에서 이어서 풀 수 있어요');
      go('#/');
    });

    if (q.type === 'mc') {
      $$('.choice').forEach((b) => b.addEventListener('click', () => gradeMC(q, Number(b.dataset.i))));
    } else if (q.type === 'ox') {
      $$('.ox button').forEach((b) => b.addEventListener('click', () => gradeOX(q, b.dataset.v === '1', b)));
    } else if (q.type === 'short') {
      const input = $('#ans');
      input.focus();
      input.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
        e.preventDefault();
        e.stopPropagation();
        gradeShort(q);
      });
      $('#submitBtn').addEventListener('click', () => gradeShort(q));
    } else if (q.type === 'blank') {
      const inputs = $$('.blank-input');
      inputs.forEach((inp) => {
        // 정답 길이에 맞춰 칸 너비를 대략 맞춤
        const longest = Math.max.apply(null, q.blanks[Number(inp.dataset.b)].map((a) => a.length));
        inp.style.width = Math.min(14, Math.max(5, longest + 2)) + 'em';
      });
      if (inputs[0]) inputs[0].focus();
      inputs.forEach((inp, i) => inp.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
        e.preventDefault();
        e.stopPropagation();
        const nextEmpty = inputs.slice(i + 1).find((x) => !x.value.trim());
        if (nextEmpty) nextEmpty.focus();
        else gradeBlank(q);
      }));
      $('#submitBtn').addEventListener('click', () => gradeBlank(q));
    } else if (q.type === 'essay') {
      const ta = $('#ans');
      ta.focus();
      ta.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          e.stopPropagation();
          gradeEssay(q);
        }
      });
      $('#submitBtn').addEventListener('click', () => gradeEssay(q));
    }
  }

  // 퀴즈 단축키
  document.addEventListener('keydown', (e) => {
    if (!cur || !location.hash.startsWith('#/quiz') || !$('#modal').hidden) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea';
    const q = QMAP[cur.qid];
    if (cur.phase === 'answer' && !typing) {
      if (q.type === 'mc' && /^[1-9]$/.test(e.key)) {
        const btn = $$('.choice')[Number(e.key) - 1];
        if (btn) { e.preventDefault(); btn.click(); }
      } else if (q.type === 'ox') {
        const k = e.key.toLowerCase();
        if (k === 'o' || k === 'ㅐ' || k === '1') { e.preventDefault(); $('.ox .o').click(); }
        if (k === 'x' || k === 'ㅌ' || k === '2') { e.preventDefault(); $('.ox .x').click(); }
      }
    } else if (cur.phase === 'feedback' && e.key === 'Enter') {
      e.preventDefault();
      const next = $('#nextBtn');
      if (next) next.click();
    } else if (cur.phase === 'self' && !typing && /^[123]$/.test(e.key)) {
      const btn = $$('.selfgrade button')[Number(e.key) - 1];
      if (btn) { e.preventDefault(); btn.click(); }
    }
  });

  function commit(ok) {
    const s = state.session;
    if (!s || !cur) return;
    record(cur.qid, ok);
    s.results.push({ qid: cur.qid, ok });
    // 모의고사가 아니면, 이번에 틀린 문제는 다시 나오게 표시
    if (!ok && s.mode !== 'exam') {
      s.missed = s.missed || [];
      if (!s.missed.includes(cur.qid)) s.missed.push(cur.qid);
    }
    s.answered = cur.qid;
    save();
  }

  function advance() {
    const s = state.session;
    if (!s) return;
    const qid = s.queue.shift();
    const last = s.results[s.results.length - 1];
    const retry = s.repeat || (s.missed && s.missed.includes(qid));
    if (retry && last && last.qid === qid) {
      const p = prog(qid);
      if (!(p && (p.m || p.x))) {
        s.queue.push(qid); // 맞혔지만 아직 마스터 전이거나 틀림 → 맨 뒤로 보내 다시 나오게
      }
    }
    s.answered = null;
    save();
    window.scrollTo(0, 0);
    renderQuiz();
  }

  const VERDICT = {
    ok: { cls: 'ok', icon: 'check', text: '정답이에요!' },
    bad: { cls: 'bad', icon: 'x', text: '아쉽지만 오답' },
    near: { cls: 'warn', icon: 'help', text: '아깝다! 오타인가요?' },
    self: { cls: 'neutral', icon: 'pencil', text: '모범답안과 비교해 보세요' },
  };


  // 문제 문장 속 표현 → 관련 사고실험 카드
  const EXP_ALIAS = [
    [['겁쟁이 게임', '치킨 게임'], 'x-chickengame'], [['죄수의 딜레마'], 'x-prisoner'], [['공유지의 비극'], 'x-commons'],
    [['동막골'], 'x-dongmak'], [['깨끗한 집', '하숙집', '청소할 의무'], 'x-boarding'], [['무지의 장막'], 'x-veil'],
    [['원탑', '아이돌'], 'x-idol'], [['물에 빠진 아이', '연못'], 'x-drowning'], [['구명보트', '배에 탄 사람'], 'x-lifeboat'],
    [['신장 투석기'], 'x-dialysis'], [['히틀러', '태극기'], 'x-hitler'], [['방앗간'], 'x-mill'], [['이너스페이스'], 'x-innerspace'],
    [['촉촉함', '물 분자'], 'x-water'], [['H₂O'], 'x-h2o'], [['백범'], 'x-kimgu'], [['박쥐'], 'x-bat'], [['흑백방', '메리'], 'x-mary'],
    [['딱정벌레'], 'x-beetle'], [['시계이듯', '시계를 시계'], 'x-clock'], [['튜링 테스트', '모방 게임'], 'x-turing'],
    [['중국어 방'], 'x-chinese'], [['감각질이 없는', '철학적 좀비'], 'x-zombie'], [['감각질이 뒤집힌', '뒤집힌 존재'], 'x-inverted'],
    [['C-신경섬유'], 'x-cfiber'], [['몸(물질) 없는', '물질 없는 정신', '몸 없는 마음'], 'x-demon-mind'],
    [['동굴'], 'x-cave'], [['밀랍'], 'x-wax'], [['꿈의 논증', '꿈에서'], 'x-dream'], [['악마의 가설', '전지전능한 악마', '전지전능한 존재'], 'x-demon'],
    [['통 속의 뇌'], 'x-vat'], [['매트릭스'], 'x-matrix'], [['사고실험 112', '3시 40분'], 'x-clock-stopped'], [['전화 교환실'], 'x-phone'],
    [['아담'], 'x-adam'], [['지각되지 않는'], 'x-room'], [['열등감'], 'x-inferiority'], [['닭대가리'], 'x-chicken'],
    [['믿을 만한 사람', '선결 문제'], 'x-begging'], [['토끼', '오리'], 'x-duckrabbit'], [['엑스선'], 'x-xray'], [['초랑색', '에메랄드'], 'x-grue'],
    [['불로초'], 'x-elixir'], [['완벽한 섬', '완벽한 여성'], 'x-island'], [['설계 논증', '시계와 눈'], 'x-watch'], [['파스칼'], 'x-pascal'],
    [['포악한 개'], 'x-dog'], [['무고한 어린이', '처벌한 결과'], 'x-punish'], [['최초의 원인', '제1 원인', '우주론적 논증'], 'x-firstcause'],
  ];
  let EXP_BY_ID = null;
  function expsFor(q) {
    if (!EXP_BY_ID) {
      EXP_BY_ID = {};
      (CB.weeks || []).forEach((w) => (w.concepts || []).forEach((c) => (c.exps || []).forEach((x) => { EXP_BY_ID[x.id] = x; })));
    }
    const text = [q.q].concat(q.type === 'mc' ? q.choices : []).join(' ');
    const out = [];
    EXP_ALIAS.forEach(([keys, id]) => {
      if (out.length < 3 && EXP_BY_ID[id] && keys.some((k) => text.includes(k)) && !out.includes(EXP_BY_ID[id])) out.push(EXP_BY_ID[id]);
    });
    return out;
  }

  // 문제 해설 블록 (피드백·오답노트 공용)
  function explainHTML(q) {
    const G = window.GLOSSARY || {};
    const c = CONCEPTS[q.conceptId];
    const rows = [];
    const terms = q.type === 'blank' ? q.blanks.map((b) => b[0]) : q.type === 'short' ? [q.answers[0]] : [];
    const defs = terms.filter((t) => G[t]).map((t) => '<li><b>' + esc(t) + '</b> — ' + esc(G[t]) + '</li>');
    if (defs.length) rows.push(['정답 뜻', '<ul class="ex-list">' + defs.join('') + '</ul>']);
    if (q.type === 'essay') {
      const notes = (window.ESSAY_NOTES || {})[q.id];
      if (notes) {
        rows.push(['단계별 해설', '<ol class="ex-steps">' + notes.map((n) => {
          const i = n.indexOf(':');
          return '<li>' + (i > 0 && i < 8 ? '<b>' + esc(n.slice(0, i)) + '</b>' + esc(n.slice(i)) : esc(n)) + '</li>';
        }).join('') + '</ol>']);
      }
      const kws = (q.keywords || []).map((g) => '<span class="ex-kw">' + esc(g[0]) + '</span>').join('');
      rows.push(['채점 포인트', (kws ? '<div class="ex-kws">' + kws + '</div>' : '')
        + '<div class="ex-howto">이 단어들이 들어가면 핵심을 쓴 거예요. 쓰는 순서: 상황 한 줄 요약 → 그래서 무엇을 보여 주는지 → 어떤 이론을 지지·반박하는지.</div>']);
    }
    if (q.type !== 'essay') {
      const xs = expsFor(q);
      if (xs.length) rows.push(['사고실험 내용', xs.map((x) => '<div class="ex-exp"><div class="ex-exp-name">' + esc(x.name) + '</div>'
        + '<div><span class="wt-tag ex-tag">상황</span>' + esc(x.story) + '</div>'
        + '<div><span class="wt-tag wt-ans">의미</span>' + esc(x.meaning) + '</div></div>').join('')]);
    }
    if (q.explanation) rows.push(['해설', rich(q.explanation)]);
    if (c) {
      rows.push(['쉽게 말하면', '<div class="ex-one">' + rich(c.oneLine || c.title) + '</div>'
        + (c.easy ? '<details class="ex-more"><summary>비유로 이해하기</summary><p>' + rich(c.easy) + '</p></details>' : '')]);
    }
    return rows.map((r) => '<div class="fb-row"><div class="fb-label">' + r[0] + '</div><div class="fb-text">' + r[1] + '</div></div>').join('');
  }

  function showFeedback(q, kind, opts) {
    opts = opts || {};
    const v = VERDICT[kind];
    const concept = CONCEPTS[q.conceptId];
    const isSelf = kind === 'self';
    cur.phase = isSelf ? 'self' : 'feedback';
    cur.deferred = kind === 'near';

    $('#fb').innerHTML = `
      <div class="feedback ${v.cls}">
        <div class="verdict ${v.cls}"><span class="mark"><svg viewBox="0 0 24 24">${ICONS[v.icon]}</svg></span>${v.text}
          ${opts.badge ? `<span class="kw-score">${opts.badge}</span>` : ''}
        </div>
        ${opts.extra || ''}
        ${opts.hideAnswer ? '' : `<div class="fb-row"><div class="fb-label">${q.type === 'essay' ? '모범답안' : '정답'}</div><div class="fb-answer">${answerHTML(q)}</div></div>`}
        ${explainHTML(q)}
        <div class="fb-source">출처: ${esc(q.source || '-')}</div>
        ${isSelf ? `
          <div class="fb-row"><div class="fb-label">스스로 채점</div></div>
          <div class="selfgrade">
            <button class="g-ok" data-g="ok">맞음<span>키워드 다 썼어요</span></button>
            <button class="g-mid" data-g="mid">애매<span>오답노트에 넣을게요</span></button>
            <button class="g-bad" data-g="bad">틀림<span>다시 볼게요</span></button>
          </div>` : ''}
        <div class="fb-actions">
          ${concept ? `<button class="btn btn-soft btn-sm" data-act="concept" data-id="${esc(q.conceptId)}">${icon('book', 'icon-sm')} 개념 보기</button>` : ''}
          <button class="btn btn-ghost btn-sm" data-act="report" data-id="${esc(q.id)}">${icon('flag', 'icon-sm')} 문제 신고</button>
          ${kind === 'bad' ? `<button class="btn btn-ghost btn-sm" data-act="exclude" data-id="${esc(q.id)}">${icon('x', 'icon-sm')} 오답노트에서 제외</button>` : ''}
          ${kind === 'near' ? '<button class="btn btn-soft btn-sm" id="acceptBtn" style="margin-left:auto">오타로 인정하기</button>' : ''}
          ${isSelf ? '' : `<button class="btn btn-primary" id="nextBtn" ${kind === 'near' ? 'style="margin-left:0"' : ''}>${kind === 'near' ? '틀린 걸로 하고 다음' : '다음 문제'} ${icon('arrow', 'icon-sm')}</button>`}
        </div>
      </div>`;

    $('#shortcuts').innerHTML = isSelf
      ? '<kbd>1</kbd> 맞음 · <kbd>2</kbd> 애매 · <kbd>3</kbd> 틀림'
      : '<kbd>Enter</kbd> 다음 문제';

    const qc = $('.qcard');
    if (qc && (kind === 'ok' || kind === 'bad')) qc.classList.add(kind === 'ok' ? 'is-ok' : 'is-bad');
    const next = $('#nextBtn');
    if (next) {
      next.addEventListener('click', () => {
        if (cur.deferred) commit(false);
        advance();
      });
      if (!isSelf) next.focus({ preventScroll: true });
    }
    const accept = $('#acceptBtn');
    if (accept) {
      accept.addEventListener('click', () => {
        commit(true);
        toast('정답으로 처리했어요');
        advance();
      });
    }
    $$('.selfgrade button').forEach((b) => b.addEventListener('click', () => {
      const g = b.dataset.g;
      commit(g === 'ok');
      if (g === 'mid') toast('애매한 문제는 오답노트에 넣었어요');
      advance();
    }));
    $('#fb').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function gradeMC(q, i) {
    if (cur.phase !== 'answer') return;
    const ok = i === q.answer;
    $$('.choice').forEach((b) => {
      b.disabled = true;
      const bi = Number(b.dataset.i);
      if (bi === q.answer) b.classList.add('correct');
      else if (bi === i) b.classList.add('wrong');
    });
    commit(ok);
    showFeedback(q, ok ? 'ok' : 'bad', { hideAnswer: ok });
  }

  function gradeOX(q, v, btn) {
    if (cur.phase !== 'answer') return;
    const ok = v === q.answer;
    $$('.ox button').forEach((b) => {
      b.disabled = true;
      if ((b.dataset.v === '1') === q.answer) b.classList.add('correct');
    });
    if (!ok) btn.classList.add('wrong');
    commit(ok);
    showFeedback(q, ok ? 'ok' : 'bad');
  }

const STRICT_NOTE = `<div class="strict-note">${icon('help', 'icon-sm')} 한 글자 차이예요. 시험은 정확히 써야 맞으니 오답으로 쳐요.</div>`;
  function gradeShort(q) {
    if (cur.phase !== 'answer') return;
    const input = $('#ans');
    if (!norm(input.value)) { toast('답을 입력해 주세요'); input.focus(); return; }
    const r = matchAny(input.value, q.answers);
    input.disabled = true;
    input.style.borderColor = r.ok ? 'var(--ok)' : r.near ? 'var(--warn)' : 'var(--bad)';
    $('#submitBtn').remove();
    // 시험 채점이 엄격하므로 오타도 오답 (한 글자 차이는 안내만)
    if (r.ok) { commit(true); showFeedback(q, 'ok'); }
    else { commit(false); showFeedback(q, 'bad', { extra: r.near ? STRICT_NOTE : '' }); }
  }

  // 입력한 단어가 용어 사전에 있는 철학 용어인지 찾기 (예: '동일론자' → '동일론')
  let termIndex = null;
  function lookupTerm(input) {
    const G = window.GLOSSARY || {};
    if (!termIndex) {
      termIndex = {};
      Object.keys(G).forEach((k) => { if (k.length >= 2) termIndex[norm(k)] = k; });
    }
    const n = norm(input);
    if (n.length < 2) return null;
    const tries = [n, n.replace(/(자|적|의|이다|다)$/, ''), n.replace(/론자$/, '론')];
    for (const t of tries) if (termIndex[t]) return termIndex[t];
    return null;
  }
  function wrongTermHTML(pairs) {
    const G = window.GLOSSARY || {};
    if (!pairs.length) return '';
    return '<div class="fb-row"><div class="fb-label">내가 쓴 답은 왜 틀렸나</div><div class="fb-text">'
      + pairs.map(([mine, ans]) => '<div class="wrong-term">'
        + '<div><span class="wt-tag wt-mine">내 답</span><b>' + esc(mine) + '</b> — ' + esc(G[mine]) + '</div>'
        + '<div><span class="wt-tag wt-ans">정답</span><b>' + esc(ans) + '</b> — ' + esc(G[ans] || '이 문장이 묻는 개념') + '</div>'
        + '<div class="wt-why">→ 이 문장은 "' + esc(ans) + '"을(를) 설명하는 문장이라 "' + esc(mine) + '"은(는) 들어갈 수 없어요. 두 개념의 차이를 위 뜻으로 비교해 보세요.</div>'
        + '</div>').join('') + '</div></div>';
  }

  function gradeBlank(q) {
    if (cur.phase !== 'answer') return;
    const inputs = $$('.blank-input');
    if (inputs.every((x) => !norm(x.value))) { toast('빈칸을 채워주세요'); inputs[0].focus(); return; }
    let allOk = true;
    let onlyNear = true;
    const wrongTerms = [];
    inputs.forEach((inp) => {
      const answers = q.blanks[Number(inp.dataset.b)];
      const r = matchAny(inp.value, answers);
      inp.disabled = true;
      if (r.ok) {
        inp.classList.add('correct');
      } else {
        allOk = false;
        if (!r.near) onlyNear = false;
        const mine = r.near ? null : lookupTerm(inp.value);
        if (mine && norm(mine) !== norm(answers[0])) wrongTerms.push([mine, answers[0]]);
        inp.classList.add('wrong');
        if (!inp.value.trim()) inp.value = '(빈칸)';
        inp.insertAdjacentHTML('afterend', `<span class="blank-fix">→ ${esc(answers[0])}</span>`);
      }
    });
    $('#submitBtn').remove();
    if (allOk) { commit(true); showFeedback(q, 'ok', { hideAnswer: true }); }
    else { commit(false); showFeedback(q, 'bad', { extra: (onlyNear ? STRICT_NOTE : '') + wrongTermHTML(wrongTerms) }); }
  }

  function gradeEssay(q) {
    if (cur.phase !== 'answer') return;
    const ta = $('#ans');
    const text = ta.value;
    if (!text.trim()) { toast('답을 먼저 적어보세요'); ta.focus(); return; }
    ta.disabled = true;
    $('#submitBtn').remove();
    const nt = norm(text);
    const groups = q.keywords || [];
    const hits = groups.map((g) => g.some((k) => nt.includes(norm(k))));
    const n = hits.filter(Boolean).length;
    const extra = groups.length ? `
      <div class="fb-row">
        <div class="fb-label">핵심 키워드 체크</div>
        <div class="keywords">${groups.map((g, i) => `<span class="kw ${hits[i] ? 'hit' : 'miss'}"><svg viewBox="0 0 24 24">${ICONS[hits[i] ? 'check' : 'x']}</svg>${esc(g[0])}</span>`).join('')}</div>
      </div>` : '';
    showFeedback(q, 'self', { extra, badge: groups.length ? `키워드 ${n} / ${groups.length}` : '' });
  }

  function renderSummary() {
    const s = state.session;
    const n = s.results.length;
    const c = s.results.filter((r) => r.ok).length;
    const wrongIds = Array.from(new Set(s.results.filter((r) => !r.ok).map((r) => r.qid))).filter((id) => QMAP[id]);
    const pct = n ? Math.round((c / n) * 100) : 0;
    const msg = s.repeat ? '모두 2번 연속 맞혔어요. 정복 완료! 🎉'
      : pct >= 90 ? '완벽에 가까워요 🎉'
      : pct >= 70 ? '좋아요, 틀린 것만 한 번 더!'
      : pct >= 50 ? '절반은 넘었어요. 오답 반복 가봅시다'
      : '개념정리 한 번 보고 다시 도전해요';
    state.session = null;
    save();
    updateChrome();
    cur = null;

    view.innerHTML = `
      <div class="quiz">
        <div class="card result-hero">
          <p class="eyebrow">${esc(s.label)} 완료</p>
          <div class="result-score">${pct}<small>점</small></div>
          <div class="result-msg">${n}번 풀어서 ${c}번 맞혔어요 · ${msg}</div>
          <div class="result-actions">
            ${wrongIds.length ? `<button class="btn btn-accent btn-lg" data-act="start" data-mode="custom" data-ids="${wrongIds.join(',')}" data-label="방금 틀린 문제">틀린 ${wrongIds.length}문제 다시 풀기</button>` : ''}
            <a class="btn btn-ghost btn-lg" href="#/practice">다른 모드 고르기</a>
            <a class="btn btn-ghost btn-lg" href="#/">홈으로</a>
          </div>
        </div>
        ${wrongIds.length ? `<h2 class="section-title">이번에 틀린 문제</h2>
          <div class="qlist">${wrongIds.map((id) => qItem(QMAP[id])).join('')}</div>` : ''}
      </div>`;
  }

  // ---------------------------------------------------------------- 오답노트
  function qItem(q) {
    const p = prog(q.id) || { w: 0, s: 0 };
    const concept = CONCEPTS[q.conceptId];
    return `<details class="card qitem">
      <summary>
        <span class="chip chip-accent">${TYPE_LABEL[q.type]}</span>
        <span class="qitem-text">${esc(plain(q.q))}</span>
        <span class="qitem-stat">틀림 ${p.w}회 · 연속 <span class="dots">${Array.from({ length: needStreak(p) }, (_, i) => `<i class="${p.s > i ? 'on' : ''}"></i>`).join('')}</span></span>
      </summary>
      <div class="qitem-body">
        <div class="fb-row"><div class="fb-label">문제</div><div>${q.type === 'blank' ? esc(plain(q.q)) : rich(q.q)}</div></div>
        ${q.type === 'mc' ? `<div class="fb-row"><div class="fb-label">보기</div><div class="fb-text">${q.choices.map((c, i) => `${i + 1}. ${esc(c)}`).join('<br>')}</div></div>` : ''}
        <div class="fb-row"><div class="fb-label">${q.type === 'essay' ? '모범답안' : '정답'}</div><div class="fb-answer">${answerHTML(q)}</div></div>
        ${explainHTML(q)}
        <div class="fb-actions">
          ${concept ? `<button class="btn btn-soft btn-sm" data-act="concept" data-id="${esc(q.conceptId)}">${icon('book', 'icon-sm')} 개념 보기</button>` : ''}
          <button class="btn btn-ghost btn-sm" data-act="report" data-id="${esc(q.id)}">${icon('flag', 'icon-sm')} 문제 신고</button>
          ${isPending(q.id) ? `<button class="btn btn-ghost btn-sm" data-act="exclude" data-id="${esc(q.id)}">${icon('x', 'icon-sm')} 오답노트에서 제외</button>` : ''}
          <span class="fb-source" style="margin:0 0 0 auto">${q.week}주차 · 출처: ${esc(q.source || '-')}</span>
        </div>
      </div>
    </details>`;
  }


  // ---------------------------------------------------------------- 시험 직전 요약
  function cramCard(q, extra) {
    const p = prog(q.id) || { w: 0, m: false };
    let body = '';
    if (q.type === 'blank') {
      body = '<div class="cram-a cram-blank">' + answerHTML(q) + '</div>';
    } else if (q.type === 'essay') {
      body = '<div class="cram-ename">' + esc(q.storyName || '') + '</div>'
        + (q.story ? '<div class="cram-story">' + esc(q.story) + '</div>' : '')
        + '<div class="cram-a"><b>모범답안</b>' + esc(q.model) + '</div>'
        + ((q.keywords || []).length ? '<div class="ex-kws" style="margin-top:8px">' + q.keywords.map((g) => '<span class="ex-kw">' + esc(g[0]) + '</span>').join('') + '</div>' : '');
    } else {
      const story = q.story ? '<div class="cram-story">' + esc(q.story) + '</div>' : '';
      const ans = q.type === 'essay' ? esc(q.model)
        : q.type === 'mc' ? esc(q.choices[q.answer])
        : q.type === 'ox' ? (q.answer ? 'O' : 'X')
        : esc((q.answers || [''])[0]);
      body = story + '<div class="cram-q">' + rich(q.q) + '</div><div class="cram-a"><b>' + (q.type === 'essay' ? '모범답안' : '정답') + '</b>' + ans + '</div>';
    }
    return '<div class="card cram-item">'
      + '<div class="cram-meta"><span class="chip chip-accent">' + TYPE_LABEL[q.type] + '</span><span>' + q.week + '장</span>'
      + (extra || (p.w ? '<span class="cram-w">틀림 ' + p.w + '회' + (p.m ? ' · 극복' : '') + '</span>' : ''))
      + (CONCEPTS[q.conceptId] ? '<button class="cram-link" data-act="concept" data-id="' + esc(q.conceptId) + '">개념 보기</button>' : '')
      + '</div>' + body + '</div>';
  }

  function renderCram() {
    // 내가 틀린 문제: 아직 못 맞힌 것 먼저, 많이 틀린 순, 최근 순
    const mine = QUESTIONS.filter((q) => { const p = prog(q.id); return p && p.w > 0 && !p.x; })
      .sort((a, b) => {
        const A = prog(a.id), B = prog(b.id);
        return (A.m - B.m) || (B.w - A.w) || (B.t - A.t);
      });
    const top = topWrongIds(10).map((id) => QMAP[id]);
    const essayTop = ESSAY_TOP.map((id) => QMAP[id]).filter(Boolean);
    // 개념별 내가 틀린 횟수
    const missBy = {};
    mine.forEach((q) => { if (!prog(q.id).m) missBy[q.conceptId] = (missBy[q.conceptId] || 0) + 1; });

    const isTrap = (t) => !/^🎥/.test(t);
    const weeks = (CB.weeks || []).map((w) => {
      const concepts = w.concepts.slice().sort((a, b) => (missBy[b.id] || 0) - (missBy[a.id] || 0));
      const exps = [];
      w.concepts.forEach((c) => (c.exps || []).forEach((x) => exps.push(x)));
      const traps = [];
      w.concepts.forEach((c) => (c.points || []).filter(isTrap).forEach((t) => traps.push(t)));
      return '<section class="card cram-week">'
        + '<div class="cram-week-head"><span class="wk">' + w.week + '</span><h3>' + esc(w.title) + '</h3></div>'
        + '<div class="cram-sub">핵심 개념</div><ul class="cram-list">'
        + concepts.map((c) => '<li><b>' + esc(c.title) + '</b>'
          + (missBy[c.id] ? ' <span class="cram-miss">내가 틀린 ' + missBy[c.id] + '</span>' : '')
          + '<br><span>' + rich(c.oneLine || '') + '</span></li>').join('')
        + '</ul>'
        + (exps.length ? '<div class="cram-sub">사고실험 → 그래서? (서술형 답)</div><ul class="cram-list cram-exps">'
          + exps.map((x) => '<li><b>' + esc(x.name) + '</b><br><span>' + esc(x.meaning) + '</span></li>').join('') + '</ul>' : '')
        + (traps.length ? '<div class="cram-sub">함정 주의 (퀴즈 오답 선지)</div><ul class="cram-list cram-traps">'
          + traps.map((t) => '<li>' + rich(t) + '</li>').join('') + '</ul>' : '')
        + '</section>';
    }).join('');

    view.innerHTML = '<div class="page-head"><p class="eyebrow">Final Check</p><h1 class="page-title">시험 직전 요약</h1>'
      + '<p class="page-sub">시험장 가기 전에 이것만. 내가 자주 틀린 문제, 친구들이 많이 틀린 문제, 장별 핵심을 한 화면에 모았어요.</p></div>'
      + '<div class="cram-head"><h2 class="section-title">서술형 핵심 10 <small>가장 나올 만한 사고실험 · 모범답안</small></h2>'
      + '<button class="btn btn-ghost btn-sm" data-act="start" data-mode="essay-top">' + icon('pencil', 'icon-sm') + ' 직접 써 보기</button></div>'
      + '<div class="cram-grid">' + essayTop.map((q) => cramCard(q, ' ')).join('') + '</div>'
      + '<div class="cram-head"><h2 class="section-title">내가 가장 많이 틀린 TOP 10 <small>' + (mine.length ? '틀린 횟수 많은 순 · 정답 포함' : '') + '</small></h2>'
      + (top.length ? '<button class="btn btn-accent btn-sm" data-act="start" data-mode="top-wrong">' + icon('repeat', 'icon-sm') + ' 이 문제들 다시 풀기</button>' : '') + '</div>'
      + (top.length ? '<div class="cram-grid">' + top.map((q) => cramCard(q)).join('') + '</div>'
        : '<div class="card empty"><div class="empty-title">아직 틀린 문제가 없어요</div>모의고사를 풀면 틀리거나 헷갈린(애매) 문제가 여기에 자동으로 모여요</div>')
      + (SHEET_URL ? '<h2 class="section-title">친구들이 많이 틀린 문제</h2><div id="cramGroup" class="cram-grid"><div class="card empty">불러오는 중…</div></div>' : '')
      + '<h2 class="section-title">장별 핵심 <small>내가 틀린 개념이 위로 와요</small></h2>'
      + '<div class="cram-weeks">' + weeks + '</div>';

    if (SHEET_URL) {
      fetch(SHEET_URL + '?action=board&uid=' + encodeURIComponent(state.settings.uid))
        .then((r) => r.json())
        .then((d) => {
          const el = $('#cramGroup');
          if (!el) return;
          const tw = (d.topWrong || []).filter((t) => QMAP[t.qid]).slice(0, 8);
          el.innerHTML = tw.length ? tw.map((t) => cramCard(QMAP[t.qid], '<span class="cram-w">' + t.players + '명이 틀림</span>')).join('')
            : '<div class="card empty">아직 친구들 기록이 없어요</div>';
        })
        .catch(() => { const el = $('#cramGroup'); if (el) el.innerHTML = '<div class="card empty">불러오지 못했어요</div>'; });
    }
  }

  function renderWrong() {
    const tab = state.wrongTab === 'done' ? 'done' : 'pending';
    const byWrong = (a, b) => prog(b.id).w - prog(a.id).w;
    const pending = QUESTIONS.filter((q) => isPending(q.id)).sort(byWrong);
    const conquered = QUESTIONS.filter((q) => { const p = prog(q.id); return p && p.w > 0 && p.m; }).sort(byWrong);
    const list = tab === 'pending' ? pending : conquered;

    view.innerHTML = `
      <div class="page-head" style="display:flex;align-items:flex-end;gap:20px">
        <div>
          <p class="eyebrow">Review</p>
          <h1 class="page-title">오답노트</h1>
          <p class="page-sub">틀린 문제는 2번 연속 맞혀야 여기서 빠져요.</p>
        </div>
        ${pending.length ? (() => {
          const ne = pending.filter((q) => q.type === 'essay').length;
          const no = pending.length - ne;
          return `<div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap">`
            + (no ? `<button class="btn btn-accent btn-lg" data-act="start" data-mode="wrong">${icon('repeat')} 빈칸·객관식 오답 반복 · ${no}</button>` : '')
            + (ne ? `<button class="btn btn-ghost btn-lg" data-act="start" data-mode="wrong-essay">${icon('pencil')} 서술형 오답 반복 · ${ne}</button>` : '')
            + `<button class="btn btn-ghost btn-lg" data-act="start" data-mode="top-wrong">${icon('target')} 많이 틀린 TOP 10</button>`
            + `</div>`;
        })() : ''}
      </div>
      <div class="tabs">
        <button data-tab="pending" class="${tab === 'pending' ? 'on' : ''}">오답 대기 ${pending.length}</button>
        <button data-tab="done" class="${tab === 'done' ? 'on' : ''}">극복한 문제 ${conquered.length}</button>
      </div>
      ${list.length ? `<div class="qlist">${list.map(qItem).join('')}</div>` : `
        <div class="card empty">
          <div class="empty-title">${tab === 'pending' ? '오답 대기 중인 문제가 없어요' : '아직 극복한 문제가 없어요'}</div>
          ${tab === 'pending' ? '문제를 풀다가 틀리면 여기에 모여요' : '틀렸던 문제를 2번 연속 맞히면 여기로 와요'}
        </div>`}
    `;
    $$('.tabs button').forEach((b) => b.addEventListener('click', () => {
      state.wrongTab = b.dataset.tab;
      save();
      renderWrong();
    }));
  }

  // ---------------------------------------------------------------- 랭킹
  function renderRanking() {
    const head = `
      <div class="page-head">
        <p class="eyebrow">Leaderboard</p>
        <h1 class="page-title">랭킹</h1>
        <p class="page-sub">순위는 <b>마스터한 문제 수</b>(2번 연속 정답) 기준이에요. 같으면 누적 풀이 수로 비교해요. 기록을 초기화해도 누적은 그대로예요.</p>
      </div>`;

    if (!SHEET_URL) {
      const st = stats();
      view.innerHTML = head + `
        <div class="card" style="padding:28px 30px">
          <h3 style="margin:0;font-family:var(--serif);font-size:19px">랭킹 서버가 아직 연결되지 않았어요</h3>
          <p class="page-sub">구글 시트를 연결하면 친구들과 실시간 순위, 그리고 <b>다 같이 많이 틀린 문제 TOP 10</b>을 볼 수 있어요.</p>
          <ol class="setup-steps">
            <li><code>SETUP.md</code> 안내대로 구글 시트에 Apps Script를 붙여넣고 웹 앱으로 배포</li>
            <li>받은 URL을 <code>config.js</code>의 <code>SHEET_URL</code>에 붙여넣기</li>
          </ol>
        </div>
        <h2 class="section-title">내 기록</h2>
        <div class="stats" style="grid-template-columns:repeat(4,1fr)">
          <div class="card stat"><div class="stat-label">마스터</div><div class="stat-value">${st.mastered}<small>/ ${st.total}</small></div></div>
          <div class="card stat"><div class="stat-label">누적 풀이</div><div class="stat-value">${st.lifeA}</div></div>
          <div class="card stat"><div class="stat-label">누적 정답률</div><div class="stat-value">${st.lifeAcc}<small>%</small></div></div>
          <div class="card stat"><div class="stat-label">오답 대기</div><div class="stat-value">${st.pending}</div></div>
        </div>`;
      return;
    }

    if (!state.settings.nick) {
      view.innerHTML = head + `
        <div class="card" style="padding:30px;max-width:480px">
          <h3 style="margin:0 0 6px;font-family:var(--serif);font-size:19px">닉네임을 정해주세요</h3>
          <p class="page-sub" style="margin-bottom:16px">랭킹에 이 이름으로 보여요.</p>
          <div style="display:flex;gap:8px">
            <input class="field" id="nickFirst" maxlength="12" placeholder="닉네임 (최대 12자)">
            <button class="btn btn-primary" id="nickFirstBtn">참가하기</button>
          </div>
        </div>`;
      const input = $('#nickFirst');
      input.focus();
      const join = () => {
        const v = input.value.trim().slice(0, 12);
        if (!v) { toast('닉네임을 입력해 주세요'); return; }
        state.settings.nick = v;
        save();
        updateChrome();
        renderRanking();
      };
      $('#nickFirstBtn').addEventListener('click', join);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) join(); });
      return;
    }

    view.innerHTML = head + `
      <div class="rank-grid">
        <div>
          <div class="podium" id="podium"></div>
          <div class="card">
            <div class="panel-head">
              <span class="live-dot"></span><h3>전체 순위</h3>
              <span class="qitem-stat" id="rankUpdated"></span>
              <button class="btn btn-ghost btn-sm" id="refreshBtn">새로고침</button>
            </div>
            <div id="rankTable"><div class="empty">불러오는 중…</div></div>
          </div>
        </div>
        <div class="card">
          <div class="panel-head"><h3>다 같이 많이 틀린 문제</h3></div>
          <div id="topWrong" class="topwrong"><div class="empty">불러오는 중…</div></div>
        </div>
      </div>`;
    $('#refreshBtn').addEventListener('click', () => { syncNow().then(loadBoard); });
    syncNow().then(loadBoard);
    const timer = setInterval(loadBoard, 30000);
    cleanup = () => clearInterval(timer);
  }

  async function loadBoard() {
    try {
      const r = await fetch(`${SHEET_URL}?action=board&uid=${encodeURIComponent(state.settings.uid)}`);
      const data = await r.json();
      if (!data || !data.ok) throw new Error('bad response');
      renderBoard(data);
    } catch (e) {
      const t = $('#rankTable');
      if (t) t.innerHTML = '<div class="empty"><div class="empty-title">랭킹을 불러오지 못했어요</div>config.js의 URL과 Apps Script 배포 설정을 확인해 주세요</div>';
    }
  }

  function renderBoard(data) {
    if (!$('#rankTable')) return; // 이미 다른 화면으로 이동함
    const players = (data.players || []).map((p) => Object.assign({}, p, {
      acc: p.attempts ? Math.round((p.correct / p.attempts) * 100) : 0,
    })).sort((a, b) => b.mastered - a.mastered || b.attempts - a.attempts || b.acc - a.acc);

    const medals = ['🥇', '🥈', '🥉'];
    const podiumOrder = [1, 0, 2].filter((i) => players[i]);
    $('#podium').innerHTML = podiumOrder.map((i) => {
      const p = players[i];
      return `<div class="card pod ${i === 0 ? 'first' : ''}">
        <div class="pod-medal">${medals[i]}</div>
        <div class="pod-nick">${esc(p.nick)}${p.me ? ' (나)' : ''}</div>
        <div class="pod-val">${p.mastered}<small> 마스터</small></div>
      </div>`;
    }).join('');

    $('#rankTable').innerHTML = players.length ? `
      <table class="rank-table">
        <thead><tr><th>#</th><th>닉네임</th><th>마스터</th><th>누적 풀이</th><th>정답률</th><th>최근</th></tr></thead>
        <tbody>${players.map((p, i) => `
          <tr class="${p.me ? 'me' : ''}">
            <td class="r">${i + 1}</td>
            <td class="n">${esc(p.nick)}${p.me ? ' <span class="chip chip-accent">나</span>' : ''}</td>
            <td><div style="display:flex;align-items:center;gap:10px"><b>${p.mastered}</b><div class="bar" style="flex:1"><div style="width:${p.total ? Math.round((p.mastered / p.total) * 100) : 0}%"></div></div></div></td>
            <td>${p.attempts}</td>
            <td>${p.acc}%</td>
            <td class="qitem-stat">${relTime(p.updated)}</td>
          </tr>`).join('')}
        </tbody>
      </table>` : '<div class="empty">아직 참가자가 없어요</div>';
    $('#rankUpdated').textContent = '· ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + ' 기준';

    const tw = (data.topWrong || []).filter((t) => QMAP[t.qid]);
    $('#topWrong').innerHTML = tw.length ? `
      ${tw.map((t, i) => `
        <div class="tw">
          <span class="tw-rank">${i + 1}</span>
          <div>
            <div class="tw-text">${esc(plain(QMAP[t.qid].q))}</div>
            <div class="tw-meta">${t.players}명이 틀림 · 총 ${t.count}번 · ${TYPE_LABEL[QMAP[t.qid].type]}</div>
          </div>
        </div>`).join('')}
      <div style="padding:14px 18px">
        <button class="btn btn-primary" style="width:100%" data-act="start" data-mode="custom" data-ids="${tw.map((t) => t.qid).join(',')}" data-label="다 같이 틀린 문제">이 문제들 풀어보기</button>
      </div>` : '<div class="empty">아직 틀린 문제 데이터가 없어요</div>';
  }

  // ---------------------------------------------------------------- 시작
  route();
  if (!state.settings.nick) askNick();
  else if (SHEET_URL) scheduleSync();
})();
