import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import hindi from './hindi'

// Pehle se saved language 'or' ya 'bn' ho to use English maan lo
const saved = localStorage.getItem('dischargex-language')

i18n.use(initReactI18next).init({
  resources: { hi: { translation: hindi } },
  lng: saved === 'hi' ? 'hi' : 'en',
  fallbackLng: 'en',
  keySeparator: false, // keys mein '.' hai
  nsSeparator: false,  // keys mein ':' hai
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', (language) => {
  localStorage.setItem('dischargex-language', language)
  document.documentElement.lang = language
})

export default i18n