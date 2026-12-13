/* 기록 · 내 옷장: 검색창 아래 필터 드롭다운(종류 · 사이즈 · 입어보니 · 브랜드 · 폴더 · 기간)과 정렬 드롭다운.
   고른 조건은 기존 RX 상태를 그대로 써서, 검색창 자동완성·칩과 함께 동작해요. */
const RXD = { open: null };
const RX_CHEV = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const RX_TICK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const RX_SORTS = [['new', '최신순'], ['old', '오래된순'], ['brand', '가나다순']];
const RX_MULTI = ['cats', 'sizes', 'fit', 'brands', 'folders', 'months'];
const rxDefs = () => [['cats', '종류'], ['sizes', '사이즈'], ['fit', '입어보니'], ['brands', '브랜드'], ...(RK === '내 옷장' ? [['folders', '폴더']] : []), ['months', '달'], ['period', '기간']];
const rxFolderName = id => ((S.folders || []).find(f => f.id === id) || {}).name || '폴더';

const RX_SLIDERS = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>';
const rxMonthL = m => `${+m.slice(0, 4)}년 ${+m.slice(5, 7)}월`;
const rxN = () => rxCount() + (RX.months || []).length;
const rxChipRow = () => { const n = rxN(); return `<button class="rxc ${n ? 'on' : ''} ${RXD.open === 'filter' ? 'open' : ''}" data-a="rxMenu" data-v="filter" aria-haspopup="dialog" aria-expanded="${RXD.open === 'filter'}">${RX_SLIDERS}필터${n ? ` <b class="rxn">${n}</b>` : ''}</button>` + (RX.months || []).map(m => `<button class="chip x" data-a="rxMonthRm" data-v="${m}">${rxMonthL(m)}</button>`).join(''); };

