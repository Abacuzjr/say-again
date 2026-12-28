import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoard } from '../src/board.js';
import { DAY, CREW } from '../src/day.js';
import en from '../src/words.js';
import { LANGS, draw, sayAgain } from '../src/index.js';
import { explain, terms } from '../src/lingo.js';

const names = Object.keys(CREW);
const hear = (...calls) => { const b = createBoard(names, ['Nora', 'Elias']); calls.forEach(([t, s = 'Ty']) => b.hear(t, s)); return b; };
const open = b => b.open.map(en.say);

test('one messy call becomes two clear strips', () => {
  const b = hear(['Can I get eyes on talent? Hair needs her in 5, and lunch got pushed to 1:30.']);
  assert.deepEqual(open(b), ['Lunch moved to 1:30', 'Find talent and bring to hair']);
  assert.equal(b.open[1].mins, 5);
});
test('works on speech with no punctuation', () => {
  const b = hear(['can i get eyes on nora hair needs her in five minutes and lunch got pushed to 1:30']);
  assert.deepEqual(open(b), ['Lunch moved to 1:30', 'Find Nora and bring to hair']);
});
test('someone takes it, then it clears', () => {
  const b = hear(['Take Nora to hair please'], ['Copy, walking her over', 'Dev']);
  assert.equal(b.open[0].by, 'Dev');
  b.hear('Nora is in the chair', 'Jo');
  assert.equal(b.open.length, 0); assert.equal(b.done.length, 1); assert.equal(b.where.Nora.place, 'hair');
});
test('set states', () => {
  for (const [t, s] of [['Rolling!', 'rolling'], ['Cut. Back to one.', 'reset'], ['Last looks', 'lastlooks'], ["That's a wrap", 'wrap'], ['Martini is up', 'martini']]) assert.equal(hear([t]).state, s, t);
});
test('copy and unknown talk add nothing', () => {
  for (const t of ['Copy that', '10-4', 'I love this song', 'Radio check']) { const b = hear([t]); assert.equal(b.open.length, 0, t); assert.equal(b.state, null, t); }
});
test('repeating a time does not make a second strip', () => {
  assert.equal(hear(['Lunch is pushed to 1:30'], ['Copy, lunch at 1:30']).open.length, 1);
});
test('bathroom break is about the speaker', () => {
  assert.equal(hear(["I'm 10-1", 'Mina']).where.Mina.place, '10-1');
});
test('the demo day plays clean', () => {
  const b = createBoard(names, ['Nora', 'Elias']), quiet = [];
  for (const c of DAY) {
    const { changed } = b.hear(c.text, c.speaker); if (!changed) quiet.push(c.text);
    for (const i of [...b.open, ...b.done]) assert.doesNotMatch(en.say(i), /undefined|null/);
  }
  assert.deepEqual(quiet, ['Good morning everybody, radio check.', 'Copy, 10 more on Nora.']);
  assert.equal(b.state, 'wrap');
  assert.deepEqual(open(b), ["Tomorrow's call time is 7 AM"]);
});
test('real set talk, one call at a time', () => {
  const calls = { 'Has anyone seen Elias': 'Find Elias', 'Nora wants a coffee': 'Bring a coffee to Nora', 'Need a sandbag at camera': 'Bring a sandbag to camera', 'Hair and makeup to set': 'Bring hair and makeup to set',
    'Release second team': 'Release second team', 'Lunch in 10': 'Lunch in 10 minutes', "We're pushing lunch to 2 o'clock": 'Lunch moved to 2', 'Crew call is 7 AM tomorrow': "Tomorrow's call time is 7 AM", 'Grace until 1:30': 'Grace until 1:30',
    'Elias is running 15 minutes late': 'Elias is 15 minutes late', 'Van is 5 out': 'The van arrives in 5 minutes', "Someone's hurt on set": 'Medic needed on set', 'Camera needs two minutes': 'Camera needs 2 more minutes',
    'Can you bring Nora back to her trailer': 'Bring Nora to the trailer', 'Company move to the pool': 'Company move to the pool' };
  for (const [call, strip] of Object.entries(calls)) { const b = hear([call]); assert.deepEqual(open(b), [strip], call); }
  const states = { 'Hold the work': 'hold', "We're clear, you can move": 'clear', 'Pictures up': 'up', 'And cut': 'cut', 'Lock it up please, rolling': 'rolling', 'Gate is good, moving on': 'moving', 'Lunch is up': 'lunch' };
  for (const [call, s] of Object.entries(states)) assert.equal(hear([call]).state, s, call);
});
test('strike that takes it back', () => {
  const b = hear(['Can I get two apple boxes to camera'], ['Cancel the apple boxes']); assert.equal(b.open.length, 0); assert.equal(b.done.length, 0);
});
test('odd things people type never crash it', () => {
  for (const t of ['', '???', '(((', 'a'.repeat(3000), 'need need need', 'Cut!!! Cut!!!', '10-1 10-1', 'hair needs', 'lunch at', '<b>hi</b>', 'can i get']) hear([t]);
  assert.doesNotThrow(() => { const b = createBoard(['A.J.', 'Mo (stunts)', '']); b.hear('Mo, take A.J. to set', 'You'); });
});
test('hear returns only what changed', () => {
  const r = sayAgain({ crew: ['Dev'], cast: ['Nora'] });
  const a = r.hear('Can I get eyes on Nora? Hair needs her in 5.');
  assert.deepEqual(a.strips.map(s => [s.status, s.say, s.minutes]), [['new', 'Find Nora and bring to hair', 5]]);
  assert.deepEqual(r.hear('I have Nora', { speaker: 'Dev' }).strips.map(s => [s.status, s.by]), [['taken', 'Dev']]);
  const c = r.hear('Nora landed in hair');
  assert.deepEqual(c.strips.map(s => s.status), ['done']); assert.deepEqual(c.people, [{ who: 'Nora', where: 'hair' }]);
  assert.equal(r.hear('Rolling!').set.say, 'Rolling');
  assert.deepEqual(r.hear('I love this song'), { heard: 'I love this song', speaker: 'You', at: null, set: null, strips: [], note: null, maybe: null, about: [], people: [] });
  assert.equal(r.board().open.length, 0);
});
test('every example call in the dictionary is understood', () => {
  const said = terms().filter(t => t.say); assert.ok(said.length > 50);
  for (const { say: call } of said) {
    const r = sayAgain({ crew: ['Dev'], cast: ['Nora'] }); r.hear('Take Nora to hair'); r.hear('I need the ladder at camera');
    const x = r.hear(call, { speaker: 'Dev' }); assert.ok(x.set || x.strips.length || x.people.length, call);
  }
});
test('LINGO.md matches src/lingo.js', () => {
  const page = readFileSync(new URL('../LINGO.md', import.meta.url), 'utf8');
  for (const t of terms()) assert.ok(page.includes(`| **${t.term}** | ${t.means} |`), `${t.term}: run npm run lingo`);
});
test('looks up set talk', () => {
  for (const [q, a] of [["what's a stinger?", 'Stinger'], ['c47', 'C-47'], ['what does abby mean', 'Abby Singer'], ['apple boxes', 'Apple box']]) assert.equal(explain(q)?.term, a);
  assert.equal(explain('what is a spaceship'), null);
});
test('step away and see only what you missed', () => {
  const r = sayAgain({ cast: ['Nora'] }); r.hear('I need a flag at camera'); r.hear('Take Nora to hair'); r.leave();
  r.hear('Nora landed'); r.hear('Cancel the flag'); r.hear('Lunch is pushed to 2'); r.hear('Rolling');
  const m = r.back(); assert.deepEqual(m.strips.map(s => s.status), ['new', 'done', 'dropped']); assert.equal(m.set.say, 'Rolling'); assert.equal(r.back(), null);
});
test('the day in numbers', () => {
  const r = sayAgain({ crew: names, cast: ['Nora', 'Elias'] }); for (const c of DAY) r.hear(c.text, c);
  assert.deepEqual(r.report(), { takes: 3, movedOn: 1, firstRoll: '8:24', lunch: '1:30', backFromLunch: '2:30', wrap: '6:28', stillOpen: [] });
});

