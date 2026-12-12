/* 옷 추가 화면 맨 위 "제품 카드" 미리보기.
   브랜드·상품명·색상·특징을 입력하면 카드에 바로 적히고, 사진을 올리면 배경이 지워져(누끼) 카드와 옷장 썸네일이 돼요.
   배경 제거는 @imgly/background-removal (AGPL-3.0)을 사진을 올릴 때만 불러와요. 모델 파일은 처음 한 번 내려받아요. */
const CK_W = 1080, CK_H = 1350, CK_BOX = { x: 160, y: 520, w: 760, h: 740 };
const CK_SANS = 'system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const CK_HAND = '"Gaegu", "Apple SD Gothic Neo", "Malgun Gothic", cursive';
const CK_THEMES = [['dots', '크림 도트'], ['stripe', '스트라이프'], ['paper', '종이'], ['white', '화이트'], ['black', '블랙']];
const CK_BGCACHE = {}, CK_THUMBS = {}, CK_IMG = {}; let CK_LIB = null;
const CKS = { busy: false, job: 0, status: '', err: false, adding: false, note: '', drag: null };

const CK_PHOTO = {};
function ckPhotoBg(src) {   // 갤러리에서 고른 사진을 카드 크기에 맞춰 채워요 (글자가 안 보이지 않게 밝기도 확인)
  let e = CK_PHOTO[src]; if (e) return e;
  const c = document.createElement('canvas'); c.width = CK_W; c.height = CK_H; e = CK_PHOTO[src] = { canvas: c, dark: false, ready: false };
  const im = new Image(); im.onload = () => {
    const g = c.getContext('2d'), k = Math.max(CK_W / im.naturalWidth, CK_H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; g.drawImage(im, (CK_W - w) / 2, (CK_H - h) / 2, w, h);
    const d = g.getImageData(0, 0, CK_W, 460).data; let sum = 0, n = 0; for (let i = 0; i < d.length; i += 64) { sum += .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; n++; }
    e.dark = sum / n < 120; e.ready = true; ckDraw(); };
  im.src = src; return e;
}
function ckBgCanvas(k) {
  if (CK_BGCACHE[k]) return CK_BGCACHE[k];
  const c = document.createElement('canvas'); c.width = CK_W; c.height = CK_H; const r = c.getContext('2d');
  const gingham = (base, col, s) => { r.fillStyle = base; r.fillRect(0, 0, CK_W, CK_H); r.fillStyle = col; for (let x = 0; x < CK_W; x += s * 2) r.fillRect(x, 0, s, CK_H); for (let y = 0; y < CK_H; y += s * 2) r.fillRect(0, y, CK_W, s); };
  if (k === 'pinkcheck') gingham('#fff6f9', 'rgba(244,143,177,.34)', 54);
  else if (k === 'bluecheck') gingham('#f4f9ff', 'rgba(110,160,230,.34)', 54);
  else if (k === 'dots') { r.fillStyle = '#f6f5f0'; r.fillRect(0, 0, CK_W, CK_H); r.fillStyle = '#d3d0c6'; for (let y = 12; y < CK_H; y += 26) for (let x = 12; x < CK_W; x += 26) { r.beginPath(); r.arc(x, y, 2.6, 0, 7); r.fill(); } }
  else if (k === 'pinkdots') { r.fillStyle = '#ffd9e6'; r.fillRect(0, 0, CK_W, CK_H); r.fillStyle = '#fff7fa'; for (let y = 0, j = 0; y < CK_H + 70; y += 62, j++) for (let x = (j % 2) * 45; x < CK_W + 90; x += 90) { r.beginPath(); r.arc(x, y, 15, 0, 7); r.fill(); } }
  else if (k === 'stripe') { r.fillStyle = '#fbf6ea'; r.fillRect(0, 0, CK_W, CK_H); r.fillStyle = 'rgba(40,60,110,.5)'; for (let x = 20; x < CK_W; x += 58) r.fillRect(x, 0, 14, CK_H); }
  else if (k === 'paper') { r.fillStyle = '#fbfaf3'; r.fillRect(0, 0, CK_W, CK_H); r.fillStyle = '#eef0ec'; r.fillRect(40, 30, 1000, 1290); for (let i = 0; i < 26000; i++) { r.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.035)'; r.fillRect(40 + Math.random() * 1000, 30 + Math.random() * 1290, 2, 2); } }
  else { r.fillStyle = k === 'black' ? '#141414' : '#ffffff'; r.fillRect(0, 0, CK_W, CK_H); }
  return CK_BGCACHE[k] = c;
}
const ckThumbOf = k => CK_THUMBS[k] || (CK_THUMBS[k] = (() => { const c = document.createElement('canvas'); c.width = 56; c.height = 70; c.getContext('2d').drawImage(ckBgCanvas(k), 0, 0, 56, 70); return c.toDataURL('image/png'); })());
const ckCur = () => (FM && CK_THEMES.some(t => t[0] === FM.cardBg)) ? FM.cardBg : 'pinkcheck';

function ckRound(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const ckSrc = () => (stack.at(-1).v === 'measure' ? M : FM);
const ckVals = s => s === M ? { brand: s.brandText || '', name: s.name || '', size: '', color: '', features: '' } : { brand: s.brand || '', name: s.name || '', size: s.size || '', color: s.color || '', features: s.features || '' };
const ckCurOf = s => s && ((s.cardBg === 'photo' && s.cardBgImg) || CK_THEMES.some(t => t[0] === s.cardBg)) ? s.cardBg : 'dots';
function ckDraw(cvIn, srcIn) {
  const cv = cvIn || document.getElementById('ck-cv'), S0 = srcIn || (cv && ckSrc()); if (!cv || !S0) return;
  const ctx = cv.getContext('2d'), k = ckCurOf(S0), ph = k === 'photo' ? ckPhotoBg(S0.cardBgImg) : null, dark = k === 'black' || !!(ph && ph.dark), ink = dark ? '#f2f0ea' : '#1d1d1b', line = dark ? '#9a9890' : '#555', v = ckVals(S0);
  ctx.drawImage(ph ? ph.canvas : ckBgCanvas(k), 0, 0);
  const T = (t, x, y, f, mw, al) => { ctx.font = f; ctx.fillStyle = ink; ctx.textAlign = al || 'left'; ctx.fillText(t, x, y, mw); };
  T('product', 100, 100, `34px ${CK_SANS}`); ctx.fillStyle = ink; ctx.fillRect(100, 112, 880, 4);
  [['brand', v.brand], ['name', v.name], ['size', v.size], ['color', v.color], ['features', v.features]].forEach(([lb, val], i) => {
    const y = 196 + i * 66; T(lb + ':', 100, y, `28px ${CK_SANS}`); ctx.font = `28px ${CK_SANS}`; const x = 100 + ctx.measureText(lb + ':').width + 22, vv = String(val || '').trim();
    T(vv, x, y + 2, `700 46px ${CK_HAND}`, 980 - x - (lb === 'color' ? 50 : 0)); ctx.fillStyle = line; ctx.fillRect(100, y + 14, 880, 1.5);
    if (lb === 'color' && vv) { const hex = (COLOR_HEX[vv] || S0.swatch); if (hex) { ctx.font = `700 46px ${CK_HAND}`; const cx = x + Math.min(ctx.measureText(vv).width, 980 - x - 50) + 28; ctx.beginPath(); ctx.arc(cx, y - 12, 16, 0, 7); ctx.fillStyle = hex; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = line; ctx.stroke(); } }
  });
  const im = S0.thumb ? ckImgFor(S0.thumb) : null;
  if (im && im.complete && im.naturalWidth) {
    const p = Math.min(CK_BOX.w / im.naturalWidth, CK_BOX.h / im.naturalHeight), w = im.naturalWidth * p, h = im.naturalHeight * p, x = CK_BOX.x + (CK_BOX.w - w) / 2, y = CK_BOX.y + (CK_BOX.h - h) / 2;
    ctx.save(); ctx.shadowColor = dark ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.2)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10; ctx.drawImage(im, x, y, w, h); ctx.restore();
    S0._fit = { x, y, w, h };
    for (const n of (S0.notes || [])) {
      const b = ckLabelBox(ctx, n), st = { x: Math.max(b.x, Math.min(n.tip.x, b.x + b.w)), y: n.tip.y > n.label.y ? b.y + b.h + 6 : b.y - 6 };
      ckArrow(ctx, st, n.tip); ctx.font = `700 50px ${CK_HAND}`; ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.fillText(n.text, n.label.x, n.label.y, 360);
    }
  } else {
    ctx.save(); ctx.setLineDash([16, 14]); ctx.lineWidth = 4; ctx.strokeStyle = dark ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.28)'; ckRound(ctx, CK_BOX.x, CK_BOX.y + 20, CK_BOX.w, CK_BOX.h - 40, 40); ctx.stroke(); ctx.restore();
    ctx.textAlign = 'center'; ctx.fillStyle = dark ? 'rgba(255,255,255,.75)' : 'rgba(0,0,0,.5)'; ctx.font = `700 54px ${CK_HAND}`;
    ctx.fillText(CKS.busy ? '배경 지우는 중…' : '옷 사진이 여기에 들어가요', CK_W / 2, CK_BOX.y + CK_BOX.h / 2 + 10);
  }
}
function ckLabelBox(ctx, n) { ctx.font = `700 50px ${CK_HAND}`; const w = Math.min(ctx.measureText(n.text).width, 360); return { x: n.label.x - w / 2, y: n.label.y - 42, w, h: 56 }; }
function ckArrow(ctx, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y; if (Math.hypot(dx, dy) < 14) return;
  const cx = a.x + dx / 2 - dy * .12, cy = a.y + dy / 2 + dx * .12, ang = Math.atan2(b.y - cy, b.x - cx);
  ctx.strokeStyle = '#ef7fa4'; ctx.lineWidth = 7; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(cx, cy, b.x, b.y);
  ctx.moveTo(b.x - 28 * Math.cos(ang - .55), b.y - 28 * Math.sin(ang - .55)); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x - 28 * Math.cos(ang + .55), b.y - 28 * Math.sin(ang + .55)); ctx.stroke();
}
function ckImgFor(src) { let im = CK_IMG[src]; if (!im) { im = CK_IMG[src] = new Image(); im.onload = () => ckDraw(); im.src = src; } return im; }
const ckSay = (t, err) => { CKS.status = t; CKS.err = !!err; const e = document.getElementById('ck-st'); if (e) { e.textContent = t; e.className = 'ck-st' + (err ? ' err' : ''); } };

