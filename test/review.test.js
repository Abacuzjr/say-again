import test from 'node:test';
import assert from 'node:assert/strict';
import { sayAgain } from '../src/index.js';
import { calls, mend, likely, callText } from '../screens/listen.js';

const names = ['Nora', 'Elias', 'Ty', 'Mina', 'Harry', 'Fiore', 'Medi'];
function board(...inputs) {
  const r = sayAgain({ crew: names, cast: ['Nora', 'Elias'] });
  for (const text of inputs) r.hear(text, { speaker: 'Ty' });
  return r.board();
}
const open = (...inputs) => board(...inputs).open.map(x => x.say).sort();
const expect = (input, ...tasks) => assert.deepEqual(open(input), tasks.sort(), input);

test('a clearance must be affirmative and match the incident', () => {
  for (const [first, next] of [
    ['Medic at the pool', 'Medic clear?'], ['Medic at the pool', 'Medic is clear?'],
    ['Fire at the gate', 'Fire clear?'], ['Fire at the gate', 'Fire is clear?'],
    ['Fire at the gate', 'Fire at the gate is out?'], ['Fire at the gate', 'The smoke was a false alarm'],
    ['Smoke at the pool', 'Fire is out'], ['Lightning', 'Lightning clear?'],
    ['Fire at stage 4', 'We have smoke at stage 4']
  ]) assert.deepEqual(open(first, next), open(first), next);
  assert.deepEqual(open('Fire at the gate', 'Smoke at the pool', 'The smoke was a false alarm'), ['Fire at the gate']);
  assert.deepEqual(open('I need a medic', 'Medic at the gate', 'Strike that'), ['Medic needed at the gate']);
  assert.equal(board('Fire on set', 'The siren is gone').set, null);
  assert.deepEqual(open('We have sirens across the street', 'Siren is gone'), []);
});
test('independent incidents survive other calls and slates', () => {
  expect('Fire at the gate, call 911', 'Fire at the gate', 'Medic needed');
  expect('Fire at the gate, Nora collapsed by the van', 'Fire at the gate', 'Medic needed for Nora at the van');
  expect('Fire at the east gate and fire at the west gate', 'Fire at the east gate', 'Fire at the west gate');
  expect('Nora fainted at hair and Elias collapsed in holding', 'Medic needed for Nora at hair', 'Medic needed for Elias at holding');
  expect('Smoke in the stairwell, fire on the roof', 'Smoke at the stairwell', 'Fire at the roof');
  expect('Scene 12 apple, take 3, fire on set', 'Fire on set');
  expect('Ready three, take three, someone is bleeding in the hall', 'Medic needed at the hall');
  expect('Slate 41, take 10, smoke in the lobby', 'Smoke at the lobby');
  expect('It was a false alarm yesterday but the truck is burning now', 'Fire at the truck');
  expect('Lunch at 1 p.m. Fire on set', 'Lunch at 1 PM', 'Fire on set');
  expect('We are not doing a fire drill, the trailer is on fire', 'Fire at the trailer');
});
test('medical calls keep the patient and the location', () => {
  expect("Medic, switch to two, Nora can't breathe", 'Medic needed for Nora');
  expect("The medic is on the way, Elias isn't breathing", 'Medic needed for Elias');
  expect('The medic is here, someone is choking', 'Medic needed');
  expect('Call an ambulance outside the hotel', 'Medic needed outside the hotel');
  expect('Get a medic here now', 'Medic needed');
  expect('Call an ambulance to the south entrance', 'Medic needed at the south entrance');
  expect("Nora's having trouble breathing at crafty", 'Medic needed for Nora at crafty');
  expect('Nora broke her wrist at wardrobe', 'Medic needed for Nora at wardrobe');
  expect('Please call 911 for Nora at the motel desk', 'Medic needed for Nora at the motel desk');
  expect('Can I get a medic for Elias at the gate?', 'Medic needed for Elias at the gate');
  expect('Medic to the dock, Nora has stopped breathing', 'Medic needed for Nora at the dock');
  expect("Elias isn't breathing, get a medic to stage four", 'Medic needed for Elias at the stage four');
  expect('Someone is choking in catering', 'Medic needed at catering');
  expect('The stunt double cannot breathe at holding', 'Medic needed at holding');
  expect('I cut my hand by the truck', 'Medic needed at the truck');
  expect('Nora has chest pain at base camp', 'Medic needed for Nora at base camp');
  expect('Elias cut his thumb at the props table', 'Medic needed for Elias at the props table');
});
test('reported locations preserve spatial information', () => {
  expect('Fire under the camera platform', 'Fire under the camera platform');
  expect('Smoke at the fire exit', 'Smoke at the fire exit');
  expect("There's smoke behind the wardrobe rack", 'Smoke behind the wardrobe rack');
  expect('I can smell smoke in the stairwell', 'Smoke at the stairwell');
  expect('I can see the curtains are on fire', 'Fire at the curtains');
});
test('negations, private conversation and questions do not create work or change set state', () => {
  for (const text of ['No ambulance is required for this scene', 'Nobody is hurt at base camp', "We don't need a medic anymore",
    'The ambulance is no longer needed', 'No one is unconscious in the van', 'Everyone is safe, no one is bleeding',
    'Can you confirm nobody is bleeding?', 'That was a fire drill, nobody got injured', 'We are rehearsing a seizure scene',
    'I was rolling my sleeves up.', 'I was talking to Abby about my divorce.', 'She said we\'re rolling tomorrow morning',
    'Are we rolling yet', 'We might be rolling in seven minutes', 'Cut the red tape into strips', 'Hold my coffee for a second',
    "That's a wrap, on stunts", 'My kid needs a ride to school', 'I need a second to reset my phone', "We're rehearsing the line that's a wrap",
    "I'll have a martini after dinner", 'Abby wants a coffee, it\'s her birthday', 'Lunch at 25:10', "Nora's pickup is at 5:65 AM"])
    assert.deepEqual(board(text), board(), text);
});
test('only a matching arrival completes a trip or delivery', () => {
  for (const text of ['Nora is at base camp', 'Nora will be at base camp in twenty minutes', 'Nora might be in wardrobe in ten minutes'])
    assert.ok(open('Send Nora to hair', text).includes('Bring Nora to hair'), text);
  assert.equal(open('Send Nora to hair', 'Nora is at hair').length, 0);
  const ladders = ['Need a ladder at camera', 'Need a ladder at base camp'];
  assert.deepEqual(open(...ladders, 'Ladder landed at wardrobe'), open(...ladders));
  const b = board(...ladders, 'I have the ladder', 'Make that three');
  assert.match(b.open.find(x => x.by === 'Ty').say, /three .*base camp/);
  assert.equal(board('Bring twelve background to the courtyard in ten minutes').open[0].minutes, 10);
  expect('Send five background to lunch', 'Send 5 background to lunch');
  expect('Send Nora to hair and Elias to makeup', 'Bring Nora to hair', 'Bring Elias to makeup');
  expect('Could you bring Nora from holding to wardrobe in six minutes?', 'Bring Nora to wardrobe');
  expect('Can you put a mic on Nora?', 'Put a mic on Nora');
});
test('listener protects emergency words, crew names and street numbers', () => {
  for (const s of ['Fire on set', 'Medic to set', 'Harry needs Nora', 'Do we get a lunch break?']) assert.equal(mend(s, names), s);
  assert.deepEqual(calls('Lunch at 12:15, fire at 315', names).flatMap(t => open(t)).sort(), ['Fire at 315', 'Lunch at 12:15']);
  const r = sayAgain({ crew: names });
  const heard = calls('Fire at the gate and bring a ladder to the courtyard', names).map(t => r.hear(t));
  assert.deepEqual(heard.map(x => likely(x, names)), [true, false]);
});

