// Everything Say Again can say. To add a language, copy the `en` block and translate it.

const nouns = {
  es: {
    'first team': 'los actores principales', 'second team': 'los dobles de luces', talent: 'el talento', background: 'los extras', everybody: 'todos', everyone: 'todos',
    hair: 'peluquería', makeup: 'maquillaje', wardrobe: 'vestuario', camera: 'cámara', set: 'el set', 'base camp': 'el campamento base', catering: 'catering',
    'two apple boxes': 'dos apple boxes', 'apple boxes': 'apple boxes', 'motel key': 'la llave del motel', van: 'una van', hotel: 'el hotel',
    lunch: 'Almuerzo', dinner: 'Cena', 'call time': 'Llamado', pickup: 'Recogida', wrap: 'Fin de rodaje', 'back in': 'Regreso', rehearsal: 'Ensayo', 'stunt rehearsal': 'Ensayo de acción', 'safety meeting': 'Reunión de seguridad', 'last man': 'Última persona en comer', 'second meal': 'Segunda comida', 'company move': 'Traslado', rolling: 'Rodamos', glass: 'Vidrio roto', police: 'Policía o seguridad', fire: 'Fuego', power: 'Se fue la luz', rain: 'Lluvia', lightning: 'Relámpagos. Busca refugio', pedestrian: 'Persona del público', sound: 'sonido', lighting: 'iluminación', fitting: 'Prueba de vestuario', 'last looks': 'Últimos retoques', coffee: 'café', water: 'agua', ladder: 'la escalera', car: 'un auto', dog: 'un perro', fan: 'el ventilador', hallway: 'el pasillo', street: 'la calle', 'the director': 'el director', 'the producer': 'el productor',
    'wet floor': 'Piso mojado', bogey: 'Persona ajena en el set', medic: 'Médico', 'motel sign': 'el letrero del motel', pool: 'la piscina',
    'video village': 'video village', holding: 'la sala de espera', trailer: 'el tráiler', props: 'utilería', grip: 'grip', locations: 'locaciones', transpo: 'transporte', 'hair and makeup': 'peluquería y maquillaje',
  },
};
const up = s => s && s[0].toUpperCase() + s.slice(1);
const es = w => (w && nouns.es[w.toLowerCase()]) || w;
const alEs = p => { const x = es(p); return /^el /.test(x) ? 'al ' + x.slice(3) : 'a ' + x; };
const hourEs = t => (/^1(:|\s|$)/.test(t) ? 'a la ' : 'a las ') + t.replace(/ (AM|PM)$/, (_, p) => p === 'AM' ? ' a. m.' : ' p. m.');
const enPlace = p => (/^the /.test(p) || /^(set|base camp|hair|makeup|wardrobe|camera|video village|crafty|catering|holding|props|locations|grip|sound|electric|hair and makeup|lunch|background|first team|second team|talent|lighting|everybody|everyone|school)$/.test(p) || /^[A-Z]/.test(p) ? p : 'the ' + p);
const enWhat = { 'back in': 'Back from lunch', 'wet floor': 'Wet floor', bogey: 'Stranger on set', medic: 'Medic needed', rolling: 'Rolling', 'last man': 'Last person through lunch', drone: 'Drone', fire: 'Fire', gun: 'Gun on set. Follow the safety briefing', glass: 'Broken glass', police: 'Police or security here', blocked: 'Blocked', power: 'Power is out', rain: 'Rain', lightning: 'Lightning. Get to shelter', pedestrian: 'Someone from the public' };

const one = s => s.replace(/\b1 (more )?(minut[eo])s\b/g, '1 $1$2').replace('1 minuto más', '1 minuto más');

const DOING = { changing: 'cambiándose', 'touching up': 'en retoques', 'on the phone': 'al teléfono', 'on a call': 'al teléfono', eating: 'comiendo', resting: 'descansando', 'running lines': 'repasando líneas', 'getting dressed': 'vistiéndose' };

