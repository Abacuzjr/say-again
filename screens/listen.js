// Listens through this computer's microphone, so a walkie can sit next to it.
// Chrome turns the sound into words on the computer itself. If it can't do that here, we don't listen at all.
const Ear = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition, HERE = { langs: ['en-US'], processLocally: true };
const WORDS = ['first team', 'second team', 'base camp', 'bogey', 'stinger', 'apple box', 'sandbag', 'C-stand', 'rolling', 'lock it up', 'check the gate', 'crafty', 'flying in', 'landed', 'last looks', 'video village', '10-1', 'genny', 'honeywagon'];
const PROBLEM = { 'service-not-allowed': 'Chrome blocked speech recognition. Check permissions and try again.', 'not-allowed': 'Chrome needs your OK to use the microphone. Then press Listen again.', 'audio-capture': 'No microphone found.', 'language-not-supported': 'Chrome isn\'t ready to listen yet. Wait a minute and press Listen again.' };

/** Puts right what gets misheard over a walkie: words that sound like set talk, and names that are nearly somebody's. */
export function mend(text, names = []) {
  const known = new Set(names.flatMap(n => n.toLowerCase().split(/\s+/)));
  let t = text.trim().replace(/\b([ap])\.m\.(?= tomorrow| today|,| on\b)/gi, (_, p) => `${p.toUpperCase()}M`).replace(/\b(?:boogie|bogie|bogy|boogy|bogeyman)\b/gi, 'bogey').replace(/^coffee\b(?=[,.!]|\s+(?:that|first|flying|landed))/i, 'Copy').replace(/\blanded a (base camp|set|hair|wardrobe)\b/gi, 'landed at $1').replace(/\bmartinis\b/gi, 'martini').replace(/\bse[ea] stand/gi, 'C-stand')
    // Times come through as "1.30", and one word as another that sounds like it.
    .replace(/\b(\d{1,2})\. ?([0-5]\d)\b/g, '$1:$2').replace(/\bfirst position is\b/gi, 'first positions').replace(/\b(first|second) teams (?=on|is|in|at|moving|walking|travel)/gi, '$1 team is ').replace(/\b(got|get|gets|landed|back) to that\b(?=[.!]*$)/gi, '$1 to set')
    .replace(/^(?:here|harry'?s?|heron|her) needs\b/i, phrase => known.has('harry') && /^harry/i.test(phrase) ? phrase : 'Hair needs').replace(/\b(on|from|in) here for\b/gi, '$1 hair for').replace(/\b(bogey (?:by|at|near) the) game\b/gi, '$1 gate');
  // Small words it swaps: "Do we get a sandbag", "a PA of crafty", "Nora's, about two minutes out", "Elias pickup is 6:15", "at 105".
  t = t.replace(/^do we get (?!a lunch break\b)(?=an? |the |some |lunch|two|three|\d)/i, 'Can we get ').replace(/\bhoney wagon/gi, 'honeywagon').replace(/^last (?:mina|men) (?=is |at |on |through)/i, 'Last man ').replace(/\b(pas?) of (?=crafty|base camp|set|hair|wardrobe|holding)/gi, '$1 at ')
    .replace(/^(\p{Lu}\p{L}+'s),/u, '$1').replace(/^goal (?=(?:is|got|has been) (?:pushed|moved|bumped))/i, 'Call ').replace(/(\b(?:lunch|dinner|call|wrap|back|pick ?up|last man|first shot|rehearsal)\b(?:(?!\b(?:fire|smoke|medic|ambulance)\b)[^,!?;])* (?:at|to|is)) (1[0-2]|[1-9])([0-5]\d)\b(?=, |[.,?!]*$)/gi, '$1 $2:$3');
  const whose = names.find(n => t.startsWith(`${n} `)); if (whose) t = whose + t.slice(whose.length).replace(/^ (?=(?:pick ?up|call(?: time)?) (?:is|tomorrow|today|at)\b)/i, "'s ");
  if (/^(?:ruling|rowling|lulling|roll in|rollin'?)[.!]*$/i.test(t)) t = 'Rolling';
  // "Norah" is Nora. Only for words written like a name, and only when one person fits.
  return t.replace(/\b\p{Lu}\p{L}{3,}/gu, w => { if (/^(?:medic|medical|fire|smoke|flames|ambulance|paramedic|lightning|choking|bleeding|collapsed|unconscious)$/i.test(w) || known.has(w.toLowerCase())) return w; const near = names.filter(n => !/\s/.test(n) && n.length > 3 && apart(n.toLowerCase(), w.toLowerCase()) === 1); return near.length === 1 ? near[0] : w; });
}
/** People answer each other so fast that calls run together. Takes them apart again. */
export const calls = (text, names) => mend(text, names)
  .replace(/(?<!\b(?:you|a|the|of|they|anyone|anybody|not|didn't|hard|extra|new|this)) +(?=(?:copy|roger)\b(?! of))/gi, '. ').replace(/\b((?:copy|roger) that) +(?=\w)/gi, '$1. ')
  .replace(/(?<!\b(?:line|said|says|saying|rehearsing)) +(?=cut,? (?:moving on|going again|check the gate|back to one)\b|lock it up\b|that's a wrap\b)/gi, '. ').replace(/\b(rolling)(?:[,.! ]+rolling)+\b/gi, '$1')
  .replace(/([.!?,])\.(?= )/g, '$1')
  .replace(/[.!]\s+(?=(?:can|could) (?:you|someone|somebody|anyone) (?:please )?confirm\b)/gi, ', ')
  .split(/(?<=[.!?])\s+/)
  .flatMap(s => /\b(?:fire|smoke|medic|ambulance|911|bleeding|collapsed|breathing|choking)\b/i.test(s)
    ? s.split(/(?:,\s+|,? (?:and|also) )(?=(?:bring|send|get|grab|run|need) (?!help\b)(?!.*\b(?:medic|ambulance)\b))/i) : [s])
  .map(s => s.replace(/^[a-z]/, c => c.toUpperCase())).filter(s => /\w/.test(s));

// Don't store unrelated room talk alongside a call. Keep context when
// removing it would change the interpretation (a slate, correction or address).
export function callText(text, preview) {
  if (!text.includes(', ')) return text;
  const meaning = r => JSON.stringify([r.strips, r.set, r.people, r.corrected]);
  const full = preview(text);
  if (!(full.corrected || full.strips.length || full.set || full.people.length)) return text;
  const parts = text.split(/,\s+/);
  const kept = parts.filter(part => {
    const r = preview(part);
    return r.corrected || r.strips.length || r.set || r.people.length;
  }).join(', ');
  if (kept && kept !== text && meaning(preview(kept)) === meaning(full)) return kept;
  return text;
}
// Places and things you'd expect on a set. Anything else in a heard call is probably a mishearing.
const PLACE = /\b(?:sets?|stage|hair|makeup|wardrobe|props|sound|camera|base camp|trailers?|holding|crafty|catering|lunch|village|monitors?|trucks?|vans?|cars?|bus|office|hotel|motel|lobby|pool|gate|lot|parking|stairs?|stairwell|dolly|doors?|rooms?|house|kitchen|bathroom|honeywagon|medic|street|alley|hallway|roof|porch|yard|garage|tent|school|first position|home|director|stand|location|elevator|couch|bar|desk|window)\b/i;
const THING = /\b(?:some(?:one|body)|people|hands|waters?|boom poles?|hangers?|newspapers?|stretchers?|lunch|coffee|tea|food|snacks?|ice|cups?|ladders?|sandbags?|apple box(?:es)?|c-stands?|stands?|stingers?|cords?|lights?|flags?|silks?|frames?|gels?|tape|carts?|dolly|tracks?|fans?|heaters?|umbrellas?|ponchos?|chairs?|tables?|tents?|cones?|mops?|towels?|blankets?|batter(?:y|ies)|walkies?|radios?|headsets?|mics?|lavs?|keys?|phones?|sides|scripts?|call sheets?|slates?|cards?|lens(?:es)?|jackets?|coats?|robes?|shirts?|shoes|dress(?:es)?|hats?|glasses|bags?|guns?|knife|money|car|van|ride|pas?|stand-in|second team|background|extras?|director|medic|grips?|electrics?|locations?|sheets?|paper|pens?|sharpies?|gloves|goggles|earplugs|sunscreen|trash|ladder|plates?|bottles?|flowers|wig|kit|brush)\b/i;
/** Whether what a call changed makes sense on a set. `who` is everyone's name. */
export function likely(r, names) {
  // An emergency goes up no matter what else was in the call.
  if (r.strips.some(s => s.kind === 'alert' && /^(?:Medic|Fire|Smoke)\b/.test(s.say) && s.status !== 'done')) return true;
  const name = new RegExp(`\\b(?:${names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') || 'x^'})\\b`, 'i'), ok = p => PLACE.test(p) || name.test(p);
  return r.strips.every(s => { if (!/^(?:new|changed)$/.test(s.status) || !/^(?:move|find|item)$/.test(s.kind)) return true; const to = s.say.match(/ to (?:the )?([^,]+)$/)?.[1]; const what = s.say.match(/^Bring (.+?)(?: to |$)/)?.[1];
    return s.kind === 'item' ? (!what || THING.test(what)) && (!to || to === 'Someone' || ok(to)) : s.kind === 'find' ? THING.test(s.say) || ok(s.say) || /first team/.test(s.say) : !to || ok(to); }) && r.people.every(p => !p.where || ok(p.where) || !/^(?:the|a) |^on the way to /.test(p.where));
}
// How many letters you'd have to change, up to two.
function apart(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const rest = (x, y) => a.slice(i + x) === b.slice(i + y); return a === b ? 0 : rest(1, 1) || rest(1, 0) || rest(0, 1) ? 1 : 2;
}

let ear = null, mic = null, turn = 0, release;
// Web Locks are shared by windows of this file. Closing a tab releases its lock.
async function claim(mine) {
  if (!navigator.locks) return true;
  return new Promise((resolve, reject) => {
    navigator.locks.request('say-again-microphone', { ifAvailable: true }, lock => {
      if (!lock || turn !== mine) return resolve(false);
      return new Promise(done => { release = done; resolve(true); });
    }).catch(reject);
  });
}
export const listening = () => !!ear;
export function stop() { const e = ear; ear = null; turn++; release?.(); release = null; if (e) { e.onend = null; e.abort(); } mic?.getTracks().forEach(t => t.stop()); mic = null; }

/** Starts listening. `heard` gets each call, and `tell` gets what to show meanwhile. */
export async function start({ names, heard, tell }) {
  const fail = why => { stop(); tell(why, true); };
  // Until the microphone opens, `ear` just holds the place, so a second press means stop.
  stop(); const mine = turn; ear = { abort() {} };
  if (!Ear?.available || !navigator.mediaDevices) return fail('This browser can\'t listen by itself. Use the newest Chrome on a computer, or type the calls.');
  try {
    const owner = await claim(mine);
    if (mine !== turn) return;
    if (!owner) return fail('Another window is listening. Stop it there first.');
    let ready = await Ear.available(HERE); if (mine !== turn) return; if (ready === 'unavailable') return fail('Chrome can\'t listen on this computer. You can still type the calls.');
    if (ready !== 'available') { tell('Getting ready. This happens once and needs internet, about 60 MB.'); const got = await Ear.install(HERE); if (mine !== turn) return; if (!got) return fail('The download didn\'t work. Check your internet and press Listen again.'); }
    // Chrome cleans up sound for video calls, which can wipe out a walkie.
    const m = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    if (mine !== turn) return m.getTracks().forEach(t => t.stop()); mic = m;
  } catch (e) { return mine === turn && fail(PROBLEM[{ NotAllowedError: 'not-allowed', NotFoundError: 'audio-capture' }[e.name]] || 'Something went wrong. Press Listen to try again.'); }
  const track = mic.getAudioTracks()[0];
  if (!track) return fail('No microphone found.');
  let e, hints = true, recent = [];
  try {
    e = ear = new Ear();
    Object.assign(e, { lang: 'en-US', continuous: true, interimResults: true, processLocally: true, unspokenPunctuation: true });
    if (e.processLocally !== true) return fail('Local listening is unavailable.');
  } catch { return fail('Chrome could not start local listening.'); }
  const hint = () => { try { e.phrases = hints ? [...names(), ...WORDS].map(w => new SpeechRecognitionPhrase(w, 2)) : []; } catch { hints = false; } };
  const go = () => { hint(); const now = Date.now(); recent = recent.filter(t => now - t < 15000);
    if (recent.length >= 6) return fail('Chrome keeps stopping. Press Listen to try again.');
    recent.push(now);
    try { e.start(track); if (ear === e) tell('Listening'); } catch { fail('Something went wrong. Press Listen to try again.'); } };
  e.onresult = ev => { if (ear !== e) return; for (let i = ev.resultIndex; i < ev.results.length; i++) { const r = ev.results[i], text = r[0].transcript.trim(); if (!text) { tell('Listening'); continue; } if (r.isFinal) { calls(text, names()).forEach(heard); if (ear === e) tell('Listening'); } else tell(`Listening: ${text}`); } };
  e.onerror = ev => { if (ear !== e) return; if (ev.error === 'phrases-not-supported') hints = false; else if (PROBLEM[ev.error]) fail(PROBLEM[ev.error]); };
  // Chrome stops after a quiet spell, so start again. If it keeps stopping right away, give up.
  e.onend = () => { if (ear !== e) return; tell('Restarting listener…'); setTimeout(() => ear === e && go(), 150); };
  track.onended = () => ear === e && fail('The microphone went away. Press Listen to try again.');
  go();
}
