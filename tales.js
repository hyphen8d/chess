// Chess With Old Tock: his twelve stories, in the order he tells them. The words are Matthew's to change: he read every line before it went in.
// How they are told is in stories.js. stories.jpg holds their pictures, four across, in this order (tools/storyshots.cjs makes it again).
//   title   on the brass plate and on the stories page
//   say     one bubble each, short enough to be said in under four seconds (LONGEST in voice.js)
//   there   [from, to] the thing he is talking about, in metres. On a screen the view drifts there and back; in the headset he only looks and points
//   lens    how wide that view is, in degrees      while: [first, last] the lines it is about, counted from 0. The others are between you and him
//   side    the hand he points with: 1 on your left, -1 on your right      pic: another view for its picture
//   pop: the line on which the cuckoo comes out      hush: the lines on which every clock in the hall falls silent
export const at = (deg, r, y) => { const a = deg * Math.PI / 180; return [Math.sin(a) * r, y, -Math.cos(a) * r]; }; // like the hall: 0 is behind Old Tock, 90 on your right
export const HIM = { there: [[0, 1.42, 0.86], [0, 1.08, -0.7]], lens: 46 }; // across the table, close enough to hear a secret

export const TALES = [
  { title: 'The Old Fellow On The Wall', there: [at(12.6, 4.9, 2.34), at(12.6, 6.8, 2.31)], lens: 37, while: [1, 3], side: -1, say: [
    'See the old fellow on the wall behind me? Old Old Tock.', 'He beat me four hundred times.', 'I beat him four hundred times, too.', 'In all those games, I never once saw him sit down.', 'Work that one out, and you are sharper than I am.'] },
  { title: 'The Cat', there: [[-2.744, 0.89, -1.041], [-4.552, 0.24, -1.455]], lens: 46, while: [1, 3], side: 1, say: [
    'The cat by the fire is not mine. She has never said whose she is.', 'She came in out of the rain one night and sat on my chessboard.', 'So we had a staring contest. I do not need to blink. I lost.', 'She has been champion ever since.', 'She did not come in alone, mind you. But that is another story.'] },
  { title: 'The Cuckoo', there: [at(-157, 4.9, 2.52), at(-157, 6.6, 2.22)], lens: 36, while: [1, 4], side: 1, pop: 4, say: [
    'The cuckoo and I had an argument once.', 'He shouted while I was thinking, and I dropped my queen.', 'I did not lose her. I dropped her. She rolled under the bookshelf.', 'So we made a deal. He only comes out for big news.', 'Now he pops out when somebody beats me. He enjoys it far too much.'] },
  { title: 'The King Over The Fire', there: [at(-80, 4.3, 2.4), at(-80, 6.3, 2.5)], lens: 42, while: [1, 3], side: 1, say: [
    'Everybody asks about the king over the fireplace.', 'They say he was a champion who never lost a game.', 'It is true. He never lost one.', 'He never played one, either.', 'I have lost hundreds. Guess which of us has better stories.'] },
  { title: 'The Quiet', there: [at(-164, 3.4, 2.4), at(-164, 6.8, 2.45)], lens: 40, while: [1, 2], side: 1, hush: [1, 4], say: [
    'Every clock in this hall is ticking. I like to check.', 'They stopped once. There was nobody left to wind them.', 'They went quiet one by one, until the only one ticking was me.', 'I was in the middle of a game. I reached for my knight.', 'And that is the last thing I remember for a very long time.'] },
  { title: 'The Hat By The Door', there: [at(174, 5.1, 1.95), at(172, 6.3, 1.88)], lens: 30, while: [0, 2], side: -1, say: [
    'Look behind you. There is a hat on the stand by the door.', 'A man ran in from a storm one night, with a wet cat under his arm.', '"Only until the rain stops," he said, and he hung up his hat.', 'Then he saw me. Covered in dust, with one hand in the air.', 'The rain stopped years ago. The hat is still here.'] },
  { title: 'Three Gears Left Over', there: [at(52.6, 4.6, 1.75), at(52.6, 6.6, 1.2)], lens: 44, while: [0, 3], side: -1, say: [
    'That workbench is where the man in the hat mended me.', 'He took me apart, down to the last screw. I was there for most of it.', 'It took him all winter. When he was done, three gears were left over.', 'He says they were spares.', 'I think I used to speak French.'] },
  { title: 'Four Hundred Games', there: [at(12.6, 4.9, 2.34), at(12.6, 6.8, 2.31)], lens: 37, while: [1, 2], side: -1, pic: { there: [at(12.6, 5.2, 2.38), at(12.6, 6.8, 2.38)], lens: 20 }, say: [
    'Did you work it out? Old Old Tock, and our four hundred games?', 'Look at his mustache. Now look at mine.', 'That is me, before I was mended.', 'I had nobody to play. So I moved, turned the board around, and moved again.', 'I won every game. I lost every game, too.'] },
  { title: 'The Man In The Top Hat', there: [at(-12.6, 4.9, 2.34), at(-12.6, 6.8, 2.31)], lens: 37, while: [1, 3], side: 1, say: [
    'When I woke up, I finished my move. Knight takes bishop.', 'The man in the top hat laughed, sat down, and moved a pawn.', 'He has never beaten me. He says he lets me win. He does not.', 'The plate under his picture says Dad. I asked him whose.', 'He only smiled, and set up the pieces again.'] },
  { title: 'The Light In The Window', there: [at(-112, 3.3, 1.7), at(-119, 5.6, 1.45)], lens: 46, while: [1, 3], side: 1, say: [
    'I have never looked through that telescope. I am bolted to this stool.', 'So the man in the hat looks for me, and tells me what he sees.', 'One night he said, "There is a window with the light still on."', '"Somebody is up past bedtime, thinking very hard."', 'I have wondered about that window ever since.'] },
  { title: 'The Door', there: [at(162, 2.6, 1.9), at(160, 6.84, 2.0)], lens: 50, while: [1, 3], side: -1, say: [
    'When the hall was mended, I asked the man who it was for.', '"Somebody who wants to learn," he said. "Keep an eye on the door."', 'So I did. I know that door very well now. It has eleven squeaks.', 'Then one day it squeaked, and somebody sat down right there.', 'This story has one more page. Beat me at my very best, and it is yours.'],
  earned: 'This story has one more page. You have earned it. Play me again, and it is yours.' }, // the last line for someone who has beaten Level 6 already
  { title: 'The Last Page', pic: { there: [[0, 1.42, 0.35], [0, 1.31, -0.7]], lens: 30 }, say: [
    'I promised you one more page. Here it is.', 'The man in the top hat told me a name to listen for. Colson.', 'Is that you?'],
  ask: [["That's Me", [
    'I thought so. Then he is your Dad, and that was your window.', 'He mended the clocks, and the hall, and me. All so you could sit there.', 'I played four hundred games alone. I was practicing for you.', 'And you beat me at my very best. I have never been so happy to lose.', 'Now. Set them up again. I want to know what happens next.']],
  ['Someone Else', [
    'Ah. Then Colson must have left the door open for you. Good.', 'The man in the hat hoped for that. A hall like this is no use empty.', 'I played four hundred games alone. I was practicing for you, too.', 'And you beat me at my very best. I have never been so happy to lose.', 'Now. Set them up again. I want to know what happens next.']]] },
];
