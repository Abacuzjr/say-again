import { createBoard, DEPTS } from './engine.js';
import { LANGS } from './words.js';
import { DAY, CREW, WARMUP } from './day.js';

const $ = id => document.getElementById(id);
const save = (k, v) => { try { localStorage.setItem('sayagain:' + k, v); } catch {} };
const load = k => { try { return localStorage.getItem('sayagain:' + k); } catch { return null; } };
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

let lang = LANGS[load('lang')] ? load('lang') : 'en';
let dept = 'all', demo = true, board, step = 0, now = '', playing = false, timer = 0, awayAt = null, seen = new Set(), listening = null;
let myNames = (load('names') || 'Nora, Elias, Dev, Mina').split(',').map(s => s.trim()).filter(Boolean);
const L = () => LANGS[lang], T = k => L().ui[k];
const realTime = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/ [AP]M/, '');
const addMin = (t, n) => { let [h, m] = t.split(':').map(Number); m += n; h += Math.floor(m / 60); return `${((h - 1) % 12) + 1}:${String(m % 60).padStart(2, '0')}`; };

function start(useDemo) {
  stop(); stopMic(); demo = useDemo; awayAt = null; $('missed').hidden = true; $('note').textContent = '';
  board = demo ? createBoard(Object.keys(CREW), ['Nora', 'Elias']) : createBoard(myNames);
  step = 0; seen = new Set();
  if (demo) while (step < WARMUP) call(DAY[step++], true);
  now = demo ? DAY[step - 1].at : realTime();
  board.open.forEach(i => seen.add(i.id));
  render();
}
function call(c, silent) { now = c.at; const r = board.hear(c.text, c.speaker, c.at); if (!silent) render(); return r; }

/* Playing the day */
function stop() { playing = false; clearTimeout(timer); Radio.quiet(); }
async function playNext() {
  if (!playing || step >= DAY.length) { stop(); render(); return; }
  const c = DAY[step++]; call(c); $('lcd').classList.add('live');
  await Radio.speak(c); $('lcd').classList.remove('live');
  if (playing) timer = setTimeout(playNext, 900);
}

/* Sound: the browser's own voices between two radio clicks */
const Radio = {
  ac: null, turn: 0,
  click(len = .09, vol = .05) {
    if (!$('sound').checked) return;
    try {
      const ac = this.ac ||= new AudioContext(); ac.resume();
      const buf = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1900; g.gain.value = vol; s.connect(f).connect(g).connect(ac.destination); s.start();
    } catch {}
  },
  quiet() { this.turn++; try { speechSynthesis.cancel(); } catch {} $('lcd').classList.remove('live'); },
  speak(c) {
    const turn = ++this.turn, read = 1100 + c.text.length * 55;
    this.click();
    return new Promise(res => {
      let over = false; const end = () => { if (over) return; over = true; if (turn === this.turn) this.click(.16, .06); res(); };
      const voices = window.speechSynthesis ? speechSynthesis.getVoices().filter(v => v.lang.startsWith('en')) : [];
      if (!$('sound').checked || !voices.length) return setTimeout(end, read);
      const n = Object.keys(CREW).indexOf(c.speaker), u = new SpeechSynthesisUtterance(c.text.replace('10-1', 'ten one'));
      u.voice = voices[n % voices.length]; u.pitch = .75 + (n % 4) * .18; u.rate = 1.12; u.onend = u.onerror = end;
      speechSynthesis.speak(u); setTimeout(end, read + 5000);
    });
  },
};

/* Your own calls, typed or spoken */
function mine(text) {
  text = text.trim(); if (!text) return;
  stop(); const { changed } = call({ at: demo ? now : realTime(), speaker: 'You', text });
  $('note').textContent = changed ? '' : T('nothing'); 
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function mic(keep) {
  if (!SR) { $('note').textContent = T('noMic'); return; }
  if (listening) return;
  stop(); const r = new SR(); r.lang = 'en-US'; r.continuous = true; r.interimResults = true;
  listening = { r, keep, heard: '' };
  r.onresult = e => {
    let live = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) { if (keep) mine(t); else listening && (listening.heard += ' ' + t); } else live += t;
    }
    if (live) { $('lcdWho').textContent = T('listening'); $('lcdText').textContent = live; }
    if (listening) listening.live = live;
  };
  r.onerror = e => { if (e.error !== 'aborted' && e.error !== 'no-speech') { if (listening) listening.keep = false; $('note').textContent = T('micFail'); } };
  r.onend = () => {
    const l = listening; if (!l) return;
    if (l.keep) { try { r.start(); return; } catch {} }
    listening = null; const said = (l.heard + ' ' + (l.live || '')).trim(); render(); if (said && !keep) mine(said);
  };
  try { r.start(); } catch { listening = null; $('note').textContent = T('micFail'); }
  render();
}
function stopMic() { if (listening) { listening.keep = false; try { listening.r.stop(); } catch { listening = null; } } }