const lines = readFileSync(new URL('./calls.txt', import.meta.url), 'utf8').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#'));
const answer = call => {
  const r = sayAgain({ crew: ['Rosa', 'Dev', 'Mina', 'Gus'], cast: ['Nora', 'Elias'] }); r.hear('Take Nora to hair'); r.hear('I need the jacket on set');
  let x; for (const c of call.split('  >  ')) x = r.hear(c, { speaker: 'Ty' });
  const status = { done: 'Done: ', dropped: 'Never mind: ' };
  return [x.set && x.set.say.toUpperCase(), ...x.strips.map(s => (status[s.status] || '') + s.say + (s.status === 'taken' ? ` (${s.by})` : '')), ...x.people.map(p => `${p.who}: ${p.where}`), x.note && `${x.note.term}: ${x.note.means}`].filter(Boolean).join(' + ');
};
test('every line in calls.txt', () => { for (const l of lines) { const [call, want = ''] = l.split('  =>  '); assert.equal(answer(call), want, call); } });
test('lunch does the math', () => {
  const r = sayAgain(); r.hear('Lunch is at 1'); assert.equal(r.hear('Lunch is pushed 30 minutes').strips[0].say, 'Lunch moved to 1:30');
  r.hear('Lunch is at 12:45'); assert.equal(r.hear('Pushing lunch half an hour').strips[0].say, 'Lunch moved to 1:15');
});
test('one department at a time', () => {
  const r = sayAgain({ cast: ['Nora'], department: 'wardrobe' });
  assert.equal(r.hear('Need a sandbag at camera').strips.length, 0); assert.equal(r.hear('Wardrobe needs Nora in 5').strips.length, 1); assert.equal(r.hear('Lunch is at 1').strips.length, 1);
  assert.throws(() => sayAgain({ department: 'potato' }), /hair and makeup/);
});

