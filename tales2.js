// Chess With Old Tock: Book Two, The Three Spare Gears. Twelve more stories, told in order once the first twelve (tales.js) are done. Each waits for a
// goal (booktwo.js), except the first. The words are Matthew's to change: he read every line before it went in. The fields are the ones in tales.js, and:
//   board: what stands on the chessboard while he tells it: 'start', or a position (FEN)      card: he is holding Mabel's postcard
//   q: the headset's card for the question he ends on: [the line on top, the headline]
import { at } from './tales.js';

// Mabel's game. Her queen (White) has just taken a pawn on g7 and wants the rook. Old Tock is Black, and the only good move is with the bishop, the fool:
// Be5, right in front of her queen. Whatever she does, he comes out well ahead (Stockfish: by more than six pawns; the next best move is about even).
// From a real game, Lichess puzzle 6u5MO (CC0), with the colors swapped.
export const MABEL = { fen: 'r3k2r/1p3pQp/pqnbp3/3p4/8/P1N1P2P/1PP2PP1/R3KB1R b KQkq - 0 1', last: ['g4', 'g7'], line: ['d6e5', 'g7e5', 'c6e5'] };

const THEN = ['I wrote, "Somebody sat down across from me one day, and kept coming back."', 'That word, "J\'adoube"? You say it when you only set a piece straight.', 'It means the game is not over. I am only taking care of this one.', 'Mabel said it to me. The man in the hat said it with a screwdriver.', 'So. Hold still. J\'adoube, my friend. Your move.'];