test('spoken clauses are filtered without changing the meaning of the call', () => {
  const r = sayAgain({ crew: names });
  const speech = text => calls(text, names).map(t => callText(t, part => r.would(part, { speaker: 'Someone' })));
  assert.deepEqual(speech('My bank balance is private, bring a chair to camera.'), ['bring a chair to camera.']);
  assert.deepEqual(speech('Fire at the gate, my bank balance is private.'), ['Fire at the gate']);
  for (const text of ['Medic, switch to two for a routine question.', 'Scene 12 apple, take 3', "We're rehearsing the line that's a wrap"]) {
    assert.deepEqual(board(...speech(text)), board());
  }
  assert.deepEqual(open(...speech('Scene 18 charlie, take 2, medic needed at camera')), ['Medic needed at camera']);
  assert.deepEqual(open(...speech('Lunch at 105, fire at 215')), ['Fire at 215', 'Lunch at 1:05']);
  assert.deepEqual(open(...speech('Medic, can you come to set?')), ['Medic needed on set']);
  assert.deepEqual(open(...speech('Harry needs Nora'), ...speech('Nora landed in here.')), ['Bring Nora to Harry']);
  assert.deepEqual(open('Medic for Nora. Medic at the pool'), ['Medic needed at the pool', 'Medic needed for Nora']);
  assert.deepEqual(open('Hold the elevator, not the lobby, fire on set'), ['Fire on set', 'Keep people out of the elevator']);
});

