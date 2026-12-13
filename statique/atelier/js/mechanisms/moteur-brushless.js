/* Moteur brushless (synchrone à aimants, commutation électronique en 6 pas), 2 pôles (Atelier). */
import { HUES, mod } from '../kit.js';
import { construireMoteur, anneau, statorTriphase, courants6, NOMS_PHASES, COMMUN, R_ROTOR, LONG, D2R } from './moteur-elec.js';

// Pas k (0 à 5) : le champ du stator vise -30° + 60°·k ; le contrôleur choisit le pas qui le place
// environ 90° en avance sur l'aimant du rotor (lu par les capteurs à effet Hall).
const pas = (theta) => mod(Math.round((theta + 90 + 30) / 60), 6);
const angleChamp = (k) => -30 + 60 * k;
const iPhases = (k) => [0, 120, 240].map((d) => Math.max(-1, Math.min(1, Math.round(Math.cos((angleChamp(k) - d) * D2R) / 0.866))));
const sens = (i) => (i > 0 ? { text: '+', cls: 'hot' } : i < 0 ? { text: '−', cls: 'on' } : 'coupée');
const libelle = (k) => iPhases(k).map((i, p) => (i ? `${NOMS_PHASES[p]}${i > 0 ? '+' : '−'}` : '')).join(' ').trim();

export default {
  id: 'moteur-brushless',
  meta: {
    pageTitle: 'Moteur brushless : maquette 3D',
    fig: 'Fig. 05',
    caption: 'Moteur brushless · aimants au rotor · commutation électronique 6 pas',
    title: 'Comment un <em>moteur brushless</em> remplace le collecteur par l’électronique',
    lede: 'Les aimants tournent, les bobines restent fixes. Un contrôleur lit la position du rotor et alimente les bobines dans le bon ordre.',
    titleBlock: { title: 'Moteur brushless', dwg: 'MEL-BL-005' },
    alt: 'Coupe 3D interactive d’un moteur brushless',
    layout: 'sheet',
  },
  cycle: 360,
  start: 10,
  phases: Array.from({ length: 6 }, (_, j) => {
    const k = mod(j + 2, 6);                              // pas actif sur la tranche j (centrée sur 60°·j)
    return {
      name: `Pas ${j + 1} : ${libelle(k)}`, nick: libelle(k), list: `${j + 1}`, short: libelle(k), key: `Pas ${j + 1}`,
      color: [HUES.red, HUES.ochre, HUES.blue, HUES.red, HUES.ochre, HUES.blue][j],
      text: j === 0
        ? `Le contrôleur alimente deux phases (${libelle(k)}), la troisième est coupée. Le champ du stator (flèche rouge) se place en avance sur l’aimant du rotor (flèche bleue) : l’aimant est attiré.`
        : `Les capteurs à effet Hall signalent que l’aimant a tourné de 60° : le contrôleur passe au pas suivant (${libelle(k)}). Le champ du stator avance d’un cran et reste devant le rotor.`,
    };
  }),
  ...COMMUN,
  instances: { ...COMMUN.instances, offset: [-30] },
  driver: {
    inputLabel: 'Commande (MLI)',
    inputHint: 'Rapport cyclique envoyé par le contrôleur : il règle la tension moyenne, donc la vitesse.',
    input: 0.4,
    target: (x) => 6000 * x,
    inputFormat: (x) => `${Math.round(x * 100)} %`,
    inertia: 1.6,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  gauge: { max: 6000, red: 5200, minor: 250, major: 1000, tick: (v) => v / 1000, label: 'x1000 TR/MIN', unit: 'tr/min',
    value: (s) => s.rate, readout: (v) => Math.round(v / 10) * 10 },
  chart: { label: 'Commutation électronique', note: 'Six pas par tour électrique : à chaque pas, deux phases conduisent. Glissez pour faire défiler.', markers: [] },
  fiche: {
    titre: 'Moteur brushless',
    avantages: ['Pas de balais : pas d’usure, silencieux, longue durée de vie.', 'Très bon rendement et forte puissance pour sa masse.', 'Vitesse et position précises grâce au contrôleur.'],
    inconvenients: ['Contrôleur électronique obligatoire, plus cher.', 'Aimants aux terres rares : coût et ressources.', 'Démarrage et réglage plus complexes qu’un moteur CC.'],
    usages: ['Drones, trottinettes et vélos électriques.', 'Ventilateurs d’ordinateur, disques durs, électroménager.', 'Robots, axes de machines, voitures électriques (version synchrone à aimants).'],
  },

  build(kit, ctx) {
    const { THREE, part, toon, M } = kit;
    let rotor = null;
    return construireMoteur(kit, ctx, {
      stator({ root }) {
        const st = statorTriphase(kit, root);
        // trois capteurs à effet Hall, fixes, sur la face avant
        for (let p = 0; p < 3; p++) {
          const a = (30 + p * 120) * D2R;
          const h = part(new THREE.BoxGeometry(0.1, 0.06, 0.06), M.dark);
          h.position.set(Math.cos(a) * 0.93, Math.sin(a) * 0.93, LONG / 2 + 0.06); root.add(h);
        }
        return st;
      },
      rotor() {
        const g = new THREE.Group();
        g.add(part(new THREE.CylinderGeometry(0.55, 0.55, LONG, 40).rotateX(Math.PI / 2), M.steel));
        // aimant 2 pôles : N (rouge) côté +X du rotor, S (bleu) côté -X
        g.add(part(anneau(THREE, 0.55, R_ROTOR, LONG, -90 * D2R, 180 * D2R), toon(HUES.red)));
        g.add(part(anneau(THREE, 0.55, R_ROTOR, LONG, 90 * D2R, 180 * D2R), toon(HUES.blue)));
        rotor = g;
        return { groupe: g };
      },
      angleRotor: (theta) => theta * D2R,
      courants: (phi) => courants6(iPhases(pas(phi))),
      champStator: (phi) => angleChamp(pas(phi)) * D2R,
      champRotor: (phi) => phi * D2R,
      callouts: [
        { n: 5, name: 'Bobine du stator', at: (v) => v.set(1.13, 0, LONG / 2 + 0.08) },
        { n: 6, name: 'Aimant pôle N', at: (v) => rotor.localToWorld(v.set(0.7, 0, LONG / 2)) },
        { n: 7, name: 'Aimant pôle S', at: (v) => rotor.localToWorld(v.set(-0.7, 0, LONG / 2)) },
        { n: 8, name: 'Capteur à effet Hall', at: (v) => v.set(Math.cos(30 * D2R) * 0.93, Math.sin(30 * D2R) * 0.93, LONG / 2 + 0.09) },
      ],
      readouts: [
        { label: 'Angle du rotor', value: ({ s }) => `${Math.round(mod(s.theta, 360))}°` },
        { label: 'Pas de commutation', value: ({ s }) => `${mod(pas(s.theta) - 2, 6) + 1} / 6` },
        ...NOMS_PHASES.map((nom, k) => ({ label: `Phase ${nom}`, value: ({ s }) => sens(iPhases(pas(s.theta))[k]) })),
      ],
    });
  },
};
