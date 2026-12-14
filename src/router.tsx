import { createHashRouter } from 'react-router'
import Home from './pagine/Home'
import Invito from './pagine/Invito'
import Accedi from './pagine/Accedi'
import Installa from './pagine/Installa'
import Protetta from './componenti/Protetta'

export const router = createHashRouter([
  { path: '/', element: <Protetta>{(p) => <Home nome={p.nome} />}</Protetta> },
  { path: '/invito/:codice', element: <Invito /> },
  { path: '/accedi', element: <Accedi /> },
  { path: '/installa', element: <Installa /> },
])
