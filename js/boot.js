// Boot: load the dictionary, then show home.
'use strict';
(function boot() {
  document.body.insertAdjacentHTML('beforeend', '<nav class="tabs"></nav>');
  const app = $('#app');
  app.innerHTML = '<div style="text-align:center;padding-top:34vh"><div class="word" style="justify-content:center">' + [...'WORD'].map(c => tileH(c)).join('') + '</div><p class="mute" style="margin-top:16px;font-weight:800">Shuffling the tiles…</p></div>';
  fetch('data/dict.bin?v=1').then(r => { if (!r.ok) throw new Error('dict ' + r.status); return r.arrayBuffer(); }).then(buf => {
    WP.loadDict(buf); go(S.game && !S.game.over && S.name ? 'home' : 'home');
  }).catch(() => { app.innerHTML = '<div class="card" style="margin-top:30vh;text-align:center"><b>Couldn\'t load the word list.</b><p class="mute">Check your internet connection for the first launch.</p><button class="btn" onclick="location.reload()">Try again</button></div>'; });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
})();
