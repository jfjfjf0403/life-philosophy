/**
 * 삶과 철학 문제은행 · 랭킹 서버 (Google Apps Script)
 *
 * 구글 시트 → 확장 프로그램 → Apps Script 에 이 코드를 그대로 붙여넣고
 * 배포 → 새 배포 → 유형: 웹 앱 / 실행 계정: 나 / 액세스 권한: 모든 사용자 로 배포하세요.
 * 시트 탭(players, reports)은 처음 요청이 올 때 자동으로 만들어져요.
 */

const PLAYERS = 'players';
const REPORTS = 'reports';
const P_HEAD = ['uid', 'nick', 'solved', 'attempts', 'correct', 'mastered', 'total', 'wrong', 'updated'];
const R_HEAD = ['time', 'nick', 'qid', 'question', 'message'];

function doGet(e) {
  const p = (e && e.parameter) || {};
  if ((p.action || 'board') === 'board') return out_(board_(String(p.uid || '')));
  return out_({ ok: false, error: 'unknown action' });
}

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return out_({ ok: false, error: 'bad json' });
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (data.action === 'sync') return out_(sync_(data));
    if (data.action === 'report') return out_(report_(data));
    return out_({ ok: false, error: 'unknown action' });
  } finally {
    lock.releaseLock();
  }
}

function sheet_(name, head) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(head);
    sh.setFrozenRows(1);
  }
  return sh;
}

// 시트 수식으로 해석되지 않게 막고 길이를 제한
function clean_(v, max) {
  let s = String(v == null ? '' : v).slice(0, max || 100);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function num_(v) {
  const n = Math.floor(Number(v));
  return isFinite(n) && n >= 0 ? Math.min(n, 100000) : 0;
}

function sync_(d) {
  const uid = clean_(d.uid, 40);
  if (!uid) return { ok: false, error: 'no uid' };
  const wrong = {};
  if (d.wrong && typeof d.wrong === 'object') {
    Object.keys(d.wrong).slice(0, 2000).forEach(function (k) {
      wrong[String(k).slice(0, 40)] = num_(d.wrong[k]);
    });
  }
  const row = [
    uid,
    clean_(d.nick, 12) || '익명',
    num_(d.solved), num_(d.attempts), num_(d.correct), num_(d.mastered), num_(d.total),
    JSON.stringify(wrong),
    new Date(),
  ];
  const sh = sheet_(PLAYERS, P_HEAD);
  const values = sh.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === uid) {
      sh.getRange(i + 1, 1, 1, row.length).setValues([row]);
      return { ok: true };
    }
  }
  sh.appendRow(row);
  return { ok: true };
}

function report_(d) {
  sheet_(REPORTS, R_HEAD).appendRow([
    new Date(),
    clean_(d.nick, 12) || '익명',
    clean_(d.qid, 40),
    clean_(d.question, 200),
    clean_(d.message, 500),
  ]);
  return { ok: true };
}

function board_(uid) {
  const v = sheet_(PLAYERS, P_HEAD).getDataRange().getValues();
  const players = [];
  const agg = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    players.push({
      me: !!uid && String(r[0]) === uid, // 다른 사람의 uid는 보내지 않음
      nick: String(r[1]),
      solved: Number(r[2]) || 0,
      attempts: Number(r[3]) || 0,
      correct: Number(r[4]) || 0,
      mastered: Number(r[5]) || 0,
      total: Number(r[6]) || 0,
      updated: time_(r[8]),
    });
    let w = {};
    try { w = JSON.parse(r[7] || '{}'); } catch (e) { w = {}; }
    Object.keys(w).forEach(function (q) {
      const n = Number(w[q]) || 0;
      if (!n) return;
      agg[q] = agg[q] || { qid: q, count: 0, players: 0 };
      agg[q].count += n;
      agg[q].players += 1;
    });
  }
  const topWrong = Object.keys(agg).map(function (k) { return agg[k]; })
    .sort(function (a, b) { return b.players - a.players || b.count - a.count; })
    .slice(0, 10);
  return { ok: true, players: players, topWrong: topWrong, now: Date.now() };
}

// 시트에서 읽은 날짜 값을 밀리초로 (instanceof Date가 실패하는 경우가 있어 getTime으로 판별)
function time_(v) {
  if (v && typeof v.getTime === 'function') return v.getTime();
  const t = new Date(v).getTime();
  return isFinite(t) ? t : null;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
