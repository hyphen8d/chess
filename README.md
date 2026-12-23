# Chess With Old Tock

**Version: Beta 3**

Learn chess at a clockwork robot's table: a refresher on every piece, puzzles, and full games against him. Play it here:

**https://hyphen8d.github.io/chess/**

Everything runs in the browser, so there's nothing to install. It works on an iPad, a phone, a computer and a Meta Quest 3S. Made with love for Colson (and others) from his Dad.

## The game

You sit at a wooden table in a clock tower hall, with a glowing fireplace, bookshelves, trophies, a clockmaker's workbench, a telescope and a collection of clocks, from a cuckoo clock to one with chess pieces for numbers, that all show the right time. Across from you is **Old Tock**, a clockwork chess coach with a moustache. Gears turn behind the glass in his chest, under a real clock (it shows the right time). His eyelids, brows and moustache show his mood, he strokes his moustache when he thinks, and he picks up his own pieces by hand and carries them across the board.

The home menu has three big choices, **Play**, **Challenges** and **Lessons**, with **Settings** below.

- **Play.** A full game against Old Tock, as White or Black. He has six levels, and he gets smarter as you climb: **Level 1** (easy going), **Level 2** (grabs everything), **Level 3** (careful), **Level 4** (tough), **Level 5** (sharp) and **Level 6** (champion). Beat one to open the next. His last move stays lit, **Take Back** rewinds his move and yours, and the game waits for you if you leave (**Continue**). Stuck? **Hint** points out a good piece to move, then where. Your wins at each level are counted.
- **White or Black.** Pick **White**, **Black** or **Surprise Me** under the levels, and your choice is remembered. When you're Black the board turns round so your pieces are in front of you, and Old Tock moves first. After a game, one button plays the next one from the other side. The coach, hints, captured pieces and game review all follow your colour.
- **Mistakes like a person's.** On the easier levels he doesn't play random bad moves. He overlooks things the way people do: a bishop far across the board more easily than a pawn next door, a fork or a mate threat more easily than a plain capture. He doesn't always notice a free piece or a checkmate of his own, he likes natural moves (develop, castle, grab, give check), and on the first two levels he relaxes when he's ahead, so a lost game can still turn. Each level overlooks less.
- **Game review.** After a game, **Review Game** has Old Tock wind it back. He counts your best moves, slips and big mistakes, then shows the moments that mattered: each mistake on the board with the reason, **Show Better** for the stronger move, and your best moves too. He ends with one thing to remember next time. **Review Last Game** on the menu brings the last finished game back.
- **Fix your mistakes.** In the review, **Fix It** puts a mistake back on the board just before you made it, and you find the better move yourself. Any strong move counts, not only the engine's favourite. A weak one plays out what happens next, then you try again. Hints come in three steps. After the review, **Practice** gives you three puzzles of the kind you slipped on most: miss a fork and you get forks. They don't touch the challenge set you're in the middle of, and the ones you miss come back in Second Look.
- **On an iPad, phone or computer:** the **Big Board**. The camera moves up and closer so the squares are easy to tap, and one panel holds the robot's face (live), what he says, whose move it is and the captured pieces. The panel is on the right, or along the bottom when the device is upright. **Table View** goes back to the full view across from him, and your choice is remembered. New Game is in the menu and the coach is in Settings. With a keyboard: **H** hint, **Z** take back, **V** swaps the view, **M** or **Esc** opens the menu.
- **Look Around.** On an iPad, phone or computer, the button in the corner turns your head from your own seat: drag to look round the hall, pinch or scroll to get closer (the arrow keys work too), then **Back To The Table**. The game stays as it was. It isn't offered during Beat The Clock.
- **The chess clock.** In the headset, the clock beside the board has two real buttons: **Hint** (gold) and **Take Back** (blue). Push them with a finger, or point at them. They light up whenever they can be used, in games, challenges and lessons.
- **Captured pieces** line up beside the board: yours to the right, Old Tock's to the left. Their two trays stay on the table in every view.
- **Rank badges.** Six clockwork badges, Pawn to King. Earning a rank lights up its badge and adds a ribbon.
- **Old Tock talks.** His words appear one at a time while he mumbles in a gruff, gear-like voice, a sound for every syllable, and his jaw and head go with it. Questions rise at the end, warnings are lower and praise is brighter. Tap, or pinch in the headset, to see the rest at once. A line he has said before goes by quicker. **Robot Voice** in Settings turns the sound off.
- **Brass Workshop panels.** Every kind of message has its own shape, so you know what it is before you read it: Old Tock talks in a bubble next to his face, headlines are brass plates (steel when it's his turn or he wins, a green medal when you win), scores turn on clockwork number wheels, and tips are short lines with a picture. The headset's sign is made of the same parts. A game asks for them with `tone`, `counts`, `bank`, `match` and `tips` in `ui.show` (see `brass.js`).
- **Words worth noticing.** The number, square or piece that matters most lights up: gold on the dark cards, copper in Old Tock's pale speech bubble. In the code, put it between stars (`You have *35* brass gears.`) and `ui.js` does the rest, on a screen and in the headset. Keep it to about one a line.
- **Old Tock reacts.** His eyes follow the piece you pick up. He leans in over the board when the game gets tense (a check, a queen in danger, a pawn about to be promoted, or a close game with few pieces left), drums his fingers on the table while he thinks about his move, and slaps the table and grumbles when you take his queen. He only reacts to what anyone can see on the board, so his face never gives a good move away.
- **Beating him.** A hush falls, his king tips over and rolls, then every clock chimes, the cuckoo pops out, the fire leaps, gears and gold sparks rain down and Old Tock throws up his hands. The first win on a level goes on: he bows, hands you its trophy and shows you where it goes. In the headset he holds out a fist to bump with your own. It takes about ten seconds, and a tap or a pinch skips it. Later wins on the same level get a shorter one. Beating Level 6 adds fireworks over the glass roof. The headset's view is never moved. On a screen the camera turns to the fireplace and the sky, unless the device is set to reduce motion. If you lose, he tips his key and tells you something you did well.
- **Trophies.** One for each level, from a copper pawn to a golden king, lined up on the shelf over the fireplace (to your left at the table) with your winning move engraved on the base. **Trophies** under the levels brings one to the table so you can read it. Levels beaten before there were trophies count too.
- **The way in.** On an iPad, phone or computer the camera drifts slowly round the hall behind the start card, past the fire, the clocks and the glass roof. Press Play and it swoops down into your seat while Old Tock looks up at you. The full swoop takes about three seconds and plays once a day, then it's a short glide. Tap or press any key to skip it. Devices set to reduce motion keep a still view, and so does the headset.
- **What's New.** The version in the corner of the start card opens a short list of what there is to try, newest version first, older ones folded up. A dot shows when there's something you haven't seen. It isn't in the headset's hall.
- **A secret.** Tap, click or point at the wind-up key on top of Old Tock's head while the menu is open (on a phone held upright he isn't on the menu, so turn it sideways) and he brings out his secret games, for a break between trainings. The key is the only way in: they aren't on the chess menu. In all but the luck games he is wound one turn tighter each time you beat him and one looser each time he wins, so it stays close. The first two and Blackjack have a Hint, the first two a Take Back, and all three a Start Over that asks first.
  - **Four In A Row.** Drop discs into a walnut and brass frame and get four in a line before he does. He carries his own discs over by hand.
  - **Checkers.** On the chessboard, with ivory and copper discs. The usual rules: a jump has to be taken (the piece glows), one jump leads on to the next, and a disc that gets all the way across gets a gold crown and can go backward. Your game is kept if you leave. Pick Hologram as the chess set in Settings and the discs turn into light too, white against red, with crowns of gold light and sparks when one is taken.
  - **Blackjack.** Old Tock deals, you Hit or Stand, and the bets are brass gears, never money. Closest to 21 without going over wins. The jacks, queens and kings are a knight, a queen and a king. A Blackjack (21 with two cards) wins twice the bet, which makes the odds about even. Start with 50 gears; if they run out he gives you 50 more, so nobody is ever stuck. Your gears are kept. It is all luck and good choices, so he doesn't get harder here. The first time, he teaches it with one practice hand. How To Play brings the practice back.
  - **Cups.** He hides a brass gear under one of three cups and slides them about with both hands. Point to the right one and the next round is faster, with more moves and, from round 5, moves he takes back halfway. Each shuffle starts slow and builds up. His hands trade cups in the middle, so his arms never cross. One miss ends the run, and your best round is kept. The gear really stays under its cup, so sharp eyes can always follow it.
  - **Colors.** Match the card on the pile by its color or its number, and be first to run out. The cards are copper, teal, purple and gold, and each color has its own symbol. A Jam makes the other one miss a turn, Take Two gives him two more cards, and Any Color goes on anything. With one card left, ring the brass bell or take two. Old Tock forgets it sometimes: ring it for him and he takes two. On an iPad, tap a card to lift it and tap again to play it, or drag it; a mouse lifts the card it points at. In the headset your cards stand in a curved wooden stand: point and pinch, or push one. Nobody holds more than 15. The first time, he teaches it with a short practice game.
