// Small pieces that more than one file needs.
export const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30 };
export const NUMS = Object.keys(NUM).join('|');
export const IS = "(?: is| are|'s|'re)";
export const TIME = '(\\d{1,2}(?::\\d{2})?\\s*(?:am|pm|a\\.m\\.|p\\.m\\.)?)';

/** Build a rule that has to match the whole call. */
export const re = (...parts) => new RegExp(`^${parts.join('')}$`);
/** How a name is matched: "A.J." and "aj" are the same person. */
export const nameKey = n => n.replace(/[’‘]/g, "'").replace(/\./g, '').replace(/\s+/g, ' ').trim().toLowerCase();
/** How a name is shown: the way it was typed, with a capital if it had none. */
export const showName = n => { const t = n.trim(); return t && t === t.toLowerCase() ? t[0].toUpperCase() + t.slice(1) : t; };
/** Make a name safe to use inside a rule. */
export const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const clean = s => s.replace(/^(the|that|this|those|these|an?|some|her|his|their|my)\s+/, '').replace(/\b(please|real quick|right now|asap|over|now)\b/g, '').replace(/\s+/g, ' ').replace(/[,.!?\s]+$/, '').trim();
export const cleanTime = t => t.replace(/\./g, '').replace(/\s+/g, ' ').trim().toUpperCase().replace(/(\d)([AP]M)$/, '$1 $2');