test('"he" is whoever this call names, not the last person', () => {
  const r = sayAgain({ cast: ['Nora', 'Elias'] }); r.hear('Take Nora to hair');
  const x = r.hear("Elias overslept, he's leaving now"); assert.deepEqual(x.people, [{ who: 'Elias', where: 'on the way' }]);
  for (const c of ['Rolling', 'Cut', 'Lunch is at 1', 'Need a flag at camera', 'Moving on']) r.hear(c);
  assert.equal(r.hear('Take her to makeup').strips.length, 0, 'too long ago to guess who');
});
test('people arrive where they were headed', () => {
  const r = sayAgain({ cast: ['Nora'] }); r.hear('Hair needs Nora'); assert.deepEqual(r.hear('Nora landed').people, [{ who: 'Nora', where: 'hair' }]);
});
test('make that three', () => {
  const r = sayAgain(); r.hear('Need two sandbags at camera'); assert.equal(r.hear('Actually, make that three').strips[0].say, 'Bring three sandbags to camera'); assert.equal(r.board().open.length, 1);
  r.hear('Wet floor by the pool'); r.hear('Copy, flying in the sandbags', { speaker: 'Gus' }); assert.equal(r.hear('Make that four sandbags').strips[0].say, 'Bring four sandbags to camera'); assert.equal(r.board().open.find(s => s.kind === 'item').by, 'Gus');
});
test('a guess is marked as a guess and never touches the board', () => {
  const r = sayAgain({ cast: ['Nora', 'Elias'] }), x = r.hear("Nora's just finishing up in makeup");
  assert.equal(x.maybe, 'Nora is done in makeup'); assert.deepEqual(x.strips, []); assert.deepEqual(x.people, []); assert.equal(r.board().open.length, 0);
  assert.deepEqual(r.hear('Nora something something').about, ['Nora']); assert.equal(r.hear('I love this song').maybe, null);
});
test('half sentences never reach the board', () => {
  const r = sayAgain({ cast: ['Nora'] });
  for (const c of ['Can I get a sandbag on this stand before it falls?', 'Get those cables off the floor', 'Tell makeup we need Nora in five no matter what']) for (const s of r.hear(c).strips) assert.doesNotMatch(s.say, /\b(?:we|it|before|off)\b/, s.say);
});
test('the board fits the screen it is given', () => {
  const r = sayAgain({ crew: names, cast: ['Nora', 'Elias'] }); let last;
  for (const c of DAY) { last = r.hear(c.text, c); for (const width of [44, 60, 80, 140]) for (const l of draw({ board: r.board(), last, done: r.done, time: c.at }, { width, color: false })) assert.ok([...l].length <= Math.max(44, width), `${width}: ${l}`); }
});
test('junk never breaks it or slows it down', () => {
  const words = lines.join(' ').replace(/=>/g, '').split(/\s+/); let seed = 3; const pick = n => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  const r = sayAgain({ crew: ['A.J.', 'Mo (stunts)'], cast: ['Nora', 'Elias'] }), start = Date.now();
  for (let i = 0; i < 1500; i++) { const x = r.hear(Array.from({ length: 1 + pick(14) }, () => words[pick(words.length)]).join(' ')); for (const s of x.strips) assert.ok(s.say && !/undefined|null|NaN/.test(s.say), s.say); }
  assert.ok(Date.now() - start < 15000);
});
test('every call can be said in every language', () => {
  for (const [lang, L] of Object.entries(LANGS)) {
    assert.deepEqual(Object.keys(L.states).sort(), Object.keys(LANGS.en.states).sort(), lang); assert.deepEqual(Object.keys(L.labels), Object.keys(LANGS.en.labels), lang);
    for (const l of lines) {
      const r = sayAgain({ crew: ['Rosa', 'Dev', 'Mina', 'Gus'], cast: ['Nora', 'Elias'], lang });
      for (const c of l.split('  =>  ')[0].split('  >  ')) { const x = r.hear(c); for (const s of [...x.strips.map(s => s.say), ...x.people.map(p => p.where), x.maybe || 'ok', x.set?.say || 'ok']) assert.ok(s && !/undefined|null|NaN/.test(s), `${lang}: ${c}: ${s}`); }
    }
  }
  assert.throws(() => sayAgain({ lang: 'xx' }), /Français/);
});
test('translations read right', () => {
  const said = (lang, ...calls) => { const r = sayAgain({ cast: ['Nora', 'Elias'], lang }); let x; for (const c of calls) x = r.hear(c); return x.strips[0]?.say; };
  assert.equal(said('es', 'Take Nora to makeup'), 'Llevar a Nora a maquillaje'); assert.equal(said('es', 'Lunch is at 1'), 'Comida a la 1');
  assert.equal(said('fr', 'Take Nora to wardrobe'), 'Amener Nora aux costumes'); assert.equal(said('fr', "Need Elias's jacket on set"), "Apporter la veste d'Elias au plateau"); assert.equal(said('fr', 'Crew call is 1:30 PM'), 'Convocation à 13 h 30');
  assert.equal(said('it', 'Nora needs an umbrella'), 'Portare un ombrello a Nora'); assert.equal(said('it', 'Take Elias to wardrobe'), 'Portare Elias ai costumi');
  assert.equal(said('fr', 'Need a floofinator at camera'), 'Apporter “floofinator” à la caméra', 'a word it does not know stays in English');
});
test('the screens are served, and nothing else is', async () => {
  const { open } = await import('../bin/screens.js'), log = console.log; console.log = () => {}; const { server, port } = await open(4140); console.log = log;
  const get = async p => (await fetch(`http://127.0.0.1:${port}${p}`)).status;
  try { for (const p of ['/', '/screens/app.js', '/screens/style.css', '/screens/plex-400.woff2', '/src/index.js', '/src/lang/fr.js']) assert.equal(await get(p), 200, p); for (const p of ['/package.json', '/src/%2e%2e/package.json', '/bin/say-again.js', '/screens/nope.js']) assert.equal(await get(p), 404, p); } finally { server.closeAllConnections(); server.close(); }
});
test('each role gets its own list, and it survives midnight and undo', async () => {
  const D = await import('../screens/day.js'), real = Date.now; let at = new Date(2026, 0, 5, 23, 50).getTime(); Date.now = () => at;
  try {
    D.load(); D.use(false); D.day.people.push({ name: 'Rosa', role: '1st AD' }, { name: 'Dev', role: 'Talent PA' }, { name: 'Lou', role: 'Props' }, { name: 'Nora', role: 'Cast' }); D.sync();
    const who = Object.fromEntries(D.day.people.map(p => [p.name, () => D.jobs(p).map(s => s.say)]));
    D.say('Take Nora to set', 'Rosa'); D.say('Can I get the motel key on set?', 'Rosa');
    assert.deepEqual(who.Dev(), ['Bring Nora to set']); assert.deepEqual(who.Nora(), ['Bring Nora to set']); assert.equal(who.Rosa().length, 2); assert.match(who.Lou()[0], /motel key/);
    assert.equal(D.undo().text, 'Can I get the motel key on set?'); assert.deepEqual(who.Lou(), []);
    at += 20 * 60000; assert.equal(D.wait(D.jobs(D.day.people[1])[0]), 20); assert.equal(D.clock(D.now()), '12:10'); assert.equal(D.stale(), false);
    at += 9 * 3600000; assert.equal(D.stale(), true); D.restart(); D.sync(); assert.equal(D.stale(), false); assert.deepEqual(who.Dev(), []); assert.equal(D.day.people.length, 4);
  } finally { Date.now = real; }
});

