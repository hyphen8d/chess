// Chess With Old Tock: Start Fresh, on the My Progress page in Settings (copy.js). Takes all progress on this device back to zero, as if nobody had played, and can bring it back.
// save.js does the work and keeps up to three copies. The page then loads again, because half the game holds its progress in memory (in the headset
// that means going back in with Enter VR). Not offered on test links, which never save.
import { gist, when } from './copy.js';
const KEEP = 'Keep My Progress', time = (at) => new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export function createFresh({ ui, tock, save, control, back }) {
  const page = (title, body, buttons, say, tiles) => { ui.show({ kicker: 'MY PROGRESS', title, icon: 'again', body, buttons, tiles }); ui.say(say); };
  const keep = { label: KEEP, icon: 'check', kind: 'gold', on: () => back() };
  function ask() {
    page('Start Fresh?', ['Back to the very beginning: ranks, wins, trophies, streak, lessons, *everything*.', 'Your settings stay. Other devices are not changed.'],
      [keep, { label: 'Start Fresh', icon: 'again', on: sure }], 'As if we had never met?');
  }
  const yes = (label, icon, on) => { const from = performance.now(); return { label, icon, on: () => { if (performance.now() - from > 700) on(); } }; }; // deaf at first: wherever the buttons land, a double tap never says yes
  function sure() {
    page('Are You Sure?', ['*All* your progress on this device goes back to zero.', 'I keep it, in case you change your mind.'],
      [yes('Yes, Start Fresh', 'again', () => go(save.fresh(), 'Then we begin again. Pleased to meet you.')), keep], 'Last chance to stop me.');
  }
  function which() { // more than one was put aside: which one?
    const all = save.kept; if (all.length < 2) return undo(all[0]);
    page('Bring Which Back?', ['What you have now is kept too.'], [keep], 'I never throw anything good away.', all.map(k => ({ label: when(k.at), sub: `${time(k.at)}: ${gist(k.data).replaceAll('*', '')}`, icon: 'back', on: () => undo(k) })));
  }
  function undo(k) {
    page('Bring It Back?', [`Your progress from before *${when(k.at)}* comes back: ${gist(k.data)}.`, 'What you have now is kept instead, so you can swap again.'],
      [keep, yes('Yes, Bring It Back', 'back', () => go(save.unfresh(k.slot), 'Ah. Now I remember you.'))], 'I never throw anything good away.');
  }
  function go(done, say) {
    if (!done) return page('That Did Not Work', ['There may be no room for a copy, so nothing was changed.'], [{ label: 'Back', on: () => back() }], 'My drawers are full.');
    control.use(null); tock.react('nod'); page('One Moment', ['The game is starting again.'], [], say); setTimeout(() => location.reload(), 1800); // not later(): leaving the headset would cancel that
  }
  return { ask, go, button: () => (save.writing ? [{ label: 'Start Fresh', icon: 'again', on: ask }, ...(save.kept.length ? [{ label: 'Bring It Back', icon: 'back', on: which }] : [])] : []) };
}
