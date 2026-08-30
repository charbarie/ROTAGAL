import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'

const basePath = import.meta.env.BASE_URL.replace(/\/+$/, '')
const currentPath = window.location.pathname.replace(/\/+$/, '')
const currentHash = window.location.hash.replace(/^#\/?/, '').replace(/\/+$/, '')
const isCargaRoute =
  currentPath === `${basePath}/carga` || currentPath === '/carga' || currentHash === 'carga'
// Esta entrada sólo selecciona la aplicación; no participa del hot reload de componentes.
// eslint-disable-next-line react-refresh/only-export-components
const CargaApp = lazy(() =>
  import('./carga/CargaApp').then((module) => ({ default: module.CargaApp })),
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isCargaRoute ? (
      <Suspense fallback={null}>
        <CargaApp />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
