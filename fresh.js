// Chess With Old Tock: Start Fresh, in Settings. Takes all progress on this device back to zero, as if nobody had played, and can bring it back.
// save.js does the work and keeps the copy. The page then loads again, because half the game holds its progress in memory (in the headset
// that means going back in with Enter VR). Not offered on test links, which never save.
const KEEP = 'Keep My Progress';
const day = (at) => new Date(at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

export function createFresh({ ui, tock, save, control, back }) {
  const page = (title, body, buttons, say) => { ui.show({ kicker: 'SETTINGS', title, icon: 'again', body, buttons }); ui.say(say); };
  const keep = { label: KEEP, icon: 'check', kind: 'gold', on: () => back() };
  function ask() {
    const kept = save.kept;
    page('Start Fresh?', ['Back to the very beginning: ranks, wins, trophies, streak, lessons, *everything*.', 'Your settings stay. Other devices are not changed.'],
      [keep, { label: 'Start Fresh', icon: 'again', on: sure }, ...(kept ? [{ label: 'Bring It Back', icon: 'back', on: undo }] : [])], 'As if we had never met?');
  }
  const yes = (label, icon, on) => { const from = performance.now(); return { label, icon, on: () => { if (performance.now() - from > 700) on(); } }; }; // deaf at first: wherever the buttons land, a double tap never says yes
  function sure() {
    const kept = save.kept;
    page('Are You Sure?', ['*All* your progress on this device goes back to zero.', kept ? `I keep one copy. It takes the place of the one from *${day(kept.at)}*.` : 'I keep one copy, in case you change your mind.'],
      [yes('Yes, Start Fresh', 'again', () => go(save.fresh(), 'Then we begin again. Pleased to meet you.')), keep], 'Last chance to stop me.');
  }
  function undo() {
    page('Bring It Back?', [`Your progress from before *${day(save.kept.at)}* comes back.`, 'What you have now is kept instead, so you can swap again.'],
      [keep, yes('Yes, Bring It Back', 'back', () => go(save.unfresh(), 'Ah. Now I remember you.'))], 'I never throw anything away.');
  }
  function go(done, say) {
    if (!done) return page('That Did Not Work', ['There is no room for a copy, so nothing was changed.'], [{ label: 'Settings', on: () => back() }], 'My drawers are full.');
    control.use(null); tock.react('nod'); page('One Moment', ['The game is starting again.'], [], say); setTimeout(() => location.reload(), 1800); // not later(): leaving the headset would cancel that
  }
  return { ask, button: () => (save.writing ? [{ label: 'Start Fresh', icon: 'again', on: ask }] : []) };
}
