import { useEffect, useRef, useState } from 'react'
import { AI_SETTINGS_KEY, readAISettings, serverAddress, testAI } from './intelligence.js'

export default function Intelligence() {
  const [initial] = useState(() => {
    try { return { ...readAISettings(window.localStorage), error: '' } }
    catch { return { server: '', code: '', error: 'Não foi possível ler as configurações salvas. Preencha os campos novamente.' } }
  })
  const [server, setServer] = useState(initial.server)
  const [code, setCode] = useState(initial.code)
  const [error, setError] = useState(initial.error)
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef(null)
  useEffect(() => () => request.current?.abort(), [])
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    setError(''); setAnswer('')
    let settings
    try {
      settings = { server: serverAddress(server), code }
      if (!code || code.length > 256) throw new Error('Informe o código de acesso, com até 256 caracteres.')
    } catch (error) { setError(error.message); return }
    try { window.localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings)) }
    catch { setError('Não foi possível salvar as configurações neste aparelho. Verifique o armazenamento do navegador.'); return }
    if (!navigator.onLine) { setError('Configurações salvas. Conecte-se à internet para testar a inteligência artificial.'); return }
    setServer(settings.server); setBusy(true)
    const controller = new AbortController()
    request.current = controller
    const timer = setTimeout(() => controller.abort(), 30000)
    try { setAnswer(await testAI(settings, fetch, controller.signal)) }
    catch (error) { setError(controller.signal.aborted ? 'O teste demorou demais. Tente novamente.' : error instanceof TypeError ? 'Não foi possível acessar o servidor. Confira o endereço, a conexão e se o Bloom está aberto em um domínio permitido.' : error.message) }
    finally { clearTimeout(timer); setBusy(false); request.current = null }
  }
  return <section aria-labelledby="intelligence-title" className="intelligence">
    <h2 id="intelligence-title">Inteligência</h2>
    <p>Conecte seu Bloom à IA. Este teste envia apenas uma pergunta curta de apresentação.</p>
    <form className="product-form" onSubmit={submit}>
      <label htmlFor="ai-server">Endereço do servidor</label>
      <input id="ai-server" type="url" required value={server} onChange={event => setServer(event.target.value)} placeholder="https://bloom-ia.sua-conta.workers.dev" autoComplete="off" disabled={busy} />
      <label htmlFor="ai-code">Código de acesso</label>
      <input id="ai-code" type="password" required maxLength={256} value={code} onChange={event => setCode(event.target.value)} autoComplete="off" disabled={busy} aria-describedby="ai-settings-help" />
      <p className="field-help" id="ai-settings-help">Ao testar, o endereço e o código ficam salvos somente neste navegador. Use o código Bloom, não a chave da OpenAI.</p>
      <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Testando…' : 'Testar'}</button>
    </form>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div role="status" aria-live="polite">{answer && <div className="ai-answer"><h3>Resposta da IA</h3><p>{answer}</p></div>}</div>
    <p className="storage-note">A IA precisa de internet. Seu armário continua disponível offline.</p>
  </section>
}