test('a repeat report refreshes the alert and a spoken correction can clear the set state', () => {
  const r = sayAgain();
  const first = r.hear('Fire on set').strips[0], second = r.hear('Fire on set').strips[0];
  assert.equal(second.id, first.id);
  assert.equal(second.status, 'changed');
  assert.equal(r.board().open.length, 1);
  r.hear('Rolling');
  assert.equal(r.would('Strike that').corrected, true);
  assert.equal(r.board().set.name, 'rolling');
  r.hear('Strike that');
  assert.equal(r.board().set, null);
});

test('equipment, headcounts, corrections and deadlines stay with the right person', () => {
  expect('Can I get three sandbags by the camera truck?', 'Bring three sandbags to the camera truck');
  expect('Can somebody get the director a coffee?', 'Bring a coffee to the director');
  expect('Bring two chairs to wardrobe and three to makeup', 'Bring two chairs to wardrobe', 'Bring three chairs to makeup');
  expect('Get two blankets to holding and a heater to set', 'Bring two blankets to holding', 'Bring a heater to set');
  expect('Get the boom pole from sound and bring it to camera', 'Bring the boom pole to camera');
  expect('Can somebody find Elias near catering?', 'Find Elias near catering');
  expect('Can you check on Nora in holding?', 'Check on Nora at holding');
  expect('We have no ice', 'Bring more ice to set');
  expect('I need a radio at base camp, scratch that, a battery instead', 'Bring a battery to base camp');
  expect('I need five more minutes with Nora and ten with Elias', 'Nora needs 5 more minutes', 'Elias needs 10 more minutes');
  expect('Elias is ready in nine minutes', 'Elias ready in 9 minutes');
  expect('Crew call is 5 a.m. Safety meeting at 5:20', 'Call time at 5 AM', 'Safety meeting at 5:20');
  expect('Dinner at quarter past seven', 'Dinner at 7:15');
  expect('Wrap is at midnight tonight', 'Wrap at 12 AM');
  assert.equal(board('Nora is done in wardrobe and heading to camera').people[0].where, 'on the way to camera');
  const r = sayAgain({ crew: names });
  r.leave(); r.hear('Nora is in wardrobe');
  assert.deepEqual(r.back().people, [{ who: 'Nora', where: 'wardrobe' }]);
});

