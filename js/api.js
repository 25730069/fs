/* ===== 외부 API: 사이즈표 사진을 AI가 읽어요(Gemini, Cloudflare Worker 경유) =====
   실패하면(오프라인·시간 초과·한도 초과·읽기 실패) 예전 방식(직접 입력 / 예시 사이즈표)으로 이어가요. */
const AI = (() => {
  const cfg = () => (window.FS_CONFIG || {}).aiEndpoint || '';
  const MSG = {
    offline: '인터넷에 연결되어 있지 않아요',
    timeout: '응답이 늦어 사진을 읽지 못했어요',
    quota: '오늘 사진 분석 횟수를 모두 썼어요',
    unreadable: '사진에서 사이즈표를 읽지 못했어요',
    server: '사진 분석 서버에 문제가 있어요'
  };
  const fail = k => Object.assign(new Error(MSG[k] || MSG.server), { kind: k });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function readChart(dataUrl, cat) {
    let last;
    for (let i = 0; i < 3; i++) {
      try { return await readChart1(dataUrl, cat); }
      catch (e) { last = e; if (!(e && (e.kind === 'server' || e.kind === 'timeout') && e.retry)) throw e; await sleep(1200 * (i + 1)); }
    }
    throw last;
  }
  async function readChart1(dataUrl, cat) {
    if (!cfg()) throw fail('server');
    if (!navigator.onLine) throw fail('offline');
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 60000);
    let res;
    try { res = await fetch(cfg(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: dataUrl, cat, parts: PARTS[cat] }), signal: ctl.signal }); }
    catch (e) { console.error('[AI] 요청 실패(주소·CORS·ALLOWED_ORIGINS 확인)', e); throw Object.assign(fail(e.name === 'AbortError' ? 'timeout' : navigator.onLine ? 'server' : 'offline'), { retry: true, detail: '서버에 연결하지 못했어요 (' + (e.name || 'Error') + ') · 주소 또는 ALLOWED_ORIGINS 확인' }); }
    finally { clearTimeout(tm); }
    if (res.status === 429) throw fail('quota');
    if (!res.ok) { let tx = ''; try { tx = await res.text(); console.error('[AI] 분석 서버 응답 ' + res.status, tx); } catch (e) { } throw Object.assign(fail('server'), { retry: [500, 502, 503, 504].includes(res.status), detail: '서버 응답 ' + res.status + ' · ' + tx.slice(0, 260) }); }
    let data; try { data = await res.json(); } catch (e) { throw fail('server'); }
    const chart = clean(data, cat);
    if (!Object.keys(chart).length) throw Object.assign(fail('unreadable'), { detail: 'AI는 응답했지만 표에서 사이즈를 찾지 못했어요 · 읽은 사이즈 ' + ((data && data.sizes) || []).length + '개' });
    return chart;
  }
  /* 응답 검증: 알려진 사이즈·부위만, 숫자 범위 안의 값만 받아요(AI가 이상한 값을 줘도 화면이 깨지지 않게) */
  const FREE_RE = /^(FREE|F|FREE SIZE|ONE SIZE|ONESIZE|ONE|프리|프리사이즈|원사이즈|FR)$/;
  /* 사이즈 이름을 앱의 XS~XL 칸에 맞춰요.
     - XS·S·M·L·XL 이면 그대로. FREE 한 개면 M 하나(프리).
     - 95·100·105 / 55·66·77 / 2XL 처럼 칸 밖이거나 숫자면, 작은 것부터 순서대로 S·M·L … 칸에 넣고 원래 이름은 alias 로 남겨요(결과 화면에 "S=95 · M=100"으로 보여 줘요). 길이는 표에 적힌 cm 로 계산하니 이름은 표시용이에요. */
  function clean(data, cat) {
    const out = {}, ok = new Set(PARTS[cat]), rows = [];
    ((data && data.sizes) || []).forEach(s => {
      const label = String(s.size || '').trim().replace(/\s+/g, ' ').toUpperCase(); if (!label || rows.some(r => r.label === label)) return;
      const v = {}; (s.values || []).forEach(x => { const n = +x.cm; if (ok.has(x.part) && isFinite(n) && n >= 5 && n <= 220) v[x.part] = Math.round(n * 10) / 10; });
      if (Object.keys(v).length >= 2) rows.push({ label, v });
    });
    if (!rows.length) return out;
    const sized = rows.filter(r => !FREE_RE.test(r.label)), flag = (k, val) => Object.defineProperty(out, k, { value: val, enumerable: false });
    if (!sized.length) { out.M = rows[0].v; flag('free', true); return out; }   // FREE 사이즈
    if (sized.every(r => SZ.includes(r.label))) { sized.forEach(r => { out[r.label] = r.v; }); if (sized.length === 1 && rows.length === 1) flag('free', true); return out; }
    const NORM = { XXS: '2XS', XXL: '2XL', XXXL: '3XL', XXXXL: '4XL' }, ALPHA = ['3XS', '2XS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'];
    sized.forEach(r => { r.pos = ALPHA.indexOf(NORM[r.label] || r.label); r.num = /^\d+(\.\d+)?$/.test(r.label) ? +r.label : NaN; });
    const alpha = sized.every(r => r.pos >= 0), numeric = sized.every(r => !isNaN(r.num)), uniq = k => new Set(sized.map(r => r[k])).size === sized.length;
    const sorted = alpha && uniq('pos') ? [...sized].sort((x, y) => x.pos - y.pos) : numeric && uniq('num') ? [...sized].sort((x, y) => x.num - y.num) : sized;   // 순서를 알 수 없으면 표에 나온 순서
    const use = sorted.slice(0, 5), alias = {};
    if (alpha && uniq('pos')) { const shift = Math.max(0, use.at(-1).pos - 6); use.forEach(r => { const z = SZ[Math.max(0, r.pos - shift - 2)]; out[z] = r.v; alias[z] = r.label; }); }   // M·L·XL·2XL → S·M·L·XL 처럼 XS~XL 칸 안으로 밀어 넣어요
    else { const start = Math.floor((5 - use.length) / 2); use.forEach((r, i) => { const z = SZ[start + i]; out[z] = r.v; alias[z] = r.label; }); }
    flag('alias', alias); if (use.length === 1) flag('free', true);
    return out;
  }
  /* 상품 링크 → { status: ok|no_chart|blocked, name, brand, image, chart } */
  async function readLink(url, cat) {
    if (!cfg()) throw fail('server');
    if (!navigator.onLine) throw fail('offline');
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 45000);
    let res;
    try { res = await fetch(cfg(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url, cat }), signal: ctl.signal }); }
    catch (e) { console.error('[AI] 링크 요청 실패(주소·CORS·ALLOWED_ORIGINS 확인)', e); throw fail(e.name === 'AbortError' ? 'timeout' : navigator.onLine ? 'server' : 'offline'); }
    finally { clearTimeout(tm); }
    if (res.status === 429) throw fail('quota');
    if (res.status === 400) return { status: 'bad_url', name: '', brand: '', image: '', chart: {} };
    if (!res.ok) { try { console.error('[AI] 링크 분석 서버 응답 ' + res.status, await res.text()); } catch (e) { } throw fail('server'); }
    let d; try { d = await res.json(); } catch (e) { throw fail('server'); }
    const chart = clean(d, cat);
    return { status: Object.keys(chart).length ? 'ok' : (d.status === 'blocked' ? 'blocked' : 'no_chart'), name: String(d.name || ''), brand: String(d.brand || ''), image: String(d.image || ''), chart };
  }
  return { on: () => !!cfg(), readChart, readLink };
})();