export const LANGS = {
  en: {
    name: 'English',
    states: {
      none: ['Standing by', 'Nothing rolling yet.'], rolling: ['Rolling', 'Quiet. Stay where you are.'], cut: ['Cut', 'You can move again.'],
      reset: ['Back to one', 'Same shot again. Everyone to their start.'], lastlooks: ['Last looks', 'Final touch ups before the camera rolls.'],
      locked: ['Locked up', "Don't let anyone through."], moving: ['Moving on', 'That shot is done. Setting up the next one.'], lunch: ['Lunch', 'Everyone is on break.'],
      back: ["We're back", 'Lunch is over.'], abby: ['Abby Singer', 'Second to last shot of the day.'], martini: ['Martini', 'Last shot of the day.'],
      up: ["Picture's up", 'About to roll. Get quiet.'], hold: ['Holding', 'Stop and wait for the all clear.'], clear: ['All clear', 'You can move again.'],
      break: ['Break', 'Short break. Stay close.'], relight: ['Relighting', 'Changing the lights. It takes a while.'], action: ['Action', 'The scene is happening. Stay silent and still.'], turn: ['Turning around', 'Moving the camera to shoot the other side of the scene.'], rehearsal: ['Rehearsal', 'Practice run. Stay quiet.'], closed: ['Closed set', 'Only people who are needed can be here.'],
      gate: ['Checking the gate', 'Making sure the shot is clean before moving on.'], wrap: ["That's a wrap", 'Done for the day.'],
    },
    item(i) {
      const who = i.who && up(i.who), p = i.place && enPlace(i.place);
      if (i.kind === 'lock') return i.what === 'traffic' ? 'Stop traffic' : `Keep people out of ${enPlace(i.what)}`;
      if (i.kind === 'power') return `Turn ${i.on ? 'on' : 'off'} the ${i.what}${i.place ? ` in ${p}` : ''}`;
      if (i.kind === 'strike') return `Take away the ${i.what}`;
      if (i.kind === 'spin') return i.place ? `Repeat that to ${i.place}` : 'Repeat that on the other channels';
      if (i.kind === 'knock') return `Knock on ${i.who}'s door`;
      if (i.kind === 'warn') return `Tell ${i.who}: ${i.mins} minutes`;
      if (i.kind === 'mic') return `Put a mic on ${i.who}`;
      if (i.kind === 'keep') return `Keep ${i.who} ${i.place ? `at ${p}` : 'here'}`;
      if (i.kind === 'fetch') return `Pick up ${i.who}`;
      if (i.kind === 'sit') return `${i.check ? 'Check on' : 'Stay with'} ${i.who}`;
      if (i.kind === 'left') return `${up(i.what)} left`;
      if (i.kind === 'pace') return `${i.mins} minutes ${i.what === 'ahead' ? 'ahead of' : 'behind'} schedule`;
      if (i.kind === 'delay' && !i.mins) return `${who} needs a minute`;
      if (i.kind === 'talk') return `${who} needs to talk to ${enPlace(i.what)}`;
      if (i.kind === 'scene') return i.skip ? `Skipping scene ${i.what}` : `Next is scene ${i.what}`;
      if (i.kind === 'wait') return `Waiting on ${enPlace(i.what)}`;
      if (i.kind === 'late' && !i.late) return `${who} is late`;
      if (i.what === 'gun' && i.kind === 'alert') return enWhat.gun;
      if (i.what === 'noise') return `Noise: ${i.thing}`;
      if (i.what === 'blocked') return `Something is blocking ${p}`;
      if (i.what === 'has to leave') return `${who} has to leave at ${i.at}`;
      if (i.what === 'medic' && i.who) return `Medic needed for ${i.who}`;
      if (i.kind === 'job') return up(i.what);
      if (i.kind === 'ask') return `How long on ${enPlace(i.who)}?`;
      if (i.kind === 'cover') return i.who === 'You' ? 'Find someone to cover for you' : `Cover for ${i.who}`;
      if (i.kind === 'find') return `Find ${i.what}`;
      if (i.kind === 'leaves') return `${up(i.what)} leaves in ${i.mins} minutes`;
      if (i.what === 'shot' && i.kind === 'alert') return `${up(i.thing)} in the shot`;
      if (i.what === 'car' && i.kind === 'alert') return `${up(i.thing)} coming through`;
      if (i.what === 'back in' && !i.at) return `Back in ${i.mins} minutes`;
      if (i.kind === 'time' && i.push && !i.at) return `${up(i.what)} pushed ${i.push} minutes`;
      if (i.kind === 'move' && i.place === 'lunch') return `Send ${i.who} to lunch`;
      if (i.kind === 'move') return i.find ? (i.place ? `Find ${i.who} and bring to ${p}` : `Find ${i.who}`) : `Bring ${i.who} to ${p}`;
      if (i.kind === 'delay') return `${who} needs ${i.mins} more minutes`;
      if (i.kind === 'item') return i.who ? `Get ${who} ${i.art}${i.what} to ${p}` : `Bring ${i.art}${i.what} to ${p}`;
      if (i.kind === 'tell') return `Tell ${i.what}`;
      if (i.kind === 'release') return `Release ${i.what}`;
      if (i.kind === 'company') return `Company move${i.place ? ` to ${p}` : ''}`;
      if (i.kind === 'late') return `${who} is ${i.late} minutes late`;
      if (i.kind === 'eta') return `${who} ${i.place ? `gets to ${p}` : 'arrives'} in ${i.mins} minutes`;
      if (i.what === 'fire') return `Fire${i.place ? ` ${i.place === 'set' ? 'on' : 'at'} ${p}` : ''}`;
      if (i.what === 'medic') return `Medic needed${i.place ? ` ${i.place === 'set' ? 'on' : 'at'} ${p}` : ''}`;
      if (i.kind === 'time' && !i.at) return `${up(enWhat[i.what] || i.what)} in ${i.mins} minutes${i.place ? ` at ${p}` : ''}`;
      if (i.what === 'grace') return `Grace until ${i.at}`;
      if (i.kind === 'alert') return `${enWhat[i.what] || up(i.what)}${i.place ? `, near ${p}` : ''}`;
      if (i.kind === 'time') { const w = enWhat[i.what] || up(i.what); return `${i.tomorrow ? "Tomorrow's " + w.toLowerCase() : w}${i.who ? ` for ${who}` : ''}${i.moved ? ' moved to' : i.tomorrow ? ' is' : ' at'} ${i.at}`; }
      return i.heard;
    },
    maybe(g) {
      const who = up(g.who), p = g.place && enPlace(g.place), soon = g.mins ? ` in ${g.mins} minutes` : '';
      return { notyet: `${who} isn't ready yet${p ? ` in ${p}` : ''}`, ask: `Someone is looking for ${g.who}`, problem: `Check on ${g.who}`, late: `${who} is running late`, home: `${who} is done for the day`, wants: `${who} wants something`,
        here: `${who} is ${p ? `at ${p}` : 'here'}`, moving: `${who} is on the way${p ? ` to ${p}` : ''}`, done: `${who} is ${p ? `done in ${p}` : 'ready'}`, need: `${who} is needed${p ? ` at ${p}` : ''}${soon}`, time: `${who}, ${g.mins} minutes` }[g.what];
    },
    where: w => w.by && !w.place && !w.moving ? `with ${w.by}` : w.doing ? w.place : w.place === '10-1' ? 'bathroom break' : w.place === 'wrapped' ? 'wrapped for the day' : w.ready ? (w.place ? `done in ${enPlace(w.place)}` : 'ready') : w.moving ? (w.place ? `on the way to ${enPlace(w.place)}` : 'on the way') : enPlace(w.place),
  },
  es: {
    name: 'Español',
    states: {
      none: ['En espera', 'Todavía no se rueda.'], rolling: ['Rodando', 'Silencio. No te muevas.'], cut: ['Corte', 'Ya te puedes mover.'],
      reset: ['Otra vez', 'La misma toma. Todos a su posición inicial.'], lastlooks: ['Últimos retoques', 'Últimos arreglos antes de rodar.'],
      locked: ['Set cerrado', 'No dejes pasar a nadie.'], moving: ['Siguiente toma', 'Listo. Preparando la próxima.'], lunch: ['Almuerzo', 'Todos en descanso.'],
      back: ['Ya volvimos', 'Terminó el almuerzo.'], abby: ['Penúltima toma', 'Falta una más después de esta.'], martini: ['Última toma', 'La última del día.'],
      up: ['Vamos a rodar', 'Falta poco. Guarda silencio.'], hold: ['En pausa', 'Detente y espera la señal.'], clear: ['Todo libre', 'Ya te puedes mover.'],
      break: ['Descanso', 'Es corto. No te alejes.'], relight: ['Cambiando luces', 'Tarda un rato.'], action: ['Acción', 'La escena está en marcha. Silencio total.'], turn: ['Cambio de lado', 'Mueven la cámara para filmar el otro lado de la escena.'], rehearsal: ['Ensayo', 'Guarda silencio.'], closed: ['Set cerrado', 'Solo el personal necesario.'],
      gate: ['Revisando cámara', 'Comprobando que la toma esté limpia.'], wrap: ['Terminamos', 'Fin del día.'],
    },
    item(i) {
      const w = i.who && es(i.who), aw = i.who && (/^el /.test(w) ? 'al ' + w.slice(3) : 'a ' + w);
      const x = es(i.what);
      if (i.kind === 'lock') return i.what === 'traffic' ? 'Detener el tráfico' : `No dejar pasar: ${x}`;
      if (i.kind === 'power') return `${i.on ? 'Encender' : 'Apagar'}: ${x}`;
      if (i.kind === 'strike') return `Quitar: ${x}`;
      if (i.kind === 'spin') return i.place ? `Repetir eso para ${es(i.place)}` : 'Repetir eso en los otros canales';
      if (i.kind === 'knock') return `Tocar la puerta de ${w}`;
      if (i.kind === 'warn') return `Avisar ${aw}: ${i.mins} minutos`;
      if (i.kind === 'mic') return `Poner micrófono ${aw}`;
      if (i.kind === 'keep') return `Que no se vaya: ${w}`;
      if (i.kind === 'fetch') return `Recoger ${aw}`;
      if (i.kind === 'sit') return `${i.check ? 'Ver cómo está' : 'Quedarse con'} ${w}`;
      if (i.kind === 'left') return `Quedan: ${i.what}`;
      if (i.kind === 'pace') return `${i.mins} minutos de ${i.what === 'ahead' ? 'ventaja' : 'atraso'}`;
      if (i.kind === 'talk') return `${up(w)} necesita hablar con ${x}`;
      if (i.kind === 'scene') return i.skip ? `Saltamos la escena ${i.what}` : `Sigue la escena ${i.what}`;
      if (i.kind === 'wait') return `Esperando: ${x}`;
      if (i.kind === 'late' && !i.late) return `${up(w)}: viene tarde`;
      if (i.what === 'gun' && i.kind === 'alert') return 'Arma en el set. Sigue las instrucciones de seguridad';
      if (i.what === 'noise') return `Ruido: ${i.thing}`;
      if (i.what === 'blocked') return `Algo bloquea ${es(i.place)}`;
      if (i.what === 'has to leave') return `${up(w)} se va ${hourEs(i.at)}`;
      if (i.what === 'medic' && i.who) return `Médico para ${w}`;
      if (i.kind === 'job') return `Tarea: ${i.what}`;
      if (i.kind === 'ask') return `¿Cuánto falta? ${up(w)}`;
      if (i.kind === 'cover') return `Cubrir ${aw}`;
      if (i.kind === 'find') return `Buscar: ${x.replace(/^the /, '')}`;
      if (i.kind === 'leaves') return `Sale en ${i.mins} minutos: ${x}`;
      if (i.what === 'shot' && i.kind === 'alert') return `En el cuadro: ${i.thing === 'someone' ? 'alguien' : es(i.thing)}`;
      if (i.what === 'car' && i.kind === 'alert') return 'Viene un vehículo';
      if (i.what === 'back in' && !i.at) return `Regresamos en ${i.mins} minutos`;
      if (i.kind === 'time' && i.push && !i.at) return `${up(x)}: ${i.push} minutos más tarde`;
      if (i.kind === 'move' && i.place === 'lunch') return `Mandar ${aw} a almorzar`;
      if (i.kind === 'move') return i.find ? (i.place ? `Buscar ${aw} y llevar ${alEs(i.place)}` : `Buscar ${aw}`) : `Llevar ${aw} ${alEs(i.place)}`;
      if (i.kind === 'delay' && !i.mins) return `${up(w)} necesita un minuto`;
      if (i.kind === 'delay') return `${up(w)} necesita ${i.mins} minutos más`;
      if (i.kind === 'item') return i.who ? `Conseguir ${es(i.what)} para ${w}, ${alEs(i.place)}` : `Llevar ${es(i.what)} ${alEs(i.place)}`;
      if (i.kind === 'tell') return `Avisar a ${es(i.what)}`;
      if (i.kind === 'release') return `Liberar ${/^los /.test(es(i.what)) ? 'a ' : ''}${es(i.what)}`;
      if (i.kind === 'company') return `Traslado${i.place ? ` ${alEs(i.place)}` : ' de toda la producción'}`;
      if (i.kind === 'late') return `${up(w)}: ${i.late} minutos tarde`;
      if (i.kind === 'eta') return `${up(es(i.who.replace(/^the /, '')))}: llega${i.place ? ` ${alEs(i.place)}` : ''} en ${i.mins} minutos`;
      if (i.kind === 'time' && !i.at) return `${up(es(i.what))} en ${i.mins} minutos`;
      if (i.what === 'grace') return `Prórroga hasta ${hourEs(i.at).slice(2)}`;
      if (i.kind === 'alert') return `${up(es(i.what))}${i.place ? `, cerca de ${es(i.place)}`.replace('de el ', 'del ') : ''}`;
      if (i.kind === 'time') return `${up(es(i.what))}${i.who ? ` de ${w}` : ''}${i.tomorrow ? ' de mañana' : ''}${i.moved ? ' cambia' : ''} ${hourEs(i.at)}`.replace('cambia a las', 'cambia para las').replace('cambia a la ', 'cambia para la ');
      return i.heard;
    },
    maybe(g) {
      const w = es(g.who), who = up(w), p = g.place && es(g.place), soon = g.mins ? ` en ${g.mins} minutos` : '';
      return { notyet: `${who}: todavía no${p ? `, en ${p}` : ''}`, ask: `Alguien busca a ${w}`, problem: `Ver cómo está ${w}`, late: `${who}: viene tarde`, home: `${who}: terminó por hoy`, wants: `${who}: quiere algo`,
        here: `${who}: ${p ? `en ${p}` : 'ya llegó'}`, moving: `${who}: en camino${p ? ` ${alEs(g.place)}` : ''}`, done: `${who}: listo${p ? ` en ${p}` : ''}`, need: `Necesitan a ${w}${p ? ` en ${p}` : ''}${soon}`, time: `${who}: ${g.mins} minutos` }[g.what];
    },
    where: w => w.by && !w.place && !w.moving ? `con ${w.by}` : w.doing ? DOING[w.place] || w.place : w.place === '10-1' ? 'en el baño' : w.place === 'wrapped' ? 'terminó por hoy' : w.ready ? (w.place ? `listo en ${es(w.place)}` : 'listo') : w.moving ? (w.place ? `en camino ${alEs(w.place)}` : 'en camino') : es(w.place),
  },
};
for (const L of Object.values(LANGS)) { const item = L.item; L.item = i => one(item.call(L, i)); }