/* Drawing */
const metaOf = i => {
  const p = [];
  if (i.kind === 'move' || i.kind === 'item' || i.kind === 'tell') p.push(i.by ? `${i.by} ${T('onit')}` : T('nobodyOn'));
  return p;
};
function stripFor(i) {
  const li = el('li', 'strip ' + i.kind); li.dataset.id = i.id;
  if (!seen.has(i.id)) { li.classList.add('new'); seen.add(i.id); }
  li.append(el('time', '', i.t));
  const body = el('div', 'body'); body.append(el('p', 'what', L().item(i)));
  const meta = el('p', 'meta');
  if (i.mins && !['delay', 'time', 'eta'].includes(i.kind)) { meta.append(el('span', 'due', `${T('by')[0].toUpperCase() + T('by').slice(1)} ${addMin(i.t, i.mins)}. `)); }
  const m = metaOf(i); if (m.length) meta.append(m.join(' '));
  if (meta.childNodes.length) body.append(meta);
  const b = el('button', '', T('markDone')); b.setAttribute('aria-label', `${T('markDone')}: ${L().item(i)}`);
  b.onclick = () => { board.finish(i.id, now); render(); };
  li.append(body, b); return li;
}
const mineToo = i => dept === 'all' || i.depts.includes('all') || i.depts.includes(dept);

function render() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(n => { n.textContent = T(n.dataset.t); });
  const last = board.log[0];
  $('lcdWho').textContent = listening ? T('listening') : last ? last.speaker + (demo && CREW[last.speaker] ? ', ' + CREW[last.speaker] : '') : '';
  $('lcdText').textContent = listening ? '' : last ? last.text : L().states.none[1];
  const over = demo && step >= DAY.length;
  $('play').textContent = playing ? T('pause') : over ? T('restart') : T('play'); $('play').disabled = !demo;
  $('next').textContent = T('next'); $('next').disabled = !demo || over;
  $('ptt').textContent = listening && !listening.keep ? T('listening') : T('hold'); $('ptt').classList.toggle('on', !!listening && !listening.keep);
  $('keep').textContent = listening?.keep ? T('keepOff') : T('keep');
  $('sayText').placeholder = T('sayHint'); $('blank').textContent = demo ? T('blank') : T('demo');
  $('mode').textContent = demo ? T('fake') : T('live'); $('crewBox').hidden = demo; $('restart').hidden = !demo;
  const [w, more] = L().states[board.state || 'none']; $('stateWord').textContent = w; $('stateMore').textContent = more;
  $('clock').textContent = now;
  $('away').textContent = awayAt == null ? T('away') : T('back'); $('away').classList.toggle('gone', awayAt != null);

  const sel = $('dept'); sel.replaceChildren(...['all', ...DEPTS].map(d => { const o = el('option', '', d === 'all' ? T('all') : L().dept(d)); o.value = d; return o; })); sel.value = dept;
  $('langs').replaceChildren(...Object.entries(LANGS).map(([k, v]) => { const b = el('button', '', v.name); b.lang = k; b.setAttribute('aria-pressed', k === lang); b.onclick = () => { lang = k; save('lang', k); render(); $('langs').querySelector(`[lang=${k}]`).focus(); }; return b; }));

  const open = board.open.filter(mineToo).sort((a, b) => (b.kind === 'alert') - (a.kind === 'alert'));
  $('open').replaceChildren(...open.map(stripFor)); $('open').hidden = !open.length; $('empty').hidden = !!open.length;
  const people = Object.entries(board.where); $('nobody').hidden = !!people.length;
  $('where').replaceChildren(...people.map(([who, x]) => { const d = el('div'); d.append(el('dt', '', L().who(who)), el('dd', '', L().where(x))); return d; }));
  $('done').replaceChildren(...board.done.filter(mineToo).slice(0, 6).map(i => { const li = el('li'); li.append(el('time', '', i.doneAt), el('span', '', L().item(i))); return li; }));
  $('log').replaceChildren(...board.log.map(c => { const li = el('li'); li.append(el('time', '', c.at), el('b', '', c.speaker), el('span', '', c.text)); return li; }));
  if (!$('missed').hidden) drawMissed();
}

