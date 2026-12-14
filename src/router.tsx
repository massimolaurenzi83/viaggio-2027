import { createHashRouter } from 'react-router'
import Home from './pagine/Home'
import Invito from './pagine/Invito'
import Accedi from './pagine/Accedi'
import Installa from './pagine/Installa'
import Catalogo from './pagine/Catalogo'
import Scheda from './pagine/Scheda'
import Crediti from './pagine/Crediti'
import Protetta from './componenti/Protetta'

export const router = createHashRouter([
  { path: '/', element: <Protetta>{(p) => <Home nome={p.nome} />}</Protetta> },
  { path: '/luoghi/:paese', element: <Protetta>{() => <Catalogo />}</Protetta> },
  { path: '/luogo/:slug', element: <Protetta>{() => <Scheda />}</Protetta> },
  { path: '/crediti', element: <Protetta>{() => <Crediti />}</Protetta> },
  { path: '/invito/:codice', element: <Invito /> },
  { path: '/accedi', element: <Accedi /> },
  { path: '/installa', element: <Installa /> },
])
