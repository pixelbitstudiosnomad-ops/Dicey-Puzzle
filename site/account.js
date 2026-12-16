/* Sign-in and saved progress. Guests keep everything in their own browser; signed-in players
   also have one document in Firestore, players/{their permanent ID}.

   Saving is safe across devices: each saved copy has a revision number. If another device saved
   in between, the two are combined. Levels, stars and solutions seen keep the higher value, and
   spending and powerups are applied as changes since the last save, so nothing counts twice. */
window.Account = (() => {
  const cfg = window.GAME_CONFIG || {}, KEY = 'diceroll.account', SAVE_MS = 3000;
  let fb, user = null, hook, sync = 'saved', busy = null, again = false, timer, retry, loading;
  let meta = {}; try { meta = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const keepMeta = () => { try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch {} };
  const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.floor(+v) || 0));
  const map = (m, hi) => { const o = {}; if (m && typeof m === 'object') for (const k in m) if (/^\d{1,5}$/.test(k)) { const v = num(m[k], 0, hi); if (v) o[k] = v; } return o; };
  const bagOf = b => { const o = {}; for (const k of ['spin', 'flip', 'undo', 'hint']) o[k] = num(b?.[k], 0, 1e6); return o; };
  // The saved shape. Anything unexpected in stored data is dropped here.
  const clean = p => ({ v: 1, max: num(p.max, 1, 1e5), cur: num(p.cur, 1, 1e5), stars: map(p.stars, 3), wins: map(p.wins, 1e3), got: map(p.got, 1e4), seen: map(p.seen, 1), spent: num(p.spent, 0, 1e9), bonus: num(p.bonus, 0, 1e9), bag: bagOf(p.bag) });
  const baseOf = p => ({ spent: p.spent, bonus: p.bonus, bag: { ...p.bag } });
  const top = (a, b) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, b[k]); return o; };
  // Joins this device's progress with the saved one. base is what both last agreed on, null for a guest.
  function merge(mine, saved, base) {
    const m = { v: 1, max: Math.max(mine.max, saved.max), cur: mine.cur, stars: top(saved.stars, mine.stars), wins: top(saved.wins, mine.wins), got: top(saved.got, mine.got), seen: top(saved.seen, mine.seen), ...baseOf(saved) };
    if (base) {
      m.spent = Math.max(0, saved.spent + mine.spent - base.spent); m.bonus = Math.max(0, saved.bonus + mine.bonus - base.bonus);
      for (const k in m.bag) m.bag[k] = Math.max(0, saved.bag[k] + mine.bag[k] - base.bag[k]);
    }
    return m;
  }
  const print = p => { const { cur, ...r } = p; return JSON.stringify(r, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v); };
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = h * 33 ^ s.charCodeAt(i); return h >>> 0; };
  const same = (a, b) => print(a) === print(b);
  const status = s => { sync = s; hook?.status(); };

  function load() { // Firebase is only fetched when it is needed
    if (!cfg.firebase) return Promise.resolve(false);
    return loading = loading || new Promise(done => {
      const s = document.createElement('script'); s.src = 'firebase.js';
      s.onerror = () => { loading = null; done(false); };
      s.onload = () => { try { fb = startFirebase(cfg.firebase); fb.onUser(who); done(true); } catch { done(false); } };
      document.head.append(s);
    });
  }
  async function who(u) {
    if (!u) { if (user) { user = null; hook.status(); } return; }
    if (user?.uid === u.uid) return;
    if (meta.uid && meta.uid !== u.uid) { hook.adopt(clean({})); meta = {}; } // another player's progress stays theirs
    user = u; hook.status(); if (await save(true)) hook.signedIn();
  }
  async function save(first) {
    if (!user) return false;
    if (busy) { again = true; return busy; }
    clearTimeout(timer); clearTimeout(retry);
    const uid = user.uid, sent = clean(hook.get());
    if (!first && meta.uid === uid && meta.print === hash(print(sent))) { status('saved'); return true; }
    status('saving');
    busy = (async () => {
      try {
        let out;
        await fb.update(uid, raw => {
          const known = meta.uid === uid;
          if (!raw) { out = { ...sent, rev: 1 }; return out; }
          const saved = clean(raw), rev = num(raw.rev, 0, 1e15);
          out = { ...(known && rev === meta.rev ? sent : merge(sent, saved, known ? meta.base : null)), rev };
          if (same(clean(out), saved)) return null;       // nothing new to write
          out.rev = rev + 1; return out;
        });
        if (user?.uid !== uid) return false;
        const saved = clean(out), now = merge(clean(hook.get()), saved, baseOf(sent)); // moves made while saving
        meta = { uid, rev: out.rev, base: baseOf(saved), print: hash(print(saved)) }; keepMeta();
        if (!same(now, clean(hook.get()))) hook.adopt(now);
        status('saved'); return true;
      } catch (e) {
        console.warn('Save failed', e?.code || e); status('offline'); retry = setTimeout(() => save(), 30000); return false;
      } finally { busy = null; }
    })();
    const ok = await busy; if (again) { again = false; changed(); } return ok;
  }
  function changed() { if (!user) return; clearTimeout(timer); timer = setTimeout(() => save(), SAVE_MS); }
  const explain = e => ({
    'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '', 'auth/user-cancelled': '',
    'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
    'auth/network-request-failed': 'No connection. Check your internet and try again.',
    'auth/unauthorized-domain': 'This web address is not allowed yet. Add it in Firebase, under Authorized domains.',
    'auth/operation-not-allowed': 'Google sign-in is switched off in Firebase.', 'auth/configuration-not-found': 'Google sign-in is not set up in Firebase yet.',
    'auth/operation-not-supported-in-this-environment': 'Sign-in does not work inside this app. Open the game in Chrome or Safari.',
    'auth/user-mismatch': 'That is a different Google account.',
  })[e?.code] ?? 'Sign-in did not work. If you opened this link inside another app, try Chrome or Safari.';

  addEventListener('online', () => save());
  document.addEventListener('visibilitychange', () => { if (document.hidden && user) save(); });
  return {
    available: !!cfg.firebase, load,
    init(h) { hook = h; if (meta.uid) load(); },
    get user() { return user; }, get ready() { return !!fb; }, get sync() { return sync; },
    changed,
    async signIn() { if (!fb) return 'Still getting ready. Try again in a moment.'; try { await fb.signIn(); return ''; } catch (e) { return explain(e); } },
    async signOut() { // only after everything is safely stored
      if (!(await save()) || !(await save())) return 'Your latest progress is not saved yet. Check your internet and try again.';
      await fb.signOut(); user = null; meta = {}; keepMeta(); hook.adopt(clean({})); hook.status(); return '';
    },
    async remove() {
      clearTimeout(timer); if (busy) await busy;
      try { await fb.remove(user.uid); } catch (e) { return explain(e) || 'Nothing was deleted.'; }
      user = null; meta = {}; keepMeta(); hook.adopt(clean({})); hook.status(); return '';
    },
    clean, merge,
  };
})();
