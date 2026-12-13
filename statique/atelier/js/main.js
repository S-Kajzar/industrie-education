import { createSheet } from './sheet.js';

// Maquette demandée : ?m=moteur|pompe (liste fermée), sinon <body data-mechanism>.
const MAQUETTES = { moteur: 'engine', pompe: 'pump', 'moteur-cc': 'moteur-cc', asynchrone: 'moteur-asynchrone', brushless: 'moteur-brushless' };
const q = new URLSearchParams(location.search);
const name = MAQUETTES[q.get('m')] || MAQUETTES[document.body.dataset.mechanism] || 'engine';
const { default: mech } = await import(`./mechanisms/${name}.js`);
createSheet(mech);
