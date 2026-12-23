# Libraries used by Chess With Old Tock

| Files | What | Version | Licence |
| --- | --- | --- | --- |
| `chess.js` | [chess.js](https://github.com/jhlywa/chess.js), the rules of chess | 1.4.0 | BSD-2-Clause (`chess.LICENSE.txt`) |
| `stockfish/` | [Stockfish.js](https://github.com/nmrugg/stockfish.js), the chess engine (lite, single-threaded build) | 19.0.2 | GPL-3.0 (`stockfish/Copying.txt`) |
| `three/` | [three.js](https://github.com/mrdoob/three.js), the 3D drawing | r187 | MIT (`three/LICENSE`) |
| `hand.js` | The bare hand under the gloves: `generic-hand` from [@webxr-input-profiles/assets](https://github.com/immersive-web/webxr-input-profiles), smoothed and packed by `tools/hand/pack.cjs` | 1.0.20 | MIT (`hand.LICENSE.txt`) |
| `../assets/lilita-one.woff2` | [Lilita One](https://github.com/google/fonts/tree/main/ofl/lilitaone), the lettering: the whole font, packed as woff2 | | SIL Open Font License 1.1 (`../assets/lilita-one.OFL.txt`) |

chess.js and Stockfish are unmodified copies from npm (only chess.js's source map comment was removed). The source
code of this exact Stockfish build is at https://github.com/nmrugg/stockfish.js/tree/v19.0.2 (made from https://github.com/official-stockfish/Stockfish). It runs on its own in a
Web Worker and the game talks to it only with text messages (UCI), through `../engine.js`.
