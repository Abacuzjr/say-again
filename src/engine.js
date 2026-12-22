// Turns film set radio calls into board updates. No AI, no network, no dependencies.
// parse(text, speaker, ctx) returns a list of ops. createBoard() applies them.

import { actors } from './actors.js';
import { everyday, urgent } from './calls.js';
import { plainly } from './plainly.js';

const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30 };

const HOURS = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve', PAST = { fifteen: 15, twenty: 20, thirty: 30, forty: 40, 'forty five': 45, 'forty-five': 45 };

const PLACE_DEPT = [
  [/\b(hair|makeup|glam)\b/, 'hair and makeup'], [/\b(wardrobe|jacket|shoes|costume|dress|shirt)\b/, 'wardrobe'], [/\bcamera\b/, 'camera'],
  [/\b(grips?|apple box|pancake|c.?stand|combo stand|sandbag|flag|floppy|cutter|silk|dolly|dance floor|speed rail|clamp|cardellini|mafer|butterfly|show card|bounce|courtesy|furni|ladder|layout|floor|deck)/, 'grip'],
  [/\b(electric|stinger|lights?|lighting|lamp|genny|generator|power|gel)\b/, 'electric'], [/\b(sound|lav|boom|mic|ac|fan|fridge)\b/, 'sound'], [/\b(props?|key|gun|knife)\b/, 'props'], [/\b(sticks|tripod|baby legs|monitor|lens)\b/, 'camera'],
  [/\b(catering|crafty|bogey|location|lot|water|waters|coffee|trash|tent|pop up|chairs?|heater)\b/, 'locations'], [/\b(van|car|transpo|pickup|hotel|shuttle)\b/, 'transpo'],
];

// People a call can be about, besides the names on your crew list.
const GROUPS = ['first team', 'second team', 'talent', 'background', 'everybody', 'everyone'];
// Jobs people ask for by title.
const ROLES = ['director', 'producer', 'first ad', 'second ad', 'key pa', 'dp', 'gaffer', 'key grip', 'script supervisor', 'scripty', 'stunt coordinator', 'location manager'];
const PRONOUN = /^(her|him|them|she|he|they)$/;

