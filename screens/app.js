// Draws the screens. Everything stays in this browser. Open a window for each person and they all keep up with each other.
import { DAY } from '../src/day.js';
import * as ear from './listen.js';
import { DEMO_AT, ago, asked, clock, day, demo, done, due, edit, forActor, full, jobs, load, named, now, over, plain, radio, remove, restart, save, say, since, slug, stale, sync, taken, tidy, undo, use, view, wait, would } from './day.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const up = s => s && s[0].toUpperCase() + s.slice(1);
// Each department has one color, used for its people, its place and its calls.
const color = role => `c-${view(role).split(' ')[0]}`;
const who = x => { const n = named(x), p = day.people.find(x => x.name === n); return `<span class="${p ? color(p.role) : ''}">${esc(n)}</span>`; };
const place = w => { const s = esc(up(w)), c = /hair|makeup/i.test(w) ? 'hair' : /wardrobe/i.test(w) ? 'wardrobe' : /base camp|van|pickup/i.test(w) ? 'transpo' : /\bset\b/i.test(w) ? 'ad' : ''; return c ? `<span class="c-${c}">${s}</span>` : s; };

// ---- Pieces of a screen ----
const table = (name, cols, head, rows) => `<section class="table ${name}" style="--cols:${cols}"><div class="row head">${head.map(h => `<span>${h}</span>`).join('')}</div>${rows.join('')}</section>`;
const row = cells => `<div class="row">${cells.map(c => Array.isArray(c) ? `<span data-l="${c[0]}">${c[1]}</span>` : `<span>${c}</span>`).join('')}</div>`;
function top(name, role, tint = 'dim') {
  const s = radio.board().set, next = radio.board().open.filter(x => x.kind === 'time' && !(s?.name === 'wrap' && /^Wrap/.test(x.say)));
  return `<header class="top"><div><h1>${esc(name)}</h1><p class="role ${tint}">${esc(role)}</p></div><b class="state ${s?.name || ''}">${esc(s?.say || 'Not rolling yet')}</b><b class="clock">${clock(now())}</b></header>${stale() ? '<p class="old"><span class="late">This looks like an old day.</span> <button data-do="fresh">Start a new day, keep my crew</button></p>' : ''}
  <p class="info"><span class="dim">${esc([day.show, day.day && `day ${day.day}`].filter(Boolean).join(', ') || 'No show set up yet')}</span>${next.map(x => `<span>${esc(x.say).replace(/(\d+:\d+(?: [AP]M)?|\d+ [AP]M)/, '<span class="time">$1</span>')}</span>`).join('')}</p>`;
}
const grave = s => s.kind === 'alert' && /^(?:Medic|Fire|Smoke)\b/.test(s.say);
const warnings = () => { const a = radio.board().open.filter(s => s.kind === 'alert').sort((x, y) => grave(y) - grave(x)); return a.length ? table('jobs', '1fr 190px 110px', ['Heads up', 'Called by', 'Time'], a.map(s => row([`<mark${grave(s) ? ' class="grave"' : ''}>${esc(s.say)}</mark>`, ['Called by', who(asked[s.id]?.by)], ['at', `<span class="time">${clock(asked[s.id]?.min ?? now())}</span>`]]))) + (a.some(grave) ? '<p class="act">This screen doesn\'t call for help. Say it on the radio, and call 911 or your local number if anyone could be in danger.</p>' : '') : ''; };
function list(me) {
  const v = view(me.role), rows = jobs(me); if (!rows.length) return `<section class="table"><div class="row head"><span>${v === 'ad' ? 'Waiting on' : 'To do'}</span></div><div class="row dim">${v === 'ad' ? 'Nothing. Everyone has what they need.' : 'Nothing for you right now.'}</div></section>`;
  return table('jobs', '1fr 150px 170px 120px', [v === 'ad' ? 'Waiting on' : 'To do', 'Asked by', 'Who has it', 'Waiting'], rows.map((s, i) => {
    const o = over(s), say = esc((v === 'cast' ? forActor(s) : s.say) + due(s)), own = s.by && s.by !== 'Someone' && named(s.by) === me.name, hot = !i && (o > 0 || !s.by || own);
    return row([hot ? `<mark>${say}</mark>` : say, ['Asked by', who(asked[s.id]?.by)], ['Who has it:', own ? '<b>You</b>' : s.by ? who(s.by) : s.kind === 'delay' ? '' : '<span class="dim">Nobody yet</span>'], ['Waiting:', o > 0 ? `<span class="late">${o} over</span>` : `<span class="time">${ago(wait(s))}</span>`]]);
  }));
}
function cast() {
  const b = radio.board(), names = day.people.filter(p => view(p.role) === 'cast'); if (!names.length) return '';
  return table('cast', '190px 260px 110px 1fr', ['Cast', 'Where', 'Since', ''], names.map(({ name }) => {
    const p = b.people.find(x => named(x.who) === name), d = b.open.find(s => /^(delay|late|eta)$/.test(s.kind) && s.who && named(s.who) === name), o = d ? over(d) : 0;
    const note = !d ? '' : d.kind !== 'delay' ? `<span class="late">${esc(up(d.say.slice(d.who.length + 1)))}</span>` : !d.minutes ? 'Needs a minute' : o > 0 ? `<span class="late">${o} min over</span> <span class="dim">asked for ${d.minutes} more at ${clock(asked[d.id].min)}</span>` : `${-o} min left`;
    return row([`<b class="c-cast">${esc(name)}</b>`, p ? place(p.where) : '<span class="dim">Not here yet</span>', p ? `<span class="time">${clock(since[name])}</span>` : '', note]);
  }));
}
const said = (calls, n) => calls.slice(-n).reverse().map((c, i) => `<div class="row ${i ? '' : 'new'}"><span class="time">${clock(c.min)}</span>${who(c.speaker)}<span>${esc(c.text)}</span></div>`).join('');
const onRadio = (n = 3) => `<section class="radio" style="--cols:80px 130px 1fr"><div class="row head"><span style="grid-column:1/-1">On the radio</span></div>${day.log.length ? said(day.log, n) : '<p class="dim">Nothing said yet.</p>'}</section>`;

