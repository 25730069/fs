/* 옷 추가 화면(통합): "어떤 옷이에요?" 단계를 없애고 한 화면에서
   링크로 불러오기 · 종류 · 브랜드/상품명 · 사이즈(분류별) · 색상 · 착용감 · 부위별 · 메모 · 사진을 입력해요.
   저장은 v06.js 의 fmSave 를 그대로 써요. */

const SIZE_GROUPS = {
  '알파벳': ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'],
  '55·66': ['44', '55', '66', '77', '88', '99'],
  '95·100': ['85', '90', '95', '100', '105', '110', '115', '120'],
  '프리': ['FREE']
};
const LNK = () => FM.fbRid ? '분석한 사이즈' : '링크';
const sizeTabsFor = () => {
  const tabs = [];
  if (FM.linkSizes && FM.linkSizes.length) tabs.push([LNK(), FM.linkSizes]);
  const mp = matchProd(); if (mp && (mp.sz || []).length) tabs.push(['상품', mp.sz]);
  Object.entries(SIZE_GROUPS).forEach(([k, v]) => tabs.push([k, v]));
  return tabs;
};
const sizeTabNow = tabs => {
  if (FM.sizeTab && tabs.some(t => t[0] === FM.sizeTab)) return FM.sizeTab;
  if (FM.size) { const t = tabs.find(t => t[1].includes(FM.size)); if (t) return t[0]; }
  return tabs[0][0] === LNK() || tabs[0][0] === '상품' ? tabs[0][0] : '알파벳';
};
const COLOR_EN = { black: '블랙', white: '화이트', gray: '그레이', grey: '그레이', charcoal: '차콜', ivory: '아이보리', beige: '베이지', brown: '브라운', navy: '네이비', blue: '블루', khaki: '카키', green: '그린', red: '레드', pink: '핑크', yellow: '옐로우', orange: '오렌지', purple: '퍼플', mint: '민트', cream: '아이보리' };
const guessBrand = n => { const m = /^\s*(?:\[[^\]]*\]\s*)?([가-힣A-Za-z0-9&.'+-]{2,14})(?=\s|\[|_)/.exec(String(n || '')); if (!m) return ''; const b = BR.find(x => x.n === m[1] || (x.en && x.en.toLowerCase() === m[1].toLowerCase())); return b ? b.n : (/^(여성|남성|남자|여자|\d|신상|단독|무료|오늘|당일)/.test(m[1]) ? '' : m[1]); };
const addUrlOk = u => /^https?:\/\/\S+\.\S+/.test((u || '').trim());

function addLinkStatus() {
  if (FM.linkBusy) return '상품 페이지를 읽는 중이에요… (최대 30초)';
  const i = FM.linkInfo; if (!i) return '';
  const nm = i.name ? `“${esc(i.name)}” ` : '';
  if (i.got && i.got.length) return `✓ ${nm}· ${i.got.join('·')}을(를) 채웠어요${i.got.includes('사이즈') ? '' : ' · 사이즈는 직접 골라 주세요'}`;
  if (i.status === 'ok') return `✓ ${nm}· 불러왔어요`;
  if (i.status === 'no_chart') return `${nm}· 상품명만 가져왔어요. 나머지는 직접 입력해 주세요`;
  if (i.status === 'blocked') return '이 사이트는 열 수 없었어요. 직접 입력해 주세요';
  if (i.status === 'bad_url') return '링크 주소를 확인해 주세요 (https:// 로 시작해야 해요)';
  return esc(i.msg || '링크를 읽지 못했어요');
}

function addForm(p) {
  if (!FM || (p.id && FM.id !== p.id)) FM = newFM();
  fmChartInit();
  if (!FMS.has(FM)) FMS.set(FM, JSON.stringify(FM));
  const mp = matchProd(), tabs = sizeTabsFor(), tab = sizeTabNow(tabs), list = (tabs.find(t => t[0] === tab) || tabs[0])[1];
  const tgrp = FM.id ? '' : `<div class="af-link"><label class="f" for="af-url">상품 링크로 불러오기</label>
    <div class="af-row"><input id="af-url" class="inp" data-i="afUrl" value="${esc(FM.link || '')}" placeholder="상품 페이지 주소를 붙여넣어 주세요" inputmode="url" autocomplete="off"><button class="af-go" data-a="afLink" ${FM.linkBusy ? 'disabled' : ''}>${FM.linkBusy ? '읽는 중' : '불러오기'}</button></div>
    <div class="af-st ${FM.linkInfo && FM.linkInfo.status === 'ok' ? 'ok' : ''}" id="af-st">${addLinkStatus()}</div></div>`;
  const fb = !!FM.fbRid;
  const chartSec = fb ? '' : fmChartHTML();
  return `${topbar(fb ? '착용 피드백' : FM.id ? '옷 수정' : '옷 추가', { left: 'close' })}<div class="pg-add${fb ? ' fb' : ''}">
  ${fb ? fbHead() : tgrp}
  <div class="af-sec"><div class="field af-id"><label class="f">종류</label><div class="chips af-cats">${chipsHTML(CATS, FM.cat, 'fmCat')}</div></div>
   <div class="field fmf af-id"><label class="f" for="fm-b">브랜드</label><input id="fm-b" class="inp" data-i="fm" data-k="brand" value="${esc(FM.brand)}" placeholder="브랜드 이름" autocomplete="off"><div id="fm-sg-brand"></div></div>
   <div class="field fmf af-id"><label class="f" for="fm-n">상품명</label><input id="fm-n" class="inp" data-i="fm" data-k="name" value="${esc(FM.name)}" placeholder="상품명" autocomplete="off"><div id="fm-sg-name"></div></div>
   <div class="field"><label class="f">사이즈</label>
    <div class="af-dd"><select class="af-sel" data-c="afSizeTab" aria-label="사이즈 종류">${tabs.map(([k]) => `<option value="${esc(k)}" ${k === tab ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div>
    <div class="szs af-szs">${list.map(s => `<button class="${FM.size === s ? 'on' : ''}" data-a="fmSize" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>
   <div class="field" style="margin-bottom:0"><label class="f">색상${FM.color ? ` <b class="af-cn">${esc(FM.color)}</b>` : ''}</label>
    <div class="af-colors">${COLOR_ORD.map(c => `<button class="${FM.color === c ? 'on' : ''}" data-a="fmColor" data-v="${esc(c)}" aria-label="${esc(c)}" aria-pressed="${FM.color === c}"><i style="background:${COLOR_HEX[c]}"></i></button>`).join('')}</div></div></div>
  ${chartSec}
  <div class="af-sec"><div class="field"><label class="f">입어보니</label><div class="af-fit">${['작아요', '맞아요', '커요'].map(f => `<button class="${FM.fit === f ? 'on' : ''}" data-a="fmFit" data-v="${f}">${f}</button>`).join('')}</div></div>
   <div class="field"><label class="f">부위별</label>${(PARTS[FM.cat] || []).map(pt => `<div class="pt6"><span>${pt}</span><div>${PARTV(pt).map(v => `<button class="${FM.parts[pt] === v ? 'on' : ''}" data-a="fmPart" data-p="${pt}" data-v="${v}">${v}</button>`).join('')}</div></div>`).join('')}</div>
   <div class="field" style="margin-bottom:0"><label class="f" for="fm-m">메모</label><textarea id="fm-m" class="inp ta6" rows="3" maxlength="300" data-i="fm" data-k="memo" placeholder="입어본 느낌을 자유롭게 적어 주세요">${esc(FM.memo)}</textarea><div class="xs mute" style="text-align:right;margin-top:4px"><span id="fm-mc">${FM.memo.length}</span>/300</div></div></div>
  ${phBox(FM.photos || (FM.photos = []))}
  ${mp && !fb ? `<div class="opts"><div class="opt"><span>후기로 공개<small>${S.body ? S.body.h + ' · ' + S.body.w + '와 함께 보여요' : ''}</small></span>${swHTML(FM.pub, 'fmPub')}</div></div>` : ''}
  ${FM.id && !fb ? `<div class="pad"><button class="ib" style="width:44px;height:44px;margin:0 auto;display:grid;place-items:center" data-a="cDel" data-v="${FM.id}" aria-label="이 옷 삭제"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5"/></svg></button></div>` : ''}</div><div style="height:100px"></div><div class="dock"><button class="btn pri full" data-a="${fb ? 'fbSave2' : 'fmSave'}">저장</button></div>`;
}

/* 이전 단계형 화면 대신 항상 통합 화면으로 들어가요 */
V.closetAdd = p => {
  if (!p.id && !p.full && typeof CA !== 'undefined' && CA && CA.pid && prodById[CA.pid]) {   // 상품 화면의 "후기 쓰기"로 들어온 경우: 그 상품을 미리 채워 둬요
    const pr = prodById[CA.pid]; FM = newFM(); FM.cat = pr.c; FM.brand = brandById[pr.b].n; FM.name = pr.n; FM.size = CA.size || ''; CA.pid = null;
  }
  return addForm(p);
};
ACT.closetNew = () => { FM = newFM(); if (typeof CA !== 'undefined') CA.pid = null; go('closetAdd', { full: 1 }); };
ACT.caFree = ACT.closetNew;

CHG.afSizeTab = t => { FM.sizeTab = t.value; const y = $('#view').scrollTop; reRender(); $('#view').scrollTop = y; };
INP.afUrl = t => { FM.link = t.value; };
ACT.afLink = async () => {
  const url = (FM.link || '').trim();
  if (!addUrlOk(url)) { FM.linkInfo = { status: 'bad_url' }; reRender(); return; }
  if (!AI.on()) { FM.linkInfo = { status: 'error', msg: '분석 서버가 연결되어 있지 않아요 · 직접 입력해 주세요' }; reRender(); return; }
  const snap = FM; snap.linkBusy = true; snap.linkInfo = null; reRender();
  try {
    let r = await AI.readLink(url, snap.cat); const g = r.name ? guessCat(r.name) : '';
    if (g && g !== snap.cat) { snap.cat = g; snap.parts = {}; r = await AI.readLink(url, g); }
    snap.linkInfo = { status: r.status, name: r.name }; snap.linkChart = r.chart || null; snap.chartDirty = false;
    if (r.name) snap.name = r.name.slice(0, 60);
    if (!r.brand && r.name) r.brand = guessBrand(r.name);   // 상품명 맨 앞 단어가 브랜드인 쇼핑몰이 많아요
    if (r.brand) { const b = BR.find(x => x.n === r.brand || (x.en && x.en.toLowerCase() === r.brand.toLowerCase())); snap.brand = b ? b.n : r.brand; }
    const sizes = Object.keys(r.chart || {}).length ? Object.keys(r.chart) : (r.sizeOptions || []); snap.linkSizes = sizes; snap.sizeTab = sizes.length ? '링크' : snap.sizeTab; if (sizes.length && !sizes.includes(snap.size)) snap.size = '';
    const mp = matchProd(); if (mp) { snap.cat = mp.c; } if (snap.size) { const _f = FM; FM = snap; fmChartFill(); FM = _f; }
    const hit = (r.colors || []).map(c => COLOR_ORD.find(k => String(c).includes(k) || (COLOR_EN[String(c).toLowerCase()] === k))).filter(Boolean); if (hit.length === 1) snap.color = hit[0];
    snap.linkInfo.got = [snap.brand && '브랜드', snap.name && '상품명', sizes.length && '사이즈', hit.length === 1 && '색상'].filter(Boolean);
  } catch (e) { snap.linkInfo = { status: 'error', msg: (e.message || '링크를 읽지 못했어요') }; }
  snap.linkBusy = false; if (FM === snap) { const y = $('#view').scrollTop; reRender(); $('#view').scrollTop = y; }
};


/* ---------- 착용 피드백: 옷 추가와 같은 폼을 써요 ---------- */
function fbHead() {
  const A = S.records.find(r => r.id === FM.fbRid) || {}, ph = S.photos.find(x => x.id === A.chartPhotoId);
  return `<div class="af-sec af-fbh"><div class="row" style="gap:10px;align-items:center"><div class="grow" style="min-width:0"><b class="ellip" style="display:block">${esc(FM.name || FM.brand || '분석한 옷')}</b><span class="xs mute">${esc(FM.brand || '')}${FM.brand ? ' · ' : ''}추천 ${Object.keys(A.chart || {}).length === 1 ? 'FREE' : esc(A.rec || '')} · ${esc(A.date || '')}</span></div>
    ${ph ? `<img class="af-th" src="${ph.src}" alt="올린 사이즈표">` : ''}</div>
    ${A.link ? `<a class="af-lk" href="${esc(A.link)}" target="_blank" rel="noopener noreferrer">상품 링크 열기</a>` : ''}</div>`;
}
const _ba = window.buildAnalysis;
window.buildAnalysis = d => { const A = _ba(d); A.linkSizes = (d.linkSizes || []).slice(); A.linkColors = (d.linkColors || []).slice(); A.chartPhotoId = d.photoId || null; return A; };
const _al = window.applyLink;
window.applyLink = (r, url) => {
  _al(r, url);
  const sz = Object.keys(r.chart || {}).length ? Object.keys(r.chart) : (r.sizeOptions || []);
  M.linkSizes = sz; M.linkColors = r.colors || [];
  if (!(M.avail || []).length && !(r.chart && Object.keys(r.chart).length)) { const ok = sz.filter(x => (typeof SZ !== 'undefined' ? SZ : []).includes(x)); if (ok.length) M.avail = ok; }
};
ACT.fbOpen = t => {
  const A = S.records.find(r => r.id === t.dataset.v); if (!A) return;
  const f = A.fb || {}, back = { 작음: '작아요', 정핏: '맞아요', 여유: '커요' };
  const only = Object.keys(A.chart || {}).length === 1, sizes = only ? ['FREE'] : (A.linkSizes && A.linkSizes.length) ? A.linkSizes : Object.keys(A.chart || {});   // 사이즈가 하나뿐이면 프리 사이즈로 보여요
  FB = { ...newFB(A.cat), rating: f.rating || 0, kw: [...(f.kw || [])] };   // 별점·키워드는 예전 기록을 그대로 보존해요
  FM = { ...newFM(), fbRid: A.id, cat: A.cat, brand: A.brandName && A.brandName !== '브랜드 미입력' ? A.brandName : '', name: A.productName || '', size: f.size || (only || A.free ? (sizes.find(x => /^free$|프리/i.test(x)) || 'FREE') : (A.rec || '')),
    color: f.color || '', fit: back[f.overall] || '맞아요', parts: { ...(f.parts || {}) }, photos: (f.photos || []).map(x => ({ ...x })), memo: f.memo || '', link: A.link || '', linkChart: only ? { FREE: A.chart[Object.keys(A.chart)[0]] } : (A.chart || null), linkSizes: sizes, sizeTab: sizes.length ? '분석한 사이즈' : null };
  FMS.set(FM, JSON.stringify(FM)); go('feedback', { rid: A.id });
};
V.feedback = p => { if (!FM || FM.fbRid !== p.rid) ACT.fbOpen({ dataset: { v: p.rid } }); FB.color = FM.color; FB.photos = FM.photos; FB.memoEdited = !!FM.memo; return addForm({}); };
ACT.fbSave2 = () => {
  const A = S.records.find(r => r.id === FM.fbRid); if (!A) return;
  if (!FM.size.trim()) { toast('입은 사이즈를 골라 주세요'); return; }
  const first = !A.moved;
  A.fb = { color: FM.color || '', rating: FB.rating || 0, size: FM.size.trim(), overall: { 작아요: '작음', 맞아요: '정핏', 커요: '여유' }[FM.fit], parts: { ...FM.parts }, kw: [...(FB.kw || [])], memo: FM.memo.trim(), photos: FM.photos.map(x => ({ ...x })), date: today() };
  moveToCloset(A); save(); toast(first ? '피드백을 저장했어요 · 내 옷장으로 옮겨졌어요' : '피드백을 수정했어요'); FM = null; back();
};

/* ---------- 사이즈표(치수) 입력: 입은/산 사이즈의 부위별 cm. 링크·등록 상품에 표가 있으면 자동으로 채워요 ---------- */
function fmChartInit() {
  if (FM.chart) return; FM.chart = {};
  const c = FM.id && S.closet.find(x => x.id === FM.id), ch = c && typeof vzClosetChart === 'function' ? vzClosetChart(c) : null;
  if (ch) { PARTS[FM.cat].forEach(k => { if (ch[k] != null) FM.chart[k] = ch[k]; }); FM.chartDirty = true; }
}
function fmChartSrc() {
  const mp = matchProd(), a = FM.linkChart && FM.linkChart[FM.size], b = mp && mp.ch && mp.ch[FM.size];
  return a || b || null;
}
function fmChartFill() {
  if (FM.chartDirty) return;
  const src = fmChartSrc(); FM.chart = {};
  if (src) PARTS[FM.cat].forEach(k => { if (src[k] != null) FM.chart[k] = src[k]; });
}
function fmChartOut() {
  const o = {}; (PARTS[FM.cat] || []).forEach(k => { const v = parseFloat(FM.chart && FM.chart[k]); if (isFinite(v) && v > 0) o[k] = v; });
  return Object.keys(o).length ? o : null;
}
function fmChartHTML() {
  const parts = PARTS[FM.cat] || [], src = fmChartSrc(), got = fmChartOut();
  return `<div class="af-sec"><div class="field" style="margin-bottom:0"><label class="f">사이즈표 <b class="af-cn">${esc(FM.size || '사이즈를 먼저 골라 주세요')}</b>${src && !FM.chartDirty ? ' <span class="xs" style="color:var(--c-green)">자동으로 채웠어요</span>' : ''}</label>
    <div class="af-chart">${parts.map(k => `<label><span>${k}</span><div class="unit"><input class="inp num" inputmode="decimal" data-i="fmCh" data-k="${k}" value="${FM.chart && FM.chart[k] != null ? esc(FM.chart[k]) : ''}" placeholder="0" aria-label="${k} cm"><i>cm</i></div></label>`).join('')}</div>
    <p class="xs mute" style="margin:8px 0 0">${got ? '' : '상품 사이즈표 치수(cm)를 적어 주세요. 가슴·허리·힙은 둘레 기준이에요(단면이면 ×2). 내 옷장 비교에 쓰여요.'}</p></div></div>`;
}
INP.fmCh = t => { FM.chart = FM.chart || {}; FM.chart[t.dataset.k] = t.value; FM.chartDirty = true; };
{ const _sz = ACT.fmSize; ACT.fmSize = t => { FM.size = t.dataset.v; fmChartFill(); reRender(); }; const _ct = ACT.fmCat; ACT.fmCat = t => { FM.cat = t.dataset.v; FM.parts = {}; FM.chart = null; FM.chartDirty = false; reRender(); }; }
/* 모두 작성해야 저장돼요 */
{ const _save = ACT.fmSave;
  ACT.fmSave = () => {
    if (FM && !FM.fbRid) {
      const miss = !FM.brand.trim() ? ['브랜드를 입력해 주세요', '#fm-b'] : !FM.name.trim() ? ['상품명을 입력해 주세요', '#fm-n'] : !FM.size.trim() ? ['사이즈를 골라 주세요', '.af-szs'] : !FM.color ? ['색상을 골라 주세요', '.af-colors'] : (PARTS[FM.cat] || []).some(k => !(parseFloat(FM.chart && FM.chart[k]) > 0)) ? ['사이즈표를 모두 입력해 주세요', '.af-chart'] : null;
      if (miss) { toast(miss[0]); const e = $(miss[1]); if (e) { e.classList.add('bad6'); e.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return; }
    }
    return _save();
  };
}
