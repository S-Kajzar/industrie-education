/* =========================================================================
   Gabarit commun des moteurs électriques de l'Atelier (industrie.education).
   Axe du moteur selon Z, face avant vers la caméra. Chaque moteur fournit :
   - son stator (aimants ou bobines dentées) et son rotor ;
   - le courant de chaque bobine, entre -1 et 1, en fonction de l'angle ;
   - l'angle du champ statorique et du champ rotorique.
   Le gabarit dessine la carcasse, l'arbre, les bobines colorées selon le courant
   (rouge : sens +, bleu : sens -), les points de courant qui circulent dans les
   spires, les lignes de champ sur la face avant et les deux flèches de champ.
   ========================================================================= */
import { HUES, D2R } from '../kit.js';

export const R_ROTOR = 0.82;      // rayon du rotor
export const R_STATOR = 0.98;     // rayon intérieur du stator (entrefer entre les deux)
export const R_EXT = 1.55;        // rayon extérieur de la carcasse
export const LONG = 1.2;          // longueur active (selon Z)
export const AVANT = LONG / 2 + 0.03;

const ROUGE = HUES.red, BLEU = HUES.blue, CUIVRE = '#d39a63';

/** Anneau extrudé selon Z, centré (carcasse, culasse). */
export function anneau(THREE, rIn, rOut, long, debut = 0, ouverture = Math.PI * 2) {
  const sh = new THREE.Shape();
  sh.absarc(0, 0, rOut, debut, debut + ouverture, false);
  if (ouverture >= Math.PI * 2 - 1e-6) {
    const trou = new THREE.Path(); trou.absarc(0, 0, rIn, 0, Math.PI * 2, true); sh.holes.push(trou);
  } else sh.absarc(0, 0, rIn, debut + ouverture, debut, true);
  return new THREE.ExtrudeGeometry(sh, { depth: long, bevelEnabled: false, curveSegments: 64 }).translate(0, 0, -long / 2);
}

/**
 * Bobine autour d'une dent orientée selon l'angle a (rad), à la distance r du centre.
 * Renvoie { groupe, mat, flux } : mat change de couleur avec le courant, flux = points de courant.
 */
export function bobine(kit, { a, r, larg = 0.34, ep = 0.2, long = LONG + 0.16, parent }) {
  const { THREE, part, toon, stream } = kit;
  const g = new THREE.Group();
  g.rotation.z = a - Math.PI / 2;            // l'axe Y local pointe vers l'extérieur
  g.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
  const mat = toon(CUIVRE);
  g.add(part(new THREE.BoxGeometry(larg, ep, long), mat, { edges: 20 }));
  parent.add(g);
  // spire : on fait le tour de la bobine (face avant, côté droit, face arrière, côté gauche)
  const x = larg / 2 + 0.02, z = long / 2 + 0.02, y = ep / 2 + 0.03;
  const pts = [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z], [-x, y, z]].map(([px, py, pz]) => new THREE.Vector3(px, py, pz));
  const flux = stream(pts, '#ffffff', { count: 14, size: 5, parent: g });
  return { groupe: g, mat, flux };
}

/**
 * Stator triphasé à 6 dents bobinées (asynchrone, brushless) : culasse, dents, bobines U, W', V, U', W, V'
 * tous les 60°. Renvoie { bobines, phases } ; phases[k] = { p: 0|1|2 (U, V, W), signe: ±1 }.
 */