/* 누끼 결과에서 가장 큰 덩어리만 남기고 가장자리를 잘라내요 */
function ckTrim(src) {
  const t = document.createElement('canvas'); t.width = src.width; t.height = src.height; const r = t.getContext('2d', { willReadFrequently: true }); r.drawImage(src, 0, 0);
  const k = Math.min(1, 400 / Math.max(t.width, t.height)), a = Math.max(1, Math.round(t.width * k)), s = Math.max(1, Math.round(t.height * k));
  const o = document.createElement('canvas'); o.width = a; o.height = s; const u = o.getContext('2d', { willReadFrequently: true }); u.drawImage(t, 0, 0, a, s);
  const d = u.getImageData(0, 0, a, s).data, lab = new Int32Array(a * s), sizes = [0];
  for (let i = 0; i < a * s; i++) {
    if (lab[i] || d[i * 4 + 3] <= 60) continue; const id = sizes.length, st = [i]; let n = 0; lab[i] = id;
    while (st.length) { const q = st.pop(); n++; const x = q % a, y = q / a | 0; for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { const j = ny * a + nx; if (nx < 0 || ny < 0 || nx >= a || ny >= s || lab[j] || d[j * 4 + 3] <= 60) continue; lab[j] = id; st.push(j); } }
    sizes.push(n);
  }
  const mx = Math.max(...sizes); if (mx < a * s * .01) throw new Error('옷을 찾지 못했어요. 배경과 대비되게 다시 찍어 주세요.');
  const m = u.createImageData(a, s); let x0 = a, y0 = s, x1 = 0, y1 = 0;
  for (let i = 0; i < a * s; i++) { if (!lab[i] || sizes[lab[i]] < mx * .05) continue; m.data[i * 4 + 3] = 255; const x = i % a, y = i / a | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  u.putImageData(m, 0, 0); r.globalCompositeOperation = 'destination-in'; r.filter = `drop-shadow(0 0 ${2 / k}px #000)`; r.drawImage(o, 0, 0, t.width, t.height);
  const P = 2, X = Math.max(0, Math.floor((x0 - P) / k)), Y = Math.max(0, Math.floor((y0 - P) / k)), W = Math.min(t.width, Math.ceil((x1 + 1 + P) / k)) - X, H = Math.min(t.height, Math.ceil((y1 + 1 + P) / k)) - Y;
  const z = document.createElement('canvas'); z.width = W; z.height = H; z.getContext('2d').drawImage(t, X, Y, W, H, 0, 0, W, H); return z;
}
function ckDominant(img) {
  const t = Math.min(1, 96 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * t)); c.height = Math.max(1, Math.round(img.height * t));
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data, m = new Map();
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 220) continue; const k = d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4, p = m.get(k) || [0, 0, 0, 0]; p[0] += d[i]; p[1] += d[i + 1]; p[2] += d[i + 2]; p[3]++; m.set(k, p); }
  let best = null; for (const v of m.values()) if (!best || v[3] > best[3]) best = v; return best ? [0, 1, 2].map(i => Math.round(best[i] / best[3])) : null;
}
function ckNearestColor(rgb) {
  let bn = null, bd = Infinity; for (const n of COLOR_ORD) { const h = COLOR_HEX[n]; if (!h || h[0] !== '#') continue; const q = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), d = 2 * (rgb[0] - q[0]) ** 2 + 4 * (rgb[1] - q[1]) ** 2 + 3 * (rgb[2] - q[2]) ** 2; if (d < bd) { bd = d; bn = n; } } return bn;
}
async function ckRun(file) {
  const snap = ckSrc(), job = ++CKS.job; CKS.busy = true; ckRefreshPick();
  try {
    ckSay('사진을 읽는 중…'); ckDraw();
    const bm = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1600 / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
    c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    ckSay('배경 지우는 AI를 불러오는 중… (처음 한 번은 40MB 정도 내려받아요)');
    if (!CK_LIB) CK_LIB = await import(new URL('js/vendor/bgremoval.mjs?v=' + DATA_VER, document.baseURI).href);
    const out = await CK_LIB.removeBackground(blob, { model: 'isnet_quint8', progress: (key, cur, tot) => { if (job === CKS.job) ckSay(String(key).startsWith('fetch') ? `AI 내려받는 중… ${Math.round(cur / tot * 100)}%` : '배경 지우는 중… (기기에 따라 몇 초에서 1분)'); } });
    const cut = ckTrim(await createImageBitmap(out)); if (job !== CKS.job) return;
    const q = Math.min(1, 520 / Math.max(cut.width, cut.height)), th = document.createElement('canvas'); th.width = Math.round(cut.width * q); th.height = Math.round(cut.height * q); th.getContext('2d').drawImage(cut, 0, 0, th.width, th.height);
    snap.thumb = th.toDataURL('image/png'); const rgb = ckDominant(cut); if (rgb) { snap.swatch = '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join(''); if (snap === FM && !snap.color) snap.color = ckNearestColor(rgb) || ''; }
    CKS.busy = false; ckSay('완료! 이 이미지가 내 옷장 썸네일이 돼요.');
    if (ckSrc() === snap) reRender();
  } catch (e) { console.error(e); if (job === CKS.job) ckSay('실패: ' + (e.message || e) + ' · 인터넷 연결을 확인해 주세요', true); }
  finally { if (job === CKS.job) { CKS.busy = false; ckRefreshPick(); ckDraw(); } }
}
function ckRefreshPick() { const p = document.querySelector('.ck-pick'); if (p) p.classList.toggle('off', CKS.busy); }

/* 카드 + 테마 레일 (미리보기 옆에서 테마를 골라요) */
const ckTopHTML = () => {
  const S0 = ckSrc(), cur = ckCurOf(S0);
  return `<div class="ck-prev"><button class="ck-card ${CKS.adding ? 'adding' : ''}" data-a="ckZoom" aria-label="카드 크게 보기"><canvas id="ck-cv" width="${CK_W}" height="${CK_H}"></canvas></button>
   <div class="ck-rail" role="group" aria-label="카드 배경">${CK_THEMES.map(([k, n]) => `<button class="${k === cur ? 'on' : ''}" data-a="ckBg" data-v="${k}" aria-label="${n}" aria-pressed="${k === cur}" style="background-image:url(${ckThumbOf(k)})"></button>`).join('')}
    ${S0.cardBgImg ? `<button class="${cur === 'photo' ? 'on' : ''}" data-a="ckBg" data-v="photo" aria-label="내 사진 배경" style="background-image:url(${S0.cardBgImg})"></button>` : ''}
    <label class="ck-plus" for="ck-bgf" aria-label="갤러리에서 배경 사진 추가">+</label><input id="ck-bgf" type="file" accept="image/*" hidden data-c="ckBgPhoto"></div></div>`;
};
CHG.ckBgPhoto = async t => {
  const f = t.files[0]; t.value = ''; if (!f) return; const S0 = ckSrc();
  try { const bm = await createImageBitmap(f, { imageOrientation: 'from-image' }), c = document.createElement('canvas'); c.width = 540; c.height = 675; const k = Math.max(540 / bm.width, 675 / bm.height), w = bm.width * k, h = bm.height * k; c.getContext('2d').drawImage(bm, (540 - w) / 2, (675 - h) / 2, w, h);
    S0.cardBgImg = c.toDataURL('image/jpeg', .8); S0.cardBg = 'photo'; reRender(); } catch (e) { toast('사진을 읽지 못했어요. 다른 사진으로 시도해 주세요'); }
};
ACT.ckBg = t => { ckSrc().cardBg = t.dataset.v; reRender(); };
ACT.ckZoom = () => { const cv = document.getElementById('ck-cv'); if (!cv || CKS.adding || Date.now() - (CKS.swallow || 0) < 600) return; sheet(`<img src="${cv.toDataURL('image/jpeg', .9)}" alt="제품 카드" style="width:100%;border-radius:12px;display:block"><button class="btn pri full mt16" data-a="sheetClose">닫기</button>`); };
CHG.ckPhoto = t => { const f = t.files[0]; t.value = ''; if (f && !CKS.busy) ckRun(f); };
ACT.ckClear = () => { const S0 = ckSrc(); S0.thumb = ''; S0.swatch = ''; S0.notes = []; CKS.adding = false; ckSay(''); reRender(); };
INP.ckNote = t => { CKS.note = t.value; };
ACT.ckAdd = () => {
  if (!CKS.note.trim()) { ckSay('설명 문구를 먼저 입력해 주세요.', true); const i = document.getElementById('ck-note'); if (i) i.focus(); return; }
  CKS.adding = true; reRender(); document.getElementById('view').scrollTop = 0; ckSay('카드에서 옷의 가리킬 곳을 눌러 주세요.');
};
ACT.ckDel = t => { ckSrc().notes.splice(+t.dataset.v, 1); reRender(); };
/* 카드 위에서 가리킬 곳을 정하고, 라벨·화살표 끝을 끌어 옮겨요 */
(() => {
  const pos = (cv, e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * CK_W / r.width, y: (e.clientY - r.top) * CK_H / r.height }; };
  const hit = (cv, p) => { const S0 = ckSrc(), ctx = cv.getContext('2d'); for (const n of (S0 && S0.notes) || []) { const b = ckLabelBox(ctx, n); const h = Math.hypot(p.x - n.tip.x, p.y - n.tip.y) < 60 ? 'tip' : (p.x > b.x - 30 && p.x < b.x + b.w + 30 && p.y > b.y - 30 && p.y < b.y + b.h + 30 ? 'label' : null); if (h) return { n, h }; } return null; };
  document.addEventListener('touchstart', e => { const cv = e.target.closest && e.target.closest('#ck-cv'); if (!cv || !e.touches[0]) return; if (CKS.adding || hit(cv, pos(cv, e.touches[0]))) e.preventDefault(); }, { passive: false });
  document.addEventListener('pointerdown', e => {
    const cv = e.target.closest && e.target.closest('#ck-cv'); if (!cv) return; const S0 = ckSrc(); if (!S0 || !S0.thumb) return; const p = pos(cv, e), f = S0._fit || CK_BOX;
    if (CKS.adding) { S0.notes = S0.notes || []; S0.notes.push({ text: CKS.note.trim(), tip: p, label: { x: p.x < CK_W / 2 ? 270 : 810, y: p.y < f.y + f.h / 2 ? Math.max(f.y - 24, 480) : Math.min(f.y + f.h + 70, 1320) } }); CKS.adding = false; CKS.note = ''; CKS.swallow = Date.now(); e.preventDefault(); e.stopPropagation(); setTimeout(() => { reRender(); ckSay('라벨이나 화살표 끝을 끌어서 위치를 바꿀 수 있어요.'); }, 0); return; }
    const h = hit(cv, p); if (h) { CKS.swallow = Date.now(); CKS.drag = { n: h.n, h: h.h, dx: h.n[h.h].x - p.x, dy: h.n[h.h].y - p.y }; e.stopPropagation(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} }
  }, true);
  document.addEventListener('pointermove', e => { if (!CKS.drag) return; const cv = document.getElementById('ck-cv'); if (!cv) return; const p = pos(cv, e), d = CKS.drag; d.n[d.h] = { x: p.x + d.dx, y: p.y + d.dy }; ckDraw(); });
  const end = () => { if (CKS.drag) CKS.swallow = Date.now(); CKS.drag = null; }; document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
})();
/* 입력할 때마다 카드를 다시 그려요 */
const _ckInpFm = INP.fm; INP.fm = t => { _ckInpFm(t); if (['brand', 'name', 'features'].includes(t.dataset.k)) ckDraw(); };
const _ckInpTa = INP.ta; INP.ta = t => { _ckInpTa(t); ckDraw(); };
const _ckInpMM = INP.mM; INP.mM = t => { _ckInpMM(t); if (t.dataset.k === 'name') ckDraw(); };
const ckAfter = () => { ckDraw(); document.fonts.load('700 46px Gaegu', '가a').then(() => ckDraw()); };
