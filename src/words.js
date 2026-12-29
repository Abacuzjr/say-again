// Everything the board can say in English. The other languages are in lang/.

const up = s => s && s[0].toUpperCase() + s.slice(1);
const NO_THE = /^(set|base camp|hair|makeup|wardrobe|camera|video village|crafty|catering|holding|props|locations|grip|sound|electric|hair and makeup|lunch|background|first team|second team|talent|lighting|everybody|everyone|school|the .+)$/;
const place = p => p === 'You' ? 'you' : NO_THE.test(p) || /\d$/.test(p) || /^[\p{Lu}\p{Lo}]/u.test(p) ? p : 'the ' + p;
const spot = p => /^(?:under|outside|behind|beside|next to|inside|above|over|in front of|on top of|across from|between)(?: |$)/.test(p) ? ' ' + p : p ? ` ${p === 'set' ? 'on' : 'at'} ${place(p)}` : '';
const minutes = n => `${n} minute${n === 1 ? '' : 's'}`;

/** What the set is doing: [what it's called, what to do about it]. */
const states = {
  rolling: ['Rolling', 'Quiet. Stay where you are.'], action: ['Action', 'The scene is happening. Stay silent and still.'], cut: ['Cut', 'You can move again.'],
  up: ["Picture's up", 'About to roll. Get quiet.'], lastlooks: ['Last looks', 'Final touch ups before the camera rolls.'], locked: ['Locked up', "Don't let anyone through."],
  reset: ['Back to one', 'Same shot again. Everyone to their start.'], gate: ['Checking the gate', 'Making sure the shot is clean before moving on.'], moving: ['Moving on', 'That shot is done. Setting up the next one.'],
  turn: ['Turning around', 'Moving the camera to shoot the other side of the scene.'], relight: ['Relighting', 'Changing the lights. It takes a while.'], rehearsal: ['Rehearsal', 'Practice run. Stay quiet.'],
  hold: ['Holding', 'Stop and wait for the all clear.'], clear: ['All clear', 'You can move again.'], closed: ['Closed set', 'Only people who are needed can be here.'],
  break: ['Break', 'Short break. Stay close.'], lunch: ['Lunch', 'Everyone is on break.'], back: ["We're back", 'Lunch is over.'],
  abby: ['Abby Singer', 'Second to last shot of the day.'], martini: ['Martini', 'Last shot of the day.'], wrap: ["That's a wrap", 'Done for the day.'],
};

const EVENTS = { 'back in': 'Back from lunch', 'last man': 'Last person through lunch' };
const ALERTS = {
  medic: i => `Medic needed${i.who ? ` for ${i.who}` : ''}${spot(i.place)}`, fire: i => `${i.smoke ? 'Smoke' : 'Fire'}${spot(i.place)}`, gun: () => 'Gun on set. Follow the safety briefing',
  shot: i => `${up(i.thing)} in the shot`, car: i => `${up(i.thing)} coming through`, noise: i => `Noise: ${i.thing}`, blocked: i => `Something is blocking ${place(i.place)}`,
  bogey: 'Stranger on set', pedestrian: 'Someone from the public', glass: 'Broken glass', marshal: 'The fire marshal is here', police: 'Police or security here', power: 'Power is out', lightning: 'Lightning. Get to shelter',
};

