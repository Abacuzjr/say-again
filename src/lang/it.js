// Italian. Not checked by a native speaker who works on set yet.
import { clock, grammar, up } from './grammar.js';

const words = {
  'first team': 'mp attori principali', 'second team': 'fp controfigure luci', talent: 'mp attori', background: 'fp comparse', everybody: 'mp tutti', everyone: 'mp tutti', director: 'm regista', 'first ad': 'm aiuto regista', 'second ad': 'm assistente alla regia', producer: 'm produttore', dp: 'm direttore della fotografia', gaffer: 'm capo elettricista', 'script supervisor': 'f segretaria di edizione', kids: 'mp bambini', pa: 'm runner', pas: 'mp runner', 'stand-in': 'f controfigura luci', medic: 'm medico', electrician: 'm elettricista',
  'hair and makeup': 'm trucco e parrucco', hair: 'm parrucco', makeup: 'm trucco', wardrobe: 'mp costumi', camera: 'f macchina da presa', props: 'f attrezzeria', grip: 'mp macchinisti', grips: 'mp macchinisti', electric: 'mp elettricisti', lighting: 'fp luci', sound: 'm suono', locations: 'f produzione', transpo: 'mp trasporti', catering: 'm catering', crafty: 'm craft',
  set: 'm set', 'base camp': 'm campo base', 'video village': 'm video village', holding: "f sala d'attesa", trailer: 'm camper', trailers: 'mp camper', 'makeup trailer': 'm camper trucco', 'grip truck': 'm camion macchinisti', honeywagon: 'mp bagni', hotel: 'm hotel', pool: 'f piscina', lobby: 'f hall', hallway: 'm corridoio', stairs: 'fp scale', stairwell: 'f tromba delle scale', elevator: 'm ascensore', street: 'f strada', driveway: 'm vialetto', 'parking lot': 'm parcheggio', lot: 'm parcheggio', kitchen: 'f cucina', bathroom: 'm bagno', school: 'f scuola', corner: 'm angolo', door: 'f porta', 'front door': "f porta d'ingresso", 'back door': 'f porta sul retro', 'front gate': "m cancello d'ingresso", 'back gate': 'm cancello sul retro', truck: 'm camion', trucks: 'mp camion', monitor: 'm monitor',
  water: 'fu acqua', waters: "fp bottiglie d'acqua", coffee: 'm caffè', 'hot tea': 'm tè caldo', ice: 'mu ghiaccio', food: 'mu cibo', ladder: 'f scala', ladders: 'fp scale', chair: 'f sedia', chairs: 'fp sedie', jacket: 'f giacca', coat: 'm cappotto', robe: 'm accappatoio', shirt: 'f camicia', 'new shirt': 'f nuova camicia', umbrella: 'm ombrello', phone: 'm telefono', sandbag: 'm sacchetto di sabbia', sandbags: 'mp sacchetti di sabbia', flag: 'f bandiera', flags: 'fp bandiere', 'apple box': 'm cubo', 'apple boxes': 'mp cubi', tape: 'mu nastro adesivo', 'gaff tape': 'mu nastro gaffer', heater: 'f stufa', dolly: 'm dolly', 'fire extinguisher': 'm estintore', 'toilet paper': 'fu carta igienica', 'fresh battery': 'f batteria carica', 'hot brick': 'f batteria carica', table: 'm tavolo', key: 'f chiave', 'motel key': 'f chiave del motel', sides: 'fp pagine del giorno', 'new sides': 'fp nuove pagine del giorno', 'c-stand': 'm C-stand', 'c-stands': 'mp C-stand',
  gun: 'f pistola', lunch: 'm pranzo', rehearsal: 'fp prove', works: 'm trucco e parrucco', diner: 'm diner', stand: 'm stativo', 'motel sign': 'f insegna del motel', hands: "x qualcuno che dia una mano", hand: "x qualcuno che dia una mano", bodies: 'fp persone', 'something warm': 'x qualcosa di caldo', window: 'f finestra',
  van: 'm van', shuttle: 'f navetta', car: 'f macchina', cars: 'fp macchine', guy: 'm uomo', kid: 'm bambino', someone: 'x qualcuno', drone: 'm drone', dog: 'm cane', ac: 'f aria condizionata', heat: 'm riscaldamento', fan: 'm ventilatore', fans: 'mp ventilatori', light: 'f luce', lights: 'fp luci', power: 'f corrente', generator: 'm generatore', music: 'f musica',
  shots: 'fp inquadrature', setups: 'fp inquadrature', scenes: 'fp scene', pages: 'fp pagine',
};
const vowel = /^[aeiou]/i, hard = /^(?:s[^aeiou\s]|z|gn|ps|x|y)/i;
const the = (g, n) => n === 'tutti' ? n : g[1] === 'p' ? (g[0] === 'f' ? `le ${n}` : `${vowel.test(n) || hard.test(n) ? 'gli' : 'i'} ${n}`) : vowel.test(n) || n === 'hotel' ? `l'${n}` : g[0] === 'f' ? `la ${n}` : `${hard.test(n) ? 'lo' : 'il'} ${n}`;
// al, allo, alla, all', ai, agli, alle. The same endings go on di and su.
const join = (start, alone, p) => p.replace(/^(?:(il|lo|la|i|gli|le) |(l)')?(.+)$/, (_, art, el, rest) => el ? `${start}ll'${rest}` : art ? `${start}${{ il: 'l', lo: 'llo', la: 'lla', i: 'i', gli: 'gli', le: 'lle' }[art]} ${rest}` : `${alone} ${rest}`);
const of = p => join('de', 'di', p);
const { known, thing, name, to, of: ofName, quote } = grammar({
  words, the, of, numbers: { two: 'due', three: 'tre', four: 'quattro', five: 'cinque', six: 'sei', ten: 'dieci' },
  a: (g, n) => /[pu]/.test(g) ? of(the(g, n)) : g === 'f' ? (vowel.test(n) ? `un'${n}` : `una ${n}`) : `${hard.test(n) ? 'uno' : 'un'} ${n}`, more: (g, n) => `ancora ${of(the(g[1] ? g : g + 'u', n))}`,
  other: (g, n) => g === 'f' ? `un'altra ${n}` : `un altro ${n}`, and: 'e', at: p => on(p),
  to: p => join('a', 'a', p),
});
const hour = t => { const [h, m] = clock(t); return `ore ${h}${m ? ':' + m : ''}`; };
const EVENT = { lunch: 'Pausa pranzo', dinner: 'Cena', 'second meal': 'Secondo pasto', 'call time': 'Convocazione', pickup: 'Pick-up', wrap: 'Fine giornata', 'back in': 'Rientro dal pranzo', 'last man': 'Ultima persona servita a pranzo', 'first shot': 'Prima inquadratura', rehearsal: 'Prove', 'stunt rehearsal': 'Prove stunt', 'safety meeting': 'Riunione sicurezza', 'last looks': 'Ultimi ritocchi', 'company move': 'Cambio location', rolling: 'Si gira', rain: 'Pioggia', fitting: 'Prova costumi', grace: 'Proroga' };
const ALERT = { medic: 'Serve un medico', fire: 'Fuoco', gun: 'Arma sul set. Segui le istruzioni di sicurezza', bogey: 'Estraneo sul set', pedestrian: 'Qualcuno del pubblico', glass: 'Vetro rotto', police: 'Polizia o sicurezza sul posto', power: 'Manca la corrente', lightning: 'Fulmini. Mettiti al riparo', 'wet floor': 'Pavimento bagnato', rain: EVENT.rain, 'live wire': 'Cavo sotto tensione', drone: 'Drone' };
const JOB = { 'phones off': 'Spegnere i telefoni', 'return your radios': 'Restituire le radio', 'check the door is closed': 'Controllare che la porta sia chiusa', 'print more sides': 'Stampare altre pagine del giorno', 'turn the music down': 'Abbassare la musica' };
const on = p => p === 'set' ? 'sul set' : to(p);

