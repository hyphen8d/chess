// Chess With Old Tock: the words on the start screen. A first visit gets one button, Take Your Seat. With a game waiting, the big button goes
// straight back to it and the menu is the small one. Someone who has beaten a level or has a daily streak sees how far they are.
// Where VR works, Enter VR is the big button and the rest stays simple. The page itself, and its styles, are in index.html.
//   const front = createFront({ save, play, begin });   front.show()   again whenever the start screen comes back
import { iconSVG } from './icons.js';
import { LADDER, LEVELS } from './levels.js';

export function createFront({ save, play, begin }) {
  const $ = (id) => document.getElementById(id), back = $('btnBack'), screen = $('btnScreen'), sofar = $('sofar'), tag = document.querySelector('.front .tag');
  back.onclick = () => begin('screen', () => play.match.open());
  function show() {
    const M = play.match, flat = document.body.classList.contains('novr'), r = save.writing && flat ? M.savedRobot() : null, side = save.json('game', null)?.side === 'b' ? 1 : 0; // a test link never has a game waiting
    back.hidden = !r; if (r) { const s = document.createElement('small'); s.textContent = `${LEVELS[r].label}.${M.saved().length % 2 === side ? ' It is your move.' : ''}`; back.replaceChildren('Back To Your Game', s); }
    screen.textContent = r ? 'Or Go To The Menu' : flat ? 'Take Your Seat' : 'Play On Screen';
    const won = LADDER.filter(id => M.wins(id).won > 0).length, n = play.daily.streak, chips = save.writing ? [...(won ? [['cup', `${won} Of ${LADDER.length} Beaten`]] : []), ...(n ? [['calendar', play.daily.done ? `${n} Day Streak` : `Daily: Day ${n + 1}`]] : [])] : [];
    sofar.hidden = !chips.length; tag.hidden = !!chips.length || !!r;
    sofar.replaceChildren(...chips.map(([icon, words]) => { const e = document.createElement('span'), i = document.createElement('i'); i.className = 'ic'; i.innerHTML = iconSVG(icon); e.append(i, words); return e; }));
  }
  return { show };
}