const SAY = {
  move: i => i.place === 'lunch' ? `Send ${i.count ? i.count + ' ' : ''}${i.who} to lunch` : i.find ? `Find ${i.who}${i.search ? ' ' + i.search : ''}${i.place ? ` and bring to ${place(i.place)}` : ''}` : `Bring ${i.count ? i.count + ' ' : ''}${i.who} to ${place(i.place)}`,
  item: i => `${i.who ? `Get ${up(i.who)}` : 'Bring'} ${i.art}${i.what} to ${place(i.place)}`,
  find: i => `Find ${i.what}`, ask: i => `How long on ${place(i.who)}?`, keep: i => `Keep ${i.who} ${i.place ? `at ${place(i.place)}` : 'here'}`, release: i => `Release ${i.what}`, fetch: i => `Pick up ${i.who}`,
  sit: i => `${i.check ? 'Check on' : 'Stay with'} ${i.who}${i.check && i.place ? spot(i.place) : ''}`, mic: i => `Put a mic on ${i.who}`, talk: i => `${up(i.who)} needs to talk to ${place(i.what)}`,
  cover: i => i.who === 'You' ? 'Find someone to cover for you' : `Cover for ${i.who}`,
  delay: i => i.readyIn ? `${up(i.who)} ready in ${minutes(i.mins)}` : `${up(i.who)} needs ${i.mins ? minutes(i.mins).replace(' ', ' more ') : 'a minute'}`, late: i => `${up(i.who)} is ${i.late ? minutes(i.late) + ' ' : ''}late`,
  eta: i => `${up(i.who)} ${i.place ? `gets to ${place(i.place)}` : 'arrives'} in ${minutes(i.mins)}`, leaves: i => `${up(i.what)} leaves in ${minutes(i.mins)}`,
  tell: i => `Tell ${i.what}`, warn: i => `Tell ${i.who}: ${minutes(i.mins)}`, knock: i => `Knock on ${i.who}'s door`, spin: i => `Repeat that ${i.place ? `to ${i.place}` : 'on the other channels'}`,
  lock: i => /^traffic(?: |$)/.test(i.what) ? 'Stop ' + i.what : `Keep people out of ${place(i.what)}`, power: i => `Turn ${i.on ? 'on' : 'off'} the ${i.what}${i.place ? ` in ${place(i.place)}` : ''}`,
  strike: i => `Take away the ${i.what}`, job: i => up(i.what), wait: i => `Waiting on ${place(i.what)}`,
  company: i => `Company move${i.place ? ` to ${place(i.place)}` : ''}`, scene: i => `${i.skip ? 'Skipping' : 'Next is'} scene ${i.what}`, left: i => `${up(i.what)} left`, pace: i => `${minutes(i.mins)} ${i.what === 'ahead' ? 'ahead of' : 'behind'} schedule`,
  alert: i => { const a = ALERTS[i.what]; return typeof a === 'function' ? a(i) : `${a || up(i.what)}${i.place ? `, near ${place(i.place)}` : ''}`; },
  time(i) {
    const what = EVENTS[i.what] || up(i.what);
    if (!i.at) return i.push ? `${up(i.what)} pushed ${minutes(i.push)}` : i.what === 'back in' ? `Back in ${minutes(i.mins)}` : `${what} in ${minutes(i.mins)}${i.place ? ` at ${place(i.place)}` : ''}`;
    if (i.what === 'grace') return `Grace until ${i.at}`;
    if (i.what === 'has to leave') return `${up(i.who)} has to leave at ${i.at}`;
    return `${i.tomorrow ? "Tomorrow's " + what.toLowerCase() : what}${i.who ? ` for ${up(i.who)}` : ''} ${i.moved ? 'moved to' : i.tomorrow ? 'is' : 'at'} ${i.at}`;
  },
};
/** One thing on the board, as a sentence. */
const say = i => SAY[i.kind](i);

/** Where a person is. */
function where({ place: p, by, moving, ready, doing }) {
  if (by && !p && !moving) return `with ${by}`;
  if (doing) return p;
  if (p === '10-1') return 'bathroom break';
  if (p === 'wrapped') return 'wrapped for the day';
  if (ready) return p ? `done in ${place(p)}` : 'ready';
  if (moving) return p ? `on the way to ${place(p)}` : 'on the way';
  return place(p);
}

/** A guess from maybe.js, as a sentence. */
function maybe({ who: w, what, place: p, mins }) {
  const who = up(w), to = p && place(p);
  return {
    notyet: `${who} isn't ready yet${p ? ` in ${to}` : ''}`, ask: `Someone is looking for ${w}`, problem: `Check on ${w}`, late: `${who} is running late`, home: `${who} is done for the day`, wants: `${who} wants something`,
    here: `${who} is ${p ? `at ${to}` : 'here'}`, moving: `${who} is on the way${p ? ` to ${to}` : ''}`, done: `${who} is ${p ? `done in ${to}` : 'ready'}`, need: `${who} is needed${p ? ` at ${to}` : ''}${mins ? ` in ${minutes(mins)}` : ''}`, time: `${who}, ${minutes(mins)}`,
  }[what];
}

export default { name: 'English', states, say, where, maybe, labels: { todo: 'To do', where: 'Where', nothing: 'Nothing open.', nobody: 'Nobody yet.', done: 'done', maybe: 'Maybe', dropped: 'Never mind' } };
