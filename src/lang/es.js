// Spanish, leaning toward Mexico. Not checked by a native speaker who works on set yet.
import { clock, grammar, up } from './grammar.js';

const words = {
  'first team': 'mp actores principales', 'second team': 'mp dobles de luces', talent: 'mp actores', background: 'mp extras', everybody: 'x todos', everyone: 'x todos', director: 'm director', 'first ad': 'm primer asistente', 'second ad': 'm segundo asistente', producer: 'm productor', dp: 'm director de fotografía', gaffer: 'm gaffer', 'script supervisor': 'f continuista', kids: 'mp niños', pa: 'm asistente', pas: 'mp asistentes', 'stand-in': 'm doble de luces', medic: 'm médico', electrician: 'm eléctrico',
  'hair and makeup': 'x maquillaje y peinado', hair: 'x peinado', makeup: 'x maquillaje', wardrobe: 'x vestuario', camera: 'x cámara', props: 'x utilería', grip: 'mp grips', grips: 'mp grips', electric: 'mp eléctricos', lighting: 'x iluminación', sound: 'x sonido', locations: 'x locaciones', transpo: 'x transporte', catering: 'x catering', crafty: 'x craft',
  set: 'm set', 'base camp': 'm campamento base', 'video village': 'm video village', holding: 'f sala de espera', trailer: 'm tráiler', trailers: 'mp tráilers', 'makeup trailer': 'm tráiler de maquillaje', 'grip truck': 'm camión de grip', honeywagon: 'm camión de baños', hotel: 'm hotel', pool: 'f alberca', lobby: 'm vestíbulo', hallway: 'm pasillo', stairs: 'fp escaleras', stairwell: 'f escalera', elevator: 'm elevador', street: 'f calle', driveway: 'f entrada', 'parking lot': 'm estacionamiento', lot: 'm estacionamiento', kitchen: 'f cocina', bathroom: 'm baño', school: 'f escuela', corner: 'f esquina', door: 'f puerta', 'front door': 'f puerta principal', 'back door': 'f puerta de atrás', 'front gate': 'm portón principal', 'back gate': 'm portón de atrás', truck: 'm camión', trucks: 'mp camiones', monitor: 'm monitor',
  water: 'mu agua', waters: 'fp aguas', coffee: 'mu café', 'hot tea': 'mu té caliente', ice: 'mu hielo', food: 'fu comida', ladder: 'f escalera', ladders: 'fp escaleras', chair: 'f silla', chairs: 'fp sillas', jacket: 'f chaqueta', coat: 'm abrigo', robe: 'f bata', shirt: 'f camisa', 'new shirt': 'f camisa nueva', umbrella: 'm paraguas', phone: 'm teléfono', sandbag: 'm saco de arena', sandbags: 'mp sacos de arena', flag: 'f bandera', flags: 'fp banderas', 'apple box': 'f apple box', 'apple boxes': 'fp apple boxes', tape: 'fu cinta', 'gaff tape': 'fu cinta gaffer', heater: 'm calentador', dolly: 'm dolly', 'fire extinguisher': 'm extintor', 'toilet paper': 'mu papel de baño', 'fresh battery': 'f batería cargada', 'hot brick': 'f batería cargada', table: 'f mesa', key: 'f llave', 'motel key': 'f llave del motel', sides: 'fp hojas del día', 'new sides': 'fp hojas del día nuevas', 'c-stand': 'm C-stand', 'c-stands': 'mp C-stands',
  gun: 'f pistola', lunch: 'fu comida', rehearsal: 'm ensayo', works: 'x maquillaje y peinado', diner: 'm diner', stand: 'm tripié', 'motel sign': 'm letrero del motel', hands: 'x alguien que ayude', hand: 'x alguien que ayude', bodies: 'fp personas', 'something warm': 'x algo caliente', window: 'f ventana',
  van: 'f van', shuttle: 'm shuttle', car: 'm coche', cars: 'mp coches', guy: 'm hombre', kid: 'm niño', someone: 'x alguien', drone: 'm dron', dog: 'm perro', ac: 'm aire acondicionado', heat: 'f calefacción', fan: 'm ventilador', fans: 'mp ventiladores', light: 'f luz', lights: 'fp luces', power: 'f corriente', generator: 'm generador', music: 'f música',
  shots: 'fp tomas', setups: 'mp emplazamientos', scenes: 'fp escenas', pages: 'fp páginas',
};
const the = (g, n) => /^agua$/.test(n) ? 'el agua' : `${{ m: 'el', f: 'la', mp: 'los', fp: 'las', mu: 'el', fu: 'la' }[g]} ${n}`;
const { known, thing, name, to, of, quote, isPerson } = grammar({
  words, the, numbers: { two: 'dos', three: 'tres', four: 'cuatro', five: 'cinco', six: 'seis', ten: 'diez' },
  a: (g, n) => /[pu]/.test(g) ? n : `${g === 'f' ? 'una' : 'un'} ${n}`, more: (g, n) => `más ${n}`, other: (g, n) => `${g === 'f' ? 'otra' : 'otro'} ${n}`, and: 'y', at: p => at(p),
  to: p => p.startsWith('el ') ? 'al ' + p.slice(3) : 'a ' + p, of: p => p.startsWith('el ') ? 'del ' + p.slice(3) : 'de ' + p,
});
const at = p => `en ${name(p)}`;
const hour = t => { const [h, m] = clock(t); return `${+h === 1 ? 'la' : 'las'} ${h}${m ? ':' + m : ''}`; };
const EVENT = { lunch: 'Comida', dinner: 'Cena', 'second meal': 'Segunda comida', 'call time': 'Llamado', pickup: 'Recogida', wrap: 'Fin del día', 'back in': 'Regreso de comer', 'last man': 'Última persona en comer', 'first shot': 'Primera toma', rehearsal: 'Ensayo', 'stunt rehearsal': 'Ensayo de acción', 'safety meeting': 'Junta de seguridad', 'last looks': 'Últimos retoques', 'company move': 'Cambio de locación', rolling: 'Rodamos', rain: 'Lluvia', fitting: 'Prueba de vestuario', grace: 'Prórroga' };
const ALERT = { medic: 'Médico', fire: 'Fuego', gun: 'Arma en el set. Sigue las instrucciones de seguridad', bogey: 'Persona ajena en el set', pedestrian: 'Alguien del público', glass: 'Vidrio roto', police: 'Policía o seguridad aquí', power: 'Se fue la luz', lightning: 'Relámpagos. Busca refugio', 'wet floor': 'Piso mojado', rain: EVENT.rain, 'live wire': 'Cable con corriente', drone: 'Dron' };
const JOB = { 'phones off': 'Apagar los teléfonos', 'return your radios': 'Devolver los radios', 'check the door is closed': 'Revisar que la puerta esté cerrada', 'print more sides': 'Imprimir más hojas del día', 'turn the music down': 'Bajar la música' };