- **Settings.** Table height (in the headset), Old Tock's coaching, the chess set and the hall's time of day (Auto follows the device's clock, Day and Night stay put). The **Sounds** button opens a page with Old Tock's voice and the volume of the clocks and the music.
- **Coach.** In a full game, Old Tock stops you before a big mistake, tells you why ("Black's bishop can take your queen on g4", or White's when you play Black) and lets you **Take Back** or **Keep It**. He also points out good finds, like a fork. **Coach Off** (in Settings) keeps him quiet.
- **Train.** The gold button on the home menu: about ten minutes that Old Tock plans. A warm up (two puzzles that got away), three puzzles on the skill that needs it most, then a real game with one goal, like "Is My Queen Safe?", picked from the mistakes in your last games. The goal stays on the card and counts up. Ten of your moves, or the end of the game, finish the training, and you can keep playing. He ends with what you did best. **Pick Another Skill** swaps the middle part, and **Stop Here** stops at any time: the parts you finished stay finished for the rest of the day. Skipping a day costs nothing.
- **My Skills.** A clockwork machine that stands where the board does, with a gear for each of seven skills: free pieces, escaping check, safe pieces, forks, checkmates, pins and clever tricks. Shiny and fast means going well lately, rusty and still means slipping or not used for ten days, and one good practice cleans it. Up to five green lamps under a gear show everything ever solved, in puzzles and in real games, and never go out. The ten gold jewels along the front are finished trainings. Tap a gear (or touch it in the headset) to see how it's doing and practice it. Two empty pegs wait for later.
- **Challenges.** "What move should you make here?" Sets of eight positions in six ranks: **Pawn** (free pieces, getting out of check), **Knight** (bait or free, saving a piece), **Bishop** (checkmate in one), **Rook** (forks, pins, skewers), **Queen** (checkmate in two, removing a guard, discovered attacks) and **King** (no clue about the idea, like a real game). From Rook up, most questions take two moves: yours, Black's reply, and the one that wins the prize. A wrong move plays out what Black does next, then you try again. Hints come in three steps: a question, the piece, the square. Solve 6 of 8 on your own to earn the rank, and it's yours for good. The positions follow how well you're doing, and a set you leave waits for you.
- **Daily Puzzle.** One special position a day, the same one on every device, on a button on the home menu. Each day of the week has its own idea, and they get harder from Monday (checkmate in one) to Sunday (no clues). Solve it to add a day to your streak: hints and second tries still count. A new one arrives at midnight, and the chess tile on [Colson's VR Games](https://hyphen8d.github.io/xr/) shows if it's waiting and how long your streak is.
- **Find My Rank.** Twelve positions, one try each, harder when you get them right and easier when you don't. Then Old Tock suggests where to start. You can still pick any rank.
- **Second Look.** A question you missed (or needed a hint for) comes back the next day, then 3 and 7 days after you find it. Up to two turn up in a new set of their rank, and the **Second Look** button brings them all.
- **Beat The Clock.** Three minutes on the clock, and three misses end the run. Solve as many positions as you can and try to beat your best. They start easy and get harder with every one you solve, the same way each time, and new runs bring new positions. The clock only runs on your turn, never while Black moves or an answer is shown. The chess clock on the table shows the time, your score and your misses (on a screen they're in the panel). A miss shows you the right move, then comes back the next day in Second Look.
- **Look Closer.** Shrink until the king is as tall as a grown-up and stand on the board. Point at (or tap) any piece to stand behind it: red squares hold pieces it attacks, green ones it guards, gold ones are empty squares it watches. In challenges. On a screen, drag to look around.
- **Lessons.** Seven short lessons: Rook, Bishop, Queen, Knight, King, Pawn and Special Moves (castling, en passant, promotion). Most steps ask you to collect every coin with one piece, and tell you the fewest moves it can be done in. The rest ask for the right move in a real position, with a **Hint** button. Do them in any order and skip what you know.
- **Four chess sets:** Classic Wood, Marble, Robot and Hologram, each with its own board. Every kind of piece keeps its height and its hat in all four (ball, battlements, horse, slit, crown points, cross), so what you learn in one set works in the others. Hologram was Colson's idea: ice white against red, floating over brass projectors. A piece flickers when you pick it up and breaks into sparks when it's taken.
- **The hall.** Overhead is a glass roof open to the same sky as the windows: low sunbeams or moonlight fall across the floor. Every few minutes a shooting star crosses it at night. On the wall behind Old Tock hangs a portrait of **Old Old Tock**, the way he looked before he was rebuilt. On the other side of the window, over a low bookcase, hangs **Dad** in a top hat. It is Day or Night by the device's own clock, unless you pick one in Settings, and the light changes slowly if dusk falls while you play. Two background sounds, each with its own volume: the ticking clocks and a slow music box that never plays quite the same tune twice. The windows look out over a city that stays far away when you lean.
- **Legal squares glow** when you pick up a piece. A move that isn't allowed goes back to where it came from.

**On the Quest:** tap **Enter VR** and stay seated. Bare hands work best: pinch a piece with your thumb and pointer finger, then let go over a square. The gloves are purple leather with gold stitches, brass knuckles and a little gear, and they bend with your real fingers. With controllers, squeeze the grip or trigger instead, and the glove's fingers close. You can also point at a piece from further away. Point at the card and pinch (or pull the trigger) to press a button, or push it with your finger. Hold the Quest button to recentre if the table is in the wrong place. **Table Height** in Settings moves the table a little each time, and your height is remembered.

**On an iPad, iPhone or computer:** drag a piece, or tap it and then tap a square.

**Saved:** the fewest moves you used on each lesson step, your ranks and the challenge set you're on, the days you solved the Daily Puzzle, your best Beat The Clock run, your chess set, your table height, Robot Voice on or off, Big Board or Table View, the hall's time of day and volumes, the game you're in the middle of, your wins at each level, what is engraved on your trophies, the colour you like to play, the last finished game for review, and Old Tock's notebook: how every skill is going and every finished game, and your trainings (`save.js`). Test links never save progress.

## For developers

- **No build step.** Plain static HTML and JavaScript modules. Edit a file and reload.
- **Three.js is vendored** in `lib/three/` (r187), so nothing loads from a CDN.
- **Hosting:** GitHub Pages at https://hyphen8d.github.io/chess/. Merging to `main` runs the Deploy to Pages action ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)), which publishes the site.
- **Version:** lives in one place, [`version.js`](version.js), and shows in the corner of the start card.
- **Cache busting is automatic.** Never write `?v=` numbers by hand. On deploy, [`tools/stamp.cjs`](tools/stamp.cjs) adds `?v=<commit>` to every script link and picture `src`, so browsers always load fresh, matching files.
- **Checks:** every pull request runs [`tools/smoke.cjs`](tools/smoke.cjs) headless. It plays through the whole game, fails on errors, duplicate modules or lost saves, and keeps triangles and draw calls under a budget. Run it yourself with `node tools/smoke.cjs` (about 5 minutes). On GitHub it is shared out over four machines (`PARTS` in that file).
- **Saved progress** goes through [`save.js`](save.js) only. It has a schema number and makes a backup before migrating.
- **Where it came from:** the game grew up in [hyphen8d/xr](https://github.com/hyphen8d/xr) and moved here in December 2026, with its history. "xr PR 200" in an older commit means pull request 200 there. The old address, `/xr/chess/`, forwards here.
- **For Claude threads:** see [`CLAUDE.md`](CLAUDE.md).

### Test links

None of these save.

- [`?engine=1`](https://hyphen8d.github.io/chess/?engine=1) times the chess engine on this device
- [`?lesson=knight`](https://hyphen8d.github.io/chess/?lesson=knight) opens one lesson (rook, bishop, queen, knight, king, pawn, special)
- [`?free=1`](https://hyphen8d.github.io/chess/?free=1) opens the Free Board (move both sides; not on the menu, kept for testing)
- [`?game=1`](https://hyphen8d.github.io/chess/?game=1) starts a new game against Old Tock on Level 1 ([`?game=2`](https://hyphen8d.github.io/chess/?game=2) to 6 for the other levels; every level is open on these links; add `&side=black` to play Black)
- [`?quest=pawn`](https://hyphen8d.github.io/chess/?quest=pawn) starts a set of challenges (pawn, knight, bishop, rook, queen, king, or place for Find My Rank)
- [`?daily=5`](https://hyphen8d.github.io/chess/?daily=5) opens the Daily Puzzle as if it were day 5 of a streak
- [`?run=1`](https://hyphen8d.github.io/chess/?run=1) opens Beat The Clock
- [`?train=1`](https://hyphen8d.github.io/chess/?train=1) opens a training
- [`?skills=1`](https://hyphen8d.github.io/chess/?skills=1) opens the skill machine (`?skills=fork` one gear: free, escape, save, fork, mate, pin, trick)
- [`?time=night`](https://hyphen8d.github.io/chess/?time=night) sets the time of day in the hall (day, night, auto; add `&hour=21` to auto to pretend it's 9 PM); add `&sky=1` for a shooting star every few seconds at night
- [`?set=marble`](https://hyphen8d.github.io/chess/?set=marble) shows a chess set (wood, marble, robot, holo)
- [`?intro=1`](https://hyphen8d.github.io/chess/?intro=1) plays the full swoop into the seat every time
- [`?win=3`](https://hyphen8d.github.io/chess/?win=3) puts you one move from beating that level for the first time (1 to 6; play queen takes f7; add `&again=1` for the shorter celebration of a later win)
- [`?four=1`](https://hyphen8d.github.io/chess/?four=1) opens Four In A Row
- [`?checkers=1`](https://hyphen8d.github.io/chess/?checkers=1) opens Checkers
- [`?blackjack=1`](https://hyphen8d.github.io/chess/?blackjack=1) opens Blackjack
- [`?cups=1`](https://hyphen8d.github.io/chess/?cups=1) opens Cups
- [`?colors=1`](https://hyphen8d.github.io/chess/?colors=1) opens Colors

### Run it locally

```sh
python3 -m http.server
```

Then open http://localhost:8000/. The screen and touch versions work locally. VR needs https, so test it on the live address from the Quest.

### Layout

```
index.html        start card, screen card and speech bubble styles
logo.svg          the start screen's logo: Old Tock's head over the game's name, the letters drawn as shapes
main.js           start, seat and recentre in VR, screen framing, loop, window.__chess
play.js           the menu, lesson steps, Free Board, promotion card, engine speed test
match.js          full games against Old Tock: the level card, his turn, take back, saving, wins
levels.js         Old Tock's six levels as data: what he says and how he thinks at each. The keys (tock, pip...) are what the saves use, so they stay
robots.js         on hold, not in the game: names, looks and words for other robots
brain.js          pickMove(): how Old Tock chooses from the engine's list, overlooking things the way people do (measured with tools/ladder/play.mjs, which plays the levels against each other)
review.js         game review: Old Tock winds the game back and shows your mistakes, the better moves and your best moves
notebook.js       what Old Tock remembers: how every skill is going, from puzzles and real games, and every finished game (up to 500)
train.js          Train: picks the skill (SKILLS, needOf()) and the goal (GOALS, goalFor()), runs the three steps and keeps score(). PLAN sets how long each part is
skills.js         My Skills: which gear, what its card says, and how many lamps (LAMPS). stateOf() in train.js decides rusty or humming
machine.js        the skill machine itself: gears, name plates, lamps and jewels in six draw calls, and touching a gear
retry.js          fix your own mistakes in the review: the position again, hints, any strong move counts. lessonOf() names the idea behind a mistake, so the practice matches it
coach.js          judges your move with the engine and finds a plain reason: hanging pieces, forks, missed checkmates
quest.js          challenges: ranks, picking a set, hints, two-move questions, placement, misses that return, questCheck(). TUNE and RANKS set how hard it is
daily.js          the Daily Puzzle: which position belongs to which day (WEEK), and the streak
run.js            Beat The Clock: the timed run, its rising difficulty, best score, and the time on the chess clock. RULES sets how hard it is
secret.js         the hidden spot: the key on Old Tock's head
games.js          the secret games' own page, and what happens when the key is tapped. A new game gets a line in LIST
checkers.js       Checkers: the discs and crowns, the flow of a game
holodiscs.js      the discs and crowns of light, when Hologram is the piece set in Settings
checkersmind.js   its rules, and how Old Tock plays it
cups.js           Cups: the shuffling, by both his hands. PACE sets how hard each round is
colors.js         Colors: the table, the flow of a game, the practice game, and your card stand in the headset
colorsmind.js     its rules, and how Old Tock plays it. LEVELS sets how sharp he is and how often he forgets the bell
colorcards.js     how its cards look, and all of them in the room in one go
colorhand.js      your hand of cards on a screen: tap to lift, tap to play, drag, or hover with a mouse
jack.js           Blackjack: the felt, the gears, the flow of a hand
jackmind.js       its rules, and the advice for a hint
cards.js          the pack of cards, drawn on one picture and in one go. Any card game can use it
four.js           Four In A Row: the frame, the discs, the flow of a game
fourmind.js       its rules, and how Old Tock plays it. WOUND sets how hard he is after each win
closer.js         Look Closer: shrinks you onto the board and shows what each piece attacks
puzzles.js        the 2,407 challenge positions, made by tools/puzzles/ from the Lichess puzzle database (CC0)
lessons.js        the seven lessons as data, and lessonCheck(), which proves each one can be solved
board.js          the board: placing, moving and taking pieces, coins, glowing squares, shadows (no rules in here)
around.js         Look Around, on a screen: drag to look round the hall from your seat, pinch to get closer
screen.js         the view on an iPad, phone or computer: Big Board, Table View, the panel and the live face in it
control.js        picking up and placing: VR hands and pointer, mouse and touch; gloves and rumble
hands.js          your hands: one skinned glove each, following the 25 tracked finger joints or closing on a controller
glove.js          how the gloves look: purple leather, gold stitches, brass studs, gear and cuff; the pose with a controller
ui.js             the card (buttons, picture tiles, settings rows) and Old Tock's speech bubble: canvas signs in VR, HTML on a screen
brass.js          the panel's look, Brass Workshop: plates, number wheels, tips and buttons, on a screen and in the headset (its colors and sizes are in index.html)
tock-face.jpg     Old Tock's face beside his speech bubble
icons.js          every icon and the six rank badges, as paths drawn on canvas or as SVG
flyby.js          the way in on a screen: the slow drift round the hall behind the start card (TOUR), then the swoop into the seat
news.js           the What's New card on the start page, and its lines (NEWS): about ten short ones a version
news-voice.jpg    its picture for Beta 3
celebrate.js      what happens when you win: the order of the show, the falling king, the fist bump, and praise(), the true kind word after a loss
sparks.js         gold sparks, fireworks and falling gears (two draw calls, only while they're in the air)
fanfare.js        the sounds of a win, each from its own place in the hall
trophies.js       a trophy for each level over the fireplace, and the engraving
clock.js          the chess clock on the table: Hint and Take Back buttons you can push
tray.js           captured pieces lined up beside the board
tock.js           Old Tock: model, clock and gears, moods, reactions, carry(), which moves a piece with his hand, and wear(), which repaints him into another robot (on hold, unused)
reactions.js      when Old Tock reacts: watching your hand, tension() for leaning in, drumming while he thinks, his lost queen. How it looks is in tock.js
voice.js          how Old Tock talks: plan() times his words and syllables, mumble() makes the sound
rig.js            robot bones and telescoping arms with jointed hands: a whole robot in one draw call
pieces.js         the four chess sets (SETS), createFlock(), which draws every piece in the scene with one draw call per kind, and coins
holo.js           the Hologram set: its shapes, the glowing material, the pick-up flicker and the sparks
finish.js         one material for wood, marble, metal and lamps, and the pictures it uses
carve.js          shaping tools: turned and carved solids, gears, tapered tubes
hall.js           puts the hall together and runs it: lights, fire, dust, time of day, saved choices (window.__chess.hall)
room.js           the bare hall (floor, walls, roof, window frames, painted lamplight) and the table
furnish.js        what stands in the hall: shelves, fireplace, armchairs, trophies, clocks, lanterns, rugs, pictures
curios.js         the rest of what stands there: the clock collection, workbench, drawer cabinet, sofa, telescope, reading table, globe, curtains, and the painted band under the roof
mood.js           soft shadows under the furniture, the glow of the fire and lamps on the floor (one draw call), and the wood grain
cat.js            the ginger cat asleep by the fire: it breathes and twitches an ear. Its stripes and fur are painted in the shader
plants.js         the plants: a palm, a fern, a snake plant, ivy on two bookcases, small pots on a window sill. All the leaves are one draw call
globe.js          the map on the globe: real coastlines, thinned out from Natural Earth (public domain)
old-tock.jpg      the painting of the first Old Tock
dad.jpg           the painting of Dad in a top hat
outside.js        the view from the windows (one shader): sky, clouds, city lights; day and night
skylight.js       light through the glass roof, shooting stars
ambience.js       clock ticks and the music box
kit.js            shape and texture helpers, bake() merges a model into a few draw calls
engine.js         runs Stockfish in a worker: think(fen, { depth }), speedTest()
sfx.js            WebAudio wood clicks, coins and chimes
save.js           the one door to saved chess progress (chess:learn, chess:quest, chess:daily, chess:run, chess:coach, chess:voice, chess:game, chess:side, chess:wins, chess:review, chess:trophies, chess:set, chess:table, chess:view, chess:intro, chess:secret, chess:checkers, chess:news, chess:hall)
daynight.js       is it day or night, by the device's own clock and the time of year
version.js        the version shown on the start card
assets/           Lilita One, the font of the headings and buttons
lib/              three.js (MIT), chess.js (rules, BSD-2) and Stockfish 19 lite (engine, GPL-3.0), with licences; see lib/README.md
tools/smoke.cjs   the check that runs on every pull request
tools/stamp.cjs   builds the site for GitHub Pages, with every script link stamped
tools/ladder/     plays the levels against each other, to measure how strong they are
tools/puzzles/    makes puzzles.js from the Lichess puzzle database
tools/hand/       packs the bare hand under the gloves into lib/hand.js
.github/workflows/the pull request check, and the deploy to GitHub Pages
```

## Release history

From Beta 2 on, its notes are sorted into **New**, **Better** and **Fixed**. Every change goes here in full, under the version being built. The What's New card ([`news.js`](news.js)) shows only the short version: about ten things to try.

**Beta 3** (December 2026): Old Tock comes to life, trains you, and has a hall worth exploring.

**New**

- **Train:** a gold button for about ten minutes that Old Tock plans: a warm up, three puzzles on the skill that needs it most, and a game with one goal.
- **My Skills:** a clockwork machine with a gear for each of seven chess skills. The better it's going, the faster the gear spins. Old Tock remembers how every skill is going, and every finished game.
- **Six levels of Old Tock** instead of six robots. Beat one to open the next. Earlier wins still count.
- **Old Tock talks,** a word at a time, in a gruff clockwork voice.
- **Old Tock reacts:** he watches the piece you pick up, leans in when it gets tense, drums his fingers, and grumbles when you take his queen.
- **Beating him is a celebration,** with a fist bump in the headset, and fireworks for Level 6.
- **Six trophies** over the fireplace, one for each level, with your winning move engraved.
- **Hologram chess set,** Colson's idea: ice white against red, with sparks when a piece is taken.
- **Purple leather gloves** in the headset, with gold stitches, brass knuckles and a gear on the back.
- **Look Around** on an iPad, phone or computer: see the hall from your own seat.
- **The way in:** on a screen, the camera drifts round the hall behind the start card, then swoops into your seat.
- **Five secret games** behind the key on Old Tock's head: Four In A Row, Checkers, Blackjack, Cups and Colors. Checkers turns to light with the Hologram set, and most of the games have a Start Over.
- **In the hall:** a cat asleep by the fire, a clock collection, and Dad's portrait in a top hat.
- **What's New:** this list's short version, behind the version on the start card.

**Better**

- **Brass Workshop panels:** each kind of message has its own shape, with brass plates for headlines and clockwork number wheels for scores, on a screen and in the headset.
- **Day and Night** follow the device's own clock, or stay as you set them. Rainy Evening is gone.
- **A calmer skill machine:** the four small gears are gone, so your own gears have more room to spin.
- **A simpler menu:** Free Board is gone, and finishing the last lesson takes you to a game with Old Tock.
- **Kinder when you lose:** Old Tock tips his key and tells you something you did well.
- **Sounds have their own page,** so Settings is shorter, with bigger buttons in the headset.
- **More to see in the hall:** a clockmaker's workbench, a telescope, a sofa, curtains, a globe of the real world, and plants.
- **A cosier hall:** firelight and lamplight on the floor, shadows under the furniture, and real wood grain.
- **The number, square or piece that matters** lights up in color.
- **A new logo** with Old Tock's face, and a gold heart for Colson under it.
- **No fire sound** any more. The fire still glows.

**Fixed**

- Old Tock no longer floats: he has a stool.
- Beating Level 6 no longer stops the next game from opening.
- The pillars reach the roof, and each one carries a beam.
- The trays for captured pieces stay on the table in every view.

**Beta 2** (December 2026): more ways to play and practise, and a much bigger board on an iPad.

**New**

- **A new name:** Chess Quest is now **Chess With Old Tock**. Same address, and everything you've earned is still there. (Comments in the code still say Chess Quest.)
- **Play as Black**, White or Surprise Me. The board turns round and the robot moves first.
- **Fix It** in the game review: find the better move for your own mistakes. Then **Practice**: three puzzles of the kind you slipped on most.
- **Beat The Clock:** a three-minute puzzle run with a best score to beat.
- **Daily Puzzle:** one special position a day, with a streak.
- **Keyboard shortcuts** on a computer: H for a hint, Z to take back, V to change the view, M or Esc for the menu.
- **The sky over the hall:** shooting stars at night and distant thunder on rainy evenings.

**Better**

- **Big Board** on an iPad, phone or computer: the board is about 80% wider on an iPad, and one panel holds the robot's face, his words, the captured pieces and the buttons. **Table View** brings back the full view.
- **Light through the glass roof** falls across the floor and changes with the time of day.
- **The review keeps a missed free piece secret** until you've had a go at finding it.

**Fixed**

- On a screen, Hint and Take Back no longer show up twice.
- Big menus no longer cover part of the board when an iPad is held upright.
- Without a headset, the start page puts Play first instead of a greyed-out Enter VR.

**Beta 1** (December 2026): the first full version.

- **Play:** full games against six robots, each harder to beat than the last (Old Tock, Pip, Dot, Rivet, Vane, Zenith), with mistakes like a person's. Hint, Take Back, and a game that waits for you.
- **Coach:** Old Tock warns you before a big mistake and says why, and points out good finds.
- **Game review:** the moments that mattered in your last game, with the stronger move and one tip.
- **Challenges:** 2,407 positions in six ranks, Pawn to King, with three-step hints. Find My Rank picks where to start, and Second Look brings missed questions back on later days.
- **Lessons:** seven short ones, from Rook to Special Moves.
- **Look Closer:** shrink, stand behind any piece and see what it attacks.
- **Free Board:** move both sides by the real rules.
- **Hands:** bare hands with gloves that follow your fingers, controllers, touch or mouse. Table Height moves the table to suit you.
- **The place:** a clock tower hall with a glass roof, three times of day, and background sounds with their own volumes.
- **The table:** three chess sets, captured pieces beside the board, and a chess clock with real Hint and Take Back buttons.
- **Saved progress:** lessons, ranks, wins, your current game and your settings.
