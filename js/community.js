/* ===== 커뮤니티 (구 "사이즈 토크") =====
   - 글 종류(말머리): 질문 · 후기 · 코디. 기존 후기(reviews.json)는 "후기"로 함께 보여요.
   - 로그인하면 글쓰기·답글. 상품을 연결하면 상품 정보와 사이즈가 카드에 붙어요.
   - 저장: Supabase(community_posts · community_comments, tools/community.sql)가 있으면 DB, 없거나 실패하면 이 화면에서만(메모리) 유지.
   - 다른 사람 글(질문·코디)은 화면을 채우기 위한 더미 데이터예요(카드에 "더미" 표시). */
const CM_KINDS = ['질문', '후기', '코디'];
const CM_PH = { 질문: '예) 키 163에 54kg인데 이 셔츠 S랑 M 중에 뭐가 나을까요? 어깨가 넓은 편이에요.', 후기: '예) M 샀는데 어깨는 딱 맞고 소매가 2cm 정도 길어요. 세탁 후 줄어들지 않았어요.', 코디: '예) 오버핏 니트에 와이드 슬랙스. 니트는 한 치수 크게 입었어요.' };
const CM = { posts: [], comments: {}, dbOk: null, loaded: false };   // dbOk: null=확인 전, true=DB 사용, false=메모리
let CMF = { kind: '전체', c: '전체', q: '', sim: false, sort: 'new', n: 30 };
let CW = null, CMRP = '', CMTO = null, CMQ = '';

/* ---------- 더미 글 (재현 가능하게 hash 로 생성) ---------- */
/* 템플릿: [말머리, 문장, 맞는 옷 종류(비우면 전부)] */
const CM_DUMMY_Q = [
  ['질문', '키 {h}에 {w}kg이면 이 제품 {s}랑 {s2} 중에 어떤 게 맞을까요? 어깨가 넓은 편이에요.', ['상의', '아우터']],
  ['질문', '{s} 입으신 분들 소매 길이 어떠세요? 팔이 짧아서 늘 접어 입어요.', ['상의', '아우터']],
  ['질문', '이거 세탁하면 줄어드나요? {s}랑 {s2} 사이에서 고민 중이에요.', []],
  ['질문', '허벅지 있는 편인데 {s}로 가도 될까요? 허리는 남을까 봐 걱정이에요.', ['하의']],
  ['질문', '키 {h}인데 {s} 기장이 바닥에 끌릴까요? 수선 없이 입고 싶어요.', ['하의', '원피스']],
  ['질문', '오버핏으로 입고 싶은데 한 치수 업 vs 정사이즈 어떤 게 나을까요?', ['상의', '아우터']],
  ['질문', '{w}kg인데 {s} 허리 여유 있을까요? 밴딩이 없어서 걱정이에요.', ['하의', '원피스']],
  ['코디', '{s} 사서 와이드 팬츠랑 입었어요. 기장이 엉덩이 살짝 덮어서 좋아요.', ['상의', '아우터']],
  ['코디', '정사이즈 {s}로 이너 받쳐 입기 좋았어요. 레이어드하면 살짝 여유 있게.', ['상의', '아우터']],
  ['코디', '{h}cm에 {s} 입으니 발목 살짝 보이는 기장이에요. 로퍼랑 잘 어울려요.', ['하의']],
  ['코디', '{s}로 허리 벨트 해서 입었어요. 키 {h} 기준 무릎 아래로 떨어져요.', ['원피스']]
];
const cmMix = x => { x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15; x = Math.imul(x, 0x846ca68b); x ^= x >>> 16; return x >>> 0; };   // 순서대로 만든 번호도 고르게 섞어요
function cmDummy() {
  const us = Object.keys(DB.U), ps = PR.filter(p => genderOk(p)), out = [];
  if (!us.length || !ps.length) return out;
  for (let i = 0; i < 18; i++) {
    const h = cmMix(hash('cm' + i) + i * 7919), u = us[cmMix(h + 1) % us.length], ub = DB.U[u];
    const [kind, tpl, cats] = CM_DUMMY_Q[i % CM_DUMMY_Q.length], pool = cats.length ? ps.filter(p => cats.includes(p.c)) : ps;
    if (!pool.length) continue;
    const p = pool[cmMix(h + 2) % pool.length], si = 1 + cmMix(h + 3) % 3, s = SZ[si], s2 = SZ[si + 1], day = 1 + cmMix(h + 4) % 11;
    out.push({ id: 'CMD' + i, kind, text: tpl.replace('{h}', ub[0]).replace('{w}', ub[1]).replace('{s2}', s2).replace(/\{s\}/g, s).replace(/\{h\}/g, ub[0]), pid: p.id, cat: p.c, sz: kind === '질문' ? '' : s, h: ub[0], w: ub[1], name: nickOfU(u), uid: uidOf(u), date: '2026.12.' + String(day).padStart(2, '0'), ts: Date.UTC(2026, 11, day, cmMix(h + 5) % 24), dummy: true });
  }
  return out;
}

