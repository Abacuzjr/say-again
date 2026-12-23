// One shoot day: the show, the people, every call, and what each person needs to know. No page in here, so it can be tested.
import { sayAgain } from '../src/index.js';
import { DAY, CREW } from '../src/day.js';

// ---- What gets saved: the show, the people and every call ----
const DEMO = { show: 'Motel Picture', day: '4 of 12', place: 'Motel, pool side', lunch: '1:00', wrap: '6:30', people: Object.entries(CREW).map(([name, role]) => ({ name, role })), log: [] };
// date is the midnight the day started from, so a shoot that runs past midnight keeps counting up.
const EMPTY = { date: 0, show: '', day: '', place: '', lunch: '', wrap: '', people: [], log: [] };
// Some private windows can't save, so keep a copy in memory. It works until the window is closed.
const kept = {};
// Real days are shared by every window. Whether you're looking at the demo is up to each window.
const mode = v => { try { if (v !== undefined) sessionStorage.setItem('say-again-demo-on', v); return JSON.parse(sessionStorage.getItem('say-again-demo-on')); } catch { return demo ?? null; } };
const read = (k, or) => { let v = null; try { v = localStorage.getItem(k); } catch { /* use the copy */ } return JSON.parse(v ?? kept[k] ?? 'null') ?? or; };
const write = (k, v) => { kept[k] = JSON.stringify(v); try { localStorage.setItem(k, kept[k]); } catch { /* kept above */ } };
const copy = v => JSON.parse(JSON.stringify(v));
export let demo, day;
export const load = () => { demo = mode() ?? read('say-again-demo-on', true); mode(demo); day = read(demo ? 'say-again-demo' : 'say-again-day', copy(demo ? DEMO : EMPTY)); };
export const save = () => { write(demo ? 'say-again-demo' : 'say-again-day', day); };

export const use = d => { save(); mode(demo = d); write('say-again-demo-on', d); load(); };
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
    // "Strike that" can put a finished job back.
    const was = s.status === 'done' ? -1 : done.findIndex(d => d.id === s.id);
    if (was >= 0) { done.splice(was, 1); continue; }
    if (s.status === 'new' || (s.status === 'changed' && s.kind === 'delay')) asked[s.id] = { by: speaker, min };
    if (s.status === 'done') done.push({ id: s.id, min, say: s.say, by: s.by, kind: s.kind });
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
const DEPTS = [[/hair|make ?up|\bmua\b/i, 'hair and makeup'], [/wardrobe|costume/i, 'wardrobe'], [/camera|\bac\b|\bdp\b|\bdit\b|focus|operator|photograph/i, 'camera'], [/grip/i, 'grip'], [/electric|gaffer|spark|lighting/i, 'electric'], [/sound|boom|mixer/i, 'sound'], [/prop|set dec|art dep/i, 'props'], [/location|crafty|craft serv|catering/i, 'locations'], [/transpo|driver|teamster/i, 'transpo']];
// The people who run the set see everything. A role we don't know only gets what's for the whole crew.
const RUNS = /\bads?\b|assistant director|\bdirector\b|producer|\bupm\b|production (?:manager|supervisor|coordinator)|script|\bstage manager\b/i;
export const view = role => /talent/i.test(role) && !/^talent$/i.test(role) ? 'talent' : /\bpas?\b|runner|production assistant/i.test(role) ? 'pa' : DEPTS.find(([r]) => r.test(role))?.[1] || (/^(?:cast|talent)\b|\bact(?:or|ress)\b/i.test(role) ? 'cast' : RUNS.test(role) ? 'ad' : 'other');
export const wait = s => now() - (asked[s.id]?.min ?? now());
export const over = s => s.kind === 'delay' && s.minutes ? wait(s) - s.minutes : 0;
const RIDE = /\b(?:van|car|ride|shuttle)\b/i;
/** What one person needs to deal with, most urgent first. */
export function jobs({ name, role }) {
  const v = view(role), open = radio.board().open.filter(s => !['alert', 'time'].includes(s.kind)), late = s => /^(delay|late|eta)$/.test(s.kind);
  const mine = s => s.by === name || (v === 'ad' ? true : v === 'cast' ? (s.who === name || s.who === 'first team') && (/^(?:move|find|mic)$/.test(s.kind) || RIDE.test(s.say)) : v === 'talent' ? s.departments.includes('talent') && !late(s) : v === 'pa' ? !s.departments.includes('talent') && !s.by : s.departments.includes(v) || s.departments.includes('all'));
  return open.filter(mine).sort((a, b) => (over(b) > 0) - (over(a) > 0) || !!a.by - !!b.by || wait(b) - wait(a));
}
/** The same job, said to the actor it's about. */
export const forActor = s => s.kind === 'mic' ? 'Get your mic on' : RIDE.test(s.say) && s.kind !== 'move' ? s.say.replace(/^(?:Get|Bring) .+? (an? .+)$/, 'They are getting you $1') : s.say.replace(/^(?:Find|Bring) .+? (?:and bring )?to (.+)$/, 'Go to $1').replace(/^Find .+$/, 'They are looking for you');

export function say(text, speaker, min) { if (!demo) day.date ||= midnight(); day.log.push({ text, speaker, min: min ?? now() }); save(); return sync(); }
export function undo() { const c = day.log.pop(); save(); sync(); return c; }

// ---- The people on the crew. Each needs a name, and so a screen, of their own ----
export const slug = s => { const x = s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, ''); return !x || ['the-day', 'set-up'].includes(x) ? x + '-' : x; };
export const taken = (name, but) => day.people.some(p => p.name !== but && slug(p.name) === slug(name));
export const remove = name => { day.people = day.people.filter(p => p.name !== name); save(); };
/** Change someone's name or role. A new name goes on what they already said, too. */
export function edit(name, key, to) {
  const p = day.people.find(x => x.name === name); if (!p) return;
  if (key === 'name') for (const c of day.log) if (c.speaker === name) c.speaker = to;
  p[key] = to; save(); sync();
}
