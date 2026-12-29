// One shoot day: the show, the people, every call, and what each person needs to know. No page in here, so it can be tested.
import { sayAgain } from '../src/index.js';
import { DAY, CREW } from '../src/day.js';
import { esc, nameKey } from '../src/shared.js';

// ---- What gets saved: the show, the people and every call ----
const DEMO = { show: 'Motel Picture', day: '4 of 12', place: 'Motel, pool side', lunch: '1:00', wrap: '6:30', people: Object.entries(CREW).map(([name, role]) => ({ name, role })), log: [] };
// date is the midnight the day started from, so a shoot that runs past midnight keeps counting up.
const EMPTY = { date: 0, show: '', day: '', place: '', lunch: '', wrap: '', people: [], log: [] };
// Some private windows can't save, so keep a copy in memory. It works until the window is closed.
const kept = {}, unsaved = new Set();
// Real days are shared by every window. Whether you're looking at the demo is up to each window.
const mode = v => { try { if (v !== undefined) sessionStorage.setItem('say-again-demo-on', v); return JSON.parse(sessionStorage.getItem('say-again-demo-on')); } catch { return demo ?? null; } };
/** True when this computer has no room left. The day then lives in this window only. */
export let full = false;
const read = (k, or) => { let v = null; try { if (!unsaved.has(k)) v = localStorage.getItem(k); } catch { /* use the copy */ } return JSON.parse(v ?? kept[k] ?? 'null') ?? or; };
const write = (k, v) => { kept[k] = JSON.stringify(v); try { localStorage.setItem(k, kept[k]); unsaved.delete(k); } catch { unsaved.add(k); } full = unsaved.size > 0; };
const copy = v => JSON.parse(JSON.stringify(v));
export let demo, day;
export const load = () => { demo = mode() ?? read('say-again-demo-on', true); mode(demo); day = read(demo ? 'say-again-demo' : 'say-again-day', copy(demo ? DEMO : EMPTY)); rejoin(); };
// Two windows can save in the same instant, and the last one wins. So each window remembers what it added lately, and puts it back if it went missing.
const added = [], WHILE = 60000;
function rejoin() {
  if (demo) return; const have = new Set(day.log.map(c => c.id)), gone = new Set(day.gone); let lost = 0;
  for (const a of added) if (Date.now() - a.when < WHILE && a.run === (day.run || 0) && !have.has(a.call.id) && !gone.has(a.call.id)) { const i = day.log.findLastIndex(c => c.min <= a.call.min); day.log.splice(i + 1, 0, a.call); lost++; }
  if (lost) save();
}
export const save = () => { write(demo ? 'say-again-demo' : 'say-again-day', day); };

export const use = d => { save(); mode(demo = d); write('say-again-demo-on', d); load(); };
export const restart = () => { if (demo) day = copy(DEMO); else { day.log = []; day.date = 0; day.gone = []; day.run = (day.run || 0) + 1; } save(); };

