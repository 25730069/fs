/* 옷 사진 → 배경 제거(누끼) → 옷 모양에 맞게 자르기 → 작게 줄여 저장.
   배경 제거는 @imgly/background-removal (AGPL-3.0) 을 처음 쓸 때만 불러와요(js/vendor/imgly.mjs, 모델은 처음 한 번 내려받아요).
   실패하면 원본 사진을 그대로 써서 흐름이 끊기지 않게 해요.
   결과: { src(WebP/PNG dataURL), w, h, geo(부위별 표시 위치 0~1), cut(true=배경 제거됨) } */
(() => {
  const BASE = document.currentScript ? document.currentScript.src : location.href;
  let lib = null;
  const loadLib = () => lib || (lib = import(new URL('vendor/imgly.mjs', BASE).href).catch(e => { lib = null; throw e; }));
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  async function fileToCanvas(file, max) {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = mk(Math.max(1, Math.round(bmp.width * k)), Math.max(1, Math.round(bmp.height * k)));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return c;
  }

  /* 가장 큰 덩어리(+큰 조각)만 남기고 가장자리는 부드럽게 */
  function cropToShape(full) {
    const fg = full.getContext('2d', { willReadFrequently: true });
    const s = Math.min(1, 400 / Math.max(full.width, full.height)), w = Math.max(1, Math.round(full.width * s)), h = Math.max(1, Math.round(full.height * s));
    const small = mk(w, h), sg = small.getContext('2d', { willReadFrequently: true });
    sg.drawImage(full, 0, 0, w, h);
    const px = sg.getImageData(0, 0, w, h).data, label = new Int32Array(w * h), sizes = [0];
    for (let i = 0; i < w * h; i++) {
      if (label[i] || px[i * 4 + 3] <= 60) continue;
      const id = sizes.length, stack = [i]; let n = 0; label[i] = id;
      while (stack.length) {
        const p = stack.pop(); n++; const x = p % w, y = (p / w) | 0;
        for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
          const q = ny * w + nx; if (nx < 0 || ny < 0 || nx >= w || ny >= h || label[q] || px[q * 4 + 3] <= 60) continue;
          label[q] = id; stack.push(q);
        }
      }
      sizes.push(n);
    }
    const biggest = Math.max(...sizes);
    if (biggest < w * h * 0.01) throw new Error('옷을 찾지 못했어요');
    const mask = sg.createImageData(w, h);
    for (let i = 0; i < w * h; i++) if (label[i] && sizes[label[i]] >= biggest * 0.05) mask.data[i * 4 + 3] = 255;
    sg.putImageData(mask, 0, 0);
    fg.globalCompositeOperation = 'destination-in'; fg.filter = `drop-shadow(0 0 ${2 / s}px #000)`;
    fg.drawImage(small, 0, 0, full.width, full.height);
    return full;
  }

  /* 투명 여백 잘라내기 */
  function trim(c) {
    const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return c;
    const o = mk(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return o;
  }

  /* 옷 실루엣에서 부위별 표시 위치(0~1)를 추정. 상의·아우터 / 하의 / 원피스 세 가지를 한꺼번에 계산해요 */
  function geoOf(c) {
    const s = Math.min(1, 200 / Math.max(c.width, c.height)), w = Math.max(8, Math.round(c.width * s)), h = Math.max(8, Math.round(c.height * s));
    const g = mk(w, h).getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, ext = [], runs = []; let maxW = 0;
    for (let y = 0; y < h; y++) {
      let l = -1, r = -1, st = -1; const rs = [];
      for (let x = 0; x < w; x++) { const on = d[(y * w + x) * 4 + 3] > 128; if (on) { if (l < 0) l = x; r = x; if (st < 0) st = x; } else if (st >= 0) { rs.push([st, x - 1]); st = -1; } }
      if (st >= 0) rs.push([st, w - 1]); ext.push(l < 0 ? null : [l, r]); runs.push(rs); if (l >= 0) maxW = Math.max(maxW, r - l + 1);
    }
    const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const row = (fy, t) => { let y = Math.min(h - 1, Math.max(0, Math.round(fy * h))), e = ext[y]; for (let k = 0; !e && k < h; k++) e = ext[Math.min(h - 1, y + k)] || ext[Math.max(0, y - k)]; e = e || [0, w - 1]; return { x: (e[0] + (e[1] + 1 - e[0]) * t) / w, y: (y + 0.5) / h }; };
    // 총장 끝(밑단): 가운데 40% 열에서 가장 아래
    let hem = h; for (let y = h - 1; y >= 0; y--) { let on = false; for (let x = Math.round(w * 0.3); x <= Math.round(w * 0.7) && !on; x++) on = d[(y * w + x) * 4 + 3] > 128; if (on) { hem = y + 1; break; } }
    const hemY = hem / h;
    // 상의·아우터
    let yS = Math.round(h * 0.12); for (let y = 0; y < h; y++) if (ext[y] && ext[y][1] - ext[y][0] + 1 >= maxW * 0.55) { yS = y; break; }
    yS = Math.min(Math.max(yS, Math.round(h * 0.045)), Math.round(h * 0.15));
    let sh = ext[yS] || ext.find(Boolean);
    const yC = Math.min(h - 1, Math.max(Math.round(h * 0.29), yS + Math.round(h * 0.14))), cr = (runs[yC] || []).filter(r => r[1] >= w * 0.25 && r[0] <= w * 0.75);
    const ch = cr.length ? [Math.min(...cr.map(r => r[0])), Math.max(...cr.map(r => r[1]))] : (ext[yC] || sh);
    sh = [Math.max(sh[0], ch[0] - Math.round(w * 0.03)), Math.min(sh[1], ch[1] + Math.round(w * 0.03))];
    let sy = 0, sn = 0; for (let y = 0; y < h; y++) if (ext[y] && ext[y][0] < w * 0.08) { sy += y; sn++; }
    const minL = Math.min(...ext.filter(Boolean).map(e => e[0])), cuff = sn ? { x: (minL + 2) / w, y: sy / sn / h } : { x: 0.08, y: 0.6 };
    const A = { x: sh[0] / w, y: yS / h }, B = { x: (sh[1] + 1) / w, y: yS / h }, CA = { x: ch[0] / w, y: yC / h }, CB = { x: (ch[1] + 1) / w, y: yC / h };
    const top = { 어깨: lerp(A, B, 0.25), 가슴: lerp(CA, CB, 0.75), 소매: lerp(A, cuff, 0.5), 총장: { x: 0.5, y: Math.max(0.1, hemY - 0.05) } };
    // 하의: 허리 · 힙 · 허벅지 · 총장
    const bottom = { 허리: row(0.06, 0.22), 힙: row(0.2, 0.8), 허벅지: row(0.42, 0.22), 총장: { x: 0.5, y: Math.max(0.3, hemY - 0.06) } };
    // 원피스: 어깨 · 가슴 · 허리 · 총장
    const dress = { 어깨: row(0.05, 0.28), 가슴: row(0.22, 0.78), 허리: row(0.42, 0.2), 총장: { x: 0.5, y: Math.max(0.3, hemY - 0.06) } };
    return { top, bottom, dress };
  }
  const FALLBACK_GEO = { top: { 어깨: { x: .3, y: .1 }, 가슴: { x: .72, y: .3 }, 소매: { x: .08, y: .35 }, 총장: { x: .5, y: .9 } }, bottom: { 허리: { x: .3, y: .08 }, 힙: { x: .72, y: .22 }, 허벅지: { x: .3, y: .45 }, 총장: { x: .5, y: .92 } }, dress: { 어깨: { x: .3, y: .08 }, 가슴: { x: .72, y: .25 }, 허리: { x: .3, y: .45 }, 총장: { x: .5, y: .92 } } };

  /* 작게 줄여 저장(분석 기록과 함께 클라우드에도 올라가니 가볍게) */
  function pack(c, geo, cut) {
    const k = Math.min(1, 520 / Math.max(c.width, c.height)), o = k < 1 ? mk(Math.round(c.width * k), Math.round(c.height * k)) : c;
    if (o !== c) o.getContext('2d').drawImage(c, 0, 0, o.width, o.height);
    let src = o.toDataURL(cut ? 'image/webp' : 'image/jpeg', 0.85);
    if (cut && !src.startsWith('data:image/webp')) src = o.toDataURL('image/png');
    return { src, w: o.width, h: o.height, geo, cut };
  }
  const fromAlpha = c => { const t = trim(c); return pack(t, geoOf(t), true); };

  async function run(file, say) {
    say = say || (() => {});
    say('사진을 읽는 중…');
    const c = await fileToCanvas(file, 2000);
    try {
      say('AI 모델 준비 중… (처음 한 번은 몇십 MB를 내려받아요)');
      const { removeBackground } = await loadLib();
      const input = await new Promise(r => c.toBlob(r, 'image/png'));
      const blob = await removeBackground(input, { model: 'isnet_fp16', progress: (key, cur, total) => { say(key.startsWith('fetch') ? `모델 내려받는 중… ${total ? Math.round(cur / total * 100) : 0}%` : '배경을 지우는 중… (몇 초에서 1분)'); } });
      say('옷 모양에 맞게 자르는 중…');
      const bm = await createImageBitmap(blob), x = mk(bm.width, bm.height); x.getContext('2d').drawImage(bm, 0, 0);
      const cut = cropToShape(x);
      return fromAlpha(cut);
    } catch (e) {
      console.warn('배경 제거 실패, 원본 사진을 써요', e);
      const p = await fileToCanvas(file, 700), r = pack(p, FALLBACK_GEO, false); r.err = e && e.message ? e.message : String(e); return r;
    }
  }
  window.fsCutout = { run, fromAlpha, FALLBACK_GEO };
})();