/* ---------- DB (Supabase). 표가 없으면 조용히 메모리로 ---------- */
const cmDB = () => window.FS_AUTH || null;
const cmUser = () => (window.FS_AUTH_STATE && window.FS_AUTH_STATE.user) || null;
const cmRow = r => ({ id: r.id, kind: r.kind, text: r.body, pid: r.product_id, cat: r.category, sz: r.size || '', h: r.author_h, w: r.author_w, name: r.author_nick || '핏센스 유저', uid: '', date: (r.created_at || '').slice(0, 10).replace(/-/g, '.'), ts: Date.parse(r.created_at) || 0, owner: r.owner_id, db: true });
async function cmLoad() {
  const db = cmDB(); if (!db) { CM.dbOk = false; CM.loaded = true; return; }
  try {
    const { data, error } = await db.from('community_posts').select('*').order('created_at', { ascending: false }).limit(200);
    if (error) throw error;
    const mine = cmUser()?.id;
    CM.posts = [...data.map(cmRow).map(p => ({ ...p, mine: !!mine && p.owner === mine })), ...CM.posts.filter(p => !p.db)];
    CM.dbOk = true;
  } catch (e) { console.warn('[커뮤니티] DB를 쓰지 않고 이 화면에서만 저장해요:', e.message || e); CM.dbOk = false; }
  CM.loaded = true;
}
async function cmLoadComments(pid) {
  if (!CM.dbOk || CM.comments[pid]?._db) return;
  try {
    const { data, error } = await cmDB().from('community_comments').select('*').eq('post_id', pid).order('created_at');
    if (error) throw error;
    const mine = cmUser()?.id;
    CM.comments[pid] = data.map(c => ({ id: c.id, parent: c.parent_id, to: c.to_name || '', name: c.author_nick || '핏센스 유저', h: c.author_h, w: c.author_w, text: c.body, date: (c.created_at || '').slice(0, 10).replace(/-/g, '.'), mine: !!mine && c.author_id === mine }));
    CM.comments[pid]._db = true;
    if (stack.at(-1).v === 'post' && stack.at(-1).p.id === pid) reRender();
  } catch (e) { console.warn('[커뮤니티] 답글 불러오기 실패', e.message || e); }
}

