// One shoot day: the show, the people, every call, and what each person needs to know. No page in here, so it can be tested.
import { sayAgain } from '../src/index.js';
import { DAY, CREW } from '../src/day.js';

// ---- What gets saved: the show, the people and every call ----
const DEMO = { show: 'Motel Picture', day: '4 of 12', place: 'Motel, pool side', lunch: '1:00', wrap: '6:30', people: Object.entries(CREW).map(([name, role]) => ({ name, role })), log: [] };
// date is the midnight the day started from, so a shoot that runs past midnight keeps counting up.
const EMPTY = { date: 0, show: '', day: '', place: '', lunch: '', wrap: '', people: [], log: [] };
// Some private windows can't save, so keep a copy in memory. It works until the window is closed.
const kept = {};
const read = (k, or) => { let v = null; try { v = localStorage.getItem(k); } catch { /* use the copy */ } return JSON.parse(v ?? kept[k] ?? 'null') ?? or; };
const write = (k, v) => { kept[k] = JSON.stringify(v); try { localStorage.setItem(k, kept[k]); } catch { /* kept above */ } };
const copy = v => JSON.parse(JSON.stringify(v));
export let demo, day;
export const load = () => { demo = read('say-again-demo-on', true); day = read(demo ? 'say-again-demo' : 'say-again-day', copy(demo ? DEMO : EMPTY)); };
export const save = () => { write('say-again-demo-on', demo); write(demo ? 'say-again-demo' : 'say-again-day', day); };

export const use = d => { save(); write('say-again-demo-on', d); load(); };
export const restart = () => { if (demo) day = copy(DEMO); else { day.log = []; day.date = 0; } save(); };

// ---- Time, as minutes since the midnight the day started from ----
export const clock = m => `${Math.floor(m / 60 + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')}`;
const midnight = () => new Date(Date.now()).setHours(0, 0, 0, 0);
const real = () => Math.floor((Date.now() - (day.date || midnight())) / 60000);
export const DEMO_AT = (() => { let last = 0; return DAY.map(c => { const [h, m] = c.at.split(':').map(Number); let v = h % 12 * 60 + m; while (v < last) v += 720; return last = v; }); })();
export const now = () => demo ? day.log.at(-1)?.min ?? DEMO_AT[0] : real();
export const ago = m => m < 1 ? 'Now' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr ${m % 60 ? m % 60 + ' min' : ''}`.trim();

/** Nobody has said a thing in eight hours, so this is probably an old day. */
export const stale = () => !demo && day.log.length > 0 && now() - day.log.at(-1).min > 480;

// ---- Listening ----
export let radio, asked, since, done;
let heard, key, last;
function start() {
  const cast = day.people.filter(p => view(p.role) === 'cast').map(p => p.name);
  radio = sayAgain({ crew: day.people.map(p => p.name), cast }); asked = {}; since = {}; done = []; heard = 0; key = JSON.stringify([demo, day.people, day.lunch, day.wrap]);
  if (day.wrap) radio.hear(`Wrap is at ${day.wrap}`); if (day.lunch) radio.hear(`Lunch is at ${day.lunch}`);
}
function hear({ text, speaker, min }) {
  const r = radio.hear(text, { speaker, at: clock(min) });
  for (const s of r.strips) {
    if (s.status === 'new' || (s.status === 'changed' && s.kind === 'delay')) asked[s.id] = { by: speaker, min };
    if (s.status === 'done') done.push({ min, say: s.say, by: s.by, kind: s.kind });
  }
  for (const p of r.people) since[p.who] = min;
  return r;
}
/** Catch up with every call so far. Gives back what the last one did. */
export function sync() {
  let r; const id = c => c && `${c.min} ${c.speaker} ${c.text}`;
  // Start over if the crew changed, or if a call was taken back, even from another window.
  if (key !== JSON.stringify([demo, day.people, day.lunch, day.wrap]) || (heard && id(day.log[heard - 1]) !== last)) start();
  while (heard < day.log.length) r = hear(day.log[heard++]);
  last = id(day.log[heard - 1]); return r;
}

// ---- What each role needs to see ----
const DEPTS = [[/hair|make ?up/i, 'hair and makeup'], [/wardrobe|costume/i, 'wardrobe'], [/camera|\bac\b|\bdp\b/i, 'camera'], [/grip/i, 'grip'], [/electric|gaffer|spark|lighting/i, 'electric'], [/sound|boom/i, 'sound'], [/prop/i, 'props'], [/location/i, 'locations'], [/transpo|driver/i, 'transpo']];
export const view = role => /^cast\b|actor|^talent$/i.test(role) ? 'cast' : /talent/i.test(role) ? 'talent' : /\bpa\b|runner|production assistant/i.test(role) ? 'pa' : DEPTS.find(([r]) => r.test(role))?.[1] || 'ad';
export const wait = s => now() - (asked[s.id]?.min ?? now());
export const over = s => s.kind === 'delay' && s.minutes ? wait(s) - s.minutes : 0;
/** What one person needs to deal with, most urgent first. */
export function jobs({ name, role }) {
  const v = view(role), open = radio.board().open.filter(s => !['alert', 'time'].includes(s.kind)), late = s => /^(delay|late|eta)$/.test(s.kind);
  const mine = s => s.by === name || (v === 'ad' ? true : v === 'cast' ? !late(s) && new RegExp(`\\b(?:${name.replace(/\W/g, '\\$&')}|first team)\\b`, 'i').test(s.say) : v === 'talent' ? s.departments.includes('talent') && !late(s) : v === 'pa' ? !s.departments.includes('talent') && !s.by : s.departments.includes(v) || s.departments.includes('all'));
  return open.filter(mine).sort((a, b) => (over(b) > 0) - (over(a) > 0) || !!a.by - !!b.by || wait(b) - wait(a));
}
export const forActor = s => s.say.replace(/^(?:Find|Bring) .+? (?:and bring )?to (.+)$/, (_, p) => `Go to ${p}`).replace(/^Find .+$/, 'They are looking for you');

export function say(text, speaker, min) { if (!demo) day.date ||= midnight(); day.log.push({ text, speaker, min: min ?? now() }); save(); return sync(); }
export function undo() { const c = day.log.pop(); save(); sync(); return c; }
