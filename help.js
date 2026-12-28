// Chess With Old Tock: How It Works, behind Help on the menu. Help with the app, not with chess (that's Lessons): six short pages of pictures and few words, no scrolling.
// The words follow the device: touch, mouse, or your hands in the headset. The secret games are never mentioned here.
//   const help = createHelp({ ...the parts play.js has..., home, places })   help.open()   help.page('moving')   help.button() for the menu
//   places: where the pages can take you: { play, train, quest, lessons, skills, stories, settings, progress }
import { APPLE, ALONE } from './copy.js';

const tip = (icon, label, text) => ({ icon, label, text }), COARSE = matchMedia('(pointer: coarse)').matches;
const mail = () => document.querySelector('.hello a'); // the address is written in one place, on the start screen

export function createHelp({ ui, tock, save, inVR, enter, menu, home, places }) {
  const SQUARES = tip('board', 'Squares that glow', 'That is where it can go.');
  const PAGES = [
    { id: 'moving', label: 'Moving', sub: 'Pick up, put down', icon: 'finger', title: 'Moving A Piece', say: 'Up, over, and down. That is all.',
      tips: () => (inVR() ? [tip('pinch', 'With bare hands', 'Pinch a piece, let go over a square.'), tip('finger', 'Too far away?', 'Point and pinch: piece, then square.'), tip('controller', 'With controllers', 'Hold the grip or trigger, then let go.'), tip('target', 'Pressing buttons', 'Push them, or point and pinch.'), SQUARES]
        : COARSE ? [tip('drag', 'With your finger', 'Drag a piece to a square.'), tip('finger', 'Or in two taps', 'Tap the piece, then the square.'), SQUARES, tip('back', 'Not allowed?', 'It goes back. Try another.')]
          : [tip('drag', 'With the mouse', 'Drag a piece to a square.'), tip('finger', 'Or in two clicks', 'Click the piece, then the square.'), SQUARES, tip('list', 'On a keyboard', 'H hint, Z back, V view, M menu.')]) },
    { id: 'game', label: 'In A Game', sub: 'Hint, Take Back', icon: 'hint', title: 'During A Game', say: 'Asking for a hint is allowed. I would.',
      tips: () => (inVR() ? [tip('hint', 'Stuck?', 'Push the gold button on the clock.'), tip('back', 'Changed your mind?', 'Push the blue button on the clock.'), tip('hush', 'No warnings, please?', 'Press Coach Off.'), tip('home', 'Time to go?', 'Press Menu. Your game waits.')]
        : [tip('hint', 'Stuck?', 'Hint shows a piece, then where.'), tip('back', 'Changed your mind?', 'Take Back undoes his move and yours.'), tip('tock', 'Want to see Old Tock?', 'Table View. Big Board goes back.'), tip('eye', 'Want to see the hall?', 'Look Around, in the corner.'), tip('home', 'Time to go?', 'Press Menu. Your game waits.')]) },
    { id: 'menu', label: 'The Menu', sub: 'What is what', icon: 'home', title: 'On The Menu', say: 'Press one, and off we go.',
      tiles: () => [['Play', 'A game with Old Tock', 'tock', places.play], ['Train', '10 minutes, he plans it', 'key', places.train], ['Challenges', 'Find the best move', 'target', places.quest], ['Lessons', 'Learn how chess works', 'book', places.lessons], ['My Skills', 'See what to practice', 'machine', places.skills],
        ['Stories', 'He tells them after games', 'fire', () => (places.stories() ? null : ui.say('Finish a game first. Then press *Hear A Story*.'))]].map(([label, sub, icon, on]) => ({ label, sub, icon, on })) },
    { id: 'settings', label: 'Settings', sub: 'Make it yours', icon: 'gear', title: 'Make It Yours', say: 'I like the marble. It keeps me cool.', go: ['Open Settings', 'gear', () => places.settings()],
      tips: () => [...(inVR() ? [tip('height', 'Table Height', 'Moves the table up or down.')] : []), tip('knight', 'Chess Set', 'Wood, marble, robot or hologram.'), tip('sunset', 'Time Of Day', 'Day, night, or the real time.'), tip('chat', 'Coach', 'He warns you before a big mistake.'), tip('music', 'Sounds', 'His voice, the clocks, the music.')] },
    { id: 'progress', label: 'Progress', sub: 'Keep it safe', icon: 'book', title: 'Your Progress', say: 'I write everything down.', go: ['My Progress', 'book', () => places.progress()], ready: () => save.writing,
      tips: () => [tip('check', 'Saved for you', 'After every move, on this device.'), ...(APPLE && !ALONE && !inVR() ? [tip('clock', 'Away for a week?', 'Safari may clear it. Keep a copy.')] : []), tip('book', 'In My Progress', 'Save A Copy makes a file to keep.'), tip('next', 'New device?', 'Load A Copy brings it all back.'), ...(inVR() ? [tip('eye', 'For both of these', 'Leave VR and press Play On Screen.')] : [])] },
    { id: 'trouble', label: 'Trouble', sub: 'If something is wrong', icon: 'wrench', title: 'Something Wrong?', say: 'Have you tried winding it?', go: ['Send An Email', 'chat', () => mail()?.click()], ready: () => !inVR() && !!mail(),
      tips: () => [...(inVR() ? [tip('target', 'Table in the wrong place?', 'Hold the Quest button.'), tip('height', 'Too high or too low?', 'Table Height, in Settings.')] : []), tip('music', 'No sound?', inVR() ? 'Turn it up, then check Sounds.' : COARSE ? 'Turn it up, and check silent mode.' : 'Turn it up, then check Sounds.'), tip('again', 'Stuck or strange?', inVR() ? 'Leave VR and load the page again.' : 'Load the page again. Your game is kept.'),
        ...(inVR() ? [] : [tip('book', 'Progress gone?', 'Load A Copy, in My Progress.')]), tip('chat', 'Still wrong?', `Write to ${mail()?.textContent || 'Matthew'}.`)] },
  ];
  function open(words = 'Ask away. I have most of the answers.') {
    enter('help'); home();
    ui.show({ kicker: 'HELP', title: 'How It Works', icon: 'help', tiles: PAGES.map(p => ({ label: p.label, sub: p.sub, icon: p.icon, on: () => page(p.id) })), buttons: [{ label: 'Menu', kind: 'gold', on: () => menu() }] }); ui.say(words);
  }
  function page(id) {
    const i = PAGES.findIndex(p => p.id === id); if (i < 0) return open(); const p = PAGES[i], next = PAGES[i + 1], go = p.go && (p.ready?.() ?? true) ? [{ label: p.go[0], icon: p.go[1], on: p.go[2] }] : [];
    enter('help'); home(); ui.show({ kicker: 'HOW IT WORKS', title: p.title, icon: p.icon, long: true, tips: p.tips?.(), tiles: p.tiles?.(), buttons: [...go, ...(next ? [{ label: 'Next', icon: 'next', kind: 'gold', on: () => page(next.id) }] : []), { label: 'All Help', icon: 'list', kind: next ? 'blue' : 'gold', on: () => open('') }] });
    ui.say(p.say); if (i % 2 === 0) tock.react('nod');
  }
  return { open, page, PAGES, button: () => ({ label: 'Help', icon: 'help', on: () => open() }) };
}
