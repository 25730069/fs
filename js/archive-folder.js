/* 준 폴더 아이콘(design_polder/App.tsx ArchiveFolder)의 마크업을 그대로 옮긴 것. 홈 화면에 띄워요. 폴더를 누르면 폴더 전체(goFolders)로 가요.
   하트 버튼은 원본처럼 누르면 is-liked 토글. 글자는 원본 문구를 쓰고 닉네임·키·몸무게·날짜만 내 정보로 채워요. */
function archiveFolderHTML() {
  const b = S.body, rs = (typeof recordItems === 'function' ? recordItems() : []).map(r => r.date).filter(Boolean).sort();
  const mo = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const fm = d => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? +m[3] + ' ' + mo[+m[2] - 1] : ''; };
  const fy = d => { const m = /^(\d{4})/.exec(d || ''); return m ? m[1] : ''; };
  const date = rs.length ? (rs[0] === rs.at(-1) ? fm(rs[0]) + ' ' + fy(rs[0]) : fm(rs[0]) + ' — ' + fm(rs.at(-1)) + ' ' + fy(rs.at(-1))) : '31 May — 1 June 2025';
  const nk = (typeof nick === 'function' && nick()) || 'nickname';
  return `<div class="af-wrap"><article class="folder" aria-label="Archive folder icon — 눌러서 폴더 전체 보기" role="button" tabindex="0" data-a="goFolders">
      <div class="folder-tabs" aria-hidden="true"><span></span><span></span><span></span></div>
      <div class="folder-face">
        <header class="folder-heading">
          <p class="eyebrow">NO. 01—25</p>
          <h1>Archive</h1>
        </header>
        <footer class="folder-meta">
          <div>
            <p class="meta-label">@${esc(nk)}</p>
            <p>${date}</p>
            <p>${b ? b.h + 'cm &nbsp; ' + b.w + 'kg' : '165cm &nbsp; 64kg'}</p>
          </div>
          <button class="like-button" type="button" data-a="afLike" aria-label="좋아요" aria-pressed="false">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C10.7 19.3 4.2 15.1 2.6 10.8C1.2 7 3.4 3.8 6.9 3.5C9 3.3 10.8 4.4 12 6.1C13.2 4.4 15 3.3 17.1 3.5C20.6 3.8 22.8 7 21.4 10.8C19.8 15.1 13.3 19.3 12 20.5Z" /></svg>
          </button>
        </footer>
      </div>
    </article></div>`;
}
ACT.afLike = t => { const on = !t.classList.contains('is-liked'); t.classList.toggle('is-liked', on); t.setAttribute('aria-pressed', on); t.setAttribute('aria-label', on ? '좋아요 취소' : '좋아요'); };
