import { LINGO, terms } from './lingo.js';

const shuffle = (list, random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Make a quiz from the dictionary. Each question is { hear, choices, answer, term, means }. */
export function quiz(count = 10, { group = null, random = Math.random } = {}) {
  const once = list => [...new Map(list.map(t => [t.means, t])).values()];
  const from = terms().filter(t => !/^same as/i.test(t.means) && (!group || t.group === group));
  return shuffle(from, random).slice(0, count).map(t => {
    // Wrong answers come from the same group, so they're believable.
    const wrong = shuffle(once(terms().filter(x => x.group === t.group && x.means !== t.means && !/^same as/i.test(x.means))), random).slice(0, 3).map(x => x.means);
    const choices = shuffle([t.means, ...wrong], random);
    return { hear: t.say || t.term, choices, answer: choices.indexOf(t.means), term: t.term, means: t.means };
  });
}
export const groups = Object.keys(LINGO);
