import { createBoard, parse } from './engine.js';
import { LANGS } from './words.js';
import { best, tidy } from './ears.js';
import { explain, mention, terms } from './lingo.js';

export const DEPARTMENTS = ['talent', 'hair and makeup', 'wardrobe', 'camera', 'grip', 'electric', 'sound', 'props', 'locations', 'transpo'];

/**
 * Start listening.
 * crew: every name you might hear on the radio. cast: who "first team" means today. lang: 'en' or 'es'.
 * department: only return calls for one department, like 'hair and makeup'. Everyone still gets the ones for the whole crew.
 * radio: set to true when the words come from speech to text, to fix common mishears.
 */
export function sayAgain({ crew = [], cast = [], lang = 'en', radio = false, department = null } = {}) {
  const L = LANGS[lang];
  if (department && !DEPARTMENTS.includes(department)) throw new Error(`No department called "${department}". Try one of: ${DEPARTMENTS.join(', ')}`);
  if (!L) throw new Error(`No words for "${lang}" yet. Try one of: ${Object.keys(LANGS).join(', ')}`);
  const board = createBoard([...new Set([...crew, ...cast])], cast);
  const strip = (i, status) => ({ id: i.id, status, kind: i.kind, say: L.item(i), by: i.by || null, minutes: i.mins || null, departments: i.depts });
  const mine = list => department ? list.filter(s => s.departments.includes('all') || s.departments.includes(department)) : list;
  const everyone = [...new Set([...crew, ...cast])], day = { takes: 0, moves: 0 };
  let away = null;
  const snap = () => ({ items: [...board.open], open: new Map(board.open.map(i => [i.id, JSON.stringify([L.item(i), i.by])])), done: new Set(board.done.map(i => i.id)), where: JSON.stringify(board.where) });
  const set = () => board.state && { name: board.state, say: L.states[board.state][0], means: L.states[board.state][1] };
  const changes = was => {
    const left = new Set([...board.open, ...board.done].map(i => i.id));
    return [
      ...board.open.filter(i => was.open.get(i.id) !== JSON.stringify([L.item(i), i.by])).map(i => strip(i, !was.open.has(i.id) ? 'new' : i.by && !JSON.parse(was.open.get(i.id))[1] ? 'taken' : 'changed')),
      ...board.done.filter(i => !was.done.has(i.id)).map(i => strip(i, 'done')),
      ...was.items.filter(i => !left.has(i.id)).map(i => strip(i, 'dropped')),
    ];
  };
  const people = () => Object.entries(board.where).map(([who, w]) => ({ who, where: L.where(w) }));

  return {
    /**
     * Give it one radio call. Returns only what that call changed.
     * With `radio` on, you can also pass a list of transcripts of the same call and it picks the one that makes sense.
     */
    hear(text, { speaker = 'You', at = null } = {}) {
      const said = [text].flat(); text = said[0]; if (radio) text = best(said, everyone, t => understood(t, everyone), NEXT[board.state]);
      const was = snap(); const { ops } = board.hear(text, speaker, at);
      for (const o of ops) if (o.op === 'state') {
        if (o.state === 'rolling') { day.takes++; day.firstRoll ??= at; }
        if (o.state === 'moving') day.moves++;
        if (['lunch', 'back', 'wrap'].includes(o.state)) day[o.state] ??= at;
      }
      const strips = changes(was), moved = was.where !== JSON.stringify(board.where), state = ops.some(o => o.op === 'state');
      // Nothing to do, but it may still be set talk worth explaining.
      const quiet = !strips.length && !moved && !state && ops.every(o => o.op === 'none' && !o.no), t = quiet ? talk(text, everyone, speaker) || mention(text) : null;
      return {
        heard: text, ...(radio && said[0] !== text ? { said: said[0] } : {}), speaker, at,
        set: state ? set() : null,
        strips: mine(strips),
        note: t && { term: t.term, means: t.means },
        people: !moved ? [] : people().filter(p => JSON.stringify(JSON.parse(was.where)[p.who]) !== JSON.stringify(board.where[p.who])),
      };
    },
    /** Everything still open, what the set is doing, and where people are. */
    board: () => ({ set: set(), open: mine(board.open.map(i => strip(i, 'open'))), people: people() }),
    /** Step away. Call back() when you return to get only what you missed. */
    leave() { away = { ...snap(), state: board.state }; },
    back() {
      if (!away) return null;
      const r = { set: away.state === board.state ? null : set(), strips: mine(changes(away)) }; away = null; return r;
    },
    /** The day in numbers. Times are whatever you passed as `at`. */
    report: () => ({ takes: day.takes, movedOn: day.moves, firstRoll: day.firstRoll ?? null, lunch: day.lunch ?? null, backFromLunch: day.back ?? null, wrap: day.wrap ?? null, stillOpen: board.open.map(i => L.item(i)) }),
  };
}
// What usually comes next on set.
const NEXT = { lastlooks: ['rolling', "picture's up", 'lock it up'], locked: ['rolling', 'last looks'], up: ['rolling', 'last looks', 'lock it up'], reset: ['rolling', 'last looks'], rolling: ['cut', 'speed'], cut: ['back to one', 'moving on', 'going again'], gate: ['moving on'] };
/** How much of a call makes sense, from 0 to 1. */
export function understood(text, names = []) {
  text = text.replace(/^(copy( that)?|10-4)[,.! ]+(?=\S)/i, '');
  const ops = parse(text, 'You', { names, last: names[0] }), good = ops.filter(o => o.op !== 'none' && !(o.op === 'clear' && /^[ke]:/.test(o.key))).length;
  if (good) return good / ops.length;
  return /^(copy|10-4)( that)?[.!]*$/i.test(text) || talk(text, names) ? 1 : mention(text) ? 0.8 : 0;
}
// "Rosa for Dev" and "Go for Dev" are how people start talking to each other.
const talk = (text, names, speaker) => {
  const is = n => names.find(x => x.toLowerCase() === n.toLowerCase()), m = text.match(/^(\S+) for (\S+?)[.!?,]*$/i), who = m && is(m[2]);
  if (who && /^go$/i.test(m[1])) return { term: 'Go for ' + who, means: `${who} is listening. Go ahead.` };
  return who && is(m[1]) ? { term: `${is(m[1])} for ${who}`, means: `${is(m[1])} is calling ${who}.` } : null;
};
export { quiz } from './practice.js';
export { LANGS, tidy, explain, terms };
