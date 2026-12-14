import type { Sezione, VoceElenco } from './tipi'

/** I 91 luoghi del voto: New York dallo SPEC (senza "???"), Messico dalla checklist (tutte e 60 le voci). */

const NY_LUOGHI: [string, string][] = [
  ['moma', 'MoMA'],
  ['national-geographic-encounter', 'National Geographic Encounter'],
  ['madame-tussauds', 'Madame Tussauds'],
  ['ground-zero-9-11-memorial', 'Ground Zero e 9/11 Memorial'],
  ['broadway', 'Broadway (spettacolo)'],
  ['wall-street-toro', 'Wall Street e il Toro'],
  ['statua-della-liberta-ellis-island', 'Statua della Libertà ed Ellis Island'],
  ['upper-east-side-gossip-girl', 'Upper East Side (Gossip Girl)'],
  ['central-park', 'Central Park (Friends)'],
  ['caserma-ghostbusters', 'Caserma dei Ghostbusters'],
  ['empire-state-building', 'Empire State Building'],
  ['messa-gospel-harlem', 'Messa gospel ad Harlem'],
  ['chinatown-little-italy', 'Chinatown e Little Italy'],
  ['ponte-di-brooklyn', 'Ponte di Brooklyn'],
  ['top-of-the-rock', 'Top of the Rock'],
  ['rockefeller-center', 'Rockefeller Center'],
  ['times-square', 'Times Square'],
  ['coney-island', 'Coney Island'],
  ['madison-square-garden', 'Madison Square Garden'],
  ['escape-room', 'Escape room'],
]

const NY_CIBI: [string, string][] = [
  ['burger-joint', 'Burger Joint'],
  ['virgils-bbq', "Virgil's BBQ"],
  ['crumbl-cookies', 'Crumbl Cookies'],
  ['raising-canes', "Raising Cane's"],
  ['shake-shack', 'Shake Shack'],
  ['pizza', 'Pizza newyorkese'],
  ['pastrami', 'Pastrami'],
  ['dunkin-donuts', "Dunkin' Donuts"],
  ['tgi-fridays', 'TGI Fridays'],
  ['five-guys', 'Five Guys'],
  ['mcdonalds', "McDonald's"],
]