/* ---------- 목록 데이터 ---------- */
const cmAll = () => [...CM.posts, ...cmDummyCache()];
let _cmD = null; const cmDummyCache = () => (_cmD ||= cmDummy());
const cmPost = id => cmAll().find(p => String(p.id) === String(id));
const cmCount = p => (CM.comments[p.id] || []).length + (p.dummy ? cmMix(hash(p.id + 'c')) % 4 : 0);
const cmSim = (h, w) => !!S.body && h && w && Math.abs(h - S.body.h) <= 6 && Math.abs(w - S.body.w) <= 7;
const rvTs = r => Date.parse((r.d || '').replace(/\./g, '-')) || 0;
function cmFeed(f = CMF) {
  const b = S.body, items = [];
  cmAll().forEach(p => {
    if (f.kind !== '전체' && p.kind !== f.kind) return;
    if (f.c !== '전체' && p.cat !== f.c) return;
    if (f.q && f.q.trim() && !findIn(String(p.body || p.t || '') + ' ' + ((prodById[p.pid] || {}).n || ''), f.q)) return;
    if (f.sim && b && !cmSim(p.h, p.w)) return;
    items.push({ t: 'p', p, ts: p.ts || 0, n: cmCount(p), sim: cmSim(p.h, p.w) });
  });
  if (f.kind === '전체' || f.kind === '후기') RV.forEach(r => {
    const pr = prodById[r.p], u = DB.U[r.u]; if (!pr || !u || !genderOk(pr)) return;
    if (f.c !== '전체' && pr.c !== f.c) return;
    if (f.q && f.q.trim() && !findIn(String(r.t || '') + ' ' + pr.n, f.q)) return;
    if (f.sim && b && !cmSim(u[0], u[1])) return;
    items.push({ t: 'r', r, ts: rvTs(r), n: repN(r), sim: cmSim(u[0], u[1]) });
  });
  const by = f.sort === 'rep' ? (a, c) => c.n - a.n || c.ts - a.ts : f.sort === 'sim' ? (a, c) => (c.sim - a.sim) || c.ts - a.ts : (a, c) => c.ts - a.ts || c.n - a.n;
  return items.sort(by);
}

/* ---------- 카드 ---------- */
const cmKindPill = k => `<span class="cm-k k-${{ 질문: 'q', 후기: 'r', 코디: 'c' }[k] || 'r'}">${k}</span>`;
const cmProdMini = (pid, sz, lbl) => { const pr = prodById[pid]; if (!pr) return ''; return `<span class="cm-prod"><span class="ph">${pimg(pr.id)}</span><span class="grow ellip"><span class="xs mute">${esc((brandById[pr.b] || {}).n || '')}</span> ${esc(pr.n)}</span>${sz ? `<b class="cm-sz">${esc(lbl || '')}${esc(sz)}</b>` : ''}</span>`; };
function cmCard(it, compact) {
  if (it.t === 'r') {
    const r = it.r, u = DB.U[r.u];
    return `<button class="cm-card" data-a="openReview" data-v="${r.id}"><span class="cm-top">${cmKindPill('후기')}<span class="xs mute">${u[0]}cm · ${u[1]}kg${it.sim ? ' · <b class="cm-sim">비슷한 체형</b>' : ''}</span></span><span class="cm-t">${esc(r.t)}</span>${compact ? '' : cmProdMini(r.p, r.sz, '구매 ')}<span class="cm-meta xs mute">답글 <b>${it.n}</b>${r.d ? ` · ${esc(r.d)}` : ''}</span></button>`;
  }
  const p = it.p;
  return `<button class="cm-card" data-a="cmOpen" data-v="${esc(p.id)}"><span class="cm-top">${cmKindPill(p.kind)}<span class="xs mute">${p.h ? `${p.h}cm · ${p.w}kg` : '체형 비공개'}${it.sim ? ' · <b class="cm-sim">비슷한 체형</b>' : ''}</span>${p.mine ? '<span class="pill dark" style="margin-left:auto">내 글</span>' : ''}</span><span class="cm-t">${esc(p.text)}</span>${compact ? '' : cmProdMini(p.pid, p.sz, p.kind === '질문' ? '' : '구매 ')}<span class="cm-meta xs mute">답글 <b>${it.n}</b> · ${esc(p.date)}${p.dummy ? ' · 더미' : ''}</span></button>`;
}
/* 홈 미리보기: 최신 질문 1 + 답글 많은 후기 2 */
function communityHomeHTML() {
  const q = cmFeed({ kind: '질문', c: '전체', sim: false, sort: 'new' })[0];
  const rs = cmFeed({ kind: '후기', c: '전체', sim: false, sort: 'rep' }).slice(0, q ? 2 : 3);
  return `<div class="sec"><div class="sec-h"><h3>커뮤니티</h3><button class="link" data-a="goTalks">전체</button></div></div>
  <div class="cm-list">${[q, ...rs].filter(Boolean).map(x => cmCard(x, true)).join('')}</div>
  <div style="padding:10px 16px 0"><button class="btn flat full" data-a="cmWrite">${ico('plus', 'ico')} 사이즈 질문하기</button></div><div style="height:28px"></div>`;
}

