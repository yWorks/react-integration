import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './license.ts'
import '@yfiles/react-integration/style.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
