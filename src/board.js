// Keeps track of the day: what the set is doing, where everyone is, and what still needs to happen.

import { parse } from './engine.js';
import { NUMS, esc, showName } from './shared.js';

// Words that tell you which department a job belongs to.
const PLACE_DEPT = [
  [/\b(background|first team|second team|talent)\b/i, 'talent'], [/\b(hair|makeup|glam)\b/, 'hair and makeup'], [/\b(wardrobe|jacket|shoes|costume|dress|shirt)\b/, 'wardrobe'], [/\bcamera\b/, 'camera'],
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
  const depts = [...new Set([...(it.who ? ['talent'] : []), ...PLACE_DEPT.filter(([r]) => about.some(x => r.test(x.toLowerCase()))).map(x => x[1])])];
  // If it isn't clearly one department's job, everyone sees it. A job nobody sees doesn't get done.
  return depts.length ? depts : ['all'];
}

// 1:30 plus 45 minutes is 2:15. 11:45 PM plus 30 minutes is 12:15 AM.
function later(time, mins) {
  const [, h, m = 0, half] = time.match(/^(\d+)(?::(\d+))?(?: ([AP]M))?$/) || [];
  if (!h) return time;
  const two = n => String(n).padStart(2, '0');
  // 13:30 and 00:15 are a 24 hour clock, so they stay one.
  if (+h > 12 || (h.length === 2 && h[0] === '0')) { const all = (+h * 60 + +m + mins) % 1440; return `${two(Math.floor(all / 60))}:${two(all % 60)}`; }
  const all = +h % 12 * 60 + +m + mins, left = all % 60, flip = Math.floor(all / 720) % 2 === 1;
  return `${Math.floor(all / 60) % 12 || 12}${left ? ':' + two(left) : ''}${half ? ' ' + (flip ? { AM: 'PM', PM: 'AM' }[half] : half) : ''}`;
}

