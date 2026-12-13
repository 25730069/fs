/* Lucian UX/UI Prompt #339 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#339 */
/* 폴더 카드 캐러셀: 이미지가 들어간 폴더 카드를 옆으로 끌어 넘겨요 (끌면 따라오고, 놓으면 미끄러지다 가까운 카드에 붙어요) */
const fcImgs = (cells, n = 3) => {
  const c = cells.filter(Boolean).slice(0, n);
  return `<span class="u339-th n${c.length}">${c.map(h => `<i>${h}</i>`).join('') || '<i class="e"></i>'}</span>`;
};
/* 폴더 아이콘: 첨부 이미지(Integrations 회색 · Documents 노랑) 모양을 그대로 옮겼어요.
   뒤판(왼쪽 탭) → 안에 든 옷 → 앞판(오른쪽 탭) 순서로 겹쳐요. */
const FD_BACK = '<svg class="fd-bk" viewBox="0 0 200 150" preserveAspectRatio="none" aria-hidden="true"><path d="M10 20Q10 6 24 6H104Q112 6 116 12L122 21Q126 27 134 27H178Q190 27 190 39V136Q190 146 180 146H20Q10 146 10 136Z"/></svg>';
const FD_FRONT = '<svg class="fd-fr" viewBox="0 0 200 150" preserveAspectRatio="none" aria-hidden="true"><path d="M10 72Q10 60 22 60H118Q128 60 133 53L137 47Q142 40 152 40H178Q190 40 190 52V134Q190 146 178 146H22Q10 146 10 134Z"/><path class="fd-ln" d="M34 124H166M34 131H166"/></svg>';
const FD_CLIP = '<svg class="fd-clip" viewBox="0 0 24 40" aria-hidden="true"><path d="M8 26V8a4 4 0 0 1 8 0v22a6 6 0 0 1-12 0V12"/></svg>';
/* 폴더 색: 노랑·회색·파랑·분홍·초록·주황 (채도를 낮춘 같은 톤). 저장된 옛 색 이름은 가까운 색으로 읽어요 */
const FD_TONES = [['w', '흰색'], ['y', '노랑'], ['b', '파랑'], ['p', '분홍'], ['l', '초록'], ['o', '주황']];
const fdTone = (key, pref) => { const m = { w: 'w', n: 'w', g: 'w', y: 'y', b: 'b', p: 'p', l: 'l', o: 'o' }; return m[pref] || ['y', 'b', 'p', 'l', 'o', 'w'][hash(String(key)) % 6]; };
/* imgs: 사진 HTML 목록, pill: 앞판 왼쪽 알약(♥ 좋아요 · 공개 여부 아이콘). 모든 폴더가 같은 구조이고 색만 달라요 */
function fdArt(tone, imgs, n, pill) {
  const im = imgs.filter(Boolean);
  const items = `<span class="fd-it">${im.slice(0, 2).map((h, k) => `<i class="p${k}">${h}</i>`).join('') || '<i class="p0"></i><i class="p1"></i>'}</span>`;
  const over = `${pill ? `<span class="fd-pl L">${pill}</span>` : ''}${im[2] || im[0] ? `<span class="fd-st">${FD_CLIP}<i>${im[2] || im[0]}</i></span>` : ''}`;
  return `<span class="fd fd-${tone}">${FD_BACK}${items}${FD_FRONT}<span class="fd-ov">${over}</span></span>`;
}
const fdPub = pub => pub ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-label="공개"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>' : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-label="비공개"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const fdIni = ps => [...new Set(ps.filter(Boolean).map(p => { const b = brandById[p.b]; return b ? (b.en || b.n)[0].toUpperCase() : ''; }).filter(Boolean))];
/* 다른 사람 폴더 카드 (캐러셀 · 목록 공용) */
const fcCardHTML = f => {
  const ps = f.rows.map(r => r.p).filter(Boolean);
  return `<button class="u339-cd" data-a="openFolder" data-v="${f.id}" aria-label="${esc(f.name)} 폴더">${fdArt(fdTone(f.id), ps.map(p => pimg(p.id)), f.rows.length, `<em class="hrt">♥</em>${f.likes}`)}<span class="u339-mt"><b>${esc(f.name)}</b><span><span>옷 ${f.rows.length} · ${f.h}·${f.w}</span></span></span></button>`;
};
/* 내 폴더 카드 */
const mfCardHTML = f => {
  const cs = (f.items || []).map(id => S.closet.find(x => x.id === id)).filter(Boolean);
  const imgs = cs.map(c => { const u = (c.photos && c.photos[0] && c.photos[0].src) || c.photo; return u ? `<img src="${u}" alt="">` : (c.productId ? pimg(c.productId) : ''); });
  const ini = [...new Set(cs.map(c => (c.brand || '')[0]).filter(Boolean))];
  return `<button class="u339-cd" data-a="openMyFolder" data-v="${f.id}" aria-label="${esc(f.name)} 폴더">${fdArt(fdTone(f.id, f.color), imgs, cs.length, fdPub(f.pub))}<span class="u339-mt"><b>${esc(f.name)}</b><span><span>옷 ${cs.length} · ${f.pub ? '공개' : '비공개'}</span></span></span></button>`;
};
const fcNewHTML = () => `<button class="u339-cd new" data-a="folderNew" aria-label="새 폴더 만들기"><span class="fd fd-w">${FD_BACK}${FD_FRONT}<span class="fd-ov"><span class="fd-plus">${ico('plus', 'ico')}</span></span></span><span class="u339-mt"><b>새 폴더</b><span><span>옷을 모아 보세요</span></span></span></button>`;
/* 캐러셀 틀: 제목 + 화살표 · 끌어 넘기는 줄 · 진행 막대 */
const fcar = (title, cards, link) => `<div class="u339"><div class="u339-hd"><b>${title}</b>${link ? `<button type="button" class="u339-ln" data-a="${link[0]}">${link[1]}</button>` : ''}</div>
  <div class="u339-st"><div class="u339-tr" tabindex="0" aria-label="폴더 목록, 옆으로 끌어 넘기기"><div class="u339-rw">${cards}</div></div>
  <button type="button" class="u339-b u339-pv" aria-label="이전 카드"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="u339-b u339-nx" aria-label="다음 카드"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div><div class="u339-pg" aria-hidden="true"><i></i></div></div>`;

