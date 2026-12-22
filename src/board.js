// Keeps track of the day: what the set is doing, where everyone is, and what still needs to happen.

import { parse } from './engine.js';
import { NUMS, esc } from './shared.js';

// Words that tell you which department a job belongs to.
const PLACE_DEPT = [
  [/\b(hair|makeup|glam)\b/, 'hair and makeup'], [/\b(wardrobe|jacket|shoes|costume|dress|shirt)\b/, 'wardrobe'], [/\bcamera\b/, 'camera'],
  [/\b(grips?|apple box|pancake|c.?stand|combo stand|sandbag|flag|floppy|cutter|silk|dolly|dance floor|speed rail|clamp|cardellini|mafer|butterfly|show card|bounce|courtesy|furni|ladder|layout|floor|deck)/, 'grip'],
  [/\b(electric|stinger|lights?|lighting|lamp|genny|generator|power|gel)\b/, 'electric'], [/\b(sound|lav|boom|mic|ac|fan|fridge)\b/, 'sound'], [/\b(props?|key|gun|knife)\b/, 'props'], [/\b(sticks|tripod|baby legs|monitor|lens)\b/, 'camera'],
  [/\b(catering|crafty|bogey|location|lot|water|waters|coffee|trash|tent|pop up|chairs?|heater)\b/, 'locations'], [/\b(van|car|transpo|pickup|hotel|shuttle)\b/, 'transpo'],
];
const FOR_ALL = ['alert', 'left', 'pace', 'spin', 'scene', 'wait'];

function deptsFor(it) {
  if (it.kind === 'lock') return ['locations'];
  if (it.kind === 'mic') return ['sound', 'talent'];
  if (it.kind === 'fetch') return ['transpo', 'talent'];
  if (it.kind === 'strike') return ['grip', 'props'];
  if (FOR_ALL.includes(it.kind) || it.key === 'j:phones' || (it.kind === 'time' && !it.who)) return ['all'];
  const about = [it.what, it.place, /^(delay|ask)$/.test(it.kind) ? it.who : '', it.by === it.who ? '' : it.by].filter(Boolean);
  return [...new Set([...(it.who ? ['talent'] : []), ...PLACE_DEPT.filter(([r]) => about.some(x => r.test(x))).map(x => x[1])])];
}

// 1:30 plus 45 minutes is 2:15.
function later(time, mins) {
  const [, h, m = 0, half] = time.match(/^(\d+)(?::(\d+))?(?: ([AP]M))?$/) || [];
  if (!h) return time;
  const all = +h * 60 + +m + mins, left = all % 60;
  return `${(Math.floor(all / 60) - 1) % 12 + 1}${left ? ':' + String(left).padStart(2, '0') : ''}${half ? ' ' + half : ''}`;
}