// States of the set. If a call names two, the last one said wins.
const STATES = [
  [/\bpictures?(?:'s| is)? up\b|^quiet\b|\bquiet on set$|\bstand by to roll\b|\babout to roll\b|^going for a take$|^rolling soon\b/, 'up'], [/^(background )?action$/, 'action'], [/\b(break|breaking|broken|break the crew) (?:everybody |everyone |the crew |us )?for lunch$/, 'lunch'], [/^(?:everybody |everyone |nobody |no one )(?:stay put|hold|freeze|hold still|moves?|leaves?)(?: yet)?$|^stay put$|^hold(ing)?\b(?! on\b| (?:is|has|needs)\b)|^wait for (it|my cue|the cue)$/, 'hold'], [/\broll (sound|camera)\b/, 'rolling'], [/^(?:we(?:'re| are)|all) clear\b/, 'clear'], [/\blunch is up\b/, 'lunch'],
  [/\b(martini)\b/, 'martini'], [/\babby( singer)?\b/, 'abby'], [/\b(that'?s|it'?s) a wrap\b|\bwe(?:'re| are) wrapped$/, 'wrap'],
  [/\b(check|checking) the gate\b/, 'gate'], [/\bgate(?: is|'s) (good|clean|clear)\b/, 'moving'], [/\b(last looks|final checks|final touches|last touches)\b/, 'lastlooks'], [/\block it up\b/, 'locked'],
  [/\b(we'?re |we are )?(rolling|speeding)\b(?! over| soon| in | out| to )/, 'rolling'], [/^(and )?cut(ting)?\b|\bthat'?s a cut\b/, 'cut'],
  [/\b(back to one|reset(ting)?|going again|first positions|one more take|same thing one more time)\b|^(and )?(?:one|1) more( time)?( for safety)?$/, 'reset'],
  [/^(sound )?speeds?$|^roll it$/, 'rolling'], [/^we(?:'re| are) (?:all )?locked( up)?$|^lock ?ups? (?:is|are|'s) (?:set|good|in place)$/, 'locked'], [/\b(?:relight|relighting|resetting lights)\b/, 'relight'], [/^(?:we(?:'re| are) )?(?:resuming|starting back up)$/, 'back'], [/\b(?:turn|flip)(ing|ped|ped|ed)? around( on .+)?$|\bflipping around\b/, 'turn'], [/^(?:everybody |everyone )?take (?:five|ten|fifteen|\d+)$|^(?:we(?:'re| are) )?on a (?:\d+ minutes? |short |quick )?break$/, 'break'], [/^going for picture$/, 'up'], [/^(?:take it |back |going )?from the top$/, 'reset'], [/^(private |blocking |marking )?rehearsal(?:'s| is)? up$|^(private|blocking|marking) rehearsal$/, 'rehearsal'],
  [/^(this is a |we(?:'re| are) a )?closed set\b|^(?:(?:we )?need |can we have )the room$|^(?:only )?essential (?:crew|personnel) only|^only essential (?:crew|personnel)|^clear the set$|^(?:everybody|everyone) off (?:the )?set$/, 'closed'], [/\blunch (has been|is) called$|\bon (a )?\d+ minutes? lunch$/, 'lunch'], [/\bmoving on\b|\bnew deal\b/, 'moving'],
  [/\bthat'?s lunch\b|\bwe(?:'re| are) (at|on) lunch\b/, 'lunch'], [/^(and )?(we|everybody|everyone|company|the company|crew)(?:'re|'s| are| is) back\b/, 'back'],
];

const TIME = '(\\d{1,2}(?::\\d{2})?\\s*(?:am|pm|a\\.m\\.|p\\.m\\.)?)';
const SCHED = '(first shot|lunch|dinner|second meal|last man|call time|crew call|call|wrap|pickup|stunt rehearsal|rehearsal|safety meeting|company move|grace)';

const clean = s => s.replace(/^(the|that|this|those|these|an?|some|her|his|their|my)\s+/, '').replace(/\b(please|real quick|right now|asap|over|now)\b/g, '').replace(/\s+/g, ' ').replace(/[,.!?\s]+$/, '').trim();
const cleanTime = t => t.replace(/\./g, '').replace(/\s+/g, ' ').trim().toUpperCase();

export function splitCalls(text) {
  return pieces(text).map(s => s.replace(/[.?!;,]+$/, '').trim()).filter(Boolean);
}
function pieces(text) {
  return text
    .replace(/[’‘]/g, "'").replace(/\b(lunch|call time|call|dinner|wrap|pickup)'s\b/gi, '$1 is').replace(/(?<=\w)-(?=minutes?\b)/gi, ' ').replace(/\bstand in(?=s?\b(?! for))/gi, 'stand-in').replace(/, (?=(?:first|second) team\b)/gi, '. ').replace(/\bmake up\b(?! (?:for|the|your))/gi, 'makeup').replace(/\b(lunch) (?=back (?:in )?at \d)/gi, '$1. ')
    .replace(/\s+(?=(?:hair|makeup|wardrobe|camera|props|sound|grip) (?:needs?|wants?)\b)/gi, '. ')
    .replace(/\b(cut|good|clean)\s+(?=going again|moving on|back to one|reset|check)/gi, '$1. ')
    .replace(/\s+(?=(?:walking|flying|bringing|sending|driving) (?:her|him|them) (?:to|in|over)\b)/gi, '. ')
    .split(/(?<=[.?!;])\s+|,?\s+(?:and|but|also)\s+(?=(?:i|i'm|we|we're|she|he|they|lunch|dinner|call|wrap|tell|let|bring|take|send|get|grab|need|have)\b)|,\s+(?=(?:rolling|moving on|back to one|going again|check the gate|checking the gate)\b)|(?<=\S \S+),\s+(?=\S+ (?:is|has) (?:with )?(?:her|him|them)\b)|(?<=\S \S+),\s+(?=(?:tell|let|bring|take|bringing|heading|walking|she|he|they|we|someone|somebody|i|cut|hold|back in|back at|need|can|send|get|give|cover|everyone inside|breakfast|(?:\d+|two|three|five|ten|fifteen|twenty) minutes? to)\b)/i)
    .map(s => s.trim()).filter(s => /[^.?!;,\s]/.test(s));
}

// "Take Nora and Elias to set" is two calls, one for each of them.
function everyoneNamed(list, people) {
  const who = people.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), pair = new RegExp(`\\b(?:both )?(${who}) and (${who})\\b`, 'i');
  return list.flatMap(p => { const m = p.match(pair); return m ? [p.replace(m[0], m[1]), p.replace(m[0], m[2])] : [p]; });
}

// A wrong answer is worse than none. If what it found reads like half a sentence, it didn't understand the call.
const LOOSE = /\b(?:i|we|you|he|she|it|they|me|us|them|is|are|was|were|we're|you're|it's|before|after|because|until|unless|while|off|shut|empty|open|tell|asking|if|so|but|when|where|who|how|why|what|don't|doesn't)\b/;
const garbled = o => {
  if (o.op !== 'add' && o.op !== 'where') return false;
  if (/^(?:tell|time|warn|alert|lock|power|scene|cover|job)$/.test(o.kind)) return false;
  const place = (o.place || '').toLowerCase(), what = (o.what || '').toLowerCase();
  return LOOSE.test(place) || place.split(' ').length > 5 || (o.kind === 'item' && (!what || LOOSE.test(what) || what.split(' ').length > 7 || /^(?:to|for|with|by|from) /.test(what)));
};

/** Turn one radio call into a list of ops. */
export function parse(text, speaker = 'You', ctx = {}) {
  const names = [...GROUPS, ...(ctx.names || []).map(n => n.toLowerCase().trim()).filter(Boolean)];
  text = text.replace(/\b(?:the |our )?(?:actors|cast)\b(?! (?:list|number|trailer|tent|is on the))/gi, 'first team').replace(/\b(?:the |our )?(?:extras|bg)\b/gi, 'background').replace(/\b(?:the |our )?stand[- ]ins\b/gi, 'second team');
  // "Background, we need you on set."
  text = text.replace(/\b(first team|second team|background), (?!thank)(.*?)\b(?<!thank )you\b/gi, '$2$1');
  return everyoneNamed(pieces(text), names).flatMap(piece => {
    const make = p => { const r = read([p], speaker, ctx); return r.some(garbled) ? [{ op: 'none' }] : r; };
    const ops = make(piece);
    if (!ops.every(o => o.op === 'none' && !o.no) || !/, \S/.test(piece) || /^(copy|10-4)\b/i.test(piece)) return ops;
    // The whole thing didn't make sense, so try it one comma at a time.
    const bits = piece.split(/, /).flatMap(make).filter((o, _, all) => !(o.op === 'take' && !o.key && all.some(x => x.op === 'state')));
    return bits.some(o => o.op !== 'none') ? bits : ops;
  });
}

function read(list, speaker, ctx) {
  const names = (ctx.names || []).map(n => n.toLowerCase().trim()).filter(Boolean);
  const esc = n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const people = [...GROUPS, ...names];
  const ops = [];
  const cap = p => names.includes(p) ? p[0].toUpperCase() + p.slice(1) : p;
  const person = raw => {
    const p = clean(raw);
    if (PRONOUN.test(p)) return /^(them|they)$/.test(p) && !GROUPS.includes(ctx.last) && !/ and |^everyone/.test(ctx.last || '') ? null : ctx.last || null;
    const hit = people.find(x => p === x || p.startsWith(x + ' ') || p.endsWith(' ' + x));
    if (hit) return ctx.last = cap(hit);
    const role = ROLES.find(x => p === x); if (role) return ctx.last = 'the ' + role.replace(/\b(ad|pa|dp)$/, x => x.toUpperCase());
    return null;
  };
  const at = raw => { const keep = ctx.last, p = person(raw); if (!p) ctx.last = keep; return p || clean(raw).replace(/^(that|this|those|these) /, ''); };
  const move = (who, extra) => ({ op: 'add', key: 'p:' + who.toLowerCase(), kind: 'move', who, ...extra });
  const mine = speaker === 'You' ? 'your' : speaker + "'s";
  const pretty = t => names.reduce((x, n) => x.replace(new RegExp(`\\b${esc(n)}\\b`, 'g'), cap(n)), t).replace(/\bpa(s?)\b/g, 'PA$1').replace(/\bac\b/g, 'AC').replace(/\bc-(stands?|47s?)\b/g, 'C-$1').replace(/\b(first|second) ad\b/g, '$1 AD').replace(/\bmy\b/g, mine);
  const thing = (what, extra) => ({ op: 'add', key: 't:' + clean(what), kind: 'item', what: pretty(clean(what)), art: (what.match(/^(the|an?|some) /) || [''])[0], ...extra });

  for (const piece of list) {
    // "Elias overslept, he's leaving now." Whoever is named in this call is who "he" means.
    const named = people.map(p => [p, piece.toLowerCase().search(new RegExp(`(?<![\\w-])${esc(p)}(?![\\w-])`))]).filter(x => x[1] >= 0).sort((a, b) => b[1] - a[1])[0];
    if (named) ctx.last = cap(named[0]);
    const asks = /\?[.!?]*$/.test(piece), raw = piece.replace(/[.?!;,]+$/, '').trim();
    let s = raw.toLowerCase().replace(/\b(a )?half (an |a )?hour\b/g, '30 minutes').replace(/\b(an|one) hour\b/g, '60 minutes').replace(new RegExp(`\\b(${Object.keys(NUM).join('|')})\\b(?= (?:more )?(?:min|mins|minutes?)\\b| more (?:with|on|for)\\b| more (?:min|mins|minutes?)\\b| out\\b(?! of)| away\\b| more in the chair)|(?<=\\bneeds? )(?:${Object.keys(NUM).join('|')})(?= more$|$)|(?<=\\b(?:in|her|his|their|him|them|us) )(?:${Object.keys(NUM).join('|')})$`, 'g'), w => NUM[w]);
    s = s.replace(/\bten[ -]one\b/g, '10-1').replace(/\bo'clock\b/g, '').replace(/\s+/g, ' ')
      .replace(/^(heads up|hey|ok|okay|alright|guys|good morning everybody|careful everybody|careful|let's|please|morning everyone|morning|goodnight everybody|goodnight|okay everybody)[, ]+/, '').replace(/^can (?:i|we) (?:get|have) (hair and makeup|hair|makeup|wardrobe|props|grips?|electric|sound|camera|transpo|locations|catering|crafty) to /, '$1 ')
      .replace(/[, ]+(please|real quick|right now|(?:great|good) (?:day|job|work)(?:,? (?:everybody|everyone))?|for the day|for today|before we (?:roll|shoot|start|go)|between takes|everybody|everyone|guys|thank you|thanks)$/, '').trim();
    const tomorrow = /\btomorrow\b/.test(s); s = s.replace(/ tomorrow$/, '');
    // "Pete, tell catering": drop the name being called.
    const called = s.match(new RegExp(`^(${names.map(esc).join('|') || '~'}), `));
    // "Base camp, send Nora": the first part is who should act.
    s = s.replace(/^(?:hey )?(?:heads up )?(?:base camp|transpo|locations|wardrobe|props|video village|everybody|everyone|first team)(?: pa)?, (?=\S+ \S)/, '');
    const toWho = called ? cap(called[1]) : null;
    if (called) s = s.slice(called[0].length);
    let acked = false;
    if (/^(copy( that)?|10-4|ten four)\b/.test(s)) { acked = true; s = s.replace(/^(copy( that)?|10-4|ten four)[, ]*/, ''); if (!s) { ops.push({ op: 'none' }); continue; } }
    s = plainly(s).replace(new RegExp(`(?<=\\b(?:in|about|another) )(?:${Object.keys(NUM).join('|')})$`), w => NUM[w]);
    if (!s) { ops.push({ op: 'none' }); continue; }
    // "Lunch is at one thirty" becomes 1:30.
    s = s.replace(new RegExp(`(?<=\\b(?:at|(?<!back )to|until|now|is) )(${HOURS})(?:[ -](${Object.keys(PAST).join('|')}))?$`), (_, h, p) => NUM[h] + (p ? ':' + PAST[p] : ''));
    s = s.replace(/ for (?:one|1) more(?: take| time)?$/, '').replace(/ more in the chair$/, ' more minutes');
    const always = urgent(s, clean, person); if (always) { ops.push(...always); continue; }
    // "Are we rolling?" and "we're not rolling" don't mean rolling.
    if (/\b(not|don't(?! let )|do not|isn't|aren't|hasn't|haven't|didn't|never|can't)\b/.test(s) || (asks && /^(is|are|did|do|does|was|were|have|has (?!any)|am|should|when)\b/.test(s))) { ops.push({ op: 'none', no: true }); continue; }
    let mins = s.match(/\bin (\d+)(?: min(?:ute)?s?)?$/), m;
    if (mins) { s = s.slice(0, mins.index).trim(); mins = +mins[1]; } else mins = undefined;

    // 1. Safety comes first, unless the call says it's over.
    if ((m = s.match(/\b(wet floor|bogey|pedestrian|medic|hurt|injured|injury|live wire|drone|spill)\b(?:.*?\b(?:over|by|at|on|near|to|in) (.+))?$/)) && !/\b(clear|cleared|handled|dry|fine|okay)\b/.test(s)) {
      const what = /hurt|injur/.test(m[1]) ? 'medic' : m[1] === 'spill' ? 'wet floor' : m[1];
      ops.push({ op: 'add', key: 'a:' + what, kind: 'alert', what, place: m[2] ? clean(m[2]) : null }); continue;
    }
    if (/^(strike that|scratch that|never ?mind|disregard)( that)?(,.*)?$/.test(s)) { ops.push({ op: 'drop' }); continue; }
    if (m = s.match(/^(?:can we |please )?(?:(cancel)|86|lose|strike) (.+)$/)) { const again = !m[1], w = person(m[2]); m = [m[0], m[2]]; ops.push({ op: 'drop', ...(again && !w ? { otherwise: { key: 'x:' + clean(m[1]), kind: 'strike', what: pretty(clean(m[1])) } } : {}), key: w ? 'p:' + w.toLowerCase() : (/^(lunch|dinner|rehearsal)$/.test(clean(m[1])) ? 's:' : 't:') + clean(m[1]) }); continue; }

    const help = { mins, asks, tomorrow, acked, speaker, toWho, last: () => ctx.last, person, at, clean, pretty, move, thing, TIME, cleanTime };
    const found = actors(s, raw, help) || everyday(s, raw, help);
    if (found) { ops.push(...found); continue; }

    // "Make that three sandbags."
    if (m = s.match(/^make (?:that|it) (?:the |an? )?(.+)$/)) { ops.push({ op: 'amend', what: pretty(clean(m[1])) }); continue; }

    // 2. Things that are finished.
    if (m = s.match(/^(.+?)(?: is|'s)? wrapped$/) || s.match(/\bwrap (?:on|for) (.+)$/)) { const w = person(m[1]); if (w) { ops.push({ op: 'clear', key: 'p:' + w.toLowerCase() }, { op: 'where', who: w, place: 'wrapped' }); continue; } }
    if ((m = s.match(/^(?:i have|i've got|i got) (.+)$/)) && person(m[1])) { ops.push({ op: 'take', key: 'p:' + person(m[1]).toLowerCase(), by: speaker }); continue; }
    if (m = s.match(/^i have eyes on (.+)$/)) { const w = person(m[1]); if (w) { ops.push({ op: 'take', key: 'p:' + w.toLowerCase(), by: speaker }); continue; } }
    if (m = s.match(/^(.+?) (?:just |has |have )?(?:landed|arrived|made it|pulled up|walked in)(?: (?:at|in|on|to) (.+))?$/) || (!/\b(need|needs|get|bring|send|take|invite|can)\b/.test(s) && s.match(/^(.+?)(?: is| are|'s) (?:now |back )?(?:in|on|at) (?:the |her |his |their )?(.+)$/) && person(s.match(/^(.+?)(?: is| are|'s) /)[1]) && s.match(/^(.+?)(?: is| are|'s) (?:now |back )?(?:in|on|at) (.+)$/))) {
      const w = person(m[1]); let place = m[2] && clean(m[2]).replace(/ chair$/, ''); if (place === 'chair') place = 'hair'; if (!place && /pulled up/.test(s)) place = 'base camp';
      if (w) { ops.push({ op: 'clear', key: 'p:' + w.toLowerCase() }, { op: 'where', who: w, place: place || 'set', ...(place ? {} : { guess: true }) }); }
      else ops.push({ op: 'clear', key: 't:' + clean(m[1]) }, { op: 'clear', key: 'e:' + clean(m[1]) });
      continue;
    }
    if (m = s.match(/^(?!all |we\b|we're)(.+?)(?: is| are|'s)? (?:all )?(?:clear|cleared|handled|taken care of)$/)) { ops.push({ op: 'clear', key: 'a:' + clean(m[1]) }); continue; }
    if (m = s.match(/^(.+?) knows$/)) { ops.push({ op: 'clear', key: 'n:' + clean(m[1]) }); continue; }
    if (/^(i'm|i am) back\b/.test(s)) { ops.push({ op: 'where', who: speaker, place: null }); continue; }

    // 3. People.
    if (m = s.match(/^(.+?)(?: is| are|'s)? (?:running )?(?:about )?(\d+) (?:min(?:ute)?s? )?(?:late|behind)$/)) { const w = person(m[1]); if (w) { ops.push({ op: 'add', key: 'e:' + w.toLowerCase(), kind: 'late', who: w, late: +m[2] }); continue; } }
    if (m = s.match(/^(.+?)(?: is| are|'s)? (?:about )?(?:eta )?(\d+)(?: min(?:ute)?s?)?(?: (?:away|out))?$/)) if (/\b(eta|away|out)\b/.test(s) && !/^(i|we)\b/.test(m[1])) { const w = person(m[1]); ops.push({ op: 'add', key: 'e:' + (w ? w.toLowerCase() : clean(m[1])), kind: 'eta', who: w || 'the ' + clean(m[1]), mins: +m[2] }); continue; }
    if (m = s.match(/^(.+?) (?:needs?|wants?) (\d+)(?: more)?(?: min(?:ute)?s?)?$/)) { const w = person(m[1]) || clean(m[1]); ops.push({ op: 'add', key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins: +m[2] }); continue; }
    if (m = s.match(/^(first team|second team|background|talent|hair and makeup|hair|makeup|wardrobe|props|grip|electric|sound) to (.+)$/) || (s.match(/^(\S+) to (.+)$/) && person(s.match(/^(\S+) to /)[1]) && s.match(/^(\S+) to (.+)$/))) { m[1] = person(m[1]) || m[1]; ops.push(move(m[1], { place: clean(m[2]), mins })); continue; }
    if (m = s.match(/^release (.+)$/)) { ops.push({ op: 'add', key: 'r:' + clean(m[1]), kind: 'release', what: person(m[1]) || clean(m[1]) }); continue; }
    if (m = s.match(/^company moved?(?: to (.+))?$/)) { ops.push({ op: 'add', key: 'c:move', kind: 'company', place: m[1] ? clean(m[1]) : null, mins }); continue; }
    if (m = s.match(/^(?:(.+?)(?:'s| is|'m| am)? )?(?:going |need a )?(?:at |on )?(?:a )?(10-1|10-100|10-2|10-200)$/)) { const w = (m[1] && !/^i\b/.test(m[1]) && person(m[1])) || speaker; ops.push({ op: 'where', who: w, place: '10-1' }); continue; }
    if (m = s.match(/\beyes on (.+)$/) || s.match(/^has any(?:one|body) seen (.+)$/) || s.match(/^(?:where(?:'s| is)|what's) (.+?)(?:'s 20)?$/)) { const w = person(m[1]); if (w) { ops.push(move(w, { find: true, mins })); continue; } }
    if (m = s.match(/^(.+?) (?:needs?|wants?) (.+)$/)) { const w = person(m[2]); if (w && !/^(i|we)$/.test(m[1])) { ops.push(move(w, { place: clean(m[1]), mins })); continue; } }
    if (m = s.match(/^(?:.*\b)?(\d+) (?:more )?(?:min(?:ute)?s? )?(?:with|on|for) (.+)$/)) { const w = person(m[2]); if (w) { if (!acked) ops.push({ op: 'add', key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins: +m[1] }); else ops.push({ op: 'none' }); continue; } }
    if (m = s.match(/^(?:.*?\b)?(?:walking|flying|bringing|sending|driving) (.+?)(?: (?:in|over))?(?: to (.+))?$/)) {
      const w = person(m[1]); if (w) { ops.push({ op: 'take', key: 'p:' + w.toLowerCase(), by: speaker }, { op: 'where', who: w, place: m[2] ? clean(m[2]) : null, moving: true }); continue; }
    }
    if (/^(?:i'm )?(?:flying in|on it|on the way|got it|i got it|i've got it|on my way)$/.test(s)) { ops.push({ op: 'take', by: speaker }); continue; }
    if (m = s.match(/^(.+?)(?: is| are|'s)? (?:traveling|travelling|on the way|flying in|walking|stepping out|leaving)(?: of .+| to (.+))?$/)) {
      const w = person(m[1]); if (w) { ops.push({ op: 'take', key: 'p:' + w.toLowerCase(), by: speaker }, { op: 'where', who: w, place: m[2] ? clean(m[2]) : null, moving: true }); continue; }
      ops.push({ op: 'take', key: 't:' + clean(m[1]), by: speaker }); continue;
    }

    // 4. Schedule. Acknowledging a time never adds a second strip.
    if (mins && /^(lunch|dinner|wrap)( is)?$/.test(s)) { ops.push({ op: 'add', key: 's:' + s.split(' ')[0], kind: 'time', what: s.split(' ')[0], mins }); continue; }
    if (m = s.match(new RegExp(`^(?:new time on (.+?),? (?=pickup|call|lunch|rehearsal))?(?:.*?\\b)?${SCHED}\\b.*?\\b(?:to|at|is|now|for|until)\\s+(?:now |at |pushed to )?${TIME}$`))) {
      const what = m[2].replace(/^(crew )?call$/, 'call time'); const w = m[1] ? person(m[1]) : null;
      ops.push({ op: 'add', key: `s:${what}${w ? ':' + w.toLowerCase() : ''}`, kind: 'time', what, who: w, at: cleanTime(m[3]), moved: /push|mov|now|new|bump/.test(s), tomorrow: tomorrow, quiet: acked });
      continue;
    }
    if (m = s.match(new RegExp(`\\bback (?:in )?(?:at )?${TIME}$`))) { ops.push({ op: 'add', key: 's:back in', kind: 'time', what: 'back in', at: cleanTime(m[1]) }); continue; }

    // 5. The state of the set.
    const st = STATES.map(([re, name]) => [s.search(re), name]).filter(x => x[0] >= 0).sort((a, b) => b[0] - a[0])[0];
    if (st) { ops.push({ op: 'state', state: st[1] }); continue; }

    // 6. Asks.
    if (m = s.match(/^(?:tell|let) (?!me\b|us\b|it\b|.* it$)(.+?)(?: know)?$/)) { ops.push({ op: 'add', key: 'n:' + clean(m[1]), kind: 'tell', what: pretty(clean(m[1])), by: toWho }); continue; }
    if (m = s.match(/^(?:please )?(?:can (?:i|we|someone|somebody|you) (?:please )?(?:get|have|bring in|bring|send|run|fly in|fly|(?:go )?(?:get|grab|find))(?: me)?|(?:i |we )?need(?! to\b)|take|run|bring in|bring|walk|send|fly in|fly|(?:go )?(?:get|grab|find)|invite|move)(?: me)? (.+?)(?: (?:in|over))?(?: (?:to|at|on|for|in|from) (.+))?$/)) {
      if (/ from [^ ]/.test(s) && m[2]) m[2] = null;
      const w = person(m[1]), place = m[2] ? at(m[2]) : null;
      ops.push(w ? move(w, { place: place || 'set', mins }) : thing(m[1], { place: place || (/\b(fly|bring) in\b/.test(s) ? 'set' : speaker), mins })); continue;
    }
    if (m = s.match(/^(?!you\b|they\b|it\b|this\b|that\b|what\b|who\b|nobody\b)(.+?) (?:needs?|wants?) (?!to )(.+?)(?: (?:to|at|on|in) (.+))?$/)) {
      const w = person(m[1]); ops.push(thing(m[2], { place: m[3] ? at(m[3]) : at(m[1]), who: m[3] ? w : null, mins })); continue;
    }
    ops.push({ op: 'none' });
  }
  return ops;
}

const later = (t, mins) => { const [, h, m = 0, half] = t.match(/^(\d+)(?::(\d+))?(?: ([AP]M))?$/) || []; if (!h) return t; const all = +h * 60 + +m + mins; return `${(Math.floor(all / 60) - 1) % 12 + 1}:${String(all % 60).padStart(2, '0')}${half ? ' ' + half : ''}`.replace(':00', ''); };
export function deptsFor(it) {
  if (it.kind === 'lock') return ['locations'];
  if (it.kind === 'left' || it.kind === 'pace' || it.key === 'j:phones' || it.kind === 'spin' || it.kind === 'scene' || it.kind === 'wait') return ['all'];
  if (it.kind === 'mic') return ['sound', 'talent'];
  if (it.kind === 'fetch') return ['transpo', 'talent'];
  const d = new Set(it.who && it.kind !== 'time' ? ['talent'] : []);
  if (it.by && it.by !== it.who) for (const [re, dep] of PLACE_DEPT) if (re.test(it.by)) d.add(dep);
  const hay = [it.what, it.place, it.kind === 'delay' || it.kind === 'ask' ? it.who : ''].filter(Boolean).join(' ');
  for (const [re, dep] of PLACE_DEPT) if (re.test(hay)) d.add(dep);
  if (it.who && it.kind === 'time') d.add('talent');
  if ((it.kind === 'time' && !it.who) || it.kind === 'alert') return ['all'];
  return [...d];
}

// `cast` is who "first team" means today.
export function createBoard(names = [], cast = []) {
  const b = { names, cast, state: null, stateAt: null, open: [], done: [], where: {}, log: [], ctx: { names } };
  let id = 0, lastKey = null;
  // "The apple boxes" should match "two apple boxes".
  const find = key => { const i = b.open.findIndex(x => x.key === key); return i >= 0 || !/^t:./.test(key || '') ? i : b.open.findIndex(x => x.key.startsWith('t:') && x.key.endsWith(' ' + key.slice(2))); };
  b.hear = (text, speaker, at) => {
    // After a few calls about other things, "her" could be anyone.
    const names2 = b.ctx.last; b.ctx.age = (b.ctx.age || 0) + 1; if (b.ctx.age > 4) b.ctx.last = null;
    const ops = parse(text, speaker, b.ctx).filter((o, _, all) => !(o.op === 'take' && !o.key && all.some(x => x.op === 'state'))).filter(o => !(o.op === 'add' && /^(?:you|it|them|that|this|me|us|him|her|she|he|they|your .+)$/.test(o.what || '')));
    if (b.ctx.last && (b.ctx.last !== names2 || new RegExp(`\\b(?:${b.ctx.last}|her|him|she|he|they|them)\\b`, 'i').test(text))) b.ctx.age = 0;
    let changed = false;
    // Where each person was already headed, so "Nora landed" and "walking her over" know the place.
    const headed = Object.fromEntries(b.open.filter(i => i.kind === 'move' && i.place).map(i => [i.who.toLowerCase(), i.place]));
    for (const o of ops) {
      if (o.op === 'where' && (o.guess || (o.moving && !o.place))) o.place = headed[o.who.toLowerCase()] || (cast.map(c => c.toLowerCase()).includes(o.who.toLowerCase()) && headed['first team']) || o.place;
      if (o.op === 'state') { b.state = o.state; b.stateAt = at; changed = true; }
      if (o.op === 'where') {
        const who = o.who === 'first team' && cast.length ? cast : [o.who];
        for (const w of who) {
          if (o.place === null && !o.moving && !o.ready) delete b.where[w]; else b.where[w] = { place: o.place || (o.ready && b.where[w]?.place) || null, moving: !!o.moving, ...(o.doing ? { doing: true } : {}), ...(o.ready ? { ready: true } : {}), at };
          if (!o.moving && !o.ready) { sweep('s:pickup:' + w.toLowerCase(), at); sweep('e:' + w.toLowerCase(), at); if (o.place === 'set') sweep('d:' + w.toLowerCase(), at); }
        }
        for (const w of who) { sweep('q:' + w.toLowerCase(), at); if (o.place === 'wrapped') sweep('r:' + w.toLowerCase(), at); }
        changed = true;
      }
      if (o.op === 'add') {
        if (/^[de]:/.test(o.key)) sweep('q:' + o.key.slice(2), at);
        const { op, quiet, ...it } = o; const i = find(it.key);
        if (quiet && i >= 0) continue;
        if (i >= 0) {
          const old = b.open[i];
          // "Lunch is at 1" and then "lunch is pushed 30 minutes" makes 1:30.
          if (it.push && old.at) { it.at = later(old.at, it.push); it.moved = true; it.push = null; }
          else if (it.push && old.push) it.push += old.push;
          if (it.at) delete old.push;
          if (it.kind === 'power') old.on = it.on;
          if (it.kind === 'time') { if (it.at) delete old.mins; else delete old.at; }
          for (const k in it) if (it[k] != null && it[k] !== '') old[k] = it[k];
          old.heard += old.at0 === at ? '' : ' ' + text; old.t = at; old.depts = deptsFor(old);
        } else b.open.unshift({ id: ++id, ...it, heard: text, from: speaker, t: at, at0: at, depts: deptsFor(it) });
        lastKey = it.key; changed = true;
      }
      if (o.op === 'take') {
        const i = find(o.key || lastKey);
        if (i >= 0 && b.open[i].kind !== 'time') { b.open[i].by = o.by; b.open[i].taken = true; changed = true; }
      }
      if (o.op === 'with' && o.key === undefined && !b.open.some(x => x.key === 'p:' + o.who.toLowerCase())) { b.where[o.who] = { ...(b.where[o.who] || { place: null, moving: false }), by: o.by, at }; changed = true; }
      if (o.op === 'amend') {
        // Another call may have come in between, so look for the same thing by name first.
        const noun = o.what.split(' ').pop(), same = b.open.findIndex(x => x.kind === 'item' && x.what.split(' ').pop() === noun), i = same >= 0 ? same : find(lastKey), it = b.open[i], n = new RegExp(`^(?:${Object.keys(NUM).join('|')}|\\d+)`);
        if (it?.kind === 'item') { it.what = n.test(o.what) && !/ /.test(o.what) ? `${o.what} ${it.what.replace(n, '').trim()}` : o.what; it.art = ''; it.key = lastKey = 't:' + it.what; changed = true; }
        else if (it?.kind === 'move' && /^[a-z ]+$/.test(o.what)) { it.place = o.what; changed = true; }
      }
      if (o.op === 'drop') { const i = find(o.key || lastKey); if (i >= 0) { b.open.splice(i, 1); changed = true; } else if (o.otherwise) { b.open.unshift({ id: ++id, ...o.otherwise, heard: text, from: speaker, t: at, at0: at, depts: ['grip', 'props'] }); lastKey = o.otherwise.key; changed = true; } }
      if (o.op === 'clear') {
        let i = find(o.key); if (o.place && i >= 0 && b.open[i].place !== o.place) i = -1;
        if (i >= 0) { const [it] = b.open.splice(i, 1); b.done.unshift({ ...it, doneAt: at }); changed = true; }
        const d = find(o.key.replace(/^p:/, 'd:'));
        if (o.key.startsWith('p:') && d >= 0) b.done.unshift({ ...b.open.splice(d, 1)[0], doneAt: at });
      }
    }
    // Lunch and breaks finish their own strips.
    if (b.state === 'lunch' && ops.some(o => o.state === 'lunch')) sweep('s:lunch', at);
    if (ops.some(o => o.state === 'back')) sweep('s:back in', at);
    if (ops.some(o => ['rolling', 'up'].includes(o.state))) sweep('s:rolling', at);
    if (ops.some(o => o.state === 'rolling')) sweep('z:wait', at);
    if (ops.some(o => o.op === 'where' && o.place === 'set')) for (const o of ops) if (o.who) { sweep('z:wait', at); sweep('g:' + o.who.toLowerCase(), at); }
    if (ops.some(o => o.state === 'rehearsal')) sweep('s:rehearsal', at);
    b.log.unshift({ id: ++id, text, speaker, at, changed });
    return { ops, changed };
  };
  const sweep = (key, at) => { const i = find(key); if (i >= 0) b.done.unshift({ ...b.open.splice(i, 1)[0], doneAt: at }); };
  b.finish = (itemId, at) => { const i = b.open.findIndex(x => x.id === itemId); if (i >= 0) b.done.unshift({ ...b.open.splice(i, 1)[0], doneAt: at }); };
  return b;
}
