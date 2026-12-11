import BeautyFood from './BeautyFood.jsx'
import SkinLab from './SkinLab.jsx'
import Intelligence from './Intelligence.jsx'
import { useEffect, useState } from 'react'
import Closet from './Closet.jsx'

export default function App() {
  const [screen, setScreen] = useState('closet')
  const [installPrompt, setInstallPrompt] = useState(null)
  const [offlineReady, setOfflineReady] = useState(false)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true)

  useEffect(() => {
    const ready = () => setOfflineReady(true)
    const prompt = (event) => { event.preventDefault(); setInstallPrompt(event) }
    const installedHandler = () => { setInstalled(true); setInstallPrompt(null) }
    window.addEventListener('bloom:offline-ready', ready)
    window.addEventListener('beforeinstallprompt', prompt)
    window.addEventListener('appinstalled', installedHandler)
    if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistration().then((registration) => {
      if (registration?.active) setOfflineReady(true)
    }).catch(() => {})
    return () => {
      window.removeEventListener('bloom:offline-ready', ready)
      window.removeEventListener('beforeinstallprompt', prompt)
      window.removeEventListener('appinstalled', installedHandler)
    }
  }, [])

  async function install() {
    if (!installPrompt) return
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="wordmark" href={import.meta.env.BASE_URL} aria-label="Bloom, início">
          <img src={`${import.meta.env.BASE_URL}flower.svg`} alt="" width="32" height="32" />
          <span>bloom</span>
        </a>
        <span className="edition">SEU MOMENTO DE CUIDADO</span>
        <span className="heart" aria-hidden="true">♡</span>
      </header>
      <nav className="app-navigation" aria-label="Navegação principal">
        <button type="button" aria-current={screen === 'closet' ? 'page' : undefined} onClick={() => setScreen('closet')}>Meu armário</button>
        <button type="button" aria-current={screen === 'ai' ? 'page' : undefined} onClick={() => setScreen('ai')}>Inteligência</button>
        <button type="button" aria-current={screen === 'skin' ? 'page' : undefined} onClick={() => setScreen('skin')}>Skin Lab</button>
        <button type="button" aria-current={screen === 'food' ? 'page' : undefined} onClick={() => setScreen('food')}>Beauty Food</button>
      </nav>
      <main>
        <section className="welcome" aria-labelledby="title">
          <span className="eyebrow">BELEZA QUE FLORESCE EM VOCÊ</span>
          <h1 id="title">Bloom<span aria-hidden="true">.</span></h1>
          <p className="tagline" lang="en">Beauty starts from within.</p>
          <p className="intro">Um cantinho para a sua beleza.<br />Do seu jeito, no seu tempo.</p>
        </section>
        <div hidden={screen !== 'closet'}>
        <Closet>
          <div className="empty-state">
            <div className="illustration" aria-hidden="true">
              <span className="sparkle sparkle-one">✧</span>
              <svg viewBox="0 0 160 160" fill="none">
                <rect x="35" y="22" width="90" height="116" rx="40" fill="#FFFCF7" stroke="#9D7C65" strokeWidth="2" />
                <path d="M80 24v112M37 97h86" stroke="#9D7C65" strokeWidth="2" />
                <path d="M49 138v8m62-8v8" stroke="#9D7C65" strokeWidth="3" strokeLinecap="round" />
                <circle cx="70" cy="78" r="3" fill="#743B52" /><circle cx="90" cy="78" r="3" fill="#743B52" />
                <rect x="49" y="105" width="18" height="22" rx="4" fill="#F2D4DC" />
                <path d="M54 105v-5h8v5" stroke="#9D7C65" strokeWidth="2" />
                <rect x="94" y="111" width="17" height="16" rx="3" fill="#A4824A" />
                <path d="M98 111v-7h9v7" stroke="#9D7C65" strokeWidth="2" />
              </svg>
              <span className="sparkle sparkle-two">✧</span>
            </div>
            <h3>Seu armário de beleza está vazio</h3>
            <p>Um espaço especial para os seus favoritos.<br />Toda rotina de cuidado tem um começo.</p>
            <span className="little-flower" aria-hidden="true">✿</span>
          </div>
        </Closet>
        </div>
        {screen === 'ai' && <Intelligence />}
        {screen === 'skin' && <SkinLab />}
        {screen === 'food' && <BeautyFood />}
        {!installed && <aside className="install-card" aria-label="Instalação do aplicativo">
          <div><h2>Seu Bloom, sempre por perto</h2><p>Tenha este cantinho na sua tela inicial.</p></div>
          {installPrompt ? <button onClick={install}>Instalar Bloom <span aria-hidden="true">↗</span></button> : <details><summary>Como instalar</summary><p>No iPhone ou iPad, abra no Safari, toque em Compartilhar e em “Adicionar à Tela de Início”. No Android ou computador, procure “Instalar aplicativo” ou “Adicionar à tela inicial” no menu do navegador.</p></details>}
        </aside>}
        <p className="offline-status" role="status">{offlineReady ? 'Pronto para florescer, mesmo sem internet.' : 'Um pouco de cuidado. Um momento só seu.'}</p>
      </main>
      <footer><span aria-hidden="true">✿</span> Floresça no seu próprio tempo.</footer>
    </div>
  )
}
