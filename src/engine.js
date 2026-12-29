// Turns one radio call into a list of ops. board.js applies them. No AI, no network, no dependencies.

import { actors } from './actors.js';
import { DEPTS, everyday, urgent } from './calls.js';
import { plainly } from './plainly.js';
import { NUM, NUMS, TIME, incidents, notHome, KIN, clean, cleanTime, esc, nameKey, showName } from './shared.js';

const HOURS = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve', PAST = { fifteen: 15, twenty: 20, thirty: 30, forty: 40, 'forty five': 45, 'forty-five': 45 };

// People a call can be about, besides the names on your crew list.
const GROUPS = ['first team', 'second team', 'talent', 'background', 'everybody', 'everyone'];
// Jobs people ask for by title.
const ROLES = ['director', 'producer', 'first ad', 'second ad', 'key pa', 'dp', 'gaffer', 'key grip', 'script supervisor', 'scripty', 'stunt coordinator', 'location manager'];
const PRONOUN = /^(her|him|them|she|he|they)$/;

// "This is the martini", "we're on the Abby", "martini up". Not "I'll have a martini."
const LAST = shot => new RegExp(`(?:^|, |\\b(?:(?:this|that|it|here)(?: one)?(?:'s| is)|we(?:'re| are)(?: on)?|on) (?:the |our )?)${shot}(?: shot)?(?: is|'s)?(?: up| now| next)?(?=$|,)`);
// "Rolling on this one", "sound rolling", "B cam's rolling". Not "a rolling cart" or "rolling on the floor".
const CAM = '(?:sound|audio|picture|cameras?|[a-d] cam(?:era)?)';
const ROLLING = new RegExp(`(?:^|, |\\band )(?:(?:we(?:'?re| are)|${CAM}(?: is| are|'s)?) )?(?:(?:keep|still|now|all|both|back) )*(?:rolling|speeding)(?=$|,| rolling\\b| (?:again|now|sound|cameras?(?: now)?)(?:$|,)| on (?:(?:this|that|the|both|another) )?(?:next )?(?:one|rehearsal|take|picture|${CAM})\\b)`);