// ---- Pages ----
function person(me) { const v = view(me.role); return top(me.name, `${me.role} screen`, color(me.role)) + warnings() + list(me) + (['talent', 'hair and makeup', 'wardrobe', 'transpo'].includes(v) || /2nd|second/i.test(me.role) ? cast() : '') + onRadio(); }
function everyone() {
  const rows = day.people.map(p => { const j = jobs(p)[0]; return `<a class="row" href="#${slug(p.name)}"><b class="${color(p.role)}">${esc(p.name)}</b><span class="${color(p.role)}">${esc(p.role)}</span><span>${j ? esc((view(p.role) === 'cast' ? forActor(j) : j.say) + due(j)) : '<span class="dim">Nothing right now</span>'}</span></a>`; });
  return top('Everyone', 'Pick whose screen this is') + warnings() + (rows.length ? table('people', '180px 200px 1fr', ['Name', 'Role', 'Right now'], rows) : '<p>Nobody here yet. <a class="late" href="#set-up">Set up your day</a> to add people.</p>')
    + `<div class="actions tight">${demo ? `<button data-do="play">${timer ? 'Pause' : day.step >= DAY.length ? 'Play the demo again' : 'Play the demo day'}</button><button data-do="mine">Use my own crew</button>` : '<button data-do="demo">See the demo day</button>'}</div>` + onRadio(1);
}
let find = '';
function theDay() {
  const r = radio.report(), q = find.toLowerCase(), calls = day.log.filter(c => !q || `${c.speaker} ${c.text}`.toLowerCase().includes(q));
  return top('The day', day.place || 'Everything so far') + warnings() + `<p class="info">${[['First roll', r.firstRoll], ['Lunch', r.lunch], ['Back', r.backFromLunch], ['Wrap', r.wrap], ['Takes', r.takes], ['Done', done.length], ['Still open', r.stillOpen.length]].map(([a, b]) => `<span>${a} <span class="time">${b ?? 'not yet'}</span></span>`).join('')}</p><div class="actions"><button data-do="print">Print</button></div>`
    + table('got', '90px 1fr 120px', ['Done', '', ''], done.length ? done.slice().reverse().map(d => row([`<span class="time">${clock(d.min)}</span>`, esc(d.say) + (d.kind === 'alert' ? ', cleared' : ''), d.by ? who(d.by) : ''])) : ['<div class="row dim">Nothing finished yet.</div>'])
    + `<section class="table" style="--cols:90px 110px 1fr"><h2>Said on the radio</h2><input class="find" type="search" aria-label="Search what was said" placeholder="Search ${day.log.length} calls" value="${esc(find)}">${calls.length ? said(calls, 9999) : '<p class="dim">No calls match.</p>'}</section>`;
}
const field = (k, label, hint) => `<label>${label}<input data-field="${k}" value="${esc(day[k])}" placeholder="${hint}"></label>`;
function setUp() {
  if (demo) return top('Set up', 'Your own day') + '<div id="setup-warnings">' + warnings() + '</div>' + '<p>You\'re looking at the demo crew. Your own day starts empty, and the demo stays as it is.</p><div class="actions"><button data-do="mine">Use my own crew</button></div>';
  return top('Set up', 'Your own day') + '<div id="setup-warnings">' + warnings() + '</div>' + `<div class="set">${field('show', 'Show', 'Name of the show')}${field('day', 'Day', '4 of 12')}${field('place', 'Location', 'Where you are')}${field('lunch', 'Lunch', '1:00')}${field('wrap', 'Wrap', '6:30')}</div><h2>People</h2><p class="dim">The role decides what they see: 1st AD, Talent PA, Set PA, Hair, Wardrobe, Props, Key grip, Cast. Any other role gets what\'s for the whole crew.</p>
  ${table('people', '1fr 1fr 110px', ['Name', 'Role', ''], [...day.people.map(p => row([`<input data-person="${esc(p.name)}" data-key="name" aria-label="Name" class="${color(p.role)}" value="${esc(p.name)}">`, `<input data-person="${esc(p.name)}" data-key="role" class="${color(p.role)}" aria-label="Role of ${esc(p.name)}" value="${esc(p.role)}">`, `<button data-remove="${esc(p.name)}">Remove</button>`])), row(['<input id="new-name" aria-label="New name" placeholder="Name">', '<input id="new-role" aria-label="New role" placeholder="Role">', '<button data-do="add">Add</button>'])])}
  <div class="actions"><button data-do="clear">Start a new day</button><button data-do="demo">See the demo day</button></div>`;
}