/** names: everyone you might hear about. cast: who "first team" means today. */
export function createBoard(names = [], cast = []) {
  cast = cast.map(showName);
  const b = { state: null, open: [], done: [], where: {} };
  const ctx = { names, last: null, age: 0 };
  let id = 0, lastId = null, lastKey = null, turn = 0;

  // "The apple boxes" should match "two apple boxes".
  // There can be a ladder at camera and another at base camp, so go by the place first, then the one nobody has.
  const find = (key, near) => {
    let all = b.open.filter(x => x.key === key);
    if (!all.length && /^t:./.test(key || '')) all = b.open.filter(x => x.key.startsWith('t:') && x.key.endsWith(' ' + key.slice(2)));
    return b.open.indexOf((near && all.find(x => x.place === near)) || all.find(x => !x.by) || all[0]);
  };
  const finish = i => { if (i >= 0) b.done.unshift(...b.open.splice(i, 1)); return i >= 0; };
  const sweep = (...keys) => keys.forEach(k => finish(find(k)));
  const put = it => { if (it.push) { it.pushed = it.push; it.pushedOn = turn; } b.open.unshift({ id: ++id, ...it, depts: deptsFor(it) }); lastId = id; lastKey = it.key; return true; };

  // "Need a ladder at base camp" is a second ladder. "Need the ladder at base camp" is the same one.
  // "I need a ladder" and then "need a ladder at camera" is one person saying where.
  const another = (old, it) => it.kind === 'item' && it.art !== 'the ' && old.place && it.place && old.place !== it.place && !(old.asker === it.asker && [old.place, it.place].includes(it.asker));

  // "Strike that" puts back whatever the call changed, and leaves alone anything that changed since.
  // Two people can be hurt at once, so an emergency is only the same one if nothing about it disagrees.
  const grave = i => i?.kind === 'alert' && /^(?:medic|fire)$/.test(i.what);
  const agree = (a, c) => (a.who || null) === (c.who || null) ? !a.place || !c.place || a.place === c.place : !a.who && !a.place || !c.who && !c.place;
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const freeze = () => ({ open: b.open.map(i => ({ ...i })), where: { ...b.where }, state: b.state, lastId, lastKey });
  const calls = []; let struck = false;
  const undo = ({ before, after }) => {
    const start = freeze();
    for (const now of after.open) {
      const was = before.open.find(i => i.id === now.id), it = b.open.find(i => i.id === now.id);
      if (!it) continue;
      // "Strike that" is about whatever was just said, and that's easy to get wrong. An emergency only ends when someone says so.
      if (grave(it)) continue;
      if (!was) { b.open.splice(b.open.indexOf(it), 1); continue; }
      for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) if (!same(was[k], now[k]) && same(it[k], now[k])) { if (k in was) it[k] = was[k]; else delete it[k]; }
      it.depts = deptsFor(it);
    }
    before.open.forEach((was, n) => {
      if (after.open.some(i => i.id === was.id) || b.open.some(i => i.key === was.key && i.place === was.place)) return;
      b.done = b.done.filter(i => i.id !== was.id); b.open.splice(n, 0, { ...was });
    });
    for (const w of new Set([...Object.keys(before.where), ...Object.keys(after.where)])) if (!same(before.where[w], after.where[w]) && same(b.where[w], after.where[w])) { if (before.where[w]) b.where[w] = before.where[w]; else delete b.where[w]; }
    if (b.state === after.state) b.state = before.state;
    lastKey = before.lastKey; lastId = before.lastId;
    return !same({ ...start, lastId, lastKey }, freeze());
  };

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
      // Once the last one gets there, first team is there.
      const team = b.open[find('p:first team')], there = w => b.where[w]?.place === team.place && !b.where[w].moving && !b.where[w].ready;
      if (team?.place && cast.length && cast.every(there)) sweep('p:first team');
      return true;
    },
    add({ op, quiet, ...it }) {
      if (/^[de]:/.test(it.key)) sweep('q:' + it.key.slice(2));
      if (it.key === 's:last man') sweep('f:last man');
      const old = grave(it) ? b.open.find(x => x.key === it.key && agree(x, it)) : b.open[find(it.key, it.place)];
      if (grave(it)) it.reported = turn;
      if (!old || another(old, it)) return put(it);
      if (quiet || (it.smoke && !old.smoke)) return false;
      // "I still need a ladder" doesn't change where it was going.
      if (it.kind === 'item' && it.place === it.asker && old.asker === it.asker) it.place = old.place;
      // "Lunch is at 1" and then "lunch is pushed 30 minutes" makes 1:30.
      // The same push said again right after is somebody passing it along, unless they say "another".
      if (it.push && !it.more && old.pushed === it.push && turn - old.pushedOn < 6) return false;
      if (it.push) { it.pushed = it.push; it.pushedOn = turn; } else if (it.at) delete old.pushed;
      if (it.push && old.at) Object.assign(it, { at: later(old.at, it.push), moved: true, push: null });
      else if (it.push && old.push) it.push += old.push;
      if (it.kind === 'time') delete old[it.at ? 'mins' : 'at'];
      // Somewhere new, with no time given, isn't due when the last place was.
      if (it.kind === 'move' && it.place && it.place !== old.place && !it.mins) delete old.mins;
      // "Five more minutes" said again is five more from now.
      if (it.kind === 'delay') { it.asks = (old.asks || 1) + 1; it.readyIn = !!it.readyIn; }
      for (const k in it) if (it[k] != null && it[k] !== '') old[k] = it[k];
      old.depts = deptsFor(old); lastId = old.id; lastKey = it.key;
      return true;
    },
    take(o) {
      const it = b.open[find(o.key || lastKey)];
      if (!it || it.kind === 'time') return false;
      it.by = o.by; lastId = it.id; lastKey = it.key; return true;
    },
    with(o) {
      if (find('p:' + o.who.toLowerCase()) >= 0) return false;
      b.where[o.who] = { place: null, moving: false, ...b.where[o.who], by: o.by }; return true;
    },
    amend({ what }) {
      // Another call may have come in between, so look for the same thing by name first.
      const noun = x => x.split(' ').pop(), count = new RegExp(`^(?:${NUMS}|\\d+)`);
      const last = b.open.find(x => x.id === lastId);
      const it = last?.kind === 'item' && noun(last.what) === noun(what) ? last :
        b.open.find(x => x.kind === 'item' && noun(x.what) === noun(what)) || last;
      if (it?.kind === 'item') {
        it.what = count.test(what) && !/ /.test(what) ? `${what} ${it.what.replace(count, '').trim()}` : what;
        it.art = ''; lastId = it.id; it.key = lastKey = 't:' + it.what; return true;
      }
      if (it?.kind !== 'move' || !/^[a-z ]+$/.test(what)) return false;
      it.place = what; return true;
    },
    drop(o) {
      const i = find(o.key || lastKey);
      if (i >= 0) return !!b.open.splice(i, 1);
      return o.otherwise ? put(o.otherwise) : false;
    },
    // "False alarm" with two emergencies open could mean either, so both stay up.
    over({ what, place }) {
      const all = b.open.filter(i => i.kind === 'alert' && (what ? (i.smoke ? 'smoke' : i.what) === what : grave(i) || i.what === 'power') && (!place || i.place === place));
      return all.length === 1 && finish(b.open.indexOf(all[0]));
    },
    clear(o) {
      if (/^a:(?:medic|fire|smoke)$/.test(o.key)) return apply.over({ what: o.key.slice(2), place: o.near || o.place });
      const target = b.open[find(o.key, o.near)];
      if (o.near && target?.place && target.place !== o.near && target.place !== target.asker) return false;
      const i = b.open.indexOf(target), changed = (!o.place || b.open[i]?.place === o.place) && finish(i);
      if (o.key.startsWith('p:')) sweep('d:' + o.key.slice(2));
      return changed;
    },
  };

  /** Remember everything, and give back a way to return to it. */
  b.keep = () => {
    const was = { open: b.open.map(i => ({ ...i })), done: [...b.done], where: Object.fromEntries(Object.entries(b.where).map(([k, v]) => [k, { ...v }])), state: b.state }, c = { ...ctx }, more = [id, lastId, lastKey, struck, [...calls], turn];
    return () => { Object.assign(b, was); Object.assign(ctx, c); [id, lastId, lastKey, struck, , turn] = more; calls.splice(0, calls.length, ...more[4]); };
  };

  /** Hear one call. Returns what it meant and whether the board changed. */
  b.hear = (text, speaker, plan = false) => {
    // After a few calls about other things, "her" could be anyone.
    turn++; const before = ctx.last; if (++ctx.age > 4) ctx.last = null;
    let ops = parse(text, speaker, ctx);
    if (ctx.last && (ctx.last !== before || new RegExp(`\\b(?:${esc(ctx.last)}|her|him|she|he|they|them)\\b`, 'i').test(text))) ctx.age = 0;
    const said = name => ops.some(o => o.state === name);
    ops = ops.filter(o => !(o.op === 'take' && !o.key && ops.some(x => x.op === 'state')) && !(o.op === 'add' && /^(?:you|it|them|that|this|me|us|him|her|she|he|they|your .+)$/.test(o.what || '')));

    // Where each person was already headed, so "Nora landed" and "walking her over" know the place.
    const headed = Object.fromEntries(b.open.filter(i => i.kind === 'move' && i.place).map(i => [i.who.toLowerCase(), i.place]));
    const inCast = who => cast.some(c => c.toLowerCase() === who.toLowerCase());
    let changed = false, start = freeze(), undid = null;
    for (const o of ops) {
      if (o.op === 'drop' && !o.key) {
        // Take back what was just said in this call, or this speaker's last one, or the last one from anybody.
        const call = changed ? { before: start, after: freeze() } : struck ? null : calls.findLast(c => c.speaker === speaker) || calls.at(-1);
        if (!call) continue;
        if (calls.includes(call)) calls.splice(calls.indexOf(call), 1);
        undid = call; struck = true; changed = undo(call); start = freeze(); continue;
      }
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
    let call = null;
    if (changed && (!undid || !same(start, freeze()))) { call = { speaker, before: start, after: freeze() }; if (!plan) { calls.push(call); if (calls.length > 5) calls.shift(); } struck = false; }
    return { ops, changed, call, undid };
  };
  return b;
}
