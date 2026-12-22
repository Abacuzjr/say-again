import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoard } from '../src/engine.js';
import { DAY, CREW } from '../src/day.js';
import { LANGS } from '../src/words.js';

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
  for (const k of ['ui', 'states']) assert.deepEqual(Object.keys(LANGS.es[k]).sort(), Object.keys(LANGS.en[k]).sort());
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