let last = '', reply = '';
function draw() {
  sync(); const at = decodeURIComponent(location.hash.slice(1)), me = day.people.find(p => slug(p.name) === at), html = me ? person(me) : at === 'the-day' ? theDay() : at === 'set-up' ? setUp() : everyone();
  const todo = me ? jobs(me).filter(s => !s.by).length : 0;
  document.title = `${todo ? `(${todo}) ` : ''}${me ? `${me.name}, ${me.role} screen` : 'Say Again'}${radio.board().set?.name === 'rolling' ? ' (rolling)' : ''}`;
  if (html !== last) { const f = document.activeElement?.className === 'find' ? document.activeElement.selectionStart : null; $('#page').innerHTML = last = html; if (f !== null) { const i = $('.find'); i?.focus(); i?.setSelectionRange(f, f); } }
  $('#undo').hidden = !day.log.length; $('#reply').textContent = reply;
  // While it's listening, Stop has to be on every page.
  $('#call').hidden = (at === 'the-day' || at === 'set-up' || !day.people.length) && !ear.listening();
  $('#full').hidden = !full;
  const names = day.people.map(p => `<option value="${esc(p.name)}">${esc(p.name)}</option>`).join(''), sp = $('#speaker'); if (sp.dataset.names !== names) { const was = sp.value; sp.innerHTML = names; sp.dataset.names = names; if (day.people.some(p => p.name === was)) sp.value = was; else if (me) sp.value = me.name; } if (me && sp.dataset.me !== at) sp.value = me.name; sp.dataset.me = at;
  const links = [['', 'Everyone'], ...(me ? [[at, me.name]] : []), ['the-day', 'The day'], ['set-up', 'Set up']]; $('#nav').innerHTML = links.map(([h, t]) => `<a href="#${h}" ${h === (me || ['the-day', 'set-up'].includes(at) ? at : '') ? 'aria-current="page"' : ''}>${esc(t)}</a>`).join('');
}