test('recognition failures release the mic and clear interim text', async t => {
  let instance, stopped = 0, fail = true, status;
  class Recognition {
    static async available() { return 'available'; }
    constructor() { instance = this; }
    start() { if (fail) throw Error('unavailable'); }
    abort() {}
  }
  const track = { stop() { stopped++; } };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: {
    getUserMedia: async () => ({ getAudioTracks: () => [track], getTracks: () => [track] })
  } } });
  globalThis.SpeechRecognition = Recognition;
  t.after(() => {
    delete globalThis.SpeechRecognition;
    if (original) Object.defineProperty(globalThis, 'navigator', original);
    else delete globalThis.navigator;
  });
  const ear = await import('../screens/listen.js?failure');
  const start = () => ear.start({ names: () => names, heard: () => assert.fail(), tell: s => { status = s; } });
  await start();
  assert.equal(ear.listening(), false);
  assert.notEqual(status, 'Listening');
  assert.equal(stopped, 1);
  fail = false;
  await start();
  const interim = (transcript, isFinal) => instance.onresult({ resultIndex: 0, results: [{ 0: { transcript }, isFinal }] });
  interim('My private words', false);
  interim('', true);
  assert.equal(status, 'Listening');
  instance.onerror({ error: 'service-not-allowed' });
  assert.equal(stopped, 2);
  assert.equal(ear.listening(), false);
  assert.match(status, /blocked/);
});

test('unrelated successful writes do not discard an unsaved production day', async t => {
  const saved = new Map();
  let quota = false;
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: k => saved.get(k) ?? null,
    setItem(k, v) {
      if (quota && k === 'say-again-day') throw new DOMException('Full', 'QuotaExceededError');
      saved.set(k, v);
    }
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  const D = await import('../screens/day.js?quota');
  D.load(); D.use(false); D.say('Rolling', 'Ty');
  quota = true;
  D.say('Fire on set', 'Ty'); D.say('Cut', 'Ty');
  assert.ok(D.full);
  D.use(true); D.use(false); D.sync();
  assert.ok(D.full);
  assert.equal(D.radio.board().open[0].say, 'Fire on set');
  quota = false; D.save(); D.load();
  assert.equal(D.full, false);
  assert.equal(D.day.log.length, 3);
});

