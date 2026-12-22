// One screen for each person on set. Everything stays in this browser. Open a window for each person and they all keep up with each other.
import { sayAgain } from '../src/index.js';
import { DAY, CREW } from '../src/day.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const up = s => s && s[0].toUpperCase() + s.slice(1);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

// ---- What gets saved: the show, the people and every call ----
const DEMO = { show: 'Motel Picture', day: '4 of 12', place: 'Motel, pool side', lunch: '1:00', wrap: '6:30', people: Object.entries(CREW).map(([name, role]) => ({ name, role })), log: [] };
const EMPTY = { show: '', day: '', place: '', lunch: '', wrap: '', people: [], log: [] };
const read = (k, or) => { try { return JSON.parse(localStorage.getItem(k)) ?? or; } catch { return or; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* Private windows can't save. It still works until you close it. */ } };
const copy = v => JSON.parse(JSON.stringify(v));
let demo, day;
const load = () => { demo = read('say-again-demo-on', true); day = read(demo ? 'say-again-demo' : 'say-again-day', copy(demo ? DEMO : EMPTY)); };
const save = () => { write('say-again-demo-on', demo); write(demo ? 'say-again-demo' : 'say-again-day', day); };

// ---- Time, as minutes since midnight ----
const clock = m => `${Math.floor(m / 60 + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')}`;
const real = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const DEMO_AT = (() => { let last = 0; return DAY.map(c => { const [h, m] = c.at.split(':').map(Number); let v = h % 12 * 60 + m; while (v < last) v += 720; return last = v; }); })();
const now = () => demo ? day.log.at(-1)?.min ?? DEMO_AT[0] : real();
const ago = m => m < 1 ? 'Now' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr ${m % 60 ? m % 60 + ' min' : ''}`.trim();

// ---- Listening ----
let radio, asked, since, done, heard, key;
function start() {
  const cast = day.people.filter(p => /^cast\b|actor|talent$/i.test(p.role)).map(p => p.name);
  radio = sayAgain({ crew: day.people.map(p => p.name), cast }); asked = {}; since = {}; done = []; heard = 0; key = JSON.stringify([demo, day.people, day.lunch, day.wrap]);
  if (day.wrap) radio.hear(`Wrap is at ${day.wrap}`); if (day.lunch) radio.hear(`Lunch is at ${day.lunch}`);
}
function hear({ text, speaker, min }) {
  const r = radio.hear(text, { speaker, at: clock(min) });
  for (const s of r.strips) {
    if (s.status === 'new' || (s.status === 'changed' && s.kind === 'delay')) asked[s.id] = { by: speaker, min };
    if (s.status === 'done') done.push({ min, say: s.say, by: s.by, kind: s.kind });
  }
  for (const p of r.people) since[p.who] = min;
  return r;
}
function sync() { let r; if (key !== JSON.stringify([demo, day.people, day.lunch, day.wrap]) || heard > day.log.length) start(); while (heard < day.log.length) r = hear(day.log[heard++]); return r; }

// ---- What each role needs to see ----
const DEPTS = [[/hair|make ?up/i, 'hair and makeup'], [/wardrobe|costume/i, 'wardrobe'], [/camera|\bac\b|\bdp\b/i, 'camera'], [/grip/i, 'grip'], [/electric|gaffer|spark|lighting/i, 'electric'], [/sound|boom/i, 'sound'], [/prop/i, 'props'], [/location/i, 'locations'], [/transpo|driver/i, 'transpo']];
const view = role => /^cast\b|actor|^talent$/i.test(role) ? 'cast' : /talent/i.test(role) ? 'talent' : /\bpa\b|runner|production assistant/i.test(role) ? 'pa' : DEPTS.find(([r]) => r.test(role))?.[1] || 'ad';
const wait = s => now() - (asked[s.id]?.min ?? now()), over = s => s.kind === 'delay' && s.minutes ? wait(s) - s.minutes : 0;
function jobs({ name, role }) {
  const v = view(role), open = radio.board().open.filter(s => !['alert', 'time'].includes(s.kind)), late = s => /^(delay|late|eta)$/.test(s.kind);
  const mine = s => s.by === name || (v === 'ad' ? true : v === 'cast' ? !late(s) && new RegExp(`\\b(?:${name.replace(/\W/g, '\\$&')}|first team)\\b`, 'i').test(s.say) : v === 'talent' ? s.departments.includes('talent') && !late(s) : v === 'pa' ? !s.departments.includes('talent') && !s.by : s.departments.includes(v) || s.departments.includes('all'));
  return open.filter(mine).sort((a, b) => (over(b) > 0) - (over(a) > 0) || !!a.by - !!b.by || wait(b) - wait(a));
}
const forActor = s => s.say.replace(/^(?:Find|Bring) .+? (?:and bring )?to (.+)$/, (_, p) => `Go to ${p}`).replace(/^Find .+$/, 'They are looking for you');

// ---- Pieces of a screen ----
const table = (name, cols, head, rows) => `<section class="table ${name}" style="--cols:${cols}"><div class="row head">${head.map(h => `<span>${h}</span>`).join('')}</div>${rows.join('')}</section>`;
const row = cells => `<div class="row">${cells.map(c => Array.isArray(c) ? `<span data-l="${c[0]}">${c[1]}</span>` : `<span>${c}</span>`).join('')}</div>`;
function top(name, role) {
  const s = radio.board().set, next = radio.board().open.filter(x => x.kind === 'time' && !(s?.name === 'wrap' && /^Wrap/.test(x.say)));
  return `<header class="top"><div><h1>${esc(name)}</h1><p class="time">${esc(role)}</p></div><b class="state ${s?.name || ''}">${esc(s?.say || 'Not rolling yet')}</b><b class="clock">${clock(now())}</b></header>
  <p class="info"><span class="dim">${esc([day.show, day.day && `day ${day.day}`].filter(Boolean).join(', ') || 'No show set up yet')}</span>${next.map(x => `<span>${esc(x.say).replace(/(\d+:\d+(?: [AP]M)?|\d+ [AP]M)/, '<span class="time">$1</span>')}</span>`).join('')}</p>`;
}
const warnings = () => { const a = radio.board().open.filter(s => s.kind === 'alert'); return a.length ? table('jobs', '1fr 190px 110px', ['Heads up', 'Called by', 'Time'], a.map(s => row([`<mark>${esc(s.say)}</mark>`, ['Called by', esc(asked[s.id]?.by)], ['at', `<span class="time">${clock(asked[s.id]?.min ?? now())}</span>`]]))) : ''; };
function list(me) {
  const v = view(me.role), rows = jobs(me); if (!rows.length) return `<section class="table"><div class="row head"><span>${v === 'ad' ? 'Waiting on' : 'To do'}</span></div><div class="row dim">${v === 'ad' ? 'Nothing. Everyone has what they need.' : 'Nothing for you right now.'}</div></section>`;
  return table('jobs', '1fr 150px 170px 120px', [v === 'ad' ? 'Waiting on' : 'To do', 'Asked by', 'Who has it', 'Waiting'], rows.map((s, i) => {
    const o = over(s), say = esc(v === 'cast' ? forActor(s) : s.say), hot = !i && (o > 0 || !s.by || s.by === me.name);
    return row([hot ? `<mark>${say}</mark>` : say, ['Asked by', esc(asked[s.id]?.by)], ['Who has it:', s.by === me.name ? '<b>You</b>' : s.by ? esc(s.by) : s.kind === 'delay' ? '' : '<span class="dim">Nobody yet</span>'], ['Waiting:', o > 0 ? `<span class="late">${o} over</span>` : `<span class="time">${ago(wait(s))}</span>`]]);
  }));
}
function cast() {
  const b = radio.board(), names = day.people.filter(p => view(p.role) === 'cast'); if (!names.length) return '';
  return table('cast', '190px 260px 110px 1fr', ['Cast', 'Where', 'Since', ''], names.map(({ name }) => {
    const p = b.people.find(x => x.who === name), d = b.open.find(s => /^(delay|late|eta)$/.test(s.kind) && s.say.startsWith(name + ' ')), o = d ? over(d) : 0;
    const note = !d ? '' : d.kind !== 'delay' ? `<span class="late">${esc(up(d.say.slice(name.length + 1)))}</span>` : !d.minutes ? 'Needs a minute' : o > 0 ? `<span class="late">${o} min over</span> <span class="dim">asked for ${d.minutes} more at ${clock(asked[d.id].min)}</span>` : `${d.minutes - wait(d)} min left`;
    return row([`<b>${esc(name)}</b>`, p ? esc(up(p.where)) : '<span class="dim">Not here yet</span>', p ? `<span class="time">${clock(since[name])}</span>` : '', note]);
  }));
}
const said = (calls, n) => calls.slice(-n).reverse().map((c, i) => `<div class="row ${i ? '' : 'new'}"><span class="time">${clock(c.min)}</span><span>${esc(c.speaker)}</span><span>${esc(c.text)}</span></div>`).join('');
const onRadio = () => `<section class="radio" style="--cols:80px 90px 1fr"><div class="row head"><span style="grid-column:1/-1">On the radio</span></div>${day.log.length ? said(day.log, 3) : '<p class="dim">Nothing said yet.</p>'}</section>`;

// ---- Pages ----
function person(me) { const v = view(me.role); return top(me.name, `${me.role} screen`) + warnings() + list(me) + (['talent', 'hair and makeup', 'wardrobe', 'transpo'].includes(v) || /2nd|second/i.test(me.role) ? cast() : '') + onRadio(); }
function everyone() {
  const rows = day.people.map(p => { const j = jobs(p)[0]; return `<a class="row" href="#${slug(p.name)}"><b>${esc(p.name)}</b><span class="time">${esc(p.role)}</span><span>${j ? esc(view(p.role) === 'cast' ? forActor(j) : j.say) : '<span class="dim">Nothing right now</span>'}</span></a>`; });
  return top('Everyone', 'Pick whose screen this is') + (rows.length ? table('people', '180px 200px 1fr', ['Name', 'Role', 'Right now'], rows) : '<p>Nobody here yet. <a class="late" href="#set-up">Set up your day</a> to add people.</p>')
    + `<div class="actions">${demo ? `<button data-do="play">${timer ? 'Pause' : day.log.length >= DAY.length ? 'Play the demo again' : 'Play the demo day'}</button><button data-do="mine">Use my own crew</button>` : '<button data-do="demo">See the demo day</button>'}</div>` + onRadio();
}
let find = '';
function theDay() {
  const r = radio.report(), q = find.toLowerCase(), calls = day.log.filter(c => !q || `${c.speaker} ${c.text}`.toLowerCase().includes(q));
  return top('The day', day.place || 'Everything so far') + `<p class="info">${[['First roll', r.firstRoll], ['Lunch', r.lunch], ['Back', r.backFromLunch], ['Wrap', r.wrap], ['Takes', r.takes], ['Done', done.length], ['Still open', r.stillOpen.length]].map(([a, b]) => `<span>${a} <span class="time">${b ?? 'not yet'}</span></span>`).join('')}</p><div class="actions"><button data-do="print">Print</button></div>`
    + table('got', '90px 1fr 120px', ['Done', '', ''], done.length ? done.slice().reverse().map(d => row([`<span class="time">${clock(d.min)}</span>`, esc(d.say) + (d.kind === 'alert' ? ', cleared' : ''), esc(d.by)])) : ['<div class="row dim">Nothing finished yet.</div>'])
    + `<section class="table" style="--cols:90px 110px 1fr"><h2>Said on the radio</h2><input class="find" type="search" aria-label="Search what was said" placeholder="Search ${day.log.length} calls" value="${esc(find)}">${calls.length ? said(calls, 9999) : '<p class="dim">No calls match.</p>'}</section>`;
}
const field = (k, label, hint) => `<label>${label}<input data-field="${k}" value="${esc(day[k])}" placeholder="${hint}"></label>`;
function setUp() {
  if (demo) return top('Set up', 'Your own day') + '<p>You\'re looking at the demo crew. Your own day starts empty, and the demo stays as it is.</p><div class="actions"><button data-do="mine">Use my own crew</button></div>';
  return top('Set up', 'Your own day') + `<div class="set">${field('show', 'Show', 'Name of the show')}${field('day', 'Day', '4 of 12')}${field('place', 'Location', 'Where you are')}${field('lunch', 'Lunch', '1:00')}${field('wrap', 'Wrap', '6:30')}</div><h2>People</h2><p class="dim">The role decides what they see: 1st AD, Talent PA, Set PA, Hair, Wardrobe, Props, Key grip, Cast.</p>
  ${table('people', '1fr 1fr 110px', ['Name', 'Role', ''], [...day.people.map((p, i) => row([`<input data-person="${i}" data-key="name" aria-label="Name" value="${esc(p.name)}">`, `<input data-person="${i}" data-key="role" aria-label="Role of ${esc(p.name)}" value="${esc(p.role)}">`, `<button data-remove="${i}">Remove</button>`])), row(['<input id="new-name" aria-label="New name" placeholder="Name">', '<input id="new-role" aria-label="New role" placeholder="Role">', '<button data-do="add">Add</button>'])])}
  <div class="actions"><button data-do="clear">Start a new day</button><button data-do="demo">See the demo day</button></div>`;
}

let last = '';
function draw() {
  sync(); const at = decodeURIComponent(location.hash.slice(1)), me = day.people.find(p => slug(p.name) === at), html = me ? person(me) : at === 'the-day' ? theDay() : at === 'set-up' ? setUp() : everyone();
  document.title = `${me ? `${me.name}, ${me.role} screen` : 'Say Again'}${radio.board().set?.name === 'rolling' ? ' (rolling)' : ''}`;
  if (html !== last) { const f = document.activeElement?.className === 'find' ? document.activeElement.selectionStart : null; $('#page').innerHTML = last = html; if (f !== null) { const i = $('.find'); i?.focus(); i?.setSelectionRange(f, f); } }
  $('#call').hidden = at === 'the-day' || at === 'set-up' || !day.people.length;
  const names = day.people.map(p => `<option>${esc(p.name)}</option>`).join(''), sp = $('#speaker'); if (sp.dataset.names !== names) { sp.innerHTML = names; sp.dataset.names = names; } if (me && sp.dataset.me !== at) sp.value = me.name; sp.dataset.me = at;
  const links = [['', 'Everyone'], ...(me ? [[at, me.name]] : []), ['the-day', 'The day'], ['set-up', 'Set up']]; $('#nav').innerHTML = links.map(([h, t]) => `<a href="#${h}" ${h === (me || ['the-day', 'set-up'].includes(at) ? at : '') ? 'aria-current="page"' : ''}>${esc(t)}</a>`).join('');
}

// ---- Things you can press ----
let timer = null;
const stop = () => { clearInterval(timer); timer = null; };
const step = () => { load(); if (!demo || day.log.length >= DAY.length) { stop(); return draw(); } const n = day.log.length, c = DAY[n]; day.log.push({ text: c.text, speaker: c.speaker, min: DEMO_AT[n] }); save(); draw(); };
const DO = {
  play() { if (timer) stop(); else { if (day.log.length >= DAY.length) { day = copy(DEMO); save(); } timer = setInterval(step, 2600); step(); } draw(); },
  mine() { stop(); save(); write('say-again-demo-on', false); load(); location.hash = 'set-up'; draw(); },
  demo() { stop(); write('say-again-demo-on', true); load(); location.hash = ''; draw(); },
  add() { const name = $('#new-name').value.trim(), role = $('#new-role').value.trim(); if (!name || !role) return ($('#new-name').value ? $('#new-role') : $('#new-name')).focus(); if (day.people.some(p => slug(p.name) === slug(name))) return $('#new-name').select(); day.people.push({ name, role }); save(); draw(); $('#new-name').focus(); },
  clear(b) { if (b.dataset.sure) { day.log = []; save(); draw(); } else { b.dataset.sure = 1; b.textContent = 'Erase today\'s calls? Press again'; } },
  print() { print(); },
};
$('#page').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.do) DO[b.dataset.do](b); if (b.dataset.remove) { day.people.splice(+b.dataset.remove, 1); save(); draw(); } });
$('#page').addEventListener('keydown', e => { if (e.key === 'Enter' && /^new-/.test(e.target.id)) DO.add(); });
$('#page').addEventListener('change', e => {
  const { field: f, person: p, key: k } = e.target.dataset, v = e.target.value.trim();
  if (f) { if (/lunch|wrap/.test(f) && v && !/^\d{1,2}(:\d{2})?( ?[ap]m)?$/i.test(v)) { e.target.setCustomValidity('Write it like 1:00'); return e.target.reportValidity(); } day[f] = v; } else if (p && v) day.people[p][k] = v; else return; save(); sync();
});
$('#page').addEventListener('input', e => { e.target.setCustomValidity?.(''); if (e.target.className === 'find') { find = e.target.value; draw(); } });
$('#call').addEventListener('submit', e => {
  e.preventDefault(); const text = $('#text').value.trim(); if (!text) return; stop(); load(); sync();
  day.log.push({ text, speaker: $('#speaker').value, min: now() }); save(); const r = sync(); draw(); $('#text').value = '';
  $('#reply').textContent = r.strips.length ? r.strips.map(s => ({ done: 'Done: ', dropped: 'Never mind: ' }[s.status] || '') + s.say).join('. ') : r.set ? `${r.set.say}. ${r.set.means}` : r.people.length ? r.people.map(p => `${p.who}: ${p.where}`).join('. ') : r.maybe ? `Maybe: ${r.maybe}. The screens didn't change.` : r.note ? `${r.note.term}: ${r.note.means}` : 'Heard it. Nothing changed.';
});
addEventListener('hashchange', () => { find = ''; $('#reply').textContent = ''; draw(); scrollTo(0, 0); });
addEventListener('storage', () => { load(); if (location.hash !== '#set-up') draw(); });
setInterval(() => { if (location.hash !== '#set-up') draw(); }, 5000);
load(); draw();
