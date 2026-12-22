// Speech to text programs mishear radios. This fixes the mistakes that are safe to fix:
// crew names, "Copy", clock times, and short calls that are nearly a call it knows.

const N = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const M = { fifteen: 15, thirty: 30, 'forty-five': 45, 'forty five': 45, twenty: 20, forty: 40, fifty: 50 };
const hour = Object.keys(N).join('|'), mins = Object.keys(M).join('|');

const CALLS = ['rolling', 'cut', 'back to one', 'cut, back to one', 'last looks', 'lock it up', "picture's up", 'check the gate', 'cut, check the gate', 'checking the gate', 'moving on', 'cut, moving on',
  'this is the abby', 'martini is up', "that's a wrap", "that's lunch", "we're back", 'copy, flying in', 'copy that', 'flying in', 'hold the work', 'wet floor is clear', 'bogey is clear', 'catering knows',
  'first team to set', 'invite first team to set', 'second team to set', 'first team is on set', 'first team is traveling', 'strike that', 'going again', "i'm 10-1", "i'm back", 'new deal', 'release second team', 'background to set', 'background is on set', 'second team is on set', 'and cut', 'send background home', 'cut, reset', 'cut, going again', 'second team is wrapped', 'first team is wrapped'];
// Real words that happen to look like a crew name or a call.
const REAL = new Set('a an and are at be been boy but by can cat day do done for from get go going gone good got had has have he her here hers him his home how i if in is it its just know let like look man may me more my near need never new no none north not now of off old on one or our out over own put ready really right road run said same say see set she so some sure take talk tell than thank that the their them then there these they this those time to too two up us use very was way we well went were what when where which who why will with work would yes you your about after before because could did every great hear heard home hope into keep kind little love made make many most much should still thing things think told year'.split(' '));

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
    .replace(/\b(1[0-2]|[1-9])(?:\.|: ?)([0-5]\d)(?=\b|[ap]m)/gi, '$1:$2')
    .replace(new RegExp(`\\b(${hour}): (${mins})\\b`, 'gi'), (_, h, m) => `${N[h.toLowerCase()]}:${M[m.toLowerCase()]}`)
    .replace(/\b(lunch|dinner)s (?=at \d)/gi, '$1 is ').replace(/\b(\d{1,2}(?::\d\d)?|seven|six|five|eight) and (?=tomorrow)/gi, '$1 AM ')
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

  s = s.replace(/\bis in a chair\b/i, 'is in the chair').replace(/\b(a|series|picture) rap\b/gi, '$1 wrap').replace(/\b(car|truck|van|bus|dog|guy|someone|somebody|person|people|light|boom) in (?:the|this) (?:shop|shock|shut)\b/gi, '$1 in the shot').replace(/^ in cut\b/i, ' And cut').replace(/\b(?:it|date|david)(?:'s| is) good(?=,? moving on)/i, 'gate is good').replace(/^ hold a wor[dk]\b/i, ' Hold the work').replace(/\bwhat for(?= is (?:clear|dry)| by )/i, 'wet floor').replace(/(?<=\b(?:her|his|their) )trails?\b/i, 'trailer').replace(/, a (?=(?:camera|set|base camp|video village)\b)/i, ' at ');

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

// The rest works by sound. "Race camp" and "base camp" look different but sound close.
const SOUNDS = [[/tch|sh|ch|j|dge|x/g, 'S'], [/ph/g, 'F'], [/th/g, 'T'], [/ck|q/g, 'K'], [/c(?=[eiy])/g, 'S'], [/wh/g, 'W'], [/(?:gh|h|e)(?= |$)/g, ''], [/ng/g, 'N'], [/kn/g, 'N'], [/wr/g, 'R'],
  [/[bp]/g, 'B'], [/[fv]/g, 'F'], [/[td]/g, 'T'], [/[sz]/g, 'S'], [/[ckg]/g, 'K'], [/[mn]/g, 'N'], [/l/g, 'L'], [/r/g, 'R'], [/w/g, 'W'], [/[aeiouy]+/g, 'a'], [/h/g, 'h']];
const sound = s => { let x = s.toLowerCase().replace(/[^a-z ]/g, ''); for (const [r, to] of SOUNDS) x = x.replace(r, to); return x.replace(/ /g, '').replace(/(.)\1+/g, '$1'); };
// Sounds a radio blurs together cost less to swap.
const NEAR = new Set(['BF', 'BT', 'BK', 'TK', 'TS', 'FS', 'LR', 'LW', 'RW', 'FW', 'BW', 'TF', 'SK']);
const swap = (a, b) => a === b ? 0 : NEAR.has(a + b) || NEAR.has(b + a) ? 0.5 : 1, size = c => c === 'a' || c === 'h' ? 0.4 : 1;
/** How close two bits of speech sound, from 0 to 1. */
export function alike(a, b) {
  a = sound(a); b = sound(b); if (!a || !b) return 0;
  let row = [0]; for (const c of b) row.push(row.at(-1) + size(c));
  const whole = Math.max(row.at(-1), [...a].reduce((n, c) => n + size(c), 0));
  for (const x of a) { const next = [row[0] + size(x)]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + size(x), next[j - 1] + size(b[j - 1]), row[j - 1] + swap(x, b[j - 1])); row = next; }
  return 1 - row[b.length] / whole;
}

// Set talk to listen for, on top of the words in the dictionary.
const PHRASES = ['base camp', 'video village', 'first team', 'second team', 'wet floor', 'last looks', 'moving on', 'going again', 'back to one', 'check the gate', 'checking the gate', 'gate is good', 'apple boxes', 'call time', 'crew call',
  'eyes on', 'on it', "picture's up", "we're rolling", 'lock it up', 'release background', 'release second team', 'hair and makeup', 'pushed to', 'pickup', 'copy that', 'flying in', 'anyone seen', 'sound needs', 'camera needs', 'is wrapped', 'front door', 'back door', 'ten one'];
const WORDS = ('wardrobe sandbags sandbag bogey catering background stinger lunch dinner release traveling trailer martini knows needs wants tell bring take send copy makeup hair hallway crafty holding props rolling cut camera sound set team first second landed pickup call time '
  + 'tomorrow pushed minutes someone somebody anyone seen where water waters coffee ladder lamp key jacket chair door front back pool lobby hotel motel van car truck shuttle street traffic floor grip electric talent everybody please quiet medic village director is-wrapped wrapped walking door '
  + 'on-set abby gate looks rehearsal meeting battery phone script sides umbrella tent table lights light stand boxes box monitor radio walkie channel more another two three four five six seven eight nine ten fifteen twenty thirty stairs elevator parking lot office kitchen bathroom outside inside cancel company move moved moving hold work sign morning good running late until grace check today main crew extra spare fresh clear').split(' ').map(w => w.replace('-', ' '));
// Where a person goes in a call.
const WHO = [/^(?:copy,? )?(?:take|bring|send|get|walk|invite) (.+?)(?= (?:back )?to )/i, /\b(?:anyone|anybody) seen (.+?)(?=[.?!]*$)/i, /\beyes on (.+?)(?=[.?!]|$| )/i, /^(?:the )?(.+?)(?= (?:just )?(?:landed (?:at|in|on)|is wrapped|is traveling|is walking|is running|is 10-1|is (?:back )?in (?:the|a) (?:chair|works)|is on set))/i,
  /\b(?:needs|wants) (.+?)(?= in \d+|[.?!]*$)/i, /^(.+?)(?='s (?:in the chair|on set|traveling|wrapped|10-1))/i, /\bto (\S+?)(?=[.?!]*$)/i];

/**
 * Pick the best reading of one call. `versions` is one or more transcripts of the same sound.
 * `understood(text)` says how much sense a call makes, from 0 to 1.
 *
 * `next` is what people usually say at this point, like "rolling" after "lock it up".
 *
 * It would rather miss a call than make one up, so a repair only counts when the rest of the call is already
 * set talk, the swap sounds close, and the whole thing then makes sense.
 */
export function best(versions, names, understood, next = []) {
  const plain = t => t.toLowerCase().replace(/[^a-z0-9' :-]/g, ' ').replace(/'s\b/g, '').split(/\s+/).filter(Boolean);
  const crew = names.flatMap(plain), setTalk = new Set([...WORDS, ...PHRASES.flatMap(plain).filter(w => w.length > 3 && !REAL.has(w)), ...crew]);
  const known = w => setTalk.has(w) || REAL.has(w) || /^\d/.test(w) || /^(copy|we're|that's|i'm|it's|there's|am|pm)$/.test(w);
  const odd = t => plain(t).filter(w => !known(w)).length;
  const heard = [...new Set(versions.map(v => tidy(v, names)))];

  // A version that already makes complete sense wins, and the fewer strange words the better.
  const clear = heard.map(t => [t, understood(t), odd(t)]).sort((a, b) => a[2] - b[2] || b[1] - a[1]);
  const sure = clear.find(x => x[1] >= 0.8 && x[2] === 0); if (sure) return sure[0];
  // One strange word is fine when most versions agree on it. People say things that aren't on any list.
  const words3 = versions.map(v => plain(tidy(v, names)).join(' ')), agreed = clear.find(x => x[1] === 1 && words3.filter(w => w === plain(x[0]).join(' ')).length * 2 > versions.length);

  // "Really?" right after "lock it up" was "Rolling".
  if (!clear.some(x => x[1])) for (const t of heard) if (t.split(' ').length < 3) for (const n of next) if (alike(t, n) >= 0.6) return n[0].toUpperCase() + n.slice(1) + '.';

  let top = null;
  const offer = (t, score) => { if (understood(t) === 1 && odd(t) === 0 && (!top || score > top[1])) top = [t, score]; };
  const name = function* (t, score) {
    for (const r of WHO) {
      const m = t.match(r); if (!m || m[1].split(' ').length > 2) continue;
      const who = m[1].replace(/^(the|an?) /i, ''); if (/^(first|second) team$/i.test(who) || plain(who).every(w => setTalk.has(w) || /^(her|him|them|it|\d.*)$/.test(w))) continue;
      const near = names.map(n => [n, alike(who, n)]).sort((a, b) => b[1] - a[1]);
      if (near[0] && near[0][1] >= 0.55 && near[0][1] - (near[1]?.[1] ?? 0) >= 0.15) yield [t.slice(0, m.index) + m[0].replace(m[1], near[0][0]).replace(/^the /i, '') + t.slice(m.index + m[0].length), score * (0.75 + near[0][1] / 4)];
    }
  };
  // People chatting: "what are you doing after work?" is never an order.
  const chat = t => /^(what(?!'s (?:up|the eta))|who|why|how|when|do|did|does|where (?:did|do|are you|were)|you|you're|he's|she said|my)\b/i.test(t) || /\b(?:i|my|me|mine|yours?)\b.*\b(?:my|me|mine|yours?|love|hate|was|were)\b/i.test(t);
  for (const t of heard) {
    if (chat(t)) continue;
    if (plain(t).filter(w => setTalk.has(w)).length < 1) continue;
    for (const [fixed, score] of name(t, 1)) offer(fixed, score);
    const end = t.match(/[.?!]*$/)[0], words = t.slice(0, t.length - end.length).split(' ');
    if (words.length < 3) continue;
    for (let n = 1; n <= 3; n++) for (let i = 0; i + n <= words.length; i++) {
      const part = words.slice(i, i + n).join(' '), bare = part.replace(/[,.?!]/g, '').toLowerCase(), rest = [...words.slice(0, i), ...words.slice(i + n)].join(' ');
      if (letters(bare).length < 3 || !plain(rest).some(w => setTalk.has(w))) continue;
      for (const p of [...PHRASES, ...WORDS]) {
        // Swapping everyday words, or making up an order, takes more proof.
        if (n > 1 && !p.includes(' ') && plain(bare).every(w => REAL.has(w))) continue;
        const s = bare === p ? 0 : alike(bare, p); if (s < (plain(bare).every(w => REAL.has(w) || setTalk.has(w)) ? 0.86 : (/^copy/.test(p) && i > 0) || /^(moved|moving|hold|work|main|check)$/.test(p) ? 2 : p.length < 4 || /^(needs|wants|knows|tell|take|bring|send|good|move|rolling|quiet|medic|makeup|release)$/.test(p) ? 0.86 : 0.7)) continue;
        const fixed = tidy([...words.slice(0, i), p + (/,$/.test(part) ? ',' : ''), ...words.slice(i + n)].join(' ') + end, names);
        offer(fixed, s); for (const [f, score] of name(fixed, s)) offer(f, score * 0.97);
      }
    }
  }
  if (agreed && (!top || top[1] < 0.8)) return agreed[0];
  return top ? top[0][0].toUpperCase() + top[0].slice(1) : clear.sort((a, b) => b[1] - a[1])[0][0];
}
