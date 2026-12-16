/* Everything that talks to the outside world lives here. The game only calls these functions.
   levels()      the level list, from config.js levelsUrl
   rewardedAd()  resolves 'earned', 'closed' (left early) or 'none' (no ad to show)
   levelDone()   the place for the leaderboard call */
window.Services = (() => {
  const cfg = window.GAME_CONFIG || {}, mode = cfg.ads || 'off', google = mode === 'google' || mode === 'google-test';
  let blocked = false;
  if (mode === 'off') document.documentElement.classList.add('noads');

  // Google H5 Games Ads (Ad Placement API). Needs an approved AdSense account.
  window.adsbygoogle = window.adsbygoogle || [];
  const push = o => window.adsbygoogle.push(o);
  if (google) {
    const s = document.createElement('script');
    s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.adsenseClient);
    if (mode === 'google-test') s.setAttribute('data-adbreak-test', 'on');
    s.onerror = () => { blocked = true; };       // ad blocker or no connection
    document.head.append(s);
    push({ preloadAdBreaks: 'on', sound: 'on' });
  }
  function googleAd(name) {
    return new Promise(done => {
      if (blocked) return done('none');
      let state = 'waiting', result = 'none';
      const end = r => { if (state !== 'over') { state = 'over'; clearTimeout(timer); done(r); } };
      const timer = setTimeout(() => { if (state === 'waiting') end('none'); }, 5000);
      push({
        type: 'reward', name,
        // The player has already pressed "for an ad", so the ad can start as soon as it is ready.
        beforeReward: show => { if (state !== 'waiting') return; state = 'showing'; clearTimeout(timer); show(); },
        beforeAd() {}, afterAd() {},
        adViewed: () => { result = 'earned'; },
        adDismissed: () => { result = 'closed'; },
        adBreakDone: () => end(result),          // always called last, even when there was no ad
      });
    });
  }
  function standIn(reward) {
    return new Promise(done => {
      const el = document.createElement('div');
      el.className = 'ad'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Test ad');
      el.innerHTML = '<p><b>Test ad</b><span></span></p><button class="big">Close, no reward</button>';
      document.body.append(el);
      const text = el.querySelector('span'), btn = el.querySelector('button'); let left = 3;
      const show = () => text.textContent = left ? `A real rewarded ad plays here. ${reward} in ${left}` : `Reward earned: ${reward}`;
      const timer = setInterval(() => { left--; show(); if (!left) { clearInterval(timer); btn.textContent = 'Collect'; } }, 1000);
      btn.onclick = () => { clearInterval(timer); el.remove(); done(left <= 0 ? 'earned' : 'closed'); };
      show(); btn.focus();
    });
  }
  return {
    ads: mode !== 'off',
    async levels() {
      const r = await fetch(cfg.levelsUrl || 'levels.json');
      if (!r.ok) throw new Error('Levels ' + r.status);
      return r.json();
    },
    rewardedAd: (reward, name = 'reward') => mode === 'stand-in' ? standIn(reward) : google ? googleAd(name) : Promise.resolve('none'),
    soundChanged: on => { if (google) push({ sound: on ? 'on' : 'off' }); },
    levelDone({ level, rolls, stars, totalStars, actions }) { /* leaderboard call goes here */ },
  };
})();
