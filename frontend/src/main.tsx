import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { env } from './config/env'
import App from './app/App.tsx'
import { AppErrorBoundary } from './app/AppErrorBoundary'
import './styles/index.css'

void env.apiUrl

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('No se encontró el elemento raíz #root')
}

createRoot(rootElement).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
)
