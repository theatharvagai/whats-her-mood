/**
 * Data layer.
 *
 * Cloud mode (Firebase Auth + Firestore) when VITE_FIREBASE_* env vars are set;
 * otherwise a local mode that keeps everything in this browser's localStorage,
 * which is handy for development.
 *
 * Firestore layout:  users/{uid}/profiles/{profileId}
 *   { name, emoji, color, periods: [{id, start, end}], moods: {'yyyy-MM-dd': {...}},
 *     createdAt, updatedAt }
 */

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isCloud = Boolean(cfg.apiKey && cfg.projectId);

export const newId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

// ---------------------------------------------------------------------------
// Cloud implementation (loaded lazily so local mode never downloads Firebase)
// ---------------------------------------------------------------------------
let fbPromise;
const fb = () =>
  (fbPromise ??= (async () => {
    const [{ initializeApp }, auth, fs] = await Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
      import('firebase/firestore'),
    ]);
    const app = initializeApp(cfg);
    const a = auth.getAuth(app);
    await auth.setPersistence(a, auth.browserLocalPersistence);
    const db = fs.initializeFirestore(app, {
      localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
    });
    return { auth, fs, a, db };
  })());

// ---------------------------------------------------------------------------
// Local implementation
// ---------------------------------------------------------------------------
const LOCAL_KEY = 'whm.profiles.v1';
const localListeners = new Set();
const readLocal = () => {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || []; } catch { return []; }
};
const writeLocal = (list) => {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  localListeners.forEach((cb) => cb(list));
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
export function onUser(cb) {
  if (!isCloud) {
    cb({ uid: 'local', local: true, displayName: 'This device' });
    return () => {};
  }
  let unsub = () => {};
  let cancelled = false;
  fb().then(({ auth, a }) => {
    if (!cancelled) unsub = auth.onAuthStateChanged(a, (u) => cb(u));
  });
  return () => { cancelled = true; unsub(); };
}

export async function signInGoogle() {
  const { auth, a } = await fb();
  return auth.signInWithPopup(a, new auth.GoogleAuthProvider());
}

export async function signInEmail(email, password) {
  const { auth, a } = await fb();
  return auth.signInWithEmailAndPassword(a, email, password);
}

export async function signUpEmail(email, password) {
  const { auth, a } = await fb();
  return auth.createUserWithEmailAndPassword(a, email, password);
}

export async function resetPassword(email) {
  const { auth, a } = await fb();
  return auth.sendPasswordResetEmail(a, email);
}

export async function signOutUser() {
  if (!isCloud) return;
  const { auth, a } = await fb();
  return auth.signOut(a);
}

/** Live list of profiles, sorted by creation time. */
export function onProfiles(uid, cb, onError) {
  if (!isCloud) {
    const handler = (list) => cb([...list].sort((x, y) => (x.createdAt || 0) - (y.createdAt || 0)));
    localListeners.add(handler);
    handler(readLocal());
    return () => localListeners.delete(handler);
  }
  let unsub = () => {};
  let cancelled = false;
  fb().then(({ fs, db }) => {
    if (cancelled) return;
    const q = fs.query(fs.collection(db, 'users', uid, 'profiles'), fs.orderBy('createdAt'));
    unsub = fs.onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => onError?.(err)
    );
  });
  return () => { cancelled = true; unsub(); };
}

/** Create or fully replace a profile. */
export async function saveProfile(uid, profile) {
  const data = { ...profile, updatedAt: Date.now(), createdAt: profile.createdAt || Date.now() };
  const id = data.id || newId();
  delete data.id;
  if (!isCloud) {
    const list = readLocal().filter((p) => p.id !== id);
    writeLocal([...list, { id, ...data }]);
    return id;
  }
  const { fs, db } = await fb();
  await fs.setDoc(fs.doc(db, 'users', uid, 'profiles', id), data);
  return id;
}

export async function deleteProfile(uid, id) {
  if (!isCloud) {
    writeLocal(readLocal().filter((p) => p.id !== id));
    return;
  }
  const { fs, db } = await fb();
  await fs.deleteDoc(fs.doc(db, 'users', uid, 'profiles', id));
}

/** Records saved by the original single-profile version of the app. */
export function legacyRecords() {
  try {
    const r = JSON.parse(localStorage.getItem('periodRecords'));
    return Array.isArray(r) && r.length ? r : null;
  } catch { return null; }
}
export const clearLegacy = () => localStorage.removeItem('periodRecords');
