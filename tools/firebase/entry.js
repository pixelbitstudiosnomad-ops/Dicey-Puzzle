// Only the parts of Firebase the game needs: Google sign-in and one saved document per player.
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup, signOut, onAuthStateChanged, deleteUser } from 'firebase/auth';
import { getFirestore, doc, runTransaction, deleteDoc } from 'firebase/firestore/lite';
window.startFirebase = config => {
  const app = initializeApp(config), db = getFirestore(app);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] }); // stays signed in after closing
  const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' });
  const ref = uid => doc(db, 'players', uid), popup = browserPopupRedirectResolver;
  return {
    onUser: cb => onAuthStateChanged(auth, u => cb(u && { uid: u.uid, name: u.displayName || '', email: u.email || '' })),
    signIn: () => signInWithPopup(auth, provider, popup),
    signOut: () => signOut(auth),
    // change(saved) gets the saved data or null and returns what to write, or null to leave it alone
    update: (uid, change) => runTransaction(db, async t => { const s = await t.get(ref(uid)), out = change(s.exists() ? s.data() : null); if (out) t.set(ref(uid), out); return out; }),
    async remove(uid) { await reauthenticateWithPopup(auth.currentUser, provider, popup); await deleteDoc(ref(uid)); await deleteUser(auth.currentUser); },
  };
};
