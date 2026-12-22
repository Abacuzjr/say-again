// Everything Say Again can say. To add a language, copy the `en` block and translate it.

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
  },
};