const SAY = {
  move: i => i.place === 'lunch' ? `Mandare ${name(i.who)} a pranzo` : i.find ? `Trovare ${name(i.who)}${i.place ? ` e portare ${on(i.place)}` : ''}` : `Portare ${name(i.who)} ${on(i.place)}`,
  item: i => `Portare ${thing(i.what, i.art)}${i.who ? ` per ${name(i.who)}` : ''} ${i.place === 'You' ? 'a te' : on(i.place)}`,
  find: i => `Trovare ${known(i.what) || quote(i.what)}`, ask: i => `Quanto manca? ${up(name(i.who))}`, keep: i => `Tenere ${name(i.who)} ${i.place ? on(i.place) : 'qui'}`, release: i => `Liberare ${name(i.what)}`, fetch: i => `Andare a prendere ${name(i.who)}`,
  sit: i => `${i.check ? 'Controllare come sta' : 'Restare con'} ${name(i.who)}`, mic: i => `Microfonare ${name(i.who)}`, talk: i => `Vuole parlare con ${name(i.what)}: ${name(i.who)}`, cover: i => i.who === 'You' ? 'Trova qualcuno che ti sostituisca' : `Sostituire ${name(i.who)}`,
  delay: i => `${up(name(i.who))}: ancora ${i.mins ? `${i.mins} min` : 'un attimo'}`, late: i => `${up(name(i.who))}: ${i.late ? `${i.late} min di ritardo` : 'in ritardo'}`, eta: i => `${up(name(i.who))}: arrivo ${i.place ? on(i.place) + ' ' : ''}tra ${i.mins} min`, leaves: i => `${up(name(i.what))}: parte tra ${i.mins} min`,
  tell: i => known(i.what) || !/ /.test(i.what) ? `Avvisare ${name(i.what)}` : `Avvisare: ${quote(i.what)}`, warn: i => `Avvisare ${name(i.who)}: ${i.mins} min`, knock: i => `Bussare alla porta ${ofName(i.who)}`, spin: i => i.place ? `Ripetere ${to(i.place)}` : 'Ripetere sugli altri canali',
  lock: i => i.what === 'traffic' ? 'Fermare il traffico' : `Non far passare nessuno: ${name(i.what)}`, power: i => `${i.on ? 'Accendere' : 'Spegnere'} ${known('the ' + i.what) || quote(i.what)}${i.place ? ` ${on(i.place)}` : ''}`, strike: i => `Togliere ${known('the ' + i.what) || quote(i.what)}`,
  job: i => JOB[i.what] || `Da fare: ${quote(i.what)}`, wait: i => `In attesa: ${name(i.what)}`, company: i => `Cambio location${i.place ? `: ${name(i.place)}` : ''}`, scene: i => i.skip ? `Si salta la scena ${i.what}` : `Prossima scena: ${i.what}`, left: i => `Mancano ${thing(i.what)}`, pace: i => `${i.mins} min di ${i.what === 'ahead' ? 'anticipo' : 'ritardo'}`,
  alert: i => i.what === 'shot' ? `In campo: ${known(i.thing) || quote(i.thing)}` : i.what === 'car' ? `Veicolo in arrivo: ${known(i.thing) || quote(i.thing)}` : i.what === 'noise' ? `Rumore: ${known(i.thing) || quote(i.thing)}` : i.what === 'blocked' ? `Passaggio bloccato: ${name(i.place)}`
    : i.what === 'medic' && i.who ? `Medico per ${name(i.who)}${i.place ? ` ${on(i.place)}` : ''}` : `${ALERT[i.what] || quote(i.what)}${!i.place || i.what === 'gun' ? '' : /^(?:medic|fire)$/.test(i.what) ? ` ${on(i.place)}` : `: ${name(i.place)}`}`,
  time(i) {
    if (i.what === 'has to leave') return `${up(name(i.who))} deve andare via, ${hour(i.at)}`;
    const what = EVENT[i.what] || up(i.what);
    if (!i.at) return i.push ? `${what}: ${i.push} min più tardi` : i.what === 'back in' ? `Si riprende tra ${i.mins} min` : `${what} tra ${i.mins} min${i.place ? ` ${on(i.place)}` : ''}`;
    return `${what}${i.who ? ` ${ofName(i.who)}` : ''}${i.tomorrow ? ' domani' : ''}${i.moved ? ', nuovo orario:' : i.what === 'grace' ? ' fino alle' : ','} ${i.what === 'grace' ? hour(i.at).slice(4) : hour(i.at)}`;
  },
};
const DOING = { changing: 'si cambia', 'touching up': 'ai ritocchi', 'on the phone': 'al telefono', 'on a call': 'al telefono', eating: 'mangia', napping: 'dorme', resting: 'si riposa', 'running lines': 'ripassa le battute', 'signing out': "firma l'uscita", 'getting dressed': 'si veste', 'using the restroom': 'in bagno' };