/* 분석 시작: 사이즈표 사진만 있고 숫자가 없으면 AI로 읽어요. 실패해도 분석은 끝까지 가요. */
const _runAnalysis = runAnalysis;
runAnalysis = function () {
  const noInput = !M.productId && mRows() < 2;                       // 숫자·상품 선택이 없을 때만 사진·링크로 읽어요
  const hasLink = linkOk(), linkReady = !!(M.linkChart && Object.keys(M.linkChart).length);
  if (noInput && !M.photo && linkReady) { M.aiChart = M.linkChart; _runAnalysis(); return; }     // 링크에서 이미 읽어 둔 사이즈표
  const useAI = AI.on() && noInput && (M.photo || hasLink);
  if (!useAI && noInput && (M.photo || hasLink) && !AI.on()) { failSheet('사이즈표 자동 읽기가 연결되어 있지 않아요.'); return; }
  if (!useAI) { M.aiChart = null; _runAnalysis(); return; }
  const snap = M; go('analyzing', { wait: true });
  const job = snap.photo
    ? AI.readChart(snap.photo, snap.cat)
    : AI.readLink(snap.link.trim(), snap.cat).then(r => {
      applyLink(r, snap.link.trim());
      if (r.status !== 'ok') throw Object.assign(new Error(r.status === 'blocked' ? '이 사이트는 페이지를 열 수 없었어요' : '페이지에서 사이즈표를 찾지 못했어요'), { kind: 'unreadable' });
      return r.chart;
    });
  job.then(c => { snap.aiChart = c; return null; }).catch(e => { snap.aiChart = null; return e; }).then(err => {
    if (stack.at(-1).v !== 'analyzing') return;   // 그 사이 화면을 나갔으면 이어가지 않아요
    if (err) { replaceTop('measure', {}); setTimeout(() => failSheet(err.message, err.detail), 200); return; }   // 예시 값으로 결과를 만들지 않아요
    CUR = buildAnalysis(snap); RT = 'viz'; RE = false; replaceTop('result', {});
    if (snap.aiChart) setTimeout(() => toast(snap.photo ? '사진에서 사이즈표를 읽었어요' : '상품 페이지에서 사이즈표를 읽었어요'), 300);
  });
};
/* 기다리는 동안에는 단계 표시만 움직이고 화면은 넘기지 않아요 */
const _anAfter = V['analyzing$after'];
V['analyzing$after'] = p => { if (!p.wait) { _anAfter(p); return; } anTimers.forEach(clearTimeout); anTimers = []; AN_STEPS.slice(0, 2).forEach((_, i) => anTimers.push(setTimeout(() => { const e = $('#an' + i); if (e) { e.classList.add('on'); e.firstChild.textContent = '✓'; } }, 450 + i * 900))); };

/* ---------- 오프라인 안내 ---------- */
(() => {
  const bar = () => { let b = document.getElementById('offbar'); if (!b) { b = document.createElement('div'); b.id = 'offbar'; b.className = 'offbar'; b.setAttribute('role', 'status'); b.textContent = '오프라인이에요 · 저장된 내용은 계속 볼 수 있어요'; (document.getElementById('phone') || document.body).appendChild(b); } return b; };
  const upd = () => { if (!navigator.onLine) bar(); else { const b = document.getElementById('offbar'); if (b) b.remove(); } };
  addEventListener('offline', upd); addEventListener('online', () => { upd(); toast('다시 연결됐어요'); }); upd();
})();