/* ---------- 목록 화면 ---------- */
V.community = () => {
  const b = S.body, rs = cmFeed();
  const kinds = ['전체', ...CM_KINDS];
  return `${topbar('커뮤니티', { right: `<button class="ib" data-a="cmWrite" aria-label="글쓰기">${ico('plus')}</button>` })}
  <div class="tabs t0">${kinds.map(k => `<button class="${CMF.kind === k ? 'on' : ''}" data-a="cmKind" data-v="${k}">${k}</button>`).join('')}</div>
  ${fbar('cmq', 'cmq', '글·상품 검색', CMF.q, CMF.c !== '전체' ? 1 : 0, 'cmFilter')}
  <div class="row between" style="padding:14px 16px 8px"><span class="sm mute">${rs.length.toLocaleString('ko-KR')}개</span><select class="inp sel6" data-c="cmSort" aria-label="정렬"><option value="new" ${CMF.sort === 'new' ? 'selected' : ''}>최신순</option><option value="rep" ${CMF.sort === 'rep' ? 'selected' : ''}>답글 많은 순</option>${b ? `<option value="sim" ${CMF.sort === 'sim' ? 'selected' : ''}>비슷한 체형순</option>` : ''}</select></div>
  <div class="cm-list">${rs.slice(0, CMF.n).map(x => cmCard(x)).join('') || `<div class="empty">조건에 맞는 글이 없어요<br><button class="btn s pri mt12" data-a="cmWrite">첫 글 쓰기</button></div>`}</div>
  ${rs.length > CMF.n ? `<div class="pad"><button class="btn flat full" data-a="cmMore">더 보기</button></div>` : ''}
  <div class="cm-fab-wrap"><button class="cm-fab" data-a="cmWrite">${ico('plus', 'ico')}글쓰기</button></div><div style="height:16px"></div>`;
};
V.talks = V.community;   // 예전 주소(#/talks) 호환
ACT.goTalks = () => { CMF.n = 30; go('community'); if (!CM.loaded) cmLoad().then(() => { if (stack.at(-1).v === 'community') reRender(); }); };
ACT.cmKind = t => { CMF.kind = t.dataset.v; CMF.n = 30; reRender(); };
ACT.cmSimT = () => { CMF.sim = !CMF.sim; reRender(); };
INP.cmq = t => { CMF.q = t.value; keepFocus('cmq'); };
ACT.cmFilter = () => gfOpen('커뮤니티 필터', [{ label: '옷 종류', opts: ['전체', ...CATS].map(c => [c, c]), cur: () => CMF.c, set: v => { CMF.c = v; } }]);
ACT.cmCat = t => { CMF.c = t.dataset.v; reRender(); };
CHG.cmSort = t => { CMF.sort = t.value; reRender(); };
ACT.cmMore = () => { CMF.n += 30; reRender(); };

