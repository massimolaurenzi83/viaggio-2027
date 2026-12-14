import { createHashRouter } from 'react-router'
import Home from './pagine/Home'

export const router = createHashRouter([
  { path: '/', element: <Home nome="viaggiatore" /> },
])
