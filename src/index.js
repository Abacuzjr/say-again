import { createBoard } from './board.js';
import { parse } from './engine.js';
import en from './words.js';
import es from './lang/es.js';
import fr from './lang/fr.js';
import it from './lang/it.js';
import { guess } from './maybe.js';
import { explain, mention, terms } from './lingo.js';
import { nameKey } from './shared.js';

export const LANGS = { en, es, fr, it };
export const DEPARTMENTS = ['talent', 'hair and makeup', 'wardrobe', 'camera', 'grip', 'electric', 'sound', 'props', 'locations', 'transpo'];

/**
 * Start listening.
 * crew: every name you might hear on the radio. cast: who "first team" means today.
 * lang: what language to answer in: 'en', 'es', 'fr' or 'it'. The calls themselves have to be in English.
 * department: only return calls for one department, like 'hair and makeup'. Everyone still gets the ones for the whole crew.
 */
export function sayAgain({ crew = [], cast = [], department = null, lang = 'en' } = {}) {
  if (!LANGS[lang]) throw new Error(`No language called "${lang}". Try one of: ${Object.entries(LANGS).map(([k, l]) => `${k} (${l.name})`).join(', ')}`);
  const { states, say, where, maybe } = LANGS[lang];
  if (department && !DEPARTMENTS.includes(department)) throw new Error(`No department called "${department}". Try one of: ${DEPARTMENTS.join(', ')}`);
  const everyone = [...new Set([...crew, ...cast])], board = createBoard(everyone, cast), day = { takes: 0, moves: 0 };
  const strip = (i, status) => ({ id: i.id, status, kind: i.kind, say: say(i), who: i.who || null, by: i.by || null, minutes: i.mins || null, departments: i.depts });
  const mine = list => department ? list.filter(s => s.departments.includes('all') || s.departments.includes(department)) : list;
  let away = null;
  const mark = i => JSON.stringify([say(i), i.by, i.mins ?? null, i.asks ?? null, i.reported]);
  const snap = () => ({ items: [...board.open], open: new Map(board.open.map(i => [i.id, mark(i)])), done: new Set(board.done.map(i => i.id)), where: JSON.stringify(board.where) });
  const set = () => board.state && { name: board.state, say: states[board.state][0], means: states[board.state][1] };
  const changes = was => {
    const left = new Set([...board.open, ...board.done].map(i => i.id));
    return [
      ...board.open.filter(i => was.open.get(i.id) !== mark(i)).map(i => strip(i, !was.open.has(i.id) ? 'new' : i.by && !JSON.parse(was.open.get(i.id))[1] ? 'taken' : 'changed')),
      ...board.done.filter(i => !was.done.has(i.id)).map(i => strip(i, 'done')),
      ...was.items.filter(i => !left.has(i.id)).map(i => strip(i, 'dropped')),
    ];
  };
  const mentioned = text => { const plain = x => ` ${nameKey(x).replace(/'s\b/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/ +/g, ' ').trim()} `, t = plain(text); return everyone.filter(n => { const k = plain(n); return k.trim() && t.includes(k); }); };
  const takeBack = ([before, after]) => { for (const k in after) if (typeof after[k] === 'number') day[k] -= after[k] - before[k]; else if (before[k] == null && day[k] === after[k]) day[k] = null; };
  const people = () => Object.entries(board.where).map(([who, w]) => ({ who, where: where(w) }));

  const api = {
    /**
     * Give it one radio call. Returns only what that call changed.
     * plan: this is the plan for the day, not something said, so "strike that" leaves it alone.
     */
    hear(text, { speaker = 'You', at = null, plan = false } = {}) {
      const was = snap(), wasState = board.state, before = { ...day }, { ops, changed, call, undid } = board.hear(text, speaker, plan);
      if (undid?.day) takeBack(undid.day);
      // "Rolling. Strike that." was never a take.
      if (!undid || undid.day) for (const o of ops) if (o.op === 'state') {
        if (o.state === 'rolling') { day.takes++; day.firstRoll ??= at; }
        if (o.state === 'moving') day.moves++;
        if (['lunch', 'back', 'wrap'].includes(o.state)) day[o.state] ??= at;
      }
      if (call) call.day = [before, { ...day }];
      const strips = changes(was), moved = was.where !== JSON.stringify(board.where), state = !!board.state && (undid ? board.state !== wasState : ops.some(o => o.op === 'state'));
      // Nothing to do, but it may still be set talk worth explaining.
      const quiet = !strips.length && !moved && !state && ops.every(o => o.op === 'none' && !o.no), chat = quiet ? talk(text, everyone) : null, term = quiet ? mention(text) : null;
      const g = quiet && !chat && !/^(Talking on the radio|Watch out)$/.test(term?.group) ? guess(text, cast.length ? cast : everyone, everyone) : null, t = chat || (undid && changed && !strips.length && !moved && !state ? explain('strike that') : g ? null : term);
      return {
        heard: text, speaker, at,
        set: state ? set() : null,
        ...(undid && changed && { corrected: true }),
        strips: mine(strips),
        note: t && { term: t.term, means: t.means },
        // It isn't sure, so this is a guess in words. It never changes the board.
        maybe: g ? maybe(g) : null,
        about: !strips.length && !moved && !state && !chat ? mentioned(text) : [],
        people: !moved ? [] : people().filter(p => JSON.stringify(JSON.parse(was.where)[p.who]) !== JSON.stringify(board.where[p.who])),
      };
    },
    /** What a call would do, without doing it. */
    would(text, o) { const back = board.keep(), was = { ...day }, r = api.hear(text, o); back(); for (const k in day) delete day[k]; Object.assign(day, was); return r; },
    /** Everything still open, what the set is doing, and where people are. */
    board: () => ({ set: set(), open: mine(board.open.map(i => strip(i, 'open'))), people: people() }),
    /** Step away. Call back() when you return to get only what you missed. */
    leave() { away = { ...snap(), state: board.state }; },
    back() {
      if (!away) return null;
      const r = { set: away.state === board.state ? null : set(), strips: mine(changes(away)), people: people().filter(p => JSON.stringify(JSON.parse(away.where)[p.who]) !== JSON.stringify(board.where[p.who])) }; away = null; return r;
    },
    /** How many things got done. */
    get done() { return board.done.length; },
    /** The day in numbers. Times are whatever you passed as `at`. */
    report: () => ({ takes: day.takes, movedOn: day.moves, firstRoll: day.firstRoll ?? null, lunch: day.lunch ?? null, backFromLunch: day.back ?? null, wrap: day.wrap ?? null, stillOpen: board.open.filter(s => s.kind !== 'time').map(say) }),
  };
  return api;
}
// "Rosa for Dev" and "Go for Dev" are how people start talking to each other.
const talk = (text, names) => {
  const is = n => names.find(x => x.toLowerCase() === n.toLowerCase()), m = text.match(/^(\S+) for (\S+?)[.!?,]*$/i), who = m && is(m[2]);
  if (who && /^go$/i.test(m[1])) return { term: 'Go for ' + who, means: `${who} is listening. Go ahead.` };
  return who && is(m[1]) ? { term: `${is(m[1])} for ${who}`, means: `${is(m[1])} is calling ${who}.` } : null;
};
export { draw } from './screen.js';
export { explain, terms };