/* ---------- 글 상세 ---------- */
const cmCmtHTML = (x, sub) => `<div class="rp ${sub ? 'sub' : ''}" id="cm-${x.id}"><span class="avatar sm">이미지</span><div class="grow"><div class="row" style="gap:6px;flex-wrap:wrap"><b class="sm">${esc(x.name)}</b>${x.mine ? '<span class="pill dark">나</span>' : ''}${x.h ? `<span class="xs mute">${x.h} · ${x.w}kg</span>` : ''}<span class="xs mute">${esc(x.date)}</span></div><p class="sm" style="margin:2px 0 4px;white-space:pre-wrap">${x.to ? `<b>@${esc(x.to)}</b> ` : ''}${esc(x.text)}</p><span class="row" style="gap:14px"><button class="link xs" data-a="cmTo" data-v="${esc(x.id)}" data-n="${esc(x.name)}">답글</button>${x.mine ? `<button class="link xs" data-a="cmDel" data-v="${esc(x.id)}">삭제</button>` : ''}</span></div></div>`;
const CM_DUMMY_RP = ['저도 비슷한 체형인데 정사이즈 추천해요!', '어깨 넓으시면 한 치수 업이 편할 거예요.', '세탁하고 1cm 정도 줄었어요. 참고하세요.', '저는 M 입었는데 소매가 살짝 길었어요.', '코디 참고할게요. 핏 예쁘네요 :)'];
function cmComments(p) {
  const out = [];
  if (p.dummy) { const n = cmMix(hash(p.id + 'c')) % 4; for (let i = 0; i < n; i++) { const h = cmMix(hash(p.id + 'c' + i) + i); out.push({ id: p.id + '-c' + i, parent: null, name: nickOfU(p.id + 'c' + i), h: 152 + h % 28, w: 42 + (h >> 3) % 24, text: CM_DUMMY_RP[(h >> 2) % CM_DUMMY_RP.length], date: p.date }); } }
  return [...out, ...(CM.comments[p.id] || [])];
}
V.post = pp => {
  const p = cmPost(pp.id);
  if (!p) return `${topbar('커뮤니티')}<div class="empty" style="padding:40px 16px">글을 찾을 수 없어요</div>`;
  const pr = p.pid && prodById[p.pid], cs = cmComments(p), top = cs.filter(x => !x.parent || !cs.some(y => y.id === x.parent));
  const dh = S.body && p.h ? p.h - S.body.h : null, dw = S.body && p.w ? p.w - S.body.w : null;
  return `${topbar('커뮤니티', { right: p.mine ? `<button class="ib" data-a="cmPostDel" data-v="${esc(p.id)}" aria-label="글 삭제">${ico('trash')}</button>` : '' })}
  <div class="pad">
    <div class="row" style="gap:12px"><span class="avatar">이미지</span><span class="grow"><b>${esc(p.name)}</b>${p.mine ? ' <span class="pill dark">나</span>' : ''}<span class="sm mute" style="display:block">${p.h ? `키 ${p.h}cm · ${p.w}kg` : '체형 비공개'} · ${esc(p.date)}</span></span>${cmKindPill(p.kind)}</div>
    ${dh != null ? `<div class="card fill sm mt12" style="padding:10px 12px">나와 비교하면 키 <b>${sgn(dh)}cm</b>, 몸무게 <b>${sgn(dw)}kg</b>${cmSim(p.h, p.w) ? ' · <span class="pill ok">비슷한 체형</span>' : ''}</div>` : ''}
    <p class="cm-body">${esc(p.text)}</p>
    ${pr ? `<button class="card li" style="width:100%" data-a="openProduct" data-v="${pr.id}"><span class="ph" style="width:44px;height:44px;flex:none"><span>이미지</span>${pimg(pr.id)}</span><span class="grow"><span class="xs mute">${esc((brandById[pr.b] || {}).n || '')}</span><b class="sm ellip" style="display:block">${esc(pr.n)}</b></span>${p.sz ? `<span class="pill">${p.kind === '질문' ? '고민 ' : '구매 '}${esc(p.sz)}</span>` : ''}<span class="chev">${ico('chev', 'ico')}</span></button>` : ''}
    ${p.dummy ? '<div class="xs mute mt8">더미 데이터</div>' : ''}
    <div class="mt16" style="border-top:1px solid var(--line);padding-top:14px"><b>답글 ${cs.length}</b>
      <div>${top.map(x => cmCmtHTML(x) + cs.filter(y => y.parent === x.id).map(y => cmCmtHTML(y, 1)).join('')).join('') || `<div class="empty" style="padding:18px"><b class="en">${p.kind === '질문' ? '첫 답변을 남겨 주세요' : '아직 답글이 없어요'}</b></div>`}</div>
      ${S.loggedIn ? `${CMTO ? `<div class="rpto"><span class="sm">@${esc(CMTO.name)}님에게 답글</span><button class="link xs" data-a="cmToX">취소</button></div>` : ''}<div class="rpbox"><textarea id="cm-t" class="inp" rows="2" maxlength="300" data-i="cmRp" placeholder="${CMTO ? '@' + esc(CMTO.name) : p.kind === '질문' ? '내 경험으로 답변하기' : '답글 남기기'}">${esc(CMRP)}</textarea><button class="btn pri s" data-a="cmSend" data-v="${esc(p.id)}">등록</button></div>`
      : `<div class="card fill row between" style="padding:12px 14px;margin-top:10px"><span class="sm">로그인 후 답글을 남길 수 있어요</span><button class="btn s pri" data-a="goLogin">로그인</button></div>`}
    </div></div><div style="height:28px"></div>`;
};
ACT.cmOpen = t => { CMTO = null; CMRP = ''; const id = t.dataset.v; go('post', { id }); cmLoadComments(id); };
INP.cmRp = t => { CMRP = t.value; };
ACT.cmTo = t => { if (!S.loggedIn) { goLoginSheet(); return; } CMTO = { id: t.dataset.v, name: t.dataset.n }; reRender(); const ta = $('#cm-t'); if (ta) ta.focus(); };
ACT.cmToX = () => { CMTO = null; reRender(); };
ACT.cmSend = async t => {
  if (!S.loggedIn) { goLoginSheet(); return; }
  const text = CMRP.trim(); if (!text) { toast('답글 내용을 입력해 주세요'); shake(t); return; }
  const pid = t.dataset.v, p = cmPost(pid), cs = cmComments(p), tg = CMTO && cs.find(x => x.id === CMTO.id), root = tg ? (tg.parent || tg.id) : null, b = S.profile.showBody ? S.body : null;
  const c = { id: 'CC' + Date.now(), parent: root, to: tg ? tg.name : '', name: nick(), h: b?.h, w: b?.w, text, date: today(), mine: true };
  t.disabled = true;
  if (CM.dbOk && p.db && cmUser()) {
    try {
      const { data, error } = await cmDB().from('community_comments').insert({ post_id: pid, parent_id: root && !String(root).startsWith('CC') ? root : null, to_name: c.to || null, author_nick: c.name, author_h: c.h ?? null, author_w: c.w ?? null, body: text }).select().single();
      if (error) throw error; c.id = data.id;
    } catch (e) { t.disabled = false; toast('답글을 저장하지 못했어요. 잠시 후 다시 시도해 주세요'); console.warn(e); return; }
  }
  (CM.comments[pid] ||= []).push(c); CMRP = ''; CMTO = null; toast('답글을 등록했어요'); reRender();
  const el = document.getElementById('cm-' + c.id); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2000); }
};
ACT.cmDel = async t => {
  const id = t.dataset.v, pid = stack.at(-1).p.id;
  if (CM.dbOk && !String(id).startsWith('CC')) { const { error } = await cmDB().from('community_comments').delete().eq('id', id); if (error) { toast('삭제하지 못했어요'); return; } }
  CM.comments[pid] = (CM.comments[pid] || []).filter(x => x.id !== id && x.parent !== id); toast('답글을 삭제했어요'); reRender();
};
ACT.cmPostDel = t => sheet(`<h3>글을 삭제할까요?</h3><p class="sub" style="margin:6px 0 14px">삭제하면 답글도 함께 사라지고 되돌릴 수 없어요.</p><div class="row" style="gap:8px"><button class="btn flat full" data-a="sheetClose">취소</button><button class="btn pri full" data-a="cmPostDelDo" data-v="${esc(t.dataset.v)}">삭제</button></div>`);
ACT.cmPostDelDo = async t => {
  const id = t.dataset.v, p = cmPost(id);
  if (p && p.db) { const { error } = await cmDB().from('community_posts').delete().eq('id', id); if (error) { closeSheet(); toast('삭제하지 못했어요'); return; } }
  CM.posts = CM.posts.filter(x => String(x.id) !== String(id)); delete CM.comments[id]; closeSheet(); toast('삭제했어요'); back();
};

