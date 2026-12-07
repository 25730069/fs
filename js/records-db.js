
/* ===== FitSense 분석 기록 Supabase DB 연결 ===== */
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

  // Supabase에 분석 기록 저장 또는 수정
  async function saveRecord(record) {
    const user = await getUser();

    if (!record || !record.id) {
      throw new Error('분석 기록 ID가 없습니다.');
    }

    const values = {
      owner_id: user.id,
      record_id: String(record.id),
      record_data: record
    };

    return await run(
      db.from('measurement_records')
        .upsert(values, {
          onConflict: 'owner_id,record_id'
        })
        .select()
        .single()
    );
  }

  // 내 분석 기록 불러오기
  async function load() {
    const user = await getUser();

    const rows = await run(
      db.from('measurement_records')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false })
    );

    return rows.map(row => row.record_data);
  }

  // 분석 기록 삭제
  async function removeRecord(recordId) {
    const user = await getUser();

    await run(
      db.from('measurement_records')
        .delete()
        .eq('owner_id', user.id)
        .eq('record_id', String(recordId))
    );
  }

  window.FS_RECORDS_DB = {
    load,
    saveRecord,
    removeRecord
  };

  console.log('Supabase 분석 기록 DB 연결 준비 완료');
})();
