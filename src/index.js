import { createBoard } from './engine.js';
import { LANGS } from './words.js';
import { tidy } from './ears.js';
import { explain, terms } from './lingo.js';

/**
 * Start listening.
 * crew: every name you might hear on the radio. cast: who "first team" means today. lang: 'en' or 'es'.
 * radio: set to true when the words come from speech to text, to fix common mishears.
 */
export function sayAgain({ crew = [], cast = [], lang = 'en', radio = false } = {}) {
  const L = LANGS[lang];
  if (!L) throw new Error(`No words for "${lang}" yet. Try one of: ${Object.keys(LANGS).join(', ')}`);
  const board = createBoard([...new Set([...crew, ...cast])], cast);
  const strip = (i, status) => ({ id: i.id, status, kind: i.kind, say: L.item(i), by: i.by || null, minutes: i.mins || null, departments: i.depts });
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
    /** Give it one radio call. Returns only what that call changed. */
    hear(text, { speaker = 'You', at = null } = {}) {
      const said = text; if (radio) text = tidy(text, everyone);
      const was = snap(); const { ops } = board.hear(text, speaker, at);
      for (const o of ops) if (o.op === 'state') {
        if (o.state === 'rolling') { day.takes++; day.firstRoll ??= at; }
        if (o.state === 'moving') day.moves++;
        if (['lunch', 'back', 'wrap'].includes(o.state)) day[o.state] ??= at;
      }
      return {
        heard: text, ...(radio && said !== text ? { said } : {}), speaker, at,
        set: ops.some(o => o.op === 'state') ? set() : null,
        strips: changes(was),
        people: was.where === JSON.stringify(board.where) ? [] : people().filter(p => JSON.stringify(JSON.parse(was.where)[p.who]) !== JSON.stringify(board.where[p.who])),
      };
    },
    /** Everything still open, what the set is doing, and where people are. */
    board: () => ({ set: set(), open: board.open.map(i => strip(i, 'open')), people: people() }),
    /** Step away. Call back() when you return to get only what you missed. */
    leave() { away = { ...snap(), state: board.state }; },
    back() {
      if (!away) return null;
      const r = { set: away.state === board.state ? null : set(), strips: changes(away) }; away = null; return r;
    },
    /** The day in numbers. Times are whatever you passed as `at`. */
    report: () => ({ takes: day.takes, movedOn: day.moves, firstRoll: day.firstRoll ?? null, lunch: day.lunch ?? null, backFromLunch: day.back ?? null, wrap: day.wrap ?? null, stillOpen: board.open.map(i => L.item(i)) }),
  };
}
export { LANGS, tidy, explain, terms };
