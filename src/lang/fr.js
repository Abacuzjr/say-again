// French, for France and Montreal. Not checked by a native speaker who works on set yet.
import { clock, grammar, up } from './grammar.js';

const words = {
  'first team': 'mp comédiens', 'second team': 'fp doublures lumière', talent: 'mp comédiens', background: 'mp figurants', everybody: 'm tout le monde', everyone: 'm tout le monde', director: 'm réalisateur', 'first ad': 'm premier assistant', 'second ad': 'm deuxième assistant', producer: 'm producteur', dp: 'm directeur photo', gaffer: 'm chef électro', 'script supervisor': 'f scripte', kids: 'mp enfants', pa: 'm assistant', pas: 'mp assistants', 'stand-in': 'f doublure lumière', medic: 'm secouriste', electrician: 'm électro',
  'hair and makeup': 'm maquillage-coiffure', hair: 'f coiffure', makeup: 'm maquillage', wardrobe: 'mp costumes', camera: 'f caméra', props: 'mp accessoires', grip: 'mp machinistes', grips: 'mp machinistes', electric: 'mp électros', lighting: 'f lumière', sound: 'm son', locations: 'f régie', transpo: 'm transport', catering: 'f cantine', crafty: 'f table régie',
  set: 'm plateau', 'base camp': 'm camp de base', 'video village': 'm combo', holding: "f salle d'attente", trailer: 'f loge', trailers: 'fp loges', 'makeup trailer': 'f loge maquillage', 'grip truck': 'm camion machinerie', honeywagon: 'fp toilettes', hotel: 'm hôtel', pool: 'f piscine', lobby: 'm hall', hallway: 'm couloir', stairs: 'm escalier', stairwell: "f cage d'escalier", elevator: 'm ascenseur', street: 'f rue', driveway: 'f allée', 'parking lot': 'm parking', lot: 'm parking', kitchen: 'f cuisine', bathroom: 'fp toilettes', school: 'f école', corner: 'm coin', door: 'f porte', 'front door': "f porte d'entrée", 'back door': 'f porte de derrière', 'front gate': "m portail d'entrée", 'back gate': 'm portail de derrière', truck: 'm camion', trucks: 'mp camions', monitor: 'm moniteur',
  water: 'fu eau', waters: "fp bouteilles d'eau", coffee: 'mu café', 'hot tea': 'mu thé chaud', ice: 'fu glace', food: 'fu nourriture', ladder: 'f échelle', ladders: 'fp échelles', chair: 'f chaise', chairs: 'fp chaises', jacket: 'f veste', coat: 'm manteau', robe: 'm peignoir', shirt: 'f chemise', 'new shirt': 'f nouvelle chemise', umbrella: 'm parapluie', phone: 'm téléphone', sandbag: 'm sac de sable', sandbags: 'mp sacs de sable', flag: 'm drapeau', flags: 'mp drapeaux', 'apple box': 'm cube', 'apple boxes': 'mp cubes', tape: 'mu ruban adhésif', 'gaff tape': 'mu gaffer', heater: 'm chauffage', dolly: 'f dolly', 'fire extinguisher': 'm extincteur', 'toilet paper': 'mu papier toilette', 'fresh battery': 'f batterie chargée', 'hot brick': 'f batterie chargée', table: 'f table', key: 'f clé', 'motel key': 'f clé du motel', sides: 'mp textes du jour', 'new sides': 'mp textes du jour corrigés', 'c-stand': 'm C-stand', 'c-stands': 'mp C-stands',
  gun: 'f arme', lunch: 'm repas', rehearsal: 'f répétition', works: 'm maquillage-coiffure', diner: 'm diner', stand: 'm pied', 'motel sign': 'f enseigne du motel', hands: "x quelqu'un pour aider", hand: "x quelqu'un pour aider", bodies: 'fp personnes', 'something warm': 'x quelque chose de chaud', window: 'f fenêtre',
  van: 'm van', shuttle: 'f navette', car: 'f voiture', cars: 'fp voitures', guy: 'm homme', kid: 'm enfant', someone: "x quelqu'un", drone: 'm drone', dog: 'm chien', ac: 'f clim', heat: 'm chauffage', fan: 'm ventilateur', fans: 'mp ventilateurs', light: 'f lumière', lights: 'fp lumières', power: 'm courant', generator: 'm groupe électrogène', music: 'f musique',
  shots: 'mp plans', setups: 'mp plans', scenes: 'fp scènes', pages: 'fp pages',
};
const vowel = /^[aeiouhéèêâ]/i;
const the = (g, n) => n === 'tout le monde' ? n : g[1] === 'p' ? `les ${n}` : vowel.test(n) && n !== 'hall' ? `l'${n}` : `${g[0] === 'f' ? 'la' : 'le'} ${n}`;
const join = (short, le, les, p) => p.startsWith('le ') ? `${le} ${p.slice(3)}` : p.startsWith('les ') ? `${les} ${p.slice(4)}` : short(p);
const of = p => join(x => vowel.test(x) ? `d'${x}` : `de ${x}`, 'du', 'des', p);
const { known, thing, name, to, of: ofName, quote, isPerson } = grammar({
  words, the, of, numbers: { two: 'deux', three: 'trois', four: 'quatre', five: 'cinq', six: 'six', ten: 'dix' },
  a: (g, n) => g[1] === 'p' ? `des ${n}` : g[1] === 'u' ? of(the(g, n)) : `${g === 'f' ? 'une' : 'un'} ${n}`, more: (g, n) => `encore ${g[1] === 'p' ? `des ${n}` : of(the(g, n))}`,
  other: (g, n) => `${g === 'f' ? 'une' : 'un'} autre ${n}`, and: 'et', at: p => `dans ${name(p)}`,
  to: p => join(x => `à ${x}`, 'au', 'aux', p),
});
const hour = t => { const [h, m] = clock(t); return `${h} h${m ? ' ' + m : ''}`; };
// "Déjeuner" and "dîner" mean different meals in Paris and Montreal, so meals are just "repas".
const EVENT = { lunch: 'Pause repas', dinner: 'Repas du soir', 'second meal': 'Deuxième repas', 'call time': 'Convocation', pickup: 'Pick-up', wrap: 'Fin de journée', 'back in': 'Reprise après le repas', 'last man': 'Dernière personne servie au repas', 'first shot': 'Premier plan', rehearsal: 'Répétition', 'stunt rehearsal': 'Répétition cascades', 'safety meeting': 'Réunion sécurité', 'last looks': 'Derniers raccords', 'company move': 'Changement de décor', rolling: 'On tourne', rain: 'Pluie', fitting: 'Essayage', grace: 'Dépassement' };
const ALERT = { medic: 'Secouriste', fire: 'Feu', gun: 'Arme sur le plateau. Suivez les consignes de sécurité', bogey: 'Personne étrangère au tournage', pedestrian: "Quelqu'un du public", glass: 'Verre brisé', police: 'Police ou sécurité sur place', power: 'Panne de courant', lightning: "Éclairs. Mettez-vous à l'abri", 'wet floor': 'Sol mouillé', rain: EVENT.rain, 'live wire': 'Câble sous tension', drone: 'Drone' };
const JOB = { 'phones off': 'Éteindre les téléphones', 'return your radios': 'Rendre les talkies', 'check the door is closed': 'Vérifier que la porte est fermée', 'print more sides': "Imprimer d'autres textes du jour", 'turn the music down': 'Baisser la musique' };
const on = p => p === 'set' ? 'sur le plateau' : to(p);

