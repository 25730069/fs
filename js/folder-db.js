
/* ===== FitSense 폴더 Supabase DB 연결 ===== */
(() => {
  const db = window.FS_AUTH;

  if (!db) {
    console.error('Supabase 인증 연결을 찾을 수 없습니다.');
    return;
  }

  async function getUser() {
    await window.FS_AUTH_READY;

    const { data, error } = await db.auth.getUser();

    if (error) throw error;
    if (!data.user) throw new Error('로그인이 필요합니다.');

    return data.user;
  }

  async function run(query) {
    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  // 내 폴더 목록 불러오기
  async function list() {
  const user = await getUser();

  const folders = await run(
    db.from('folders')
      .select('*')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: true })
  );

  const result = await Promise.all(
    folders.map(async f => {
      const items = await listItems(f.id);

      return {
        id: f.id,
        name: f.name,
        desc: f.description || '',
        color: f.color || 'y',
        mood: f.mood || '',
        pub: !!f.is_public,
        items: items
  .map(item => {
    const closetItem = (S.closet || []).find(c =>
      (c.productId || ('C:' + c.id)) === item.product_id &&
      (c.size || '') === (item.size || '')
    );

    return closetItem ? closetItem.id : null;
  })
  .filter(Boolean)
      };
    })
  );

  return result;
}

  // 새 폴더 생성
  async function create(folder) {
    const user = await getUser();

    const row = await run(
      db.from('folders')
        .insert({
          owner_id: user.id,
          name: folder.name,
          description: folder.desc || '',
          color: folder.color || 'y',
          mood: folder.mood || '',
          is_public: !!folder.pub
        })
        .select()
        .single()
    );

    return {
      id: row.id,
      name: row.name,
      desc: row.description || '',
      color: row.color || 'y',
      mood: row.mood || '',
      pub: !!row.is_public,
      items: []
    };
  }

  // 폴더 수정
  async function update(id, changes) {
    const user = await getUser();
    const values = {};

    if (changes.name !== undefined) values.name = changes.name;
    if (changes.desc !== undefined) values.description = changes.desc;
    if (changes.color !== undefined) values.color = changes.color;
    if (changes.mood !== undefined) values.mood = changes.mood;
    if (changes.pub !== undefined) values.is_public = !!changes.pub;

    return run(
      db.from('folders')
        .update(values)
        .eq('id', id)
        .eq('owner_id', user.id)
        .select()
        .single()
    );
  }

  // 폴더 삭제
  async function remove(id) {
    const user = await getUser();

    return run(
      db.from('folders')
        .delete()
        .eq('id', id)
        .eq('owner_id', user.id)
    );
  }

    // 폴더에 옷 추가
  async function addItem(folderId, productId, size = '', memo = '') {
    const user = await getUser();

    return run(
      db.from('folder_items')
        .upsert({
          folder_id: folderId,
          product_id: productId,
          size,
          memo
        }, {
          onConflict: 'folder_id,product_id'
        })
    );
  }

  // 폴더에서 옷 삭제
  async function removeItem(folderId, productId) {
    await getUser();

    return run(
      db.from('folder_items')
        .delete()
        .eq('folder_id', folderId)
        .eq('product_id', productId)
    );
  }

  // 폴더에 담긴 옷 목록 불러오기
  async function listItems(folderId) {
    await getUser();

    return run(
      db.from('folder_items')
        .select('*')
        .eq('folder_id', folderId)
        .order('position', { ascending: true })
    );
  }

window.FS_FOLDER_DB = {
  list,
  create,
  update,
  remove,
  addItem,
  removeItem,
  listItems
};
  // Supabase 폴더를 사이트 화면에 반영
  let folderLoading = false;
  let syncedUid = null;   // 같은 사용자로 이미 불러왔으면 탭을 다시 열 때마다 또 불러오지 않아요

  async function syncFolders() {
    if (folderLoading) return;

    folderLoading = true;

    try {
      // 먼저 내 옷장 데이터를 불러오기
if (window.FS_CLOSET_DB) {
  await window.FS_CLOSET_DB.load();
}

// 그다음 폴더 데이터 불러오기
const folders = await list();

      S.folders = folders;
      syncedUid = (window.FS_AUTH_STATE && window.FS_AUTH_STATE.user && window.FS_AUTH_STATE.user.id) || 'x';
      save();

      if (typeof reRender === 'function') {
        reRender();
      }

      console.log('내 폴더 불러오기 성공:', folders.length);
    } catch (error) {
      console.error('내 폴더 불러오기 실패:', error);
    } finally {
      folderLoading = false;
    }
  }

  // 처음 사이트를 열었을 때 로그인 상태 확인
  window.FS_AUTH_READY.then(session => {
    if (session) syncFolders();
  });

  // 로그인 및 로그아웃 상태 감지
  window.FS_AUTH.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN') {
      if (session && session.user && session.user.id === syncedUid) return;   // 창을 다시 눌렀을 때 오는 중복 알림
      syncFolders();
    }

    if (event === 'SIGNED_OUT') {
      syncedUid = null;
      S.folders = [];
      save();

      if (typeof reRender === 'function') {
        reRender();
      }
    }
  });

  console.log('Supabase 폴더 DB 연결 준비 완료');
})();
