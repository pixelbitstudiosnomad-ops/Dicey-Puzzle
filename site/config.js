/* The only file you need to edit before going live. */
window.GAME_CONFIG = {
  // Developer panel: true while testing, false for players.
  dev: false,

  // Ads:
  //   'off'          no ad buttons anywhere (use this until Google approves you)
  //   'stand-in'     a 3 second placeholder, for trying out the flow
  //   'google-test'  Google's own mock ads, to check the setup. Earns nothing
  //   'google'       real ads. Never click these yourself
  ads: 'off',

  // Your AdSense publisher ID, for example 'ca-pub-1234567890123456'.
  adsenseClient: '',

  // Shown on the privacy page so players can reach you.
  contactEmail: '',

  // Google sign-in and saved progress. Safe to be public: the Firestore rules protect the data.
  // Set to null to switch sign-in off.
  firebase: {
    apiKey: 'AIzaSyDw9ZDxa2eYPVcADDeOIjQz9IstJfya3Zw',
    authDomain: 'dicey-puzzle.firebaseapp.com',
    projectId: 'dicey-puzzle',
    storageBucket: 'dicey-puzzle.firebasestorage.app',
    messagingSenderId: '145910900245',
    appId: '1:145910900245:web:64229c430d7d237c25901c',
  },

  // Where the levels come from. Point this at Firebase or Render later.
  levelsUrl: 'levels.json',
};