test('someone on the way to set is done needing more time, and call times are not open work', () => {
  const r = sayAgain({ cast: ['Nora'] });
  for (const t of ['Bring Nora to hair', 'Nora is in the chair', 'I need 10 more minutes with Nora', 'Invite first team to set', 'Copy, first team is traveling']) r.hear(t);
  assert.ok(!r.board().open.some(s => s.kind === 'delay'));
  r.hear("Tomorrow's call time is 7 AM");
  assert.ok(!r.report().stillOpen.some(s => /call time/.test(s)));
});

test('someone with no name can still ask for things', () => {
  const r = sayAgain(); assert.equal(r.hear('I need two sandbags').strips[0].say, 'Bring two sandbags to you');
  for (const lang of ['es', 'fr', 'it']) assert.doesNotMatch(sayAgain({ lang }).hear('I need a ladder').strips[0].say, /You/);
});
test('strike that undoes the last thing, whatever it was', () => {
  const after = (...calls) => { const r = sayAgain({ crew: ['Dev'], cast: ['Nora'] }); for (const [t, speaker] of calls.map(c => [].concat(c))) r.hear(t, { speaker }); return r; };
  const open = r => r.board().open.map(s => s.say + (s.by ? ` (${s.by})` : ''));
  let r = after('Need a ladder at camera', 'Rolling', 'Strike that'); assert.deepEqual(open(r), ['Bring a ladder to camera']); assert.equal(r.board().set, null); assert.equal(r.report().takes, 0);
  assert.deepEqual(open(after('Lunch is at 1', 'Pushing lunch 30 minutes', 'Strike that')), ['Lunch at 1']);
  r = after('Take Nora to hair', 'Nora landed', 'Strike that'); assert.deepEqual(open(r), ['Bring Nora to hair']); assert.deepEqual(r.board().people, []); assert.equal(r.done, 0);
  assert.deepEqual(open(after('Take Nora to hair', ['I have Nora', 'Dev'], ['Strike that', 'Dev'])), ['Bring Nora to hair']);
  // It's about what the person talking said, not what somebody else said after.
  assert.deepEqual(open(after(['Need a flag at camera', 'Dev'], ['Need a ladder at camera', 'Rosa'], ['Strike that', 'Dev'])), ['Bring a ladder to camera']);
  assert.deepEqual(open(after('Need a flag at camera', 'Need a ladder at camera. Scratch that.')), ['Bring a flag to camera']);
  assert.deepEqual(open(after('Need a flag at camera', 'Need a ladder at camera', 'Strike that', 'Strike that')), ['Bring a flag to camera'], 'saying it twice only takes back one thing');
});
test('strike that says so when there is nothing else to show', () => {
  const r = sayAgain(); r.hear('Rolling'); assert.equal(r.hear('Strike that').note.term, 'Strike that'); assert.equal(r.hear('Strike that').note, null);
});
test('strike that puts the board back exactly, for every call', () => {
  const look = r => JSON.stringify([{ ...r.board(), open: r.board().open.map(({ id, ...s }) => s) }, r.report(), r.done]);
  for (const l of lines) {
    const call = l.split('  =>  ')[0].split('  >  ')[0]; if (/\b(?:strike|scratch) that\b|never ?mind/i.test(call)) continue;
    const r = sayAgain({ crew: ['Rosa', 'Dev', 'Mina', 'Gus'], cast: ['Nora', 'Elias'] }); r.hear('Take Nora to hair'); r.hear('I need the jacket on set'); r.hear('Hair needs Elias in 5');
    const was = look(r); r.hear(call); if (look(r) === was || r.board().open.some(s => /^(?:Medic|Fire|Smoke)\b/.test(s.say) && s.kind === 'alert')) continue;
    r.hear('Strike that'); assert.equal(look(r), was, call);
  }
});
test('a ladder at camera and a ladder at base camp are two jobs', () => {
  const r = sayAgain(); r.hear('Need a ladder at camera'); r.hear('Need a ladder at base camp'); assert.equal(r.board().open.length, 2);
  r.hear('Ladder landed at camera'); assert.deepEqual(r.board().open.map(s => s.say), ['Bring a ladder to base camp']);
});
test('no job is hidden from everybody', () => {
  for (const l of lines) for (const s of sayAgain({ crew: ['Dev'], cast: ['Nora', 'Elias'] }).hear(l.split('  =>  ')[0].split('  >  ')[0]).strips) assert.ok(s.departments.length, s.say);
  assert.equal(sayAgain({ department: 'grip' }).hear('Need a c-stand at the pool').strips.length, 1);
});
test('lunch does the math past noon and midnight', () => {
  const push = (at, by) => { const r = sayAgain(); r.hear(`Lunch is at ${at}`); return r.hear(`Pushing lunch ${by} minutes`).strips[0].say.replace('Lunch moved to ', ''); };
  for (const [at, by, want] of [['11:45 PM', 30, '12:15 AM'], ['11:45 AM', 30, '12:15 PM'], ['12:30 AM', 45, '1:15 AM'], ['12:30 PM', 30, '1 PM'], ['11:45', 30, '12:15'], ['13:30', 30, '14:00'], ['23:45', 30, '00:15']]) assert.equal(push(at, by), want, at);
});
test('names with dots, spaces, capitals and accents', () => {
  const cast = ['A.J.', 'Mr. K', 'Sam', 'Sam B', 'Jean-Luc', 'D’Angelo', 'Mary Ann', 'José'];
  for (const who of cast) { const r = sayAgain({ cast }); assert.equal(r.hear(`Take ${who.replace('’', "'")} to set`).strips[0]?.say, `Bring ${who} to set`); assert.deepEqual(r.hear(`${who} landed on set`).people, [{ who, where: 'set' }]); }
  const r = sayAgain({ cast }); r.hear('Take Sam to hair'); r.hear('Take Sam B to set'); assert.equal(r.board().open.length, 2);
  assert.equal(sayAgain({ cast: ['nora'] }).hear('Take Nora to set').strips[0].say, 'Bring Nora to set');
});
test('first team is there when the last one gets there', () => {
  const r = sayAgain({ cast: ['Nora', 'Elias'] }); r.hear('First team to set'); r.hear('Nora landed on set'); assert.equal(r.board().open.length, 1);
  assert.deepEqual(r.hear('Elias landed on set').strips.map(s => s.status), ['done']); assert.equal(r.board().open.length, 0);
});

