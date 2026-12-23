// Chess With Old Tock: the top of the hour. One clock speaks for the whole hall: the grandfather clock plays a short tune, then
// strikes the hour, once for one o'clock and twelve times for twelve. While it does, the music box waits, the lamps lift
// a little with every stroke, and Old Tock looks up. The cuckoo has the last word. The first stroke falls right on the hour.
// It is background: it follows the Clocks setting, goes quiet under Old Tock's voice, and never stops or covers a game. It
// doesn't start late (the page was asleep, or just opened), during a celebration, or in Chimes, where you listen for a tune.
//   const hour = createHour({ hall, tock, voice, sparks, party, still: () => true when it must not ring })
//   hour.begin()   you sat down      hour.update(dt)   every frame, before tock.update()      hour.stop()
// Test link: ?strike=10 sets every clock to just before ten when you start playing (daynight.js)
import { now, startClock } from './daynight.js';

const TUNE = [[587.3, 0], [440, 0.55], [493.9, 1.1], [370, 1.65], [392, 2.75], [493.9, 3.3], [440, 3.85], [293.7, 4.4]]; // our own: [note, seconds]
const INTRO = 6.4, GAP = 1.65, STROKE = 196, LATE = 0.6; // the tune starts INTRO seconds before the hour. GAP: from stroke to stroke. LATE: a sound this late is left out
const TALK = 0.4, ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }; // TALK: how loud it stays under his voice

export function createHour({ hall, tock, voice, sparks, party, still }) {
  let on = false, count = 0, top = 0, was = null, cues = [], rung = 0, glow = 0, bird = -1, out = null, nest = null;
  // seconds from the nearest hour (-3 = three seconds to go), and which hour that is
  function clock() { const d = now(), s = d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000, up = s > 1800; return { t: up ? s - 3600 : s, h: (d.getHours() + (up ? 1 : 0)) % 24 }; }

  function tone(k, f, len, vol, rise = 0.006, type = 'sine') { const { ctx, to } = k, o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + 0.01; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + rise); g.gain.exponentialRampToValueAtTime(0.0001, s + len); o.connect(g).connect(to); o.start(s); o.stop(s + len + 0.02); }
  const chime = (f) => { for (const [m, len, v] of [[1, 2.6, 0.38], [2, 1.5, 0.12], [2.99, 0.8, 0.05], [5.4, 0.2, 0.015]]) tone(out, f * m, len, v); };
  const strike = (v) => { for (const [m, len, a] of [[0.5, 3.6, 0.2], [1, 3.4, 0.42], [1.004, 3, 0.2], [1.5, 1.8, 0.1], [2, 2, 0.2], [2.99, 1, 0.09], [4.2, 0.4, 0.035]]) tone(out, STROKE * m, len, a * v * 0.85, 0.009); };
  const call = () => { for (const [f, wait] of [[784, 0], [622, 0.3]]) cues.push({ t: at + wait, fn: () => { tone(nest, f, 0.3, 0.42, 0.03, 'triangle'); tone(nest, f * 2, 0.24, 0.06, 0.03); } }); };
  function spot(p) { const s = hall.sound.spot(p); if (!s) return null; const g = s.ctx.createGain(); g.gain.value = voice.talking ? TALK : 1; g.connect(s.to); return { ctx: s.ctx, to: g, end: s.to }; }

  // is he free to look round? Not while he thinks, moves a piece or plays with his hands
  const free = () => !tock.pondering && !tock.both && !tock.offer && !tock.fist && !tock.arms.some(a => a.job);
  const face = hall.tall.clone(); let at = 0;
  function start(h) {
    out = spot(hall.tall); nest = spot(hall.cuckoo); if (!out || !nest) { out = nest = null; return; }
    on = true; count = h % 12 || 12; rung = 0; bird = -1; hall.sound.lull(0.06, 0.5); if (free()) tock.lookAt(hall.tall, 2.8);
    cues = TUNE.map(([f, t]) => ({ t: t - INTRO, fn: () => chime(f) }));
    for (let i = 0; i < count; i++) cues.push({ t: i * GAP, fn: () => { rung = i + 1; glow = 1; strike(Math.max(0.7, 1 - i * 0.05)); sparks.burst(face.copy(hall.tall).multiplyScalar(0.97).setY(hall.tall.y), 16, 0.4, { life: 1.6, g: 0.15, size: 0.035 }); if (!i && free()) tock.lookAt(hall.tall, 1.8); } });
    const last = (count - 1) * GAP; cues.push({ t: last + 2, fn: () => { bird = 0; call(); } }, { t: last + 4, fn: () => { if (free()) tock.react('nod'); } }); top = last + 6;
  }
  function stop() {
    if (!on) return; on = false; cues = []; hall.pop(0); hall.sound.lull(1, 1.5); const old = [out, nest]; out = nest = null;
    for (const k of old) k.to.gain.setTargetAtTime(0, k.ctx.currentTime, 0.15); setTimeout(() => { for (const k of old) { k.to.disconnect(); k.end.disconnect(); } }, 1500);
  }
  return {
    stop, get on() { return on; }, get count() { return count; }, get rung() { return rung; }, get glow() { return glow; }, // rung: strokes so far
    begin() { startClock(); was = null; },
    update(dt) {
      const { t, h } = clock(), gap = was == null ? 0 : t - was, quiet = still() || party.on; was = t; at = t;
      if (on && (quiet || gap < 0 || gap > 2)) stop(); // a gap: the page was asleep, or the clock was set
      if (!on && !quiet && gap > 0 && gap < 2 && t >= -INTRO && t - gap < -INTRO) start(h);
      if (on) {
        for (const c of cues.filter(c => c.t <= t)) { cues.splice(cues.indexOf(c), 1); if (t - c.t < LATE) c.fn(); }
        for (const k of [out, nest]) k.to.gain.setTargetAtTime(voice.talking ? TALK : 1, k.ctx.currentTime, 0.12);
        if (bird >= 0) { bird += dt; hall.pop(ease(bird * 5) * ease((1.3 - bird) * 4)); if (bird > 1.4) bird = -1; }
        if (t > top) stop();
      }
      if (glow > 0) { glow *= Math.exp(-dt * 1.9); if (glow < 0.01) glow = 0; hall.swell(ease(glow) * 0.7); }
    },
  };
}
