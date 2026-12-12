/* 옷 추가 화면(통합): "어떤 옷이에요?" 단계를 없애고 한 화면에서
   링크로 불러오기 · 종류 · 브랜드/상품명 · 사이즈(분류별) · 색상 · 착용감 · 부위별 · 메모 · 사진을 입력해요.
   저장은 v06.js 의 fmSave 를 그대로 써요. */

const SIZE_GROUPS = {
  '알파벳': ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'],
  '숫자': ['85', '90', '95', '100', '105', '110', '115', '120'],
  '허리': ['24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '36'],
  '프리': ['FREE']
};
const sizeTabsFor = () => {
  const tabs = [];
  if (FM.linkSizes && FM.linkSizes.length) tabs.push(['링크', FM.linkSizes]);
  const mp = matchProd(); if (mp && (mp.sz || []).length) tabs.push(['상품', mp.sz]);
  Object.entries(SIZE_GROUPS).forEach(([k, v]) => tabs.push([k, v]));
  return tabs;
};
const sizeTabNow = tabs => {
  if (FM.sizeTab && tabs.some(t => t[0] === FM.sizeTab)) return FM.sizeTab;
  if (FM.size) { const t = tabs.find(t => t[1].includes(FM.size)); if (t) return t[0]; }
  return tabs[0][0] === '링크' || tabs[0][0] === '상품' ? tabs[0][0] : (FM.cat === '하의' ? '허리' : '알파벳');
};
const addUrlOk = u => /^https?:\/\/\S+\.\S+/.test((u || '').trim());

function addLinkStatus() {
  if (FM.linkBusy) return '상품 페이지를 읽는 중이에요… (최대 30초)';
  const i = FM.linkInfo; if (!i) return '';
  const nm = i.name ? `“${esc(i.name)}” ` : '';
  if (i.status === 'ok') return `✓ ${nm}· 브랜드·상품명·종류·사이즈를 채웠어요`;
  if (i.status === 'no_chart') return `${nm}· 상품명만 가져왔어요. 사이즈는 직접 골라 주세요`;
  if (i.status === 'blocked') return '이 사이트는 열 수 없었어요. 직접 입력해 주세요';
  if (i.status === 'bad_url') return '링크 주소를 확인해 주세요 (https:// 로 시작해야 해요)';
  return esc(i.msg || '링크를 읽지 못했어요');
}

function addForm(p) {
  if (!FM || (p.id && FM.id !== p.id)) FM = newFM();
  if (!FMS.has(FM)) FMS.set(FM, JSON.stringify(FM));
  const mp = matchProd(), tabs = sizeTabsFor(), tab = sizeTabNow(tabs), list = (tabs.find(t => t[0] === tab) || tabs[0])[1];
  const tgrp = FM.id ? '' : `<div class="af-link"><label class="f" for="af-url">상품 링크로 불러오기 <span class="mute xs b">(선택)</span></label>
    <div class="af-row"><input id="af-url" class="inp" data-i="afUrl" value="${esc(FM.link || '')}" placeholder="상품 페이지 주소를 붙여넣어 주세요" inputmode="url" autocomplete="off"><button class="af-go" data-a="afLink" ${FM.linkBusy ? 'disabled' : ''}>${FM.linkBusy ? '읽는 중' : '불러오기'}</button></div>
    <div class="af-st ${FM.linkInfo && FM.linkInfo.status === 'ok' ? 'ok' : ''}" id="af-st">${addLinkStatus()}</div></div>`;
  return `${topbar(FM.id ? '옷 수정' : '옷 추가', { left: 'close' })}<div class="pg-add">
  ${tgrp}
  <div class="af-sec"><div class="field"><label class="f">종류</label><div class="chips af-cats">${chipsHTML(CATS, FM.cat, 'fmCat')}</div></div>
   <div class="field fmf"><label class="f" for="fm-b">브랜드 <span class="mute xs b">(선택)</span></label><input id="fm-b" class="inp" data-i="fm" data-k="brand" value="${esc(FM.brand)}" placeholder="브랜드 이름" autocomplete="off"><div id="fm-sg-brand"></div></div>
   <div class="field fmf"><label class="f" for="fm-n">상품명 <span class="mute xs b">(선택)</span></label><input id="fm-n" class="inp" data-i="fm" data-k="name" value="${esc(FM.name)}" placeholder="상품명" autocomplete="off"><div id="fm-sg-name"></div></div>
   <div class="field"><label class="f">산 사이즈</label>
    <div class="af-tabs">${tabs.map(([k]) => `<button class="${k === tab ? 'on' : ''}" data-a="afSizeTab" data-v="${esc(k)}">${esc(k)}</button>`).join('')}</div>
    <div class="szs af-szs">${list.map(s => `<button class="${FM.size === s ? 'on' : ''}" data-a="fmSize" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>
   <div class="field" style="margin-bottom:0"><label class="f">색상 <span class="mute xs b">(선택)</span>${FM.color ? ` <b class="af-cn">${esc(FM.color)}</b>` : ''}</label>
    <div class="af-colors">${COLOR_ORD.map(c => `<button class="${FM.color === c ? 'on' : ''}" data-a="fmColor" data-v="${esc(c)}" aria-label="${esc(c)}" aria-pressed="${FM.color === c}"><i style="background:${COLOR_HEX[c]}"></i></button>`).join('')}</div></div></div>
  <div class="af-sec"><div class="field"><label class="f">입어보니</label><div class="af-fit">${['작아요', '맞아요', '커요'].map(f => `<button class="${FM.fit === f ? 'on' : ''}" data-a="fmFit" data-v="${f}">${f}</button>`).join('')}</div></div>
   <div class="field"><label class="f">부위별 <span class="mute xs b">(선택)</span></label>${(PARTS[FM.cat] || []).map(pt => `<div class="pt6"><span>${pt}</span><div>${PARTV(pt).map(v => `<button class="${FM.parts[pt] === v ? 'on' : ''}" data-a="fmPart" data-p="${pt}" data-v="${v}">${v}</button>`).join('')}</div></div>`).join('')}</div>
   <div class="field" style="margin-bottom:0"><label class="f" for="fm-m">메모 <span class="mute xs b">(선택)</span></label><textarea id="fm-m" class="inp ta6" rows="3" maxlength="300" data-i="fm" data-k="memo" placeholder="입어본 느낌을 자유롭게 적어 주세요">${esc(FM.memo)}</textarea><div class="xs mute" style="text-align:right;margin-top:4px"><span id="fm-mc">${FM.memo.length}</span>/300</div></div></div>
  ${phBox(FM.photos || (FM.photos = []))}
  <div class="opts">${mp ? `<div class="opt"><span>후기로 공개<small>${S.body ? S.body.h + ' · ' + S.body.w + '와 함께 보여요' : ''}</small></span>${swHTML(FM.pub, 'fmPub')}</div>` : `<div class="opt"><small style="margin:0">상품 목록에 있는 옷은 후기로 공개할 수 있어요</small></div>`}</div>
  ${FM.id ? `<div class="pad"><button class="link" data-a="cDel" data-v="${FM.id}">이 옷 삭제</button></div>` : ''}</div><div style="height:100px"></div><div class="dock"><button class="btn pri full" data-a="fmSave">저장</button></div>`;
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

ACT.afSizeTab = t => { FM.sizeTab = t.dataset.v; const y = $('#view').scrollTop; reRender(); $('#view').scrollTop = y; };
INP.afUrl = t => { FM.link = t.value; };
ACT.afLink = async () => {
  const url = (FM.link || '').trim();
  if (!addUrlOk(url)) { FM.linkInfo = { status: 'bad_url' }; reRender(); return; }
  if (!AI.on()) { FM.linkInfo = { status: 'error', msg: '분석 서버가 연결되어 있지 않아요 · 직접 입력해 주세요' }; reRender(); return; }
  const snap = FM; snap.linkBusy = true; snap.linkInfo = null; reRender();
  try {
    let r = await AI.readLink(url, snap.cat); const g = r.name ? guessCat(r.name) : '';
    if (g && g !== snap.cat) { snap.cat = g; snap.parts = {}; r = await AI.readLink(url, g); }
    snap.linkInfo = { status: r.status, name: r.name };
    if (r.name) snap.name = r.name.slice(0, 60);
    if (r.brand) { const b = BR.find(x => x.n === r.brand || (x.en && x.en.toLowerCase() === r.brand.toLowerCase())); snap.brand = b ? b.n : r.brand; }
    const sizes = Object.keys(r.chart || {}); snap.linkSizes = sizes; snap.sizeTab = sizes.length ? '링크' : snap.sizeTab; if (sizes.length && !sizes.includes(snap.size)) snap.size = '';
    const mp = matchProd(); if (mp) { snap.cat = mp.c; }
  } catch (e) { snap.linkInfo = { status: 'error', msg: (e.message || '링크를 읽지 못했어요') }; }
  snap.linkBusy = false; if (FM === snap) { const y = $('#view').scrollTop; reRender(); $('#view').scrollTop = y; }
};
