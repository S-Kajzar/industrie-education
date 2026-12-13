/* Moteur asynchrone triphasé à cage d'écureuil, 2 pôles, 50 Hz (Atelier). */
import { HUES, mod } from '../kit.js';
import { construireMoteur, anneau, statorTriphase, courants6, NOMS_PHASES, COMMUN, R_ROTOR, LONG, D2R } from './moteur-elec.js';

const BARRES = 16;
const glissement = (charge) => 0.01 + 0.07 * charge;       // à vide 1 %, en charge nominale 8 %
const iPhases = (thetaE) => [0, 120, 240].map((d) => Math.cos((thetaE - d) * D2R));
const fmt = (i) => (Math.abs(i) < 0.05 ? '0' : `${i > 0 ? '+' : '−'}${Math.abs(i).toFixed(2)}`);

export default {
  id: 'moteur-asynchrone',
  meta: {
    pageTitle: 'Moteur asynchrone : maquette 3D',
    fig: 'Fig. 04',
    caption: 'Moteur asynchrone triphasé · 2 pôles · cage d’écureuil · 50 Hz',
    title: 'Comment un <em>moteur asynchrone</em> court après son champ tournant',
    lede: 'Trois courants décalés créent un champ qui tourne. La cage, entraînée par les courants qu’il y induit, tourne un peu moins vite : c’est le glissement.',
    titleBlock: { title: 'Moteur asynchrone triphasé', dwg: 'MEL-AS-004' },
    alt: 'Coupe 3D interactive d’un moteur asynchrone à cage',
    layout: 'sheet',
  },
  cycle: 360,
  start: 20,
  phases: [
    { name: 'Phase U au maximum', nick: 'U', list: 'U max', short: 'U MAX', key: 'U', color: HUES.red,
      text: 'Le courant de la phase U est au plus haut : le champ du stator (flèche rouge) pointe vers les bobines U. Les phases V et W, décalées d’un tiers de période, prennent le relais.' },
    { name: 'Phase V au maximum', nick: 'V', list: 'V max', short: 'V MAX', key: 'V', color: HUES.ochre,
      text: 'Un tiers de période plus tard, c’est V qui domine : le champ a tourné de 120°. Il tourne ainsi à la vitesse de synchronisme, 3000 tr/min à 50 Hz pour 2 pôles.' },
    { name: 'Phase W au maximum', nick: 'W', list: 'W max', short: 'W MAX', key: 'W', color: HUES.blue,
      text: 'Le champ balaie la cage, plus vite qu’elle : des courants sont induits dans les barres (en couleur). Ils créent le couple. Plus la charge est forte, plus le rotor glisse derrière le champ.' },
  ],
  ...COMMUN,
  instances: { ...COMMUN.instances, offset: [-60] },
  driver: {
    inputLabel: 'Charge',
    inputHint: 'Couple résistant sur l’arbre : plus il est grand, plus le rotor glisse derrière le champ tournant.',
    input: 0.5,
    target: () => 3000,                                      // le champ tourne toujours au synchronisme
    inputFormat: (x) => `g = ${(glissement(x) * 100).toFixed(1)} %`,
    inertia: 1.2,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  gauge: { max: 3200, red: 3000, minor: 100, major: 500, tick: (v) => v / 1000, label: 'x1000 TR/MIN', unit: 'tr/min',
    value: (s) => s.rate * (1 - glissement(s.input)), readout: (v) => Math.round(v) },
  chart: { label: 'Champ tournant', note: 'Une période électrique = un tour du champ (2 pôles). Glissez pour faire défiler.', markers: [] },
  fiche: {
    titre: 'Moteur asynchrone',
    avantages: ['Robuste et sans contact glissant : presque aucun entretien.', 'Bon marché, branché directement sur le réseau triphasé.', 'Vitesse réglable avec un variateur de fréquence.'],
    inconvenients: ['Vitesse liée à la fréquence du réseau sans variateur.', 'Fort appel de courant au démarrage direct.', 'Rendement et couple à basse vitesse inférieurs à un moteur à aimants.'],
    usages: ['Pompes, ventilateurs, compresseurs.', 'Convoyeurs, machines-outils, levage.', 'Environ les deux tiers de l’électricité consommée par l’industrie passent par des moteurs, en majorité asynchrones.'],
  },

  build(kit, ctx) {
    const { THREE, part, toon, M } = kit;
    let angleRotor = 0, dernier = null, cage = null;
    const barres = [];
    const cu = new THREE.Color('#d39a63'), cr = new THREE.Color(HUES.red), cb = new THREE.Color(HUES.blue);
    return construireMoteur(kit, ctx, {
      stator: ({ root }) => statorTriphase(kit, root),
      rotor() {
        const g = new THREE.Group();
        g.add(part(new THREE.CylinderGeometry(R_ROTOR - 0.03, R_ROTOR - 0.03, LONG, 48).rotateX(Math.PI / 2), M.dark));
        for (let k = 0; k < BARRES; k++) {
          const a = (k / BARRES) * Math.PI * 2;
          const mat = toon('#d39a63');
          const b = part(new THREE.CylinderGeometry(0.045, 0.045, LONG + 0.1, 10).rotateX(Math.PI / 2), mat, { edges: 0 });
          b.position.set(Math.cos(a) * (R_ROTOR - 0.01), Math.sin(a) * (R_ROTOR - 0.01), 0); g.add(b);
          barres.push({ a, mat });
        }
        for (const z of [-1, 1]) {
          const bague = part(anneau(THREE, R_ROTOR - 0.12, R_ROTOR + 0.04, 0.08), M.copper);
          bague.position.z = z * (LONG / 2 + 0.06); g.add(bague);
        }
        cage = g;
        return {
          groupe: g,
          update(ang, s) {
            // courant induit dans chaque barre : maximal sous le champ, proportionnel au glissement
            const champ = s.theta * D2R, force = Math.min(1, glissement(s.input) / 0.05);
            for (const b of barres) {
              const i = Math.sin(b.a + ang - champ) * force;
              b.mat.color.copy(cu).lerp(i >= 0 ? cr : cb, Math.min(1, Math.abs(i)));
            }
          },
        };
      },
      angleRotor(theta, dt, s) {
        if (dernier === null) angleRotor = theta * D2R;
        else angleRotor += (theta - dernier) * D2R * (1 - glissement(s.input));
        dernier = theta;
        return angleRotor;
      },
      courants: (phi) => courants6(iPhases(phi)),
      champStator: (phi) => phi * D2R,
      champRotor: (phi) => phi * D2R - Math.PI / 2 - 0.25,
      callouts: [
        { n: 5, name: 'Bobine U', at: (v) => v.set(1.13, 0, LONG / 2 + 0.08) },
        { n: 6, name: 'Stator feuilleté', at: (v) => v.set(-1.4, -0.3, LONG / 2) },
        { n: 7, name: 'Barre de la cage', at: (v) => cage.localToWorld(v.set(0, R_ROTOR, LONG / 2 + 0.05)) },
        { n: 8, name: 'Anneau de court-circuit', at: (v) => cage.localToWorld(v.set(-R_ROTOR, 0, LONG / 2 + 0.1)) },
      ],
      readouts: [
        { label: 'Angle du champ', value: ({ s }) => `${Math.round(mod(s.theta, 360))}°` },
        ...NOMS_PHASES.map((nom, k) => ({ label: `Courant ${nom}`, value: ({ s }) => fmt(iPhases(s.theta)[k]) })),
        { label: 'Glissement', value: ({ s }) => ({ text: `${(glissement(s.input) * 100).toFixed(1)} %`, cls: s.input > 0.8 ? 'hot' : 'on' }) },
      ],
    });
  },
};
