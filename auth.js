/* ============================================================
 AMALY — auth.js
 منطق تسجيل الدخول متكامل مع Firebase
 ============================================================ */

/* ── انتظر Firebase يتحمّل ── */
document.addEventListener('DOMContentLoaded', () => {
  /* مراقبة حالة Auth */
  window.FB.onAuthChanged(async (user) => {
    if (user) {
      /* المستخدم logged in — جلب بياناته من DB */
      await _loadUserFromDB(user);
    }
    /* لو مفيش user — ابقى في صفحة Register */
  });
});

/* ================================================================
   MANUAL LOGIN (اسم + رقم)
   ================================================================ */
async function manualLogin() {
  const name  = document.getElementById('uName').value.trim();
  const phone = document.getElementById('uPhone').value.trim();
  if (!name) {
    alert(AMALY_LANG === 'ar' ? 'من فضلك اكتب اسمك' : 'Please enter your name');
    return;
  }

  const userData = {
    name,
    phone: phone || '',
    avatar: _avatarDataUrl || null,
    joinDate: new Date().toLocaleDateString('ar-EG'),
    loginType: 'manual',
  };

  /* حفظ في localStorage كـ fallback */
  localStorage.setItem('amaly_user', JSON.stringify(userData));

  /* حفظ في Firebase دايماً حتى لو مفيش Firebase Auth */
  try {
    await window.FB.saveManualUser(name, phone, _avatarDataUrl || null);
  } catch(e) {
    console.warn('Could not save manual user to Firebase:', e);
  }

  /* لو في firebase user — حفظ في DB بتاعه كمان */
  const user = window.FB.auth.currentUser;
  if (user) {
    try { await window.FB.saveUser(user.uid, userData); } catch(e) {}
  }

  _applyUserToUI(userData);
  go('register', 'home');
}

/* ================================================================
   GOOGLE LOGIN
   ================================================================ */