const SAY = {
  move: i => i.place === 'lunch' ? `Mandar ${to(i.who)} a comer` : i.find ? `Buscar ${to(i.who)}${i.place ? ` y llevar ${to(i.place)}` : ''}` : `Llevar ${to(i.who)} ${to(i.place)}`,
  item: i => `Llevar ${isPerson(i.what) ? `a ${thing(i.what, i.art)}`.replace('a el ', 'al ') : thing(i.what, i.art)}${i.who ? ` para ${name(i.who)}` : ''} ${i.place === 'You' ? 'a ti' : to(i.place)}`,
  find: i => `Buscar ${known(i.what) || quote(i.what)}`, ask: i => `¿Cuánto falta? ${up(name(i.who))}`, keep: i => `Mantener ${to(i.who)} ${i.place ? at(i.place) : 'aquí'}`, release: i => `Liberar ${to(i.what)}`, fetch: i => `Recoger ${to(i.who)}`,
  sit: i => `${i.check ? 'Ver cómo está' : 'Quedarse con'} ${name(i.who)}`, mic: i => `Poner micrófono ${to(i.who)}`, talk: i => `${up(name(i.who))} necesita hablar con ${name(i.what)}`, cover: i => i.who === 'You' ? 'Busca quien te cubra' : `Cubrir ${to(i.who)}`,
  delay: i => `${up(name(i.who))}: falta ${i.mins ? `${i.mins} min` : 'un momento'}`, late: i => `${up(name(i.who))}: ${i.late ? `${i.late} min de retraso` : 'con retraso'}`, eta: i => `${up(name(i.who))}: llegada ${i.place ? to(i.place) + ' ' : ''}en ${i.mins} min`, leaves: i => `${up(name(i.what))}: salida en ${i.mins} min`,
  tell: i => known(i.what) || !/ /.test(i.what) ? `Avisar ${to(i.what)}` : `Avisar: ${quote(i.what)}`, warn: i => `Avisar ${to(i.who)}: ${i.mins} min`, knock: i => `Tocar la puerta ${of(i.who)}`, spin: i => i.place ? `Repetir eso ${to(i.place)}` : 'Repetir eso en los otros canales',
  lock: i => i.what === 'traffic' ? 'Parar el tráfico' : `No dejar pasar a nadie: ${name(i.what)}`, power: i => `${i.on ? 'Prender' : 'Apagar'} ${known('the ' + i.what) || quote(i.what)}${i.place ? ` ${at(i.place)}` : ''}`, strike: i => `Quitar ${known('the ' + i.what) || quote(i.what)}`,
  job: i => JOB[i.what] || `Tarea: ${quote(i.what)}`, wait: i => `Esperando ${to(i.what)}`, company: i => `Cambio de locación${i.place ? `: ${name(i.place)}` : ''}`, scene: i => i.skip ? `Se salta la escena ${i.what}` : `Sigue la escena ${i.what}`, left: i => `Quedan ${thing(i.what)}`, pace: i => `${i.mins} min de ${i.what === 'ahead' ? 'ventaja' : 'retraso'}`,
  alert: i => i.what === 'shot' ? `En cuadro: ${known(i.thing) || quote(i.thing)}` : i.what === 'car' ? `Viene un vehículo: ${known(i.thing) || quote(i.thing)}` : i.what === 'noise' ? `Ruido: ${known(i.thing) || quote(i.thing)}` : i.what === 'blocked' ? `Algo bloquea ${name(i.place)}`
    : i.what === 'medic' && i.who ? `Médico para ${name(i.who)}${i.place ? ` ${at(i.place)}` : ''}` : `${ALERT[i.what] || quote(i.what)}${!i.place || i.what === 'gun' ? '' : /^(?:medic|fire)$/.test(i.what) ? ` ${at(i.place)}` : `: ${name(i.place)}`}`,
  time(i) {
    if (i.what === 'has to leave') return `${up(name(i.who))} se tiene que ir a ${hour(i.at)}`;
    const what = EVENT[i.what] || up(i.what);
    if (!i.at) return i.push ? `${what}: ${i.push} min más tarde` : i.what === 'back in' ? `Regresamos en ${i.mins} min` : `${what} en ${i.mins} min${i.place ? ` ${at(i.place)}` : ''}`;
    return `${what}${i.who ? ` ${of(i.who)}` : ''}${i.tomorrow ? ' de mañana' : ''}${i.moved ? ', cambia' : ''} ${i.what === 'grace' ? 'hasta' : 'a'} ${hour(i.at)}`;
  },
};
const DOING = { changing: 'cambiándose', 'touching up': 'en retoques', 'on the phone': 'al teléfono', 'on a call': 'al teléfono', eating: 'comiendo', napping: 'durmiendo', resting: 'descansando', 'running lines': 'repasando líneas', 'signing out': 'firmando salida', 'getting dressed': 'vistiéndose', 'using the restroom': 'en el baño' };