/* 메뉴 항목: [값, 이름, 개수, 선택됨] */
function rxOptions(k) {
  const base = rxBase(), uniq = a => [...new Set(a.filter(Boolean))], cnt = (key, v) => recordItems({ [key]: Array.isArray(RX[key]) || RX_MULTI.includes(key) ? [v] : v }).length;
  let list = [];
  if (k === 'sort') return RX_SORTS.map(([v, l]) => [v, l, null, RSORT === v]);
  if (k === 'cats') list = CATS.map(c => [c, c]);
  if (k === 'sizes') list = uniq(base.map(sizeOfItem)).sort((a, b) => (SZ.indexOf(a) < 0 ? 99 : SZ.indexOf(a)) - (SZ.indexOf(b) < 0 ? 99 : SZ.indexOf(b)) || String(a).localeCompare(b)).map(s => [s, s]);
  if (k === 'fit') list = ['작아요', '맞아요', '커요'].map(f => [f, '입어보니 ' + f]);
  if (k === 'brands') list = uniq(base.map(brandOfItem)).sort((a, b) => a.localeCompare(b, 'ko')).map(b => [b, b]);
  if (k === 'folders') list = (S.folders || []).map(f => [f.id, f.name]);
  if (k === 'months') list = uniq(base.map(x => String(x.d || '').slice(0, 7))).filter(m => /^\d{4}\.\d{2}$/.test(m)).sort().reverse().map(m => [m, rxMonthL(m)]);
  if (k === 'period') return PERIODS.map(p => [p, p, null, (RX.period || '전체') === p]);
  const sel = RX[k] || [];
  return list.map(([v, l]) => [v, l, cnt(k, v), sel.includes(v)]).filter(o => o[3] || o[2] > 0);
}
function rxPopOpen(k, anchor) {
  rxPopClose(true); RXD.open = k;
  const a = anchor || document.querySelector(`[data-a="rxMenu"][data-v="${k}"]`); if (!a) { RXD.open = null; return; }
  const el = document.createElement('div'); el.id = 'rxpop'; el.className = 'rxpop'; el.setAttribute('role', k === 'filter' ? 'dialog' : 'listbox');
  if (k === 'filter') {
    el.classList.add('wide');
    el.innerHTML = rxDefs().map(([g, l]) => { const o = rxOptions(g); if (!o.length) return ''; const per = g === 'period';
      return `<div class="rxg"><div class="rxgt">${l}</div><div class="rxgc">${o.map(([v, lb, n, on]) => `<button class="rxf ${on ? 'on' : ''}" aria-pressed="${on}" data-a="rxPick" data-k="${g}" data-v="${esc(v)}">${esc(lb)}${n != null && !per ? `<i>${n}</i>` : ''}</button>`).join('')}</div></div>`; }).join('') +
      `<div class="rxfoot"><button class="rxo clr" data-a="rxPopClr" data-k="filter">초기화</button><button class="rxdone" data-a="rxDone">${recordItems().length}벌 보기</button></div>`;
  } else {
  const opts = rxOptions(k), multi = RX_MULTI.includes(k), any = multi && (RX[k] || []).length;
  el.innerHTML = (opts.length ? opts.map(([v, l, n, on]) => `<button class="rxo ${on ? 'on' : ''}" role="option" aria-selected="${on}" data-a="rxPick" data-k="${k}" data-v="${esc(v)}">${multi ? `<span class="rxk">${on ? RX_TICK : ''}</span>` : ''}<span class="lb">${esc(l)}</span>${n != null ? `<span class="n">${n}</span>` : ''}${!multi && on ? `<span class="tk">${RX_TICK}</span>` : ''}</button>`).join('') : '<div class="rxe">고를 수 있는 항목이 없어요</div>') +
    (any ? `<button class="rxo clr" data-a="rxPopClr" data-k="${k}">선택 해제</button>` : '');
  }
  document.body.appendChild(el);
  const r = a.getBoundingClientRect(), v = $('#view').getBoundingClientRect(), w = Math.min(k === 'filter' ? 340 : 240, v.width - 16);
  el.style.width = w + 'px';
  let left = k === 'sort' ? r.right - w : r.left; left = Math.max(v.left + 8, Math.min(left, v.right - w - 8));
  const room = window.innerHeight - 76;   // 아래 탭바 위까지
  el.style.maxHeight = Math.min(k === 'filter' ? 460 : 340, room - 16) + 'px'; el.style.left = left + 'px';
  const h = el.offsetHeight; let top = r.bottom + 6; if (top + h > room) top = Math.max(8, r.top - 6 - h);   // 아래가 모자라면 위로 펼쳐요
  el.style.top = top + 'px';
  document.querySelectorAll('[data-a="rxMenu"]').forEach(b => { const on = b.dataset.v === k; b.classList.toggle('open', on); b.setAttribute('aria-expanded', on); });
}
function rxPopClose(keep) {
  const e = $('#rxpop'); if (e) e.remove(); if (!keep) { RXD.open = null; document.querySelectorAll('[data-a="rxMenu"].open').forEach(b => { b.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); }); }
}
ACT.rxMenu = t => { const k = t.dataset.v; if (RXD.open === k && $('#rxpop')) rxPopClose(); else rxPopOpen(k, t); };
ACT.rxPick = t => {
  const k = t.dataset.k, v = t.dataset.v, y = $('#view').scrollTop, open = RXD.open, ps = ($('#rxpop') || {}).scrollTop || 0;
  if (k === 'sort') RSORT = v;
  else if (k === 'period') RX.period = RX.period === v ? '전체' : v;
  else { const c = RX[k] || []; RX[k] = c.includes(v) ? c.filter(x => x !== v) : [...c, v]; }
  reRender(); $('#view').scrollTop = y;
  if (open === 'filter') { rxPopOpen('filter'); const e = $('#rxpop'); if (e) e.scrollTop = ps; } else rxPopClose();
};
ACT.rxPopClr = t => {
  const k = t.dataset.k, y = $('#view').scrollTop, ps = ($('#rxpop') || {}).scrollTop || 0;
  if (k === 'filter') { const q = RX.q; RX = RX0(); RX.q = q; } else RX[k] = [];
  reRender(); $('#view').scrollTop = y; rxPopOpen(k); const e = $('#rxpop'); if (e) e.scrollTop = ps;
};
ACT.rxDone = () => rxPopClose();
ACT.rxMonthRm = t => { RX.months = (RX.months || []).filter(m => m !== t.dataset.v); reRender(); };
document.addEventListener('click', e => { if ($('#rxpop') && !e.target.closest('#rxpop, [data-a="rxMenu"]')) rxPopClose(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') rxPopClose(); });
document.addEventListener('scroll', e => { if ($('#rxpop') && e.target && e.target.id === 'view') rxPopClose(); }, true);

/* 기록 화면에 끼워 넣기 */
{
  const _vr = V.records;
  V.records = p => {
    rxPopClose(); let h = _vr(p); if (typeof h !== 'string') return h;
    try {
      const a = '<div class="rxdd" id="rxdd"></div></div>';
      if (h.includes(a)) h = h.replace(a, a + `<div class="rxrow" id="rxrow">${rxChipRow()}</div>`);
      h = h.replace(/<button class="link" data-a="rSort"[^>]*>.*?<\/button>/s, `<button class="rxs ${RXD.open === 'sort' ? 'open' : ''}" data-a="rxMenu" data-v="sort" aria-haspopup="listbox">${(RX_SORTS.find(s => s[0] === RSORT) || RX_SORTS[0])[1]}${RX_CHEV}</button>`);
    } catch (e) { console.error(e); }
    return h;
  };
}
/* 달 필터 + 가나다순(브랜드 → 상품명, 비어 있는 옷은 맨 뒤) */
{
  const _ri = recordItems, none = v => !v || v === (typeof NO_INFO !== 'undefined' ? NO_INFO : '') || v === '브랜드 미입력' || v === '상품명 없음';
  recordItems = function (opt) {
    let l = _ri(opt); const ms = (opt && opt.months) || RX.months || [];
    if (ms.length) l = l.filter(x => ms.includes(String(x.d || '').slice(0, 7)));
    if (RSORT !== 'brand') return l;
    const key = x => [none(brandOfItem(x)) ? 1 : 0, brandOfItem(x), nameOfItem(x)];
    return l.slice().sort((a, b) => { const A = key(a), B = key(b); return A[0] - B[0] || A[1].localeCompare(B[1], 'ko') || A[2].localeCompare(B[2], 'ko'); });
  };
}
/* 다른 화면으로 넘어가면 열려 있던 드롭다운은 닫아요 */
new MutationObserver(() => { if ($('#rxpop') && !$('#rxrow')) rxPopClose(); }).observe($('#view'), { childList: true });
