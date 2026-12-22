// Every word the board can say. To add a language, copy the `en` block and translate it.

const nouns = {
  es: {
    'first team': 'los actores principales', 'second team': 'los dobles de luces', talent: 'el talento', background: 'los extras', everybody: 'todos', everyone: 'todos',
    hair: 'peluquería', makeup: 'maquillaje', wardrobe: 'vestuario', camera: 'cámara', set: 'el set', 'base camp': 'el campamento base', catering: 'catering',
    'two apple boxes': 'dos apple boxes', 'apple boxes': 'apple boxes', 'motel key': 'la llave del motel', van: 'una van', hotel: 'el hotel',
    lunch: 'Almuerzo', dinner: 'Cena', 'call time': 'Llamado', pickup: 'Recogida', wrap: 'Fin de rodaje', 'back in': 'Regreso', rehearsal: 'Ensayo',
    'wet floor': 'Piso mojado', bogey: 'Persona ajena en el set', medic: 'Médico', 'motel sign': 'el letrero del motel', pool: 'la piscina',
    'video village': 'video village', holding: 'la sala de espera', trailer: 'el tráiler', props: 'utilería', grip: 'grip', locations: 'locaciones', transpo: 'transporte', 'hair and makeup': 'peluquería y maquillaje',
  },
};
const up = s => s && s[0].toUpperCase() + s.slice(1);
const es = w => (w && nouns.es[w.toLowerCase()]) || w;
const alEs = p => { const x = es(p); return /^el /.test(x) ? 'al ' + x.slice(3) : 'a ' + x; };
const hourEs = t => (/^1(:|\s|$)/.test(t) ? 'a la ' : 'a las ') + t.replace(/ (AM|PM)$/, (_, p) => p === 'AM' ? ' a. m.' : ' p. m.');
const enPlace = p => (/^(set|base camp|hair|makeup|wardrobe|camera|video village|crafty|catering|holding|props|locations|grip)$/.test(p) || /^[A-Z]/.test(p) ? p : 'the ' + p);
const enWhat = { 'back in': 'Back from lunch', 'wet floor': 'Wet floor', bogey: 'Stranger on set', medic: 'Medic needed' };