export default {
  name: 'Español',
  labels: { todo: 'Por hacer', where: 'Dónde están', nothing: 'Nada pendiente.', nobody: 'Nadie todavía.', done: 'OK', maybe: 'Tal vez', dropped: 'Ya no' },
  states: {
    rolling: ['Rodando', 'Silencio. No te muevas.'], action: ['Acción', 'La escena está en marcha. Silencio total.'], cut: ['Corte', 'Ya te puedes mover.'], up: ['Vamos a rodar', 'Ya casi. Guarda silencio.'], lastlooks: ['Últimos retoques', 'Últimos arreglos antes de rodar.'], locked: ['Zona cerrada', 'No dejes pasar a nadie.'],
    reset: ['Va de nuevo', 'La misma toma. Todos a su posición inicial.'], gate: ['Revisando cámara', 'Confirmando que la toma esté limpia.'], moving: ['Siguiente toma', 'Esa quedó. Preparando la próxima.'], turn: ['Contraplano', 'La cámara se mueve para filmar el otro lado.'], relight: ['Cambio de luces', 'Tarda un rato.'], rehearsal: ['Ensayo', 'Guarda silencio.'],
    hold: ['En espera', 'Detente hasta que den la señal.'], clear: ['Todo libre', 'Ya te puedes mover.'], closed: ['Set cerrado', 'Solo el personal necesario.'], break: ['Descanso', 'Es corto. No te alejes.'], lunch: ['Comida', 'Todos en descanso.'], back: ['Ya regresamos', 'Se acabó la comida.'], abby: ['Penúltima toma', 'Falta una más después de esta.'], martini: ['Última toma', 'La última del día.'], wrap: ['Terminamos', 'Es todo por hoy.'],
  },
  say: i => SAY[i.kind](i),
  where: ({ place: p, by, moving, ready, doing }) => by && !p && !moving ? `con ${by}` : doing ? DOING[p] || p : p === '10-1' ? 'en el baño' : p === 'wrapped' ? 'terminó por hoy' : ready ? p ? `terminó en ${name(p)}` : 'OK' : moving ? `en camino${p ? ` ${to(p)}` : ''}` : name(p),
  maybe: ({ who: w, what, place: p, mins }) => ({
    notyet: `${up(name(w))}: todavía no${p ? `, ${at(p)}` : ''}`, ask: `Alguien busca ${to(w)}`, problem: `Ver cómo está ${name(w)}`, late: `${up(name(w))}: con retraso`, home: `${up(name(w))}: terminó por hoy`, wants: `${up(name(w))}: quiere algo`,
    here: `${up(name(w))}: ${p ? at(p) : 'aquí'}`, moving: `${up(name(w))}: en camino${p ? ` ${to(p)}` : ''}`, done: `${up(name(w))}: ${p ? `terminó en ${name(p)}` : 'OK'}`, need: `Necesitan ${to(w)}${p ? ` ${at(p)}` : ''}${mins ? ` en ${mins} min` : ''}`, time: `${up(name(w))}: ${mins} min`,
  })[what],
};