// ---- Time, as minutes since the midnight the day started from ----
// A real day asks the calendar, so it's right on the night the clocks change too.
export const clock = m => { if (!demo) { const d = new Date((day.date || midnight()) + m * 60000); m = d.getHours() * 60 + d.getMinutes(); } return `${Math.floor(m / 60 + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')}`; };
const midnight = () => new Date(Date.now()).setHours(0, 0, 0, 0);
const real = () => Math.floor((Date.now() - (day.date || midnight())) / 60000);
export const DEMO_AT = (() => { let last = 0; return DAY.map(c => { const [h, m] = c.at.split(':').map(Number); let v = h % 12 * 60 + m; while (v < last) v += 720; return last = v; }); })();
export const now = () => demo ? day.log.at(-1)?.min ?? DEMO_AT[0] : real();
export const ago = m => m < 1 ? 'Now' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr ${m % 60 ? m % 60 + ' min' : ''}`.trim();

/** Nobody has said a thing in eight hours, so this is probably an old day. */
export const stale = () => !demo && day.log.length > 0 && now() - day.log.at(-1).min > 480;

/** The person on the crew a call means, however it was typed: "nora" is Nora and "AJ" is A.J. */
export const named = n => day.people.find(p => nameKey(p.name) === nameKey(n || ''))?.name ?? n;

// ---- Listening ----
export let radio, asked, since, done;
let heard, key, last;
function start() {
  const cast = day.people.filter(p => view(p.role) === 'cast').map(p => p.name);
  radio = sayAgain({ crew: day.people.map(p => p.name), cast }); asked = {}; since = {}; done = []; heard = 0; key = JSON.stringify([demo, day.people, day.lunch, day.wrap]);
  if (day.wrap) radio.hear(`Wrap is at ${day.wrap}`, { plan: true }); if (day.lunch) radio.hear(`Lunch is at ${day.lunch}`, { plan: true });
}
const BACK = /\b(?:strike|scratch) that\b|\bnever ?mind\b|\bdisregard\b/i;
function hear({ text, as, speaker, min }) {
  const r = radio.hear(as || text, { speaker, at: clock(min) });
  for (const s of r.strips) {
    // "Strike that" can put a finished job back.
    const was = s.status === 'done' ? -1 : done.findIndex(d => d.id === s.id);
    if (was >= 0) { done.splice(was, 1); continue; }
    const old = asked[s.id], due = s.minutes ? min + s.minutes : null;
    if (old?.before && BACK.test(text)) asked[s.id] = old.before;
    else if (s.status === 'new' || (s.kind === 'alert' && s.status === 'changed')) asked[s.id] = { by: speaker, min, minutes: s.minutes, due };
    // Somebody else passing it along doesn't start the time over.
    else if (s.status === 'changed' && s.kind === 'delay') { if (!old || old.minutes !== s.minutes || old.by === speaker || min > old.due) asked[s.id] = { by: speaker, min, minutes: s.minutes, due, before: old }; }
    else if (s.status === 'changed' && old && old.minutes !== s.minutes) asked[s.id] = { ...old, minutes: s.minutes, due, before: old };
    if (s.status === 'done') done.push({ id: s.id, min, say: plain(s.say), by: s.by, kind: s.kind });
  }
  for (const p of r.people) since[named(p.who)] = min;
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
const kind = role => /talent/i.test(role) && !/^talent$/i.test(role) ? 'talent' : /\bpas?\b|runner|production assistant/i.test(role) ? 'pa' : DEPTS.find(([r]) => r.test(role))?.[1] || (/^(?:cast|talent)\b|\bact(?:or|ress)\b/i.test(role) ? 'cast' : RUNS.test(role) ? 'ad' : 'other');
// "1st A.D." is a 1st AD.
export const view = role => kind(role.replace(/\./g, ''));
export const wait = s => now() - (asked[s.id]?.min ?? now());
// "Arrives in 5 minutes" already says when. "Bring Nora to hair" doesn't.
const timed = s => s.minutes && asked[s.id]?.due && (s.kind === 'delay' || !/\d minute/.test(s.say));
/** Minutes past when it was due, or less than 0 if there's still time. */
export const over = s => timed(s) ? now() - asked[s.id].due : 0;
export const due = s => timed(s) && s.kind !== 'delay' ? ` by ${clock(asked[s.id].due)}` : '';
const RIDE = /\b(?:van|car|ride|shuttle)\b/i;
/** What one person needs to deal with, most urgent first. */
export function jobs({ name, role }) {
  const v = view(role), open = radio.board().open.filter(s => !['alert', 'time'].includes(s.kind)), late = s => /^(delay|late|eta)$/.test(s.kind);
  // First team can still be waiting on someone else once this actor is there.
  const at = radio.board().people.find(p => named(p.who) === name)?.where, there = s => s.who === 'first team' && s.say === `Bring first team to ${at}`;
  const mine = s => (s.by && s.by !== 'Someone' && named(s.by) === name) || (v === 'ad' ? true : v === 'cast' ? (named(s.who) === name || (s.who === 'first team' && !there(s))) && (/^(?:move|find|mic)$/.test(s.kind) || RIDE.test(s.say)) : v === 'talent' ? s.departments.includes('talent') && !late(s) : v === 'pa' ? !s.departments.includes('talent') && !s.by : s.departments.includes(v) || s.departments.includes('all'));
  return open.filter(mine).map(s => ({ ...s, say: plain(s.say) })).sort((a, b) => (over(b) > 0) - (over(a) > 0) || !!a.by - !!b.by || wait(b) - wait(a));
}
/** The same job, said to the actor it's about. */
export const forActor = s => s.kind === 'mic' ? 'Get your mic on' : RIDE.test(s.say) && s.kind !== 'move' ? s.say.replace(/^(?:Get|Bring) .+? (an? .+)$/, 'They are getting you $1') : s.say.replace(/^(?:Find|Bring) .+? (?:and bring )?to (.+)$/, 'Go to $1').replace(/^Find .+$/, 'They are looking for you');

/** A walkie call doesn't say who asked, so "Bring a ladder to Someone" is just "Bring a ladder". */
export const plain = s => s.replace(/ to Someone$/, '');
export function say(text, speaker, min) { if (!demo) day.date ||= midnight(); const call = { text, speaker, min: min ?? now(), id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7) }; day.log.push(call); if (!demo) { added.push({ call, when: Date.now(), run: day.run || 0 }); if (added.length > 50) added.shift(); } save(); return sync(); }
/** What a call would do, without keeping it anywhere. */
export function would(text, speaker) { sync(); return radio.would(text, { speaker }); }
export function undo() { const c = day.log.pop(); if (c?.id) day.gone = [...(day.gone || []), c.id].slice(-50); save(); sync(); return c; }

// ---- The people on the crew. Each needs a name, and so a screen, of their own ----
export const slug = s => { const x = s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, ''); return !x || ['the-day', 'set-up'].includes(x) ? x + '-' : x; };
export const taken = (name, but) => nameKey(name) === 'someone' || day.people.some(p => p.name !== but && (slug(p.name) === slug(name) || nameKey(p.name) === nameKey(name)));
export const tidy = s => s.replace(/\s+/g, ' ').trim();
export const remove = name => { day.people = day.people.filter(p => p.name !== name); save(); };
// What was said stays as it was said. `as` is how to hear it now that the name is different.
function rename(old, to) {
  // Every name, longest first, so changing "Sam" leaves "Sam B" alone. "Will someone" isn't Will.
  const any = day.people.map(p => p.name).sort((a, b) => b.length - a.length).map(n => n.split('.').map(esc).join('\\.?')).join('|');
  const r = new RegExp(`(?<![\\p{L}\\p{N}])(?:${any})(?![\\p{L}\\p{N}])(?! (?:i|we|you|someone|somebody|anyone|anybody)\\b)`, 'giu');
  for (const c of day.log) { const as = (c.as || c.text).replace(r, x => nameKey(x) === nameKey(old) ? to : x); if (as !== c.text) c.as = as; else delete c.as; }
}
/** Change someone's name or role. A new name goes on what they already said, and what was said about them. */
export function edit(name, key, to) {
  const p = day.people.find(x => x.name === name); if (!p) return;
  if (key === 'name') rename(name, to);
  if (key === 'name') for (const c of day.log) if (c.speaker === name) c.speaker = to;
  p[key] = to; save(); sync();
}