/* Step away, come back, see only what changed */
let gone = null;
function drawMissed() {
  const box = $('missed'), h = el('h2', '', T('missed')); h.id = 'missedH';
  const fresh = board.open.filter(i => gone.after(i) && mineToo(i)), fin = board.done.filter(i => gone.doneAfter(i) && mineToo(i));
  const out = [h];
  const list = (title, items) => { if (!items.length) return; const ul = el('ul'); items.forEach(i => ul.append(el('li', '', L().item(i)))); out.push(el('h3', '', title), ul); };
  if (gone.state !== board.state) { out.push(el('h3', '', T('nowOn')), el('p', '', L().states[board.state || 'none'].join('. ').replace('..', '.'))); }
  list(T('newly'), fresh); list(T('finished'), fin);
  if (out.length === 1) out.push(el('p', '', T('missedNone')));
  const b = el('button', '', T('close')); b.onclick = () => { box.hidden = true; $('away').focus(); }; out.push(b);
  box.replaceChildren(...out);
}
$('away').onclick = () => {
  if (awayAt == null) {
    awayAt = now; const snap = new Map(board.open.map(i => [i.id, L().item(i)])), doneIds = new Set(board.done.map(i => i.id)), inLang = lang;
    const before = new Map(board.open.map(i => [i.id, LANGS.en.item(i)]));
    gone = { state: board.state, after: i => before.get(i.id) !== LANGS.en.item(i), doneAfter: i => !doneIds.has(i.id) };
    $('missed').hidden = true; $('note').textContent = '';
    render(); $('stateMore').textContent += ` ${T('awayNow')} ${awayAt}.`;
  } else { awayAt = null; $('missed').hidden = false; render(); $('missed').focus({ preventScroll: true }); $('missed').scrollIntoView({ block: 'nearest' }); }
};

$('play').onclick = () => { if (playing) { stop(); render(); } else { if (step >= DAY.length) start(true); stopMic(); playing = true; render(); playNext(); } };
$('next').onclick = () => { stop(); if (step < DAY.length) { const c = DAY[step++]; call(c); Radio.speak(c); } };
$('restart').onclick = () => { start(true); scrollTo(0, 0); };
$('blank').onclick = () => { start(!demo); scrollTo(0, 0); };
$('dept').onchange = e => { dept = e.target.value; render(); };
$('sound').onchange = () => { if (!$('sound').checked) try { speechSynthesis.cancel(); } catch {} };
$('say').onsubmit = e => { e.preventDefault(); mine($('sayText').value); $('sayText').value = ''; };
$('keep').onclick = () => listening?.keep ? stopMic() : mic(true);
const ptt = $('ptt');
ptt.onpointerdown = e => { e.preventDefault(); ptt.focus(); try { ptt.setPointerCapture(e.pointerId); } catch {} mic(false); };
ptt.onpointerup = ptt.onpointercancel = () => { if (listening && !listening.keep) stopMic(); };
ptt.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); mic(false); } };
ptt.onkeyup = e => { if ((e.key === ' ' || e.key === 'Enter') && listening && !listening.keep) stopMic(); };
ptt.oncontextmenu = e => e.preventDefault();
$('crewText').value = myNames.join(', ');
$('crewForm').onsubmit = e => { e.preventDefault(); myNames = $('crewText').value.split(',').map(s => s.trim()).filter(Boolean); save('names', myNames.join(', ')); board.names = board.ctx.names = myNames; };
if (window.speechSynthesis) speechSynthesis.getVoices();
setInterval(() => { if (!demo && now !== realTime()) { now = realTime(); $('clock').textContent = now; } }, 5000);
start(true);
