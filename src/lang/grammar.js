// What the translations share: looking up a thing and giving it the right "the", "a" or number.
//
// Words are written as gender then word: 'f échelle'. Add p for plural ('mp sièges') u for things you can't count ('mu café'),
// or x for words that never take one ('x quelqu\'un').
// A word that isn't in the list stays in English, because a wrong word on set is worse than an English one.

export const up = s => s && s[0].toUpperCase() + s.slice(1);

/** 1:30 PM is 13:30. A time with no AM or PM stays the way it was said. */
export function clock(t) {
  const [, h, m = '', half] = t.match(/^(\d+)(?::(\d+))?(?: ([AP]M))?$/) || [];
  return h ? [half ? +h % 12 + (half === 'PM' ? 12 : 0) : +h, m] : [t, ''];
}

const PEOPLE = /\b(?:pas?|kids?|someone|stand-in|hands?|bodies|director|medic|electrician)$/i;

/** the(g, n), a(g, n), more(g, n), other(g, n), of(phrase) and to(phrase) are each language's own rules. */
export function grammar({ words, numbers, the, a, more, other, and, of, to, at }) {
  const word = w => { const x = words[w.toLowerCase().replace(/^(?:the|an?|some) /, '')]; if (!x) return null; const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; };
  // "the ladder", "two flags", "more water", "Elias's jacket", or null if it isn't in the list.
  const known = (raw, art = '') => {
    let m, w;
    if (w = word(raw)) return w[0] === 'x' ? w[1] : /^the /.test(raw) || /^the/.test(art) ? the(...w) : a(...w);
    if ((m = raw.match(/^(\w+) (.+)$/)) && numbers[m[1]] && (w = word(m[2])) && w[0][1] === 'p') return `${numbers[m[1]]} ${w[1]}`;
    if ((m = raw.match(/^(?:few )?more (.+)$/)) && (w = word(m[1]))) return more(...w);
    if ((m = raw.match(/^(?:extra|another) (.+)$/)) && (w = word(m[1])) && w[0].length === 1) return other(...w);
    if ((m = raw.match(/^(\S+?)'s (.+)$/)) && (w = word(m[2]))) return `${the(...w)} ${of(name(m[1]))}`;
    if ((m = raw.match(/^(.+?) and (.+)$/)) && known(m[1], art) && known(m[2])) return `${known(m[1], art)} ${and} ${known(m[2])}`;
    if ((m = raw.match(/^(.+?) (?:in|at) (the .+)$/)) && known(m[1], art) && word(m[2])) return `${known(m[1], art)} ${at(m[2])}`;
    return null;
  };
  /** A thing someone needs. */
  const thing = (raw, art) => known(raw, art) || quote(raw);
  const quote = raw => `“${raw}”`;
  /** A person, a group or a place. Names stay as they are. */
  const name = raw => { const w = word(raw); return w ? (w[0] === 'x' ? w[1] : the(...w)) : raw.replace(/^the /, ''); };
  return { known, thing, name, to: p => to(name(p)), of: p => of(name(p)), quote, isPerson: raw => PEOPLE.test(raw) };
}