// ---- Emergencies. More than one can come in a single call, mixed in with a slate or a job ----
/** Words that come before a place. The longer ones go first. */
export const BY = '(?:in front of|across from|next to|on top of|outside|beside|behind|between|inside|above|under|near|over|by|at|on|in|to)';
const VEHICLE = '(?:car|truck|van|cart|bus|bike|motorcycle|forklift|vehicle|trailer|suv|gator)', RIGGING = '(?:light|lamp|stand|flag|frame|ladder|wall|speaker|rig|pipe|sandbag|tree branch|truss)';
/** Gear that shouldn't be smoking. A person smoking outside is fine. */
export const GEAR = `(?:genny|generator|light|lamp|cable|stinger|cord|dimmer|distro|outlet|ballast|monitor|engine|batter(?:y|ie)|charger|amp|speaker|projector|heater|rig|plug|camera|laptop|walkie|ambulance|${VEHICLE.slice(3, -1)}|(?:old|other|new|spare|first|second) one)s?`;
/** Somebody is hurt. */
export const HURT = `(?:bleeding|unconscious|passed out|fainted|collapsed|seizure|(?:not|isn't|stopped) breathing|(?:can't|cannot) breathe|choking|chest pain|trouble breathing|having a heart attack|went down hard|just fell|fell (?:off|down|from)|allergic reaction|electrocuted|electric(?:al)? shock|(?:got|getting|been|was) shocked|(?:hit|struck|run over|knocked down|clipped) by (?:an?|the|that|one of the) (?:\\w+ ){0,2}${VEHICLE}|(?:hit|struck) by (?:an?|the|that) (?:\\w+ )?${RIGGING}|(?<=\\b${RIGGING}s? (?:just )?)fell on (?=(?:somebody|someone|him|her|them|me)\\b))`;
/** "Man down here at the ramp." Not "we need a man down there." */
export const DOWN = "^(?:(?:we have|we've got|we got|there's|there is|another|one|an?) )*(?:man|woman|person|performer|crew member|stunt ?man|stunt ?woman|stunt (?:performer|double|driver|guy))(?:'s| is)? down(?: here)?(?=$|,| (?!there\\b|here\\b|to\\b|the\\b))";
/** "A van hit a PA." "A light fell on Nora." */
export const STRUCK = `\\b(?:${VEHICLE} (?:just )?(?:hit|struck|ran over|ran into|clipped)|${RIGGING}s? (?:just )?(?:fell|landed) on) (?:an? |the |our |one of (?:the|our) )?`;
export const PEOPLE = '(?:pa|extra|grip|actor|actress|somebody|someone|him|her|them|electrician|driver|performer|stunt \\w+|crew member|pedestrian|kid)\\b';
const trouble = new RegExp(`\\b${HURT}|${DOWN}|\\bdown and (?:is )?not moving\\b|${STRUCK}(?:${PEOPLE}|\\p{Lu}\\p{L}+)|\\b(?:on fire|in flames|burning|(?:caught|catching) (?:on )?fire)\\b|\\b(?:something|it|${GEAR}(?: (?:in|at|on|by|near) [^,]+?)?)(?:'s| is| are)?(?: still| now)? (?:smoking|smoldering)\\b`, 'iu');
const incident = /^(?:(?:there's|there is|we have|we've got|i (?:can )?(?:see|smell)) )?(?:an? |some )?(?:fire(?! (?:drill|marshal|exit|truck|safety|extinguisher|department))|smoke(?! machine)|flames|medic|paramedic|ambulance|call (?:911|an ambulance|the fire department))\b|^(?:[\p{L}'’-]+ ){1,6}(?:a medic|an ambulance)\b/iu;
/** Splits a call so every emergency, and everything said around it, is read by itself. */
export function incidents(text) {
  // Pretend trouble: "the bleeding makeup", "the passed out scene", "choking on my lines". A stunt double or a makeup artist can really be hurt.
  text = text.replace(/\b(?:bleeding|unconscious|passed out|fainted|collapsed|seizure|choking|allergic reaction|electrocuted|on fire|burning) (?=(?:makeup (?=needs?|looks?|is|has|for|on|test)|(?:scene|shot|gag|effect|sequence|prosthetic)\b))/gi, '').replace(/\bchoking on (?=(?:\w+ )?(?:lines?|words?|script|dialogue|monologue)\b)/gi, 'on ');
  const out = []; let hot = false;
  for (const [i, s] of text.split(/(,\s+(?:(?:and|but|also|so) )?|\s+(?:and|but|also|because) )/i).entries()) {
    if (i % 2) { out.push(s); continue; }
    const bad = trouble.test(s);
    if (!i) { out.push(s); hot = bad; continue; }
    const join = out.pop();
    if ((bad || incident.test(s)) && !(/^(?:fire|smoke)$/i.test(out.at(-1)) && /^(?:fire|smoke)\b/i.test(s))) { out.push(s); hot = bad; continue; }
    if (!hot) { out[out.length - 1] += join + s; continue; }
    // "Man down, stage seven." "He's having chest pain, he's here on set." That's where it is, so keep it together.
    const where = s.match(new RegExp(`^(?:(?:he|she|they|it)(?:'s| is|'re| are) )?(?:(?:right|over|back|up|out) )*(?:here )?(${BY} .+)$`, 'i'));
    if (where) out[out.length - 1] = out.at(-1).replace(/[.!]+$/, '') + ' ' + where[1];
    else if (/^(?:stage \S+|base camp|set)[.!]*$/i.test(s)) out[out.length - 1] += ' at ' + s;
    else { out.push(s); hot = false; }
  }
  return out;
}
// Trouble at home. It isn't a call, and it's nobody's business. Anything that could be happening here still goes up.
export const KIN = "mom|mum|mother|dad|father|parents?|wife|husband|partner|girlfriend|boyfriend|fianc[eé]e?|brother|sister|son|daughter|kid|uncle|aunt|cousin|friend|roommate|neighbor|grand\\w+|dog|cat";
const FAMILY = new RegExp(`(?:^|(?<=[,.;!?] )|(?<=\\band ))(?:my|his|her|their|your) (?:\\w+ )?(?:${KIN})\\b[^,.;!?]*\\b(?:${HURT}|fell|broke|feeling|hurt|sick|injured|throwing up)(?!\\w)[^,.;!?]*(?:, (?:and )?(?:he|she|they)\\b[^,.;!?]*)*[,.;!?]*\\s*`, 'gi');
export const notHome = text => text.replace(FAMILY, x => {
  if (/\b(?:here|on set|base camp)\b/i.test(x)) return x;
  if (/\b(?:at home|back home|hospital|on the phone|last night|this morning|yesterday)\b/i.test(x)) return '';
  return /\b(?:right now|choking|breath\w*|unconscious|bleeding|collapsed|passed out|fainted|electrocuted|allergic reaction|hit by)\b/i.test(x) || new RegExp(`\\b${BY} \\w+`, 'i').test(x) || /\b(?:medic|ambulance|911|help)\b/i.test(text) ? x : '';
});
