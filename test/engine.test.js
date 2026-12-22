import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoard } from '../src/engine.js';
import { DAY, CREW } from '../src/day.js';
import { LANGS } from '../src/words.js';
import { quiz, sayAgain } from '../src/index.js';
import { tidy } from '../src/ears.js';
import { explain, terms } from '../src/lingo.js';

const names = Object.keys(CREW);
const hear = (...calls) => { const b = createBoard(names, ['Nora', 'Elias']); calls.forEach(([t, s = 'Ty'], i) => b.hear(t, s, `9:0${i}`)); return b; };
const en = b => b.open.map(LANGS.en.item);

test('one messy call becomes two clear strips', () => {
  const b = hear(['Can I get eyes on talent? Hair needs her in 5, and lunch got pushed to 1:30.']);
  assert.deepEqual(en(b), ['Lunch moved to 1:30', 'Find talent and bring to hair']);
  assert.equal(b.open[1].mins, 5);
});
test('works on speech with no punctuation', () => {
  const b = hear(['can i get eyes on nora hair needs her in five minutes and lunch got pushed to 1:30']);
  assert.deepEqual(en(b), ['Lunch moved to 1:30', 'Find Nora and bring to hair']);
});
test('someone takes it, then it clears', () => {
  const b = hear(['Take Nora to hair please'], ['Copy, walking her over', 'Dev']);
  assert.equal(b.open[0].by, 'Dev');
  b.hear('Nora is in the chair', 'Jo', '9:05');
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
test('the demo day plays clean in every language', () => {
  const b = createBoard(names, ['Nora', 'Elias']), quiet = [];
  for (const c of DAY) {
    const { changed } = b.hear(c.text, c.speaker, c.at); if (!changed) quiet.push(c.text);
    for (const L of Object.values(LANGS)) for (const i of [...b.open, ...b.done]) assert.doesNotMatch(L.item(i), /undefined|null/);
  }
  assert.deepEqual(quiet, ['Good morning everybody, radio check.', 'Copy, 10 more on Nora.']);
  assert.equal(b.state, 'wrap');
  assert.deepEqual(en(b), ["Tomorrow's call time is 7 AM"]);
});
test('languages have the same words', () => {
  assert.deepEqual(Object.keys(LANGS.es.states).sort(), Object.keys(LANGS.en.states).sort());
});
test('real set talk, one call at a time', () => {
  const say = { 'Has anyone seen Elias': 'Find Elias', 'Nora wants a coffee': 'Bring a coffee to Nora', 'Need a sandbag at camera': 'Bring a sandbag to camera', 'Hair and makeup to set': 'Bring hair and makeup to set',
    'Release second team': 'Release second team', 'Lunch in 10': 'Lunch in 10 minutes', "We're pushing lunch to 2 o'clock": 'Lunch moved to 2', 'Crew call is 7 AM tomorrow': "Tomorrow's call time is 7 AM", 'Grace until 1:30': 'Grace until 1:30',
    'Elias is running 15 minutes late': 'Elias is 15 minutes late', 'Van is 5 out': 'The van arrives in 5 minutes', "Someone's hurt on set": 'Medic needed on set', 'Camera needs two minutes': 'Camera needs 2 more minutes',
    'Can you bring Nora back to her trailer': 'Bring Nora to the trailer', 'Company move to the pool': 'Company move to the pool' };
  for (const [call, strip] of Object.entries(say)) { const b = hear([call]); assert.deepEqual(en(b), [strip], call); for (const i of b.open) assert.doesNotMatch(LANGS.es.item(i), /undefined|null/); }
  const states = { 'Hold the work': 'hold', "We're clear, you can move": 'clear', 'Pictures up': 'up', 'And cut': 'cut', 'Lock it up please, rolling': 'rolling', 'Gate is good, moving on': 'moving', 'Lunch is up': 'lunch' };
  for (const [call, s] of Object.entries(states)) assert.equal(hear([call]).state, s, call);
});
test('strike that takes it back', () => {
  const b = hear(['Can I get two apple boxes to camera'], ['Cancel the apple boxes']); assert.equal(b.open.length, 0); assert.equal(b.done.length, 0);
});
test('odd things people type never crash it', () => {
  for (const t of ['', '???', '(((', 'a'.repeat(3000), 'need need need', 'Cut!!! Cut!!!', '10-1 10-1', 'hair needs', 'lunch at', '<b>hi</b>', 'can i get']) hear([t]);
  assert.doesNotThrow(() => { const b = createBoard(['A.J.', 'Mo (stunts)', '']); b.hear('Mo, take A.J. to set', 'You', '1:00'); });
});
test('hear returns only what changed', () => {
  const r = sayAgain({ crew: ['Dev'], cast: ['Nora'] });
  const a = r.hear('Can I get eyes on Nora? Hair needs her in 5.');
  assert.deepEqual(a.strips.map(s => [s.status, s.say, s.minutes]), [['new', 'Find Nora and bring to hair', 5]]);
  assert.deepEqual(r.hear('I have Nora', { speaker: 'Dev' }).strips.map(s => [s.status, s.by]), [['taken', 'Dev']]);
  const c = r.hear('Nora landed in hair');
  assert.deepEqual(c.strips.map(s => s.status), ['done']); assert.deepEqual(c.people, [{ who: 'Nora', where: 'hair' }]);
  assert.equal(r.hear('Rolling!').set.say, 'Rolling');
  assert.deepEqual(r.hear('I love this song'), { heard: 'I love this song', speaker: 'You', at: null, set: null, strips: [], note: null, people: [] });
  assert.equal(r.board().open.length, 0);
});
test('an unknown language says what to do', () => { assert.throws(() => sayAgain({ lang: 'xx' }), /en, es/); });
test('every example call in the dictionary is understood', () => {
  const said = terms().filter(t => t.say); assert.ok(said.length > 50);
  for (const { say } of said) {
    const r = sayAgain({ crew: ['Dev'], cast: ['Nora'] }); r.hear('Take Nora to hair'); r.hear('I need the ladder at camera');
    const x = r.hear(say, { speaker: 'Dev' }); assert.ok(x.set || x.strips.length || x.people.length, say);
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
  assert.deepEqual(r.report(), { takes: 3, movedOn: 1, firstRoll: '8:24', lunch: '1:30', backFromLunch: '2:30', wrap: '6:28', stillOpen: ["Tomorrow's call time is 7 AM"] });
});


test('fixes what speech to text gets wrong', () => {
  const fix = { 'Puppy flying in.': 'Copy, flying in.', 'Nor is in the chair.': 'Nora is in the chair.', 'lunch is pushed to one-thirty': 'lunch is pushed to 1:30', 'Lunch at 130': 'Lunch at 1:30', 'Luck it up.': 'Lock it up.', "Nora's rap": "Nora's wrapped", 'Ruling.': 'Rolling.', 'Nina is ten one': 'Mina is 10-1' };
  for (const [bad, good] of Object.entries(fix)) assert.equal(tidy(bad, names), good);
});
test('leaves normal talk alone', () => {
  for (const s of ['I love this song', 'Happy birthday Mina', 'No more coffee', 'Really?', 'Nobody move', 'What a day', 'Did you get that', 'Rolling!', 'Take Nora to hair please.']) assert.equal(tidy(s, names), s);
  for (const c of DAY) assert.equal(tidy(c.text, names), c.text);
});

const lines = readFileSync(new URL('./calls.txt', import.meta.url), 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'));
const answer = (call, radio = false) => {
  const r = sayAgain({ crew: ['Rosa', 'Dev', 'Mina', 'Gus'], cast: ['Nora', 'Elias'], radio }); r.hear('Take Nora to hair'); r.hear('I need the jacket on set');
  const x = r.hear(call, { speaker: 'Ty' }), status = { done: 'Done: ', dropped: 'Never mind: ' };
  return [x.set && x.set.say.toUpperCase(), ...x.strips.map(s => (status[s.status] || '') + s.say + (s.status === 'taken' ? ` (${s.by})` : '')), ...x.people.map(p => `${p.who}: ${p.where}`), x.note && `${x.note.term}: ${x.note.means}`].filter(Boolean).join(' + ');
};
test('every line in calls.txt', () => { for (const l of lines) { const [call, want = ''] = l.split('  =>  '); assert.equal(answer(call), want, call); } });
test('calls that arrive clean are not changed by the radio fixes', () => {
  const r = sayAgain({ crew: names, cast: ['Nora', 'Elias'], radio: true });
  for (const c of DAY) assert.equal(r.hear(c.text, c).heard, c.text);
});
test('picks the version that makes sense, and leaves the rest alone', () => {
  const r = () => sayAgain({ crew: names, cast: ['Nora', 'Elias'], radio: true });
  assert.equal(r().hear(['I need the Motelki on set', 'I need the motel key on set']).strips[0].say, 'Bring the motel key to set');
  assert.equal(r().hear('Nora landed at race camp').heard, 'Nora landed at base camp');
  const a = r(); a.hear('Lock it up'); assert.equal(a.hear('Really?').set.name, 'rolling'); assert.equal(r().hear('Really?').set, null);
  for (const l of lines.filter(l => !l.includes('  =>  ')).slice(7)) assert.equal(r().hear(l).strips.length, 0, l);
});
test('lunch does the math', () => {
  const r = sayAgain(); r.hear('Lunch is at 1'); assert.equal(r.hear('Lunch is pushed 30 minutes').strips[0].say, 'Lunch moved to 1:30');
  r.hear('Lunch is at 12:45'); assert.equal(r.hear('Pushing lunch half an hour').strips[0].say, 'Lunch moved to 1:15');
});
test('one department at a time', () => {
  const r = sayAgain({ cast: ['Nora'], department: 'wardrobe' });
  assert.equal(r.hear('Need a sandbag at camera').strips.length, 0); assert.equal(r.hear('Wardrobe needs Nora in 5').strips.length, 1); assert.equal(r.hear('Lunch is at 1').strips.length, 1);
  assert.throws(() => sayAgain({ department: 'potato' }), /hair and makeup/);
});
test('practice questions have one right answer', () => {
  for (const q of quiz(500)) { assert.equal(q.choices.length, 4); assert.equal(new Set(q.choices).size, 4, q.term); assert.equal(q.choices[q.answer], q.means); }
});
test('everything can be said in Spanish', () => {
  for (const l of lines) { const r = sayAgain({ crew: ['Rosa', 'Dev', 'Mina', 'Gus'], cast: ['Nora', 'Elias'], lang: 'es' }); const x = r.hear(l.split('  =>  ')[0]); for (const s of x.strips) assert.doesNotMatch(s.say, /undefined|null|Bring|Keep/, l); }
});
