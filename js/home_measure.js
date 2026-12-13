/* ===== 화면 1: 튜토리얼 · 홈 · 사이즈 측정(2단계) · 분석 결과 ===== */
const ACT = {}, INP = {}, CHG = {};
const topbar = (title, o = {}) => `<div class="topbar"><button class="ib" data-a="${o.act || (o.left === 'close' ? 'backConfirm' : 'back')}" aria-label="뒤로" ${stack.length <= 1 && !o.act ? 'style="visibility:hidden" tabindex="-1"' : ''}>${ico('back')}</button><h2>${esc(title)}</h2><div>${o.right || ''}</div></div>`;
const chipsHTML = (arr, cur, act, extra = '') => arr.map(x => `<button class="chip ${(Array.isArray(cur) ? cur.includes(x) : cur === x) ? 'on' : ''}" data-a="${act}" data-v="${esc(x)}" ${extra}>${esc(x)}</button>`).join('');
const segHTML = (arr, cur, act, cls = '') => `<div class="seg ${cls}">${arr.map(x => `<button class="${cur === x ? 'on' : ''}" data-a="${act}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
const num = v => (v === '' || v == null || isNaN(+v)) ? '' : +v;
const pillV = v => `<span class="pill ${v}">${VLABEL[v]}</span>`;
const stars = n => `<span class="stars" aria-label="별점 ${n}점">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;
const nick = () => S.profile.nick;
const NICKS = ['핏유저', '스타일러', '데일리룩', '옷덕후', '모던핏', '베이직러', '코디왕', '오늘뭐입지'], UIDP = ['fit', 'style', 'daily', 'mood', 'basic', 'wear'];
const nickOfU = k => (DB.NK && DB.NK[k]) || NICKS[hash(k + 'n') % NICKS.length] + (hash(k + 'm') % 90 + 10), uidOf = k => (DB.HD && DB.HD[k]) || UIDP[hash(k) % UIDP.length] + '_' + (hash(k + 'i') % 9000 + 1000);

/* ---------- 바디 프로필 폼(측정 1단계 · 마이핏 공용) ---------- */
let BD = {};
const loadBD = () => { BD = S.body ? { ...S.body } : { h: '', w: '', pref: '기본 핏' }; };
const DETAILS = [['sho', '어깨너비', '어깨'], ['chest', '가슴둘레', '가슴'], ['waist', '허리둘레', '허리'], ['hip', '엉덩이둘레', '힙'], ['thigh', '허벅지둘레', '허벅지'], ['arm', '팔길이', '소매']];
const bdCount = () => DETAILS.filter(d => BD[d[0]] !== undefined && BD[d[0]] !== '' && BD[d[0]] !== null).length;
function bodyFormHTML() {
  const bv = bodyVals(BD), n = bdCount();
  const f = (k, label, unit, ph) => `<div><label class="f" for="bd-${k}">${label}</label><div class="unit"><input id="bd-${k}" class="inp num" inputmode="decimal" data-i="bd" data-k="${k}" value="${esc(BD[k] ?? '')}" placeholder="${ph}"><i>${unit}</i></div></div>`;
  return `<div class="grid2 field">${f('h', '키 *', 'cm', '입력')}${f('w', '몸무게 *', 'kg', '입력')}</div>
  <div class="detail-card field"><div class="row between"><b style="font-size:17px">세부 치수</b><button class="btn s" data-a="measureHow">재는 법 ⓘ</button></div>
    <div class="row mt8" style="gap:10px"><div class="meter grow"><i id="bd-mt" style="width:${n / 6 * 100}%"></i></div><b class="sm num" id="bd-n">${n}/6</b></div>
    <div style="height:12px"></div>
    <div class="grid2">${DETAILS.map(d => f(d[0], d[1], 'cm', '추정 ' + bv[d[2]])).join('')}</div></div>
  <div class="field"><label class="f">선호 핏</label>${segHTML(PREFS, BD.pref || '기본 핏', 'bdPref')}</div>`;
}
INP.bd = t => { BD[t.dataset.k] = t.value; if (t.dataset.k !== 'h' && t.dataset.k !== 'w') { const n = bdCount(); $('#bd-n').textContent = n + '/6'; $('#bd-mt').style.width = n / 6 * 100 + '%'; } };
ACT.bdPref = t => { BD.pref = t.dataset.v; reRender(); };
ACT.measureHow = () => sheet(`<h3>치수 재는 법</h3><div class="list" style="margin:8px -16px 0">${[['어깨너비', '양쪽 어깨 끝점 사이를 일직선으로'], ['가슴둘레', '가슴이 가장 풍만한 곳을 한 바퀴'], ['허리둘레', '배꼽 위 가장 잘록한 곳을 한 바퀴'], ['엉덩이둘레', '엉덩이 가장 튀어나온 곳을 한 바퀴'], ['허벅지둘레', '다리가 갈라지는 지점 바로 아래'], ['팔길이', '어깨 끝에서 손목뼈까지']].map(([a, b]) => `<div class="li" style="padding:10px 16px"><b class="sm" style="width:80px">${a}</b><span class="sm mute">${b}</span></div>`).join('')}</div><button class="btn pri full mt16" data-a="sheetClose">확인</button>`);
ACT.goPhotos = () => { PH = { kind: '사이즈표', f: '전체' }; go('photos'); };
function commitBody() {
  const h = +BD.h, w = +BD.w;
  if (!(h >= 120 && h <= 210) || !(w >= 30 && w <= 150)) { toast('키(120~210)와 몸무게(30~150)를 확인해 주세요'); return false; }
  const nb = { h, w, sho: num(BD.sho), chest: num(BD.chest), waist: num(BD.waist), hip: num(BD.hip), thigh: num(BD.thigh), arm: num(BD.arm), pref: BD.pref || '기본 핏' };
  const same = S.body && ['h', 'w', 'sho', 'chest', 'waist', 'hip', 'thigh', 'arm', 'pref'].every(k => (S.body[k] ?? '') === (nb[k] ?? ''));
  if (!same) { if (S.body) S.bodyHistory.unshift({ ...S.body }); S.bodyHistory = S.bodyHistory.slice(0, 5); nb.updated = today(); } else nb.updated = S.body.updated;
  S.body = nb; seedRecords(); save(); return true;
}

/* ---------- 튜토리얼: 사이즈 측정에 들어가기 전에 따로 한 번 ---------- */
const TUT = [
  { t: '1. 내 바디 프로필을<br>입력해요', d: '키·몸무게와 세부 치수를 한 번 저장해 두면 다음부터 자동으로 불러와요.', i: 'b' },
  { t: '2. 옷의 사이즈표를<br>올려요', d: '브랜드를 고르고 사이즈표 사진을 올리면 AI가 실측을 읽어요. 우리 DB에 있는 상품은 골라서 바로 분석해요.', i: 'c' },
  { t: '3. 사이즈별 의견을<br>확인해요', d: '가장 잘 맞는 사이즈를 먼저 알려주고, 다른 사이즈는 어떤지도 부위별로 볼 수 있어요.', i: 'd' }
];
function tutIllu(k) {
  if (k === 'b') return `<div style="width:236px" class="card pad"><div class="grid2"><div><div class="xs mute">키</div><div class="inp row" style="pointer-events:none">162 cm</div></div><div><div class="xs mute">몸무게</div><div class="inp row" style="pointer-events:none">53 kg</div></div></div><div class="detail-card mt12" style="padding:10px"><div class="b sm">세부 치수 3/6</div><div class="meter mt8"><i style="width:50%"></i></div></div></div>`;
  if (k === 'c') return `<div class="row" style="gap:12px"><div class="ph" style="width:96px;height:130px"><span>이미지</span></div><div class="card" style="width:112px;padding:10px;font-size:11px"><div class="b">브랜드</div><div class="inp" style="height:28px;font-size:11px;display:flex;align-items:center;pointer-events:none">유니</div><div class="mt8 b">유니클로</div><div class="mute">상품 불러오기(선택)</div></div></div>`;
  return `<div style="width:190px">${fitSVG('상의', evalSize('상의', { 어깨: 41, 가슴: 100, 소매: 58, 총장: 62 }, bodyVals({ h: 162, w: 53 }), '기본 핏').rows, 162)}</div>`;
}
let T = { step: 0, hide: false };
V.tutorial = () => {
  const s = T.step, d = TUT[s];
  return `<div class="tut"><div class="row between" style="padding:6px 8px 0 4px"><button class="ib" data-a="back" aria-label="닫기">${ico('close')}</button><span class="xs mute b">${s + 1} / ${TUT.length}</span><button class="link" data-a="tutSkip" style="padding:0 12px">건너뛰기</button></div>
  <div class="illu">${tutIllu(d.i)}</div>
  <div class="pad" style="padding-top:8px;text-align:center"><h1 class="big">${d.t}</h1><p class="sub">${d.d}</p></div>
  <div style="margin-top:auto;padding:16px"><div class="dots" style="margin-bottom:14px">${TUT.map((_, i) => `<i class="${i === s ? 'on' : ''}"></i>`).join('')}</div>
  <button class="row" role="checkbox" aria-checked="${T.hide}" data-a="tutHide" style="background:none;border:0;padding:6px 0;margin:0 auto 10px"><span class="cbx ${T.hide ? 'on' : ''}">${T.hide ? '✓' : ''}</span><span class="sm ink2">다시 보지 않기</span></button>
  <div class="row">${s > 0 ? `<button class="btn flat" data-a="tutPrev" style="width:96px">이전</button>` : ''}<button class="btn pri grow" data-a="tutNext">${s === TUT.length - 1 ? '사이즈 측정 시작하기' : '다음'}</button></div></div></div>`;
};
ACT.tutNext = () => { if (T.step >= TUT.length - 1) finishTutorial(); else { T.step++; render(); } };
ACT.tutPrev = () => { T.step = Math.max(0, T.step - 1); render(); };
ACT.tutSkip = () => finishTutorial();
ACT.tutHide = () => { T.hide = !T.hide; reRender(); };
function finishTutorial() { if (T.hide) { S.tutorialHide = true; save(); } goMeasure(1); }
function showTutorial() { T = { step: 0, hide: false }; stack = [{ v: 'home', p: {} }, { v: 'tutorial', p: {} }]; render(); $('#view').scrollTop = 0; }
function goMeasure(step = 1) { if (!M) M = newM(); M.step = step; loadBD(); stack = [{ v: 'home', p: {} }, { v: 'measure', p: {} }]; render(); $('#view').scrollTop = 0; }
ACT.startMeasure = () => { M = newM(); if (S.tutorialHide) goMeasure(1); else showTutorial(); };
ACT.tutAgain = () => showTutorial();

/* ---------- 홈 ---------- */
let HSZ = 'M';
function brandsRanked() { return BR.map(x => ({ x, st: brandStat(x.id), sim: similarBrandPct(x.id, S.body) })).sort((a, c) => ((c.sim?.pct ?? c.st.pct) - (a.sim?.pct ?? a.st.pct))); }
function brandsBySize(sz) {
  return BR.map(b => { const rs = PR.filter(p => p.b === b.id).flatMap(p => revByProd[p.id] || []).filter(r => r.sz === sz); return { b, n: rs.length, pct: rs.length ? Math.round(rs.filter(r => r.op === '정사이즈').length / rs.length * 100) : 0 }; }).filter(x => x.n >= 3).sort((a, c) => c.pct - a.pct).slice(0, 3);
}
const popularProducts = () => PR.filter(genderOk).sort((a, b) => (revByProd[b.id]?.length || 0) - (revByProd[a.id]?.length || 0) || a.id.localeCompare(b.id)).slice(0, 8);
const dots = p => `<span class="cdots">${(p.col || []).slice(0, 5).map(cdot).join('')}</span>`;
const miniCard = (p, extra) => `<button class="mini" data-a="openProduct" data-v="${p.id}"><div class="ph"><span>이미지</span>${pimg(p.id)}</div><div class="sm b mt8 ellip">${esc(brandById[p.b].n)}</div><div class="sm clamp2">${esc(p.n)}</div><div class="num b" style="margin-top:2px">${won(p.pr)}</div>${ratingLine(p.id) ? `<div class="xs" style="margin-top:2px">${ratingLine(p.id)}</div>` : ''}${extra || ''}</button>`;
const brandCard = ({ x, st, sim }) => { const tn = brandTend(x.id); return `<button class="card bcard" data-a="openBrand" data-v="${x.id}"><span class="logo im">이미지${bimg(x.id)}</span><b class="mt8 ellip" style="display:block">${esc(x.n)}</b><span class="pill ok mt8">체형 일치 ${sim ? sim.pct : st.pct}%</span><span class="pill ${tn.cls}" style="margin-top:4px">${tn.label}</span></button>`; };
const brandRowHTML = ({ x, st, sim }, note) => { const tn = brandTend(x.id); return `<button class="brand-row" data-a="openBrand" data-v="${x.id}"><span class="logo im">이미지${bimg(x.id)}</span><span class="grow"><b>${esc(x.n)}</b><span class="sm mute" style="display:block">${note || (sim ? `비슷한 체형 후기 ${sim.n}건` : `전체 후기 ${st.rv}건`)}</span></span><span class="col" style="align-items:flex-end;gap:4px"><span class="pill ok">체형 일치 ${sim ? sim.pct : st.pct}%</span><span class="pill ${tn.cls}">${tn.label}</span></span></button>`; };
const avgRt = id => { const rs = revByProd[id] || []; return rs.length ? { a: (rs.reduce((x, r) => x + r.rt, 0) / rs.length).toFixed(1), n: rs.length } : null; };
const ratingLine = id => { const r = avgRt(id); return r ? `<span class="rt"><i>★</i> ${r.a} <span class="mute">(${r.n})</span></span>` : ''; };
const QUICK = CATS;
function mySizeCard() {
  const b = S.body, last = {}; [...S.records].sort((x, y) => y.date.localeCompare(x.date)).forEach(r => { if (!last[r.cat]) last[r.cat] = r; });
  const latest = [...S.records].sort((x, y) => y.date.localeCompare(x.date))[0];
  return `<div class="card fill" style="padding:14px"><div class="row between"><b>내 사이즈</b><button class="link" data-a="goMyfit" style="text-decoration:none">${b.h}cm · ${b.w}kg ›</button></div>
  <div class="row" style="gap:8px;margin-top:10px">${['상의', '하의', '원피스'].map(c => `<div style="flex:1;background:var(--s0);border-radius:10px;padding:8px;text-align:center"><div class="xs mute">${c}</div><b style="font-size:17px">${last[c] ? last[c].rec : '–'}</b></div>`).join('')}</div>
  ${latest ? `<button class="link xs" data-a="openRecord" data-v="${latest.id}" style="text-decoration:none;margin-top:10px;display:block;text-align:left">최근 분석 · ${esc(latest.productName || latest.brandName)} · 추천 ${recLabel(latest)} ›</button>` : `<button class="link xs" data-a="startMeasure" style="text-decoration:none;margin-top:10px">아직 분석한 옷이 없어요</button>`}<button class="btn pri full mt12" data-a="startMeasure">사이즈 측정하기</button></div>`;
}
const homeReview = r => { const pr = prodById[r.p], u = DB.U[r.u]; return `<button class="li" data-a="openReview" data-v="${r.id}" style="align-items:flex-start;padding:12px 16px"><span class="avatar sm">이미지</span><span class="grow" style="min-width:0"><span class="row between"><span><b class="sm">${esc(nickOfU(r.u))}</b> <span class="xs mute">${uidOf(r.u)}</span></span>${stars(r.rt)}</span><span class="xs mute" style="display:block">${u[0]}cm · ${u[1]}kg · ${r.sz} 착용 · ${esc(pr.n)}</span><span class="sm" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:3px">${esc(r.t)}</span></span></button>`; };
const szb = sz => sz ? `<span class="szb">${esc(sz)}</span>` : '';
const vdTxt = o => !o ? '' : o.state === 'nofit' ? '맞는 사이즈 없음' : o.state === 'caution' ? `${o.best} · ${o.worst.part} 주의` : `${o.best} 맞아요`;
const vdCls = o => o ? 'v-' + o.state : '';
const pCard = (p, size) => { const o = S.body ? productOutcome(p, S.body) : null; return `<button class="mini" data-a="openProduct" data-v="${p.id}"><div class="ph"><span>이미지</span>${pimg(p.id)}</div><div class="bn6">${esc(brandById[p.b].n)}</div><div class="sm clamp2">${esc(p.n)}</div><div class="num b" style="margin-top:2px">${won(p.pr)}</div>${o ? `<div class="vd ${vdCls(o)}">${vdTxt(o)}</div>` : ''}</button>`; };
const br = t => esc(t).replace(/\n/g, '<br>');
/* 홈 배너: 누구에게나 같은 테마 추천 (체형과 무관). 사진은 asset/banners/<id>.webp, 없으면 대표 상품 이미지 */
const BANNERS = [
  { id: 'knit', t: '포근한 니트\n베스트 추천', color: 'pink', photo: true, pl: { sc: '니트' } },
  { id: 'outer', t: '겨울 아우터\n베스트 추천', color: 'blue', kind: '패딩', pl: { c: '아우터' } },
  { id: 'denim', t: '데일리로 입기 좋은\n데님 팬츠 추천', color: 'yellow', photo: true, pl: { sc: '데님 팬츠' } },
  { id: 'hood', t: '편안한 후드\n베스트 추천', color: 'yellow', kind: '후드 티셔츠', pl: { sc: '후드 티셔츠' } },
  { id: 'newbr', t: '새로 입점한\n브랜드 모아보기', color: 'blue', kind: '블루종', brand: true }
];
const bnBrands = x => { if (x.brand) return BR.slice(-2).map(b => b.n); const m = {}; PR.filter(p => (!x.pl.c || p.c === x.pl.c) && (!x.pl.sc || p.sc === x.pl.sc)).forEach(p => { m[p.b] = (m[p.b] || 0) + (revByProd[p.id] || []).length + 1; }); return Object.entries(m).sort((a, c) => c[1] - a[1]).slice(0, 2).map(([id]) => brandById[id].n); };
function bannerHTML() {
  const card = (x, i) => { const bs = bnBrands(x), pic = kindSrc(x.kind || ''); return `<button class="hb-s ${x.color}${x.photo ? ' img' : ''}" data-a="openBn" data-v="${i}"${x.photo ? ` style="--bg:url(../asset/banners/${x.id}.webp)"` : ''}>${!x.photo && pic ? `<img class="hb-pi" src="${pic}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span class="hb-t">${br(x.t)}</span><span class="hb-sub">${esc(bs.join(', '))}</span></button>`; };
  return `<div class="bnr6"><div class="hb-track" id="hb-track">${BANNERS.map(card).join('')}</div><div class="hb-ctl"><button class="hb-ar" id="hb-prev" aria-label="이전 배너">${ico('back', 'ico')}</button><span class="hb-n" id="hb-n">1 / ${BANNERS.length}</span><button class="hb-ar" id="hb-next" aria-label="다음 배너">${ico('chev', 'ico')}</button></div></div>`;
}
ACT.openBn = t => { const x = BANNERS[+t.dataset.v]; if (x.brand) { BF = { ...BF, tab: 'brand', q: '', letter: null, liked: false }; tab('brand'); } else { PL = newPL(x.pl); go('plist'); } };
let hbTimer = null;
V['home$after'] = () => {
  const t = $('#hb-track'), n = $('#hb-n'); clearInterval(hbTimer); if (!t || !n) return;
  const total = t.children.length, idx = () => Math.round(t.scrollLeft / t.clientWidth), go2 = i => t.scrollTo({ left: ((i % total) + total) % total * t.clientWidth, behavior: 'smooth' });
  t.onscroll = () => { n.textContent = (idx() + 1) + ' / ' + total; };
  /* < > 버튼으로 넘기기 (터치는 옆으로 밀기) */
  const pv = $('#hb-prev'), nx = $('#hb-next'); let hover = false, hold = 0;
  const step = d => { hold = Date.now(); go2(idx() + d); };
  if (pv) pv.onclick = () => step(-1); if (nx) nx.onclick = () => step(1);
  /* 자동 전환 5초 (마우스를 올렸거나 방금 직접 넘겼으면 쉼) */
  t.onmouseenter = () => hover = true; t.onmouseleave = () => hover = false;
  hbTimer = setInterval(() => { if (!document.body.contains(t)) { clearInterval(hbTimer); return; } if (!hover && Date.now() - hold > 8000) go2(idx() + 1); }, 5000);
};
ACT.openColl = t => go('collection', { id: t.dataset.v });
V.collection = p => {
  const c = COLLS.find(x => x.id === p.id), list = collections()[p.id] || [], b = S.body;
  return `${topbar(c.t.replace('\n', ' '))}
  <div class="pad" style="padding-bottom:4px"><span class="sm mute">${b ? `${b.h} · ${b.w} 기준 ` : ''}${list.length}개</span></div>
  <div class="cgrid">${list.slice(0, 40).map(x => pCard(x.p, x.size)).join('') || '<div class="empty">상품이 없어요</div>'}</div><div style="height:24px"></div>`;
};
function myBlock() {
  const b = S.body;
  if (!b) return `<div class="blk blue"><b class="blk-t">내 사이즈</b>
    <div class="row" style="gap:8px;margin-top:12px"><div class="unit grow"><input id="hq-h" class="inp num" inputmode="numeric" aria-label="키" data-i="hq" data-k="h" value="${esc(HQ.h)}" placeholder="키"><i>cm</i></div><div class="unit grow"><input id="hq-w" class="inp num" inputmode="numeric" aria-label="몸무게" data-i="hq" data-k="w" value="${esc(HQ.w)}" placeholder="몸무게"><i>kg</i></div></div>
    <button class="btn pri full mt12" data-a="hqSave">내 사이즈 보기</button></div>`;
  const last = {}; [...S.records].sort((x, y) => y.date.localeCompare(x.date)).forEach(r => { if (!last[r.cat]) last[r.cat] = r; });
  const sz = c => (last[c] ? last[c].rec : '–');
  return `<div class="blk blue row between"><button class="blk-main" data-a="goMyfit"><b class="blk-num">${b.h} · ${b.w}</b><span class="blk-sub">상의 ${sz('상의')} · 하의 ${sz('하의')} · 아우터 ${sz('아우터')}</span></button><button class="btn pri" data-a="startMeasure">측정 →</button></div>`;
}
const talkRow = r => { const u = DB.U[r.u]; return `<button class="talk" data-a="openReview" data-v="${r.id}"><span class="xs mute">${u[0]} · ${u[1]} · ${esc(r.sz)}</span><span class="talk-t">${esc(r.t)}</span><span class="xs mute">답글 <b style="color:var(--ink)">${repN(r)}</b></span></button>`; };
const topTalks = (n = 3) => RV.filter(r => genderOk(prodById[r.p] || {})).map(r => ({ r, n: repN(r) })).sort((a, c) => c.n - a.n || a.r.id.localeCompare(c.r.id)).slice(0, n).map(x => x.r);
V.home = () => {
  const b = S.body, pp = personalProducts(8);
  const top = (() => { const l = [...S.records].sort((x, y) => y.date.localeCompare(x.date)).find(r => r.cat === '상의'); return l ? l.rec : 'M'; })();
  const bs = brandsBySize(top);
  return `${bannerHTML()}${myBlock()}
  <div class="sec" style="padding-top:28px"><div class="sec-h"><h3>${b ? '나와 같은 체형이 산 옷' : '인기 상품'}</h3><button class="link" data-a="plGo" data-pl="${esc(JSON.stringify({}))}">전체</button></div></div>
  ${b ? (pp.length ? carousel('pp', pp.map(x => pCard(x.p, x.size)).join('')) : '<div class="empty" style="padding:16px">비슷한 체형의 후기가 아직 부족해요</div>') : carousel('pop', popularProducts().map(p => pCard(p)).join(''))}
  ${bs.length ? `<div class="sec" style="padding-top:28px"><div class="sec-h"><h3>${top}으로 입기 좋은 브랜드</h3><button class="link" data-a="goTab" data-v="brand">전체</button></div></div><div class="list" style="margin:0 4px">${bs.map(r => `<button class="brand-row" data-a="openBrand" data-v="${r.b.id}"><span class="logo im">이미지${bimg(r.b.id)}</span><span class="grow"><b>${esc(r.b.n)}</b></span><span class="chev">${ico('chev', 'ico')}</span></button>`).join('')}</div>` : ''}
  ${typeof communityHomeHTML === 'function' ? communityHomeHTML() : ''}
  <div style="height:24px"></div>`;
};
let HQ = { h: '', w: '' };
INP.hq = t => { HQ[t.dataset.k] = t.value.replace(/\D/g, ''); };
ACT.hqSave = () => {
  const h = +HQ.h, w = +HQ.w;
  if (!(h >= 120 && h <= 210) || !(w >= 30 && w <= 150)) { toast('키(120~210)와 몸무게(30~150)를 확인해 주세요'); return; }
  S.body = { h, w, pref: '기본 핏', updated: today() }; seedRecords(); save(); toast('내 체형에 맞춰 추천을 준비했어요'); render();
};
ACT.homeSearch = () => { PL = newPL(); go('plist'); const i = $('#plq'); if (i) i.focus(); };
ACT.goStyleSet = () => { PF = { ...S.profile, styles: [...S.profile.styles] }; go('styles'); };
ACT.carGo = t => { const [id, d] = t.dataset.v.split('|'), h = $('#car-' + id) || $('#' + id); if (h) h.scrollBy({ left: +d * h.clientWidth * .8, behavior: 'smooth' }); };
ACT.hSize = t => { HSZ = t.dataset.v; reRender(); };
ACT.goMyfit = () => { loadBD(); go('myfit'); };
ACT.goBodyForm = () => ACT.goMyfit();
ACT.goTab = t => tab(t.dataset.v);
ACT.goHome = () => tab('home');
ACT.goLikes = () => { if (stack.at(-1).v !== 'likes') go('likes'); };

/* ---------- 사이즈 측정 ---------- */
let M = null;
const newM = (step = 1) => ({ step, cat: '상의', catSet: false, brandId: null, brandFree: false, brandManual: false, brandText: '', productId: null, name: '', link: '', photo: null, photoId: null, cutout: null, cutBusy: false, cutMsg: '', imgs: [], size: 'M', avail: [], linkInfo: null, linkChart: null, linkBusy: false, free: false, rows: {}, touched: false, open: false });
const mRows = () => PARTS[M.cat].filter(p => M.rows[p] !== undefined && M.rows[p] !== '').length;
const linkOk = () => /^https?:\/\/[^\s]+\.[^\s]+$/i.test((M.link || '').trim());
function mReady() { return !!(M.brandId || M.brandFree || M.brandManual || M.brandText.trim()) && (M.catSet || !!M.productId || linkOk()) && !!(M.photo || M.productId || (M.linkChart && Object.keys(M.linkChart).length) || (typeof AI !== 'undefined' && AI.on() && linkOk())); }
const stepper = s => `<div class="stepper"><button class="${s === 1 ? 'on' : 'done'}" data-a="mStep" data-v="1">1 사이즈 입력</button><button class="${s === 2 ? 'on' : ''}" data-a="mStep" data-v="2">2 옷 입력</button><div>3 결과</div></div>`;
V.measure = () => {
  if (!M) M = newM();
  if (M.step === 1) {
    return `${topbar('사이즈 측정')}${stepper(1)}<div class="pad"><h1 class="big">내 몸 정보</h1><div class="mt16">${bodyFormHTML()}</div></div>
    <div class="dock"><button class="btn pri full" data-a="mNext">다음 · 옷 입력</button></div>`;
  }
  const prods = M.brandId ? PR.filter(p => p.b === M.brandId && p.c === M.cat) : [], parts = PARTS[M.cat], prod = M.productId ? prodById[M.productId] : null;
  return `${topbar('사이즈 측정', { act: 'mBack' })}${stepper(2)}
  <div class="pad" style="padding-bottom:8px">
  <div class="card fill row between" style="padding:11px 14px"><span class="sm"><b>내 신체</b> ${S.body ? `${S.body.h}cm · ${S.body.w}kg · ${esc(S.body.pref)}` : '미입력'}</span><button class="link" data-a="mStep" data-v="1">수정</button></div>
  <div class="field mt16"><label class="f" for="mlink">상품 링크 <span class="mute b sm">붙여넣으면 브랜드·상품명을 자동으로 채워요</span></label><div class="row" style="gap:8px"><input id="mlink" class="inp grow" inputmode="url" data-i="mM" data-k="link" value="${esc(M.link)}" placeholder="https://…  붙여넣기"><button class="btn s flat" data-a="mLinkGo" ${M.linkBusy ? 'disabled' : ''} style="flex:none">${M.linkBusy ? '읽는 중' : '불러오기'}</button></div><div id="mlink-st" class="xs mute" style="margin-top:6px" role="status">${linkStatusHTML()}</div></div>
  <div class="field mt16"><label class="f">옷 종류</label><div class="chips">${chipsHTML(CATS, M.catSet || M.productId ? M.cat : '', 'mCat')}</div>${M.catSet || M.productId || linkOk() ? '' : '<p class="xs" style="margin:6px 0 0;color:var(--bad,#d33)">옷 종류를 골라 주세요 · 표 읽기에 꼭 필요해요</p>'}</div>
  <div class="field" style="position:relative"><label class="f" for="ta">브랜드</label>
    <div class="search"><input id="ta" class="inp" autocomplete="off" placeholder="${M.brandManual ? '브랜드명을 직접 입력 (모르면 비워두세요)' : '브랜드 검색 · 눌러서 목록 보기 (예: ㅇㄴㅋㄹ)'}" data-i="ta" value="${esc(M.brandText)}" onfocus="taShow()">${ico('search')}</div>
    <div id="ta-list" hidden></div>
    ${M.brandManual ? '<button class="link" data-a="taBackList" style="margin-top:8px;text-decoration:none">‹ 목록에서 고르기</button>' : ''}
    </div>
  ${M.productId ? '' : `<div class="field"><label class="f" for="mname">상품명 <span class="mute b sm">링크를 읽으면 자동으로 채워져요</span></label><input id="mname" class="inp" autocomplete="off" data-i="mName" value="${esc(M.name)}" placeholder="상품명"></div>`}
  ${cutFieldHTML()}
  ${prods.length ? `<div class="field"><label class="f" for="msel">등록된 상품 불러오기 <span class="mute b sm">선택</span></label><select id="msel" class="inp" data-c="mProd"><option value="">다른 사이트의 상품이에요 (사이즈표 사진을 올릴게요)</option>${prods.map(p => `<option value="${p.id}" ${M.productId === p.id ? 'selected' : ''}>${esc(p.n)}</option>`).join('')}</select></div>` : ''}
  ${M.productId && prod ? `<div class="card fill row" style="padding:10px 12px;gap:10px;margin-bottom:16px"><span class="ph" style="width:40px;height:48px;flex:none"><span>이미지</span>${pimg(prod.id)}</span><span class="grow sm"><b>${esc(prod.n)}</b><br><span class="mute">${won(prod.pr)}</span></span></div>` : `
  <div class="field"><div class="row between" style="margin-bottom:5px"><label class="f" style="margin:0">사이즈표 사진 <button class="info" data-a="photoInfo" aria-label="어떤 사진을 올리면 되나요?">i</button></label><span class="pill tight">필수</span></div>
    <label class="upload" for="mphoto" style="cursor:pointer">${M.photo ? `<img src="${M.photo}" alt="첨부한 사이즈표">` : `<span>${ico('plus', 'ico')}<br><b>사이즈표 사진 올리기</b><br><span class="xs mute">표 전체와 사이즈 이름이 보이게 캡처해 주세요</span></span>`}</label>
    <input id="mphoto" type="file" accept="image/*" hidden data-c="mPhoto">${M.photo ? `<button class="link mt8" data-a="mPhotoDel">사진 지우기</button>` : ''}</div>
  <p class="xs mute" style="margin:4px 0 0">읽은 치수는 결과 화면에서 확인하고 고칠 수 있어요.</p>
  <button class="link mt8" data-a="mManual" style="text-decoration:none">사이즈표 사진 없이 직접 입력하기 ›</button>
  `}</div>
  <div class="dock"><button id="mgo" class="btn pri full" data-a="mGo" ${mReady() ? '' : 'disabled'}>사이즈 분석하기</button></div>`;
};
ACT.mStep = t => { const s = +t.dataset.v; if (s === 2 && M.step === 1 && !commitBody()) return; M.step = s; if (s === 1) loadBD(); reRender(); $('#view').scrollTop = 0; };
ACT.mNext = () => { if (!commitBody()) return; M.step = 2; render(); $('#view').scrollTop = 0; };
ACT.mBack = () => { if (M.step === 2) { M.step = 1; loadBD(); render(); $('#view').scrollTop = 0; } else back(); };
ACT.sheetClose = () => closeSheet();
const mUpdate = () => { const g = $('#mgo'); if (g) g.disabled = !mReady(); };
ACT.mCat = t => { M.cat = t.dataset.v; M.catSet = true; M.productId = null; M.rows = {}; M.touched = false; reRender(); };
ACT.mSimilar = () => { const A = CUR || {}; PL = newPL({ c: A.cat || M.cat, fo: !!S.body }); go('plist'); };
/* 옷 사진(누끼): 찍거나 올리면 배경을 지워서 결과 화면의 이미지칸·상품 실측 카드에 써요 */
const CAM_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 8h2.2l1.2-2.2a1 1 0 0 1 .87-.5h5.46a1 1 0 0 1 .87.5L16.3 8h3.2A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-8A1.5 1.5 0 0 1 4.5 8Z"/><circle cx="12" cy="13.2" r="3.7"/><circle cx="12" cy="13.2" r="1.3" fill="currentColor" stroke="none"/><path d="M17.7 10.8h.01" stroke-width="2.2"/></svg>';
const cutFieldHTML = () => {
  const c = M.cutout, busy = M.cutBusy;
  return `<div class="field"><label class="f">옷 사진</label>
  <div class="cutf"><label class="cutf-l ${busy ? 'dis' : ''}" for="mcut"><span class="cutf-th">${c ? `<img src="${c.src}" alt="옷 사진">` : CAM_IC}${c ? '' : '<i class="cutf-pl">+</i>'}</span>
    <span class="grow"><b class="sm" style="display:block">${busy ? '처리 중이에요' : c ? (c.cut ? '배경을 지웠어요' : '원본 사진으로 올렸어요') : '옷 사진을 올려 주세요'}</b><span id="mcut-st" class="xs mute" style="display:block;margin-top:2px">${busy ? esc(M.cutMsg) : c ? (c.cut ? '눌러서 다른 사진으로 바꿀 수 있어요' : '배경 제거에 실패했어요 · 눌러서 다시 올려 보세요') : '평평한 곳에 펼쳐서 찍으면 더 잘 잘려요'}</span></span></label>
    ${c && !busy ? `<button class="ib" data-a="mCutDel" aria-label="옷 사진 지우기">${ico('trash')}</button>` : ''}</div>
  <input id="mcut" type="file" accept="image/*" hidden data-c="mCut" ${busy ? 'disabled' : ''}></div>`;
};
ACT.mCutDel = () => { M.cutout = null; reRender(); };
CHG.mCut = async t => {
  const f = t.files[0]; t.value = ''; if (!f || M.cutBusy) return;
  const snap = M; snap.cutBusy = true; snap.cutMsg = '사진을 읽는 중…'; reRender();
  try {
    const r = await window.fsCutout.run(f, m => { snap.cutMsg = m; if (M === snap) { const e = $('#mcut-st'); if (e) e.textContent = m; } });
    snap.cutout = r; if (!r.cut) toast('배경을 지우지 못해 원본 사진으로 올렸어요');
  } catch (e) { toast('사진을 읽지 못했어요. 다른 사진으로 다시 시도해 주세요'); }
  snap.cutBusy = false; if (M === snap) reRender();
};
ACT.mPhotoDel = () => { if (M.photoId) delPhoto(M.photoId); M.photo = null; M.photoId = null; reRender(); };
ACT.photoInfo = () => sheet(`<h3>사이즈표는 이렇게 올려요</h3><div class="list" style="margin:8px -16px 0">
  <div class="li" style="align-items:flex-start"><span class="pill dark">필수</span><div><b>사이즈표 캡처</b><p class="sm mute" style="margin:2px 0 0">상품 상세 하단의 "사이즈 정보" 표를 캡처해요. 모든 사이즈의 실측과 사이즈 이름이 보이게 찍어 주세요.</p></div></div>
  <div class="li" style="align-items:flex-start"><span class="pill gray">예외</span><div><b>등록된 상품은 생략돼요</b><p class="sm mute" style="margin:2px 0 0">"등록된 상품 불러오기"에서 고르면 사이즈표를 자동으로 가져와요.</p></div></div>
  <div class="li" style="align-items:flex-start"><span class="pill gray">확인</span><div><b>읽은 값은 결과에서 고쳐요</b><p class="sm mute" style="margin:2px 0 0">틀리게 읽었다면 결과 화면의 "실측 수정"에서 고치고 다시 분석할 수 있어요.</p></div></div></div>
  <button class="btn pri full mt16" data-a="sheetClose">확인</button>`);
INP.mM = t => { M[t.dataset.k] = t.value; if (t.dataset.k === 'link' && M.linkInfo && M.linkInfo.url !== t.value.trim()) { M.linkInfo = null; M.linkChart = null; const e = $('#mlink-st'); if (e) e.textContent = ''; mUpdate(); } };
/* 상품명으로 옷 종류 추측: 링크의 상품명에 '팬츠·바지' 같은 말이 있으면 그 종류로 읽어요 */
const guessCat = n => { n = String(n || ''); return /(원피스|드레스|점프수트)/.test(n) ? '원피스' : /(팬츠|바지|슬랙스|데님|청바지|레깅스|조거|스커트|치마|쇼츠|반바지|부츠컷)/.test(n) ? '하의' : /(자켓|재킷|점퍼|코트|패딩|가디건|블루종|무스탕|야상|집업|후리스|아우터)/.test(n) ? '아우터' : /(티셔츠|셔츠|니트|맨투맨|후드|스웨터|블라우스|나시|폴로|티\b)/.test(n) ? '상의' : ''; };
window.readLinkSmart = async (url, snap) => {
  let r = await AI.readLink(url, snap.cat); const g = r.name ? guessCat(r.name) : '';
  if (!snap.catSet && g) { if (g !== snap.cat) { snap.cat = g; snap.rows = {}; r = await AI.readLink(url, g); } snap.catSet = true; }
  return r;
};
/* 링크 불러오기: 상품명·브랜드를 채우고, 사이즈표를 읽으면 그걸로 분석해요. 못 읽어도 링크는 기록에 남아요 */
function linkStatusHTML() {
  const i = M.linkInfo; if (M.linkBusy) return '상품 페이지를 읽는 중이에요… (최대 30초)'; if (!i) return '';
  const nm = i.name ? `“${esc(i.name)}” ` : '';
  if (i.status === 'ok') return `✓ ${nm}· 사이즈표를 읽었어요 (${Object.keys(M.linkChart || {}).join(' · ')})`;
  if (i.status === 'no_chart') return `${nm}상품명만 가져왔어요. 사이즈표는 못 읽었어요 · 사이즈표 사진을 올리거나 직접 입력해 주세요`;
  if (i.status === 'blocked') return '이 사이트는 페이지를 열 수 없었어요. 링크는 기록에 저장해 둘게요 · 사이즈표 사진을 올리거나 직접 입력해 주세요';
  if (i.status === 'bad_url') return '링크 주소를 확인해 주세요 (https:// 로 시작해야 해요)';
  return esc(i.msg || '링크를 읽지 못했어요');
}
function applyLink(r, url) {
  M.linkInfo = { status: r.status, name: r.name, brand: r.brand, url }; M.linkChart = r.status === 'ok' ? r.chart : null;
  if (r.name && !M.name.trim()) M.name = r.name.slice(0, 60);
  if (!r.brand && r.name && typeof guessBrand === 'function') r = { ...r, brand: guessBrand(r.name) };
  if (r.brand && !M.brandId && !M.brandText.trim()) { M.brandFree = false; const b = BR.find(x => x.n === r.brand || (x.en && x.en.toLowerCase() === r.brand.toLowerCase())); if (b) { M.brandId = b.id; M.brandText = b.n; } else { M.brandText = r.brand; } }
}
ACT.mLinkGo = async () => {
  const url = (M.link || '').trim(); if (!linkOk()) { M.linkInfo = { status: 'bad_url', url }; reRender(); return; }
  if (!AI.on()) { M.linkInfo = { status: 'error', url, msg: '분석 서버가 연결되어 있지 않아요 · 링크는 기록에 저장돼요' }; reRender(); return; }
  M.linkBusy = true; M.linkInfo = null; reRender(); const snap = M;
  try { applyLink(await readLinkSmart(url, snap), url); }
  catch (e) { snap.linkInfo = { status: 'error', url, msg: e.message + ' · 링크는 기록에 저장돼요' }; }
  snap.linkBusy = false; if (M === snap) reRender();
};
INP.mRow = t => { M.rows[t.dataset.k] = t.value; M.touched = true; mUpdate(); };
CHG.mPhoto = t => { const f = t.files[0]; if (f) readChartPhoto(f, d => { if (!d) return; if (M.photoId) delPhoto(M.photoId); M.photo = d; M.photoId = addPhoto('사이즈표', d); save(); reRender(); }); };
function fillFromProduct() { const p = prodById[M.productId]; M.rows = {}; if (p?.ch?.[M.size]) PARTS[M.cat].forEach(k => { if (p.ch[M.size][k] != null) M.rows[k] = p.ch[M.size][k]; }); }
CHG.mProd = t => { M.productId = t.value || null; if (M.productId) { M.cat = prodById[M.productId].c; M.catSet = true; } M.touched = false; M.rows = {}; if (M.productId) { M.name = prodById[M.productId].n; fillFromProduct(); M.open = true; } reRender(); };
function setDemoM(step = 2) { M = newM(step); M.cat = '상의'; M.catSet = true; const ub = BR.find(b => b.n === '유니클로') || BR[0]; M.brandId = ub.id; M.brandText = ub.n; M.productId = PR.find(p => p.b === ub.id && p.c === '상의').id; M.size = 'M'; fillFromProduct(); M.open = true; }
ACT.mDemo = () => { setDemoM(2); reRender(); };
// 브랜드 자동완성(검색하면 아래 목록이 필터링됨)
function taList() {
  const q = M.brandText, cnt = id => PR.filter(p => p.b === id && p.c === M.cat).length;
  const hits = BR.map(b => ({ b, m: findIn(b.n, q) || findIn(b.en, q) })).filter(x => !q.trim() || x.m);
  let h = hits.slice(0, 6).map(({ b }) => `<button data-a="taPick" data-v="${b.id}"><span class="logo im" style="width:34px;height:34px;font-size:12px;border-radius:9px">이미지${bimg(b.id)}</span><span class="grow"><b>${hl(b.n, q)}</b> <span class="xs mute">${esc(b.en)}</span></span><span class="xs mute">${M.cat} ${cnt(b.id)}개</span></button>`).join('');
  if (!h && q.trim()) h = '<div class="ta-none">목록에 없는 브랜드예요</div>';
  const free = '<button data-a="taFree"><span class="grow"><b>직접 입력하기</b> <span class="xs mute">목록에 없거나 브랜드를 몰라요</span></span><span class="xs mute">✎</span></button>';
  return free + h;
}
window.taShow = () => { if (window._taSkip) { window._taSkip = false; return; } const l = $('#ta-list'); if (!l) return; if (M.brandManual) { l.hidden = true; return; } const h = taList(); l.className = 'ta-list'; l.innerHTML = h; l.hidden = !h; };
INP.mName = t => { M.name = t.value; };
ACT.taFree = () => { M.brandManual = true; M.brandFree = false; M.brandId = null; M.productId = null; reRender(); const i = $('#ta'); if (i) i.focus(); };
ACT.taBackList = () => { M.brandManual = false; M.brandText = ''; M.brandId = null; reRender(); };
ACT.brandFree = () => { const on = !(M.brandFree && !M.brandText.trim()); M.brandFree = on; if (on) { M.brandId = null; M.brandText = ''; M.productId = null; } reRender(); };
INP.ta = t => { M.brandText = t.value; M.brandFree = false; M.brandId = null; M.productId = null; taShow(); mUpdate(); };
ACT.taPick = t => { const b = brandById[t.dataset.v]; M.brandFree = false; M.brandId = b.id; M.brandText = b.n; M.productId = null; M.rows = {}; reRender(); };
document.addEventListener('click', e => { const l = $('#ta-list'); if (l && !l.hidden && !e.target.closest('#ta-list') && e.target.id !== 'ta') l.hidden = true; });
ACT.mGo = () => { if (mReady()) runAnalysis(); };
function runAnalysis() { CUR = buildAnalysis(M); RT = 'viz'; RE = CUR.source === 'sample'; go('analyzing', { next: { v: 'result', p: {} } }); }

/* ---------- 분석 중(처음 분석과 다시 분석에서 공용) ---------- */
const AN_STEPS = ['사이즈표를 찾는 중', '부위별 실측을 읽는 중', '내 신체와 비교하는 중', '사이즈별 의견을 만드는 중'];
V.analyzing = p => `<div class="anl"><div class="scan"><svg viewBox="0 0 300 440" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      <g stroke-width="5">
        <ellipse cx="150" cy="42" rx="19" ry="23"/><path d="M142 64 L141 83 M158 64 L159 83"/>
        <path d="M141 83 C122 87 104 93 98 107 C96 131 106 160 114 184 C118 197 112 214 108 233 L192 233 C188 214 182 197 186 184 C194 160 204 131 202 107 C196 93 178 87 159 83"/>
        <path d="M98 107 C88 141 82 189 74 255 L86 259 C94 214 104 176 112 150 M202 107 C212 141 218 189 226 255 L214 259 C206 214 196 176 188 150"/>
        <path d="M108 233 C106 292 108 362 106 422 L132 422 C134 362 141 292 150 254 C159 292 166 362 168 422 L194 422 C192 362 194 292 192 233"/>
        <path d="M76 266 q-3 12 0 22 M224 266 q3 12 0 22" stroke-width="4"/>
      </g>
      <g stroke-width="2.4" stroke-dasharray="5 6">
        <path class="an-gl g1" d="M62 107 H238"/><path class="an-gl g2" d="M70 152 H230"/><path class="an-gl g3" d="M84 192 H216"/><path class="an-gl g4" d="M86 233 H214"/>
      </g>
      <g stroke-width="2.4">
        <path d="M62 101 v12 M238 101 v12 M70 146 v12 M230 146 v12 M84 186 v12 M216 186 v12 M86 227 v12 M214 227 v12"/>
        <path d="M150 128 C142 136 140 150 144 160 M150 128 C158 136 160 150 156 160" stroke-dasharray="3 5"/>
      </g>
      <g fill="currentColor" stroke="none"><circle cx="150" cy="107" r="3.5"/><circle cx="150" cy="152" r="3.5"/><circle cx="150" cy="192" r="3.5"/><circle cx="150" cy="233" r="3.5"/><circle cx="150" cy="38" r="2" opacity=".6"/></g>
    </g></svg></div>
  <h2 class="rs-t" style="margin:22px 0 4px">${p.again ? '다시 분석 중' : '분석 중'}</h2><div style="margin-top:18px;text-align:left">${AN_STEPS.map((s, i) => `<div class="chk" id="an${i}"><i></i>${s}</div>`).join('')}</div></div>`;
let anTimers = [];
V['analyzing$after'] = p => {
  anTimers.forEach(clearTimeout); anTimers = [];
  AN_STEPS.forEach((_, i) => anTimers.push(setTimeout(() => { const e = $('#an' + i); if (e) { e.classList.add('on'); e.firstChild.textContent = '✓'; } }, 450 + i * 600)));
  anTimers.push(setTimeout(() => { if (stack.at(-1).v === 'analyzing') { const nx = p.next || { v: 'result', p: {} }; replaceTop(nx.v, nx.p); } }, 450 + AN_STEPS.length * 600 + 300));
};

/* ---------- 분석 결과 ---------- */
let CUR = null, RT = 'viz', RE = false;
const SRC = { manual: '직접 입력·수정한 실측', product: '우리 DB 사이즈표', sample: '예시 사이즈표 (사진은 읽지 않았어요)', ai: 'AI가 읽은 사이즈표' };
function summarize(ev, sel, rec) {
  const bad = ev.rows.filter(r => r.v !== 'ok' && r.v !== 'na');
  const head = sel === rec ? `${sel} 사이즈가 가장 잘 맞아요. ` : `${sel} 사이즈는 추천(${rec})과 달라요. `;
  if (!bad.length) return head + '비교한 모든 부위가 적당해요.';
  return head + bad.map(r => `${r.part}${iga(r.part)} ${partWord(r)}.`).join(' ');
}
const persText = A => { const e = Object.entries(A.pers?.shift || {}); return e.length ? e.map(([k, v]) => `${k} ${v > 0 ? '더 여유롭게' : '더 몸에 맞게'}`).join(' · ') : ''; };
const partRowHTML = r => {
  const bad = isBad(r), word = r.len ? (r.v === 'short' ? '짧아요' : r.v === 'long' ? '길어요' : '적당') : partWord(r);
  return `<div class="prow"><span class="prow-k">${r.part}</span><span class="pbar"><i class="pband"></i><i class="pdot ${bad ? 'bad' : ''}" style="left:${barPos(r)}%"></i></span><span class="prow-v"><b class="${bad ? 'bad' : ''}">${bad ? word : '적당'}</b><span class="xs mute">${r.ease != null ? sgn(r.ease) : sgn(r.diff ?? 0)}cm</span></span></div>`;
};
V.result = p => {
  const A = p.rid ? S.records.find(r => r.id === p.rid) : CUR; if (!A) return '<div class="empty">분석 결과가 없어요</div>';
  const fromRec = !!p.rid, o = analysisOutcome(A); if (!o) return '<div class="empty">분석 결과가 없어요</div>';
  const tx = outcomeText(o), sel = A.sel && o.evs[A.sel] ? A.sel : o.best, ev = o.evs[sel], pr = A.productId ? prodById[A.productId] : null, site = brandById[A.brandId]?.site || '';
  const neigh = o.state === 'nofit' ? [] : [SZ[SZ.indexOf(o.best) - 1], SZ[SZ.indexOf(o.best) + 1]].filter(s => s && A.chart[s]).map(s => neighborText(o, A.cat, s)).filter(Boolean);
  const sims = pr ? similarReviews(pr.id, A.body) : [];
  const alts = o.state === 'nofit' ? PR.filter(x => x.c === A.cat && x.id !== A.productId && (!pr || x.sc === pr.sc) && genderOk(x)).map(x => ({ x, oc: productOutcome(x, A.body) })).filter(y => y.oc && y.oc.state === 'fit').sort((a, c) => (revByProd[c.x.id]?.length || 0) - (revByProd[a.x.id]?.length || 0)).slice(0, 3) : [];
  const buyLink = o.state !== 'nofit' && site ? (cls, st = '') => `<a class="btn ${cls}" href="${esc(site)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;${st}">${o.single ? '구매하러 가기' : o.best + '로 구매하기'} →</a>` : null;
  const dock = fromRec ? (buyLink ? `<button class="btn flat grow" data-a="mNew">다른 옷 측정하기</button>${buyLink('pri grow')}` : `<button class="btn pri grow" data-a="mNew">다른 옷 측정하기</button>`) : `<button class="btn flat grow" data-a="mNew">다른 옷 측정하기</button><button class="btn pri grow" data-a="rSave">저장</button>`;
  return `${topbar(fromRec ? '기록' : '결과', { left: 'close' })}
  <div class="rs">
  <div class="rs-prod"><span class="ph"><span>이미지</span>${pr ? pimg(pr.id) : ''}</span><span><span class="xs mute" style="display:block">${esc(A.brandName)}</span><span class="sm">${esc(A.productName || A.cat)}</span></span></div>
  <h1 class="rs-h">${tx.head}</h1>${tx.sub ? `<div class="rs-s">${esc(tx.sub).replace(/\n/g, '<br>')}</div>` : ''}${tx.tip ? `<div class="rs-s" style="margin-top:6px"><b>${esc(tx.tip)}</b></div>` : ''}${tx.similar ? `<button class="btn pri full" style="margin-top:14px" data-a="mSimilar">내 체형에 맞는 비슷한 옷 보기</button>` : ''}
  <div class="rs-m">${o.bv.h} · ${o.bv.w} · ${esc(A.pref)}${A.corrected ? ' · 실측 수정' : ''}</div>${A.alias ? `<div class="rs-m" style="margin-top:-8px">사이즈표 표기 · ${Object.entries(A.alias).map(([z, l]) => `${z}=${esc(l)}`).join(' · ')}</div>` : ''}
  <div class="szrow" id="szc" style="grid-template-columns:repeat(${o.per.length},minmax(0,1fr))">${o.per.map(x => `<button class="szbox ${x.s === sel ? 'on' : ''} ${x.s === o.best ? 'best' : ''}" data-a="rSize" data-v="${x.s}" aria-pressed="${x.s === sel}"><b>${o.single ? '프리' : x.s}</b><i>${sizeLabel(o, x)}</i></button>`).join('')}</div>
  <h2 class="rs-t">${o.single ? '프리 사이즈' : sel} 부위별</h2><div class="plist">${ev.rows.map(partRowHTML).join('')}</div>
  ${neigh.length ? `<h2 class="rs-t">다른 사이즈</h2>${neigh.map(n => `<div class="nrow2"><b>${n.s}</b><span>${n.head}${n.sub ? `<span class="xs mute" style="display:block">${n.sub}</span>` : ''}</span></div>`).join('')}` : ''}
  ${alts.length ? `<h2 class="rs-t">내 사이즈에 맞는 비슷한 옷</h2>${alts.map(({ x, oc }) => `<button class="altrow" data-a="openProduct" data-v="${x.id}"><span class="ph"><span>이미지</span>${pimg(x.id)}</span><span class="grow"><span class="xs mute" style="display:block">${esc(brandById[x.b].n)}</span><span class="sm">${esc(x.n)}</span></span><b>${oc.best}</b></button>`).join('')}` : ''}
  ${sims.length ? `<h2 class="rs-t">비슷한 체형 후기</h2>${sims.map(({ r, u }) => `<button class="simrv" data-a="openReview" data-v="${r.id}"><span class="xs mute">${u[0]} · ${u[1]} · <b style="color:var(--ink)">${esc(r.sz)}</b> · ${esc(r.op)}</span><span class="sm" style="display:block;margin-top:3px">${esc(r.t)}</span></button>`).join('')}` : ''}
  <div class="acc field" style="margin-top:24px"><button data-a="rEdit" aria-expanded="${RE}"><span>치수 · 정보 수정</span><span>${RE ? '−' : '+'}</span></button>
    ${RE ? `<div class="in">${A.source === 'sample' ? `<div class="card fill sm" style="padding:10px 12px;margin-bottom:12px">사이즈표를 읽지 못해 <b>예시 값</b>이에요. 실제 치수로 고친 뒤 "다시 분석"을 눌러 주세요.</div>` : ''}<div class="grid2" style="margin-bottom:12px"><div><label class="f" for="re-_b">브랜드</label><input id="re-_b" class="inp" data-i="re" data-k="_b" maxlength="40" value="${esc(A.brandName)}"></div><div><label class="f" for="re-_n">상품명</label><input id="re-_n" class="inp" data-i="re" data-k="_n" maxlength="60" value="${esc(A.productName || '')}"></div></div>${A.source === 'sample' || A.source === 'manual' ? `<label class="f">이 옷에 있는 사이즈</label><div class="chips" style="margin-bottom:12px">${SZ.map(z => `<button class="chip ${(A._avail || Object.keys(A.chart)).includes(z) ? 'on' : ''}" data-a="rAvail" data-v="${z}" aria-pressed="${(A._avail || Object.keys(A.chart)).includes(z)}">${z}</button>`).join('')}</div>` : ''}<div class="grid2">${PARTS[A.cat].filter(k => A.chart[sel][k] != null).map(k => `<div><label class="f" for="re-${k}">${k}</label><div class="unit"><input id="re-${k}" class="inp num" inputmode="decimal" data-i="re" data-k="${k}" value="${esc(A.chart[sel][k] ?? '')}"><i>cm</i></div></div>`).join('')}</div><button class="btn pri full mt12" data-a="rRe">다시 분석</button></div>` : ''}</div>
  ${fromRec ? `<button class="btn ${A.fb ? 'flat' : 'pri'} full" data-a="fbOpen" data-v="${A.id}" style="margin:16px 0 14px">${A.fb ? '착용 피드백 수정' : '착용 피드백 남기기'}</button>${recordFeedbackHTML(A)}` : ''}
  ${!fromRec && buyLink ? buyLink('flat full', 'margin-top:16px') : ''}</div><div style="height:96px"></div>
  <div class="dock" style="position:sticky;bottom:0"><div class="row">${dock}</div></div>`;
};
/* 분석 기록을 Supabase에도 저장 (로그인했을 때만, 실패해도 화면은 그대로) */
const cloudSaveRecord = async A => {
  if (!S.loggedIn || !window.FS_CLOSET_DB || !A) return;
  try { await window.FS_CLOSET_DB.saveRecord(A); }
  catch (e) { console.error('분석 기록 Supabase 저장 실패:', e); toast('기록을 서버에 저장하지 못했어요'); }
};
const getA = () => { const p = stack.at(-1).p; return p.rid ? S.records.find(r => r.id === p.rid) : CUR; };
ACT.rSize = t => { getA().sel = t.dataset.v; RE = false; const sc = $('#szc'), x = sc ? sc.scrollLeft : 0; reRender(); const n = $('#szc'); if (n) n.scrollLeft = x; };
ACT.rPref = t => { const A = getA(); A.pref = t.dataset.v; A.rec = recommend(A.cat, A.chart, bodyVals(A.body), A.pref, A.pers?.shift || {}).best; if (stack.at(-1).p.rid) { save(); cloudSaveRecord(A); } reRender(); };
ACT.rTab = t => { RT = t.dataset.v === '핏 시각화' ? 'viz' : 'tbl'; reRender(); };
ACT.rEdit = () => { RE = !RE; reRender(); };
ACT.rAvail = t => { const A = getA(), z = t.dataset.v, cur = A._avail || Object.keys(A.chart), nx = cur.includes(z) ? cur.filter(x => x !== z) : [...cur, z]; A._avail = nx; const keepD = A._draft; reRender(); if (keepD) A._draft = keepD; };
INP.re = t => { const A = getA(); A._draft = A._draft || {}; A._draft[t.dataset.k] = t.value; };
ACT.rRe = () => {
  const A = getA(), d = A._draft || {}, sel = A.sel, orig = stack.at(-1).p; delete A._draft;
  if (A._avail && A._avail.length) { Object.keys(A.chart).forEach(z => { if (!A._avail.includes(z)) { delete A.chart[z]; if (A.ex) delete A.ex[z]; } }); if (!A.chart[A.sel]) A.sel = Object.keys(A.chart)[0]; } delete A._avail;
  if (d._b !== undefined && d._b.trim()) A.brandName = d._b.trim().slice(0, 40); if (d._n !== undefined) A.productName = d._n.trim().slice(0, 60);
  PARTS[A.cat].forEach(k => { if (d[k] === undefined || d[k] === '' || isNaN(+d[k])) return; const delta = +d[k] - (A.chart[sel][k] ?? 0); SZ.forEach(s => { if (A.chart[s]) A.chart[s][k] = r1((A.chart[s][k] ?? 0) + delta); }); });
  A.corrected = true; A.source = A.source === 'sample' ? 'manual' : A.source; A.rec = recommend(A.cat, A.chart, bodyVals(A.body), A.pref, A.pers?.shift || {}).best; RE = false;
  if (orig.rid) { save(); cloudSaveRecord(A); }
  replaceTop('analyzing', { again: true, next: { v: 'result', p: orig } });   // 다시 분석도 분석 중 화면을 거친다
};
/* 다시 측정: 처음이 아니라 방금 입력한 옷 정보가 남은 '옷 입력' 화면으로 */
ACT.rAgain = () => { if (!M) M = newM(); M.step = 2; loadBD(); stack = [{ v: 'home', p: {} }, { v: 'measure', p: {} }]; render(); $('#view').scrollTop = 0; };
ACT.mNew = () => { const top = stack.at(-1); if (top && top.v === 'result' && !top.p.rid && CUR && !CUR.saved && !S.records.some(r => r.id === CUR.id)) { CUR.saved = true; delete CUR._draft; S.records.unshift(JSON.parse(JSON.stringify(CUR))); save(); cloudSaveRecord(S.records[0]); setTimeout(() => toast('저장하지 않은 결과는 기록에 자동으로 담았어요'), 300); } M = newM(2); loadBD(); stack = [{ v: 'home', p: {} }, { v: 'measure', p: {} }]; render(); $('#view').scrollTop = 0; };
ACT.rSave = () => { const A = CUR; A.saved = true; delete A._draft; S.records.unshift(JSON.parse(JSON.stringify(A))); save(); cloudSaveRecord(S.records[0]); replaceTop('saved', { rid: A.id }); };

V.saved = p => {
  const A = S.records.find(r => r.id === p.rid) || CUR;
  return `<div class="anl"><div class="check">${ico('check')}</div><h1 class="big" style="margin:0">저장 완료</h1><p class="sub mt8">${esc(A.brandName)} ${esc(A.cat)} · 추천 <b>${recLabel(A)}</b></p>
  <div class="card fill pad mt16 sm" style="text-align:left;width:100%">기록에 저장됐어요. 나중에 실제로 입어본 느낌을 <b>피드백</b>으로 남기면 내 추천에 반영돼요.</div>
  <div style="width:100%;margin-top:22px"><button class="btn pri full" data-a="savedRecords">기록 보러가기</button><div class="row mt8"><button class="btn flat grow" data-a="mNew">다른 상품 측정</button><button class="btn flat grow" data-a="goTab" data-v="home">홈으로</button></div></div></div>`;
};
ACT.savedRecords = () => { RK = '분석'; RC = '전체'; RQ = ''; RFS = { sizes: [], period: '전체' }; tab('records'); };

/* ---------- 읽기 실패 시 직접 입력 (예시 값은 쓰지 않아요) ---------- */
window.manualSheet = () => {
  if (!M._manualInit) { M._manualInit = true; M.free = true; }   // 처음에는 '프리(한 사이즈)'로 열어요
  const rows = partsByNum(M.cat), av = M.avail || [];
  sheet(`<h3>치수를 직접 입력해요</h3><p class="sub" style="margin:4px 0 12px">사이즈표에서 한 사이즈 이상의 실측(cm)을 넣어 주세요. 두 부위 이상 필요해요.</p>
  <label class="f">입력할 사이즈 <span class="mute b sm">프리 사이즈나 한 사이즈만 있으면 '프리'</span></label><div class="chips" style="margin-bottom:12px">${chipsHTML(['프리', ...SZ], M.free ? '프리' : M.size, 'mSize')}</div>
  ${M.free ? '' : `<label class="f">이 옷에 있는 사이즈 <span class="mute b sm">여러 사이즈면 골라 주세요 · 안 고르면 입력한 사이즈만 써요</span></label><div class="chips" style="margin-bottom:12px">${SZ.map(z => `<button class="chip ${av.includes(z) ? 'on' : ''}" data-a="mAvail" data-v="${z}" aria-pressed="${av.includes(z)}">${z}</button>`).join('')}</div>`}
  <div class="grid2">${rows.map(k => `<div><label class="f" for="r-${k}">${k}${['가슴', '허리', '힙', '허벅지'].includes(k) ? ' (둘레)' : ''}</label><div class="unit"><input id="r-${k}" class="inp num" inputmode="decimal" data-i="mRow" data-k="${k}" value="${esc(M.rows[k] ?? '')}" placeholder="cm"><i>cm</i></div></div>`).join('')}</div>
  <button class="btn pri full mt16" data-a="mManualGo">이 값으로 분석하기</button>`);
};
/* 사이즈표 상세 입력: 읽기에 실패했거나 사진이 없을 때, 사이즈표에 있는 사이즈를 전부 직접 넣어요 */
const dzSizes = () => (M.dSizes && M.dSizes.length ? M.dSizes : (M.dSizes = ['프리']));
window.detailSheet = () => {
  const keep = $('#scrim .sheet'), y = keep ? keep.scrollTop : 0, sel = dzSizes(), rows = partsByNum(M.cat), ch = M.dChart || (M.dChart = {});
  const order = z => (z === '프리' ? -1 : SZ.indexOf(z)), list = [...sel].sort((a, b) => order(a) - order(b));
  sheet(`<h3>사이즈표를 직접 넣어요</h3><p class="sub" style="margin:4px 0 12px">사이즈표에 나온 사이즈를 모두 고르고 부위별 실측(cm)을 넣어 주세요. 사이즈마다 두 부위 이상 필요해요.</p>
  <label class="f">사이즈표에 있는 사이즈 <span class="mute b sm">프리 사이즈는 '프리' 하나만</span></label>
  <div class="chips" style="margin-bottom:14px">${['프리', ...SZ].map(z => `<button class="chip ${sel.includes(z) ? 'on' : ''}" data-a="dzTog" data-v="${z}" aria-pressed="${sel.includes(z)}">${z}</button>`).join('')}</div>
  ${list.map(z => `<div class="dzb"><div class="dzh"><b>${z === '프리' ? 'FREE' : z}</b><span class="xs mute">${rows.filter(k => ch[z] && ch[z][k] !== undefined && ch[z][k] !== '').length}/${rows.length}</span></div>
    <div class="grid2">${rows.map(k => `<div><label class="f" for="dz-${z}-${k}">${k}${['가슴', '허리', '힙', '허벅지'].includes(k) ? ' (둘레)' : ''}</label><div class="unit"><input id="dz-${z}-${k}" class="inp num" inputmode="decimal" data-i="dzRow" data-s="${z}" data-k="${k}" value="${esc((ch[z] || {})[k] ?? '')}" placeholder="cm"><i>cm</i></div></div>`).join('')}</div></div>`).join('')}
  <button class="btn pri full mt16" data-a="dzGo">이 사이즈표로 분석하기</button>`);
  const n = $('#scrim .sheet'); if (n) n.scrollTop = y;
};
ACT.mManual = () => { closeSheet(); setTimeout(detailSheet, 30); };
ACT.dzTog = t => {
  const z = t.dataset.v; let a = dzSizes();
  if (z === '프리') a = a.includes('프리') ? [] : ['프리'];
  else { a = a.filter(x => x !== '프리'); a = a.includes(z) ? a.filter(x => x !== z) : [...a, z]; }
  M.dSizes = a; detailSheet();
};
INP.dzRow = t => { const c = M.dChart || (M.dChart = {}), z = t.dataset.s; (c[z] || (c[z] = {}))[t.dataset.k] = t.value; const n = partsByNum(M.cat).filter(k => String(c[z][k] ?? '') !== '').length, h = t.closest('.dzb') && t.closest('.dzb').querySelector('.dzh .xs'); if (h) h.textContent = n + '/' + partsByNum(M.cat).length; };
ACT.dzGo = () => {
  const sel = dzSizes(), ch = M.dChart || {};
  if (!sel.length) { toast('사이즈를 하나 이상 골라 주세요'); return; }
  const out = {};
  for (const z of sel) {
    const row = {}; PARTS[M.cat].forEach(k => { const v = parseFloat(String((ch[z] || {})[k] ?? '').replace(',', '.')); if (isFinite(v) && v > 0) row[k] = v; });
    if (Object.keys(row).length < 2) { toast(`${z === '프리' ? 'FREE' : z} 사이즈는 두 부위 이상 입력해 주세요`); return; }
    out[z === '프리' ? 'M' : z] = row;
  }
  if (sel.includes('프리')) Object.defineProperty(out, 'free', { value: true, enumerable: false });
  M.aiChart = out; M.rows = {}; M.touched = false; M.free = false;
  closeSheet(); CUR = buildAnalysis(M); CUR.source = 'manual'; RT = 'viz'; RE = false; go('analyzing', { next: { v: 'result', p: {} } });
};
ACT.mAvail = t => { const z = t.dataset.v, a = M.avail || (M.avail = []); M.avail = a.includes(z) ? a.filter(x => x !== z) : [...a, z]; closeSheet(); setTimeout(manualSheet, 0); };
ACT.mSize = t => { const v = t.dataset.v; M.free = v === '프리'; M.size = M.free ? 'M' : v; closeSheet(); setTimeout(manualSheet, 0); };
ACT.mManualGo = () => { if (mRows() < 2) { toast('두 부위 이상 입력해 주세요'); return; } closeSheet(); runAnalysis(); };
window.failSheet = (msg, detail, switchTo) => sheet(`<h3>사이즈표를 읽지 못했어요</h3><p class="sub" style="margin:6px 0 10px">${esc(msg || '')}<br>예시 값으로 대신 보여드리지 않아요.${switchTo ? '' : ' 다시 시도하거나 치수를 직접 넣어 주세요.'}</p>${detail ? `<div class="card fill xs" style="padding:8px 10px;margin-bottom:12px;word-break:break-all"><b>원인</b> ${esc(detail)}</div>` : ''}${switchTo ? `<button class="btn pri full" data-a="mSwitchCat" data-v="${switchTo}">옷 종류를 ${switchTo}(으)로 바꿔 다시 읽기</button><button class="btn flat full mt8" data-a="mManual">치수 직접 입력</button>` : `<div class="row" style="gap:8px"><button class="btn flat full" data-a="mManual">치수 직접 입력</button><button class="btn pri full" data-a="mRetry">다시 읽기</button></div>`}`, true);
ACT.mSwitchCat = t => { M.cat = t.dataset.v; M.catSet = true; M.rows = {}; M.productId = null; closeSheet(); setTimeout(() => runAnalysis(), 30); };
ACT.mRetry = () => { closeSheet(); setTimeout(() => runAnalysis(), 30); };
/* 옵션(S(COOL)·S(BOOTCUT) …)이 둘 이상이면 어떤 옵션인지 골라요 */
window.variantSheet = () => { const vs = Object.keys((M.aiChart || {}).variants || {}); sheet(`<h3>어떤 옵션인가요?</h3><p class="sub" style="margin:6px 0 12px">사이즈표에 옵션이 여러 개 있어요. 구매할 옵션을 골라 주세요.</p>${vs.map(v => `<button class="btn flat full mt8" data-a="mVariant" data-v="${esc(v)}">${esc(v)} · ${Object.keys(M.aiChart.variants[v]).join(' ')}</button>`).join('')}`, true); };
ACT.mVariant = t => { const v = t.dataset.v, c = M.aiChart.variants[v]; M.aiChart = c; closeSheet(); CUR = buildAnalysis(M); CUR.productName = CUR.productName ? CUR.productName + ' (' + v + ')' : v; RT = 'viz'; RE = false; go('result', {}); };