export const BOOK2 = [
  { title: 'Three Short', pic: { there: [[0, 1.02, 0.1], [0, 0.88, -0.7]], lens: 34 }, say: [
    'You asked what happens next. Last night, something did.', 'I was counting my gears to fall asleep. I came up three short.', 'The three left over when I was mended! I asked the man in the hat for them.', '"I put them somewhere safe," he said. That is how things get lost.', 'I am bolted to this stool, and you are not. Will you help me look?'] },
  { title: 'Under The Lamp', there: [at(52.6, 5.1, 1.55), at(53.4, 6.6, 1.0)], lens: 38, while: [0, 2], side: -1, say: [
    'The first gear was on the workbench. Right in the middle, under the lamp.', 'The man in the hat had looked everywhere else.', 'Two letters are scratched on it. E L. Extremely Lovable! It must be mine.', 'He clicked it in behind my clock, and I said the first thing in my head.', '"Bonjour." Oh dear.'] },
  { title: 'The Fool', board: 'start', there: [[0.3, 1.06, 0.06], [0.09, 0.87, -0.21]], lens: 34, while: [1, 3], side: -1, say: [
    'My French is back. Most of it. Some of it may be soup.', 'A pawn is a pion. A rook is a tour, which means tower. Very sensible.', 'But do you know what they call the bishop? Le fou. The fool!', 'He has stood beside my king all this time, and nobody told me.', 'Somebody taught me that word, and laughed. I remember only the laugh.'] },
  { title: 'The Cuckoo\'s Egg', there: [at(-157, 5.3, 2.42), at(-157, 6.6, 2.24)], lens: 34, while: [0, 3], side: 1, pop: 3, say: [
    'The cuckoo would not come out all week. Not even for big news.', 'So the man in the hat fetched the ladder, and looked in at his little door.', 'He was sitting on a gear. He thought it was an egg.', 'He would like you to know that he was being very patient.', 'Only one letter on this one. B. For Brilliant, I expect. Mine again.'] },
  { title: 'The Drawing', there: [at(-133.4, 5.2, 1.95), at(-133.4, 6.88, 1.93)], lens: 34, while: [1, 4], side: 1, say: [
    'The second gear brought back a smell. Pencil shavings, and burnt toast.', 'And a hand, drawing on blue paper. Look behind you, over the green bench.', 'I always thought that was a drawing of a clock.', 'It is not a clock. Those are my insides, up on a wall, for everyone to see.', 'And look how the circles wobble. No grown-up drew that.'] },
  { title: 'The First Try', there: [at(-80, 4.3, 2.4), at(-80, 6.3, 2.5)], lens: 34, while: [0, 2], side: 1, pic: { there: [at(-80, 4.6, 2.62), at(-80, 6.3, 2.68)], lens: 26 }, say: [
    'The king over the fire never lost a game, because he never played one.', 'Now I remember why. Nobody ever built him.', 'He is a first try. My builder painted him, to see how a robot should look.', 'Then came a second try. Less crown. More mustache.', 'All these years, I have been taking advice from a rough draft.'] },
  { title: 'Somewhere Safe', there: [at(-12.6, 5.4, 2.5), at(-12.6, 6.8, 2.56)], lens: 28, while: [2, 3], side: 1, say: [
    'One gear left. We looked in the globe, in the log basket, and under the cat.', 'The cat does not wish to talk about it.', 'Then I looked at the man in the hat. Look at his picture. See his hatband?', '"That is my gear," I said. "It goes so well with the ribbon," he said.', 'The letters are M A. So: E L, B, M A. Now try it with the last one first.'] },
  { title: 'Mabel', pic: { there: [[0, 1.42, 0.2], [0, 1.31, -0.7]], lens: 24 }, say: [
    'Mabel. Her name was Mabel. You found her!', 'She was eleven, and had nobody to play chess with. So she built somebody.', 'It took her all winter. In our first game I moved my bishop like a knight.', '"Le fou!" she said, and laughed until she fell off her chair.', 'I had lost that laugh for years. It was in a hatband.'] },
  { title: 'All The Clocks In The World', there: [at(-58, 4.1, 1.35), at(-65.5, 5.6, 0.92)], lens: 32, while: [1, 2], side: 1, say: [
    'Mabel grew up. People do. I have asked them not to.', 'She wanted to mend every clock in the world. Look at the size of it.', 'Before she left, she wound me up tight. It lasted four hundred games.', 'She set my mustache straight with one finger, and said, "J\'adoube."', 'I will tell you what that means. Not yet. I am still being brave.'] },
  { title: 'The Stuck Drawer', there: [at(-26, 4.7, 1.3), at(-27.4, 6.6, 0.75)], lens: 38, while: [0, 1], side: 1, say: [
    'That cabinet has twenty little drawers. Nineteen are full of screws.', 'The last one was stuck. The man in the hat had put something safe in it.', 'Postcards! From Mabel! They came under the door while I was stopped.', 'The first one had a chess move on it. The next one said, "Your move."', 'The one after that said, "No rush." It has been my turn for thirty years.'] },
  { title: 'My Side Of The Board', board: MABEL.fen, there: [[0.52, 1.36, -0.62], [0, 0.82, 0.0]], lens: 40, while: [0, 2], side: -1, say: [
    'She drew our last game on the card, so I could not pretend to forget it.', 'I have looked at it for nine nights. There is a good move in there.', 'You have always sat across from me. This once, come round to my side.', 'Find my move, and we will write it on a postcard together.', 'If Mabel asks, it was mostly me.'] },
  { title: 'The Postcard', card: true, pic: { there: [[0, 1.22, 0.25], [0, 1.1, -0.7]], lens: 38 }, q: ['THE POSTCARD', 'What Shall I Tell Her?'], say: [
    'It came under the door this morning. It has a clock on the stamp.', '"Dear Tock. Thirty years! I was starting to think you were thinking."', '"That is a very good move. It is not one of yours. Who helped you?"', 'What shall I tell her?'],
  ask: [['Tell Her It Was Me', ['Good. I already did. I am a terrible liar. My ears spin.', ...THEN]], ['Say It Was You', ['That is kind. But I already told her. I am a terrible liar. My ears spin.', ...THEN]]] },
];