export const PHASES_6 = [[0, 1], [2, -1], [1, 1], [0, -1], [2, 1], [1, -1]].map(([p, signe]) => ({ p, signe }));
export const NOMS_PHASES = ['U', 'V', 'W'];
export function statorTriphase(kit, root) {
  const { THREE, part, M } = kit;
  root.add(part(anneau(THREE, 1.3, 1.5, LONG), M.dark));
  const bobines = PHASES_6.map((_, k) => {
    const a = k * Math.PI / 3;
    const dent = part(new THREE.BoxGeometry(0.2, 1.32 - R_STATOR + 0.04, LONG), M.steel);
    dent.rotation.z = a - Math.PI / 2; dent.position.set(Math.cos(a) * (R_STATOR + 1.32) / 2, Math.sin(a) * (R_STATOR + 1.32) / 2, 0);
    root.add(dent);
    root.add(part(anneau(THREE, R_STATOR, R_STATOR + 0.07, LONG, a - 24 * Math.PI / 180, 48 * Math.PI / 180), M.steel));
    return bobine(kit, { a, r: 1.13, larg: 0.36, ep: 0.2, parent: root });
  });
  return { bobines };
}
/** Courants des 6 bobines à partir des courants des phases U, V, W. */
export const courants6 = (iuvw) => PHASES_6.map(({ p, signe }) => signe * iuvw[p]);

/** Flèche de champ (tige + pointe) dans le plan de la face avant ; tourne autour de Z. */
function fleche(kit, couleur, z) {
  const { THREE, part, toon } = kit;
  const g = new THREE.Group();
  const m = toon(couleur);
  g.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 12).translate(0, 0.45, 0), m, { edges: 0 }));
  g.add(part(new THREE.ConeGeometry(0.1, 0.24, 16).translate(0, 1.02, 0), m, { edges: 0 }));
  const pivot = new THREE.Group(); pivot.position.z = z; pivot.add(g);
  return { pivot, g };
}

/**
 * Construit le moteur. cfg :
 *   stator(ctx) -> { bobines?: [...] }      dessine aimants ou bobines du stator
 *   rotor(ctx)  -> { groupe, bobines?: [...] }  le groupe tourne de angleRotor
 *   courants(phi, s) -> [i0, i1, ...]            un courant par bobine (stator puis rotor), entre -1 et 1
 *   champStator(phi, s) -> angle (rad) ; champRotor(phi, s, angleRotor) -> angle (rad)
 *   angleRotor(theta, dt, s) -> angle (rad)      position mécanique du rotor
 *   callouts, readouts : ajoutés à ceux du gabarit
 */