/* ---------- 글쓰기 ---------- */
const newCW = (kind = '질문') => ({ kind, text: '', pid: null, cat: '', sz: '', showBody: !!S.profile.showBody });
ACT.cmWrite = () => {
  if (!S.loggedIn) { goLoginSheet('커뮤니티 글은 로그인한 회원만 쓸 수 있어요.'); return; }
  CW = newCW(CMF.kind !== '전체' ? CMF.kind : '질문'); go('cWrite');
};
V.cWrite = () => {
  if (!CW) CW = newCW();
  const pr = CW.pid && prodById[CW.pid], n = CW.text.trim().length, b = S.body;
  return `${topbar('글쓰기', { left: 'close' })}
  <div class="pad">
    <b class="sm">어떤 글인가요?</b>
    <div class="cm-kinds mt8">${CM_KINDS.map(k => `<button class="${CW.kind === k ? 'on' : ''}" data-a="cwKind" data-v="${k}"><b>${k}</b><span class="xs">${{ 질문: '사이즈가 고민돼요', 후기: '입어본 느낌을 나눠요', 코디: '이렇게 입었어요' }[k]}</span></button>`).join('')}</div>

    <b class="sm" style="display:block;margin-top:22px">상품 연결 <span class="mute" style="font-weight:400">(선택)</span></b>
    ${pr ? `<div class="card li mt8" style="width:100%"><span class="ph" style="width:44px;height:44px;flex:none"><span>이미지</span>${pimg(pr.id)}</span><span class="grow"><span class="xs mute">${esc((brandById[pr.b] || {}).n || '')}</span><b class="sm ellip" style="display:block">${esc(pr.n)}</b></span><button class="ib" data-a="cwProdX" aria-label="연결 해제">${ico('close')}</button></div>
      <b class="sm" style="display:block;margin-top:16px">${CW.kind === '질문' ? '고민 중인 사이즈' : '산 사이즈'} <span class="mute" style="font-weight:400">(선택)</span></b>
      <div class="chips mt8" style="padding:0">${chipsHTML([...SZ, 'FREE'], CW.sz, 'cwSz')}</div>`
      : `<button class="btn flat full mt8" data-a="cwProd" id="cw-prod">${ico('plus', 'ico')} 상품 찾아서 연결하기</button>
      <b class="sm" style="display:block;margin-top:16px">옷 종류 <span class="mute" style="font-weight:400">(선택)</span></b>
      <div class="chips mt8" style="padding:0">${chipsHTML(CATS, CW.cat, 'cwCat')}</div>`}

    <b class="sm" style="display:block;margin-top:22px">내용</b>
    <textarea id="cw-t" class="inp cm-ta mt8" rows="6" maxlength="500" data-i="cwText" placeholder="${esc(CM_PH[CW.kind])}">${esc(CW.text)}</textarea>
    <div class="row between xs mute" style="margin-top:6px"><span id="cw-hint">${n < 10 ? `${10 - n}자 더 써 주세요` : '좋아요'}</span><span id="cw-n">${n}/500</span></div>

    <div class="card fill row between" style="padding:12px 14px;margin-top:18px"><div class="grow"><b class="sm">내 키·몸무게 함께 보여주기</b><div class="xs mute">${b ? `${b.h}cm · ${b.w}kg · 비슷한 체형의 답변을 받기 쉬워요` : '내 사이즈를 입력하면 함께 보여줄 수 있어요'}</div></div>${b ? swHTML(CW.showBody, 'cwBody') : `<button class="btn s flat" data-a="goMeasureBody">입력</button>`}</div>
    <button class="btn pri full" style="margin-top:22px;height:54px" data-a="cwSave" id="cw-go">등록하기</button>
  </div><div style="height:28px"></div>`;
};
ACT.goMeasureBody = () => { if (typeof goMeasure === 'function') goMeasure(1); };
ACT.cwKind = t => { CW.kind = t.dataset.v; reRender(); };
ACT.cwCat = t => { CW.cat = CW.cat === t.dataset.v ? '' : t.dataset.v; reRender(); };
ACT.cwSz = t => { CW.sz = CW.sz === t.dataset.v ? '' : t.dataset.v; reRender(); };
ACT.cwBody = () => { CW.showBody = !CW.showBody; reRender(); };
ACT.cwProdX = () => { CW.pid = null; CW.sz = ''; reRender(); };
INP.cwText = t => { CW.text = t.value; const n = t.value.trim().length, a = $('#cw-n'), h = $('#cw-hint'); if (a) a.textContent = n + '/500'; if (h) h.textContent = n < 10 ? `${10 - n}자 더 써 주세요` : '좋아요'; };
/* 상품 검색 시트 */
const cmProdList = q => { q = q.trim().toLowerCase(); if (!q) return []; return PR.filter(p => genderOk(p) && ((p.n || '').toLowerCase().includes(q) || ((brandById[p.b] || {}).n || '').toLowerCase().includes(q))).slice(0, 8); };
const cmProdRows = q => { const ls = cmProdList(q); return ls.map(p => `<button class="li" data-a="cwProdSet" data-v="${p.id}" style="padding:10px 16px"><span class="ph" style="width:40px;height:40px;flex:none"><span>이미지</span>${pimg(p.id)}</span><span class="grow" style="text-align:left"><span class="xs mute">${esc((brandById[p.b] || {}).n || '')}</span><b class="sm ellip" style="display:block">${esc(p.n)}</b></span></button>`).join('') || `<div class="xs mute" style="padding:16px">${q.trim() ? '찾는 상품이 없어요. 상품 없이도 글을 쓸 수 있어요' : '브랜드나 상품명을 입력해 주세요'}</div>`; };
ACT.cwProd = () => { CMQ = ''; sheet(`<h3>상품 연결</h3><input class="inp rnd mt12" id="cw-q" data-i="cwQ" placeholder="예) 유니클로 셔츠" autocomplete="off"><div class="list" id="cw-res" style="margin:8px -16px 0;max-height:50vh;overflow:auto">${cmProdRows('')}</div>`, true); setTimeout(() => { const i = $('#cw-q'); if (i) i.focus(); }, 80); };
INP.cwQ = t => { CMQ = t.value; const r = $('#cw-res'); if (r) r.innerHTML = cmProdRows(CMQ); };
ACT.cwProdSet = t => { const p = prodById[t.dataset.v]; CW.pid = p.id; CW.cat = p.c; closeSheet(); reRender(); };
ACT.cwSave = async t => {
  const text = CW.text.trim();
  if (text.length < 10) { toast('내용을 10자 이상 써 주세요'); shake(t); const ta = $('#cw-t'); if (ta) { ta.classList.add('bad6'); ta.focus(); } return; }
  const b = CW.showBody ? S.body : null;
  const p = { id: 'CP' + Date.now(), kind: CW.kind, text, pid: CW.pid, cat: CW.cat || (CW.pid && prodById[CW.pid]?.c) || '', sz: CW.sz, h: b?.h, w: b?.w, name: nick(), uid: S.profile.uid, date: today(), ts: Date.now(), mine: true };
  t.disabled = true;
  if (CM.dbOk === null) await cmLoad();
  if (CM.dbOk && cmUser()) {
    try {
      const { data, error } = await cmDB().from('community_posts').insert({ kind: p.kind, body: text, product_id: p.pid, category: p.cat || null, size: p.sz || null, author_nick: p.name, author_h: p.h ?? null, author_w: p.w ?? null }).select().single();
      if (error) throw error; p.id = data.id; p.db = true;
    } catch (e) { t.disabled = false; toast('글을 저장하지 못했어요. 잠시 후 다시 시도해 주세요'); console.warn('[커뮤니티] 글 저장 실패', e); return; }
  }
  CM.posts.unshift(p); CW = null; CMF.kind = '전체'; CMF.sort = 'new';
  stack.pop(); if (stack.at(-1).v !== 'community') stack.push({ v: 'community', p: {} }); stack.push({ v: 'post', p: { id: p.id } }); render(); $('#view').scrollTop = 0; toast('글을 등록했어요');
};
/* 작성 중 나가기 확인 */
const _cmBackConfirm = ACT.backConfirm;
ACT.backConfirm = () => {
  if (stack.at(-1).v === 'cWrite' && CW && (CW.text.trim() || CW.pid)) { sheet(`<h3>작성 중인 글이 있어요</h3><p class="sub" style="margin:6px 0 14px">지금 나가면 쓴 내용이 사라져요.</p><div class="row" style="gap:8px"><button class="btn flat full" data-a="sheetClose">계속 쓰기</button><button class="btn pri full" data-a="leaveForm">나가기</button></div>`); return; }
  _cmBackConfirm();
};
/* 앱 시작 때 DB 글 불러오기(홈 미리보기에도 보이게) */
(window.FS_AUTH_READY || Promise.resolve()).then(cmLoad).then(() => { const v = stack.at(-1)?.v; if (['home', 'community'].includes(v)) reRender(); }).catch(() => { });
