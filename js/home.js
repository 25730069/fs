/* ===== 홈 (2026-12 개편) =====
   배너를 없애고, 홈을 "내 상태 + 다음에 할 행동"으로 채워요.
   1) 내 사이즈 + "이 옷, 나한테 맞을까?"(링크 · 사이즈표 사진 · 직접 입력)
   2) 나와 비슷한 체형이 많이 고른 상품
   3) 비슷한 체형의 폴더
   4) 커뮤니티 미리보기(js/community.js)
   이 파일이 v06.js 의 V.home 을 덮어써요(index.html 에서 community.js 다음에 불러와요). */
let HL = '';   // 링크 입력칸 값(다시 그려져도 남게)
const hwLinkOk = u => /^https?:\/\/[^\s]+\.[^\s]+$/i.test(u);
const hwLast = () => { const last = {}; [...S.records].sort((x, y) => y.date.localeCompare(x.date)).forEach(r => { if (!last[r.cat]) last[r.cat] = r; }); return c => (last[c] ? last[c].rec : '–'); };

function sizeWidgetHTML() {
  const b = S.body, sz = b ? hwLast() : null;
  const me = b
    ? `<div class="hw-me"><button class="hw-me-main" data-a="goMyfit"><span class="hw-k">내 사이즈</span><b class="hw-num">${b.h}cm · ${b.w}kg</b><span class="hw-sub">상의 ${sz('상의')} · 하의 ${sz('하의')} · 아우터 ${sz('아우터')}</span></button><button class="hw-edit" data-a="goMyfit" aria-label="내 사이즈 수정">수정</button></div>`
    : `<div class="hw-me col"><h1 class="hw-title">내 몸에 맞는<br>${U6('사이즈')}를 찾아요</h1>
        <div class="row" style="gap:8px;margin-top:16px"><div class="unit grow"><input id="hq-h" class="inp num" inputmode="numeric" aria-label="키" data-i="hq" data-k="h" value="${esc(HQ.h)}" placeholder="키"><i>cm</i></div><div class="unit grow"><input id="hq-w" class="inp num" inputmode="numeric" aria-label="몸무게" data-i="hq" data-k="w" value="${esc(HQ.w)}" placeholder="몸무게"><i>kg</i></div></div>
        <button class="btn pri full mt12" data-a="hqSave">내 사이즈 저장</button></div>`;
  const photo = b
    ? `<label class="hw-b" for="hm-p">${ico('plus', 'ico')}<span>사이즈표 사진</span></label><input id="hm-p" type="file" accept="image/*" hidden data-c="hmPhoto">`
    : `<button class="hw-b" data-a="hmNeedBody">${ico('plus', 'ico')}<span>사이즈표 사진</span></button>`;
  return `<section class="hw hw-size" aria-label="내 사이즈">${me}
    <div class="hw-try ${b ? '' : 'is-off'}"><b class="hw-q">이 옷, 나한테 맞을까?</b>
      <div class="hw-link"><input id="hm-l" class="hw-in" inputmode="url" autocomplete="off" aria-label="상품 링크" placeholder="상품 링크를 붙여넣어 보세요" data-i="hmL" value="${esc(HL)}" ${b ? '' : 'readonly data-a="hmNeedBody"'} onkeydown="if(event.key==='Enter')ACT.hmLinkGo()"><button class="hw-go" data-a="${b ? 'hmLinkGo' : 'hmNeedBody'}" aria-label="링크로 사이즈 확인">${ico('chev', 'ico')}</button></div>
      <div class="hw-alt">${photo}<button class="hw-b" data-a="${b ? 'hmManual' : 'hmNeedBody'}">${ico('search', 'ico')}<span>직접 입력</span></button></div></div></section>`;
}
INP.hmL = t => { HL = t.value; };
ACT.hmNeedBody = () => { toast('먼저 키와 몸무게를 입력해 주세요'); const i = $('#hq-h'); if (i) i.focus(); };
/* 링크 · 사진 · 직접 입력 → 사이즈 측정 2단계(옷 입력)로 바로 넘어가요 */
ACT.hmLinkGo = () => {
  if (!S.body) { ACT.hmNeedBody(); return; }
  const url = (HL || '').trim();
  if (!hwLinkOk(url)) { toast('https:// 로 시작하는 상품 링크를 붙여넣어 주세요'); const i = $('#hm-l'); if (i) i.focus(); return; }
  M = newM(2); M.link = url; HL = ''; goMeasure(2); ACT.mLinkGo();
};
CHG.hmPhoto = t => {
  if (!S.body) { ACT.hmNeedBody(); return; }
  const f = t.files[0]; if (!f) return;
  readChartPhoto(f, d => { if (!d) { toast('사진을 읽지 못했어요. 다른 사진으로 다시 시도해 주세요'); return; } M = newM(2); M.photo = d; M.photoId = addPhoto('사이즈표', d); save(); goMeasure(2); });
};
ACT.hmManual = () => { if (!S.body) { ACT.hmNeedBody(); return; } M = newM(2); goMeasure(2); };

V.home = () => {
  seedV06();
  const b = S.body, pp = b ? personalProducts(8) : [];
  return `${sizeWidgetHTML()}
  <div class="sec"><div class="sec-h"><h3>${b ? '나와 비슷한 체형이 많이 고른 상품' : '인기 상품'}</h3><button class="link" data-a="plGo" data-pl="${esc(JSON.stringify({}))}">전체</button></div></div>
  ${b ? (pp.length ? carousel('pp', pp.map(x => pCard(x.p, x.size)).join('')) : '<div class="empty" style="padding:16px">비슷한 체형의 후기가 아직 부족해요</div>') : carousel('pop', popularProducts().map(p => pCard(p)).join(''))}
  <div class="sec"><div class="sec-h"><h3>${b ? '비슷한 체형의 폴더' : '인기 폴더'}</h3><button class="link" data-a="goFolders">전체</button></div></div>
  <div class="frow">${(b ? folderFor() : otherFolders()).slice(0, 6).map(fcard).join('')}</div>
  ${typeof communityHomeHTML === 'function' ? communityHomeHTML() : ''}`;
};
/* 이 파일이 늦게 불러와져서, 그 전에 이미 옛 홈이 그려졌다면 새 홈으로 한 번 다시 그려요 */
if (typeof stack !== 'undefined' && stack.at(-1) && stack.at(-1).v === 'home' && document.querySelector('#view')) render();
