import './i18n/i18n'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import './index.css'
import App from './App.jsx'

import { DischargeProvider } from './context/DischargeContext.jsx'
import { RoleProvider } from './context/RoleContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <RoleProvider>
          <DischargeProvider>
            <App />
          </DischargeProvider>
        </RoleProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>
)