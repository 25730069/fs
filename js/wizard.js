/* 단계별 입력: 옷 추가 · 착용 피드백 · 사이즈 측정(옷 입력)
   위쪽에는 제품 카드 미리보기가 고정되고(옆에서 배경 테마 선택), 아래에서 한 단계씩 채워요. */
const WZ = { szTab: null };
const WZ_NAMES = ['정보', '착용감', '꾸미기'];
const wzDots = (cur, names) => `<div class="wz-dots">${names.map((n, i) => `<span class="${i + 1 === cur ? 'on' : i + 1 < cur ? 'done' : ''}"><i>${i + 1}</i>${n}</span>`).join('')}</div>`;

/* ----- 사이즈: 시트에서 종류(탭)를 고르고 사이즈를 눌러요 ----- */
function szDraw() {
  const tabs = sizeTabsFor(), tab = WZ.szTab && tabs.some(t => t[0] === WZ.szTab) ? WZ.szTab : sizeTabNow(tabs), list = (tabs.find(t => t[0] === tab) || tabs[0])[1];
  sheet(`<h3>사이즈</h3><div class="wz-stabs">${tabs.map(([k]) => `<button class="${k === tab ? 'on' : ''}" data-a="szTab" data-v="${esc(k)}">${esc(k)}</button>`).join('')}</div>
  <div class="szs af-szs wz-sz">${list.map(s => `<button class="${FM.size === s ? 'on' : ''}" data-a="szPick" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>`);
}
ACT.szOpen = () => { WZ.szTab = null; szDraw(); };
ACT.szTab = t => { WZ.szTab = t.dataset.v; szDraw(); };
ACT.szPick = t => { FM.size = t.dataset.v; closeSheet(); reRender(); };

/* ----- 옷 추가 / 착용 피드백 ----- */
function wzStep1() {
  const fb = !!FM.fbRid;
  const link = fb || FM.id ? '' : `<div class="field"><label class="f" for="af-url">상품 링크 <span class="mute xs b">(선택 · 브랜드·상품명·사이즈를 불러와요)</span></label>
    <div class="af-row"><input id="af-url" class="inp" data-i="afUrl" value="${esc(FM.link || '')}" placeholder="상품 페이지 주소를 붙여넣어 주세요" inputmode="url" autocomplete="off"><button class="af-go" data-a="afLink" ${FM.linkBusy ? 'disabled' : ''}>${FM.linkBusy ? '읽는 중' : '불러오기'}</button></div>
    <div class="af-st ${FM.linkInfo && FM.linkInfo.status === 'ok' ? 'ok' : ''}" id="af-st">${addLinkStatus()}</div></div>`;
  const id = fb ? '' : `<div class="field"><label class="f">종류</label><div class="chips af-cats">${chipsHTML(CATS, FM.cat, 'fmCat')}</div></div>
   <div class="field fmf"><label class="f" for="fm-b">브랜드</label><input id="fm-b" class="inp" data-i="fm" data-k="brand" value="${esc(FM.brand)}" placeholder="브랜드 이름" autocomplete="off"><div id="fm-sg-brand"></div></div>
   <div class="field fmf"><label class="f" for="fm-n">상품명</label><input id="fm-n" class="inp" data-i="fm" data-k="name" value="${esc(FM.name)}" placeholder="상품명" autocomplete="off"><div id="fm-sg-name"></div></div>`;
  return `${link}${id}<div class="field"><label class="f">${fb ? '입은 사이즈' : '사이즈'}</label><button class="af-pick ${FM.size ? 'has' : ''}" data-a="szOpen"><span>${FM.size ? esc(FM.size) : '사이즈 선택'}</span>${ico('chev', 'ico')}</button></div>
   <div class="field" style="margin-bottom:0"><label class="f">색상 <span class="mute xs b">(선택)</span>${FM.color ? ` <b class="af-cn">${esc(FM.color)}</b>` : ''}</label>
    <div class="af-colors">${COLOR_ORD.map(c => `<button class="${FM.color === c ? 'on' : ''}" data-a="fmColor" data-v="${esc(c)}" aria-label="${esc(c)}" aria-pressed="${FM.color === c}"><i style="background:${COLOR_HEX[c]}"></i></button>`).join('')}</div></div>`;
}
const wzStep2 = () => `<div class="field"><label class="f">입어보니</label><div class="af-fit">${['작아요', '맞아요', '커요'].map(f => `<button class="${FM.fit === f ? 'on' : ''}" data-a="fmFit" data-v="${f}">${f}</button>`).join('')}</div></div>
  <div class="field"><label class="f">부위별 <span class="mute xs b">(선택)</span></label>${(PARTS[FM.cat] || []).map(pt => `<div class="pt6"><span>${pt}</span><div>${PARTV(pt).map(v => `<button class="${FM.parts[pt] === v ? 'on' : ''}" data-a="fmPart" data-p="${pt}" data-v="${v}">${v}</button>`).join('')}</div></div>`).join('')}</div>
  <div class="field"><label class="f" for="fm-m">메모 <span class="mute xs b">(선택)</span></label><textarea id="fm-m" class="inp ta6" rows="3" maxlength="300" data-i="fm" data-k="memo" placeholder="입어본 느낌을 자유롭게 적어 주세요">${esc(FM.memo)}</textarea><div class="xs mute" style="text-align:right;margin-top:4px"><span id="fm-mc">${FM.memo.length}</span>/300</div></div>
  ${phBox(FM.photos || (FM.photos = []))}`;
const wzPhotoRow = (S0) => `<div class="ck-pick ${CKS.busy ? 'off' : ''}"><label for="ck-f1">사진 선택</label><label class="alt" for="ck-f2">카메라 촬영</label>${S0.thumb ? '<button class="alt" data-a="ckClear">지우기</button>' : ''}
   <input id="ck-f1" type="file" accept="image/*" hidden data-c="ckPhoto"><input id="ck-f2" type="file" accept="image/*" capture="environment" hidden data-c="ckPhoto"></div>
   <div class="ck-st ${CKS.err ? 'err' : ''}" id="ck-st" role="status">${esc(CKS.status || '옷 전체가 나오게, 배경과 색이 다른 곳에서 찍어 주세요')}</div>`;
function wzStep3() {
  const mp = matchProd(), fb = !!FM.fbRid, notes = FM.notes || [];
  return `<div class="field"><label class="f">옷 사진 <span class="mute xs b">(선택 · 배경이 지워져 카드와 옷장 썸네일이 돼요)</span></label>${wzPhotoRow(FM)}</div>
  <div class="field"><label class="f" for="fm-ft">features <span class="mute xs b">(선택 · 카드에 적혀요)</span></label><input id="fm-ft" class="inp" data-i="fm" data-k="features" value="${esc(FM.features || '')}" placeholder="예: 하이넥, 오버핏" autocomplete="off" maxlength="30"></div>
  <div class="field"><label class="f" for="ck-note">부위 설명 <span class="mute xs b">(화살표로 가리켜요)</span></label>
   <div class="ck-nrow"><input id="ck-note" class="inp" data-i="ckNote" value="${esc(CKS.note)}" placeholder="${FM.thumb ? '예: 하이넥, 퍼프 소매' : '옷 사진을 올리면 쓸 수 있어요'}" maxlength="14" autocomplete="off" ${FM.thumb ? '' : 'disabled'}><button class="ck-add ${CKS.adding ? 'on' : ''}" data-a="ckAdd" ${FM.thumb ? '' : 'disabled'}>${CKS.adding ? '카드를 눌러요' : '추가'}</button></div>
   ${notes.length ? `<div class="ck-notes">${notes.map((n, i) => `<span class="ck-nt">${esc(n.text)}<button data-a="ckDel" data-v="${i}" aria-label="삭제">✕</button></span>`).join('')}</div><div class="ck-q">라벨이나 화살표 끝을 끌어서 위치를 바꿀 수 있어요.</div>` : ''}</div>
  ${mp && !fb ? `<div class="opts"><div class="opt"><span>후기로 공개<small>${S.body ? S.body.h + ' · ' + S.body.w + '와 함께 보여요' : ''}</small></span>${swHTML(FM.pub, 'fmPub')}</div></div>` : ''}
  ${FM.id && !fb ? `<div class="pad" style="padding:8px 0 0"><button class="link" data-a="cDel" data-v="${FM.id}">이 옷 삭제</button></div>` : ''}`;
}
function wzForm(p) {
  if (!FM || (p.id && FM.id !== p.id)) FM = newFM();
  if (!FMS.has(FM)) FMS.set(FM, JSON.stringify(FM));
  const fb = !!FM.fbRid; if (!FM.wz) { FM.wz = fb ? 2 : 1; CKS.status = ''; CKS.err = false; CKS.adding = false; CKS.note = ''; } const st = FM.wz;
  const body = st === 1 ? wzStep1() : st === 2 ? wzStep2() : wzStep3();
  const prev = (st === 3 || (st === 2 && !fb) || (st === 2 && fb)) ? '<button class="btn flat" data-a="wzPrev">이전</button>' : '';
  const next = st === 3 ? `<button class="btn pri" data-a="wzNext">${fb ? '완성하기' : '완성하기'}</button>` : '<button class="btn pri" data-a="wzNext">다음</button>';
  return `${topbar(fb ? '착용 피드백' : FM.id ? '옷 수정' : '옷 추가', { act: 'wzBack' })}<div class="pg-add wz"><div class="wz-top">${ckTopHTML()}${wzDots(st, WZ_NAMES)}</div><div class="wz-body">${body}</div></div>
  <div class="dock wz-dock">${prev}${next}</div>`;
}
const wzGo = n => { FM.wz = n; CKS.status = ''; CKS.err = false; reRender(); document.getElementById('view').scrollTop = 0; };
ACT.wzPrev = () => wzGo(FM.wz - 1);
ACT.wzBack = () => { if (FM.wz === 3 || (FM.wz === 2 && !FM.fbRid)) wzGo(FM.wz - 1); else ACT.backConfirm(); };
ACT.wzNext = () => {
  if (FM.wz === 1) {
    if (!FM.fbRid && !FM.brand.trim() && !FM.name.trim()) { toast('브랜드나 상품명을 하나는 입력해 주세요'); const e = $('#fm-b'); if (e) { e.classList.add('bad6'); shake(e); e.focus(); } return; }
    if (!FM.size.trim()) { toast('사이즈를 골라 주세요'); const e = $('.af-pick'); if (e) shake(e); return; }
    wzGo(2); return;
  }
  if (FM.wz === 2) { wzGo(3); return; }
  if (FM.fbRid) ACT.fbSave2(); else ACT.fmSave();
};
V.closetAdd = p => {
  if (!p.id && !p.full && typeof CA !== 'undefined' && CA && CA.pid && prodById[CA.pid]) {   // 상품 화면의 "후기 쓰기"로 들어온 경우: 그 상품을 미리 채워 둬요
    const pr = prodById[CA.pid]; FM = newFM(); FM.cat = pr.c; FM.brand = brandById[pr.b].n; FM.name = pr.n; FM.size = CA.size || ''; CA.pid = null; p.full = 1;
  }
  return wzForm(p);
};
V.feedback = p => { if (!FM || FM.fbRid !== p.rid) ACT.fbOpen({ dataset: { v: p.rid } }); FB.color = FM.color; FB.photos = FM.photos; FB.memoEdited = !!FM.memo; return wzForm({}); };
V.closetAdd$after = V.feedback$after = () => ckAfter();
ACT.fbOpen = t => {
  const A = S.records.find(r => r.id === t.dataset.v); if (!A) return;
  const f = A.fb || {}, back = { 작음: '작아요', 정핏: '맞아요', 여유: '커요' };
  const sizes = (A.linkSizes && A.linkSizes.length) ? A.linkSizes : Object.keys(A.chart || {});
  FB = { ...newFB(A.cat), rating: f.rating || 0, kw: [...(f.kw || [])] };   // 별점·키워드는 예전 기록을 그대로 보존해요
  FM = { ...newFM(), fbRid: A.id, wz: 2, cat: A.cat, brand: A.brandName && A.brandName !== '브랜드 미입력' ? A.brandName : '', name: A.productName || '', size: f.size || A.rec || '',
    color: f.color || '', fit: back[f.overall] || '맞아요', parts: { ...(f.parts || {}) }, photos: (f.photos || []).map(x => ({ ...x })), memo: f.memo || '', link: A.link || '', linkSizes: sizes, sizeTab: sizes.length ? '분석한 사이즈' : null,
    thumb: A.thumb || '', cardBg: A.cardBg || '', cardBgImg: A.cardBgImg || '', features: A.features || '', notes: (A.notes || []).map(n => ({ ...n, tip: { ...n.tip }, label: { ...n.label } })) };
  FMS.set(FM, JSON.stringify(FM)); go('feedback', { rid: A.id });
};
ACT.fbSave2 = () => {
  const A = S.records.find(r => r.id === FM.fbRid); if (!A) return;
  if (!FM.size.trim()) { toast('입은 사이즈를 골라 주세요'); wzGo(1); return; }
  const first = !A.moved;
  A.fb = { color: FM.color || '', rating: FB.rating || 0, size: FM.size.trim(), overall: { 작아요: '작음', 맞아요: '정핏', 커요: '여유' }[FM.fit], parts: { ...FM.parts }, kw: [...(FB.kw || [])], memo: FM.memo.trim(), photos: FM.photos.map(x => ({ ...x })), date: today() };
  A.thumb = FM.thumb || ''; A.cardBg = FM.cardBg || ''; A.cardBgImg = FM.cardBgImg || ''; A.features = (FM.features || '').trim(); A.notes = FM.notes || [];
  moveToCloset(A); const it = S.closet.find(c => c.fromRecord === A.id); if (it) { it.thumb = A.thumb; it.cardBg = A.cardBg; it.cardBgImg = A.cardBgImg; it.features = A.features; it.notes = A.notes; }
  save(); toast(first ? '피드백을 저장했어요 · 내 옷장으로 옮겨졌어요' : '피드백을 수정했어요'); FM = null; back();
};

/* ----- 사이즈 측정: 옷 입력을 세 단계로 ----- */
const MW_NAMES = ['옷 정보', '옷 사진', '사이즈표'];
const _mwMeasure = V.measure;
V.measure = () => {
  if (!M) M = newM(); if (M.step !== 2) return _mwMeasure();
  if (!M.sub) { M.sub = 1; CKS.status = ''; CKS.err = false; CKS.adding = false; CKS.note = ''; } const sub = M.sub, prods = M.brandId ? PR.filter(p => p.b === M.brandId && p.c === M.cat) : [], prod = M.productId ? prodById[M.productId] : null;
  let body, dock;
  if (sub === 1) {
    body = `<div class="field"><label class="f" for="mlink">상품 링크 <span class="mute xs b">(선택 · 브랜드와 상품명을 불러와요)</span></label><div class="af-row"><input id="mlink" class="inp" inputmode="url" data-i="mM" data-k="link" value="${esc(M.link)}" placeholder="https://…  붙여넣기"><button class="af-go" data-a="mLinkGo" ${M.linkBusy ? 'disabled' : ''}>${M.linkBusy ? '읽는 중' : '불러오기'}</button></div><div id="mlink-st" class="af-st" role="status">${linkStatusHTML()}</div></div>
    <div class="field"><label class="f">종류</label><div class="chips af-cats">${chipsHTML(CATS, M.catSet || M.productId ? M.cat : '', 'mCat')}</div></div>
    <div class="field" style="position:relative"><label class="f" for="ta">브랜드</label><input id="ta" class="inp" autocomplete="off" placeholder="${M.brandManual ? '브랜드명을 직접 입력' : '브랜드 검색 · 눌러서 목록 보기'}" data-i="ta" value="${esc(M.brandText)}" onfocus="taShow()"><div id="ta-list" hidden></div>${M.brandManual ? '<button class="link" data-a="taBackList" style="margin-top:8px;text-decoration:none">‹ 목록에서 고르기</button>' : ''}</div>
    <div class="field"><label class="f" for="mname">상품명</label><input id="mname" class="inp" data-i="mM" data-k="name" value="${esc(M.name)}" placeholder="상품명" autocomplete="off"></div>
    ${prods.length ? `<div class="field"><label class="f" for="msel">등록된 상품 불러오기 <span class="mute xs b">(선택)</span></label><select id="msel" class="inp" data-c="mProd"><option value="">다른 사이트의 상품이에요</option>${prods.map(p => `<option value="${p.id}" ${M.productId === p.id ? 'selected' : ''}>${esc(p.n)}</option>`).join('')}</select></div>` : ''}`;
    dock = '<button class="btn pri" data-a="mwNext">다음</button>';
  } else if (sub === 2) {
    body = `<div class="field"><label class="f">옷 사진 <span class="mute xs b">(선택 · 배경이 지워져서 기록 썸네일이 돼요)</span></label>${wzPhotoRow(M)}</div>`;
    dock = `<button class="btn flat" data-a="mwPrev">이전</button><button class="btn pri" data-a="mwNext">${M.thumb ? '다음' : '건너뛰기'}</button>`;
  } else {
    body = M.productId && prod ? `<div class="card fill row" style="padding:10px 12px;gap:10px;margin-bottom:16px"><span class="ph" style="width:40px;height:48px;flex:none"><span>이미지</span>${pimg(prod.id)}</span><span class="grow sm"><b>${esc(prod.n)}</b><br><span class="mute">등록된 상품이라 사이즈표를 자동으로 가져와요</span></span></div>`
      : `<div class="field"><div class="row between" style="margin-bottom:5px"><label class="f" style="margin:0">사이즈표 사진 <button class="info" data-a="photoInfo" aria-label="어떤 사진을 올리면 되나요?">i</button></label><span class="pill tight">${M.linkChart ? '링크에서 읽음' : '필수'}</span></div>
      <label class="upload" for="mphoto" style="cursor:pointer">${M.photo ? `<img src="${M.photo}" alt="첨부한 사이즈표">` : `<span>${ico('plus', 'ico')}<br><b>사이즈표 사진 올리기</b><br><span class="xs mute">표 전체와 사이즈 이름이 보이게 캡처해 주세요</span></span>`}</label>
      <input id="mphoto" type="file" accept="image/*" hidden data-c="mPhoto">${M.photo ? `<button class="link mt8" data-a="mPhotoDel">사진 지우기</button>` : ''}</div>
      <p class="xs mute" style="margin:4px 0 0">읽은 치수는 결과 화면에서 확인하고 고칠 수 있어요.</p>`;
    dock = `<button class="btn flat" data-a="mwPrev">이전</button><button id="mgo" class="btn pri" data-a="mGo" ${mReady() ? '' : 'disabled'}>사이즈 분석하기</button>`;
  }
  return `${topbar('사이즈 측정', { act: 'mBack' })}${stepper(2)}<div class="pg-add wz"><div class="wz-top">${ckTopHTML()}${wzDots(sub, MW_NAMES)}</div><div class="wz-body">${body}</div></div><div class="dock wz-dock">${dock}</div>`;
};
V.measure$after = () => { if (M && M.step === 2) ckAfter(); };
const mwGo = n => { M.sub = n; CKS.status = ''; CKS.err = false; reRender(); document.getElementById('view').scrollTop = 0; };
ACT.mwPrev = () => mwGo(M.sub - 1);
ACT.mwNext = () => {
  if (M.sub === 1) { if (!(M.brandId || M.brandFree || M.brandManual || M.brandText.trim())) { toast('브랜드를 입력해 주세요 · 링크를 붙여넣으면 자동으로 채워져요'); return; } mwGo(2); return; }
  mwGo(3);
};
const _mwBack = ACT.mBack; ACT.mBack = () => { if (M.step === 2 && (M.sub || 1) > 1) { mwGo(M.sub - 1); return; } _mwBack(); };
const _mwNext = ACT.mNext; ACT.mNext = () => { _mwNext(); if (M && M.step === 2) M.sub = 1; };
