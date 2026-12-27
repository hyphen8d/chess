# Developing Chess With Old Tock

How the code is put together, how to run and check it, and the links for testing. New here? Start with the [README](../README.md).

**Jump to:** [Ground rules](#ground-rules) · [Test links](#test-links) · [Run it locally](#run-it-locally) · [Layout](#layout)

## Ground rules

- **No build step.** Plain static HTML and JavaScript modules. Edit a file and reload.
- **Three.js is vendored** in `lib/three/` (r187), so nothing loads from a CDN.
- **Hosting:** GitHub Pages at https://hyphen8d.github.io/chess/. Merging to `main` runs the Deploy to Pages action ([`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml)), which publishes the site.
- **Version:** lives in one place, [`version.js`](../version.js), and shows in the corner of the start screen.
- **Cache busting is automatic.** Never write `?v=` numbers by hand. On deploy, [`tools/stamp.cjs`](../tools/stamp.cjs) adds `?v=<commit>` to every script link and picture `src`, so browsers always load fresh, matching files.
- **Checks:** every pull request runs [`tools/smoke.cjs`](../tools/smoke.cjs) headless. It plays through the whole game, fails on errors, duplicate modules or lost saves, and keeps triangles and draw calls under a budget. Run it yourself with `node tools/smoke.cjs` (about 5 minutes). On GitHub it is shared out over four machines (`PARTS` in that file).
- **Saved progress** goes through [`save.js`](../save.js) only. It has a schema number and makes a backup before migrating.
- **Where it came from:** the game grew up in [hyphen8d/xr](https://github.com/hyphen8d/xr) and moved here in December 2026, with its history. "xr PR 200" in an older commit means pull request 200 there. The old address, `/xr/chess/`, forwards here.
- **For Claude threads:** see [`CLAUDE.md`](../CLAUDE.md).

## Test links

None of these save.

- [`?engine=1`](https://hyphen8d.github.io/chess/?engine=1) times the chess engine on this device
- [`?lesson=knight`](https://hyphen8d.github.io/chess/?lesson=knight) opens one lesson (rook, bishop, queen, knight, king, pawn, mate, special)
- [`?free=1`](https://hyphen8d.github.io/chess/?free=1) opens the Free Board (move both sides; not on the menu, kept for testing)
- [`?game=1`](https://hyphen8d.github.io/chess/?game=1) starts a new game against Old Tock on Level 1 ([`?game=2`](https://hyphen8d.github.io/chess/?game=2) to 6 for the other levels; every level is open on these links; add `&side=black` to play Black)
- [`?quest=pawn`](https://hyphen8d.github.io/chess/?quest=pawn) starts a set of challenges (pawn, knight, bishop, rook, queen, king, or place for Find My Rank)
- [`?daily=5`](https://hyphen8d.github.io/chess/?daily=5) opens the Daily Puzzle as if it were day 5 of a streak
- [`?run=1`](https://hyphen8d.github.io/chess/?run=1) opens Beat The Clock
- [`?train=1`](https://hyphen8d.github.io/chess/?train=1) opens a training
- [`?story=2`](https://hyphen8d.github.io/chess/?story=2) one of his stories (1 to 24, and 13 is the first of Book Two), [`?stories=5`](https://hyphen8d.github.io/chess/?stories=5) the stories page with that many told. On any test link the next story is always ready, so [`?win=1`](https://hyphen8d.github.io/chess/?win=1) shows **Hear A Story** after a game. [`?riddle=1`](https://hyphen8d.github.io/chess/?riddle=1) the riddle of the three gears, [`?mabel=1`](https://hyphen8d.github.io/chess/?mabel=1) Mabel's game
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
- [`?chimes=1`](https://hyphen8d.github.io/chess/?chimes=1) opens Chimes
- [`?recall=7`](https://hyphen8d.github.io/chess/?recall=7) starts a game with one of his lines about past games (1 to 44), with made-up numbers
- [`?help=1`](https://hyphen8d.github.io/chess/?help=1) opens How It Works (`?help=trouble` one page: moving, game, menu, settings, progress, trouble)
- [`?pointers=1`](https://hyphen8d.github.io/chess/?pointers=1) Old Tock points out buttons as if you had never played
- [`?jokes=22`](https://hyphen8d.github.io/chess/?jokes=22) brings out the joke machine, starting with that joke (its place in `jokebook.js`, from 1)
- [`?scarf=1`](https://hyphen8d.github.io/chess/?scarf=1) puts Old Tock's holiday scarf on, whatever the date (`?scarf=0` takes it off)
- [`?tree=1`](https://hyphen8d.github.io/chess/?tree=1) puts the Christmas tree in the hall, whatever the date (`?tree=0` takes it away)
- [`?lights=1`](https://hyphen8d.github.io/chess/?lights=1) hangs the holiday lights in the hall, whatever the date (`?lights=0` takes them down)

## Run it locally

```sh
python3 -m http.server
```

Then open http://localhost:8000/. The screen and touch versions work locally. VR needs https, so test it on the live address from the Quest.

## Layout

```
index.html        the start screen and About, the styles for them, the screen card and the speech bubble, and what the start screen says while the game loads or when it can't (window.loading)
front.js          the start screen's words: Take Your Seat, Back To Your Game, and how far you are
assets/tab-icon.svg  Old Tock's face for the browser tab: only his eyes, mustache and key (tab-icon.png is the same, for browsers that want one)
logo.svg          the start screen's logo: Old Tock's head over the game's name, the letters drawn as shapes
main.js           start, seat and recentre in VR, screen framing, loop, window.__chess
play.js           the menu, lesson steps, Free Board, promotion card, engine speed test
match.js          full games against Old Tock: the level card, his turn, take back, saving, wins
levels.js         Old Tock's six levels as data: what he says and how he thinks at each. The keys (tock, pip...) are what the saves use, so they stay
robots.js         on hold, not in the game: names, looks and words for other robots
brain.js          pickMove(): how Old Tock chooses from the engine's list, overlooking things the way people do (measured with tools/ladder/play.mjs, which plays the levels against each other)
review.js         game review: Old Tock winds the game back and shows your mistakes, the better moves and your best moves
notebook.js       what Old Tock remembers: how every skill is going, from puzzles and real games, and every finished game (up to 500)
remember.js       what he says about past games: the 44 lines (LINES), when each one is true, and how rarely he speaks (EVERY, RECENT)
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
chimes.js         Chimes: the five bells and their sound, the tune, his hands tapping it. BEAT sets how fast a tune is
jack.js           Blackjack: the felt, the gears, the flow of a hand
jackmind.js       its rules, and the advice for a hint
cards.js          the pack of cards, drawn on one picture and in one go. Any card game can use it
four.js           Four In A Row: the frame, the discs, the flow of a game
fourmind.js       its rules, and how Old Tock plays it. WOUND sets how hard he is after each win
closer.js         Look Closer: shrinks you onto the board and shows what each piece attacks
puzzles.js        the 2,407 challenge positions, made by tools/puzzles/ from the Lichess puzzle database (CC0)
lessons.js        the eight lessons as data, and lessonCheck(), which proves each one can be solved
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
flyby.js          the camera behind the start screen (VIEW, SWAY), then the glide into the seat
news.js           the What's New card on the start page, and its lines (NEWS): about ten short ones a version
news-voice.jpg    its picture for Beta 3
news-story.jpg    its picture for Beta 4
celebrate.js      what happens when you win: the order of the show, the falling king, the fist bump, and praise(), the true kind word after a loss
help.js           How It Works, behind Help on the menu: its six pages (PAGES), with words for touch, mouse and headset
pointers.js       the buttons Old Tock points out, once each: when (after how long, and what has to be true) and what he says (POINTS)
shake.js          the handshake when a game is over: your glove on a screen, your own hand in the headset. MEET is where the hands meet
sparks.js         gold sparks, fireworks and falling gears (two draw calls, only while they're in the air)
fanfare.js        the sounds of a win, each from its own place in the hall
trophies.js       a trophy for each level over the fireplace, and the engraving
boast.js          the "I Beat Old Tock!" picture: Save A Picture after a win and beside each trophy. Never a name on it
beat-him.jpg      his half of that picture, 806 x 796
clock.js          the chess clock on the table: Hint and Take Back buttons you can push
tray.js           captured pieces lined up beside the board
tock.js           Old Tock: model, clock and gears, moods, reactions, carry(), which moves a piece with his hand, and wear(), which repaints him into another robot (on hold, unused)
reactions.js      when Old Tock reacts: watching your hand, tension() for leaning in, drumming while he thinks, his lost queen. How it looks is in tock.js
stories.js        Old Tock's stories: when one is offered (EVERY), telling it on a screen and in the headset, and the stories page
tales.js          the words of all twelve, and where each one looks
tales2.js         Book Two: the words of twelve more stories, and the position in Mabel's game
booktwo.js        Book Two's goals (NEED has the numbers) and what counts toward them, the riddle and Mabel's game
postcard.js       Mabel's postcard: in his hands, and then in the hall
stories2.jpg      Book Two's pictures: node tools/storyshots.cjs 2
storyboard.js     the page of twelve pictures, and the plate under his bubble in the headset
stories.jpg       those pictures. tools/storyshots.cjs makes it again from the hall
poke.js           poking him between games: where each part is, what it does, its sound and his words (LINES). The swat and the wave are poses in tock.js
jokes.js          Old Tock's Dad Jokes, behind his nose (HONKS in poke.js): the joke machine, printing on paper, and his laugh
jokebook.js       the words of every joke. New ones go at the end, because saves remember a joke by its place
scarf.js          his holiday scarf: the knitting, how it follows his head and body, and LAST, the last day he wears it
tree.js           the Christmas tree: boughs, ornaments, lights and presents, where it stands (SPOT), and LAST, its last day. When it goes for good, lower BUDGET in tools/smoke.cjs again
lights.js         the holiday lights: the hooks, the cords and the bulbs, and LAST, their last day. When they go for good, lower BUDGET in tools/smoke.cjs again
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
engine.js         runs Stockfish in a worker: think(fen, { depth }), speedTest(). WAIT sets how long anyone waits for it: after that think() fails, stuck is true, and the caller goes on without it
sfx.js            WebAudio wood clicks, coins and chimes
save.js           the one door to saved chess progress (chess:learn, chess:quest, chess:daily, chess:run, chess:coach, chess:voice, chess:game, chess:side, chess:wins, chess:review, chess:trophies, chess:set, chess:table, chess:view, chess:intro, chess:secret, chess:checkers, chess:news, chess:shown, chess:jokes, chess:hall), and Start Fresh. A new key counts as progress there unless it is listed in SETTINGS
copy.js           My Progress in Settings: Save A Copy and Load A Copy. The file is a PNG with the progress in a part of its own (toCk), because the Quest's browser has trouble reading picked .json files
guard.js          says so when progress can't be saved, or when another window has saved since (chess:writer)
fresh.js          Start Fresh, in My Progress: asks twice, resets all progress on this device and keeps up to three copies (chess:kept, chess:kept2, chess:kept3) for Bring It Back
daynight.js       is it day or night, by the device's own clock and the time of year
version.js        the version shown on the start screen
LICENSE           all rights reserved, and the list of parts that keep their own licenses
assets/           Lilita One, the font of the headings and buttons, with its license; link-preview.jpg, the picture a shared link shows; home-icon.png, the iPad and iPhone Home Screen icon
lib/              three.js (MIT), chess.js (rules, BSD-2) and Stockfish 19 lite (engine, GPL-3.0), with licences; see lib/README.md
docs/             this page, the full guide, and the README's pictures (docs/images/). Not published with the game
CHANGELOG.md      what changed in every version, in full
tools/smoke.cjs   the check that runs on every pull request
tools/stamp.cjs   builds the site for GitHub Pages, with every script link stamped
tools/ladder/     plays the levels against each other, to measure how strong they are
tools/puzzles/    makes puzzles.js from the Lichess puzzle database
tools/hand/       packs the bare hand under the gloves into lib/hand.js
.github/workflows/the pull request check, and the deploy to GitHub Pages
```
