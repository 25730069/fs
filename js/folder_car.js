/* Lucian UX/UI Prompt #339 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#339 */
/* 폴더 카드 캐러셀: 이미지가 들어간 폴더 카드를 옆으로 끌어 넘겨요 (끌면 따라오고, 놓으면 미끄러지다 가까운 카드에 붙어요) */
const fcImgs = (cells, n = 3) => {
  const c = cells.filter(Boolean).slice(0, n);
  return `<span class="u339-th n${c.length}">${c.map(h => `<i>${h}</i>`).join('') || '<i class="e"></i>'}</span>`;
};
/* 다른 사람 폴더 카드 (캐러셀 · 목록 공용) */
const fcCardHTML = f => `<button class="u339-cd" data-a="openFolder" data-v="${f.id}">${fcImgs(f.rows.map(r => r.p ? pimg(r.p.id) : ''))}<span class="u339-mt"><b>${esc(f.name)}</b><span><span>${esc(f.nick)} · ${f.h} · ${f.w}</span><span>♥ ${f.likes}</span></span></span></button>`;
/* 내 폴더 카드 */
const mfCardHTML = f => {
  const cells = (f.items || []).map(id => { const c = S.closet.find(x => x.id === id); return c ? recPhoto(c) : ''; });
  return `<button class="u339-cd" data-a="openMyFolder" data-v="${f.id}">${fcImgs(cells)}<span class="u339-mt"><b>${esc(f.name)}</b><span><span>옷 ${(f.items || []).length}</span><span>${f.pub ? '공개' : '비공개'}</span></span></span></button>`;
};
const fcNewHTML = () => `<button class="u339-cd new" data-a="folderNew"><span class="u339-th">${ico('plus', 'ico')}</span><span class="u339-mt"><b>새 폴더</b><span><span>옷을 모아 보세요</span></span></span></button>`;
/* 캐러셀 틀: 제목 + 화살표 · 끌어 넘기는 줄 · 진행 막대 */
const fcar = (title, cards, link) => `<div class="u339"><div class="u339-hd"><b>${title}</b>${link ? `<button type="button" class="u339-ln" data-a="${link[0]}">${link[1]}</button>` : ''}<button type="button" class="u339-pv" aria-label="이전 카드"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M9 2.5L4.5 7 9 11.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="u339-nx" aria-label="다음 카드"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M5 2.5L9.5 7 5 11.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
  <div class="u339-tr" tabindex="0" aria-label="폴더 목록, 옆으로 끌어 넘기기"><div class="u339-rw">${cards}</div></div><div class="u339-pg" aria-hidden="true"><i></i></div></div>`;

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
      pg.hidden = pv.hidden = nx.hidden = mx <= 1;
      if (mx > 1) { const r = tr.clientWidth / (mx + tr.clientWidth), p = Math.max(0, Math.min(1, x / mx)); bar.style.width = (r * 100) + '%'; bar.style.transform = 'translateX(' + (p * (1 / r - 1) * 100) + '%)'; }
      pv.disabled = x <= 1; nx.disabled = x >= mx - 1;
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
