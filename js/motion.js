/* 모션 레이어 (css/motion.css 와 짝): 클릭 · 화면 등장 · 선택 · 하트 · 탭 등. '움직임 줄이기' 설정이면 아무것도 하지 않아요. */
(() => {
  const RMq = matchMedia('(prefers-reduced-motion: reduce)'), view = document.getElementById('view');
  if (!view) return;
  const MO = { nav: false, tap: null, tab: null, dock: new Map() };
  const css = (el, k, v) => el.style.setProperty(k, v);

  /* 하트 터짐 */
  function burst(el) {
    const r = el.getBoundingClientRect(), b = document.createElement('div'); b.className = 'mo-burst';
    b.style.left = r.left + r.width / 2 + 'px'; b.style.top = r.top + r.height / 2 + 'px';
    for (let i = 0; i < 10; i++) { const d = document.createElement('i'), a = (Math.PI * 2 * i) / 10 + Math.random() * .35, l = 16 + Math.random() * 14; css(d, '--dx', Math.cos(a) * l + 'px'); css(d, '--dy', Math.sin(a) * l + 'px'); b.appendChild(d); }
    document.body.appendChild(b); setTimeout(() => b.remove(), 700);
  }
  /* 찜 모션: 빈 하트가 빨갛게 차오르며 톡 튀고, 작은 점이 사방으로 퍼져요. 목록이 다시 그려진 뒤의 새 하트에 입혀서 어느 화면에서나 보여요 */
  function likeFx(el) {
    const a = el.dataset.a, k = el.dataset.k, v = el.dataset.v, r0 = el.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
    setTimeout(() => {
      let t = [...document.querySelectorAll('[data-a]')].find(x => x.dataset.a === a && x.dataset.k === k && x.dataset.v === v && x.classList.contains('on'));
      if (!t && el.isConnected) t = el;
      const box = t ? t.getBoundingClientRect() : r0, x = box.width ? box.left + box.width / 2 : cx, y = box.width ? box.top + box.height / 2 : cy;
      if (t) { t.classList.remove('mo-lk'); void t.offsetWidth; t.classList.add('mo-lk'); setTimeout(() => t.classList.remove('mo-lk'), 600); }
      burst({ getBoundingClientRect: () => ({ left: x, top: y, width: 0, height: 0 }) });
    }, 30);
  }
  /* 물결 */
  function ripple(btn, e) {
    if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative'; btn.style.overflow = 'hidden';
    const r = btn.getBoundingClientRect(), s = document.createElement('span'), d = Math.max(r.width, r.height) * 2.2;
    s.className = 'mo-rp'; s.style.width = s.style.height = d + 'px'; s.style.left = (e.clientX - r.left) + 'px'; s.style.top = (e.clientY - r.top) + 'px';
    btn.appendChild(s); setTimeout(() => s.remove(), 650);
  }
  const pop = el => { if (!el) return; el.classList.remove('mo-pop'); void el.offsetWidth; el.classList.add('mo-pop'); setTimeout(() => el.classList.remove('mo-pop'), 520); };

  document.addEventListener('pointerdown', e => {
    if (RMq.matches) return;
    const b = e.target.closest('.dock .btn:not(:disabled), .btn.pri:not(:disabled)'); if (b && !b.closest('.sheet')) ripple(b, e);
  }, true);
  document.addEventListener('click', e => {
    if (RMq.matches) return;
    const el = e.target.closest('[data-a]'); if (!el) return;
    /* 상단 찜·알림 버튼은 화면 이동 버튼이라 하트 터짐 없이 움찔만 해요 */
    const nav = e.target.closest('#ab-likes, #ab-notif'); if (nav) { nav.classList.remove('mo-twitch'); void nav.offsetWidth; nav.classList.add('mo-twitch'); setTimeout(() => nav.classList.remove('mo-twitch'), 400); }
    const heart = nav ? null : e.target.closest('.hb, .ib.heart, .act.heart, [data-a="like"], [data-a="likeRv"], [data-a$="Like"]');
    if (heart && !heart.classList.contains('on')) { likeFx(heart); return; }   // 하트는 위 모션만 (버튼 전체 팝은 생략)
    MO.tap = { a: el.dataset.a, v: el.dataset.v, k: el.dataset.k };
    setTimeout(() => { if (MO.tap && MO.tap.a === el.dataset.a) MO.tap = null; }, 600);
  }, true);
  document.addEventListener('change', e => { if (!RMq.matches && e.target.matches && e.target.matches('input[type=checkbox],input[type=radio]')) pop(e.target.closest('label, .sw') || e.target); }, true);

  /* 화면 등장 */
  const ITEMS = '.pcard,.mini,.brand-row,.frw,.mrv6,.altrow,.rvw6,.nr6,.li,.cmpbox,.aic,.vz,.card,.emp6,.empty,.sec-h,.rs-t,.mshead,.field,.u339-cd.new';
  const SKIP = '.u339, .chips, .hscroll, .scroll, .car, .rxpop, .dock, .topbar, .sheet, .scrim, .nav, [data-mo="off"]';
  let io = null;
  function reveal() {
    let els = [...view.querySelectorAll(ITEMS)].filter(e => !e.closest(SKIP) || e.matches('.u339-cd.new')).slice(0, 90);
    els = els.filter(e => !els.some(o => o !== e && o.contains(e))).slice(0, 40);
    if (!els.length) return;
    if (io) io.disconnect();
    let seen = 0;
    io = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; const t = en.target; io.unobserve(t); t.classList.add('mo-v'); setTimeout(() => t.classList.remove('mo-i', 'mo-v'), 1100 + parseInt(t.style.getPropertyValue('--d') || 0)); }), { root: view, threshold: 0.05 });
    els.forEach(t => { const top = t.getBoundingClientRect().top; if (top < innerHeight) css(t, '--d', Math.min(seen++, 9) * 45 + 'ms'); t.classList.add('mo-i'); io.observe(t); });
    setTimeout(() => els.forEach(t => { if (t.classList.contains('mo-i') && !t.classList.contains('mo-v')) { t.classList.add('mo-v'); setTimeout(() => t.classList.remove('mo-i', 'mo-v'), 800); } }), 1200);   // 혹시 못 보이는 채로 남지 않게
  }

  /* 화면이 바뀔 때마다: 등장 · 탭 아이콘 튕김 · 눌렀던 선택지 팝 · 준비된 버튼 펄스 */
  new MutationObserver(() => {
    if (RMq.matches) { MO.nav = false; return; }
    requestAnimationFrame(() => {
      if (MO.nav) { MO.nav = false; reveal(); const on = document.querySelector('#nav button.on'); if (on && on.dataset.tab !== MO.tab) { MO.tab = on.dataset.tab; on.classList.remove('mo-bounce'); void on.offsetWidth; on.classList.add('mo-bounce'); setTimeout(() => on.classList.remove('mo-bounce'), 600); } }
      if (MO.tap) {
        const { a, v, k } = MO.tap; MO.tap = null;
        const t = [...view.querySelectorAll(`[data-a="${a}"]`)].find(x => (v === undefined || x.dataset.v === v) && (k === undefined || x.dataset.k === k));
        if (t && (t.classList.contains('on') || t.getAttribute('aria-pressed') === 'true' || t.getAttribute('aria-selected') === 'true') && t.offsetWidth < 240) pop(t);
      }
      const seenKeys = new Set();
      view.querySelectorAll('.dock .btn.pri').forEach(b => { const key = b.dataset.a || b.id; seenKeys.add(key); if (MO.dock.get(key) === true && !b.disabled) { b.classList.remove('mo-ready'); void b.offsetWidth; b.classList.add('mo-ready'); setTimeout(() => b.classList.remove('mo-ready'), 800); } MO.dock.set(key, !!b.disabled); });
    });
  }).observe(view, { childList: true });
  /* 글자를 쓰는 중에 버튼이 켜지는 경우(분석하기 등) */
  document.addEventListener('input', () => setTimeout(() => { const b = document.querySelector('.dock .btn.pri'); if (!b) return; const key = b.dataset.a || b.id; if (MO.dock.get(key) === true && !b.disabled) { b.classList.remove('mo-ready'); void b.offsetWidth; b.classList.add('mo-ready'); setTimeout(() => b.classList.remove('mo-ready'), 800); } MO.dock.set(key, !!b.disabled); }, 0), true);

  /* 화면 이동(go · back · tab)일 때만 '등장'을 켜요. 필터 바꾸기 같은 다시 그리기에는 쓰지 않아요 */
  ['go', 'back', 'tab', 'replaceTop'].forEach(n => { const o = window[n]; if (typeof o !== 'function') return; window[n] = function (...a) { MO.nav = true; return o.apply(this, a); }; });
  MO.nav = true; MO.tab = (document.querySelector('#nav button.on') || {}).dataset?.tab || null;
})();