export function construireMoteur(kit, { state }, cfg) {
  const { THREE, part, ghost, M, scene } = kit;
  const root = new THREE.Group();
  scene.add(root);
  const ctx = { root, state };

  // carcasse (calque « carter ») et arbre
  const carter = new THREE.Group(); root.add(carter);
  carter.add(ghost(anneau(THREE, R_EXT - 0.04, R_EXT + 0.08, LONG + 0.5)));
  const flasque = ghost(new THREE.CylinderGeometry(R_EXT + 0.08, R_EXT + 0.08, 0.08, 64).rotateX(Math.PI / 2));
  flasque.position.z = -(LONG / 2 + 0.29); carter.add(flasque);
  const pied = ghost(new THREE.BoxGeometry(2.2, 0.25, LONG + 0.3)); pied.position.y = -R_EXT - 0.2; carter.add(pied);

  const st = cfg.stator(ctx) || {};
  const ro = cfg.rotor(ctx);
  root.add(ro.groupe);
  const arbre = part(new THREE.CylinderGeometry(0.09, 0.09, LONG + 1.9, 24).rotateX(Math.PI / 2).translate(0, 0, 0.45), M.steel);
  ro.groupe.add(arbre);
  const repere = kit.markLine(0.12, 0.09); repere.position.z = LONG / 2 + 1.4; ro.groupe.add(repere);

  const bobines = [...(st.bobines || []), ...(ro.bobines || [])];

  // champ : lignes (points qui circulent du pôle N vers le pôle S) et flèches, sur la face avant
  const champ = new THREE.Group(); root.add(champ);
  const lignes = new THREE.Group(); lignes.position.z = AVANT; champ.add(lignes);
  const fluxChamp = [-0.56, -0.28, 0, 0.28, 0.56].map((y) => {
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const x = -1.25 + (2.5 * k) / 8;
      const bombe = 1 + 0.35 * (1 - (x / 1.25) ** 2);
      pts.push(new THREE.Vector3(x, y * bombe, 0));
    }
    return kit.stream(pts, HUES.ochre, { count: 16, size: 6, parent: lignes });
  });
  const fS = fleche(kit, ROUGE, AVANT + 0.06); champ.add(fS.pivot);
  const fR = fleche(kit, BLEU, AVANT + 0.1); champ.add(fR.pivot);
  fR.g.scale.setScalar(0.8);

  let couranton = true;
  const blanc = new THREE.Color('#ffffff'), cu = new THREE.Color(CUIVRE), cr = new THREE.Color(ROUGE), cb = new THREE.Color(BLEU);
  const etat = { angle: 0, courants: [] };

  function pose(theta, dt = 0, s = state) {
    const phi = theta;                                   // le gabarit lit l'angle « moteur » brut
    etat.angle = cfg.angleRotor(theta, dt, s);
    ro.groupe.rotation.z = etat.angle;
    ro.update?.(etat.angle, s);
    const I = cfg.courants(phi, s, etat.angle);
    etat.courants = I;
    const vitesse = (dt * (s.rate ?? 0)) / 600;          // vitesse visuelle des points de courant
    bobines.forEach((b, k) => {
      const i = I[k] ?? 0;
      b.mat.color.copy(cu).lerp(i >= 0 ? cr : cb, Math.min(1, Math.abs(i)));
      b.flux.mat.opacity = couranton ? Math.min(1, Math.abs(i)) : 0;
      b.flux.mat.color.copy(blanc);
      b.flux.advance(Math.sign(i) * Math.max(0.15, Math.abs(i)) * Math.min(0.05, Math.abs(vitesse) + 0.004) * (dt ? 1 : 0));
    });
    const aS = cfg.champStator(phi, s, etat.angle), aR = cfg.champRotor(phi, s, etat.angle);
    lignes.rotation.z = aS;
    fS.pivot.rotation.z = aS - Math.PI / 2;
    fR.pivot.rotation.z = aR - Math.PI / 2;
    for (const f of fluxChamp) { f.mat.opacity = 0.9; f.advance(dt ? 0.004 : 0); }
  }

  return {
    root,
    pose,
    etat,
    setLayer(key, on) {
      if (key === 'casing') carter.visible = on;
      if (key === 'champ') champ.visible = on;
      if (key === 'courant') couranton = on;
      cfg.setLayer?.(key, on);
    },
    callouts: [
      { n: 1, name: 'Carcasse', at: (v) => v.set(-R_EXT * 0.7, R_EXT * 0.72, 0.3) },
      { n: 2, name: 'Arbre', at: (v) => v.set(0, 0.09, LONG / 2 + 1.1) },
      { n: 3, name: 'Champ du stator', at: (v) => fS.g.localToWorld(v.set(0, 1.05, 0)) },
      { n: 4, name: 'Champ du rotor', at: (v) => fR.g.localToWorld(v.set(0, 1.05, 0)) },
      ...(cfg.callouts || []),
    ],
    readouts: cfg.readouts || [],
  };
}

/** Champs communs à la fiche de chaque moteur. */
export const COMMUN = {
  instances: { count: 1, label: 'Moteur', short: 'Moteur', offset: [0] },
  speeds: [200, 60, 12],
  speed: 60,
  layers: [{ key: 'casing', label: 'Carcasse', on: true }, { key: 'champ', label: 'Champ', on: true }, { key: 'courant', label: 'Courant', on: true }],
  view: { target: [0, 0, 0.3], dir: [1.3, 1.0, 5.5], radius: 2.2, radiusCompact: 2.8, radiusFigure: 2.2, minDist: 3, maxDist: 20,
    box: [[-1.7, -1.9, -1.0], [1.7, 1.7, 2.1]] },
  compactCallouts: [2, 3, 4],
};

export { D2R };