const SAY = {
  move: i => i.place === 'lunch' ? `Envoyer ${name(i.who)} manger` : i.find ? `Trouver ${name(i.who)}${i.place ? ` et amener ${to(i.place)}` : ''}` : `Amener ${name(i.who)} ${to(i.place)}`,
  item: i => `${isPerson(i.what) ? 'Amener' : 'Apporter'} ${thing(i.what, i.art)}${i.who ? ` pour ${name(i.who)}` : ''} ${i.place === 'You' ? 'à vous' : to(i.place)}`,
  find: i => `Trouver ${known(i.what) || quote(i.what)}`, ask: i => `Combien de temps ? ${up(name(i.who))}`, keep: i => `Garder ${name(i.who)} ${i.place ? on(i.place) : 'ici'}`, release: i => `Libérer ${name(i.what)}`, fetch: i => `Aller chercher ${name(i.who)}`,
  sit: i => i.check ? `Voir si tout va bien : ${name(i.who)}` : `Rester avec ${name(i.who)}`, mic: i => `Mettre un micro ${to(i.who)}`, talk: i => `Veut parler ${to(i.what)} : ${name(i.who)}`, cover: i => i.who === 'You' ? "Trouver quelqu'un pour vous remplacer" : `Remplacer ${name(i.who)}`,
  delay: i => `${up(name(i.who))} : encore ${i.mins ? `${i.mins} min` : 'un instant'}`, late: i => `${up(name(i.who))} : ${i.late ? `${i.late} min de retard` : 'en retard'}`, eta: i => `${up(name(i.who))} : arrivée ${i.place ? on(i.place) + ' ' : ''}dans ${i.mins} min`, leaves: i => `${up(name(i.what))} : départ dans ${i.mins} min`,
  tell: i => known(i.what) || !/ /.test(i.what) ? `Prévenir ${name(i.what)}` : `Prévenir : ${quote(i.what)}`, warn: i => `Prévenir ${name(i.who)} : ${i.mins} min`, knock: i => `Frapper à la porte ${ofName(i.who)}`, spin: i => i.place ? `Répéter ça ${to(i.place)}` : 'Répéter ça sur les autres canaux',
  lock: i => i.what === 'traffic' ? 'Arrêter la circulation' : `Ne laisser passer personne : ${name(i.what)}`, power: i => `${i.on ? 'Allumer' : 'Éteindre'} ${known('the ' + i.what) || quote(i.what)}${i.place ? ` dans ${name(i.place)}` : ''}`, strike: i => `Enlever ${known('the ' + i.what) || quote(i.what)}`,
  job: i => JOB[i.what] || `À faire : ${quote(i.what)}`, wait: i => `On attend ${name(i.what)}`, company: i => `Changement de décor${i.place ? ` : ${name(i.place)}` : ''}`, scene: i => i.skip ? `On saute la scène ${i.what}` : `Prochaine scène : ${i.what}`, left: i => `Il reste ${thing(i.what)}`, pace: i => `${i.mins} min ${i.what === 'ahead' ? "d'avance" : 'de retard'}`,
  alert: i => i.what === 'shot' ? `Dans le champ : ${known(i.thing) || quote(i.thing)}` : i.what === 'car' ? `Véhicule en approche : ${known(i.thing) || quote(i.thing)}` : i.what === 'noise' ? `Bruit : ${known(i.thing) || quote(i.thing)}` : i.what === 'blocked' ? `Passage bloqué : ${name(i.place)}`
    : i.what === 'medic' && i.who ? `Secouriste pour ${name(i.who)}${i.place ? ` ${on(i.place)}` : ''}` : `${ALERT[i.what] || quote(i.what)}${!i.place || i.what === 'gun' ? '' : /^(?:medic|fire)$/.test(i.what) ? ` ${on(i.place)}` : ` : ${name(i.place)}`}`,
  time(i) {
    if (i.what === 'has to leave') return `${up(name(i.who))} : départ obligatoire à ${hour(i.at)}`;
    const what = EVENT[i.what] || up(i.what);
    if (!i.at) return i.push ? `${what} : repoussé de ${i.push} min`.replace(/^((?:Pause|Fin|Répétition|Convocation).*) repoussé/, '$1 repoussée') : i.what === 'back in' ? `Reprise dans ${i.mins} min` : `${what} dans ${i.mins} min${i.place ? ` ${on(i.place)}` : ''}`;
    return `${what}${i.who ? ` ${ofName(i.who)}` : ''}${i.tomorrow ? ' demain' : ''}${i.moved ? ', nouvelle heure :' : i.what === 'grace' ? " jusqu'à" : ' à'} ${hour(i.at)}`;
  },
};
const DOING = { changing: 'se change', 'touching up': 'en raccord', 'on the phone': 'au téléphone', 'on a call': 'au téléphone', eating: 'mange', napping: 'fait une sieste', resting: 'se repose', 'running lines': 'répète son texte', 'signing out': 'signe sa sortie', 'getting dressed': "s'habille", 'using the restroom': 'aux toilettes' };

