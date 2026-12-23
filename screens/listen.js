// Listens through this computer's microphone, so a walkie can sit next to it.
// Chrome turns the sound into words on the computer itself. If it can't do that here, we don't listen at all.
const Ear = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition, HERE = { langs: ['en-US'], processLocally: true };
const WORDS = ['first team', 'second team', 'base camp', 'bogey', 'martini', 'Abby Singer', 'stinger', 'apple box', 'sandbag', 'C-stand', 'rolling', 'lock it up', 'check the gate', 'crafty', 'flying in', 'landed', 'last looks', 'video village', '10-1'];
const PROBLEM = { 'not-allowed': 'Chrome needs your OK to use the microphone. Then press Listen again.', 'audio-capture': 'No microphone found.', 'language-not-supported': 'Chrome isn\'t ready to listen yet. Wait a minute and press Listen again.' };

/** Puts right what gets misheard over a walkie: words that sound like set talk, and names that are nearly somebody's. */
export function mend(text, names = []) {
  let t = text.trim().replace(/\b(?:boogie|bogie|bogy|boogy|bogeyman)\b/gi, 'bogey').replace(/^coffee\b(?=[,.!]|\s+(?:that|first|flying|landed))/i, 'Copy').replace(/\blanded a (base camp|set|hair|wardrobe)\b/gi, 'landed at $1').replace(/\bmartinis\b/gi, 'martini').replace(/\bsee stand/gi, 'C-stand');
  if (/^(?:ruling|rowling|lulling|roll in|rollin'?)[.!]*$/i.test(t)) t = 'Rolling';
  const known = new Set(names.flatMap(n => n.toLowerCase().split(/\s+/)));
  // "Norah" is Nora. Only for words written like a name, and only when one person fits.
  return t.replace(/\b\p{Lu}\p{L}{3,}/gu, w => { if (known.has(w.toLowerCase())) return w; const near = names.filter(n => !/\s/.test(n) && n.length > 3 && apart(n.toLowerCase(), w.toLowerCase()) === 1); return near.length === 1 ? near[0] : w; });
}
// How many letters you'd have to change, up to two.
function apart(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const rest = (x, y) => a.slice(i + x) === b.slice(i + y); return a === b ? 0 : rest(1, 1) || rest(1, 0) || rest(0, 1) ? 1 : 2;
}

let ear = null, mic = null;
export const listening = () => !!ear;
export function stop() { const e = ear; ear = null; if (e) { e.onend = null; e.abort(); } mic?.getTracks().forEach(t => t.stop()); mic = null; }

/** Starts listening. `heard` gets each call, and `tell` gets what to show meanwhile. */
export async function start({ names, heard, tell }) {
  const fail = why => { stop(); tell(why, true); };
  if (!Ear?.available || !navigator.mediaDevices) return fail('This browser can\'t listen by itself. Use the newest Chrome on a computer, or type the calls.');
  try {
    let ready = await Ear.available(HERE); if (ready === 'unavailable') return fail('Chrome can\'t listen on this computer. You can still type the calls.');
    if (ready !== 'available') { tell('Getting ready. This happens once and needs internet, about 60 MB.'); if (!await Ear.install(HERE)) return fail('The download didn\'t work. Check your internet and press Listen again.'); }
    // Chrome cleans up sound for video calls, which can wipe out a walkie.
    mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
  } catch (e) { return fail(PROBLEM[{ NotAllowedError: 'not-allowed', NotFoundError: 'audio-capture' }[e.name]] || 'Something went wrong. Press Listen to try again.'); }
  const track = mic.getAudioTracks()[0], e = ear = new Ear(); let since = 0, quick = 0, hints = true;
  Object.assign(e, { lang: 'en-US', continuous: true, interimResults: true, processLocally: true });
  const hint = () => { try { e.phrases = hints ? [...names(), ...WORDS].map(w => new SpeechRecognitionPhrase(w, 4)) : []; } catch { hints = false; } };
  const go = () => { hint(); since = Date.now(); try { e.start(track); } catch { fail('Something went wrong. Press Listen to try again.'); } };
  e.onresult = ev => { for (let i = ev.resultIndex; i < ev.results.length; i++) { const r = ev.results[i], text = r[0].transcript.trim(); if (!text) continue; if (r.isFinal) { heard(mend(text, names())); tell('Listening'); } else tell(`Listening: ${text}`); } };
  e.onerror = ev => { if (ev.error === 'phrases-not-supported') hints = false; else if (PROBLEM[ev.error]) fail(PROBLEM[ev.error]); };
  // Chrome stops after a quiet spell, so start again. If it keeps stopping right away, give up.
  e.onend = () => { if (ear !== e) return; quick = Date.now() - since < 1000 ? quick + 1 : 0; if (quick > 5) return fail('Chrome keeps stopping. Press Listen to try again.'); setTimeout(() => ear === e && go(), 150); };
  track.onended = () => ear === e && fail('The microphone went away. Press Listen to try again.');
  go(); tell('Listening');
}