(function () {
  function init(root) {
    if (root.dataset.init) return; root.dataset.init = '1';
    const tr = root.querySelector('.u339-tr'), rw = root.querySelector('.u339-rw'), pv = root.querySelector('.u339-pv'), nx = root.querySelector('.u339-nx'), pg = root.querySelector('.u339-pg'), bar = pg.firstElementChild;
    let x = 0, tw = 0, drag = null, moved = false;
    const rm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = () => { const c = rw.children; if (c.length < 2) return c[0] ? c[0].offsetWidth : 1; return c[1].offsetLeft - c[0].offsetLeft; };
    const maxX = () => { const l = rw.lastElementChild; return l ? Math.max(0, l.offsetLeft + l.offsetWidth + parseFloat(getComputedStyle(rw).paddingLeft) - tr.clientWidth) : 0; };
    function paint() {
      const mx = maxX(); rw.style.transform = 'translateX(' + (-x).toFixed(1) + 'px)';
      pg.hidden = mx <= 1;
      if (mx > 1) { const r = tr.clientWidth / (mx + tr.clientWidth), p = Math.max(0, Math.min(1, x / mx)); bar.style.width = (r * 100) + '%'; bar.style.transform = 'translateX(' + (p * (1 / r - 1) * 100) + '%)'; }
      pv.hidden = mx <= 1 || x <= 1; nx.hidden = mx <= 1 || x >= mx - 1;
    }
    function glide(to) {   // x를 목표 위치로 부드럽게 옮겨요
      to = Math.max(0, Math.min(maxX(), to)); cancelAnimationFrame(tw);
      if (rm()) { x = to; paint(); return; }
      const from = x, t0 = performance.now(), d = Math.min(650, 260 + Math.abs(to - from) * 0.9);
      (function f(now) { const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3); x = from + (to - from) * e; paint(); if (k < 1) tw = requestAnimationFrame(f); })(t0);
    }
    const snap = v => { const s = step(); return Math.round((x + v * 0.28) / s) * s; };
    tr.addEventListener('pointerdown', e => { if (e.button > 0) return; cancelAnimationFrame(tw); moved = false; drag = { sx: e.clientX, x0: x, on: false, id: e.pointerId, h: [[performance.now(), e.clientX]] }; });
    tr.addEventListener('pointermove', e => {
      if (!drag) return; const dx = drag.sx - e.clientX;
      if (!drag.on) { if (Math.abs(dx) < 6) return; drag.on = true; moved = true; tr.classList.add('is-drag'); try { tr.setPointerCapture(drag.id); } catch (er) {} }
      let v = drag.x0 + dx, mx = maxX();
      if (v < 0) v = v / 3; else if (v > mx) v = mx + (v - mx) / 3;   // 끝을 넘으면 고무줄처럼 덜 따라와요
      x = v; paint(); drag.h.push([performance.now(), e.clientX]); if (drag.h.length > 6) drag.h.shift();
    });
    function up() {
      if (!drag) return; const d = drag; drag = null; tr.classList.remove('is-drag'); if (!d.on) return;
      const h = d.h, a = h[0], b = h[h.length - 1], dt = (b[0] - a[0]) / 1000, v = dt > 0.01 ? -(b[1] - a[1]) / dt : 0;
      glide(snap(Math.max(-1800, Math.min(1800, v))));
    }
    tr.addEventListener('pointerup', up); tr.addEventListener('pointercancel', up);
    tr.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);   // 끈 뒤에는 카드가 눌리지 않게
    pv.addEventListener('click', () => glide(Math.round(x / step()) * step() - step()));
    nx.addEventListener('click', () => glide(Math.round(x / step()) * step() + step()));
    tr.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); nx.click(); } if (e.key === 'ArrowLeft') { e.preventDefault(); pv.click(); } });
    window.addEventListener('resize', () => { x = Math.min(x, maxX()); paint(); });
    paint(); requestAnimationFrame(paint);
  }
  const scan = () => document.querySelectorAll('.u339:not([data-init])').forEach(init);
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();

/* 폴더를 열 때: 안에 든 옷이 위로 솟아오르고 앞판이 살짝 열린 뒤 화면이 넘어가요 */
['openFolder', 'openMyFolder'].forEach(k => {
  const orig = ACT[k]; if (!orig) return;
  ACT[k] = t => {
    const c = t && t.closest && t.closest('.u339-cd');
    if (!c || c.classList.contains('is-open')) { if (!c) orig(t); return; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { orig(t); return; }
    c.classList.add('is-open'); setTimeout(() => { orig(t); c.classList.remove('is-open'); }, 340);
  };
});
