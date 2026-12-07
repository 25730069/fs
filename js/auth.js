/* ===== Supabase 로그인 연결 ===== */
(() => {
  const cfg = window.FS_CONFIG || {};

  if (!window.supabase || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    console.error('Supabase 로그인 설정을 확인해 주세요.');
    return;
  }

  const client = window.supabase.createClient(
    cfg.supabaseUrl,
    cfg.supabaseAnonKey,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );

  window.FS_AUTH = client;
  window.FS_AUTH_STATE = {
    session: null,
    user: null
  };

  window.FS_AUTH_READY = client.auth.getSession().then(({ data, error }) => {
    if (error) throw error;

    window.FS_AUTH_STATE.session = data.session;
    window.FS_AUTH_STATE.user = data.session?.user || null;

    return data.session;
  }).catch(error => {
    console.error('로그인 상태 확인 실패:', error);
    return null;
  });

  client.auth.onAuthStateChange((event, session) => {
    window.FS_AUTH_STATE.session = session;
    window.FS_AUTH_STATE.user = session?.user || null;
  });

  console.log('Supabase 로그인 연결 준비 완료');
})();