export const LANGS = {
  en: {
    name: 'English',
    states: {
      none: ['Standing by', 'Nothing rolling yet.'], rolling: ['Rolling', 'Quiet. Stay where you are.'], cut: ['Cut', 'You can move again.'],
      reset: ['Back to one', 'Same shot again. Everyone to their start.'], lastlooks: ['Last looks', 'Final touch ups before the camera rolls.'],
      locked: ['Locked up', "Don't let anyone through."], moving: ['Moving on', 'That shot is done. Setting up the next one.'], lunch: ['Lunch', 'Everyone is on break.'],
      back: ["We're back", 'Lunch is over.'], abby: ['Abby Singer', 'Second to last shot of the day.'], martini: ['Martini', 'Last shot of the day.'],
      up: ["Picture's up", 'About to roll. Get quiet.'], hold: ['Holding', 'Stop and wait for the all clear.'], clear: ['All clear', 'You can move again.'],
      gate: ['Checking the gate', 'Making sure the shot is clean before moving on.'], wrap: ["That's a wrap", 'Done for the day.'],
    },
    item(i) {
      const who = i.who && up(i.who), p = i.place && enPlace(i.place);
      if (i.kind === 'move') return i.find ? (i.place ? `Find ${i.who} and bring to ${p}` : `Find ${i.who}`) : `Bring ${i.who} to ${p}`;
      if (i.kind === 'delay') return `${who} needs ${i.mins} more minutes`;
      if (i.kind === 'item') return i.who ? `Get ${who} ${i.art}${i.what} to ${p}` : `Bring ${i.art}${i.what} to ${p}`;
      if (i.kind === 'tell') return `Tell ${i.what}`;
      if (i.kind === 'release') return `Release ${i.what}`;
      if (i.kind === 'company') return `Company move${i.place ? ` to ${p}` : ''}`;
      if (i.kind === 'late') return `${who} is ${i.late} minutes late`;
      if (i.kind === 'eta') return `${who} arrives in ${i.mins} minutes`;
      if (i.what === 'medic') return `Medic needed${i.place ? ` ${i.place === 'set' ? 'on' : 'at'} ${p}` : ''}`;
      if (i.kind === 'time' && !i.at) return `${up(i.what)} in ${i.mins} minutes`;
      if (i.what === 'grace') return `Grace until ${i.at}`;
      if (i.kind === 'alert') return `${enWhat[i.what] || up(i.what)}${i.place ? `, near ${p}` : ''}`;
      if (i.kind === 'time') { const w = enWhat[i.what] || up(i.what); return `${i.tomorrow ? "Tomorrow's " + w.toLowerCase() : w}${i.who ? ` for ${who}` : ''}${i.moved ? ' moved to' : i.tomorrow ? ' is' : ' at'} ${i.at}`; }
      return i.heard;
    },
    where: w => w.place === '10-1' ? 'bathroom break' : w.place === 'wrapped' ? 'wrapped for the day' : w.moving ? (w.place ? `on the way to ${enPlace(w.place)}` : 'on the way') : enPlace(w.place),
    who: up, dept: up,
    ui: {
      tag: 'Film set radio chatter, turned into a board anyone can catch up on.', play: 'Play the day', pause: 'Pause', next: 'Next call', restart: 'Start over', sound: 'Radio sound',
      show: 'Show', all: 'Everyone', away: 'Step away', back: "I'm back", open: 'Happening now', clear: 'Nothing open. Enjoy it.', done: 'Done', where: 'Where people are', nobody: 'Nobody has called in yet.', by: 'by', onit: 'is on it', nobodyOn: 'Nobody has it yet',
      markDone: 'Mark done', awayNow: 'You stepped away at', missed: 'While you were gone', missedNone: 'Nothing changed. You missed nothing.', nowOn: 'Set right now', newly: 'New', finished: 'Finished', close: 'Close',
      say: 'Make your own call', sayHint: 'Hair needs Nora in 5', send: 'Send it', hold: 'Hold to talk', listening: 'Listening', noMic: "This browser can't listen. Type your call instead.", micFail: "Couldn't hear that. Check the mic permission, or type it.", micNote: 'When you use the mic, your browser turns speech into text and may send the audio to its maker to do it.',
      nothing: 'Heard it. Nothing for the board.', keep: 'Leave the mic on', keepOff: 'Turn the mic off', blank: 'Use a blank board', demo: 'Back to the demo day', log: 'Every call', code: 'Get the code', crew: 'Crew and cast names', crewHint: 'Nora, Elias, Dev', save: 'Save names', fake: 'Moon Motel, day 14. Made up show, made up crew.', live: 'Your board. Nothing leaves this page except mic audio.', safety: 'Speech gets misheard. Never use this for emergencies or in place of a radio.', how: 'How it works', howText: 'It knows set talk, so "last looks," "10-1" and "bring her to hair" become plain instructions. The board is built by simple rules, not AI, and it runs in your browser.',
    },
  },
  es: {
    name: 'Español',
    states: {
      none: ['En espera', 'Todavía no se rueda.'], rolling: ['Rodando', 'Silencio. No te muevas.'], cut: ['Corte', 'Ya te puedes mover.'],
      reset: ['Otra vez', 'La misma toma. Todos a su posición inicial.'], lastlooks: ['Últimos retoques', 'Últimos arreglos antes de rodar.'],
      locked: ['Set cerrado', 'No dejes pasar a nadie.'], moving: ['Siguiente toma', 'Listo. Preparando la próxima.'], lunch: ['Almuerzo', 'Todos en descanso.'],
      back: ['Ya volvimos', 'Terminó el almuerzo.'], abby: ['Penúltima toma', 'Falta una más después de esta.'], martini: ['Última toma', 'La última del día.'],
      up: ['Vamos a rodar', 'Falta poco. Guarda silencio.'], hold: ['En pausa', 'Detente y espera la señal.'], clear: ['Todo libre', 'Ya te puedes mover.'],
      gate: ['Revisando cámara', 'Comprobando que la toma esté limpia.'], wrap: ['Terminamos', 'Fin del día.'],
    },
    item(i) {
      const w = i.who && es(i.who), aw = i.who && (/^el /.test(w) ? 'al ' + w.slice(3) : 'a ' + w);
      if (i.kind === 'move') return i.find ? (i.place ? `Buscar ${aw} y llevar ${alEs(i.place)}` : `Buscar ${aw}`) : `Llevar ${aw} ${alEs(i.place)}`;
      if (i.kind === 'delay') return `${up(w)} necesita ${i.mins} minutos más`;
      if (i.kind === 'item') return i.who ? `Conseguir ${es(i.what)} para ${w}, ${alEs(i.place)}` : `Llevar ${es(i.what)} ${alEs(i.place)}`;
      if (i.kind === 'tell') return `Avisar a ${es(i.what)}`;
      if (i.kind === 'release') return `Liberar ${/^los /.test(es(i.what)) ? 'a ' : ''}${es(i.what)}`;
      if (i.kind === 'company') return `Traslado${i.place ? ` ${alEs(i.place)}` : ' de toda la producción'}`;
      if (i.kind === 'late') return `${up(w)}: ${i.late} minutos tarde`;
      if (i.kind === 'eta') return `${up(es(i.who.replace(/^the /, '')))}: llega en ${i.mins} minutos`;
      if (i.kind === 'time' && !i.at) return `${up(es(i.what))} en ${i.mins} minutos`;
      if (i.what === 'grace') return `Prórroga hasta ${hourEs(i.at).slice(2)}`;
      if (i.kind === 'alert') return `${up(es(i.what))}${i.place ? `, cerca de ${es(i.place)}`.replace('de el ', 'del ') : ''}`;
      if (i.kind === 'time') return `${up(es(i.what))}${i.who ? ` de ${w}` : ''}${i.tomorrow ? ' de mañana' : ''}${i.moved ? ' cambia' : ''} ${hourEs(i.at)}`.replace('cambia a las', 'cambia para las').replace('cambia a la ', 'cambia para la ');
      return i.heard;
    },
    where: w => w.place === '10-1' ? 'en el baño' : w.place === 'wrapped' ? 'terminó por hoy' : w.moving ? (w.place ? `en camino ${alEs(w.place)}` : 'en camino') : es(w.place),
    who: w => up(es(w)), dept: d => up(d === 'talent' ? 'talento' : es(d)),
    ui: {
      tag: 'La radio de un rodaje, convertida en un tablero para ponerte al día.', play: 'Reproducir el día', pause: 'Pausa', next: 'Siguiente llamada', restart: 'Empezar de nuevo', sound: 'Sonido de radio',
      show: 'Mostrar', all: 'Todos', away: 'Salir un momento', back: 'Ya volví', open: 'Pasando ahora', clear: 'Nada pendiente. Disfrútalo.', done: 'Hecho', where: 'Dónde está cada quien', nobody: 'Nadie se ha reportado.', by: 'antes de las', onit: 'se encarga', nobodyOn: 'Nadie lo ha tomado',
      markDone: 'Marcar hecho', awayNow: 'Saliste a las', missed: 'Mientras no estabas', missedNone: 'Nada cambió. No te perdiste de nada.', nowOn: 'El set ahora', newly: 'Nuevo', finished: 'Terminado', close: 'Cerrar',
      say: 'Haz tu propia llamada (en inglés)', sayHint: 'Hair needs Nora in 5', send: 'Enviar', hold: 'Mantén para hablar', listening: 'Escuchando', noMic: 'Este navegador no puede escuchar. Escribe la llamada.', micFail: 'No se escuchó. Revisa el permiso del micrófono o escríbela.', micNote: 'Al usar el micrófono, tu navegador convierte la voz en texto y puede enviar el audio a su fabricante.',
      nothing: 'Escuchado. Nada para el tablero.', keep: 'Dejar el micrófono abierto', keepOff: 'Apagar el micrófono', blank: 'Usar un tablero vacío', demo: 'Volver al día de prueba', log: 'Todas las llamadas', code: 'Ver el código', crew: 'Nombres del equipo y elenco', crewHint: 'Nora, Elias, Dev', save: 'Guardar nombres', fake: 'Moon Motel, día 14. Serie y equipo inventados.', live: 'Tu tablero. Nada sale de esta página salvo el audio del micrófono.', safety: 'La voz se puede entender mal. No lo uses en emergencias ni en lugar de una radio.', how: 'Cómo funciona', howText: 'Conoce el lenguaje del set, así que "last looks", "10-1" y "bring her to hair" se vuelven instrucciones claras. Usa reglas simples, no IA, y corre en tu navegador.',
    },
  },
};
