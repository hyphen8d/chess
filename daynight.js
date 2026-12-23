// Day or Night by the real clock. Auto follows the time where you are; Day and Night in Settings
// override it until you pick Auto again. Started as a copy of Blossom Pond's (pond/daynight.js in hyphen8d/xr).
// There is no location, so sunrise and sunset are a rough guess from the date: the days are
// longer in summer, summer time (DST) shifts the middle of the day, and the seasons flip south
// of the equator (spotted from which half of the year has summer time). Good to about an hour.
//
//   nightNow(date?)  -> true between dusk and dawn
//   isNight(pref)    -> pref 'auto' | 'day' | 'night'
//   ?hour=N (test flag) pretends the clock says N o'clock
//   now()            -> the time on every clock in the hall: the device's own, or the pretend one of ?strike=N (hour.js)

const Q = new URLSearchParams(location.search);

// ?strike=10 (test flag): every clock waits just before ten until you start playing, then runs on into the hour
const STRIKE = Q.has('strike') ? ((Math.round(+Q.get('strike')) || 0) % 24 + 24) % 24 : null, LEAD = 12; let begun = 0; // LEAD: seconds left before the hour
export function now() { if (STRIKE == null) return new Date(); const d = new Date(); d.setHours(STRIKE, 0, 0, 0); return new Date(+d - LEAD * 1000 + (begun ? Date.now() - begun : 0)); }
export function startClock() { begun = Math.floor(Date.now() / 1000) * 1000; } // on a whole second, so the hands stay in step with the ticks

export function sunTimes(d = new Date()) {
  const y = d.getFullYear(), jan = new Date(y, 0, 1).getTimezoneOffset(), jul = new Date(y, 6, 1).getTimezoneOffset();
  const south = jan < jul;                                   // summer time in January: southern hemisphere
  const dst = jan !== jul && d.getTimezoneOffset() < Math.max(jan, jul);
  const doy = (d - new Date(y, 0, 0)) / 864e5;
  const len = 12 + 2.8 * Math.sin(2 * Math.PI * (doy - 80) / 365) * (south ? -1 : 1); // hours of daylight, about 35 degrees from the equator
  const noon = 12.2 + (dst ? 1 : 0);
  return { rise: noon - len / 2, set: noon + len / 2 };
}
export function nightNow(d = now()) {
  const h = Q.has('hour') ? +Q.get('hour') : d.getHours() + d.getMinutes() / 60, s = sunTimes(d);
  return h < s.rise - 0.3 || h > s.set + 0.5;                // dusk and dawn still count as day
}
export const isNight = (pref) => (pref === 'night' ? true : pref === 'day' ? false : nightNow());