// ---- Things you can press ----
// Once on each computer, before it's used for a real day.
let okay = false;
function agreed(then) {
  try { okay ||= localStorage.getItem('say-again-agreed') === 'yes'; } catch { /* ask again next time */ }
  if (okay) return true;
  $('#agree').onclose = () => { if ($('#agree').returnValue !== 'yes') return; okay = true; try { localStorage.setItem('say-again-agreed', 'yes'); } catch { /* ask again next time */ } then(); };
  $('#agree').returnValue = ''; $('#agree').showModal(); return false;
}
const TAKEN = 'Someone already has that name, or one too close to it';
let timer = null;
const stop = () => { clearInterval(timer); timer = null; };
const step = () => { load(); const n = day.step || 0, c = DAY[n]; if (!demo || !c) { stop(); return draw(); } day.step = n + 1; say(c.text, c.speaker, DEMO_AT[n]); reply = ''; draw(); };
const DO = {
  play() { if (timer) stop(); else { if (day.step >= DAY.length) restart(); timer = setInterval(step, 2600); step(); } draw(); },
  mine() { if (!agreed(() => DO.mine())) return; stop(); stopListening(); use(false); location.hash = 'set-up'; draw(); },
  demo() { stop(); stopListening(); use(true); location.hash = ''; draw(); },
  add() { const name = tidy($('#new-name').value), role = $('#new-role').value.trim(); if (!name || !role) return ($('#new-name').value ? $('#new-role') : $('#new-name')).focus(); if (taken(name)) { $('#new-name').setCustomValidity(TAKEN); return $('#new-name').reportValidity(); } day.people.push({ name, role }); save(); draw(); $('#new-name').focus(); },
  clear(b) { if (b.dataset.sure) { stopListening(); restart(); last = ''; draw(); $('[data-do=clear]').textContent = 'New day started'; } else { b.dataset.sure = 1; b.textContent = 'Erase today\'s calls? Press again'; } },
  fresh() { stopListening(); restart(); draw(); },
  print() { print(); },
};
$('#page').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.do) DO[b.dataset.do](b); if (b.dataset.remove) { load(); remove(b.dataset.remove); draw(); } });
$('#page').addEventListener('keydown', e => { if (e.key === 'Enter' && /^new-/.test(e.target.id)) DO.add(); });
$('#page').addEventListener('change', e => {
  const { field: f, person: p, key: k } = e.target.dataset, v = tidy(e.target.value);
  if (f) { if (/lunch|wrap/.test(f) && v && !/^(?:[01]?\d|2[0-3])(?::[0-5]\d)?(?: ?[ap]m)?$/i.test(v)) { e.target.setCustomValidity('Write it like 1:00'); return e.target.reportValidity(); } day[f] = v; save(); return sync(); }
  if (!p) return; if (!v) return e.target.value = e.target.defaultValue;
  if (k === 'name' && taken(v, p)) { e.target.setCustomValidity(TAKEN); return e.target.reportValidity(); }
  // Fill in the new name on this row without redrawing, so nothing half typed is lost.
  load(); edit(p, k, v); e.target.value = e.target.defaultValue = v; if (k === 'name') for (const x of e.target.closest('.row').querySelectorAll('[data-person], [data-remove]')) x.dataset[x.dataset.remove ? 'remove' : 'person'] = v; else e.target.closest('.row').querySelectorAll('input').forEach(x => { x.className = color(v); });
});
$('#page').addEventListener('input', e => { e.target.setCustomValidity?.(''); if (e.target.className === 'find') { find = e.target.value; draw(); } });
/** Something it isn't sure it heard. It waits in the box for 45 seconds, and the screens stay as they are. */
let waiting;
function clearPrompt() {
  clearTimeout(waiting);
  const box = $('#text');
  if (box.value === box.dataset.heard) box.value = '';
  delete box.dataset.heard;
}
function ask(text, why) {
  clearPrompt();
  const box = $('#text'), free = !box.value.trim();
  if (free) box.value = box.dataset.heard = text;
  const message = free ? why + " Fix it if it's wrong, then press Send." : why + ' It heard: ' + text;
  reply = message;
  waiting = setTimeout(() => { clearPrompt(); if (reply === message) reply = ''; draw(); }, 45000);
  draw();
}
function stopListening() {
  ear.stop();
  clearPrompt(); reply = '';
  $('#ear span').textContent = '';
  $('#ear').className = '';
  $('#listen').textContent = 'Listen to a walkie';
}
/** One call, typed or heard. A microphone hears the whole room, so what it hears is only kept if it's a call. */
function take(text, speaker, heard) {
  stop(); load(); sync();
  // Everybody repeats "Rolling". Once is enough.
  const last = day.log.at(-1); const same = heard && last?.speaker === speaker && last.text === text && now() - last.min < 2;
  // Look at what it would do first, so talk that isn't a call is never written down or sent to another window.
  const try_ = heard ? would(text, speaker) : null; if (same && !try_.strips.some(s => s.kind === 'alert')) return;
  if (heard && !(try_.corrected || try_.strips.length || try_.set || try_.people.length)) { if (try_.maybe) return ask(text, `Maybe: ${try_.maybe}.`); reply = 'That wasn\'t a call, so it wasn\'t kept.'; return draw(); }
  if (heard && !ear.likely(try_, day.people.map(p => p.name))) return ask(text, 'Not sure it heard that right.');
  const r = say(text, speaker);
  reply = r.strips.length ? r.strips.map(s => ({ done: 'Done: ', dropped: 'Never mind: ' }[s.status] || '') + plain(s.say)).join('. ') : r.set ? `${r.set.say}. ${r.set.means}` : r.people.length ? r.people.map(p => `${p.who}: ${p.where}`).join('. ') : r.maybe ? `Maybe: ${r.maybe}. The screens didn't change.` : r.note ? `${r.note.term}: ${r.note.means}` : 'Heard it. Nothing changed.';
  draw();
}
$('#call').addEventListener('submit', e => { e.preventDefault(); const text = $('#text').value.trim(); if (!text) return; clearPrompt(); $('#text').value = ''; take(text, $('#speaker').value); });
// A walkie next to the computer. It can't tell who's talking, so those calls come from "Someone".
$('#listen').addEventListener('click', () => {
  const show = (s, over) => { $('#ear span').textContent = s; $('#listen').textContent = over ? 'Listen to a walkie' : 'Stop listening'; $('#ear').className = !over && s.startsWith('Listening') ? 'on' : ''; };
  if (ear.listening()) { stopListening(); return draw(); }
  if (!agreed(() => $('#listen').click())) return;
  ear.start({ names: () => day.people.map(p => p.name), heard: t => take(ear.callText(t, part => would(part, 'Someone')), 'Someone', true), tell: show });
});
$('#undo').addEventListener('click', () => {
  stop(); load();
  const target = day.log.at(-1);
  if (!target || !confirm('Take back this call from ' + target.speaker + '?\n\n' + target.text + '\n\nThis changes every screen, including active warnings.')) return draw();
  load();
  const current = day.log.at(-1);
  if (current && current.id === target.id && current.text === target.text && current.speaker === target.speaker) {
    undo(); reply = 'Took back: ' + target.text;
  } else reply = 'Another call came in. Nothing was taken back.';
  draw();
});
addEventListener('hashchange', () => { find = reply = ''; draw(); scrollTo(0, 0); });
addEventListener('storage', () => {
  load();
  // Don't replace an in-progress crew edit when another screen hears a call.
  const panel = $('#setup-warnings');
  if (panel && $('#page').contains(document.activeElement)) {
    sync(); panel.innerHTML = warnings(); last = '';
  } else draw();
});
setInterval(() => { if (location.hash !== '#set-up') draw(); }, 5000);
load(); draw();
