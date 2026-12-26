import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { describeDocument } from './hooks/useLanguage'
import './styles/global.scss'

describeDocument()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
