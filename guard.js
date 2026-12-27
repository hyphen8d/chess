// Chess With Old Tock: speaks up when progress can't be saved. save.js notices, this says so:
//   'blocked'  the browser gives the game no storage, or there is no room: a note on the start screen, and a word from him if it happens while you play
//   'stale'    the game was played in another window or tab since this one opened. What this page remembers is older, so it stops saving and loads again
export function createGuard({ save, ui, play, note, mode }) {
  let told = false, busy = false; const load = () => location.reload();
  function trouble(kind) {
    if (kind === 'blocked') {
      note.textContent = 'This browser can\'t save right now, so your progress may be lost. Check that it allows website data and that your device has free space.'; note.hidden = false;
      if (!told && mode() !== 'menu') setTimeout(() => ui.say('I cannot write this down. There may be *no room* to save.'), 2500); told = true; return;
    }
    if (busy) return; busy = true; setTimeout(() => { // after whatever was going on, so its card doesn't cover this one
      busy = false; if (mode() === 'menu') return load();
      play.leave(); ui.show({ kicker: 'CHESS WITH OLD TOCK', title: 'Played Somewhere Else', icon: 'again', body: ['The game has been played in another window since this one opened.', 'Load it again to carry on with your *newest* progress.'], buttons: [{ label: 'Load Again', icon: 'again', kind: 'gold', on: load }] }); ui.say('Two of me? One is quite enough.');
    }, 0);
  }
  const look = () => { const t = save.check(); if (t) trouble(t); };
  save.onTrouble = trouble; addEventListener('pageshow', look); addEventListener('focus', look); addEventListener('storage', (e) => { if (e.key === 'chess:writer') look(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); }); look();
  return { look };
}
