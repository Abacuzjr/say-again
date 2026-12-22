#!/usr/bin/env node
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';
import { DEPARTMENTS, draw, quiz, sayAgain } from '../src/index.js';
import { DAY, CREW, CAST } from '../src/day.js';
import { explain } from '../src/lingo.js';

const HELP = `
  say-again                      play a made up shoot day
  say-again what is a stinger    look up set talk
  say-again practice             test yourself on 10 calls
  say-again --type               type your own radio calls
  say-again --json               read calls, one per line, and print JSON for other programs

  --crew "Dev,Mina"              names you might hear
  --cast "Nora,Elias"            who "first team" means
  --for "hair and makeup"        only show calls for one department
  --lang es                      answer in Spanish
  --fast                         play the day without waiting
  --plain                        print one call after another, without the live board
`;
let o, words;
try {
  ({ values: o, positionals: words } = parseArgs({ allowPositionals: true, options: { for: { type: 'string' }, type: { type: 'boolean' }, json: { type: 'boolean' }, crew: { type: 'string' }, cast: { type: 'string' }, lang: { type: 'string', default: 'en' }, fast: { type: 'boolean' }, plain: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } }));
} catch (e) { console.error(e.message + '\n' + HELP); process.exit(1); }
if (o.help) { console.log(HELP); process.exit(0); }

const list = s => (s || '').split(',').map(x => x.trim()).filter(Boolean);
const live = o.type || o.json, own = o.crew || o.cast;
const names = own ? { crew: list(o.crew), cast: list(o.cast) } : { crew: Object.keys(CREW), cast: CAST };
const SHORT = { hair: 'hair and makeup', makeup: 'hair and makeup', grips: 'grip', transport: 'transpo', transportation: 'transpo', prop: 'props', location: 'locations', lighting: 'electric' };
const dept = o.for ? SHORT[o.for.toLowerCase()] || o.for.toLowerCase() : null;
let radio;
try { radio = sayAgain({ ...names, lang: o.lang, department: dept }); } catch (e) { console.error(e.message); process.exit(1); }

