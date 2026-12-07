/* ===== FitSense Supabase 인증 기능 ===== */
(() => {
  const auth = window.FS_AUTH;

  if (!auth) {
    console.error('Supabase 인증 연결을 찾을 수 없습니다.');
    return;
  }

  function syncSession(session) {
    const user = session?.user || null;
    const wasIn = !!S.loggedIn;

    S.loggedIn = !!user;

    if (user) {
      const name =
        user.user_metadata?.display_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        '핏센스 유저';

      S.account = {
        name,
        email: user.email || '',
        joined: S.account?.joined || today()
      };

      S.profile.nick = name;
    } else {
      S.account = null;
      if (wasIn) {   // 로그아웃·세션 만료: 이전 사용자의 기록·옷장·폴더·신체값이 화면에 남지 않게 비워요
        S.records = []; S.closet = []; S.folders = []; S.notifs = null; S.body = null; S.bodyHistory = [];
        S.profile = freshS().profile;
      }
    }

    save();
  }

  // 로그인
  ACT.doLogin = async () => {
    const email = AU.email.trim();
    const errors = {};

    if (!email) errors.email = '이메일을 입력해 주세요';
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      errors.email = '이메일 형식을 확인해 주세요';
    }

    if (!AU.pw) errors.pw = '비밀번호를 입력해 주세요';

    if (Object.keys(errors).length) {
      authFail(errors);
      return;
    }

    const { data, error } = await auth.auth.signInWithPassword({
      email,
      password: AU.pw
    });

    if (error) {
      console.error('[Auth] 로그인 실패', error.status, error.code, error.message);
      const m = String(error.message || '').toLowerCase();
      authFail({ pw: m.includes('not confirmed') ? '메일 인증이 아직 안 됐어요. 받은 편지함의 인증 메일을 눌러 주세요'
        : error.status === 429 ? '시도가 너무 많아요. 잠시 뒤에 다시 해 주세요'
        : '이메일 또는 비밀번호를 확인해 주세요' });
      return;
    }

    syncSession(data.session);
    toast(`${S.account.name}님, 환영해요`);
    authDone();
  };

  // 회원가입
  ACT.doSignup = async () => {
    const name = AU.name.trim();
    const email = AU.email.trim();
    const errors = {};

    if (name.length < 2) {
      errors.name = '닉네임은 2자 이상 입력해 주세요';
    }

    if (!email) {
      errors.email = '이메일을 입력해 주세요';
    } else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      errors.email = '이메일 형식을 확인해 주세요';
    }

    if (!pwOk(AU.pw)) {
      errors.pw = `비밀번호는 ${PW_RULE}이어야 해요`;
    }

    if (!AU.pw2) {
      errors.pw2 = '비밀번호를 한 번 더 입력해 주세요';
    } else if (AU.pw !== AU.pw2) {
      errors.pw2 = '비밀번호가 서로 달라요';
    }

    if (!AU.agree) {
      errors.agree = '필수 약관에 동의해 주세요';
    }

    if (Object.keys(errors).length) {
      authFail(errors);
      return;
    }

    const { data, error } = await auth.auth.signUp({
      email,
      password: AU.pw,
      options: {
        data: { display_name: name },
        emailRedirectTo: window.location.origin + window.location.pathname
      }
    });

    if (error) {
      console.error('[Auth] 회원가입 실패', error.status, error.code, error.message);
      const m = String(error.message || '').toLowerCase();
      toast(
        error.status === 429 || m.includes('rate limit') || m.includes('too many')
          ? '인증 메일을 짧은 시간에 너무 많이 보냈어요. 잠시 뒤에 다시 시도해 주세요'
          : m.includes('already registered') || m.includes('already been registered')
          ? '이미 가입된 이메일이에요. 로그인해 주세요'
          : m.includes('password')
          ? '비밀번호 조건을 확인해 주세요'
          : '회원가입에 실패했어요. 입력 정보를 확인해 주세요'
      );
      return;
    }

    if (data.session) {
      syncSession(data.session);
      toast(`${name}님, 가입을 환영해요`);
      authDone();
    } else {
      toast('가입 확인 이메일을 확인해 주세요');
      AU.mode = 'login';
      AU.pw = '';
      AU.pw2 = '';
      reRender();
    }
  };

  // 로그아웃
  ACT.logout = async () => {
    const { error } = await auth.auth.signOut();

    if (error) {
      toast('로그아웃에 실패했어요. 다시 시도해 주세요');
      return;
    }

    syncSession(null);
    toast('로그아웃했어요');
    reRender();
  };

  // 비밀번호 변경
  ACT.pwSave = async () => {
    const user = window.FS_AUTH_STATE?.user;

    const errorMessage =
      !user?.email ? '로그인이 필요해요.' :
      !pwOk(PW.n1) ? `새 비밀번호는 ${PW_RULE}이어야 해요.` :
      PW.n1 !== PW.n2 ? '새 비밀번호가 서로 달라요.' : '';

    if (errorMessage) {
      PW.err = errorMessage;
      reRender();
      return;
    }

    const { error: verifyError } = await auth.auth.signInWithPassword({
      email: user.email,
      password: PW.cur
    });

    if (verifyError) {
      PW.err = '현재 비밀번호가 맞지 않아요. 다시 확인해 주세요.';
      reRender();
      return;
    }

    const { error } = await auth.auth.updateUser({
      password: PW.n1
    });

    if (error) {
      PW.err = '비밀번호 변경에 실패했어요. 다시 시도해 주세요.';
      reRender();
      return;
    }

    toast('비밀번호를 변경했어요');
    back();
  };

  // 개인정보 확인
  ACT.pvOk = async () => {
    const user = window.FS_AUTH_STATE?.user;

    if (!user?.email) {
      PV.err = '로그인이 필요해요.';
      reRender();
      return;
    }

    const { error } = await auth.auth.signInWithPassword({
      email: user.email,
      password: PV.pw
    });

    if (error) {
      PV.err = '비밀번호가 맞지 않아요. 다시 확인해 주세요.';
      reRender();
      return;
    }

    PV.ok = true;
    reRender();
  };

  // 로그인 상태 복원 및 변경 감지
  auth.auth.onAuthStateChange((event, session) => {
    if (
      ['INITIAL_SESSION', 'SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED'].includes(event)
    ) {
      // 창을 다시 눌렀을 때 오는 같은 사용자의 SIGNED_IN 은 화면을 다시 그리지 않아요(입력 중이던 값이 날아가지 않게)
      if (event === 'SIGNED_IN' && session?.user && S.loggedIn && S.account?.email === (session.user.email || '')) return;
      syncSession(session);
    }
  });

  

window.FS_AUTH_READY.then(async session => {
  syncSession(session);

  if (session?.user && window.FS_CLOSET_DB) {
    try {
      const records = await window.FS_CLOSET_DB.loadRecords();
      S.records = records;

      console.log('분석 기록 불러오기 성공:', records.length);
    } catch (e) {
      console.error('분석 기록 불러오기 실패:', e);
    }
  }

  reRender();
});


})();