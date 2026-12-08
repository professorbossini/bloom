import React from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)
registerSW({
  onOfflineReady() { window.dispatchEvent(new Event('bloom:offline-ready')) },
  onRegisterError(error) { console.error('Não foi possível preparar o Bloom para uso offline.', error) },
})