/** names: everyone you might hear about. cast: who "first team" means today. */
export function createBoard(names = [], cast = []) {
  const b = { state: null, open: [], done: [], where: {} };
  const ctx = { names, last: null, age: 0 };
  let id = 0, lastKey = null;

  // "The apple boxes" should match "two apple boxes".
  const find = key => {
    const i = b.open.findIndex(x => x.key === key);
    return i >= 0 || !/^t:./.test(key || '') ? i : b.open.findIndex(x => x.key.startsWith('t:') && x.key.endsWith(' ' + key.slice(2)));
  };
  const finish = i => { if (i >= 0) b.done.unshift(...b.open.splice(i, 1)); return i >= 0; };
  const sweep = (...keys) => keys.forEach(k => finish(find(k)));
  const put = it => { b.open.unshift({ id: ++id, ...it, depts: deptsFor(it) }); lastKey = it.key; return true; };

  // Each one changes the board, and says whether anything changed.
  const apply = {
    none: () => false,
    state: o => { b.state = o.state; return true; },
    where(o) {
      const { place, moving, ready, doing } = o;
      for (const w of o.who === 'first team' && cast.length ? cast : [o.who]) {
        const k = w.toLowerCase();
        if (place === null && !moving && !ready) delete b.where[w];
        else b.where[w] = { place: place || (ready && b.where[w]?.place) || null, moving: !!moving, ...(doing && { doing }), ...(ready && { ready }) };
        sweep('q:' + k);
        if (!moving && !ready) sweep('s:pickup:' + k, 'e:' + k);
        if (b.where[w]?.place === 'set' && !ready) sweep('d:' + k); // Even on the way there, they're done needing more time.
        if (place === 'wrapped') sweep('r:' + k);
      }
      return true;
    },
    add({ op, quiet, ...it }) {
      if (/^[de]:/.test(it.key)) sweep('q:' + it.key.slice(2));
      const old = b.open[find(it.key)];
      if (!old) return put(it);
      if (quiet) return false;
      // "Lunch is at 1" and then "lunch is pushed 30 minutes" makes 1:30.
      if (it.push && old.at) Object.assign(it, { at: later(old.at, it.push), moved: true, push: null });
      else if (it.push && old.push) it.push += old.push;
      if (it.kind === 'time') delete old[it.at ? 'mins' : 'at'];
      for (const k in it) if (it[k] != null && it[k] !== '') old[k] = it[k];
      old.depts = deptsFor(old); lastKey = it.key;
      return true;
    },
    take(o) {
      const it = b.open[find(o.key || lastKey)];
      if (!it || it.kind === 'time') return false;
      it.by = o.by; return true;
    },
    with(o) {
      if (find('p:' + o.who.toLowerCase()) >= 0) return false;
      b.where[o.who] = { place: null, moving: false, ...b.where[o.who], by: o.by }; return true;
    },
    amend({ what }) {
      // Another call may have come in between, so look for the same thing by name first.
      const noun = x => x.split(' ').pop(), count = new RegExp(`^(?:${NUMS}|\\d+)`);
      const it = b.open.find(x => x.kind === 'item' && noun(x.what) === noun(what)) || b.open[find(lastKey)];
      if (it?.kind === 'item') {
        it.what = count.test(what) && !/ /.test(what) ? `${what} ${it.what.replace(count, '').trim()}` : what;
        it.art = ''; it.key = lastKey = 't:' + it.what; return true;
      }
      if (it?.kind !== 'move' || !/^[a-z ]+$/.test(what)) return false;
      it.place = what; return true;
    },
    drop(o) {
      const i = find(o.key || lastKey);
      if (i >= 0) return !!b.open.splice(i, 1);
      return o.otherwise ? put(o.otherwise) : false;
    },
    clear(o) {
      const i = find(o.key), changed = (!o.place || b.open[i]?.place === o.place) && finish(i);
      if (o.key.startsWith('p:')) sweep('d:' + o.key.slice(2));
      return changed;
    },
  };

  /** Hear one call. Returns what it meant and whether the board changed. */
  b.hear = (text, speaker) => {
    // After a few calls about other things, "her" could be anyone.
    const before = ctx.last; if (++ctx.age > 4) ctx.last = null;
    let ops = parse(text, speaker, ctx);
    if (ctx.last && (ctx.last !== before || new RegExp(`\\b(?:${esc(ctx.last)}|her|him|she|he|they|them)\\b`, 'i').test(text))) ctx.age = 0;
    const said = name => ops.some(o => o.state === name);
    ops = ops.filter(o => !(o.op === 'take' && !o.key && ops.some(x => x.op === 'state')) && !(o.op === 'add' && /^(?:you|it|them|that|this|me|us|him|her|she|he|they|your .+)$/.test(o.what || '')));

    // Where each person was already headed, so "Nora landed" and "walking her over" know the place.
    const headed = Object.fromEntries(b.open.filter(i => i.kind === 'move' && i.place).map(i => [i.who.toLowerCase(), i.place]));
    const inCast = who => cast.some(c => c.toLowerCase() === who.toLowerCase());
    let changed = false;
    for (const o of ops) {
      if (o.op === 'where' && (o.guess || (o.moving && !o.place))) o.place = headed[o.who.toLowerCase()] || (inCast(o.who) && headed['first team']) || o.place;
      changed = apply[o.op](o) || changed;
    }

    // Some calls finish other things too.
    if (said('lunch')) sweep('s:lunch');
    if (said('back')) sweep('s:back in');
    if (said('rolling') || said('up')) sweep('s:rolling');
    if (said('rolling')) sweep('z:wait');
    if (said('rehearsal')) sweep('s:rehearsal');
    for (const o of ops) if (o.op === 'where' && o.place === 'set') sweep('z:wait', 'g:' + o.who.toLowerCase());
    return { ops, changed };
  };
  return b;
}