// States of the set. If a call names two, the last one said wins.
const STATES = [
  [/\bpictures?(?:'s| is)? up\b|^quiet\b|\bquiet on set$|\bstand by to roll\b|\babout to roll\b|^going for (?:a take|picture)$|^(?:okay |alright )?this is picture$|^rolling soon\b/, 'up'], [/^(background )?action$/, 'action'], [/\b(break|breaking|broken|break the crew) (?:everybody |everyone |the crew |us )?for lunch$/, 'lunch'], [/^(?:everybody |everyone |nobody |no one )(?:stay put|hold|freeze|hold still|moves?|leaves?)(?: yet)?$|^stay put$|^hold(ing)?\b(?! on\b| (?:is|has|needs)\b)|^wait for (it|my cue|the cue)$/, 'hold'], [/\broll (sound|camera)\b/, 'rolling'], [/^(?:we(?:'re| are)|all) clear\b/, 'clear'], 
  [LAST('martini'), 'martini'], [/^(?:this is )?the window(?: shot)?$/, 'martini'], [LAST('abby(?: singer)?'), 'abby'], [/^this (?:shot|one) and one more$/, 'abby'], [/\b(that'?s|it'?s) a wrap\b(?! (?:on|for) (?!today|tonight|the (?:day|night|week)|us|everybody|everyone))|\bwe(?:'re| are) wrapped$/, 'wrap'],
  [/\b(check|checking) the gate\b/, 'gate'], [/\bgate(?: is|'s) (good|clean|clear)\b/, 'moving'], [/\b(last looks|final checks|final touches|last touches)\b|^(?:finals|touches)$/, 'lastlooks'], [/\block it up\b/, 'locked'],
  [ROLLING, 'rolling'], [/^(and )?cut(ting)?\b|\bthat'?s a cut\b/, 'cut'],
  [/\b(back to ones?|back to first marks|reset(ting)?(?! (?:the|that|those|these|my|his|her|your|their|\w+'s) )|going again|first positions|one more take|same thing one more time)\b|^(and )?(?:one|1) more( time)?( for safety)?$/, 'reset'],
  [/^((?:sound|camera) )?speeds?$|^roll it$/, 'rolling'], [/^we(?:'re| are) (?:all )?locked( up)?$|^lock ?ups? (?:is|are|'s) (?:set|good|in place)$/, 'locked'], [/\b(?:relight|relighting|resetting lights)\b/, 'relight'], [/^(?:we(?:'re| are) )?(?:resuming|starting back up)$/, 'back'], [/\b(?:turn|flip)(ing|ped|ped|ed)? around( on .+)?$|\bflipping around\b/, 'turn'], [/^(?:everybody |everyone )?take (?:five|ten|fifteen|twenty|5|10|15|20|30)$|^break for (?:\w+)(?: minutes?)?$|^(?:we(?:'re| are) )?on a (?:\d+ minutes? |short |quick )?break$/, 'break'], [/^(?:take it |back |going )?from the top$/, 'reset'], [/^(private |blocking |marking )?rehearsal(?:'s| is)? up$|^(private|blocking|marking) rehearsal$/, 'rehearsal'],
  [/^(this is a |we(?:'re| are) a )?closed set\b|^(?:(?:we )?need |can we have )the room$|^(?:only )?essential (?:crew|personnel) only|^only essential (?:crew|personnel)|^clear the set$|^(?:everybody|everyone) off (?:the )?set$/, 'closed'], [/\blunch (has been|is) called$|\bon (a )?\d+ minutes? lunch$/, 'lunch'], [/\bmoving on\b|\bnew deal\b/, 'moving'],
  [/\bthat'?s lunch\b|\bwe(?:'re| are) (at|on) lunch\b/, 'lunch'], [/^(and )?(we|everybody|everyone|company|the company|crew)(?:'re|'s| are| is) back\b/, 'back'],
];

const SCHED = '(first shot|lunch|dinner|second meal|last man|call time|crew call|call|wrap|pickup|stunt rehearsal|rehearsal|safety meeting|company move|grace)';

// "Quarter to one" is 12:45, and "ten past six" is 6:10. Not "five to ten minutes".
const MINS = { quarter: 15, five: 5, ten: 10, twenty: 20, 'twenty five': 25, 'twenty-five': 25 };
const PAST_TO = new RegExp(`(?<=\\b(?:at|is|to|until|till|by|around|about|now) )(?:an? )?(${Object.keys(MINS).reverse().join('|')}|5|10|20|25) (to|till?|of|before|past|after) (${HOURS}|1[0-2]|[1-9])( ?[ap]\\.?m\\b)?(?=$|[.,?!;]| (?:and|but|then|today|tomorrow|tonight|now|instead|please|everybody|everyone|guys)\\b)`, 'gi');

function pieces(text) {
  text = incidents(text).join('; ').replace(/\b(get|bring|take) ([^;.!?]+?) from ([^;.!?]+?) and bring it to /gi, '$1 $2 to ')
    .replace(/^(?:i |we )?need (.+?) (at [^,]+), (?:scratch|strike) that, (.+?) instead[.!]?$/i, 'need $3 $2')
    .replace(/^(picture's up) in \w+, cancel that, make it (\w+)$/i, '$1 in $2')
    .replace(/^(hold [^,;.!?]+), not [^,;.!?]+(?=[;.!?]|$)/i, '$1')
    .replace(/,\s+just (?=bring |send |get )/gi, '. ')
    .replace(/^not rolling, (?:just )?/i, '')
    .replace(/, (?:we're )?going again\b/i, '. going again')
    .replace(/^(cut), (hold )/i, '$1. $2')
    .replace(/\b(at|is) (?:midnight|noon)(?: tonight)?\b/gi, x => /midnight/i.test(x) ? 'at 12 AM' : 'at 12 PM')
    .replace(PAST_TO, (_, m, way, h, half = '') => { const n = MINS[m.toLowerCase()] ?? +m, on = NUM[h.toLowerCase()] ?? +h, late = /past|after/i.test(way);
      // Ten to twelve AM is still PM.
      if (half && !late && on === 12) half = /a/i.test(half) ? ' PM' : ' AM';
      return (late ? `${on}:${String(n).padStart(2, '0')}` : `${on === 1 ? 12 : on - 1}:${60 - n}`) + half; })
    .replace(new RegExp('\\b(' + HOURS + ') (' + Object.keys(PAST).join('|') + ') (?=[ap]m\\b)', 'gi'), (_, h, m) => NUM[h.toLowerCase()] + ':' + PAST[m.toLowerCase()] + ' ');
  return text.replace(/((?:^|[.?!;]\s+)(?:scene|slate|ready|insert|pickup)\b[^.?!;]*?),\s+(?=take\b)/gi, '$1 ')
    .replace(/[’‘]/g, "'").replace(/\b(lunch|call time|call|dinner|wrap|pickup)'s\b/gi, '$1 is').replace(/(?<=\w)-(?=minutes?\b)/gi, ' ').replace(/\b([ap])\.m\./gi, (x, p, i, line) => p.toUpperCase() + (/^ (?!tomorrow\b|today\b)/i.test(line.slice(i + x.length)) ? 'M.' : 'M')).replace(new RegExp(`\\b(${HOURS}) (?=[ap]m\\b)`, 'gi'), h => `${HOURS.split('|').indexOf(h.trim().toLowerCase()) + 1} `).replace(/\bstand in(?=s?\b(?! for))/gi, 'stand-in').replace(/, (?=(?:first|second) team\b)/gi, '. ').replace(/\bmake up\b(?! (?:for|the|your))/gi, 'makeup').replace(/\b(lunch) (?=back (?:in )?at \d)/gi, '$1. ')
    .replace(/\s+(?=(?:hair|makeup|wardrobe|camera|props|sound|grip) (?:needs?|wants?)\b)/gi, '. ')
    .replace(/\b(cut|good|clean)\s+(?=going again|moving on|back to one|reset|check)/gi, '$1. ')
    .replace(/\s+(?=(?:walking|flying|bringing|sending|driving) (?:her|him|them) (?:to|in|over)\b)/gi, '. ')
    .split(/(?<=[.?!;])\s+|,?\s+(?:and|but|also)\s+(?=(?:i|i'm|we|we're|she|he|they|lunch|dinner|call|wrap|tell|let|bring|take|send|get|grab|need|have)\b)|,?\s+and\s+(?=(?!makeup\b)\S+ needs\b)|,\s+(?=(?:rolling|moving on|back to one|going again|check the gate|checking the gate)\b)|(?<=\S \S+),\s+(?=\S+ (?:is|has) (?:with )?(?:her|him|them)\b)|(?<=\S \S+),\s+(?=(?:tell|let|bring|take|bringing|heading|walking|she|he|they|we|someone|somebody|i|cut|hold|back in|back at|need|can|send|get|give|cover|everyone inside|breakfast|(?:\d+|two|three|five|ten|fifteen|twenty) minutes? to)\b)/i)
    .map(s => s.trim()).filter(s => /[^.?!;,\s]/.test(s));
}

// "Send Nora to set, Elias to hair and Mina to camera" is a call for each of them.
function eachTrip(p, people) {
  const [, verb = '', list] = p.replace(/[.?!]+$/, '').match(/^((?:(?:can|could) (?:you|we|someone|somebody) )?(?:please )?(?:send|take|bring|walk|get|run|move) )?(.+)$/i), trips = [];
  let held = '';
  // Where they're coming from doesn't matter.
  for (const bit of list.replace(/\bhair and makeup\b/gi, 'hair & makeup').replace(/ from (?:(?! to |, | and ).)+(?= to )/gi, '').split(/,\s+(?:and )?|\s+and\s+/i)) {
    held += (held && ' and ') + bit;
    if (/ to /i.test(bit)) { trips.push(held); held = ''; }
  }
  // "And lock up the door" on the end is a call of its own.
  held = held.replace(/^then /i, '');
  const after = /^(?:lock|hold|tell|let|get|grab|find|check|call|turn|kill|open|close|watch|clear) \w/i.test(held) ? [held] : [];
  if ((held && !after.length) || trips.length + after.length < 2 || !trips.length || trips.some(t => / from /i.test(t) || t.split(/ to /i).length !== 2)) return null;
  // With no "send" or "bring", it has to be about people.
  if (!verb && !trips.every(t => people.some(n => t.toLowerCase().startsWith(n + ' ')))) return null;
  // "Two chairs to set and three to hair" is three chairs. "And then to base camp" is a second stop, so keep the first.
  const noun = trips[0].match(/^(\w+) (.+?) to /i), number = w => NUM[w.toLowerCase()] || /^\d+$/.test(w);
  return trips.filter(t => !/^(?:and )?(?:then|back|over|then back|to)\b/i.test(t)).map(t => verb + (noun && number(noun[1]) ? t.replace(/^(\w+) to /, (all, n) => number(n) ? `${n} ${/^(?:one|1)$/i.test(n) ? noun[2].replace(/s$/, '') : noun[2]} to ` : all) : t).replace('hair & makeup', 'hair and makeup')).concat(after);
}

// "Take Nora and Elias to set" is two calls, one for each of them.
function everyoneNamed(list, people) {
  const who = people.map(esc).join('|'), pair = new RegExp(`\\b(?:both )?(${who}) and (${who})\\b`, 'i');
  return list.flatMap(p => {
    const delays = p.match(/^(?:i |we )?need (\w+) (?:more )?minutes? with (.+?) and (\w+) (?:minutes? )?with (.+)$/i);
    if (delays) return [delays[2] + ' needs ' + delays[1] + ' minutes', delays[4] + ' needs ' + delays[3] + ' minutes'];
    const both = x => { const m = x.match(pair); return m ? [x.replace(m[0], m[1]), x.replace(m[0], m[2])] : [x]; }, trips = eachTrip(p, people);
    if (trips) return trips.flatMap(both);
    return both(p); });
}

// A wrong answer is worse than none. If what it found reads like half a sentence, it didn't understand the call.
const LOOSE = /\b(?:i|we|you|he|she|it|they|me|us|them|is|are|was|were|we're|you're|it's|before|after|because|until|unless|while|off|shut|empty|open|tell|asking|if|so|but|when|where|who|how|why|what|don't|doesn't)\b/;
const garbled = (o, speaker) => {
  if (o.op !== 'add' && o.op !== 'where') return false;
  if (/^(?:tell|time|warn|alert|lock|power|scene|cover|job)$/.test(o.kind)) return false;
  // "I need a ladder" goes to whoever said it, even when that's "You".
  const place = o.place === speaker ? '' : (o.place || '').toLowerCase(), what = (o.what || '').toLowerCase();
  return LOOSE.test(place) || place.split(' ').length > 5 || (o.kind === 'item' && (!what || LOOSE.test(what) || what.split(' ').length > 7 || /^(?:to|for|with|by|from|out) /.test(what)));
};

const BRITISH = [
  [/\b(?:the )?unit base\b/gi, 'base camp'], [/\b(?:the )?(?:[Ss]upporting artists?|SAs)\b/g, 'background'], [/\b(?:the )?crafties\b/gi, 'crafty'], [/\bcostume(?= (?:needs?|to|is|are|wants?)\b)|\b(?<=(?:to|in|at|with) )costume\b(?! \w)/gi, 'wardrobe'],
  [/\ba spark\b/gi, 'an electrician'], [/\b(?:the )?sparks\b/gi, 'electric'], [/\b(?:can|could) a runner\b/gi, 'can someone'], [/\brunner(s?)\b/gi, 'PA$1'],
  [/^(?:and |okay,? )?(?:we're |we are )?turn(?:ing)?(?: |-)?over[.! ]*$/i, 'rolling'], [/^(?:we're |we are )turning[.! ]*$/i, 'rolling'], [/^stand by to (?:shoot|turn over)\b/i, 'stand by to roll'],
  [/\b(at|to|until|is) half (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)\b/gi, '$1 $2 thirty'], [/\b(?:going to|popping to|on|in) the loo\b/gi, '10-1'],
];

const NOTHING = [{ op: 'none' }];

/** Turn one radio call into a list of ops. */
export function parse(text, speaker = 'You', ctx = {}) {
  // Longest first, so "Sam B" isn't mistaken for "Sam".
  const shown = new Map(); for (const n of ctx.names || []) if (nameKey(n) && !shown.has(nameKey(n))) shown.set(nameKey(n), showName(n));
  const names = [...shown.keys()].sort((a, b) => b.length - a.length);
  speaker = shown.get(nameKey(speaker)) || speaker;
  // The dots in "A.J." and "Mr. K" aren't the end of a sentence.
  text = text.replace(/[’‘]/g, "'");
  for (const n of ctx.names || []) if (n.includes('.') && nameKey(n)) text = text.replace(new RegExp(`(?<![\\w.])${n.trim().split('.').map(x => esc(x)).join('\\.?')}(?!\\w)`, 'gi'), n.trim().replace(/\./g, ''));
  // How it's said in Britain, Australia and Canada.
  text = text.replace(/\b(?:does |has |do )?any(?:one|body) (?:have|got|has) eyes on (?=(?:the|a|an|my|our)\b)/i, 'find ').replace(/\blet 'er rip\b/gi, '');
  text = text.replace(/\bh ?m ?u\b/gi, 'hair and makeup').replace(/\bmake-up\b/gi, 'makeup');
  text = notHome(text).replace(/\bmedics\b/gi, 'medic').replace(/\b(hold|stop) all (?=(?:the )?traffic\b)/gi, '$1 ');
  for (const [r, us] of BRITISH) text = text.replace(r, us);
  text = text.replace(/\b(?:the |our )?(?:actors|cast)\b(?! (?:list|number|trailer|tent|is on the))/gi, 'first team').replace(/\b(?:the |our )?(?:extras|bg)\b/gi, 'background').replace(/\b(?:the |our )?stand[- ]ins\b/gi, 'second team');
  // "Background, we need you on set."
  text = text.replace(/\b(first team|second team|background), (?!thank)(.*?)\b(?<!thank )you\b/gi, '$2$1');
  let actions = everyoneNamed(pieces(text), [...GROUPS, ...names]).flatMap(piece => {
    if (/^\W*(?:scene|slate|ready|insert|pickup)\b.*\btake\b/i.test(piece)) return NOTHING;
    const make = p => { const r = read(p, names, speaker, ctx, shown); return r.some(o => garbled(o, speaker)) ? NOTHING : r; };
    const ops = make(piece);
    if (!ops.every(o => o.op === 'none' && !o.no) || !/, \S/.test(piece) || /^(copy|10-4)\b/i.test(piece)) return ops;
    // The whole thing didn't make sense, so try it one comma at a time.
    const bits = piece.split(/, /).flatMap(make).filter((o, _, all) => !(o.op === 'take' && !o.key && all.some(x => x.op === 'state')));
    return bits.some(o => o.op !== 'none') ? bits : ops;
  });
  // "Medic clear, can you confirm?" isn't clear until somebody says so.
  const doubt = /(?<!\bi )(?<!\bwe )\b(?:can|could|please|need|someone|somebody|anyone|anybody)\b[^.!?]*\bconfirm\b|\bconfirm\?/i.test(text) || (text.match(/[^.!?]*\?/g) || []).some(q => /\b(?:clear|cleared|out|over|handled|false alarm)\b/i.test(q));
  if (doubt) actions = actions.filter(o => o.op !== 'over' && !(o.op === 'clear' && /^a:(?:medic|fire|smoke)/.test(o.key)));
  // "Man down, send help": the medic is the help.
  if (actions.some(o => o.kind === 'alert' && /^(?:medic|fire)$/.test(o.what))) actions = actions.filter(o => !(o.kind === 'item' && /^(?:more )?help$/.test(o.what)));
  // "Elias isn't breathing, get a medic to stage four" describes one patient.
  const medics = actions.filter(o => o.what === 'medic' && o.kind === 'alert');
  if (medics.length === 2 && !/[.?!;]\s/.test(text) &&
      /(?:,\s*| and )(?:get|send|call|bring) (?:a |an |the )?(?:medic|ambulance)\b|^(?:need |we need |call |send )?(?:an? )?(?:medic|ambulance) (?:to|at|outside|in|by)\b[^,]*,\s+[^,]+\b(?:breathing|breathe|collapsed|bleeding|choking|fainted)\b/i.test(text)) {
    const patient = medics.find(o => o.who && !o.place), site = medics.find(o => !o.who && o.place);
    if (patient && site) {
      patient.place = site.place;
      return actions.filter(o => o !== site);
    }
  }
  return actions;
}

function read(piece, names, speaker, ctx, shown) {
  const people = [...GROUPS, ...names];
  const cap = p => shown.get(p) || p;
  const person = raw => {
    const p = clean(raw);
    if (PRONOUN.test(p)) return /^(them|they)$/.test(p) && !GROUPS.includes(ctx.last) && !/ and |^everyone/.test(ctx.last || '') ? null : ctx.last || null;
    const hit = people.find(x => p === x) || people.find(x => p.startsWith(x + ' ') || p.endsWith(' ' + x));
    if (hit) return ctx.last = cap(hit);
    const role = ROLES.find(x => p === x); if (role) return ctx.last = 'the ' + role.replace(/\b(ad|pa|dp)$/, x => x.toUpperCase());
    return null;
  };
  const at = raw => { const keep = ctx.last, p = person(raw); if (!p) ctx.last = keep; return p || clean(raw).replace(/^(that|this|those|these) /, ''); };
  const move = (who, extra) => ({ op: 'add', key: 'p:' + who.toLowerCase(), kind: 'move', who, ...extra });
  const mine = speaker === 'You' ? 'your' : speaker + "'s";
  const pretty = t => names.reduce((x, n) => x.replace(new RegExp(`\\b${esc(n)}\\b`, 'g'), cap(n)), t).replace(/\bpa(s?)\b/g, 'PA$1').replace(/\bac\b/g, 'AC').replace(/\bc-(stands?|47s?)\b/g, 'C-$1').replace(/\b(first|second) ad\b/g, '$1 AD').replace(/\bmy\b/g, mine);
  const thing = (what, extra) => ({ op: 'add', key: 't:' + clean(what), kind: 'item', what: pretty(clean(what)), art: /^(his|her|their|my) /.test(what) ? 'the ' : (what.match(/^(the|an?|some) /) || [''])[0], asker: speaker, ...extra });

  // "Elias overslept, he's leaving now." Whoever is named in this call is who "he" means.
  let rest = piece.toLowerCase();
  const named = people.map(p => { const r = new RegExp(`(?<![\\w-])${esc(p)}(?![\\w-])`, 'g'), i = rest.search(r); rest = rest.replace(r, x => '#'.repeat(x.length)); return [p, i]; }).filter(x => x[1] >= 0).sort((a, b) => b[1] - a[1])[0];
  if (named) ctx.last = cap(named[0]);
  const asks = /\?[.!?]*$/.test(piece), raw = piece.replace(/[.?!;,]+$/, '').trim(), number = w => NUM[w];

  // Numbers as digits, and no hellos or goodbyes.
  let s = raw.toLowerCase().replace(/\b(a )?half (an |a )?hour\b/g, '30 minutes').replace(/\b(an|one) hour\b/g, '60 minutes').replace(/\bten[ -]one[ -]hundred\b/g, '10-100').replace(/\bten[ -]one\b/g, '10-1').replace(/\bo'clock\b/g, '')
    .replace(new RegExp(`\\b(?:${NUMS})\\b(?= (?:more )?(?:min|mins|minutes?)\\b| more (?:with|on|for)\\b| out\\b(?! of)| away\\b| more in the chair)|(?<=\\bneeds? )(?:${NUMS})(?= more$|$)|(?<=\\b(?:in|her|his|their|him|them|us) )(?:${NUMS})$`, 'g'), number).replace(/\s+/g, ' ')
    .replace(/^(heads up|hey|ok|okay|alright|guys|good morning everybody|careful everybody|careful|let's|please|morning everyone|morning|goodnight everybody|goodnight|okay everybody)[, ]+/, '').replace(/^can (?:i|we) (?:get|have) (hair and makeup|hair|makeup|wardrobe|props|grips?|electric|sound|camera|transpo|locations|catering|crafty) to /, '$1 ')
    .replace(/[, ]+(please|real quick|right now|(?:great|good) (?:day|job|work)(?:,? (?:everybody|everyone))?|for the day|for today|before we (?:roll|shoot|start|go)|between takes|everybody|everyone|guys|thank you|thanks)$/, '').trim();
  const tomorrow = /\btomorrow\b/.test(s); s = s.replace(/ tomorrow$/, '');
  // "Pete, tell catering": drop the name being called.
  const called = s.match(new RegExp(`^(${names.map(esc).join('|') || '~'}), `)), toWho = called ? cap(called[1]) : null;
  // "Base camp, send Nora": the first part is who should act.
  s = called ? s.slice(called[0].length) : s.replace(/^(?:base camp|transpo|locations|wardrobe|props|video village|everybody|everyone|first team)(?: pa)?, (?=\S+ \S)/, '');
  const copy = s.match(/^(copy( that)?|10-4|ten four)\b[, ]*/), acked = !!copy;
  if (copy) s = s.slice(copy[0].length);
  s = plainly(s).replace(new RegExp(`(?<=\\b(?:in|about) )(?:${NUMS})$|\\b(?:${NUMS})(?= minutes?$)`), number)
    // "In ten minutes we need Elias" is "we need Elias in ten minutes". "Lunch is at one thirty" is 1:30.
    .replace(/^in (\w+) minutes?,? (.+)$/, (_, n, rest) => `${rest} in ${NUM[n] || n}`)
    .replace(new RegExp(`(?<=\\b(?:at|(?<!back )to|until|now|is) )(${HOURS})(?:[ -](${Object.keys(PAST).join('|')}))?$`), (_, h, p) => NUM[h] + (p ? ':' + PAST[p] : ''))
    .replace(/ for (?:one|1) more(?: take| time)?$/, '').replace(/ more in the chair$/, ' more minutes');
  if (!s) return NOTHING;

  if (asks && /\b(?:clear|cleared|handled|is out|taken care of|false alarm)\b/.test(s) && /\b(?:fire|smoke|lightning|medic|false alarm)\b/.test(s)) return [{ op: 'none', no: true }];
  const always = urgent(s, person, asks); if (always) return always;
  if (/\b\d{1,2}:[6-9]\d\b|\b(?:2[4-9]|[3-9]\d):\d\d\b/.test(s)) return NOTHING;
  // "Get everyone out" is the opposite of bringing them to set.
  if (/\b(?:get|clear|move|keep|pull|walk) (?:everyone|everybody|people|the crew|the cast|first team|background|them|us|all of \w+) (?:the \w+ )?(?:back |well |all )?(?:out|off|away|back|clear|outside)\b(?! (?:\w+ )?(?:to|in)\b)/i.test(raw)) return [{ op: 'none', no: true }];
  // "Nora needs a jacket, it's cold" is still a jacket. Someone who isn't on the crew is just talk.
  const why = s.match(/^((?:(.+?) )?(?:needs?|wants?|get|bring|grab) .+?),? (?:(?<=, )(?:it's|she's|he's|they're)|because|'?cause)\b/);
  if (why) { if (why[2] && !person(why[2]) && !new RegExp(`^(?:the )?(?:${DEPTS}|we|i)$`).test(why[2])) return [{ op: 'none', no: true }]; s = why[1]; }
  // "Are we rolling?" and "we're not rolling" don't mean rolling.
  if (/\b(not|don't(?! let )|do not|isn't|aren't|hasn't|haven't|didn't|never|can't)\b/.test(s) || (asks && /^(is|are|did|do|does|was|were|have|has (?!any)|am|should|when)\b/.test(s))) return [{ op: 'none', no: true }];
  // "Nora might be in wardrobe" isn't Nora being there.
  if (/\b(?:might|may|could|should|must|supposed to) be (?:in|at|on|here|there|with|by|near|back|ready|done|wrapped|over)\b|\bprobably\b|^(?:maybe|i think|i guess|not sure)\b/.test(raw.toLowerCase()) && !/\b(?:needs?|get|bring|send|wants?|late)\b|\d+ minutes? out$/.test(s)) return [{ op: 'none', no: true }];
  if (new RegExp(`^(?:my|his|her|their|your) (?:\\w+ )?(?:${KIN}|child) `).test(s)) return [{ op: 'none', no: true }];
  if (/^(?:cut the (?!camera|sound)|hold my |need a second to )|\b(?:rehearsing the line|a wrap, (?:on|for))\b/i.test(s) ||
      /\brolling\b.*\btomorrow\b/i.test(raw)) return [{ op: 'none', no: true }];
  if (/\bwill be (?:at|in|on) /i.test(raw)) {
    const eta = s.match(/^(.+?) is (?:at|in|on) (.+?) in (\d+)(?: minutes?)?$/), who = eta && person(eta[1]);
    return who ? [{ op: 'add', kind: 'eta', key: 'e:' + who.toLowerCase(), who, place: clean(eta[2]), mins: +eta[3] }] : NOTHING;
  }
  // "Send Elias from base camp to makeup" is Elias to makeup.
  s = s.replace(/^((?:(?:can|could) (?:you|we|someone|somebody) )?(?:please )?(?:send|bring|take|move|walk|get|run|escort|swing) .+?) from (?:the )?.+? to (?=\S)/, '$1 to ');
  // "We were rolling all night yesterday." A story about set isn't a call.
  const story = /\b(?:yesterday|last (?:week|night|month|year|show|job))\b|^(?:she|he|they|somebody|someone) (?:asked|said|says|told|yelled|keeps?|kept)\b|\barguing\b/.test(s);
  if (story && !/^(?:she|he|they) (?:said|says) (?!what)/.test(s)) return [{ op: 'none', no: true }];
  // "Costume to First AD" is one person calling another, not a trip.
  if (new RegExp(`^(?:hair|makeup|hair and makeup|wardrobe|costume|props|grips?|electric|sound|camera|locations|transpo|art|catering|base|set) (?:to|for) (?:the )?(?:${ROLES.join('|')})$`).test(s)) return [{ op: 'none', no: true }];
  s = s.replace(/^(first|second) team (?:in|up)$/, 'bring $1 team to set').replace(/^hold the (?:red|reds|bell)$/, 'holding').replace(new RegExp(`^(?:i |we )?need (${NUMS}|\\d+)(?: minutes?)? (?:for|with) (hair and makeup|hair|makeup|wardrobe|props|camera|sound|lighting|electric|grip)$`), (_, n, d) => `${d} needs ${NUM[n] || n} minutes`);
  let m, w, mins;
  if (m = s.match(/\bin (\d+)(?: min(?:ute)?s?)?$/)) { s = s.slice(0, m.index).trim(); mins = +m[1]; }

  // m is what the rule found, and w is who it's about. `about` needs a person we know. `is` takes anything.
  const is = r => m = s.match(r);
  const about = r => is(r) && (w = person(m[1]));
  const p = () => 'p:' + w.toLowerCase();
  const add = o => [{ op: 'add', ...o }];
  const goes = place => [{ op: 'take', key: p(), by: speaker }, { op: 'where', who: w, place: place ? clean(place) : null, moving: true }];

  if (mins && about(/^(.+?)(?: is|'s| are) ready$/)) return add({ key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins, readyIn: true });
  // A named search isn't a trip. Keep the search location separate from a destination.
  if (is(/\b(?:eyes on|find) (.+?) (at|near|in|by) (.+)$/) && (w = person(m[1]))) return [move(w, { find: true, search: m[2] + ' ' + m[3] })];
  if (about(/^(.+?) is in (.+?) for (\d+) more minutes?$/)) {
    const place = clean(m[2]);
    return [{ op: 'clear', key: p(), near: place }, { op: 'where', who: w, place }, ...add({ key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins: +m[3] })];
  }
  // 1. Safety comes first, unless the call says it's over.
  if (is(/\b(wet floor|bogey|pedestrian|medic|hurt|injured|injury|live wire|drone|spill)\b(?:.*?\b(?:over|by|at|on|near|to|in) (.+))?$/) && !/\b(clear|cleared|handled|dry|fine|okay)\b/.test(s)) {
    const what = /hurt|injur/.test(m[1]) ? 'medic' : m[1] === 'spill' ? 'wet floor' : m[1];
    return add({ key: 'a:' + what, kind: 'alert', what, place: m[2] ? clean(m[2]) : null });
  }
  if (/^(strike that|scratch that|never ?mind|disregard)( that)?(,.*)?$/.test(s)) return [{ op: 'drop' }];
  // "Cancel the ladder" takes it back. "Lose the ladder" does too, or means take it away if nobody asked for one.
  if (is(/^(?:can we |please )?(cancel|86|lose|strike) (.+)$/)) {
    const what = clean(m[2]);
    if (w = person(m[2])) return [{ op: 'drop', key: p() }];
    return [{ op: 'drop', key: (/^(lunch|dinner|rehearsal)$/.test(what) ? 's:' : 't:') + what, ...(m[1] !== 'cancel' && { otherwise: { key: 'x:' + what, kind: 'strike', what: pretty(what) } }) }];
  }

  const help = { mins, asks, tomorrow, acked, speaker, toWho, last: () => ctx.last, person, at, pretty, move, thing };
  const found = actors(s, raw, help) || everyday(s, raw, help);
  if (found) return found;

  // "Make that three sandbags."
  if (is(/^make (?:that|it) (?:the |an? )?(.+)$/)) return [{ op: 'amend', what: pretty(clean(m[1])) }];

  // 2. Things that are finished.
  if (about(/^(.+?)(?: is|'s)? wrapped$/) || about(/\bwrap (?:on|for) (.+)$/)) return [{ op: 'clear', key: p() }, { op: 'where', who: w, place: 'wrapped' }];
  if (about(/^(?:i have|i've got|i got) (.+)$/)) return [{ op: 'take', key: p(), by: speaker }];
  const landed = is(/^(.+?) (?:just |has |have )?(?:landed|arrived|made it|pulled up|walked in)(?: (?:at|in|on|to) (.+))?$/);
  if (landed && !person(m[1])) return [{ op: 'clear', key: 't:' + clean(m[1]), near: m[2] && clean(m[2]) }, { op: 'clear', key: 'e:' + clean(m[1]) }];
  if ((landed && (w = person(m[1]))) || (!/\b(need|needs|get|bring|send|take|invite|can)\b/.test(s) && about(/^(.+?)(?: is| are|'s) (?:now |back )?(?:in|on|at) (.+)$/))) {
    const place = m[2] ? clean(m[2]).replace(/ chair$/, '').replace(/^chair$/, 'hair') : /pulled up/.test(s) ? 'base camp' : null;
    return [{ op: 'clear', key: p(), near: place }, { op: 'where', who: w, place: place || 'set', guess: !place }];
  }
  if (is(/^(?!all |we\b|we're)(.+?)(?: is| are|'s)? (?:all )?(?:clear|cleared|handled|taken care of)$/)) return [{ op: 'clear', key: 'a:' + clean(m[1]) }];
  if (is(/^(.+?) knows$/)) return [{ op: 'clear', key: 'n:' + clean(m[1]) }];
  if (/^(i'm|i am) back\b/.test(s)) return [{ op: 'where', who: speaker, place: null }];

  // 3. People.
  if (about(/^(.+?)(?: is| are|'s)? (?:running )?(?:about )?(\d+) (?:min(?:ute)?s? )?(?:late|behind)$/)) return add({ key: 'e:' + w.toLowerCase(), kind: 'late', who: w, late: +m[2] });
  if (is(/^(?!i\b|we\b)(.+?)(?: is| are|'s)? (?:about )?(?:eta )?(\d+)(?: min(?:ute)?s?)?(?: (?:away|out))?$/) && (/\beta\b/.test(s) || /\d(?: min(?:ute)?s?)? (?:away|out)$/.test(s))) { w = person(m[1]); return add({ key: 'e:' + (w ? w.toLowerCase() : clean(m[1])), kind: 'eta', who: w || 'the ' + clean(m[1]), mins: +m[2] }); }
  if (is(/^(.+?) (?:needs?|wants?) (\d+)(?: more)?(?: min(?:ute)?s?)?$/)) { w = person(m[1]) || clean(m[1]); return add({ key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins: +m[2] }); }
  if (is(/^(hair and makeup|hair|makeup|wardrobe|props|grip|electric|sound) to (.+)$/)) return [move(m[1], { place: clean(m[2]), mins })];
  if (about(/^(first team|second team|\S+) to (.+)$/)) return [move(w, { place: clean(m[2]), mins })];
  if (is(/^release (.+)$/)) return add({ key: 'r:' + clean(m[1]), kind: 'release', what: person(m[1]) || clean(m[1]) });
  if (is(/^company moved?(?: to (.+))?$/)) return add({ key: 'c:move', kind: 'company', place: m[1] ? clean(m[1]) : null, mins });
  if (is(/^(?:(.+?)(?:'s| is|'m| am)? )?(?:going |need a )?(?:at |on )?(?:a )?(10-1|10-100|10-2|10-200)$/)) return [{ op: 'where', who: (m[1] && !/^i\b/.test(m[1]) && person(m[1])) || speaker, place: '10-1' }];
  if (about(/\beyes on (.+)$/) || about(/^has any(?:one|body) seen (.+)$/) || about(/^(?:where(?:'s| is)|what's) (.+?)(?:'s 20)?$/)) return [move(w, { find: true, mins })];
  if (is(/^(.+?) (?:needs?|wants?) (.+)$/) && (w = person(m[2])) && !/^(i|we)$/.test(m[1])) return [move(w, { place: at(m[1]), mins })];
  if (is(/^(?:.*\b)?(\d+) (?:more )?(?:min(?:ute)?s? )?(?:with|on|for) (.+)$/) && (w = person(m[2]))) return acked ? NOTHING : add({ key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins: +m[1] });
  if (about(/^(?:.*?\b)?(?:walking|flying|bringing|sending|driving) (.+?)(?: (?:in|over))?(?: to (.+))?$/)) return goes(m[2]);
  if (/^(?:i'm )?(?:flying in|on it|on the way|got it|i got it|i've got it|on my way)$/.test(s)) return [{ op: 'take', by: speaker }];
  if (is(/^(.+?)(?: is| are|'s)? (?:traveling|travelling|on the way|flying in|walking|stepping out|leaving)(?: of .+| to (.+))?$/)) return (w = person(m[1])) ? goes(m[2]) : [{ op: 'take', key: 't:' + clean(m[1]), by: speaker }];

  // 4. Schedule. Acknowledging a time never adds a second strip.
  if (mins && is(/^(lunch|dinner|wrap)( is)?$/)) return add({ key: 's:' + m[1], kind: 'time', what: m[1], mins });
  if (is(new RegExp(`^(?:new time on (.+?),? (?=pickup|call|lunch|rehearsal))?(?:.*?\\b)?${SCHED}\\b.*?\\b(?:to|at|is|now|for|until)\\s+(?:now |at |pushed to )?${TIME}$`))) {
    const what = m[2].replace(/^(crew )?call$/, 'call time'); w = m[1] ? person(m[1]) : null;
    return add({ key: `s:${what}${w ? ':' + w.toLowerCase() : ''}`, kind: 'time', what, who: w, at: cleanTime(m[3]), moved: /push|mov|now|new|bump/.test(s), tomorrow, quiet: acked });
  }
  if (is(new RegExp(`\\bback (?:in )?(?:at )?${TIME}$`))) return add({ key: 's:back in', kind: 'time', what: 'back in', at: cleanTime(m[1]) });

  // 5. The state of the set.
  const state = STATES.map(([r, name]) => [s.search(r), name]).filter(x => x[0] >= 0).sort((a, b) => b[0] - a[0])[0];
  // "We're on the martini now?" is asking.
  if (state && asks && /^(?:rolling|martini|abby|wrap)$/.test(state[1]) && s.split(' ').length > 2) return [{ op: 'none', no: true }];
  if (state) return [{ op: 'state', state: state[1] }];

  // 6. Asks.
  if (is(/^(?:need|bring|send|get|take|can (?:i|we) get) (.+?) for (.+?) (?:at|in|on) (.+)$/) && (w = person(m[2]))) return [thing(m[1], { who: w, place: at(m[3]), mins })];
  if (is(new RegExp(`^(?:(?:can (?:i|we) (?:get|have)|(?:i |we )?need|send|bring)(?: (?:up|in|me|us))? )(${NUMS}|\\d+) (more )?background(?: (?:to|at|on|in) (.+))?$`))) return [move('background', { mins, place: m[3] ? at(m[3]) : 'set', count: `${NUM[m[1]] || m[1]}${m[2] ? ' more' : ''}` })];
  if (is(/^(?:tell|let) (?!me\b|us\b|it\b|.* it$)(.+?)(?: know)?$/)) return add({ key: 'n:' + clean(m[1]), kind: 'tell', what: pretty(clean(m[1])), by: toWho });
  if (is(/^(?:can (?:i|we|someone|somebody|you) (?:get|have|bring in|bring|send|run|fly in|fly|(?:go )?(?:get|grab|find))(?: me)?|(?:i |we )?need(?! to\b)|take|run|bring in|bring|walk|send|fly in|fly|(?:go )?(?:get|grab|find)|invite|move)(?: me)? (.+?)(?: (?:in|over))?(?: (?:to|at|on|for|in|from|by) (.+))?$/)) {
    const [, what, spot] = m, place = spot && !/ from [^ ]/.test(s) ? at(spot) : null; w = person(what);
    return [w ? move(w, { place: place || 'set', mins }) : thing(what, { place: place || (/\b(fly|bring) in\b/.test(s) ? 'set' : speaker), mins })];
  }
  if (is(/^(?!you\b|they\b|it\b|this\b|that\b|what\b|who\b|nobody\b)(.+?) (?:needs?|wants?) (?!to )(.+?)(?: (?:to|at|on|in) (.+))?$/)) {
    const [, who, what, spot] = m; w = person(who);
    return [thing(what, { place: at(spot || who), who: spot ? w : null, mins })];
  }
  return NOTHING;
}