export default {
  name: 'Français',
  labels: { todo: 'À faire', where: 'Où ils sont', nothing: 'Rien en cours.', nobody: 'Personne pour le moment.', done: 'OK', maybe: 'Peut-être', dropped: 'Annulé' },
  states: {
    rolling: ['Ça tourne', 'Silence. Ne bougez plus.'], action: ['Action', 'La scène est en cours. Silence total.'], cut: ['Coupez', 'Vous pouvez bouger.'], up: ['On va tourner', 'Bientôt prêt. Silence.'], lastlooks: ['Derniers raccords', 'Dernières retouches avant de tourner.'], locked: ['Plateau bloqué', 'Ne laissez passer personne.'],
    reset: ['On la refait', 'Même plan. Tout le monde à sa place de départ.'], gate: ['Vérification caméra', 'On vérifie que la prise est bonne.'], moving: ['Plan suivant', 'Celui-là est bon. On prépare le prochain.'], turn: ['Contrechamp', "On déplace la caméra pour filmer l'autre côté."], relight: ['Changement de lumière', 'Ça prend un moment.'], rehearsal: ['Répétition', 'Silence.'],
    hold: ['On attend', "Ne bougez plus jusqu'au signal."], clear: ['La voie est libre', 'Vous pouvez bouger.'], closed: ['Plateau fermé', 'Seulement les personnes nécessaires.'], break: ['Pause', 'Courte pause. Restez à proximité.'], lunch: ['Pause repas', 'Tout le monde est en pause.'], back: ['On reprend', 'La pause repas est finie.'], abby: ['Avant-dernier plan', 'Encore un après celui-ci.'], martini: ['Dernier plan', 'Le dernier de la journée.'], wrap: ['Fin de journée', "C'est terminé pour aujourd'hui."],
  },
  say: i => SAY[i.kind](i),
  where: ({ place: p, by, moving, ready, doing }) => by && !p && !moving ? `avec ${by}` : doing ? DOING[p] || p : p === '10-1' ? 'aux toilettes' : p === 'wrapped' ? 'journée terminée' : ready ? (p ? `terminé ${to(p)}` : 'OK') : moving ? `en route${p ? ` vers ${name(p)}` : ''}` : name(p),
  maybe: ({ who: w, what, place: p, mins }) => ({
    notyet: `${up(name(w))} : pas encore${p ? `, ${on(p)}` : ''}`, ask: `On cherche ${name(w)}`, problem: `Voir si tout va bien : ${name(w)}`, late: `${up(name(w))} : en retard`, home: `${up(name(w))} : journée terminée`, wants: `${up(name(w))} : demande quelque chose`,
    here: `${up(name(w))} : ${p ? on(p) : 'ici'}`, moving: `${up(name(w))} : en route${p ? ` vers ${name(p)}` : ''}`, done: `${up(name(w))} : ${p ? `terminé ${to(p)}` : 'OK'}`, need: `On a besoin ${ofName(w)}${p ? ` ${on(p)}` : ''}${mins ? ` dans ${mins} min` : ''}`, time: `${up(name(w))} : ${mins} min`,
  })[what],
};
