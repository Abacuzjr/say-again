import { createBoard } from './engine.js';
import { LANGS } from './words.js';

/**
 * Start listening.
 * crew: every name you might hear on the radio. cast: who "first team" means today. lang: 'en' or 'es'.
 */
export function sayAgain({ crew = [], cast = [], lang = 'en' } = {}) {
  const L = LANGS[lang];
  if (!L) throw new Error(`No words for "${lang}" yet. Try one of: ${Object.keys(LANGS).join(', ')}`);
  const board = createBoard([...new Set([...crew, ...cast])], cast);
  const strip = (i, status) => ({ id: i.id, status, kind: i.kind, say: L.item(i), by: i.by || null, minutes: i.mins || null, departments: i.depts });
  const snap = () => ({ open: new Map(board.open.map(i => [i.id, JSON.stringify([L.item(i), i.by])])), done: new Set(board.done.map(i => i.id)), where: JSON.stringify(board.where) });
  const set = () => board.state && { name: board.state, say: L.states[board.state][0], means: L.states[board.state][1] };
  const people = () => Object.entries(board.where).map(([who, w]) => ({ who, where: L.where(w) }));

  return {
    /** Give it one radio call. Returns only what that call changed. */
    hear(text, { speaker = 'You', at = null } = {}) {
      const was = snap(); const { ops } = board.hear(text, speaker, at);
      return {
        heard: text, speaker, at,
        set: ops.some(o => o.op === 'state') ? set() : null,
        strips: [
          ...board.open.filter(i => was.open.get(i.id) !== JSON.stringify([L.item(i), i.by])).map(i => strip(i, !was.open.has(i.id) ? 'new' : i.by && !JSON.parse(was.open.get(i.id))[1] ? 'taken' : 'changed')),
          ...board.done.filter(i => !was.done.has(i.id)).map(i => strip(i, 'done')),
        ],
        people: was.where === JSON.stringify(board.where) ? [] : people().filter(p => JSON.stringify(JSON.parse(was.where)[p.who]) !== JSON.stringify(board.where[p.who])),
      };
    },
    /** Everything still open, what the set is doing, and where people are. */
    board: () => ({ set: set(), open: board.open.map(i => strip(i, 'open')), people: people() }),
  };
}
export { LANGS };
