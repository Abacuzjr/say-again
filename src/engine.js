// Turns film set radio calls into board updates. No AI, no network, no dependencies.
// parse(text, speaker, ctx) returns a list of ops. createBoard() applies them.

const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30 };

const PLACE_DEPT = [
  [/\b(hair|makeup|glam)\b/, 'hair and makeup'], [/\bwardrobe\b/, 'wardrobe'], [/\bcamera\b/, 'camera'],
  [/\b(grip|electric|apple box|c.?stand|sandbag|stinger|flag|floor|deck)/, 'grip'], [/\b(props?|key)\b/, 'props'],
  [/\b(catering|crafty|bogey|location|lot)\b/, 'locations'], [/\b(van|car|transpo|pickup|hotel|shuttle)\b/, 'transpo'],
];

// People a call can be about, besides the names on your crew list.
const GROUPS = ['first team', 'second team', 'talent', 'background', 'everybody', 'everyone'];
const PRONOUN = /^(her|him|them|she|he|they)$/;

// States of the set. If a call names two, the last one said wins.
const STATES = [
  [/\bpictures?(?:'s| is)? up\b|^quiet\b|\bstand by to roll\b/, 'up'], [/^hold(ing)?\b(?! on\b)/, 'hold'], [/\broll (sound|camera)\b/, 'rolling'], [/^(?:we(?:'re| are)|all) clear\b/, 'clear'], [/\blunch is up\b/, 'lunch'],
  [/\b(martini)\b/, 'martini'], [/\babby( singer)?\b/, 'abby'], [/\b(that'?s|it'?s) a wrap\b|\bwe(?:'re| are) wrapped\b/, 'wrap'],
  [/\b(check|checking) the gate\b/, 'gate'], [/\bgate is (good|clean)\b/, 'moving'], [/\b(last looks|final checks)\b/, 'lastlooks'], [/\block it up\b/, 'locked'],
  [/\b(we'?re |we are )?(rolling|speeding)\b(?! over)/, 'rolling'], [/^(and )?cut(ting)?\b|\bthat'?s a cut\b/, 'cut'],
  [/\b(back to one|reset(ting)?|going again)\b/, 'reset'], [/\bmoving on\b|\bnew deal\b/, 'moving'],
  [/\bthat'?s lunch\b|\bwe(?:'re| are) (at|on) lunch\b/, 'lunch'], [/^(and )?we(?:'re| are) back\b/, 'back'],
];

const TIME = '(\\d{1,2}(?::\\d{2})?\\s*(?:am|pm|a\\.m\\.|p\\.m\\.)?)';
const SCHED = '(lunch|dinner|call time|call|wrap|pickup|rehearsal|grace)';

const clean = s => s.replace(/^(the|an?|some|her|his|their|my)\s+/, '').replace(/\b(please|real quick|right now|asap|over|now)\b/g, '').replace(/\s+/g, ' ').replace(/[,.!?\s]+$/, '').trim();
const cleanTime = t => t.replace(/\./g, '').replace(/\s+/g, ' ').trim().toUpperCase();

export function splitCalls(text) {
  return text
    .replace(/[’‘]/g, "'")
    .replace(/\s+(?=(?:hair|makeup|wardrobe|camera|props|sound|grip) (?:needs?|wants?)\b)/gi, '. ')
    .replace(/\b(cut|good|clean)\s+(?=going again|moving on|back to one|reset|check)/gi, '$1. ')
    .replace(/\s+(?=(?:walking|flying|bringing|sending|driving) (?:her|him|them) (?:to|in|over)\b)/gi, '. ')
    .split(/(?<=[.?!;])\s+|,?\s+(?:and|but|also)\s+(?=(?:i|i'm|we|we're|she|he|they|lunch|dinner|call|wrap|tell|let|bring|take)\b)|,\s+(?=(?:rolling|moving on|back to one|going again)\b)/i)
    .map(s => s.replace(/[.?!;,]+$/, '').trim()).filter(Boolean);
}

export function parse(text, speaker = 'You', ctx = {}) {
  const names = (ctx.names || []).map(n => n.toLowerCase().trim()).filter(Boolean);
  const esc = n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const people = [...GROUPS, ...names];
  const ops = [];
  const cap = p => names.includes(p) ? p[0].toUpperCase() + p.slice(1) : p;
  const person = raw => {
    const p = clean(raw);
    if (PRONOUN.test(p)) return ctx.last || null;
    const hit = people.find(x => p === x || p.startsWith(x + ' ') || p.endsWith(' ' + x));
    if (hit) return ctx.last = cap(hit);
    return null;
  };
  const at = raw => { const keep = ctx.last, p = person(raw); if (!p) ctx.last = keep; return p || clean(raw); };
  const move = (who, extra) => ({ op: 'add', key: 'p:' + who.toLowerCase(), kind: 'move', who, ...extra });
  const thing = (what, extra) => ({ op: 'add', key: 't:' + clean(what), kind: 'item', what: clean(what).replace(/\bpa\b/g, 'PA'), art: (what.match(/^(the|an?|some) /) || [''])[0], ...extra });

  for (const raw of splitCalls(text)) {
    let s = raw.toLowerCase().replace(new RegExp(`\\b(${Object.keys(NUM).join('|')})\\b(?= (?:more )?(?:min|mins|minutes)\\b)`, 'g'), w => NUM[w]);
    s = s.replace(/\bten[ -]one\b/g, '10-1').replace(/\bo'clock\b/g, '').replace(/\s+/g, ' ')
      .replace(/^(heads up|hey|ok|okay|alright|guys|good morning everybody|careful everybody)[, ]+/, '')
      .replace(/[, ]+(please|real quick|right now|everybody|everyone|guys|thank you|thanks)$/, '').trim();
    const tomorrow = /\btomorrow\b/.test(s); s = s.replace(/ tomorrow$/, '');
    // "Pete, tell catering": drop the name being called.
    const called = s.match(new RegExp(`^(${names.map(esc).join('|') || '~'}), `));
    const toWho = called ? cap(called[1]) : null;
    if (called) s = s.slice(called[0].length);
    let acked = false;
    if (/^(copy( that)?|10-4|ten four)\b/.test(s)) { acked = true; s = s.replace(/^(copy( that)?|10-4|ten four)[, ]*/, ''); if (!s) { ops.push({ op: 'none' }); continue; } }
    let mins = s.match(/\bin (\d+)(?: min(?:ute)?s?)?$/), m;
    if (mins) { s = s.slice(0, mins.index).trim(); mins = +mins[1]; } else mins = undefined;

    // 1. Safety comes first, unless the call says it's over.
    if ((m = s.match(/\b(wet floor|bogey|medic|hurt|injured|injury|live wire|drone)\b(?:.*?\b(?:by|at|on|near|to|in) (.+))?$/)) && !/\b(clear|cleared|handled|dry|fine|okay)\b/.test(s)) {
      const what = /hurt|injur/.test(m[1]) ? 'medic' : m[1];
      ops.push({ op: 'add', key: 'a:' + what, kind: 'alert', what, place: m[2] ? clean(m[2]) : null }); continue;
    }
    if (/^(strike that|scratch that|never ?mind|disregard)( that)?$/.test(s)) { ops.push({ op: 'drop' }); continue; }
    if (m = s.match(/^(?:cancel|86|lose|strike) (.+)$/)) { const w = person(m[1]); ops.push({ op: 'drop', key: w ? 'p:' + w.toLowerCase() : (/^(lunch|dinner|rehearsal)$/.test(clean(m[1])) ? 's:' : 't:') + clean(m[1]) }); continue; }

    // 2. Things that are finished.
    if (m = s.match(/^(.+?)(?: is|'s)? wrapped$/) || s.match(/\bwrap (?:on|for) (.+)$/)) { const w = person(m[1]); if (w) { ops.push({ op: 'clear', key: 'p:' + w.toLowerCase() }, { op: 'where', who: w, place: 'wrapped' }); continue; } }
    if ((m = s.match(/^(?:i have|i've got|i got) (.+)$/)) && person(m[1])) { ops.push({ op: 'take', key: 'p:' + person(m[1]).toLowerCase(), by: speaker }); continue; }
    if (m = s.match(/^i have eyes on (.+)$/)) { const w = person(m[1]); if (w) { ops.push({ op: 'take', key: 'p:' + w.toLowerCase(), by: speaker }); continue; } }
    if (m = s.match(/^(.+?) (?:just |has |have )?(?:landed|arrived|made it|pulled up|walked in)(?: (?:at|in|on|to) (.+))?$/) || (!/\b(need|needs|get|bring|send|take|invite|can)\b/.test(s) && s.match(/^(.+?)(?: is| are|'s) (?:now |back )?(?:in|on|at) (?:the |her |his |their )?(.+)$/) && person(s.match(/^(.+?)(?: is| are|'s) /)[1]) && s.match(/^(.+?)(?: is| are|'s) (?:now |back )?(?:in|on|at) (.+)$/))) {
      const w = person(m[1]); let place = m[2] && clean(m[2]).replace(/ chair$/, ''); if (place === 'chair') place = 'hair'; if (!place && /pulled up/.test(s)) place = 'base camp';
      if (w) { ops.push({ op: 'clear', key: 'p:' + w.toLowerCase() }, { op: 'where', who: w, place: place || 'set' }); }
      else ops.push({ op: 'clear', key: 't:' + clean(m[1]) }, { op: 'clear', key: 'e:' + clean(m[1]) });
      continue;
    }
    if (m = s.match(/^(.+?)(?: is| are|'s)? (?:all )?(?:clear|cleared|handled|taken care of)$/)) { ops.push({ op: 'clear', key: 'a:' + clean(m[1]) }); continue; }
    if (m = s.match(/^(.+?) knows$/)) { ops.push({ op: 'clear', key: 'n:' + clean(m[1]) }); continue; }
    if (/^(i'm|i am) back\b/.test(s)) { ops.push({ op: 'where', who: speaker, place: null }); continue; }

    // 3. People.
    if (m = s.match(/^(.+?)(?: is| are|'s)? (?:running )?(?:about )?(\d+) (?:min(?:ute)?s? )?(?:late|behind)$/)) { const w = person(m[1]); if (w) { ops.push({ op: 'add', key: 'e:' + w.toLowerCase(), kind: 'late', who: w, late: +m[2] }); continue; } }
    if (m = s.match(/^(.+?)(?: is| are|'s)? (?:about )?(?:eta )?(\d+)(?: min(?:ute)?s?)?(?: (?:away|out))?$/)) if (/\b(eta|away|out)\b/.test(s) && !/^(i|we)\b/.test(m[1])) { const w = person(m[1]); ops.push({ op: 'add', key: 'e:' + (w ? w.toLowerCase() : clean(m[1])), kind: 'eta', who: w || 'the ' + clean(m[1]), mins: +m[2] }); continue; }
    if (m = s.match(/^(.+?) (?:needs?|wants?) (\d+)(?: more)?(?: min(?:ute)?s?)?$/)) { const w = person(m[1]) || clean(m[1]); ops.push({ op: 'add', key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins: +m[2] }); continue; }
    if (m = s.match(/^(first team|second team|background|talent|hair and makeup|hair|makeup|wardrobe|props|grip|electric|sound) to (.+)$/)) { ops.push(move(m[1], { place: clean(m[2]), mins })); continue; }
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
      const what = m[2].replace(/^call$/, 'call time'); const w = m[1] ? person(m[1]) : null;
      ops.push({ op: 'add', key: `s:${what}${w ? ':' + w.toLowerCase() : ''}`, kind: 'time', what, who: w, at: cleanTime(m[3]), moved: /push|mov|now|new|bump/.test(s), tomorrow: tomorrow, quiet: acked });
      continue;
    }
    if (m = s.match(new RegExp(`\\bback (?:in )?(?:at )?${TIME}$`))) { ops.push({ op: 'add', key: 's:back in', kind: 'time', what: 'back in', at: cleanTime(m[1]) }); continue; }

    // 5. The state of the set.
    const st = STATES.map(([re, name]) => [s.search(re), name]).filter(x => x[0] >= 0).sort((a, b) => b[0] - a[0])[0];
    if (st) { ops.push({ op: 'state', state: st[1] }); continue; }

    // 6. Asks.
    if (m = s.match(/^(?:tell|let) (.+?)(?: know)?$/)) { ops.push({ op: 'add', key: 'n:' + clean(m[1]), kind: 'tell', what: clean(m[1]), by: toWho }); continue; }
    if (m = s.match(/^(?:please )?(?:can (?:i|we|someone|somebody|you) (?:please )?(?:get|have|bring|send|run|grab)|(?:i |we )?need|take|run|bring|walk|send|fly|get|invite|move) (.+?)(?: (?:in|over))?(?: (?:to|at|on|for|in) (.+))?$/)) {
      const w = person(m[1]), place = m[2] ? at(m[2]) : null;
      ops.push(w ? move(w, { place: place || 'set', mins }) : thing(m[1], { place: place || speaker, mins })); continue;
    }
    if (m = s.match(/^(.+?) (?:needs?|wants?) (.+?)(?: (?:to|at|on|in) (.+))?$/)) {
      const w = person(m[1]); ops.push(thing(m[2], { place: m[3] ? at(m[3]) : at(m[1]), who: m[3] ? w : null, mins })); continue;
    }
    ops.push({ op: 'none' });
  }
  return ops;
}

export function deptsFor(it) {
  const d = new Set(it.who && it.kind !== 'time' ? ['talent'] : []);
  const hay = [it.what, it.place].filter(Boolean).join(' ');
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
    const ops = parse(text, speaker, b.ctx);
    let changed = false;
    for (const o of ops) {
      if (o.op === 'state') { b.state = o.state; b.stateAt = at; changed = true; }
      if (o.op === 'where') {
        const who = o.who === 'first team' && cast.length ? cast : [o.who];
        for (const w of who) {
          if (o.place === null && !o.moving) delete b.where[w]; else b.where[w] = { place: o.place, moving: !!o.moving, at };
          if (!o.moving) { sweep('s:pickup:' + w.toLowerCase(), at); sweep('e:' + w.toLowerCase(), at); if (o.place === 'set') sweep('d:' + w.toLowerCase(), at); }
        }
        changed = true;
      }
      if (o.op === 'add') {
        const { op, quiet, ...it } = o; const i = find(it.key);
        if (quiet && i >= 0) continue;
        if (i >= 0) {
          const old = b.open[i];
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
      if (o.op === 'drop') { const i = find(o.key || lastKey); if (i >= 0) { b.open.splice(i, 1); changed = true; } }
      if (o.op === 'clear') {
        const i = find(o.key);
        if (i >= 0) { const [it] = b.open.splice(i, 1); b.done.unshift({ ...it, doneAt: at }); changed = true; }
        const d = find(o.key.replace(/^p:/, 'd:'));
        if (o.key.startsWith('p:') && d >= 0) b.done.unshift({ ...b.open.splice(d, 1)[0], doneAt: at });
      }
    }
    // Lunch and breaks finish their own strips.
    if (b.state === 'lunch' && ops.some(o => o.state === 'lunch')) sweep('s:lunch', at);
    if (ops.some(o => o.state === 'back')) sweep('s:back in', at);
    b.log.unshift({ id: ++id, text, speaker, at, changed });
    return { ops, changed };
  };
  const sweep = (key, at) => { const i = find(key); if (i >= 0) b.done.unshift({ ...b.open.splice(i, 1)[0], doneAt: at }); };
  b.finish = (itemId, at) => { const i = b.open.findIndex(x => x.id === itemId); if (i >= 0) b.done.unshift({ ...b.open.splice(i, 1)[0], doneAt: at }); };
  return b;
}