test('the screens: right jobs for actors, any name, any role', async () => {
  const D = await import('../screens/day.js'); D.load(); D.use(false); D.day.people = []; D.restart();
  const crew = { Rosa: '1st AD', Dev: 'Talent PA', Nora: 'Cast', 'Zoë': 'Cast', 'J.R.': 'Cast', Kit: 'Wardrobe', Bo: 'Medic', Flo: 'Director of photography' };
  for (const name in crew) D.day.people.push({ name, role: crew[name] }); D.save(); D.sync();
  const jobs = n => D.jobs(D.day.people.find(p => p.name === n)), actor = n => jobs(n).map(D.forActor);
  D.say("Can wardrobe bring Nora's robe to set?", 'Rosa'); D.say('Can we get a chair for Nora?', 'Rosa'); assert.deepEqual(actor('Nora'), []); assert.equal(jobs('Kit').length, 1);
  for (const n of ['Nora', 'Zoë', 'J.R.']) { D.say(`Take ${n} to hair`, 'Rosa'); assert.deepEqual(actor(n), ['Go to hair'], n); }
  D.say('Can we mic Nora?', 'Rosa'); D.say('Nora needs a van to the hotel', 'Rosa'); assert.deepEqual(actor('Nora').sort(), ['Get your mic on', 'Go to hair', 'They are getting you a van to the hotel']);
  assert.deepEqual(jobs('Bo'), []); assert.equal(D.view('Cast PA'), 'pa'); assert.equal(D.view('Contractor'), 'other'); assert.equal(D.view(crew.Flo), 'camera');
  // A finished job that gets taken back isn't done any more.
  const was = D.done.length; D.say('Nora landed in hair', 'Dev'); assert.ok(D.done.length > was); D.say('Strike that', 'Dev'); assert.equal(D.done.length, was); assert.ok(actor('Nora').includes('Go to hair'));
  // Names: no two the same, none that hide a page, and a new name keeps your jobs.
  assert.ok(D.taken('nora')); assert.ok(!D.taken('Nora', 'Nora')); assert.notEqual(D.slug('The Day'), 'the-day'); assert.ok(D.slug('+++')); assert.notEqual(D.slug('José'), D.slug('Jos'));
  D.say('I have Nora', 'Dev'); D.edit('Dev', 'name', 'Dana'); assert.ok(jobs('Dana').some(s => s.by === 'Dana')); D.remove('Rosa'); D.remove('Rosa'); assert.equal(D.day.people.length, 7);
});

