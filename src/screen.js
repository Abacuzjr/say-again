// Draws the board as text. No input, no timers: give it the board and it gives back lines.

const WORDS = { en: { todo: 'To do', where: 'Where', nothing: 'Nothing open.', nobody: 'Nobody yet.', done: 'Done', maybe: 'Maybe' }, es: { todo: 'Pendiente', where: 'Dónde', nothing: 'Nada pendiente.', nobody: 'Nadie todavía.', done: 'Hecho', maybe: 'Quizás' } };
const FIRST = { alert: 0, move: 1, delay: 2, late: 2, eta: 2 };
const TONE = { alert: '97;41', move: '30;103', time: '30;104', company: '30;104', delay: '30;43', late: '30;43', eta: '30;43' };
const SET = { rolling: '97;41', action: '97;41', up: '30;103', lastlooks: '30;103', locked: '30;103', hold: '30;43', wrap: '30;102', lunch: '30;102', martini: '30;105', abby: '30;105' };

const cut = (s, n) => s.length > n ? s.slice(0, Math.max(0, n - 1)) + '…' : s;

/** state: { board, last, done, time }. Returns an array of lines, each no wider than `width`. */
export function draw({ board, last = null, done = 0, time = '' }, { width = 80, height = 24, lang = 'en', color = true } = {}) {
  const W = WORDS[lang] || WORDS.en, paint = (c, s) => color && c ? `\x1b[${c}m${s}\x1b[0m` : s, w = Math.max(40, Math.min(width, 110)) - 4, wide = w >= 72;
  const left = wide ? Math.floor(w * 0.64) : w, right = wide ? w - left - 3 : w, out = [];
  // A cell is [text, color]. Padding is worked out before the color goes on.
  const cell = (t, c, n) => paint(c, cut(t, n)) + ' '.repeat(Math.max(0, n - cut(t, n).length));

  const now = board.set ? ` ${board.set.say.toUpperCase()} ` : ' ... ';
  out.push('', paint(board.set ? SET[board.set.name] || '30;107' : '2', now) + ' ' + paint('2', cut(board.set?.means || '', w - now.length - time.length - 3)) + ' '.repeat(Math.max(1, w - now.length - 1 - cut(board.set?.means || '', w - now.length - time.length - 3).length - time.length)) + paint('1', time), '');

  if (last) {
    out.push(`${paint('2', cut(last.speaker, 12))} ${cut(last.heard, w - Math.min(12, last.speaker.length) - 1)}`);
    // Always two lines, so the board below doesn't jump.
    const said = last.maybe ? `${W.maybe}: ${last.maybe}` : last.note ? `${last.note.term}: ${last.note.means}` : '';
    out.push(paint('2', cut(said, w)), '');
  }

  const room = Math.max(4, height - (wide ? 12 : 16)), open = [...board.open].sort((a, b) => (FIRST[a.kind] ?? 3) - (FIRST[b.kind] ?? 3)), todo = [];
  for (const i of open.slice(0, room)) {
    const tail = [i.minutes && !/\d/.test(i.say) ? `${i.minutes} min` : '', i.by || ''].filter(Boolean).join('  ');
    const text = cut(` ${i.say} `, left - (tail ? tail.length + 2 : 0));
    todo.push(paint(TONE[i.kind] || '30;107', text) + ' '.repeat(Math.max(0, left - text.length - tail.length)) + paint('36', tail));
  }
  if (!todo.length) todo.push(cell(W.nothing, '2', left));
  if (open.length > room) todo.push(cell(`+${open.length - room}`, '2', left));
  const people = board.people.slice(0, room).map(p => { const n = cut(p.who[0].toUpperCase() + p.who.slice(1), 12); return paint('1', n) + ' ' + cell(p.where, p.where.length ? '' : '2', right - n.length - 1); });
  if (!people.length) people.push(cell(W.nobody, '2', right));

  if (wide) {
    out.push(cell(W.todo, '1', left) + '   ' + cell(W.where, '1', right));
    for (let i = 0; i < Math.max(todo.length, people.length); i++) out.push((todo[i] || ' '.repeat(left)) + '   ' + (people[i] || ''));
  } else out.push(paint('1', W.todo), ...todo, '', paint('1', W.where), ...people);
  if (done) out.push('', paint('32', `✓ ${done} ${W.done.toLowerCase()}`));

  return [...out, ''].map(l => '  ' + l);
}
