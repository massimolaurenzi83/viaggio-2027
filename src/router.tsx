import { createHashRouter } from 'react-router'
import Home from './pagine/Home'
import Invito from './pagine/Invito'
import Accedi from './pagine/Accedi'
import Installa from './pagine/Installa'
import Catalogo from './pagine/Catalogo'
import Scheda from './pagine/Scheda'
import Crediti from './pagine/Crediti'
import Trailer from './pagine/Trailer'
import ChiSei from './pagine/ChiSei'
import Vota from './pagine/Vota'
import Classifica from './pagine/Classifica'
import MieiVoti from './pagine/MieiVoti'
import Admin from './pagine/Admin'
import Itinerario from './pagine/Itinerario'
import Giorno from './pagine/Giorno'
import Attivita from './pagine/Attivita'
import Prenotazioni from './pagine/Prenotazioni'
import Passaporto from './pagine/Passaporto'
import Album from './pagine/Album'
import InViaggio from './pagine/InViaggio'
import IlNostroViaggio from './pagine/IlNostroViaggio'
import Punti from './pagine/Punti'
import Parole from './pagine/Parole'
import Bingo from './pagine/Bingo'
import ColonnaSonora from './pagine/ColonnaSonora'
import NuovaPrenotazione from './pagine/NuovaPrenotazione'
import Consiglio from './pagine/Consiglio'
import Pronti from './pagine/Pronti'
import Cartolina from './pagine/Cartolina'
import Protetta from './componenti/Protetta'

export const router = createHashRouter([
  { path: '/', element: <Protetta>{(p) => <Home nome={p.nome} isAdmin={p.isAdmin} />}</Protetta> },
  { path: '/trailer', element: <Protetta primaApertura>{() => <Trailer />}</Protetta> },
  { path: '/chi-sei', element: <Protetta primaApertura>{() => <ChiSei />}</Protetta> },
  { path: '/vota/:paese', element: <Protetta>{() => <Vota />}</Protetta> },
  { path: '/classifica/:paese', element: <Protetta>{() => <Classifica />}</Protetta> },
  { path: '/miei-voti/:paese', element: <Protetta>{() => <MieiVoti />}</Protetta> },
  { path: '/admin', element: <Protetta>{() => <Admin />}</Protetta> },
  { path: '/itinerario/:paese', element: <Protetta>{() => <Itinerario />}</Protetta> },
  { path: '/giorno/:paese/:n', element: <Protetta>{() => <Giorno />}</Protetta> },
  { path: '/attivita', element: <Protetta>{() => <Attivita />}</Protetta> },
  { path: '/passaporto', element: <Protetta>{() => <Passaporto />}</Protetta> },
  { path: '/album', element: <Protetta>{() => <Album />}</Protetta> },
  { path: '/in-viaggio', element: <Protetta>{() => <InViaggio />}</Protetta> },
  { path: '/il-nostro-viaggio', element: <Protetta>{() => <IlNostroViaggio />}</Protetta> },
  { path: '/punti', element: <Protetta>{() => <Punti />}</Protetta> },
  { path: '/parole', element: <Protetta>{() => <Parole />}</Protetta> },
  { path: '/bingo', element: <Protetta>{() => <Bingo />}</Protetta> },
  { path: '/colonna-sonora/:paese', element: <Protetta>{() => <ColonnaSonora />}</Protetta> },
  { path: '/prenotazioni', element: <Protetta>{() => <Prenotazioni />}</Protetta> },
  { path: '/prenotazioni/nuova', element: <Protetta>{() => <NuovaPrenotazione />}</Protetta> },
  { path: '/luoghi/:paese', element: <Protetta>{() => <Catalogo />}</Protetta> },
  { path: '/luogo/:slug', element: <Protetta>{() => <Scheda />}</Protetta> },
  { path: '/consiglio/:id', element: <Protetta>{() => <Consiglio />}</Protetta> },
  { path: '/pronti', element: <Protetta>{(p) => <Pronti partecipante={p} />}</Protetta> },
  { path: '/cartolina', element: <Protetta>{(p) => <Cartolina partecipante={p} />}</Protetta> },
  { path: '/crediti', element: <Protetta>{() => <Crediti />}</Protetta> },
  { path: '/invito/:codice', element: <Invito /> },
  { path: '/accedi', element: <Accedi /> },
  { path: '/installa', element: <Installa /> },
])
