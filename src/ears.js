// Speech to text programs mishear radios. This fixes the mistakes that are safe to fix:
// crew names, "Copy", clock times, and short calls that are nearly a call it knows.

const N = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const M = { fifteen: 15, thirty: 30, 'forty-five': 45, 'forty five': 45, twenty: 20, forty: 40, fifty: 50 };
const hour = Object.keys(N).join('|'), mins = Object.keys(M).join('|');

const CALLS = ['rolling', 'cut', 'back to one', 'cut, back to one', 'last looks', 'lock it up', "picture's up", 'check the gate', 'cut, check the gate', 'checking the gate', 'moving on', 'cut, moving on',
  'this is the abby', 'martini is up', "that's a wrap", "that's lunch", "we're back", 'copy, flying in', 'copy that', 'flying in', 'hold the work', 'wet floor is clear', 'bogey is clear', 'catering knows',
  'first team to set', 'invite first team to set', 'second team to set', 'first team is on set', 'first team is traveling', 'strike that', 'going again', "i'm 10-1", "i'm back", 'new deal', 'release second team', 'background to set'];
// Real words that happen to look like a crew name or a call.
const REAL = new Set('a an and are at be been boy but by can cat day do done for from get go going gone good got had has have he her here hers him his home how i if in is it its just know let like look man may me more my near need never new no none north not now of off old on one or our out over own put ready really right road run said same say see set she so some sure take talk tell than thank that the their them then there these they this those time to too two up us use very was way we well went were what when where which who why will with work would yes you your'.split(' '));

export function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}
const letters = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function tidy(text, names = []) {
  let s = ` ${text.trim()} `.replace(/[’‘]/g, "'");

  // Times: "one-thirty", "1.30" and "130" after "at" or "to" are all 1:30.
  s = s.replace(new RegExp(`\\b(${hour})[- ](${mins})\\b`, 'gi'), (_, h, m) => `${N[h.toLowerCase()]}:${M[m.toLowerCase()]}`)
    .replace(/\b(1[0-2]|[1-9])\.([0-5]\d)\b/g, '$1:$2')
    .replace(/\b(at|to|now|until|is|in at) (1[0-2]|[1-9])([0-5]\d)\b(?! min)/gi, '$1 $2:$3')
    .replace(new RegExp(`\\b(${hour})(?= (?:a|p)\\.? ?m\\b)`, 'gi'), h => N[h.toLowerCase()])
    .replace(/\b(\d{1,2}(?::\d\d)?) ?(?:([ap])m\b|([ap])\. ?m\b\.?)/gi, (_, t, p, q) => `${t} ${(p || q).toUpperCase()}M`)
    .replace(new RegExp(`\\b(in|eta|at|to|until) (${hour})(?=[ .,!?]*$)`, 'i'), (_, w, h) => /to/i.test(w) && /one/i.test(h) ? `${w} ${h}` : `${w} ${N[h.toLowerCase()]}`)
    .replace(new RegExp(`\\b(${hour})(?= (?:more )?min)`, 'gi'), h => N[h.toLowerCase()])
    .replace(/\bten[- ]one\b/gi, '10-1').replace(/\babb(?:ey|ie)\b/gi, 'Abby').replace(/\blung?e\b/gi, 'lunch').replace(/\bapple box of\b/gi, 'apple boxes');

  // Words that sound like set talk, only where the set word fits.
  s = s.replace(/\b(?:meets|meats|knees) (?=her|him|them|a |an |the |\d)/gi, 'needs ').replace(/\b(is|'s|are) (?:rap|raps|wrap|raped|rapped)\b/gi, '$1 wrapped')
    .replace(/\b(?:race|brace|grays|grease) (?=until)/gi, 'Grace ').replace(/\bsand bag/gi, 'sandbag').replace(/\bmake up\b/gi, 'makeup').replace(/\b(at|to|until) (1[0-2]|[1-9]) ([0-5]\d)\b/gi, '$1 $2:$3').replace(/\bbase (?:cam|came|can)\b/gi, 'base camp').replace(/\blunches (?=pushed|is|at)/gi, 'lunch is ')
    .replace(/^ (?:ben|than|then|band|span|sun|fan) (?=is \d+ (?:minutes )?(?:out|away)|landed|is on the way)/i, ' Van ');

  // "Copy" at the start of a call is the word radios mangle most.
  s = s.replace(/^ (?:puppy|puppies|poppy|hoppy|putty|cappy|kopi|coppy)\b[,.]?(?= )/i, ' Copy,')
    .replace(/^ (?:happy|coffee)\b[,.]? (?=flying|walking|that\b|on it|on my|first|second|lunch|taking|sending|bringing|\d)/i, ' Copy, ')
    .replace(/^ (?:ruling|rowling|roland)[.!?]* $/i, ' Rolling. ').replace(/^ (?:tut|touch|put|cat|cud)\b[,.]? (?=back to one|moving on|check the|that)/i, ' Cut. ');

  // Crew names that are one letter off, such as "nor" for Nora.
  for (const name of names) {
    if (name.length < 4) continue;
    // Nobody but crew goes 10-1, so be looser there.
    s = s.replace(/^ ([A-Za-z]+)(?= is 10-1)/, (all, w) => names.some(n => n.toLowerCase() === w.toLowerCase()) || distance(w.toLowerCase(), name.toLowerCase()) > 1 ? all : ' ' + name);
    s = s.replace(/[A-Za-z']+/g, w => {
      const a = w.toLowerCase().replace(/'s$/, ''), b = name.toLowerCase();
      return a === b || a[0] !== b[0] || a.length < 3 || REAL.has(a) || names.some(n => n.toLowerCase() === a) || distance(a, b) > 1 ? w : name + (/'s$/i.test(w) ? "'s" : '');
    });
  }

  // A short call that is nearly one it knows becomes that call.
  return s.trim().split(/(?<=[.?!])\s+/).map(whole => {
    const copy = whole.match(/^copy[,.]? (?=\S)/i)?.[0] || '', part = whole.slice(copy.length);
    const a = letters(part); if (a.length < 5 || part.split(' ').length > 6) return whole;
    if (REAL.has(a)) return whole;
    let best = null, top = 0.74;
    for (const c of CALLS) { const b = letters(c), score = 1 - distance(a, b) / Math.max(a.length, b.length); if (score === 1) return whole; if (score > top) { top = score; best = c; } }
    return best ? copy + best[0].toUpperCase() + best.slice(1) + '.' : whole;
  }).join(' ');
}