test('the screens: names, times and roles as people really type them', async () => {
  const D = await import('../screens/day.js'), real = Date.now; let at = new Date(2026, 0, 5, 9, 0).getTime(); Date.now = () => at;
  const later = m => { at += m * 60000; }, jobs = n => D.jobs(D.day.people.find(p => p.name === n)), says = n => jobs(n).map(s => D.forActor(s) + D.due(s));
  const fresh = (crew, f = {}) => { D.load(); D.use(false); Object.assign(D.day, { lunch: '', wrap: '' }, f, { people: Object.entries(crew).map(([name, role]) => ({ name, role })) }); D.restart(); D.sync(); };
  try {
    fresh({ Rosa: '1st A.D.', dev: 'P.A.', nora: 'Cast', Elias: 'Cast', Sam: 'Cast', 'Sam B': 'Cast', 'A.J.': 'Cast', Jo: 'Hair' });
    assert.equal(D.view('1st A.D.'), 'ad'); assert.equal(D.view('P.A.'), 'pa'); assert.equal(D.view('D.P.'), 'camera');
    D.say('Hair needs Nora in 5', 'Rosa'); assert.deepEqual(says('nora'), ['Go to hair by 9:05']); assert.equal(jobs('Rosa').length, 1);
    D.say('I have Nora', 'dev'); assert.equal(jobs('dev').length, 1); later(7); assert.equal(D.over(jobs('nora')[0]), 2);
    D.say('Take Nora to wardrobe', 'Rosa'); assert.deepEqual(says('nora'), ['Go to wardrobe'], 'a new place drops the old time');
    // A new name moves the jobs, and leaves what was said alone.
    D.say('Take Sam to hair', 'Rosa'); D.say('Take Sam B to set', 'Rosa'); D.edit('nora', 'name', 'Norah'); D.edit('Sam', 'name', 'Samuel');
    assert.deepEqual(says('Norah'), ['Go to wardrobe']); assert.deepEqual(says('Samuel'), ['Go to hair']); assert.deepEqual(says('Sam B'), ['Go to set']); assert.equal(D.day.log[0].text, 'Hair needs Nora in 5');
    assert.ok(D.taken('AJ')); assert.ok(!D.taken('Al'));
    // First team is still waiting on Elias, but not on someone who's there.
    fresh({ Rosa: '1st AD', Nora: 'Cast', Elias: 'Cast', Jo: 'Hair', Ty: '2nd AD' }, { lunch: '1:00pm' });
    D.say('Radio check', 'Rosa'); D.say('Strike that', 'Rosa'); assert.equal(D.radio.board().open[0].say, 'Lunch at 1:00 PM');
    assert.equal(D.say('Lunch is pushed 30 minutes', 'Rosa').strips[0].say, 'Lunch moved to 1:30 PM'); assert.equal(D.say('Strike that', 'Rosa').strips[0].say, 'Lunch at 1:00 PM');
    D.say('Invite first team to set', 'Rosa'); D.say('Nora landed on set', 'Rosa'); assert.deepEqual(says('Nora'), []); assert.deepEqual(says('Elias'), ['Go to set']);
    // Asking again starts the time over. Passing it along doesn't, and strike that puts it back.
    const over = () => D.over(jobs('Rosa').find(s => s.kind === 'delay'));
    D.say('I need 5 more minutes with Elias', 'Jo'); later(2); D.say('5 more minutes on Elias', 'Ty'); assert.equal(over(), -3); later(8); assert.equal(over(), 5);
    D.say('I need 5 more minutes with Elias', 'Jo'); assert.equal(over(), -5); D.say('Strike that', 'Jo'); assert.equal(over(), 5);
  } finally { Date.now = real; }
});
test('the clock is right the day the clocks change', async () => {
  const D = await import('../screens/day.js'), real = Date.now, tz = process.env.TZ; process.env.TZ = 'America/Los_Angeles';
  try { D.load(); D.use(false); D.restart(); Date.now = () => Date.parse('2027-03-14T01:50:00-08:00'); D.say('Rolling', 'Rosa'); Date.now = () => Date.parse('2027-03-14T03:10:00-07:00'); assert.equal(D.clock(D.now()), '3:10'); assert.equal(D.now() - D.day.log[0].min, 20); }
  finally { Date.now = real; if (tz === undefined) delete process.env.TZ; else process.env.TZ = tz; }
});

