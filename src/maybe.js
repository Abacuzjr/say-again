// When no rule fits, this looks for who, where, when and what's happening, and makes one careful guess.
// A guess is only ever shown as "Maybe". It never changes the board.

const DEPT = ['hair and makeup', 'hair', 'makeup', 'wardrobe', 'sound', 'props', 'the works'];
const PLACE = ['set', 'camera', 'base camp', 'video village', 'crafty', 'catering', 'holding', 'trailer', 'lobby', 'hotel', 'pool', 'van', 'truck', 'stage', 'parking lot', ...DEPT];
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30 };

// Order matters: the first one that matches wins.
const HAPPENING = [
  ['notyet', /\b(?:not (?:ready|done|yet|quite)|isn't ready|aren't ready|hold(?:ing)? (?:on|off)|wait(?:ing)? on|still (?:in|working|getting))\b/],
  ['ask', /\b(?:where|who has|who's got|who's with|eyes on|seen|find|lost|missing|location|anyone with|anybody with)\b/],
  ['problem', /\b(?:sick|hurt|upset|crying|not feeling|cold|freezing|hot|tired|lost|stuck)\b/],
  ['late', /\b(?:late|behind|delayed|running over)\b/],
  ['home', /\b(?:home|wrapped|wrap|for the day|sign(?:ed|ing)? out|release|released|cut loose)\b/],
  ['wants', /\b(?:want|wants|asking|asked|would like|hungry|thirsty|needs (?:a|an|some|the|his|her))\b/],
  ['here', /\b(?:here|landed|arrived|made it|back in|back at|just got|just walked|at the)\b/],
  ['moving', /\b(?:heading|headed|walking|on (?:her|his|their|the) way|coming|left|leaving|moving|driving|en route|going)\b/],
  ['done', /\b(?:done|finished|finishing|ready|through|good|set|complete|out of)\b/],
  ['need', /\b(?:need|needs|needing|send|bring|get|take|walk|invite|call|ready for|come|up next|first up|grab|bump|move)\b/],
];

export function guess(text, people, crew = []) {
  const s = ` ${text.toLowerCase().replace(/[’‘]/g, "'").replace(/'s\b/g, ' is').replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ')} `;
  const has = list => list.map(x => [x, s.indexOf(` ${x.toLowerCase()} `)]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1] || b[0].length - a[0].length);
  const who = has(['first team', 'second team', 'background', ...people]).filter(([x]) => !crew.includes(x) || people.length === crew.length)[0]?.[0] ?? has(crew)[0]?.[0];
  if (!who) return null;
  const spots = has(PLACE).map(x => x[0]), dept = spots.find(p => DEPT.includes(p)), to = s.match(/ (?:to|into|for) (?:the |her |his |their )?(set|camera|base camp|video village|crafty|catering|holding|trailer|lobby|hotel|pool|van|truck|stage|hair and makeup|hair|makeup|wardrobe) /)?.[1];
  const n = s.match(new RegExp(` (\\d+|${Object.keys(NUM).join('|')})(?: more)?(?: minutes?| mins?)? `)), mins = n ? NUM[n[1]] || +n[1] : null;
  const what = HAPPENING.find(([, r]) => r.test(s.replace(` ${who.toLowerCase()} `, ' _ ')))?.[0];
  // "Nora doesn't want to come out" isn't "Nora wants something".
  if (/ (?:doesn't|don't|won't|isn't|can't|hasn't|haven't|not|never|no) /.test(s) && !['notyet', 'ask'].includes(what)) return null;
  if (!what) return mins && / minutes? | mins? /.test(s) ? { who, what: 'time', mins } : null;
  return { who, what, place: to || (what === 'done' || what === 'notyet' ? dept : spots[0]) || null, mins };
}
