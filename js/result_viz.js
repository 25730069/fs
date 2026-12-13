/* 분석 결과 화면: 옷 그림 위에 부위별 치수(상품 실측 · MY 치수)를 표시하고, 아래에 AI 핏 코멘트를 달아요.
   + 올린 사이즈표 전체 보기 / 내 옷장 옷과 치수 비교(옷장에서 바로 고르기).
   기존 V.result 의 결과를 받아서 머리 문구 부분만 바꿔 끼워요. */
const VZ_SHAPES = {
  상의: { d: 'M105 40 L75 52 L40 95 L62 112 L82 95 L82 255 L218 255 L218 95 L238 112 L260 95 L225 52 L195 40 Q150 62 105 40 Z',
    parts: { 어깨: [82, 58, 218, 58, 50, 20], 가슴: [82, 105, 218, 105, 50, 37], 소매: [44, 100, 44, 150, 13, 52], 총장: [250, 40, 250, 255, 86, 50] } },
  아우터: { d: 'M105 36 L72 50 L38 130 L62 140 L80 105 L80 270 L220 270 L220 105 L238 140 L262 130 L228 50 L195 36 L150 70 Z M150 70 L150 270',
    parts: { 어깨: [80, 56, 220, 56, 50, 19], 가슴: [80, 118, 220, 118, 50, 40], 소매: [44, 134, 44, 184, 13, 56], 총장: [252, 40, 252, 270, 86, 52] } },
  하의: { d: 'M95 30 L205 30 L215 150 L215 275 L160 275 L150 120 L140 275 L85 275 L85 150 Z',
    parts: { 허리: [95, 40, 205, 40, 50, 14], 힙: [88, 84, 212, 84, 50, 31], 허벅지: [85, 160, 140, 160, 15, 54], 총장: [248, 30, 248, 275, 86, 52] } },
  원피스: { d: 'M110 30 L125 30 Q150 50 175 30 L190 30 L205 80 L190 110 L225 275 L75 275 L110 110 L95 80 Z',
    parts: { 어깨: [96, 50, 204, 50, 50, 16], 가슴: [104, 92, 196, 92, 50, 34], 허리: [108, 132, 192, 132, 50, 52], 총장: [250, 30, 250, 275, 86, 52] } }
};
const vzGarment = (A, ev) => {
  const sh = VZ_SHAPES[A.cat]; if (!sh) return '';
  const rows = Object.fromEntries(ev.rows.map(r => [r.part, r]));
  let lines = '', chips = '';
  Object.entries(sh.parts).forEach(([k, [x1, y1, x2, y2, cx, cy]]) => {
    const r = rows[k]; if (!r || r.garment == null) return;
    const my = r.len ? (r.body != null ? r.body : null) : (r.diff != null ? r1(r.garment - r.diff) : null), bad = isBad(r);
    const vert = x1 === x2, a = 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2, hd = 5;
    const head = vert ? `M${x1 - hd} ${y1 + hd} L${x1} ${y1} L${x1 + hd} ${y1 + hd} M${x2 - hd} ${y2 - hd} L${x2} ${y2} L${x2 + hd} ${y2 - hd}` : (y1 === y2 ? `M${x1 + hd} ${y1 - hd} L${x1} ${y1} L${x1 + hd} ${y1 + hd} M${x2 - hd} ${y2 - hd} L${x2} ${y2} L${x2 - hd} ${y2 + hd}` : '');
    lines += `<path d="${a} ${head}" class="vz-ln ${bad ? 'bad' : ''}"/>`;
    chips += `<span class="vz-c ${bad ? 'bad' : ''}" style="left:${cx}%;top:${cy}%"><b>${k} ${r.garment}</b>${my != null ? `<i>MY ${my}</i>` : ''}</span>`;
  });
  return `<div class="vz"><div class="vz-lg"><span><i class="d on"></i>상품 실측</span><span><i class="d"></i>MY 치수</span></div>
    <div class="vz-bx"><svg viewBox="0 0 300 300" aria-hidden="true"><path class="vz-g" d="${sh.d}"/>${lines}</svg>${chips}</div></div>`;
};
/* 올린 사이즈표 전체 */
const vzChartTable = (A, sel) => {
  const sizes = Object.keys(A.chart || {}); if (!sizes.length) return '';
  const parts = PARTS[A.cat].filter(k => sizes.some(s => A.chart[s][k] != null));
  return `<h2 class="rs-t">올린 사이즈표</h2><div class="vz-tw"><table class="cmpt"><thead><tr><th></th>${sizes.map(s => `<th class="${s === sel ? 'vz-on' : ''}">${s}</th>`).join('')}</tr></thead><tbody>${parts.map(k => `<tr><td>${k}</td>${sizes.map(s => `<td class="${s === sel ? 'vz-on' : ''}">${A.chart[s][k] ?? '-'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};
/* 옷장 옷의 치수: 직접 담긴 값 → 분석 기록 → 등록 상품 순서 */
const vzClosetChart = c => {
  if (c.sizeChart) return c.sizeChart;
  const rec = c.fromRecord && S.records.find(r => r.id === c.fromRecord); if (rec && rec.chart && rec.chart[c.size]) return rec.chart[c.size];
  const p = c.productId && prodById[c.productId]; return p && p.ch && p.ch[c.size] ? p.ch[c.size] : null;
};
function cmpHTML(cat, tvals, tlabel) {
  const all = S.closet.filter(c => c.cat === cat), items = all.filter(c => vzClosetChart(c));
  const head = '<div class="cmpbox"><b>내 옷장과 비교</b>';
  if (!all.length) return head + '<p class="sm mute" style="margin:6px 0 12px">내 옷장에 같은 종류의 옷이 없어요. 입어본 옷을 피드백으로 남기면 치수가 자동으로 담겨요.</p><button class="btn s flat" data-a="vzCloset">내 옷장 보기</button></div>';
  if (!items.length) return head + `<p class="sm mute" style="margin:6px 0 12px">옷장의 ${esc(cat)} ${all.length}벌에 치수가 없어요. 사이즈표를 분석한 옷만 비교할 수 있어요.</p><button class="btn s flat" data-a="vzCloset">내 옷장 보기</button></div>`;
  const cur = items.find(c => c.id === CMPID) || items[0], rv = vzClosetChart(cur);
  const diffs = PARTS[cat].filter(k => rv[k] != null && tvals[k] != null).map(k => ({ k, a: rv[k], b: tvals[k], d: r1(tvals[k] - rv[k]) }));
  const word = (k, d) => ['총장', '소매'].includes(k) ? (d > 0 ? '길어요' : '짧아요') : k === '어깨' ? (d > 0 ? '넓어요' : '좁아요') : (d > 0 ? '커요' : '작아요');
  const big = diffs.filter(x => Math.abs(x.d) >= 1).sort((a, c) => Math.abs(c.d) - Math.abs(a.d)).slice(0, 2);
  const nm = c => esc((c.name || c.brand || '내 옷').slice(0, 14)) + ' ' + esc(c.size);
  return `${head}<p class="xs mute" style="margin:4px 0 0">옷장에서 비교할 옷을 골라 보세요</p>
  <div class="chips scroll" style="margin:10px -4px 0;padding:0 4px">${all.map(c => { const ok = !!vzClosetChart(c); return `<button class="chip ${c.id === cur.id ? 'on' : ''}" ${ok ? `data-a="cmpPick" data-v="${c.id}"` : 'disabled style="opacity:.4"'}>${nm(c)}${ok ? '' : ' · 치수 없음'}</button>`; }).join('')}</div>
  <p class="cmps">${big.length ? big.map(x => `${x.k} ${Math.abs(x.d)}cm ${word(x.k, x.d)}`).join(' · ') : '내 옷장 옷과 거의 같아요'}</p>
  <table class="cmpt"><thead><tr><th></th><th>${nm(cur)}</th><th>이 옷 ${esc(tlabel)}</th><th>차이</th></tr></thead><tbody>${diffs.map(x => `<tr><td>${x.k}</td><td>${x.a}</td><td>${x.b}</td><td style="font-weight:${Math.abs(x.d) >= 2 ? 800 : Math.abs(x.d) >= 1 ? 600 : 400}">${x.d > 0 ? '+' : ''}${x.d}</td></tr>`).join('')}</tbody></table></div>`;
}
ACT.vzCloset = () => tab('records');
/* 옷장에 담을 때 입은 사이즈의 치수도 같이 저장 */
{ const _mc = window.moveToCloset || moveToCloset; moveToCloset = function (A) { _mc(A); try { const c = S.closet.find(x => x.fromRecord === A.id), z = A.fb && A.fb.size; if (c && A.chart && A.chart[z]) c.sizeChart = { ...A.chart[z] }; } catch (e) {} }; }

const _vzr = V.result;
V.result = p => {
  const h = _vzr(p);
  try {
    const A = p.rid ? S.records.find(r => r.id === p.rid) : CUR, o = A && analysisOutcome(A); if (!o) return h;
    const sel = A.sel && o.evs[A.sel] ? A.sel : o.best, ev = o.evs[sel];
    const a = h.indexOf('<h1 class="rs-h">'), b = h.indexOf('<div class="rs-m">'); if (a < 0 || b < 0) return h;
    const head = h.slice(a, b), kids = vzGarment(A, ev);
    const card = `<div class="aic"><div class="aic-i">✦</div><div class="aic-b"><b class="aic-t">AI 핏 코멘트</b>${head}<div class="aic-n"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v.5M12 11.5V16"/></svg>체형과 선호 핏을 함께 반영했어요.</div></div></div>`;
    let out = h.slice(0, a) + kids + card + h.slice(b);
    const t = out.indexOf('<h2 class="rs-t">' + (o.single ? '프리 사이즈' : sel) + ' 부위별</h2>');
    if (t >= 0) out = out.slice(0, t) + vzChartTable(A, sel) + out.slice(t);
    return out;
  } catch (e) { return h; }
};
