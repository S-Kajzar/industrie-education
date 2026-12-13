/* Moteur à courant continu à aimants permanents, rotor à 3 dents : collecteur et balais (Atelier). */
import { HUES, mod } from '../kit.js';
import { construireMoteur, anneau, bobine, COMMUN, R_ROTOR, R_STATOR, LONG, D2R } from './moteur-elec.js';

const BASES = [90, 210, 330];                         // axes des 3 dents dans le repère du rotor (degrés)
const ZONE = 0.12;                                    // |sin| sous lequel la bobine est court-circuitée par un balai
const Z_COLL = LONG / 2 + 0.55;                       // position du collecteur sur l'arbre
const courant = (aDeg) => { const s = Math.sin(aDeg * D2R); return Math.abs(s) < ZONE ? 0 : -Math.sign(s); };
const nomSens = (i) => (i > 0 ? { text: 'sens +', cls: 'hot' } : i < 0 ? { text: 'sens -', cls: 'on' } : 'commutée');

export default {
  id: 'moteur-cc',
  meta: {
    pageTitle: 'Moteur à courant continu : maquette 3D',
    fig: 'Fig. 03',
    caption: 'Moteur CC · aimants permanents · rotor 3 dents · collecteur',
    title: 'Comment un <em>moteur à courant continu</em> entretient sa rotation',
    lede: 'Le collecteur inverse le courant dans chaque bobine au bon moment : le champ du rotor reste en avance sur celui des aimants.',
    titleBlock: { title: 'Moteur à courant continu', dwg: 'MEL-CC-003' },
    alt: 'Coupe 3D interactive d’un moteur à courant continu',
    layout: 'sheet',
  },
  cycle: 60,
  start: 10,
  bounds: () => [0, 46],
  phases: [
    { name: 'Couple moteur', nick: 'couple', list: 'Couple', short: 'COUPLE', key: 'Couple', color: HUES.red,
      text: 'Deux bobines sont alimentées par les balais. Leur champ (flèche bleue) est en retard d’un quart de tour sur celui des aimants (flèche rouge) : le rotor est attiré et tourne.' },
    { name: 'Commutation', nick: 'commutation', list: 'Commutation', short: 'COMMUTATION', key: 'Commutation', color: HUES.ochre,
      text: 'Un balai passe d’une lame du collecteur à la suivante : la bobine concernée est court-circuitée puis repart en sens inverse. Le champ du rotor garde ainsi sa position, la rotation continue.' },
  ],
  ...COMMUN,
  instances: { ...COMMUN.instances, offset: [37] },
  driver: {
    inputLabel: 'Tension d’alimentation',
    inputHint: 'La vitesse d’un moteur CC est à peu près proportionnelle à sa tension.',
    input: 0.5,
    target: (x) => 3000 * x,
    inputFormat: (x) => `${(12 * x).toFixed(1)} V`,
    inertia: 1.2,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  gauge: { max: 3000, red: 2600, minor: 100, major: 500, tick: (v) => v / 1000, label: 'x1000 TR/MIN', unit: 'tr/min',
    value: (s) => s.rate, readout: (v) => Math.round(v / 10) * 10 },
  chart: { label: 'Commutation', note: 'Six commutations par tour avec 3 lames : glissez pour faire défiler.', markers: [] },
  fiche: {
    titre: 'Moteur à courant continu',
    avantages: ['Commande très simple : la vitesse suit la tension, le sens s’inverse en croisant les fils.', 'Fort couple au démarrage.', 'Électronique de commande bon marché (hacheur, pont en H).'],
    inconvenients: ['Balais et collecteur s’usent : entretien, durée de vie limitée.', 'Étincelles et parasites électriques au collecteur.', 'Vitesse et puissance limitées par la commutation mécanique.'],
    usages: ['Petits appareils sur pile ou batterie, jouets, modélisme.', 'Essuie-glace, lève-vitre, démarreur automobile.', 'Outillage d’entrée de gamme, maquettes pédagogiques.'],
  },

  build(kit, ctx) {
    const { THREE, part, toon, M } = kit;
    let commut = null;
    return construireMoteur(kit, ctx, {
      stator({ root }) {
        // culasse et deux aimants : pôle N à gauche (rouge), pôle S à droite (bleu)
        root.add(part(anneau(THREE, 1.32, 1.5, LONG), M.dark));
        const n = part(anneau(THREE, R_STATOR, 1.32, LONG, 125 * D2R, 110 * D2R), toon(HUES.red));
        const s = part(anneau(THREE, R_STATOR, 1.32, LONG, -55 * D2R, 110 * D2R), toon(HUES.blue));
        root.add(n, s);
        // balais, fixes, de part et d'autre du collecteur
        for (const sx of [-1, 1]) {
          const b = part(new THREE.BoxGeometry(0.16, 0.1, 0.14), M.dark);
          b.position.set(sx * 0.29, 0, Z_COLL); root.add(b);
        }
        return {};
      },
      rotor() {
        const g = new THREE.Group();
        g.add(part(new THREE.CylinderGeometry(0.26, 0.26, LONG, 32).rotateX(Math.PI / 2), M.steel));
        const bobines = BASES.map((b) => {
          const a = b * D2R;
          const dent = part(new THREE.BoxGeometry(0.16, R_ROTOR - 0.3, LONG), M.steel);
          dent.rotation.z = a - Math.PI / 2; dent.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0); g.add(dent);
          g.add(part(anneau(THREE, R_ROTOR - 0.12, R_ROTOR, LONG, a - 38 * D2R, 76 * D2R), M.steel));
          return bobine(kit, { a, r: 0.48, larg: 0.3, ep: 0.2, parent: g });
        });
        // collecteur : 3 lames de cuivre séparées par un isolant
        for (const b of BASES) {
          const lame = part(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 24, 1, false, 0, 106 * D2R).rotateX(Math.PI / 2), M.copper);
          lame.rotation.z = (b - 53 + 90) * D2R; lame.position.z = Z_COLL; g.add(lame);
        }
        commut = g;
        return { groupe: g, bobines };
      },
      angleRotor: (theta) => theta * D2R,
      courants: (phi) => BASES.map((b) => courant(phi + b)),
      champStator: () => 0,
      champRotor: (phi) => {
        let x = 0, y = 0;
        for (const b of BASES) { const i = courant(phi + b); x += i * Math.cos((phi + b) * D2R); y += i * Math.sin((phi + b) * D2R); }
        return Math.atan2(y, x);
      },
      callouts: [
        { n: 5, name: 'Aimant pôle N', at: (v) => v.set(-1.15, 0.2, LONG / 2) },
        { n: 6, name: 'Aimant pôle S', at: (v) => v.set(1.15, -0.2, LONG / 2) },
        { n: 7, name: 'Bobine du rotor', at: (v) => commut.localToWorld(v.set(0, 0.48, LONG / 2 + 0.08)) },
        { n: 8, name: 'Collecteur', at: (v) => v.set(0, 0.2, Z_COLL) },
        { n: 9, name: 'Balai', at: (v) => v.set(0.37, 0.05, Z_COLL) },
      ],
      readouts: [
        { label: 'Angle du rotor', value: ({ s }) => `${Math.round(mod(s.theta, 360))}°` },
        ...['A', 'B', 'C'].map((nom, k) => ({ label: `Bobine ${nom}`, value: ({ s }) => nomSens(courant(s.theta + BASES[k])) })),
      ],
    });
  },
};
