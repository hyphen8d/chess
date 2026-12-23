// Chess With Old Tock: he points out a button the first time it would help, once each, and never one you've already used.
//   const pointers = createPointers({ save, ui, voice, control, play, screen, fly, around, inVR, test })
//   pointers.update(dt)   each frame      pointers.pressed(b)   every button pressed on the card (ui.js onPress)      pointers.knows('hint')
// He waits until he has finished talking and nothing has happened for a while (`after`, in seconds). Someone who has finished games before this
// existed hears only the one about keeping a copy. Quiet on test links, except ?pointers=1, where he starts from nothing. Saved: chess:shown.
import { WORTH } from './coach.js';

const REST = 20, BOARD = ['lesson', 'game', 'ask']; // REST: seconds between two pointers. BOARD: play.js's views where he may help with a move
const FINE = matchMedia('(pointer: fine)').matches;

export function createPointers({ save, ui, voice, control, play, screen, fly, around, inVR, test = false }) {
  const live = test || save.writing, get = (k) => (test ? null : save.json(k)), finished = () => Object.values(save.json('wins') || {}).reduce((n, w) => n + (w?.won || 0) + (w?.lost || 0) + (w?.drawn || 0), 0);
  let S = get('shown'); if (!S) { S = {}; if (!test) { if (finished() || get('train')?.n) S = { move: 1, hint: 1, back: 1, around: 1 }; else if (['learn', 'game', 'quest', 'daily', 'run'].some(k => save.json(k))) S = { move: 1 }; } }
  let idle = 0, tick = 0, rest = 0, model = null, view = '', lit = null, glow = 0;
  const know = (id) => { if (S[id]) return; S = { ...S, [id]: 1 }; if (live) save.set('shown', S); };
  const coached = () => save.json('coach', true) !== false, yours = () => BOARD.includes(play.view) && !!control.game && !control.game.tap, button = (words) => [...document.querySelectorAll('#acts button')].find(b => b.textContent === words);
  function robbed() { // his last move took a piece (not a pawn) of yours, and it wasn't just his side of a trade
    const g = play.match.game, h = g?.history({ verbose: true }) || [], m = h.at(-1), was = h.at(-2); return !!m?.captured && m.color !== play.match.side && WORTH[m.captured] >= 3 && !(was?.captured && WORTH[was.captured] >= WORTH[m.captured]);
  }
  const POINTS = [ // in order: the first one that fits is said
    { id: 'move', after: 4, when: yours, say: () => (inVR() ? (control.hands.some(h => h.src?.hand) || !control.hands.some(h => h.src) ? '*Pinch* a piece, carry it over, and let go.' : '*Squeeze the grip* on a piece, carry it over, and let go.') : `*Drag* a piece, or ${FINE ? 'click' : 'tap'} it and then a square.`) },
    { id: 'back', after: 2, when: () => play.view === 'game' && coached() && yours() && ui.find('back') >= 0 && robbed(), say: () => (inVR() ? 'Did not see that one? The *blue button* on the clock rewinds it.' : 'Did not see that one? *Take Back* rewinds it, if you like.'), at: () => button('Take Back') },
    { id: 'hint', after: 25, when: () => coached() && yours() && ui.find('hint') >= 0, say: () => (inVR() ? 'Stuck? Push the *gold button* on the clock.' : 'Stuck? Press *Hint*. It is allowed.'), at: () => button('Hint') },
    { id: 'around', after: 8, when: () => !inVR() && !document.getElementById('btnAround').hidden && ((play.view === 'game' && yours() && !screen.big) || (play.view === 'menu' && finished() > 0)), say: () => 'There is a whole hall in here. Press *Look Around*.', at: () => document.getElementById('btnAround') },
    { id: 'copy', after: 5, when: () => !inVR() && play.view === 'menu' && finished() >= 3, say: () => 'Keep your progress safe. In Settings, open *My Progress*.', at: () => button('Settings') },
  ];
  const off = () => { lit?.classList.remove('ping'); lit = null; };
  control.onMove = () => know('move'); addEventListener('pointerdown', () => { idle = 0; }, true); addEventListener('keydown', () => { idle = 0; }, true);
  return {
    POINTS, know, knows: (id) => !!S[id], get idle() { return idle; },
    pressed(b) { idle = 0; if (/^(Hint|Which Piece\?|Show Me)$/.test(b?.label)) know('hint'); else if (b?.label === 'Take Back') know('back'); else if (b?.label === 'Save A Copy') know('copy'); },
    update(dt) {
      if (around.on) know('around'); if (lit && ((glow -= dt) <= 0 || !lit.isConnected)) off(); if (!live) return; rest = Math.max(0, rest - dt);
      if (voice.talking || fly.flying || around.on || control.held || control.selected || play.closer.on || play.party.on || play.shake.on || play.stories.on || ui.model !== model || play.view !== view) { model = ui.model; view = play.view; idle = 0; return; }
      idle += dt; if ((tick -= dt) > 0 || rest > 0) return; tick = 0.25;
      const p = POINTS.find(p => !S[p.id] && idle >= p.after && p.when()); if (!p) return;
      know(p.id); rest = REST; idle = 0; off(); ui.say(p.say()); lit = inVR() ? null : p.at?.() || null; if (lit) { glow = 7; lit.classList.add('ping'); }
    },
  };
}
