
/* ===== FitSense 옷장 Supabase DB 연결 ===== */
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

  // DB 데이터를 사이트 옷장 데이터 형식으로 변환
  function fromRow(row) {
    const pr = { ...(row.parts || {}) }, chart = pr._chart || null; delete pr._chart;   // 사이즈표 치수는 parts 안에 같이 저장해요(컬럼 추가 없이)
    return {
      id: row.id,
      cat: row.category || '',
      brand: row.brand || '',
      brandId: null,
      productId: row.product_id || null,
      name: row.name || '',
      color: row.color || '기타',
      size: row.size || '',
      overall: row.overall || '',
      parts: pr,
      ...(chart ? { sizeChart: chart } : {}),
      memo: row.memo || '',
      pub: !!row.is_public,
      date: row.created_at
        ? row.created_at.slice(0, 10).replace(/-/g, '.')
        : ''
    };
  }

  // 내 옷장 목록 불러오기
  async function load() {
    const user = await getUser();

    const rows = await run(
      db.from('closet_items')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false })
    );

    const prev = new Map((S.closet || []).map(c => [c.id, c]));   // 서버에 없는 사진·썸네일·특징은 기기에 있던 값을 이어 써요
    const fromDb = rows.map(row => { const it = fromRow(row), o = prev.get(it.id); if (o) ['photos', 'sizeChart'].forEach(k => { if (o[k] !== undefined) it[k] = o[k]; }); return it; });
    const dbIds = new Set(rows.map(r => r.id)), localOnly = (S.closet || []).filter(c => String(c.id).startsWith('C') && !dbIds.has(c.id));   // 피드백으로 옮겨진 옷처럼 서버에 아직 없는 옷은 지우지 않고 남겨요
    S.closet = [...fromDb, ...localOnly];

    console.log('내 옷장 불러오기 성공:', S.closet.length);

    return S.closet;
  }

  // 옷 추가 또는 수정
  async function saveItem(item) {
    const user = await getUser();

    const values = {
      owner_id: user.id,
      product_id: item.productId || null,
      brand: item.brand || '',
      name: item.name || '',
      category: item.cat || '',
      color: item.color || '기타',
      size: item.size || '',
      overall: item.overall || '',
      parts: item.sizeChart ? { ...(item.parts || {}), _chart: item.sizeChart } : (item.parts || {}),
      memo: item.memo || '',
      is_public: !!item.pub
    };

    let row;

    if (item.id && !String(item.id).startsWith('C')) {
      row = await run(
        db.from('closet_items')
          .update(values)
          .eq('id', item.id)
          .eq('owner_id', user.id)
          .select()
          .single()
      );
    } else {
      row = await run(
        db.from('closet_items')
          .insert(values)
          .select()
          .single()
      );
    }

    return fromRow(row);
  }

  // 옷 삭제
  async function removeItem(id) {
    const user = await getUser();

    if (!id || String(id).startsWith('C')) return;

    await run(
      db.from('closet_items')
        .delete()
        .eq('id', id)
        .eq('owner_id', user.id)
    );
  }

  
  // 분석 기록 저장
  async function saveRecord(record) {
    const user = await getUser();

    if (!record || !record.id) {
      throw new Error('저장할 분석 기록이 없습니다.');
    }

    await run(
      db.from('measurement_records')
        .upsert({
          owner_id: user.id,
          record_id: String(record.id),
          record_data: record,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'owner_id,record_id'
        })
    );
  }

  // 내 분석 기록 불러오기
  async function loadRecords() {
    const user = await getUser();

    const rows = await run(
      db.from('measurement_records')
        .select('record_data')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false })
    );

    return rows.map(row => row.record_data);
  }

  // 분석 기록 삭제
  async function removeRecord(id) {
    const user = await getUser();

    if (!id) return;

    await run(
      db.from('measurement_records')
        .delete()
        .eq('record_id', String(id))
        .eq('owner_id', user.id)
    );
  }

  window.FS_CLOSET_DB = {
    load,
    saveItem,
    removeItem,
    saveRecord,
    loadRecords,
    removeRecord
  };


  console.log('Supabase 옷장 DB 연결 준비 완료');
})();
