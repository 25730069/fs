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
/* 상품 실측 카드: 옷 위에 커서를 두고 말풍선(상품 실측) + MY 치수를 붙여요.
   누끼 사진이 있으면 그 사진 위에, 없으면 기본 실루엣 위에 그려요. */
const VZ_TEE = 'M130 56 81 73 38 128 70 151 98 127 98 354 302 354 302 127 330 151 362 128 319 73 270 56 242 70H158Z';
const VZ_DEF = {   // 기본 실루엣 위 커서 위치 (off = 실루엣을 가운데로 옮기는 값)
  상의: { d: VZ_TEE, off: [0, 0], vb: 390, p: { 어깨: [112, 70], 가슴: [262, 168], 소매: [58, 126], 총장: [200, 330] } },
  아우터: { d: VZ_SHAPES.아우터.d, off: [60, 28], vb: 350, p: { 어깨: [100, 54], 가슴: [205, 125], 소매: [48, 130], 총장: [150, 258] } },
  하의: { d: VZ_SHAPES.하의.d, off: [60, 28], vb: 350, p: { 허리: [110, 32], 힙: [200, 90], 허벅지: [100, 170], 총장: [112, 250] } },
  원피스: { d: VZ_SHAPES.원피스.d, off: [60, 28], vb: 350, p: { 어깨: [117, 34], 가슴: [190, 92], 허리: [108, 132], 총장: [150, 258] } }
};
const VZ_CURSOR = 'M0 0 0 16.5 4.2 12.8 6.9 19 9.6 17.8 6.9 11.7 12.5 11.7Z';
const vzBubble = (w, q = 4, r = 15) => { const x0 = -w / 2, x1 = w / 2; return `M${x0 + q} -15H${x1 - r}A${r} ${r} 0 0 1 ${x1} 0A${r} ${r} 0 0 1 ${x1 - r} 15H${x0 + r}A${r} ${r} 0 0 1 ${x0} 0V${-15 + q}A${q} ${q} 0 0 1 ${x0 + q} -15Z`; };
function vzLayout(items, vbH) {
  const hw = o => Math.max(o.mainW, o.subW) / 2;
  const covers = (o, cx, q) => q !== o && q.p.x > cx - hw(o) - 8 && q.p.x < cx + hw(o) + 8 && q.p.y > o.cy - 19 && q.p.y < o.cy + 47;
  for (const o of items) {   // 오른쪽 우선, 화면 밖이거나 다른 커서를 가리면 왼쪽으로
    o.cy = o.p.y + 30;
    const right = o.p.x + 14 + o.mainW / 2, left = o.p.x - 14 - o.mainW / 2;
    const okR = right + o.mainW / 2 <= 414 && !items.some(q => covers(o, right, q)), okL = left - o.mainW / 2 >= 6 && !items.some(q => covers(o, left, q));
    o.flip = !okR && okL; o.cx = Math.min(Math.max(o.flip ? left : right, o.mainW / 2 + 4), 416 - o.mainW / 2);
  }
  const box = o => ({ l: o.cx - hw(o), r: o.cx + hw(o), t: o.cy - 15, b: o.cy + (o.sub != null ? 43 : 15) });
  items.sort((a, b) => a.cy - b.cy);
  for (let i = 0; i < items.length; i++) for (let j = 0; j < i; j++) {   // 말풍선끼리 겹치면 아래로
    const A = box(items[j]), B = box(items[i]);
    if (A.l < B.r + 4 && B.l < A.r + 4 && A.t < B.b + 4 && B.t < A.b + 4) items[i].cy = A.b + 19;
  }
  for (const o of items) o.cy = Math.min(Math.max(o.cy, 19), vbH - 46);
  return items;
}
const vzGarment = (A, ev) => {
  const parts = PARTS[A.cat], def = VZ_DEF[A.cat]; if (!parts || !def) return '';
  const rows = Object.fromEntries(ev.rows.map(r => [r.part, r])), ct = A.cutout && A.cutout.src ? A.cutout : null;
  let bg, vbH, P = {};
  if (ct) {
    const k = Math.min(332 / ct.w, 330 / ct.h), w = ct.w * k, h = ct.h * k, x = (420 - w) / 2, y = 40, g = (ct.geo || {})[A.cat === '하의' ? 'bottom' : A.cat === '원피스' ? 'dress' : 'top'] || {};
    vbH = Math.max(300, Math.round(h + 112));
    bg = `<image href="${ct.src}" x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="none"/>`;
    parts.forEach(n => { if (g[n]) P[n] = { x: x + g[n].x * w, y: y + g[n].y * h }; });
    if (P.어깨 && P.가슴) { const gy = P.어깨.y + 84, cap = y + h * 0.7; if (P.가슴.y < gy) P.가슴.y = Math.min(gy, Math.max(cap, P.가슴.y)); }   // 어깨 말풍선 아래에 가슴 커서가 오도록
  } else {
    vbH = def.vb; bg = `<g transform="translate(${def.off[0]} ${def.off[1]})"><path class="vz-g" d="${def.d}"/></g>`;
    parts.forEach(n => { if (def.p[n]) P[n] = { x: def.p[n][0] + def.off[0], y: def.p[n][1] + def.off[1] }; });
  }
  const items = [];
  parts.forEach(k => {
    const r = rows[k]; if (!r || r.garment == null || !P[k]) return;
    const my = r.len ? (r.body != null ? r.body : null) : (r.diff != null ? r1(r.garment - r.diff) : null), value = String(r.garment), sub = my != null ? String(my) : null;
    items.push({ k, value, sub, bad: isBad(r), p: P[k], mainW: Math.max(72, (k.length + value.length) * 10 + 22), subW: sub != null ? Math.max(65, sub.length * 7.5 + 18) : 0 });
  });
  vzLayout(items, vbH);
  let svg = bg;
  items.forEach((o, i) => { svg += `<g transform="translate(${o.p.x.toFixed(1)} ${o.p.y.toFixed(1)}) scale(1.15)"><g class="vz-cu" style="--d:${120 + i * 110}ms"><path d="${VZ_CURSOR}" class="vz-cur"/></g></g>`; });
  items.forEach((o, i) => {
    svg += `<g transform="translate(${o.cx.toFixed(1)} ${o.cy.toFixed(1)})"><g class="vz-pop" style="--d:${260 + i * 110}ms"><path d="${vzBubble(o.mainW)}"${o.flip ? ' transform="scale(-1 1)"' : ''} class="vz-bb ${o.bad ? 'bad' : ''}"/>
      <text y="5" class="vz-tx" text-anchor="middle"><tspan class="n">${esc(o.k)} </tspan><tspan class="v">${esc(o.value)}</tspan></text>` +
      (o.sub != null ? `<rect x="${-o.subW / 2}" y="20" width="${o.subW}" height="23" rx="11.5" class="vz-sb"/><text y="36" class="vz-st" text-anchor="middle">MY ${esc(o.sub)}</text>` : '') + '</g></g>';
  });
  return `<div class="vz"><div class="vz-lg"><span><i class="d on"></i>상품 실측</span><span><i class="d"></i>MY 치수</span></div>
    <div class="vz-bx"><svg viewBox="0 0 420 ${vbH}" role="img" aria-label="상품 실측과 내 치수 비교: ${items.map(o => esc(o.k) + ' ' + o.value + (o.sub != null ? ', 내 치수 ' + o.sub : '')).join(' / ')}">${svg}</svg></div></div>`;
};
/* 올린 사이즈표 전체 */
const vzChartTable = (A, sel) => {
  const sizes = Object.keys(A.chart || {}); if (!sizes.length) return '';
  const parts = PARTS[A.cat].filter(k => sizes.some(s => A.chart[s][k] != null));
  return `<h2 class="rs-t">사이즈표</h2><div class="vz-tw"><table class="cmpt vzt"><thead><tr><th>(cm)</th>${parts.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${sizes.map(s => `<tr class="${s === sel ? 'vz-on' : ''}"><td><b>${sizes.length === 1 ? 'FREE' : s}</b></td>${parts.map(k => `<td>${A.chart[s][k] ?? '-'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};
/* 옷장 옷의 치수: 직접 담긴 값 → 분석 기록 → 등록 상품 순서 */
const vzOnly = A => { const k = Object.keys((A && A.chart) || {}); return k.length === 1 ? A.chart[k[0]] : null; };   // 사이즈가 하나뿐인(프리) 표
const vzClosetChart = c => {
  if (c.sizeChart) return c.sizeChart;
  const rec = c.fromRecord && S.records.find(r => r.id === c.fromRecord); if (rec && rec.chart && (rec.chart[c.size] || vzOnly(rec))) return rec.chart[c.size] || vzOnly(rec);
  const p = c.productId && prodById[c.productId]; return p && p.ch && p.ch[c.size] ? p.ch[c.size] : null;
};
function cmpHTML(cat, tvals, tlabel) {
  const all = S.closet.filter(c => c.cat === cat), items = all.filter(c => vzClosetChart(c));
  const head = '<div class="cmpbox"><b>내 옷장과 비교</b>';
  if (!all.length) return head + '<p class="sm mute" style="margin:6px 0 12px">내 옷장에 같은 종류의 옷이 없어요. 입어본 옷을 피드백으로 남기면 치수가 자동으로 담겨요.</p><button class="btn s flat" data-a="vzCloset">내 옷장 보기</button></div>';
  if (!items.length) return head + `<p class="sm mute" style="margin:6px 0 12px">옷장의 ${esc(cat)} ${all.length}벌에 치수가 없어요. 옷을 눌러 사이즈표를 입력하면 바로 비교할 수 있어요.</p><div class="chips scroll" style="margin:0 -4px;padding:0 4px">${all.map(c => `<button class="chip" data-a="closetEdit" data-v="${c.id}">${esc((c.name || c.brand || '내 옷').slice(0, 14))} ${esc(c.size)} · 치수 입력 ›</button>`).join('')}</div></div>`;
  const cur = items.find(c => c.id === CMPID) || items[0], rv = vzClosetChart(cur);
  const diffs = PARTS[cat].filter(k => rv[k] != null && tvals[k] != null).map(k => ({ k, a: rv[k], b: tvals[k], d: r1(tvals[k] - rv[k]) }));
  const word = (k, d) => ['총장', '소매'].includes(k) ? (d > 0 ? '길어요' : '짧아요') : k === '어깨' ? (d > 0 ? '넓어요' : '좁아요') : (d > 0 ? '커요' : '작아요');
  const big = diffs.filter(x => Math.abs(x.d) >= 1).sort((a, c) => Math.abs(c.d) - Math.abs(a.d)).slice(0, 2);
  const nm = c => esc((c.name || c.brand || '내 옷').slice(0, 14)) + ' ' + esc(c.size);
  return `${head}<p class="xs mute" style="margin:4px 0 0">옷장에서 비교할 옷을 골라 보세요</p>
  <div class="chips scroll" style="margin:10px -4px 0;padding:0 4px">${all.map(c => { const ok = !!vzClosetChart(c); return `<button class="chip ${c.id === cur.id ? 'on' : ''}" ${ok ? `data-a="cmpPick" data-v="${c.id}"` : `data-a="closetEdit" data-v="${c.id}" style="opacity:.55"`}>${nm(c)}${ok ? '' : ' · 치수 입력 ›'}</button>`; }).join('')}</div>
  <p class="cmps">${big.length ? big.map(x => `${x.k} ${Math.abs(x.d)}cm ${word(x.k, x.d)}`).join(' · ') : '내 옷장 옷과 거의 같아요'}</p>
  <table class="cmpt"><thead><tr><th></th><th>${nm(cur)}</th><th>이 옷 ${esc(tlabel)}</th><th>차이</th></tr></thead><tbody>${diffs.map(x => `<tr><td>${x.k}</td><td>${x.a}</td><td>${x.b}</td><td style="font-weight:${Math.abs(x.d) >= 2 ? 800 : Math.abs(x.d) >= 1 ? 600 : 400}">${x.d > 0 ? '+' : ''}${x.d}</td></tr>`).join('')}</tbody></table></div>`;
}
ACT.vzCloset = () => tab('records');
/* 옷장에 담을 때 입은 사이즈의 치수도 같이 저장 */
{ const _mc = window.moveToCloset || moveToCloset; moveToCloset = function (A) { _mc(A); try { const c = S.closet.find(x => x.fromRecord === A.id), z = A.fb && A.fb.size; const ch = A.chart && (A.chart[z] || vzOnly(A)); if (c && ch) c.sizeChart = { ...ch }; } catch (e) {} }; }

const vzIc = {
  pen: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.100 2.100 0 0 0-3-3L5 17v3Z M14 7l3 3"/></svg>',
  del: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.500h6V7M6.500 7l.8 12.500h9.400L17.500 7M10 11v5M14 11v5"/></svg>'
};
const _vzr = V.result;
V.result = p => {
  let h = _vzr(p);
  try {
    const A = p.rid ? S.records.find(r => r.id === p.rid) : CUR, o = A && analysisOutcome(A); if (!o) return h;
    const sel = A.sel && o.evs[A.sel] ? A.sel : o.best, ev = o.evs[sel];
    const a = h.indexOf('<h1 class="rs-h">'), b = h.indexOf('<div class="rs-m">'); if (a < 0 || b < 0) return h;
    let head = h.slice(a, b).replace(/<button class="btn pri full"[^>]*data-a="mSimilar">.*?<\/button>/s, '');
    const szTxt = o.single ? 'FREE' : sel;
    const card = `<div class="aic"><div class="aic-i">✦</div><div class="aic-b"><b class="aic-t">AI 핏 코멘트 <span class="aic-sz">${esc(szTxt)} 기준</span></b>${head}<div class="aic-n"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v.5M12 11.5V16"/></svg>체형과 선호 핏을 함께 반영했어요.</div></div></div>`;
    let out = h.slice(0, a) + vzGarment(A, ev) + card + h.slice(b);
    if (A.cutout && A.cutout.src) out = out.replace(/(<div class="rs-prod">)<span class="ph"><span>이미지<\/span>.*?<\/span>/s, `$1<span class="ph cut"><img src="${A.cutout.src}" alt="${esc(A.productName || A.cat)}"></span>`);
    // 프리 사이즈는 부위별 목록을 보여주지 않아요 (그림에 이미 나와요)
    const t = out.indexOf('<h2 class="rs-t">' + (o.single ? '프리 사이즈' : sel) + ' 부위별</h2>');
    if (t >= 0) {
      const sc = vzChartTable(A, sel);
      if (o.single) { const q = out.indexOf('<div class="plist">', t), c = [out.indexOf('<h2 class="rs-t">', q), out.indexOf('<div class="acc field"', q)].filter(x => x >= 0), e = c.length ? Math.min(...c) : out.length; out = out.slice(0, t) + sc + out.slice(e); }
      else out = out.slice(0, t) + sc + out.slice(t);
    }
    if (p.rid) {
      // 아래쪽의 "착용 피드백 남기기" 버튼 · 카드 · 휴지통을 걷어내고, 위쪽에 연필 · 휴지통 아이콘을 둬요
      const k0 = out.search(/<button class="btn (pri|flat) full" data-a="fbOpen"[^>]*margin:16px 0 14px/);
      if (k0 >= 0) {
        const k1 = out.indexOf('aria-label="이 기록 삭제"', k0), k2 = k1 >= 0 ? out.indexOf('</button>', k1) + 9 : -1;
        if (k2 > 0) {
          const f = A.fb, sum = f ? `<div class="card mt16 rs-fb"><b>착용 피드백</b><p class="sm" style="margin:6px 0 0">실제 <b>${esc(f.size)}</b> 사이즈 · 전체 <b>${esc(f.overall)}</b>${f.memo ? '<br><span class="mute">' + esc(f.memo) + '</span>' : ''}</p></div>` : '';
          out = out.slice(0, k0) + sum + out.slice(k2);
        }
      }
      out = out.replace('<div class="rs">', `<div class="rs"><div class="rs-ac"><button data-a="fbOpen" data-v="${A.id}" aria-label="${A.fb ? '착용 피드백 수정' : '착용 피드백 남기기'}">${vzIc.pen}</button><button data-a="recDelAsk" data-v="${A.id}" aria-label="이 기록 삭제">${vzIc.del}</button></div>`);
    }
    return out;
  } catch (e) { return h; }
};