const MX: [string, string][] = [
  ['cancun-zona-hotelera', 'Cancún – Zona Hotelera e spiagge'],
  ['musa-museo-subacqueo', 'MUSA – Museo Subacqueo'],
  ['isla-mujeres', 'Isla Mujeres'],
  ['isla-contoy', 'Isla Contoy'],
  ['holbox', 'Holbox'],
  ['squalo-balena', 'Nuotata con lo squalo balena'],
  ['coco-bongo', 'Coco Bongo'],
  ['puerto-morelos', 'Puerto Morelos'],
  ['ruta-de-los-cenotes', 'Ruta de los Cenotes (Puerto Morelos)'],
  ['playa-del-carmen', 'Playa del Carmen e la Quinta Avenida'],
  ['cozumel', 'Cozumel'],
  ['xcaret', 'Parco Xcaret'],
  ['xel-ha', 'Xel-Há'],
  ['xplor-xenses-xavage', 'Xplor, Xenses e Xavage'],
  ['akumal', 'Akumal'],
  ['cenote-dos-ojos', 'Cenote Dos Ojos e Sac Actun'],
  ['tulum-zona-archeologica', 'Zona archeologica di Tulum'],
  ['tulum-paese-spiagge', 'Tulum paese e spiagge'],
  ['gran-cenote', 'Gran Cenote'],
  ['cenote-calavera-car-wash', 'Cenote Calavera e Car Wash (Aktun Ha)'],
  ['coba', 'Cobá'],
  ['cenote-di-coba', 'Cenote di Cobá (Choo-Ha, Tamcach-Ha, Multum-Ha)'],
  ['sian-kaan-muyil', "Riserva di Sian Ka'an e Muyil"],
  ['laguna-bacalar', 'Laguna di Bacalar'],
  ['valladolid', 'Valladolid'],
  ['cenote-zaci', 'Cenote Zací'],
  ['cenote-suytun', 'Cenote Suytun'],
  ['cenote-oxman', 'Cenote Oxman (Hacienda San Lorenzo)'],
  ['ek-balam-xcanche', "Ek Balam e cenote X'Canché"],
  ['chichen-itza', 'Chichén Itzá'],
  ['chichen-itza-spettacolo', 'Spettacolo serale di luci a Chichén Itzá'],
  ['cenote-ik-kil', 'Cenote Ik Kil'],
  ['cenote-saamal', 'Cenote Saamal (Hacienda Selva Maya)'],
  ['izamal', 'Izamal'],
  ['rio-lagartos', 'Río Lagartos'],
  ['las-coloradas', 'Las Coloradas'],
  ['el-cuyo', 'El Cuyo'],
  ['merida', 'Mérida'],
  ['cenote-homun', 'Cenote di Homún'],
  ['uxmal-ruta-puuc', 'Uxmal e la Ruta Puuc'],
  ['celestun', 'Celestún'],
  ['campeche', 'Campeche'],
  ['temazcal', 'Temazcal'],
  ['cucina-yucateca', 'Lezione di cucina yucateca'],
  ['catamarano-isla-mujeres', 'Catamarano Cancún – Isla Mujeres'],
  ['quad-giungla', 'Tour in quad nella giungla con cenote'],
  ['immersioni-sub', 'Immersioni nei cenote o a Cozumel'],
  ['tequila-mezcal', 'Degustazione di tequila e mezcal'],
  ['tartarughe-uova', 'Tartarughe che depongono le uova'],
  ['cochinita-pibil', 'Cochinita pibil'],
  ['tacos-al-pastor', 'Tacos al pastor'],
  ['panuchos-salbutes', 'Panuchos e salbutes'],
  ['sopa-de-lima', 'Sopa de lima'],
  ['poc-chuc', 'Poc chuc'],
  ['papadzules', 'Papadzules'],
  ['ceviche-aguachile', 'Ceviche e aguachile'],
  ['marquesitas', 'Marquesitas'],
  ['churros', 'Churros con cioccolata'],
  ['mercato-28-cancun', 'Mercato 28 di Cancún'],
  ['cena-cenote-hacienda', 'Cena in un cenote o in una hacienda'],
]

/** Ultimo numero di ogni sezione della checklist del Messico. */
const FINE_SEZIONE: [number, Sezione][] = [[7, 'A'], [16, 'B'], [24, 'C'], [37, 'D'], [42, 'E'], [49, 'F'], [60, 'G']]

export const TITOLI_SEZIONE: Record<Sezione, string> = {
  A: 'Cancún e isole del nord',
  B: 'Riviera Maya',
  C: "Tulum, Cobá e Sian Ka'an",
  D: 'Entroterra fino a Chichén Itzá',
  E: 'Oltre Chichén Itzá',
  F: 'Esperienze',
  G: 'Da mangiare',
}

function sezioneDi(numero: number): Sezione {
  return FINE_SEZIONE.find(([fine]) => numero <= fine)![1]
}

export const ELENCO: VoceElenco[] = [
  ...NY_LUOGHI.map(([slug, nome]): VoceElenco => ({ slug, nome, paese: 'ny', categoria: 'luogo' })),
  ...NY_CIBI.map(([slug, nome]): VoceElenco => ({ slug, nome, paese: 'ny', categoria: 'cibo' })),
  ...MX.map(([slug, nome], i): VoceElenco => {
    const numero = i + 1
    const sezione = sezioneDi(numero)
    return { slug, nome, paese: 'mx', categoria: sezione === 'G' ? 'cibo' : 'luogo', sezione, numero }
  }),
]