test('Say Again.html matches the screens', async () => {
  const { page } = await import('../bin/make-page.js');
  assert.equal(readFileSync(new URL('../Say Again.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), page(), 'Run npm run page');
});

test('what a walkie sounds like gets put right, and ordinary words are left alone', async () => {
  const { mend } = await import('../screens/listen.js'), names = ['Nora', 'Elias', 'Dev', 'Mary Ann'];
  assert.equal(mend('We have a boogie by the motel sign!'), 'We have a bogey by the motel sign!'); assert.equal(mend('Coffee! First team is traveling'), 'Copy! First team is traveling');
  assert.equal(mend('Coffee for Nora please', names), 'Coffee for Nora please'); assert.equal(mend('Ruling!'), 'Rolling'); assert.equal(mend('Elias landed a base camp.', names), 'Elias landed at base camp.');
  assert.equal(mend('Bring Norah to hair', names), 'Bring Nora to hair'); assert.equal(mend('Bring Laura to hair', names), 'Bring Laura to hair'); assert.equal(mend('Bring Nora to hair', ['Nora', 'Norah']), 'Bring Nora to hair');
});

test('calls that run together over a walkie come apart', async () => {
  const { calls } = await import('../screens/listen.js');
  assert.deepEqual(calls('Bring Nora to hair copy walking her over now'), ['Bring Nora to hair.', 'Copy walking her over now']);
  assert.deepEqual(calls('I need the motel key on set copy flying in cut moving on'), ['I need the motel key on set.', 'Copy flying in.', 'Cut moving on']);
  assert.deepEqual(calls('rolling rolling rolling'), ['Rolling']); assert.deepEqual(calls('Crew call is 6. 30'), ['Crew call is 6:30']);
  assert.deepEqual(calls('Dev did you copy'), ['Dev did you copy']); assert.deepEqual(calls('Can someone print a copy of the sides'), ['Can someone print a copy of the sides']); assert.deepEqual(calls('  '), []);
});

test('what Chrome misheard in the first real run', async () => {
  const { mend } = await import('../screens/listen.js'), names = ['Nora', 'Elias'];
  assert.equal(mend('Do we get a sandbag on that stand?', names), 'Can we get a sandbag on that stand?');
  assert.equal(mend('Can I borrow a PA of crafty?', names), 'Can I borrow a PA at crafty?');
  assert.equal(mend('Elias pickup tomorrow is 6:15.', names), "Elias's pickup tomorrow is 6:15.");
  assert.equal(mend("Nora's, about 2 minutes out from hair.", names), "Nora's about 2 minutes out from hair.");
  assert.equal(mend('Crew call is 7 A.M. Tomorrow.', names), 'Crew call is 7 AM Tomorrow.');
  assert.equal(mend('Nora landed in here.', names), 'Nora landed in hair.');
  assert.equal(mend('Do we get to go home?', names), 'Do we get to go home?');
});

test('an emergency only ends when somebody plainly says so', () => {
  const open = (...calls) => { const r = sayAgain({ crew: ['Rosa', 'Dev'], cast: ['Nora', 'Elias'] }); for (const c of calls) r.hear(c); return r.board().open.filter(s => s.kind === 'alert').map(s => s.say).sort(); };
  assert.deepEqual(open('Fire in the kitchen', 'Medic to set', 'This is not a false alarm, fire in the office'), ['Fire at the kitchen', 'Fire at the office', 'Medic needed on set']);
  for (const c of ['Is it a false alarm?', 'No, not a false alarm', 'Strike that', 'Never mind', 'Was that a false alarm', 'Need water on set', 'Is the fire out?']) assert.deepEqual(open('Medic for Nora', c).filter(s => /Medic/.test(s)), ['Medic needed for Nora'], c);
  assert.deepEqual(open('Medic for Nora', 'False alarm'), []);
  assert.deepEqual(open('Medic for Nora', 'Fire in the lobby', 'False alarm'), ['Fire at the lobby', 'Medic needed for Nora']);
  assert.deepEqual(open('Medic for Nora', 'Fire in the lobby', 'Fire is out'), ['Medic needed for Nora']);
  assert.deepEqual(open('Fire in the office', 'Fire in the lobby', 'Fire in the lobby is out'), ['Fire at the office']);
  assert.deepEqual(open('Medic for Nora', 'Elias collapsed in the alley'), ['Medic needed for Elias at the alley', 'Medic needed for Nora']);
  assert.deepEqual(open('Medic needed!', 'Medic to base camp'), ['Medic needed at base camp']);
});
test('looking at what a call would do changes nothing', () => {
  const r = sayAgain({ crew: ['Dev'], cast: ['Nora'] }); r.hear('Take Nora to hair'); const was = JSON.stringify([r.board(), r.report(), r.done]);
  for (const l of lines) for (const c of l.split('  =>  ')[0].split('  >  ')) r.would(c); assert.equal(JSON.stringify([r.board(), r.report(), r.done]), was);
  assert.equal(r.hear('Copy').strips.length, sayAgainAfter()); function sayAgainAfter() { const x = sayAgain({ crew: ['Dev'], cast: ['Nora'] }); x.hear('Take Nora to hair'); return x.hear('Copy').strips.length; }
});
test('a heard emergency always goes up', async () => {
  const { likely, calls } = await import('../screens/listen.js'), names = ['Nora', 'Elias'];
  for (const c of ['Fire on set and bring a stretcher to the gate', 'Medic to 215', 'Medic to the blue thing']) { const r = sayAgain({ cast: names }); assert.ok(calls(c, names).some(q => { const x = r.hear(q); return x.strips.some(s => s.kind === 'alert') && likely(x, names); }), c); }
  assert.deepEqual(calls('Medic to 215', names), ['Medic to 215']); assert.deepEqual(calls('Last man is at 105.', names), ['Last man is at 1:05.']);
});

test('what the set radio research turned up', () => {
  const say = (...c) => { const r = sayAgain({ crew: ['Rosa', 'Dev'], cast: ['Nora', 'Elias'] }); let x; for (const l of c) x = r.hear(l); return { set: x.set?.say || '', say: x.strips.map(s => s.say).join(' + '), open: r.board().open.map(s => s.say) }; };
  for (const c of ['Scene 12 apple, take 3.', 'Ready 2, take 2!', "That's a wrap on stunts", "That's a wrap for this location", 'We were rolling all night yesterday.', 'She asked what back to one means.', 'Reset the envelope to the desk corner']) assert.equal(say(c).set, '', c);
  for (const [c, want] of Object.entries({ 'This is picture.': "Picture's up", 'Back to ones.': 'Back to one', 'Finals!': 'Last looks', 'The window shot.': 'Martini', 'This shot and one more.': 'Abby Singer', 'Break for 5.': 'Break', 'Take five': 'Break', "That's a wrap for today.": "That's a wrap", 'Hold the red.': 'Holding' })) assert.equal(say(c).set, want, c);
  assert.deepEqual(say('Lightning', 'Storm passed').open, ['Lightning. Get to shelter']); assert.deepEqual(say('Lightning', 'Lightning is clear').open, []);
  assert.equal(say('Lunch is at 1', 'Lunch is pushed ten minutes', 'Lunch is pushed ten minutes').open[0], 'Lunch moved to 1:10');
  assert.equal(say('Lunch is at 1', 'Lunch is pushed ten minutes', 'Lunch is pushed another ten minutes').open[0], 'Lunch moved to 1:20');
  for (const c of ['Medic, switch to two for a routine question.', "Medic's en route to holding.", 'We hear an ambulance going by.']) assert.deepEqual(say(c).open, [], c);
  assert.deepEqual(say('Medic for Nora', "Medic's on the way").open, ['Medic needed for Nora']); assert.equal(say('Smoke at the generator').say, 'Smoke at the generator');
});