const state = text => board(text).set?.name ?? null;
test('rolling, martini and Abby work however they are said', () => {
  for (const s of ['Rolling on this one', 'Rolling again', "We're rolling on A cam", 'Sound rolling, camera rolling', "B camera's rolling", 'Sound speeding']) assert.equal(state(s), 'rolling', s);
  for (const s of ['Martini up', "We're on the martini", 'This is our martini', "This one's the martini, folks"]) assert.equal(state(s), 'martini', s);
  for (const s of ["We're on the Abby", "That's our Abby"]) assert.equal(state(s), 'abby', s);
  for (const s of ["I'll have a martini", 'A martini sounds good', 'Rolling cart to camera', "He's rolling on the floor", 'The cart is rolling away', "We're rolling out at six", 'Are we on the martini?', "That's not the martini"]) assert.equal(state(s), null, s);
});
test('a reason on the end does not lose the call', () => {
  expect("Nora needs a jacket, it's cold", 'Bring a jacket to Nora');
  expect("Camera needs a ladder, it's too high", 'Bring a ladder to camera');
  expect('Wardrobe needs Elias, because his zip broke', 'Bring Elias to wardrobe');
  expect("Sound needs batteries because theirs died", 'Bring batteries to sound');
  for (const s of ['My sister needs money because she lost her job', "My mom needs a ride, she's stuck", 'My wife needs a coffee']) expect(s);
  expect('Walk background back down to holding', 'Bring background to holding');
});
test('quarter to, ten past and the rest are the right time', () => {
  for (const [s, at] of [['quarter to one', '12:45'], ['a quarter to seven', '6:45'], ['quarter till two', '1:45'], ['ten to one', '12:50'], ['five past one', '1:05'], ['quarter past one', '1:15'], ['twenty five to two', '1:35'], ['quarter to six AM', '5:45 AM']]) expect(`Lunch is at ${s}`, `Lunch at ${at}`);
  expect('Elias is five to ten minutes out', 'Elias arrives in 10 minutes');
});
test('one call can move several people', () => {
  const three = ['Bring Nora to set', 'Bring Elias to hair', 'Bring Mina to camera'];
  expect('Send Nora to set and Elias to hair and Mina to camera', ...three);
  expect('Send Nora to set, Elias to hair, and Mina to camera', ...three);
  expect('Bring Nora to hair and makeup and Elias to set', 'Bring Nora to hair and makeup', 'Bring Elias to set');
  expect('Bring two chairs to set and one to camera', 'Bring two chairs to set', 'Bring one chair to camera');
  expect('Take Nora to hair and Elias to set and lock up the door', 'Bring Nora to hair', 'Bring Elias to set', 'Keep people out of the door');
  expect('Take the van to base camp and back to set', 'Bring the van to base camp');
});
test('emergencies said other ways still go up', () => {
  expect('Man down on stage three', 'Medic needed at the stage three');
  expect('Allergic reaction at crafty', 'Medic needed at crafty');
  expect('The grip truck caught fire', 'Fire at the grip truck');
  expect('Someone got electrocuted at the genny', 'Medic needed at the genny');
  expect('Elias got hit by a golf cart', 'Medic needed for Elias');
  expect('A light fell on Mina', 'Medic needed for Mina');
  expect("Something's smoking under the stage", 'Smoke under the stage');
  expect('Call the fire department', 'Fire');
  expect('We have a fire, not a drill, stage two', 'Fire at the stage two');
  expect("The stunt guy's down and not moving", 'Medic needed');
});
test('pretend trouble and trouble at home are not emergencies here', () => {
  for (const s of ['The ambulance picture car is outside', 'The ambulance is at base camp', "I'm choking on this script", 'Shoot the passed out scene next', 'The director is smoking outside', "Don't touch that, you'll get electrocuted", 'My dad has chest pain', 'My brother broke his arm']) assert.deepEqual(board(s), board(), s);
  expect("Nora's bleeding makeup needs a touch up", 'Bring a touch up to makeup');
  expect('Bring the picture ambulance to set', 'Bring the picture ambulance to set');
  // When it could be here, it goes up.
  expect('My daughter is choking', 'Medic needed');
  expect('My son collapsed at crafty', 'Medic needed at crafty');
  expect('Somebody collapsed in the makeup trailer', 'Medic needed at the makeup trailer');
  expect('The ambulance is needed at the gate', 'Medic needed at the gate');
});

