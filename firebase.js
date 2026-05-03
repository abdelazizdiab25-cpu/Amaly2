/* ============================================================
 AMALY — firebase.js (CDN version - no ES modules)
 ============================================================ */

const firebaseConfig = {
  apiKey: "AIzaSyDs8fWF-gvvBV3el1okMzD2ILYO-b4leZ0",
  authDomain: "amaly-19e7e.firebaseapp.com",
  databaseURL: "https://amaly-19e7e-default-rtdb.firebaseio.com",
  projectId: "amaly-19e7e",
  storageBucket: "amaly-19e7e.firebasestorage.app",
  messagingSenderId: "783674729968",
  appId: "1:783674729968:web:9223c89286bc9c428aa935"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db   = firebase.database();

const googleProvider = new firebase.auth.GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

async function firebaseGoogleLogin() {
  const result = await auth.signInWithPopup(googleProvider);
  return result.user;
}

async function firebaseLogout() {
  await auth.signOut();
}

function onAuthChanged(callback) {
  return auth.onAuthStateChanged(callback);
}

async function saveUser(uid, data) {
  await db.ref('users/' + uid).update({ ...data, updatedAt: Date.now() });
}

async function getUser(uid) {
  const snap = await db.ref('users/' + uid).once('value');
  return snap.exists() ? snap.val() : null;
}

async function saveManualUser(name, phone, avatar) {
  const newRef = db.ref('manualUsers').push();
  await newRef.set({
    name,
    phone: phone || '',
    avatar: avatar || null,
    joinDate: new Date().toLocaleDateString('ar-EG'),
    loginType: 'manual',
    timestamp: Date.now(),
  });
}

async function saveQuizResult(uid, type, result) {
  await db.ref('users/' + uid + '/quizHistory').push({
    type, result,
    date: new Date().toLocaleDateString('ar-EG'),
    timestamp: Date.now(),
  });
  await db.ref('users/' + uid + '/lastResults').update({ [type]: result });
}

async function getQuizHistory(uid) {
  const snap = await db.ref('users/' + uid + '/quizHistory').once('value');
  if (!snap.exists()) return [];
  return Object.values(snap.val()).sort((a, b) => b.timestamp - a.timestamp).slice(0, 20);
}

async function saveFeedback(uid, feedback) {
  await db.ref('feedbacks/' + uid).push({
    ...feedback,
    timestamp: Date.now(),
    date: new Date().toLocaleString('ar-EG'),
  });
}

window.FB = {
  auth, db,
  firebaseGoogleLogin, firebaseLogout, onAuthChanged,
  saveUser, getUser, saveManualUser,
  saveQuizResult, getQuizHistory, saveFeedback,
};
