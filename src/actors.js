// Calls about the actors: trailers, the works, who has eyes on them, and what they need.
// Same idea as calls.js. Each rule has an example of the call above it.

import { IS, NUM, NUMS, TIME, clean, cleanTime, re } from './shared.js';

const DEPT = 'hair and makeup|hair|makeup|wardrobe|sound|props|stunts';

const R = {
  works: re(`(.+?)${IS}? (?:all the way |all )?(?:through|out of|done with) (?:the works|hair and makeup)`),
  outInto: re(`(.+?)${IS}? (?:out of|done in|finished in) (.+?)(?:,? (?:and |now )?(?:into|in|going to|headed to|heading to) (.+))`),
  asking: re(`(.+?)(?:${IS} asking for| would like| asked for|${IS} looking for) (an?|some|the|his|her|their|more) (.+)`),
  mic: [/^(?:can (?:i|we|you|someone|somebody) )?(?:get )?(?:sound to )?(?:get |mic |mike |wire |wire up )(.+?)(?: (?:wired|miked|mic'd|a mic|a lav))?$/, /^sound needs to (?:mic|mike|wire|wire up) (.+)$/, re(`(.+?)(?: needs to (?:be|get)| needs a) (?:wired|miked|mic'd|mic|lav)`)],
  miced: re(`(.+?)${IS} (?:wired|miked|mic'd)(?: up)?(?: and ready)?`),
  walk: /^can (?:i|we|you|someone|somebody|anyone) (?:please )?(?:walk|take|escort|drive|invite) (.+?)(?: back)?(?: over)?(?: (?:to|for) (.+))?$/,
  done: [re(`(.+?)${IS} (?:dismissed|released|free to go|done for now|clear)`), /^(.+?) can (?:step off(?: set)?|step away|take a break|go|leave|relax)$/],
  hang: /^(.+?) can (?:hang|wait|hang out|stay|sit|rest|go back)(?: out)? (?:in|at|to) (.+)$/,
  keep: [/^don't let (.+?) (?:leave|go|wander off|go far)$/, /^keep (.+?) (?:close|here|on set|nearby|with you|handy)$/, /^(?:hang|hold) on to (.+)$/],
  back: re(`(.+?)${IS} (?:coming|heading|headed|walking) (?:back )?(?:to you|your way|back)`),
  awayOn: /^(?:we(?:'re| are) )?(?:about )?(\d+)(?: minutes?)? (?:away|out) (?:on|from|for) (.+)$/,
  pickup: re(`(.+?)${IS} ready (?:for (?:a )?pick ?up|to be picked up|to go)`),
  late: re(`(.+?)${IS} (?:late|running late|running behind|stuck in traffic|delayed)`),
  minsTo: /^(\d+) minutes? to (.+)$/,
  doing: re(`(.+?)${IS} (?:still )?(changing|touching up|getting touched up|on the phone|on a call|eating|napping|resting|running lines|signing out|getting dressed|using the restroom)`),
  withDept: re(`(${DEPT})${IS} (?:with|on|touching up) (.+)`),
  who: /^who(?:'s| has| is)?(?: got| with| watching| has)? (?:eyes on )?(.+)$/,
  has: re(`(.+?)(?:'s got| has| has got|${IS} with|${IS} watching|${IS} walking|${IS} bringing) (.+?)(?: (?:to|over to|in|over) ?(.*))?`),
  sit: /^(?:(?:i |we )?need|can) (?:someone|somebody|a pa)(?: to)? (?:sit|stay|stand|wait|be) with (.+)$/,
  talk: re("(.+?)(?: (?:wants|needs|would like) to (?:talk|speak) (?:to|with)| has a question for| (?:has|needs) (?:notes|a word) (?:for|with)) (.+)"),
  flyDept: re(`(?:flying|bringing|sending|fly|bring|send) (${DEPT}) in(?: for .+)?`),
  giveTime: /^give (us|me|her|him|them|\S+) (?:about |another )?(\d+)(?: more)?(?: min(?:ute)?s?)?(?: (?:on|with|for) (.+))?$/,
  skip: /^(?:we(?:'re| are) )?(?:skipping|dropping|cutting|losing) scene (\w+)$/,
  scene: /^(?:(?:we(?:'re| are) )?(?:going to|on to|jumping to|starting with) scene (\w+)(?: next)?|next (?:up |one )?is scene (\w+)|scene (\w+) is (?:next|up|up next))$/,
  moment: /^(.+?) needs? (?:just )?(?:a|another|one more|a quick|one) (?:minute|moment|second|sec|minutes)$/,
  says: /^(.+?) (?:says|said|is asking for|wants) (\d+)(?: more)? minutes?$/,
  finishing: re(`(.+?) needs? (?:about |another )?(\\d+|${NUMS})(?: more)?(?: min(?:ute)?s?)? to (?:finish|wrap up|touch up|get ready|be ready|get dressed|change)\\b.*`),
  change: re(`(?:wardrobe change (?:for|on) (.+)|(.+?) (?:has|needs) a (?:quick |wardrobe |costume )*change)`),
  into: re(`(.+?)${IS} (?:heading|going|getting|stepping|headed) (?:in to|into|in) (.+)`),
  stepIn: /^(?:can )?(.+?) (?:can )?(?:step|come|jump) in$/,
  thanks: /^(?:thank you|thanks),? (first team|second team|background)$|^(first team|second team|background),? (?:thank you|thanks)$/,
  checkOn: /^(?:can (?:someone|somebody|you|anyone) )?(?:please )?(?:check (?:on|in on|in with)|look after) (.+)$/,
  goHome: re(`(.+?)${IS}? ready to go(?: home)?`),
  inAt: t => re(`(.+?)${IS} (?:in|due|due in) at `, t),
  pickAt: t => re('(?:can )?(.+?) (?:get|have|need|needs|wants) a pick ?up at ', t),
  left: /^(?:we have |we've got |we got )?(\d+|one|two|three|four|five|six) (?:more )?(shots?|setups?|scenes?|pages?)(?: left| to go| more)?$/,
  behind: re("we(?:'re| are) (?:about )?(\\d+) minutes (behind|ahead)(?: schedule| of schedule)?"),
  phones: /^(?:phones? (?:off|on silent|away)|silence your phones?|(?:turn|put) (?:off )?your phones? ?(?:off|away|on silent)?)$/,
  none: /^(?:there's|there is|we have|we've got) no (?:more )?(.+?)(?: (?:in|at|on) (.+))?$/,
  waiting: re("(?:we(?:'re| are) )?(?:still )?waiting (?:on|for) (.+)"),
};

export function actors(s, raw, { mins, asks, speaker, last, tomorrow, person, at, pretty, move, thing }) {
  let m, w;
  const p = x => 'p:' + x.toLowerCase(), add = o => [{ op: 'add', ...o }];
  const first = list => { for (const r of list) if (m = s.match(r)) return m; return null; };
  const crew = x => /^(i|we|you|she|he|they|it|who)$/.test(x) ? null : person(x) || (/^(someone|somebody)$/.test(x) ? null : pretty(clean(x)));

  // "Nora's through the works." "Nora is out of hair and into makeup."
  if ((m = s.match(R.works)) && (w = person(m[1]))) return [{ op: 'clear', key: p(w) }, { op: 'where', who: w, place: 'hair and makeup', ready: true }];
  if ((m = s.match(R.outInto)) && (w = person(m[1]))) return [{ op: 'clear', key: p(w), place: clean(m[2]) }, { op: 'where', who: w, place: clean(m[3]), moving: /\b(?:heading|headed|going) to\b/.test(s) }];

  // "Can I get a location on Nora?" "Hold first team at base camp." "Elias has a hard out at 5." "Nora is done for the day."
  if ((m = s.match(/^(?:can (?:i|we) get|does anyone have|need) (?:a |an? )?(?:location|20|twenty) (?:on|for) (.+)$/)) && (w = person(m[1]))) return [move(w, { find: true })];
  if ((m = s.match(/^(?:can (?:you|someone|somebody) )?hold (.+?)(?: there)?(?: (?:at|in|on) (.+))?$/)) && (w = person(m[1]))) return add({ key: 'h:' + w.toLowerCase(), kind: 'keep', who: w, place: m[2] ? clean(m[2]) : null });
  if ((m = s.match(new RegExp(`^(.+?) (?:has|have) a hard out (?:at|by) ${TIME}$`))) && (w = person(m[1]))) return add({ key: 's:hard out:' + w.toLowerCase(), kind: 'time', what: 'has to leave', who: w, at: cleanTime(m[2]) });
  if ((m = s.match(/^(.+?) has (\d+)(?: minutes?)? before (?:(?:we|you|they) )?need .+$/)) && (w = person(m[1]))) return [move(w, { place: 'set', mins: +m[2] })];
  if (/\bfor (?:the day|today)\b/.test(raw.toLowerCase()) && (m = s.match(re(`(.+?)${IS} (?:all )?(?:done|finished)`))) && (w = person(m[1]))) return [{ op: 'clear', key: p(w) }, { op: 'where', who: w, place: 'wrapped' }];
  if ((m = s.match(/^(.+?)(?: just| has)? (?:stepped|walked|came) out of (.+)$/)) && (w = person(m[1]))) return [{ op: 'clear', key: p(w), place: clean(m[2]) }, { op: 'where', who: w, place: clean(m[2]), ready: true }];
  if ((m = s.match(re(`(.+?)${IS} (?:pulling|driving) (?:in to|into|up to) (.+)`))) && (w = person(m[1]))) return [{ op: 'where', who: w, place: clean(m[2]) }];
  if ((m = s.match(re(`(.+?)${IS} (?:standing by|waiting) (?:at|in|on|by) (.+)`))) && (w = person(m[1]))) return [{ op: 'clear', key: p(w), place: clean(m[2]) }, { op: 'where', who: w, place: clean(m[2]) }];

  // "Nora has a quick change." "Elias is heading into the works." "Nora needs a minute." "Nora says five minutes."
  if ((m = s.match(R.change)) && (w = person(m[1] || m[2]))) return [{ op: 'where', who: w, place: 'changing', doing: true }];
  if ((m = s.match(R.into)) && (w = person(m[1]))) return [{ op: 'where', who: w, place: /works/.test(m[2]) ? 'hair and makeup' : clean(m[2]) }];
  if ((m = s.match(R.moment)) && !/^(i|we|you)$/.test(m[1])) { w = person(m[1]) || clean(m[1]); return add({ key: 'd:' + w.toLowerCase(), kind: 'delay', who: w }); }
  if ((m = s.match(R.says)) && (w = person(m[1]) || (new RegExp(`^(${DEPT}|camera|lighting|grip|electric)$`).test(clean(m[1])) && clean(m[1])))) return add({ key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins: +m[2] });

  // "Nora needs five to finish her makeup."
  if ((m = s.match(R.finishing)) && (w = person(m[1]))) return add({ key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins: NUM[m[2]] || +m[2] });

  // "Can second team step in?" "Second team, thank you." "Can someone check on Elias?" "Nora's ready to go home."
  if ((m = s.match(R.stepIn)) && (w = person(m[1]))) return [move(w, { place: 'set', mins })];
  if ((m = s.match(/^(first team|second team|background)$/)) && !/thank/i.test(raw)) return [move(m[1], { place: 'set', mins })];
  if (m = s.match(R.thanks) || s.match(/^(first team|second team|background)$/)) { w = person(m[1] || m[2]); return [{ op: 'clear', key: p(w) }, ...add({ key: 'r:' + w.toLowerCase(), kind: 'release', what: w })]; }
  if ((m = s.match(R.checkOn)) && (w = person(m[1]))) return add({ key: 'y:' + w.toLowerCase(), kind: 'sit', who: w, check: true, place: m[1].match(/ (?:at|in|on) (.+)$/)?.[1] });
  if ((m = s.match(R.goHome)) && (w = person(m[1]))) return add({ key: 'g:' + w.toLowerCase(), kind: 'fetch', who: w });

  // "Elias is in at 7 tomorrow." "Can Nora get a pickup at 6?"
  if ((m = s.match(R.inAt(TIME))) && (w = person(m[1]))) return add({ key: 's:call time:' + w.toLowerCase(), kind: 'time', what: 'call time', who: w, at: cleanTime(m[2]), tomorrow });
  if ((m = s.match(R.pickAt(TIME))) && (w = person(m[1]))) return add({ key: 's:pickup:' + w.toLowerCase(), kind: 'time', what: 'pickup', who: w, at: cleanTime(m[2]), tomorrow });

  // "Three shots left." "We're an hour behind." "Phones off please." "There's no water in holding."
  if ((m = s.match(R.left)) && /left|more|to go/.test(s)) return add({ key: 'c:left', kind: 'left', what: `${m[1]} ${m[2]}` });
  if (m = s.match(R.behind)) return add({ key: 'c:behind', kind: 'pace', mins: +m[1], what: m[2] });
  if (R.phones.test(s)) return add({ key: 'j:phones', kind: 'job', what: 'phones off' });
  if ((m = s.match(R.none)) && /^(?:water|waters|coffee|ice|snacks|cups|napkins|toilet paper|paper|chairs|tape|batteries|bricks|gloves|heat|sides|food|food left)$/.test(m[1])) return [thing('more ' + m[1], { place: m[2] ? clean(m[2]) : 'set' })];

  // "Can we get Nora wired?" "Nora is wired."
  if ((m = s.match(R.miced)) && (w = person(m[1]))) return [{ op: 'clear', key: 'w:' + w.toLowerCase() }, ...(/ready$/.test(s) ? [{ op: 'where', who: w, place: null, ready: true }] : [])];
  if (/\b(wire|wired|mic|mike|miked|mic'd|lav)\b/.test(s) && first(R.mic) && (w = person(m[1]))) return add({ key: 'w:' + w.toLowerCase(), kind: 'mic', who: w, mins });

  // "Nora's asking for a hot tea."
  if ((m = s.match(R.asking)) && (w = person(m[1]))) return [thing(`${m[2]} ${m[3]}`.replace(/^(his|her|their) /, 'the '), { place: w, mins })];

  // "Can someone walk Elias to his trailer?" "Nora can hang in her trailer." "First team can step off." "Keep Nora close."
  if ((m = s.match(R.walk)) && (w = person(m[1]))) return [move(w, { place: m[2] ? clean(m[2]) : 'set', mins })];
  if ((m = s.match(R.hang)) && (w = person(m[1]))) return [move(w, { place: clean(m[2]), mins })];
  if (first(R.done) && (w = person(m[1]))) return [{ op: 'drop', key: p(w) }, ...add({ key: 'r:' + w.toLowerCase(), kind: 'release', what: w })];
  if (first(R.keep) && (w = person(m[1]))) return add({ key: 'h:' + w.toLowerCase(), kind: 'keep', who: w });

  // "First team is coming back to you." "We're ten away on Elias." "Elias is ready for pickup." "Elias is stuck in traffic."
  if ((m = s.match(R.back)) && (w = person(m[1]))) return [{ op: 'take', key: p(w), by: speaker }, { op: 'where', who: w, place: null, moving: true }];
  if ((m = s.match(R.awayOn)) && (w = person(m[2]))) return [move(w, { place: 'set', mins: +m[1] })];
  if ((m = s.match(R.pickup)) && (w = person(m[1]))) return add({ key: 'g:' + w.toLowerCase(), kind: 'fetch', who: w });
  if ((m = s.match(R.late)) && (w = person(m[1]))) return add({ key: 'e:' + w.toLowerCase(), kind: 'late', who: w });
  if ((m = s.match(R.minsTo)) && last() && /^(set|base camp|camera|hair|makeup|wardrobe|location)$/.test(clean(m[2]))) return add({ key: 'e:' + last().toLowerCase(), kind: 'eta', who: last(), mins: +m[1], place: clean(m[2]) });

  // "Nora is changing." "Wardrobe is with Nora."
  if ((m = s.match(R.doing)) && (w = person(m[1]))) return [{ op: 'where', who: w, place: m[2].replace('getting touched up', 'touching up'), doing: true }];
  if ((m = s.match(R.withDept)) && (w = person(m[2]))) return [{ op: 'where', who: w, place: m[1] }];

  // "Who's got Nora?" "Dev's got Nora." "Mina is walking Elias."
  if (/^who/.test(s) && (m = s.match(R.who)) && (w = person(m[1]))) return [move(w, { find: true })];
  if (!asks && (m = s.match(R.has)) && !/\b(question|notes|word)\b/.test(m[2])) {
    const by = crew(m[1]), who = person(m[2]);
    if (by && who && by !== who && !new RegExp(`^(${DEPT})$`).test(by)) return [{ op: 'take', key: p(who), by }, { op: 'with', who, by }, ...(/walking|bringing/.test(s) ? [{ op: 'where', who, place: m[3] ? clean(m[3]) : null, moving: true }] : [])];
  }

  // "I need someone to sit with Elias." "Elias wants to talk to the director."
  if ((m = s.match(R.sit)) && (w = person(m[1]))) return add({ key: 'y:' + w.toLowerCase(), kind: 'sit', who: w });
  if ((m = s.match(R.talk)) && (w = person(m[1]))) return add({ key: 't:talk ' + w.toLowerCase(), kind: 'talk', who: w, what: person(m[2]) || pretty(clean(m[2])) });
  if (m = s.match(R.flyDept)) return [move(m[1], { place: 'set', mins })];

  // "Give us two minutes on hair." "Give him five."
  if ((m = s.match(R.giveTime)) && !/warning|call|heads up/.test(s)) { w = m[3] ? person(m[3]) || clean(m[3]) : /^(us|me)$/.test(m[1]) ? speaker : person(m[1]); if (w) return add({ key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins: +m[2] }); }

  // "We're skipping scene 14." "Next up is scene 12." "Waiting on camera."
  if (m = s.match(R.skip)) return add({ key: 'c:skip ' + m[1], kind: 'scene', what: m[1].toUpperCase(), skip: true });
  if (m = s.match(R.scene)) return add({ key: 'c:next', kind: 'scene', what: (m[1] || m[2] || m[3]).toUpperCase() });
  if ((m = s.match(R.waiting)) && !/^(it|my cue|the cue|you)$/.test(m[1])) return add({ key: 'z:wait', kind: 'wait', what: person(m[1]) || pretty(clean(m[1])) });
  return null;
}