test('people are never sent towards an emergency', () => {
  for (const s of ['A battery is smoking, get everyone out', "The lamp's smoking, get everyone off set", 'Fire at the warehouse, get everybody out of there', 'Man down by the gate, get everyone out of the street'])
    assert.ok(open(s).length === 1 && /^(?:Smoke|Fire|Medic)/.test(open(s)[0]), s);
  expect('Get everyone back to set', 'Bring everyone to set');
});
test('asking if it is clear does not clear it', () => {
  for (const [first, next] of [['Man down by the flag truck', 'Medic clear, can you confirm?'], ['The rain rig caught fire', 'Fire is out, can you confirm'], ['Fire at the gate', "Fire's out, right?"]]) {
    assert.deepEqual(open(first, next), open(first), next);
    assert.deepEqual(open(first, ...calls(next.replace(', can', '. Can'), names)), open(first), next);
  }
  assert.deepEqual(open('Fire at the gate', "Fire is out. Where's Nora?"), ['Find Nora']);
});
test('a new emergency survives the last one being cleared', () => {
  const then = (a, b, ...left) => assert.deepEqual(open(a, b), left, b);
  then('Man down by the cable cart', 'Medic clear, another man down at the crane', 'Medic needed at the crane');
  then('The rain rig caught fire', 'Fire is out, but the battery is still smoking', 'Smoke at the battery');
  then('The rain rig caught fire', 'Fire is out, the lamp caught fire on stage eight', 'Fire at the stage eight');
  then('The rain rig caught fire', 'False alarm on the fire, Mina was hit by a car at holding', 'Medic needed for Mina at holding');
});
test('the pretend and family rules do not hide real trouble', () => {
  expect('We have an unconscious stunt performer by the stairs', 'Medic needed at the stairs');
  expect('Unconscious makeup artist at the mirror', 'Medic needed at the mirror');
  expect('The prop ambulance is on fire by the trucks', 'Fire at the trucks');
  expect('The ambulance caught fire beside the stage', 'Fire beside the stage');
  expect('Someone was hit by a car near the prop ambulance', 'Medic needed at the prop ambulance');
  expect('The ambulance is badly needed at the back gate', 'Medic needed at the back gate');
  expect("My dad is having chest pain right now, he's here on set", 'Medic needed on set');
  expect('My partner just got electrocuted, send help', 'Medic needed');
  expect('My brother has chest pain at home in Boston');
});
test('emergencies are heard however they are said, with everything around them', () => {
  expect("We've got a man down here at the cable ramp", 'Medic needed at the cable ramp');
  expect('Man down, stage seven, send help', 'Medic needed at the stage seven');
  expect('Medics to the camera truck', 'Medic needed at the camera truck');
  expect('A van hit a PA at the loading bay', 'Medic needed at the loading bay');
  expect('Nora was struck by a golf cart in the lot', 'Medic needed for Nora at the lot');
  expect('The electrician got an electric shock at the distro box', 'Medic needed at the distro box');
  expect("There's a burning rig over the dance floor", 'Fire over the dance floor');
  expect('The heater in base camp is smoking', 'Smoke at base camp');
  expect('Camera needs another battery, the old one is smoking at video village', 'Bring another battery to camera', 'Smoke at video village');
  expect('Fire in the paint shop, Elias was hit by a car at the gate', 'Fire at the paint shop', 'Medic needed for Elias at the gate');
  expect('Fire at the gate and a light fell on Mina at camera', 'Fire at the gate', 'Medic needed for Mina at camera');
  assert.equal(board('Rolling on both cameras', 'Cut, someone was hit by a car at the crossing').set.name, 'cut');
});
test('saying it did not happen is not an alert', () => {
  for (const s of ["Don't call the fire department, we're rehearsing", "Mina wasn't electrocuted, she's fine", 'No one was hit by a car in the lot', "There's no allergic reaction, it was just makeup", "We're rehearsing where she gets hit by a car", 'The truck hit traffic', 'The candles are burning on the table', 'The coffee is burning hot']) assert.deepEqual(open(s), [], s);
});
test('longer moves, two times and noon', () => {
  expect('Send Nora from holding to hair, Elias to set and Mina to wardrobe', 'Bring Nora to hair', 'Bring Elias to set', 'Bring Mina to wardrobe');
  expect('Send Nora to hair, Elias to makeup, Mina to camera, then lock the gate', 'Bring Nora to hair', 'Bring Elias to makeup', 'Bring Mina to camera', 'Keep people out of the gate');
  expect('Send Mina to the vans, Nora to hair, Elias to the gate and hold all traffic', 'Bring Mina to the vans', 'Bring Nora to hair', 'Bring Elias to the gate', 'Stop traffic');
  expect('Bring a chair from the truck to set and lock the gate', 'Bring a chair to set', 'Keep people out of the gate');
  expect('Crew call is quarter to seven and lunch at five past one', 'Call time at 6:45', 'Lunch at 1:05');
  expect('Lunch at quarter to twelve PM', 'Lunch at 11:45 AM');
  expect('Wrap at ten to twelve AM', 'Wrap at 11:50 PM');
  expect("We need a fan at video village because it's getting hot", 'Bring a fan to video village');
  expect("Nora needs a coat, it's cold, and Elias needs a towel", 'Bring a coat to Nora', 'Bring a towel to Elias');
  assert.equal(state("We're on the martini now?"), null);
});