const known = q => { const t = explain(q); console.log(t ? `\n${color(1, t.term)}\n${t.means}\n` : `\nI don't know that one. Add it: https://github.com/Abacuzjr/say-again/issues\n`); };
const color = process.stdout.isTTY || process.env.FORCE_COLOR ? (c, s) => `\x1b[${c}m${s}\x1b[0m` : (c, s) => s;
const PAINT = { move: '30;103', time: '30;104', alert: '30;101', delay: '30;43', late: '30;43', eta: '30;43', company: '30;104' };
const pad = ' '.repeat(14);
function show(r, call) {
  if (call && dept && !r.set && !r.strips.length && !r.note) return;
  if (call) console.log(`${color(2, r.at.padStart(5))}  ${color(1, r.speaker.padEnd(6))} ${r.heard}`);
  const say = [];
  if (r.set) say.push(`${color('97;45', ` ${r.set.say.toUpperCase()} `)} ${color(2, r.set.means)}`);
  if (r.note) say.push(`${color(1, r.note.term)}  ${color(2, r.note.means)}`);
  for (const s of r.strips) say.push(s.status === 'done' ? color(32, `✓ ${s.say}`) : s.status === 'dropped' ? color(2, `Never mind: ${s.say}`) : `${color(PAINT[s.kind] || '30;107', ` ${s.say} `)}${s.by ? ` ${color(36, s.by)}` : ''}`);
  if (r.maybe) say.push(`${color('2;4', `Maybe: ${r.maybe}`)}`);
  else if (r.about?.length) say.push(color(2, `Didn't get that, but it's about ${r.about.join(' and ')}.`));
  if (!r.strips.length) for (const p of r.people || []) say.push(color(36, `${p.who}: ${p.where}`));
  if (!call && !say.length) say.push(color(2, 'Heard it. Nothing changed.'));
  for (const l of say) console.log(pad + l);
  if (say.length) console.log();
}
// The live board, redrawn after every call.
const screen = process.stdout.isTTY && !o.json && !o.plain && !o.fast;
function redraw(last, time) {
  const lines = draw({ board: radio.board(), last, done: radio.done, time }, { width: process.stdout.columns || 80, height: process.stdout.rows || 24, lang: o.lang });
  process.stdout.write('\x1b[2J\x1b[H' + lines.join('\n') + '\n');
}
async function practice() {
  const rl = createInterface({ input: process.stdin, output: process.stdout }), lines = rl[Symbol.asyncIterator]();
  let right = 0, asked = 0; const missed = [];
  console.log('\nYou hear it on the radio. What does it mean? Type 1, 2, 3 or 4.');
  for (const q of quiz(10)) {
    console.log(`\n${color(1, `"${q.hear}"`)}\n${q.choices.map((c, i) => `  ${i + 1}. ${c}`).join('\n')}`);
    let pick;
    while (!(pick >= 1 && pick <= 4)) { rl.setPrompt('> '); rl.prompt(); const l = await lines.next(); if (l.done) return; pick = +l.value.trim(); }
    asked++;
    if (pick - 1 === q.answer) { right++; console.log(color(32, 'Right.')); } else { missed.push(q); console.log(`${color(31, 'No.')} It means: ${q.means}`); }
  }
  rl.close();
  console.log(`\n${color(1, `${right} of ${asked}`)}${right === asked ? '. You sound like you work here.' : ''}`);
  if (missed.length) console.log(`Look at these again: ${missed.map(q => q.term).join(', ')}`);
  console.log();
}
// "Rosa: Rolling" sets the speaker. Anything else is just the call.
const split = line => { const m = line.match(/^([A-Za-z][\w'.-]{0,20}):\s+(.+)$/); return m ? { speaker: m[1], text: m[2] } : { speaker: 'You', text: line }; };

if (words[0] === 'practice') await practice();
else if (words.length) known(words.join(' '));
else if (live) {
  const now = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s[AP]M/, '');
  const list = b => { if (!b.open.length) console.log(pad + color(2, 'Nothing open.')); show({ ...b, strips: b.open, people: [] }); };
  const rl = createInterface({ input: process.stdin, output: o.type ? process.stdout : undefined, prompt: '\n> ' });
  if (o.type && screen) redraw(null, now());
  if (o.type) { console.log('\nMake a radio call. Try: Can I get eyes on Nora? Hair needs her in 5.\nOr: away, back, board, what is a stinger. Press Ctrl C to stop.'); rl.prompt(); }
  for await (const line of rl) {
    const word = o.type && line.trim().toLowerCase();
    if (word === 'away') { radio.leave(); console.log(pad + color(2, "OK. Type back when you return.")); }
    else if (word === 'back') { const m = radio.back(); m && (m.set || m.strips.length) ? show(m) : console.log(pad + color(2, 'You missed nothing.')); }
    else if (word === 'board') list(radio.board());
    else if (word && /^what(?:'s| is| are| does) /.test(word) && explain(word) && !/\b20\b/.test(word)) known(word);
    else if (line.trim()) { const { speaker, text } = split(line.trim()), r = radio.hear(text, { speaker, at: now() }); if (o.json) console.log(JSON.stringify(r)); else if (screen) redraw(r, now()); else show(r); }
    if (o.type) rl.prompt();
  }
} else {
  console.log();
  for (const c of DAY) {
    const r = radio.hear(c.text, c); if (screen) redraw(r, c.at); else show(r, true);
    if (!o.fast) await new Promise(res => setTimeout(res, 700 + c.text.length * 40));
  }
  const d = radio.report();
  console.log(color(1, 'The day'));
  console.log(`First roll ${d.firstRoll}. Lunch ${d.lunch}. Wrap ${d.wrap}. ${d.takes} takes.`);
  console.log(`Still open: ${d.stillOpen.join(', ') || 'nothing'}\n`);
}
