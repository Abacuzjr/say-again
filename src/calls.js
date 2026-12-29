// The everyday calls: countdowns, doors, power, messages, people on the move.
// Each rule looks at one call in lower case and returns what to do, or nothing to let the next rule try.
// Add yours here, with an example of the call above it.

import { IS, TIME, clean, cleanTime, re, BY, DOWN, GEAR, HURT, PEOPLE, STRUCK } from './shared.js';

const ASK = '(?:can (?:i|we|you|someone|somebody) (?:please )?|(?:i|we) need to |please )?';
export const DEPTS = 'hair and makeup|hair|makeup|wardrobe|props|grips?|electric|sound|camera|transpo|locations|catering|crafty|art|set dec|stunts|effects';
const DOORS = 'traffic|hallway|street|road|sidewalk|elevators?|stairs|lobby|.*door|.*gate|parking lot|alley';
const min = '(?: min(?:ute)?s?)?';

// Emergencies come before everything, and work even when the call is a question or says "not".
export function urgent(s, person, asks) {
  // "Nora broke her arm last year" is a story.
  if (/\b(?:last (?:year|month|week|night|summer|season)|yesterday|(?:years?|months?|weeks?) ago)\b/.test(s)) return null;
  let m;
  // The place can start with a word like "over" or "behind", and a prop ambulance is only a place.
  const real = p => (/^over /.test(p) ? 'over ' + p.slice(5).replace(/,.*$| (?:over|please|now)$/g, '') : clean(p)).replace(/ambulanc_e/g, 'ambulance');
  const alert = (what, place, who) => [{ op: 'add', key: 'a:' + what, kind: 'alert', what, place: place && !/^here$/.test(place) ? real(place) : null, ...(who && { who }) }];
  const whose = x => { const w = x && !/^(?:i|you|someone|somebody|we)$/.test(x.trim()) ? person(x) : null; return w && !/^(?:everybody|everyone)$/.test(w) ? w : null; };
  const ignore = [{ op: 'none', no: true }];
  // Only somebody plainly saying it's over ends an emergency. A question or "not a false alarm" doesn't.
  if (/\bfalse alarm\b/.test(s)) {
    s = s.replace(/^.*?\b(?:not|isn't|wasn't|no) (?:a |another )?false alarm\b[,. ]*(?:there's |there is )?/, '\0');
    if (s[0] === '\0') { s = s.slice(1); if (!s) return ignore; }
    else if (asks || !(m = s.match(/^(?:(?:okay|copy|sorry),? )?(?:(?:it|that|this|the (fire|medic|smoke)(?: call)?)(?:'s| is| was) )?(?:just )?(?:a )?false alarm(?:,? (?:on|with|about) the (fire|medic|smoke|power)(?: call)?)?$/))) return ignore;
    else return [{ op: 'over', what: m[1] || m[2] || null }];
  }
  s = s.replace(/\bambulance(?= (?:picture car|prop|set|scene|shot)\b)|(?<=\b(?:picture|prop|hero|fake) )ambulance\b/g, 'ambulanc_e');
  // "We have a fire, not a drill, stage two."
  s = s.replace(/,? (?:(?:and )?(?:this is|it's|that's) )?(?:not a|no) drill\b,?/, ',').replace(/,$/, '').replace(/^((?:we have |we've got |there's )?(?:an? )?fire), (?=(?:stage|the|set|base camp)\b)/, '$1 at ').replace(/^((?:we have |we've got |there's )?(?:an? )?fire), /, '$1 ');
  // Saying it isn't happening, or that nobody needs help.
  if (/\b(?:nobody|no one|none of us)(?:'s| is| was| were| has| got| gets| been| here| on set)* (?:bleeding|hurt|injured|unconscious|choking|hit|struck|shocked|electrocuted)\b|\b(?:not|isn't|aren't|wasn't|weren't|never)(?: \w+)? (?:hurt|injured|bleeding|unconscious|choking|electrocuted|shocked|hit by|struck by|on fire|burning|smoking)\b|\bno (?:fire|smoke|allergic reaction|injur\w+)\b|\b(?:cancel|no|no need for) (?:an? )?(?:medic|ambulance)\b|\b(?:don't|do not|didn't|no need to) (?:need to )?(?:call|send|get|need)(?: an?| the| for)? (?:\w+ )?(?:medic|ambulance|911|fire department)\b|\b(?:medic|ambulance) (?:is )?(?:no longer|not) (?:needed|required)\b|\brehears\w* .*\bscene\b|\brehearsing (?:where|when|how)\b|\bscene (?:where|when)\b/.test(s)) return ignore;
  if (/\b(?:don't|do not|or|before|so|if|will|you'll|could|might|almost|nearly) (?:\w+ )?(?:gets?|be|been|got) (?:electrocuted|shocked|hit)\b/.test(s)) return ignore;
  const location = tail => {
    const at = tail.match(new RegExp(`\\b(${BY}) ([^,]+)`));
    if (!at && /\boutside$/.test(tail)) return 'outside';
    return at && (/^(?:outside|behind|under|beside|next to|inside|above|over|in front of|on top of|across from|between)$/.test(at[1]) ? at[0] : at[2]);
  };
  // Fire goes first, so an ambulance on fire isn't a medic call.
  if (/\bfire in the hole\b/.test(s)) return null;
  if (!asks && (m = s.match(/^(?:the )?fire(?: (?:in|at|by|near|on) (.+?))?(?: is|'s) out$/))) return [{ op: 'over', what: 'fire', place: m[1] ? clean(m[1]) : null }];
  if (!asks && (m = s.match(/^(?:the )?(fire|smoke|medic)(?: is)? (?:clear|cleared|(?<=fire is )out) (?:at|by|near|in|on) (.+)$/))) return [{ op: 'over', what: m[1], place: clean(m[2]) }];
  if (/\bcall (?:the )?fire (?:department|dept|brigade)\b/.test(s)) return alert('fire', (s.match(/\b(?:to|at|for) (.+)$/) || [])[1]);
  if (!asks && (m = s.match(new RegExp(`^(?:i (?:can )?see )?(?:something|it|((?:.*\\b)?${GEAR})(?: ((?:in|at|on|by|near) .+?))?)(?:'s| is| are)?(?: still| now)? (?:smoking|smoldering)(?: now)?(?: (${BY} .+))?$`)))) return [{ ...alert('fire', location(m[3] || m[2] || '') || (/\bone\b/.test(m[1]) ? null : m[1]))[0], smoke: true }];
  // "The camera truck is on fire." "There's a burning rig over the dance floor." Not "you're on fire today."
  s = s.replace(/^i (?:can )?see (?=.+ (?:on fire|burning|in flames)\b)/, '').replace(/\b(on fire|burning|in flames) now$/, '$1');
  if (!asks && (m = s.match(new RegExp(`^(?:there's|there is|we have|we've got|we got) (?:an? |some )?burning (?!question|desire)(.+?)(?: (${BY} .+))?$`)))) return alert('fire', location(m[2] || '') || m[1]);
  if (!asks && !/\b(?:today|tonight|lately)\b/.test(s) && (m = s.match(new RegExp(`^(.+?)(?:'s| is|'re| are)?(?: still)? (?:on fire|in flames|burning|(?:just )?(?:has |have )?(?:caught|catching) (?:on )?fire)(?: (${BY} .+))?$`))) && !/^(?:you|we|i|he|she|they|it's not|that's not|nothing|nobody|no one|crew|everyone|everybody)$|\b(?:not|isn't|never|candles?|fireplace|campfire|incense|torch(?:es)?)\b/.test(m[1])) return alert('fire', location(m[2] || '') || (whose(m[1]) ? null : m[1].replace(/^(?:there's|there is) /, '')));
  if ((m = s.match(new RegExp(`^(?:there(?:'s| is) |we have |we've got |i (?:can )?(?:see|smell) )?(?:an? |some )?(fire|smoke|flames)(?:,? (?:fire|smoke))*(?: (?:from |(?:coming|pouring) (?:from|out of|off(?: of)?) )?((?:${BY} )?.+?)(?:, .+)?)?$`))) && (!m[2] || new RegExp(`^${BY} `).test(m[2]) || /\bfrom |\bout of |\boff /.test(s)))
    return [{ ...alert('fire', m[2] && (location(m[2]) || m[2]))[0], smoke: m[1] === 'smoke' && !/^smoke,? fire\b/.test(s) }];
  // "Medic, switch to two for a routine question" is about the channel, and "medic's on the way" is already handled.
  const hurt = new RegExp(`\\b${HURT}|\\b(?:breath|breathe|breathing|heart attack|fell|hurt|injured|down|911)\\b`).test(s), CH = '(?:channel )?(?:one|two|three|four|five|six|seven|eight|\\d)';
  if (!hurt && /\bmedic\b/.test(s) && (new RegExp(`\\b(?:go|switch|flip|meet me|come|jump)(?: over)? (?:to|on) ${CH}\\b|\\b(?:on|to) channel \\w+|\\bon ${CH}(?=$|[?,.])`).test(s) || /\bnon[- ]?emergency\b|\bnot (?:an emergency|urgent)\b|\bnothing urgent\b|\broutine\b/.test(s) || /^(?:the |our |set |we got the |got the )?medic(?:'s| is|'re| are)? (?:en route|on (?:the|his|her|their) way|on scene|walking|with (?:us|them|her|him)|here)\b/.test(s))) return ignore;
  if (!hurt && /\bambulance\b.*\b(?:pass(?:ing|es)?|go(?:ing|es)? by|siren)\b|^(?:(?:the|our|that) )?ambulance(?:'s| is) (?!.*\b(?:needed|required)\b)/.test(s)) return ignore;
  if (m = s.match(new RegExp(`${DOWN}(.*)$|^.+ down and (?:is )?not moving\\b(.*)$`))) return alert('medic', location(m[1] || m[2] || ''));
  if ((m = s.match(new RegExp(`${STRUCK}((?:stunt )?\\S+)(.*)$`))) && (whose(m[1]) || new RegExp(`^${PEOPLE}`).test(m[1]))) return alert('medic', location(m[2]), whose(m[1]));
  if (m = s.match(new RegExp(`^(.*?)\\b(?:${HURT}|(?:ambulance|nine one one|911)\\b)(.*)$`))) {
    const target = m[2].match(/^ for (.+?)(?= (?:by|at|near|in|on|outside|behind|under) |$)/);
    const patient = target?.[1] || m[1].trim().replace(/(?:'s| is| has| was| were| just| having| having an?| had| had an?| an?| got| been| gets)+$/, '');
    return alert('medic', location(m[2].replace(/^ on (?:food|something)\b/, '')), whose(patient) || (/^ extra\b/.test(m[2]) ? 'an extra' : null));
  }
  // Keep the location separate from the patient's name.
  if (m = s.match(/\bmedic (?:for|to look at|to check on) (.+?)( (?:by|at|near|in|on|outside|behind|under) .+)?$/)) return alert('medic', location(m[2] || ''), whose(m[1]));
  if (m = s.match(/^(.+?)(?: just|'s| is| has)? (?:twisted|sprained|broke|broken|cut|burned|hit|hurt|rolled|banged) (?:my|his|her|their) (?:\w+ )?(?:ankle|knee|wrist|arm|leg|hand|finger|thumb|head|foot|back|shoulder|elbow|toe|neck|face|eye|nose)\b(.*)$/) ||
      s.match(/^(.+?)(?:'s| is|'re| are)? (?:not feeling (?:well|good|great)|feeling (?:sick|dizzy|faint|lightheaded)|dizzy|throwing up|having an allergic reaction|overheated|dehydrated)( (?:at|by|near|on|in|outside|behind|under) .+)?$/))
    return alert('medic', location(m[2] || ''), whose(m[1]));
  // "Medic needed!" "We need medical." "Medic, medic."
  if (/^(?:we )?(?:(?:need|get|send|call) )?(?:a |the )?(?:medic|paramedic|medical)(?: (?:help|attention|assistance))?(?:,? (?:medic|is needed|needed|now|asap|stat|immediately|quick|quickly|here|right away))*$/.test(s)) return alert('medic');
  if (m = s.match(/^(?:we )?need (?:a |the )?(?:medic|paramedic|medical)(?: (?:help|attention|assistance))? .*?\b(?:at|by|near|on|to|in) (.+)$|^medic (?:is )?needed .*?\b(?:at|by|near|on|to|in) (.+)$|^medic needed (?:at|by|near|on|to|in) (.+)$/)) return alert('medic', m[1] || m[2] || m[3]);
  if (/^(?:is there|do we have|where(?:'s| is)|can (?:i|we|you|someone) (?:get|find|call)) (?:a |the |our )?medic\b/.test(s)) return alert('medic', (s.match(/\b(?:at|by|near|on|to) (.+)$/) || [])[1]);
  // "Gun on set." "Somebody spilled coffee in the hallway." "Lightning."
  if (/^(?:we have |there's |heads up )?(?:an? )?(?:cold |hot |prop |live )?(?:gun|weapon|firearm)s? (?:is |are )?(?:on|coming to|walking to|heading to) set$|^(?:gun|weapon)s? out$/.test(s)) return alert('gun', 'set');
  if (/^(?:the )?(?:gun|weapon|firearm)s? (?:is |are )?(?:clear|safe|locked up|off set|secured)$/.test(s)) return [{ op: 'clear', key: 'a:gun' }];
  if (m = s.match(/^(?:someone|somebody|i|we|there's|there is)(?: just)? (?:spilled|dropped|a) (?:some |a )?(?:.*?)(?:spill|spilled|water|coffee|soda|glass|juice|oil)(?:.*?) (?:in|on|at|by|near) (.+)$/)) return alert(/glass/.test(s) ? 'glass' : 'wet floor', m[1]);
  if (!/\b(?:no|out of|low on) ice\b/.test(s) && (m = s.match(/\b(?:puddle|leak|something wet|ice|black ice)\b(?:.*? (?:in|on|at|by|near) (.+))?$/)) && !/\b(?:need|get|bring|grab|chest|bag of|cup of)\b/.test(s)) return alert('wet floor', m[1]);
  // "We've got leaf blowers across the street."
  if ((m = s.match(/^(?:(?:there(?:'s| is| are)|we(?:'ve| have)(?: got)?|we got|i hear|i can hear) )?(?:an? |some )?((?:leaf ?blowers?|lawn ?mowers?|construction|jackhammers?|sirens?|helicopters?|airplanes?|planes?|barking dogs?|dogs? barking|car alarms?|music|generators?|chainsaws?|kids yelling|people talking)(?: .+)?)$/)) && !/\b(?:need|off|on|down|kill|clear|gone)\b/.test(s)) return [{ op: 'add', key: 'a:noise', kind: 'alert', what: 'noise', thing: m[1] }];
  if (/^(?:the )?(?:noise|music|construction|siren|dog)(?: is|'s| has)? (?:stopped|gone|over|clear|handled|done)$/.test(s)) return [{ op: 'clear', key: 'a:noise' }];
  if (/^(?:we have |there's |heads up )?lightning\b(?!.*\b(?:clear|cleared|passed|over|gone|stopped)\b)/.test(s)) return alert('lightning');
  if (/^(?:the )?(police|cops|security|fire marshal|inspector)(?: is| are|'s|'re)? (?:here|on set|outside|at .+)$/.test(s)) return alert(/\bfire marshal\b/.test(s) ? 'marshal' : 'police');
  if (m = s.match(/^(?:there(?:'s| is) )?(?:an? |the )?(car|truck|van|cart|someone|somebody) (?:is )?blocking (.+)$/)) return alert('blocked', m[2]);
  if (/^(?:we )?(?:just )?lost power\b|^(?:the )?(?:power|genny|generator)(?: is|'s)? (?:out|down|dead)\b(?! the| that| those)/.test(s)) return alert('power');
  if (/^(?:the )?(?:power|genny|generator)(?: is|'s) (?:back|on|up)\b/.test(s)) return [{ op: 'clear', key: 'a:power' }];
  // "Don't let anyone through the front door." "Nobody through the lobby." "Keep the hallway clear."
  if (m = s.match(/^(?:don't let (?:anyone|anybody)|do not let (?:anyone|anybody)|nobody|no one) (?:goes |walks |comes )?(?:through|in|into|past|by|near|behind|across|in front of) (.+)$/) || s.match(/^keep (.+) (?:clear|empty|closed|locked up)$/)) return [{ op: 'add', key: 'k:' + clean(m[1]), kind: 'lock', what: clean(m[1]) }];
  return null;
}

const R = {
  inShot: /^(?:there(?:'s| is| are)|we(?:'ve| have)(?: got)?|we got|i see) (?:an? |some )?(.+?)(?: (?:walking|coming|driving|standing|parked|running))? (?:in|into|through) (?:the |our |my )?(?:(?:background|back|corner|edge|top|bottom) of (?:the |our )?)?(?:shot|frame)$/,
  coming: /^(cars?|trucks?|bus|bikes?|trains?|vehicles?) coming(?: through)?$/,
  through: /^(?:there(?:'s| is)|we(?:'ve| have)(?: got)?|we got|got) (?:an? )?(car|truck|bus|bike|train|cart|vehicle|cars) (?:coming|passing|going|driving)(?: (?:through|by|up|down))?$/,
  warning: /^(?:this is (?:a |your |the ))?(\d+) minutes? warning (?:for|to|till|until) (lunch|dinner|wrap|rolling|picture)$/,
  until: /^(?:we(?:'re| are) )?(?:about )?(\d+) minutes? (?:to|till|until|from|away from|out from) (lunch|dinner|wrap|rolling|picture|picture's up|camera|last looks)$/,
  soon: /^(?:that's )?(?:pictures?(?:'s| is)? up|we(?:'re| are) rolling|rolling|we roll)$/,
  watchDoor: re(ASK, `(?:lock|watch|clear|cover|close|sit on|stand at|get on) (?:the )?(${DOORS})`),
  onDoor: re(`i(?:'m| am) (?:on|at|watching) (?:the )?(${DOORS})`),
  swap: re(ASK, '(?:swap|change|replace)(?: out)? (?:my|the|a) (battery|brick|walkie|radio)'),
  handTo: re(ASK, '(?:get|bring|grab|give|hand|run) (the director|\\S+) (an?|some|the|his|her|their|another|more|something) (.+)'),
  howLong: [re("(?:where are we (?:with|on)|how (?:long|much longer|are we doing)(?: (?:on|with|for|until))|what's the (?:time|status) on) (.+)")],
  withDept: re(`(.+?)${IS} with (${DEPTS})`),
  company: /^we(?:'re| are) (?:all )?moving to (?!set\b|scene\b)(.+)$/,
  tomorrowCall: t => re("(?:tomorrow is|tomorrow's|we have) an? ", t, ' (?:crew )?call(?: time)?'),
  pushWho: re("(?:push(?:ing)? )?(.+?)(?:'s) (call time|call|pickup) (?:is |has been |got |was |just )*(?:pushed )?(?:back |by )*(\\d+) minutes?"),
  push1: re("(?:we(?:'re| are) )?push(?:ing)? (lunch|dinner|wrap|call time|call|rehearsal) (?:back |by |about |another )*(\\d+) minutes?"),
  push2: re('(?:the )?(lunch|dinner|wrap|call time|crew call|call|rehearsal) (?:is |has been |got |was |just |getting |being )*pushed (?:back |by |about |another )*(\\d+) minutes?'),
  lock: re("(?:can (?:i|we|you|someone|somebody) (?:get |have )?(?:a |someone to )?|(?:i |we )?need (?:a |someone to )?)?(?:lock ?(?:up|down|off)(?: at| on| by)?|hold) (?!it\\b|up\\b|for\\b|on\\b|that\\b|the work\\b|the roll\\b|is\\b)(.+)"),
  open1: re(`(?:release|open up|open|unlock) (?:the )?(${DOORS})`),
  open2: re(`(?:the )?(${DOORS})${IS}? (?:open|clear|released)`),
  power1: re(ASK, '(?:get |turn |switch )(?:the )?(.+?) (back on|on|off)(?: (?:in|at|by|on) (.+))?'),
  power2: re(ASK, '(?:kill|turn off|switch off|shut off) (?:the )?(.+)'),
  power3: re(ASK, 'turn on (?:the )?(.+)'),
  powered: re(`(?:the )?(.+?)${IS} (?:back )?(?:on|off)`),
  outOf: re("we(?:'re| are) (?:all |running )?(?:out of|low on) (.+?)(?: (?:at|on|in|by) (.+))?"),
  spin: re(ASK, 'spin (?:that|it)(?: around)?(?: (?:to|on) (.+))?'),
  knock: re(ASK, "knock on (.+?)'s?(?: (?:door|trailer))?"),
  give: re(ASK, `give (.+?) (?:an? |their |her |his )?(\\d+)${min}(?: (?:warning|call|heads up))?`),
  tellTime: re(`(?:tell|let) (.+?) (?:it's |we're )?(?:in )?(\\d+)${min}`),
  letKnow: /^(?:.{0,14} )?let (.+?) know (?:that )?(.+)$/i,
  cover: /^(?:can (?:someone|somebody|anyone|you) )?cover (?:for )?me$/,
  ready: re(`(?:(.+?)${IS} )?ready for (.+?)(?: (?:on|in|at|to) (.+))?`),
  outFrom: re(`(.+?)${IS}? (?:about )?(\\d+) minutes? (?:out|away) (?:from|of) (.+)`),
  done: re(`(.+?)${IS}? (?:all )?(?:done|finished|ready)(?: (?:in|with|from|at) (.+))?`),
  heading: /^(?:heading|going|walking|moving|headed|en route|on the way) (?:over )?(?:to|into) (.+)$/,
  walked: /^(.+?) (?:just |has |have )?(?:walked|stepped|walks|steps) (?:on ?to|in ?to|on|in) (.+)$/,
  invited: /^(.+?)(?: is| are) invited(?: (?:to|on) (.+))?$/,
  freeUp: new RegExp(`^let (?:the )?(${DOORS}) (?:go|through|pass|move)$`),
  turnTo: /^(?:can (?:we|you|someone) )?turn (?:the )?(.+?) (up|down)$|^(?:can (?:we|you|someone) )?turn (up|down) (?:the )?(.+)$/,
  sweep: re(ASK, '(sweep|mop|clean up|clean|move|wipe|check|fix|empty|cover|paint|tape down|print|copy|refill|restock|empty out|charge|set up|break down|open|close) (?:up )?(?:the |that |those )?(.+)'),
  wrapAt: t => re("(?:wrap|lunch|dinner)(?:'s| is) (?:looking like|around|about|roughly) ", t),
  backAt: t => re("(?:(?:we|everyone|everybody|the crew|crew)(?:'re|'s| is| are) )?back (?:from lunch )?(?:in )?at ", t),
  stepping: re(`(.+?)${IS}? (?:now )?(?:stepping|walking) (?:on ?to|in ?to|on) (.+)`),
  moving1: re(`(.+?)${IS} (?:heading|headed|on (?:her|his|their|its) way|walking|going) (?:over )?to (.+)`),
  moving2: re(`(.+?)${IS}? (?:on (?:her|his|their|its|the) way|walking now|walking over|heading over|headed over|en route|on the move|moving|coming|coming in|coming over)`),
  works: re(`(.+?)${IS} (?:still )?in the works`),
  inUntil: re(`(.+?)${IS} (?:still )?in (the works|hair and makeup|hair|makeup|wardrobe),? (?:and )?(?:ready|done|out|finished)`),
  home: [/^(?:send|let) (.+?) (?:go )?home$/, re(`(.+?)${IS} (?:good|clear|free|okay|ok) to (?:go(?: home)?|leave)`), /^(.+?) can (?:go(?: home)?|leave)$/],
  wrapped: /^we(?:'ve| have)? (?:just )?wrapped (.+)$/,
  have: /^(?:i(?:'ve| have) got|i have|i got|we have|we(?:'ve| have) got) (?:the|that|those) (.+)$/,
  got: /^got (?:the|that|those) (.+)$/,
  here: re(`(?:the )?(.+?)${IS} (?:here|in place|set|on set)`),
  dept: re(`(?:can |could )?(${DEPTS}),? (?:please )?(?:bring|get|send|run|fly in) (.+?)(?: (?:to|at|for|on|in) (.+))?`),
  find: [re("where(?:'s| is| are|'re) (.+)"), /^has any(?:one|body) seen (.+)$/, /^(?!(?:i|we|he|she|they|you|\w+)(?:'ve| have|'s|'re)? (?:got |have |has )?eyes on)(?!(?:got|have) eyes on).*\beyes on (.+)$/],
  leaves: re(`(?:the |a )?(.+?)(?: leaves| leaving|${IS} leaving| departs)`),
  event: /^(safety meeting|stunt rehearsal|rehearsal|last looks|company move)(?: (?:at|on|by|in) (.+))?$/,
  times: [
    t => [re("(?:push(?:ing)? |moving |new time on )?(.+?)(?:'s|'),? (call time|call|pickup|fitting)\\b.*?\\b(?:to|at|is|now) (?:now |at |pushed to )?", t), [1, 2, 3]],
    t => [re("(call time|call|pickup|fitting) (?:for|on) (.+?)(?: is|'s)?(?: now| pushed to| moved to| at)? ", t), [2, 1, 3]],
    t => [re('(.+?) (?:has|gets) an? ', t, ' (call time|call|pickup|fitting)'), [1, 3, 2]],
  ],
  lunchBack: t => re("lunch is \\d+ minutes,? (?:we're )?back (?:in )?(?:at )?", t),
};

/** `h` holds the helpers from engine.js that need to know the crew. */
export function everyday(s, raw, { mins, asks, tomorrow, acked, speaker, toWho, last, person, at, pretty, move, thing }) {
  let m, w;
  if (/^let me know\b|\banyone (?:need|want)\b/.test(s)) return [{ op: 'none', no: true }];
  const p = x => 'p:' + x.toLowerCase(), add = o => [{ op: 'add', ...o }];
  const time = (what, extra) => add({ key: 's:' + what, kind: 'time', what, ...extra });
  const first = list => { for (const r of list) if (m = s.match(r)) return m; return null; };

  // "There's a car in the shot." "Shot is clear."
  if (m = s.match(R.inShot)) return add({ key: 'a:shot', kind: 'alert', what: 'shot', thing: m[1] });
  if (m = s.match(R.through) || s.match(R.coming)) return add({ key: 'a:car', kind: 'alert', what: 'car', thing: m[1] });
  if (/^(?:the )?(?:cars?|truck|bus|bike|train|cart|vehicle)(?: is| are|'s)? (?:clear|gone|passed|through)$/.test(s)) return [{ op: 'clear', key: 'a:car' }];
  if (/^(?:shot|frame)(?: is|'s)? clear$/.test(s)) return [{ op: 'clear', key: 'a:shot' }];

  // "Five minutes to lunch." "Picture's up in 2." "We're back in five." "Lunch is pushed 30 minutes."
  if (m = s.match(R.until) || s.match(R.warning)) return time(/roll|pict|cam/.test(m[2]) ? 'rolling' : m[2], { mins: +m[1] });
  if (mins && R.soon.test(s)) return time('rolling', { mins });
  if (mins && /^(?:we(?:'re| are) )?back$/.test(s)) return time('back in', { mins });
  if (m = s.match(R.push1) || s.match(R.push2)) return time(m[1].replace(/^(crew )?call$/, 'call time'), { push: +m[2], more: /\b(?:another|again|more)\b/.test(s) });
  if (/^push|push/.test(s) && (m = s.match(R.pushWho)) && (w = person(m[1]))) { const what = m[2].replace(/^call$/, 'call time'); return add({ key: `s:${what}:${w.toLowerCase()}`, kind: 'time', what, who: w, push: +m[3] }); }
  if (m = s.match(R.tomorrowCall(TIME))) return time('call time', { at: cleanTime(m[1]), tomorrow: /tomorrow/.test(s) || tomorrow });

  // "It's starting to rain." "Rain in 20 minutes."
  if (/^(?:it(?:'s| is) )?(?:starting to |about to )?(?:rain|raining|storm|storming)$/.test(s) || /^(?:we have |there's |heads up )?(?:rain|lightning|thunder)$/.test(s)) return mins ? time('rain', { mins }) : add({ key: 'a:rain', kind: 'alert', what: /lightning|thunder|storm/.test(s) ? 'lightning' : 'rain' });
  // A storm that passed can still throw lightning, so that one waits for somebody to call it clear.
  if (/^(?:the )?lightning(?:'s| is)? (?:all )?(?:clear|cleared)$|^all clear (?:on|for|from) (?:the )?(?:lightning|weather)$/.test(s)) return [{ op: 'clear', key: 'a:rain' }, { op: 'clear', key: 'a:lightning' }];
  if (/^(?:the )?(?:rain|storm)(?: has|'s| is)? (?:stopped|over|passed|clear|gone|done)$|^it stopped raining$/.test(s)) return [{ op: 'clear', key: 'a:rain' }];
  if (m = s.match(R.wrapAt(TIME))) return time(s.match(/^\w+/)[0], { at: cleanTime(m[1]) });
  if (m = s.match(R.lunchBack(TIME)) || s.match(R.backAt(TIME))) return time('back in', { at: cleanTime(m[1]) });

  // "Lock up the hallway." "Hold traffic." "Traffic is clear."
  if ((m = s.match(R.lock)) && !person(m[1])) return add({ key: 'k:' + clean(m[1]), kind: 'lock', what: clean(m[1]) });
  if (m = s.match(R.watchDoor)) return add({ key: 'k:' + clean(m[1]), kind: 'lock', what: clean(m[1]) });
  if (m = s.match(R.onDoor)) return [{ op: 'take', key: 'k:' + clean(m[1]), by: speaker }];
  if (m = s.match(R.freeUp)) return [{ op: 'clear', key: 'k:' + clean(m[1]) }];
  if (m = s.match(R.open1) || s.match(R.open2)) return [{ op: 'clear', key: 'k:' + clean(m[1]) }];

  // "Kill the AC." "Can we get the AC back on?" "AC is off."
  const power = (what, on) => person(what) || /^(it|that|cut)$/.test(what) ? null : add({ key: 'o:' + clean(what), kind: 'power', what: pretty(clean(what)), on });
  if ((m = s.match(R.power1)) && (w = power(m[1], m[2] !== 'off'))) { if (m[3]) w[0].place = clean(m[3]); return w; }
  if ((m = s.match(R.power2)) && (w = power(m[1], false))) return w;
  if ((m = s.match(R.power3)) && (w = power(m[1], true))) return w;
  if (m = s.match(R.powered)) return [{ op: 'clear', key: 'o:' + clean(m[1]) }];

  // "We're out of coffee at crafty."
  if (m = s.match(/^(?:the )?(.+?)(?: is|'s) (?:all )?(?:out of|low on) (.+)$/)) return [thing('more ' + clean(m[2]), { place: at(m[1]) })];
  if (m = s.match(R.outOf)) return [thing('more ' + clean(m[1]), { place: m[2] ? at(m[2]) : 'set' })];

  // "Spin that." "Knock on Nora's trailer." "Give Nora a five minute warning." "Let Nora know we're close." "Cover me."
  if (m = s.match(R.spin)) return add({ key: 'n:spin', kind: 'spin', place: m[1] ? clean(m[1]) : null });
  if ((m = s.match(R.knock)) && (w = person(m[1]))) return add({ key: 'n:knock ' + w.toLowerCase(), kind: 'knock', who: w, mins });
  if ((m = s.match(R.give) || s.match(R.tellTime)) && (w = person(m[1]))) return add({ key: 'n:' + w.toLowerCase(), kind: 'warn', who: w, mins: +m[2] });
  if (m = raw.match(R.letKnow) || s.match(R.letKnow)) { w = person(m[1].toLowerCase()) || clean(m[1].toLowerCase()); return add({ key: 'n:' + w.toLowerCase(), kind: 'tell', what: `${w} ${m[2]}`, by: toWho }); }
  if (R.cover.test(s)) return add({ key: 'v:' + speaker, kind: 'cover', who: speaker });

  // "Can someone swap my battery?" "Get Elias an umbrella." "How long on Nora?" "Elias is with makeup."
  if (m = s.match(R.swap)) return [thing('a fresh ' + m[1].replace(/walkie|radio/, 'radio'), { place: speaker })];
  if ((m = s.match(R.handTo)) && (w = person(m[1]))) { const x = m[3].match(/^(.+?) (?:to|at|on|in) (.+)$/); return [thing(`${m[2]} ${x ? x[1] : m[3]}`.replace(/^(his|her|their) /, `${w}'s `), { place: x ? at(x[2]) : w, who: x ? w : null, mins })]; }
  if (first(R.howLong)) { w = person(m[1]) || clean(m[1]); return add({ key: 'q:' + w.toLowerCase(), kind: 'ask', who: w }); }
  if ((m = s.match(R.withDept)) && (w = person(m[1]))) return [{ op: 'clear', key: p(w), place: m[2] }, { op: 'where', who: w, place: m[2] }];
  if (m = s.match(R.company)) return add({ key: 'c:move', kind: 'company', place: clean(m[1]), mins });
  if ((m = s.match(/^(?:i(?:'m| am) with|got|found|i found|i(?:'ve| have) found) (.+)$/)) && (w = person(m[1]))) return [{ op: 'take', key: p(w), by: speaker }];
  if (m = s.match(/^(?:i )?(?:just )?found (?:the |my |a )?(.+)$/)) return [{ op: 'clear', key: 't:' + clean(m[1]) }, { op: 'clear', key: 'f:' + clean(m[1]) }];
  if ((m = s.match(/^we(?:'re| are) (?:all )?wrapped (?:on|with) (.+)$/)) && (w = person(m[1]))) return [{ op: 'clear', key: p(w) }, { op: 'where', who: w, place: 'wrapped' }];
  if (m = s.match(/^(?:we |i )?need (\d+)(?: more)? minutes? (?:on|for|with) (.+)$/)) { w = person(m[2]) || clean(m[2]); return add({ key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins: +m[1] }); }

  // "Elias is in the works, ready in 15."
  if (mins && (m = s.match(R.inUntil)) && (w = person(m[1]))) { const place = m[2] === 'the works' ? 'hair and makeup' : m[2]; return [{ op: 'clear', key: p(w), place }, { op: 'where', who: w, place }, ...add({ key: 'd:' + w.toLowerCase(), kind: 'delay', who: w, mins })]; }
  // "Can we get a last man on lunch?"
  if (/^(?:can (?:i|we) get|(?:do )?we have|need|who's|who is) (?:a |the )?last man(?: (?:on|for|through|at) lunch)?$/.test(s)) return add({ key: 'f:last man', kind: 'find', what: 'the last person through lunch' });

  // "We're ready for first team." "Nora's two minutes out from hair." "Elias is finished in makeup."
  if ((m = s.match(R.ready)) && (w = person(m[2]))) return [move(w, { place: m[3] ? clean(m[3]) : m[1] && !/^(we|they|i|it|camera|director)$/.test(clean(m[1])) ? clean(m[1]) : 'set', mins })];
  if ((m = s.match(R.outFrom)) && (w = person(m[1]))) return add({ key: 'e:' + w.toLowerCase(), kind: 'eta', who: w, mins: +m[2], place: clean(m[3]) });
  if ((m = s.match(R.done)) && (w = person(m[1]))) return [...(m[2] ? [{ op: 'clear', key: p(w), place: clean(m[2]) }] : []), { op: 'where', who: w, place: m[2] ? clean(m[2]) : null, ready: true }];

  if ((m = s.match(R.walked)) && (w = person(m[1]))) return [{ op: 'clear', key: p(w), near: clean(m[2]) }, { op: 'where', who: w, place: clean(m[2]) }];
  if ((m = s.match(/^(.+?) needs? to (?:be|go|get|head|come)(?: back| over)?(?: (?:to|in|on|at) (.+))?$/)) && (w = person(m[1]))) return [move(w, { place: m[2] ? clean(m[2]) : 'set', mins })];
  if ((m = s.match(R.invited)) && (w = person(m[1]))) return [move(w, { place: m[2] ? clean(m[2]) : 'set', mins })];

  // "Heading to wardrobe." "Nora stepping onto set." "Elias is on his way."
  if ((m = s.match(R.heading)) && last()) return [{ op: 'where', who: last(), place: clean(m[1]), moving: true }];
  if (m = s.match(R.stepping) || s.match(R.moving1) || s.match(R.moving2)) {
    if (w = person(m[1])) return [{ op: 'take', key: p(w), by: speaker }, { op: 'where', who: w, place: m[2] ? clean(m[2]) : null, moving: true }];
    if (!/^(i|we|you)$/.test(m[1])) return [{ op: 'take', key: 't:' + clean(m[1]), by: speaker }];
  }
  if ((m = s.match(R.works)) && (w = person(m[1]))) return [{ op: 'where', who: w, place: 'hair and makeup' }];

  // "Send Nora home." "We wrapped Elias." "Send background to lunch."
  if (first(R.home) && (w = person(m[1]))) return [{ op: 'drop', key: p(w) }, ...add({ key: 'r:' + w.toLowerCase(), kind: 'release', what: w })];
  if ((m = s.match(R.wrapped)) && (w = person(m[1]))) return [{ op: 'clear', key: p(w) }, { op: 'where', who: w, place: 'wrapped' }];

  // "I've got the ladder." "Got the jacket." "Van is here."
  if ((m = s.match(R.have)) && !person(m[1])) return [{ op: 'take', key: 't:' + clean(m[1]), by: speaker }];
  if ((m = s.match(/^(?:i'm )?(?:flying in|bringing|grabbing|getting|fetching|working on|running) (?:the|that|those) (.+?)(?: (?:in|over|now|up))*$/)) && !person(m[1])) return [{ op: 'take', key: 't:' + clean(m[1]), by: speaker }];
  if (m = s.match(R.got)) return [{ op: 'clear', key: 't:' + clean(m[1]) }];
  if ((m = s.match(R.here)) && !person(m[1]) && !/^(we|i|it|that|this|everyone|everybody)$/.test(m[1])) return [{ op: 'clear', key: 't:' + clean(m[1]) }, { op: 'clear', key: 'e:' + clean(m[1]) }];

  if (m = s.match(R.turnTo)) return add({ key: 'j:' + clean(m[1] || m[4]), kind: 'job', what: `turn the ${pretty(clean(m[1] || m[4]))} ${m[2] || m[3]}` });
  if (/^(?:everyone |everybody )?(?:return|turn in|hand in|bring back) (?:your |the |all )?(?:walkies|radios)$/.test(s)) return add({ key: 'j:walkies', kind: 'job', what: 'return your radios' });
  // "Can someone sweep the floor by the pool?"
  if (/^(can|please|we need to|i need to|print|refill|restock|charge|set up|sweep|mop|wipe|tape|clean|empty)\b/.test(s) && (m = s.match(R.sweep)) && !person(m[2]) && !/^(gate|it|that|on|with|in|if)\b/.test(m[2])) return add({ key: 'j:' + clean(m[2]), kind: 'job', what: `${m[1]} ${/^(?:more|some|two|three|four)\b/.test(m[2]) ? '' : 'the '}${pretty(clean(m[2]))}` });

  // "Can props bring the lamp to set?" "Has anyone seen the first AD?" "Shuttle leaves in 10." "Safety meeting at camera in 5."
  if (m = s.match(R.dept)) { w = person(m[2]); const place = m[3] ? at(m[3]) : 'set'; return [w ? move(w, { place, mins, by: m[1] }) : thing(m[2], { place, mins, by: m[1] })]; }
  if (first(R.find) && !person(m[1]) && !/^(you|we|i|they|it|those|these|that)\b/.test(m[1])) return add({ key: 'f:' + clean(m[1]), kind: 'find', what: pretty(m[1].replace(/^(an?|some) /, 'the ')) });
  if (mins && (m = s.match(R.leaves))) return add({ key: 'l:' + clean(m[1]), kind: 'leaves', what: pretty(clean(m[1])), mins });
  if (mins && (m = s.match(R.event))) return time(m[1], { mins, place: m[2] ? clean(m[2]) : null });

  // "Nora's call is 5:30 AM." "Pickup for Nora is 6." "Elias has a 7:15 pickup."
  for (const make of R.times) {
    const [r, [who, what, when]] = make(TIME);
    if ((m = s.match(r)) && (w = person(m[who]))) {
      const kind = m[what].replace(/^call$/, 'call time');
      return add({ key: `s:${kind}:${w.toLowerCase()}`, kind: 'time', what: kind, who: w, at: cleanTime(m[when]), moved: /push|mov|now|new|bump/.test(s), tomorrow, quiet: acked });
    }
  }
  return null;
}