export default {
  name: 'Italiano',
  labels: { todo: 'Da fare', where: 'Dove sono', nothing: 'Niente in sospeso.', nobody: 'Ancora nessuno.', done: 'OK', maybe: 'Forse', dropped: 'Annullato' },
  states: {
    rolling: ['Si gira', 'Silenzio. Non ti muovere.'], action: ['Azione', 'La scena è in corso. Silenzio totale.'], cut: ['Stop', 'Ora puoi muoverti.'], up: ['Stiamo per girare', 'Quasi pronti. Fai silenzio.'], lastlooks: ['Ultimi ritocchi', 'Ultime sistemazioni prima di girare.'], locked: ['Zona chiusa', 'Non far passare nessuno.'],
    reset: ['La rifacciamo', 'Stessa inquadratura. Tutti alla posizione iniziale.'], gate: ['Controllo macchina', 'Controlliamo che la ripresa sia buona.'], moving: ['Prossima inquadratura', 'Questa è buona. Si prepara la prossima.'], turn: ['Controcampo', "Si sposta la macchina per girare l'altro lato."], relight: ['Cambio luci', "Ci vuole un po'."], rehearsal: ['Prove', 'Fai silenzio.'],
    hold: ['In attesa', 'Fermati fino al via libera.'], clear: ['Via libera', 'Ora puoi muoverti.'], closed: ['Set chiuso', 'Solo il personale necessario.'], break: ['Pausa', 'Pausa breve. Resta nei paraggi.'], lunch: ['Pausa pranzo', 'Tutti in pausa.'], back: ['Si riprende', 'La pausa pranzo è finita.'], abby: ['Penultima inquadratura', "Ne manca un'altra dopo questa."], martini: ['Ultima inquadratura', "L'ultima della giornata."], wrap: ['Fine giornata', 'Per oggi abbiamo finito.'],
  },
  say: i => SAY[i.kind](i),
  where: ({ place: p, by, moving, ready, doing }) => by && !p && !moving ? `con ${by}` : doing ? DOING[p] || p : p === '10-1' ? 'in bagno' : p === 'wrapped' ? 'finito per oggi' : ready ? (p ? `finito: ${name(p)}` : 'OK') : moving ? `in arrivo${p ? ` ${on(p)}` : ''}` : name(p),
  maybe: ({ who: w, what, place: p, mins }) => ({
    notyet: `${up(name(w))}: non ancora${p ? `, ${name(p)}` : ''}`, ask: `Qualcuno cerca ${name(w)}`, problem: `Controllare come sta ${name(w)}`, late: `${up(name(w))}: in ritardo`, home: `${up(name(w))}: finito per oggi`, wants: `${up(name(w))}: chiede qualcosa`,
    here: `${up(name(w))}: ${p ? on(p) : 'qui'}`, moving: `${up(name(w))}: in arrivo${p ? ` ${on(p)}` : ''}`, done: `${up(name(w))}: ${p ? `finito, ${name(p)}` : 'OK'}`, need: `Serve ${name(w)}${p ? ` ${on(p)}` : ''}${mins ? ` tra ${mins} min` : ''}`, time: `${up(name(w))}: ${mins} min`,
  })[what],
};