async function googleLogin() {
  const btn = document.querySelector('.google-btn');
  if (btn) {
    btn.innerHTML = `<div style="width:18px;height:18px;border:2px solid #cbd5e1;border-top-color:#3b82f6;border-radius:50%;animation:spin 0.7s linear infinite;display:inline-block;"></div> ${t('googleLoginMsg')}`;
    btn.disabled = true;
  }

  try {
    const user = await window.FB.firebaseGoogleLogin();

    /* جلب بيانات المستخدم من DB */
    let dbUser = await window.FB.getUser(user.uid);

    if (dbUser) {
      /* مستخدم قديم — حمّل بياناته */
      _applyUserToUI(dbUser);
      go('register', 'home');
    } else {
      /* مستخدم جديد — احفظ بياناته الأساسية */
      const userData = {
        name: user.displayName || 'مستخدم Google',
        phone: user.phoneNumber || '',
        avatar: user.photoURL || null,
        email: user.email || '',
        joinDate: new Date().toLocaleDateString('ar-EG'),
        loginType: 'google',
      };
      await window.FB.saveUser(user.uid, userData);
      localStorage.setItem('amaly_user', JSON.stringify(userData));
      _applyUserToUI(userData);
      go('register', 'add-phone');
    }
  } catch (err) {
    console.error('Google login error:', err);
    alert(AMALY_LANG === 'ar' ? 'فشل تسجيل الدخول، حاول تاني' : 'Login failed, please try again');
  } finally {
    if (btn) {
      btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.35-8.16 2.35-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/><path fill="none" d="M0 0h48v48H0z"/></svg> <span>${t('googleBtn')}</span>`;
      btn.disabled = false;
    }
  }
}

/* ================================================================
   SAVE / SKIP GOOGLE PHONE
   ================================================================ */
async function saveGooglePhone() {
  const phone = document.getElementById('gPhone').value.trim();
  const user  = window.FB.auth.currentUser;

  /* تحديث localStorage */
  const saved = JSON.parse(localStorage.getItem('amaly_user') || '{}');
  saved.phone = phone || '';
  localStorage.setItem('amaly_user', JSON.stringify(saved));

  /* تحديث DB */
  if (user) {
    try { await window.FB.saveUser(user.uid, { phone }); } catch(e) {}
  }

  const ph = document.getElementById('home-phone-display');
  if (ph) ph.innerText = phone || '';
  go('add-phone', 'home');
}

function skipGooglePhone() {
  go('add-phone', 'home');
}

/* ================================================================
   LOGOUT
   ================================================================ */
async function logout() {
  if (!confirm(t('confirmLogout'))) return;

  /* مسح Firebase Auth */
  try { await window.FB.firebaseLogout(); } catch(e) {}

  /* مسح localStorage */
  localStorage.removeItem('amaly_user');
  localStorage.removeItem('amaly_college_result');
  localStorage.removeItem('amaly_skills_result');
  localStorage.removeItem('amaly_quiz_history');

  /* reset المتغيرات */
  window.lastCollegeResult = null;
  lastSkillsResult = null;
  _avatarDataUrl = null;
  _updateAllAvatars(null);
  document.getElementById('profile-card').style.display = 'none';
  document.getElementById('uName').value  = '';
  document.getElementById('uPhone').value = '';

  go('my-profile', 'register');
}

/* ================================================================
   SPLASH CHECK
   ================================================================ */
function splashStart() {
  /* أول ما التطبيق يفتح — شوف لو في user */
  const saved = localStorage.getItem('amaly_user');
  if (saved) {
    try {
      const user = JSON.parse(saved);
      _applyUserToUI(user);

      /* استعادة نتايج قديمة */
      const savedCollege = localStorage.getItem('amaly_college_result');
      const savedSkills  = localStorage.getItem('amaly_skills_result');
      if (savedCollege) window.lastCollegeResult = JSON.parse(savedCollege);
      if (savedSkills) {
        const sr = JSON.parse(savedSkills);
        lastSkillsResult = {
          winner: sr.winner,
          data: SR[sr.winner] || { title: sr.title, sub: sr.sub, color: sr.color, skills:[], tips:[] },
          scores: sr.scores,
        };
      }
      if (window.lastCollegeResult && lastSkillsResult)
        document.getElementById('profile-card').style.display = 'flex';

      go('splash', 'home');
    } catch(e) {
      go('splash', 'register');
    }
  } else {
    go('splash', 'register');
  }
}

/* ================================================================
   HELPERS
   ================================================================ */

/** تطبيق بيانات المستخدم على الـ UI */
function _applyUserToUI(userData) {
  document.getElementById('display-name').innerText = userData.name || '';
  const ph = document.getElementById('home-phone-display');
  if (ph) ph.innerText = userData.phone || '';
  if (userData.avatar) {
    _avatarDataUrl = userData.avatar;
    _updateAllAvatars(userData.avatar);
  }
}

/** تحميل بيانات المستخدم من Firebase DB وتطبيقها */
async function _loadUserFromDB(firebaseUser) {
  try {
    const dbUser = await window.FB.getUser(firebaseUser.uid);
    if (dbUser) {
      /* sync مع localStorage */
      localStorage.setItem('amaly_user', JSON.stringify(dbUser));
      _applyUserToUI(dbUser);
    }
  } catch(e) {
    console.warn('Could not load user from DB:', e);
  }
}

/* ── Override _saveToHistory لتحفظ في Firebase أيضاً ── */
const _origSaveToHistory = window._saveToHistory;
window._saveToHistory = async function(entry) {
  /* حفظ في localStorage كالمعتاد */
  const hist = _getHistory();
  hist.unshift({ ...entry, date: new Date().toLocaleDateString('ar-EG') });
  localStorage.setItem('amaly_quiz_history', JSON.stringify(hist.slice(0, 20)));

  /* حفظ في Firebase لو في user */
  const user = window.FB.auth.currentUser;
  if (user) {
    try {
      await window.FB.saveQuizResult(user.uid, entry.type, entry.result);
    } catch(e) {}
  }
};

/* ── Override _saveFeedback لتحفظ في Firebase أيضاً ── */
window._saveFeedbackOriginal = window._saveFeedback || function() {};
window._saveFeedback = async function(entry) {
  /* حفظ في localStorage */
  const list = _getFeedbacks();
  list.unshift({ ...entry, date: new Date().toLocaleString('ar-EG'), id: Date.now() });
  localStorage.setItem('amaly_feedbacks', JSON.stringify(list.slice(0, 50)));

  /* حفظ في Firebase */
  const user = window.FB.auth.currentUser;
  if (user) {
    try {
      await window.FB.saveFeedback(user.uid, entry);
    } catch(e) {}
  }
};
