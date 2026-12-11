import { useEffect, useRef, useState } from 'react'
import { readAISettings } from './intelligence.js'
import { PROFILE_KEY, ROUTINE_KEY, readSkinProfile, readSkinRoutine, skinProducts, requestRoutine } from './skinLab.js'
import { SKIN_TYPES, SKIN_NOTICE, skinFingerprint, expiredProducts, eligibleProducts, calendarMonth } from '../ia/src/skin-contract.js'

export default function SkinLab() {
  const [initial] = useState(() => {
    const result = { perfil: null, rotina: null, produtos: [], errors: [] }
    for (const [key, read] of [['perfil', readSkinProfile], ['rotina', readSkinRoutine], ['produtos', skinProducts]]) {
      try { result[key] = read(window.localStorage) } catch (e) { result.errors.push(e.message) }
    }
    return result
  })
  const [profile, setProfile] = useState(initial.perfil)
  const [type, setType] = useState(initial.perfil?.tipo || '')
  const [concerns, setConcerns] = useState(initial.perfil?.preocupacoes || '')
  const [editing, setEditing] = useState(!initial.perfil)
  const [saved, setSaved] = useState(initial.rotina)
  const [products, setProducts] = useState(initial.produtos)
  const [month, setMonth] = useState(calendarMonth())
  const [error, setError] = useState(initial.errors.join(' '))
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const currentRequest = useRef(null)
  useEffect(() => {
    const refresh = () => {
      setMonth(calendarMonth())
      try { setProducts(skinProducts(window.localStorage)) } catch { setError('Não foi possível ler o armário. Os dados existentes não foram alterados.') }
    }
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', refresh)
    const timer = setInterval(refresh, 60000)
    return () => { window.removeEventListener('focus', refresh); window.removeEventListener('storage', refresh); clearInterval(timer); currentRequest.current?.abort(); currentRequest.current = null }
  }, [])
  const stale = saved && profile && saved.assinatura !== skinFingerprint({ perfil: profile, produtos: products }, month)
  const expired = expiredProducts(products, month)
  const available = new Map(eligibleProducts(products, month).map(p => [p.id, p]))
  function saveProfile(event) {
    event.preventDefault()
    const next = { tipo: type, preocupacoes: concerns.trim() }
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
      setProfile(next); setEditing(false); setError(''); setMessage('Perfil salvo neste aparelho.')
    } catch { setError('Não foi possível salvar o perfil neste aparelho. Verifique o espaço e tente novamente.') }
  }
  async function generate() {
    if (currentRequest.current || !profile) return
    setError(''); setMessage('')
    if (!navigator.onLine) { setError('Conecte-se à internet para montar uma nova rotina. A rotina salva continua disponível offline.'); return }
    const controller = new AbortController()
    currentRequest.current = controller
    setBusy(true)
    const timer = setTimeout(() => controller.abort(), 55000)
    try {
      const input = { perfil: profile, produtos: skinProducts(window.localStorage) }
      setProducts(input.produtos)
      const fingerprint = skinFingerprint(input)
      const rotina = await requestRoutine(readAISettings(window.localStorage), input, controller.signal)
      if (currentRequest.current !== controller || controller.signal.aborted) return
      const fresh = { perfil: readSkinProfile(window.localStorage), produtos: skinProducts(window.localStorage) }
      if (skinFingerprint(fresh) !== fingerprint) throw new Error('Seu perfil ou armário mudou durante a análise. Peça uma nova rotina.')
      const next = { data: new Date().toISOString(), contexto: input, assinatura: fingerprint, rotina }
      try { window.localStorage.setItem(ROUTINE_KEY, JSON.stringify(next)) } catch { throw new Error('Não foi possível salvar a nova rotina neste aparelho. A anterior foi preservada. Verifique o espaço e tente novamente.') }
      setSaved(next); setMessage('Rotina salva neste aparelho. Confira as orientações e os rótulos antes de usar.')
    } catch (e) {
      if (currentRequest.current === controller) setError(controller.signal.aborted ? 'A rotina demorou demais. Tente novamente. [IA_TIMEOUT_CLIENTE]' : e instanceof TypeError ? 'Não foi possível acessar o servidor. Confira a conexão e o endereço em Inteligência. [IA_CONEXAO_CLIENTE]' : e.message)
    } finally { clearTimeout(timer); if (currentRequest.current === controller) { currentRequest.current = null; setBusy(false) } }
  }
  function cancel() { currentRequest.current?.abort(); currentRequest.current = null; setBusy(false); setMessage('Análise cancelada. Sua rotina anterior foi mantida.') }
  return <section className="skin-lab" aria-labelledby="skin-title">
    <span className="eyebrow">CUIDADO COM A SUA PELE</span>
    <h2 id="skin-title">Skin Lab</h2>
    <p>Sua consultora de skincare, com o que você já tem.</p>
    <aside className="skin-notice" aria-label="Aviso de orientação geral">{SKIN_NOTICE}</aside>
    {editing ? <form className="product-form" onSubmit={saveProfile}>
      <h3>{profile ? 'Seu perfil de pele' : 'Vamos conhecer sua pele'}</h3>
      <label htmlFor="skin-type">Como você descreve sua pele?</label>
      <select id="skin-type" value={type} onChange={e => setType(e.target.value)} required disabled={busy}>
        <option value="" disabled>Selecione o tipo de pele</option>
        {SKIN_TYPES.map(t => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}
      </select>
      <label htmlFor="skin-concerns">Principais preocupações <span className="optional-label">(opcional)</span></label>
      <textarea id="skin-concerns" rows={4} maxLength={600} value={concerns} onChange={e => setConcerns(e.target.value)} disabled={busy} placeholder="Ex.: ressecamento, oleosidade, sensibilidade…" aria-describedby="skin-profile-help" />
      <p id="skin-profile-help" className="field-help">Descreva o que você percebe, sem precisar saber um diagnóstico. Até 600 caracteres.</p>
      <div className="form-actions"><button className="primary-button" disabled={busy}>Salvar perfil</button>
        {profile && <button type="button" className="secondary-button" onClick={() => { setType(profile.tipo); setConcerns(profile.preocupacoes); setEditing(false) }}>Cancelar edição</button>}
      </div>
    </form> : <div className="skin-profile">
      <h3>Seu perfil</h3><p>Pele {profile.tipo}</p><p>{profile.preocupacoes || 'Sem preocupações específicas informadas.'}</p>
      <button className="secondary-button" onClick={() => setEditing(true)} disabled={busy}>Editar perfil</button>
    </div>}
    <p className="field-help">Ao montar a rotina, enviamos seu perfil e nome, marca, categoria e validade dos produtos à IA. Nenhuma foto é enviada. Perfil e rotina ficam salvos neste aparelho.</p>
    <p className="field-help">A rotina facial usa produtos da categoria Skincare. Confira a categoria no armário. Sem a fórmula completa, nem todas as funções ou combinações podem ser avaliadas.</p>
    <div className="form-actions"><button type="button" className="primary-button" onClick={generate} disabled={!profile || editing || busy} aria-busy={busy}>{busy ? 'Montando sua rotina…' : 'Montar minha rotina'}</button>
      {busy && <button type="button" className="secondary-button" onClick={cancel}>Cancelar análise</button>}
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <p className="save-status" role="status">{busy ? 'Organizando os cuidados da manhã e da noite…' : message}</p>
    {expired.length > 0 && <div className="skin-notice expired"><h3>Produtos vencidos</h3><p>Não entram na rotina. Não use produtos com validade vencida.</p><ul>{expired.map(p => <li key={p.id}>{p.name} — {p.brand} (validade {p.expiry.split('-').reverse().join('/')})</li>)}</ul></div>}
    {saved && <article className="skin-result" aria-labelledby="skin-result-title">
      <h3 id="skin-result-title">Sua rotina</h3>
      <p>Gerada em <time dateTime={saved.data}>{new Date(saved.data).toLocaleString('pt-BR')}</time></p>
      {stale && <p className="skin-notice" role="status">Seu perfil, armário ou mês de validade mudou. Esta rotina está desatualizada: peça outra antes de segui-la. Produtos removidos ou vencidos não aparecem nos passos.</p>}
      <div className="skin-periods">{[['manha', 'Manhã'], ['noite', 'Noite']].map(([key, label]) => {
        const steps = saved.rotina[key].filter(s => available.has(s.produtoId))
        return <section className="skin-period" key={key}><h4>{label}</h4>{steps.length ? <ol>{steps.map(s => { const p = available.get(s.produtoId); return <li key={s.produtoId}><strong>{p.name}</strong><span className="skin-brand">{p.brand}</span><p>{s.funcao}</p></li> })}</ol> : <p>Nenhum passo com produto disponível e adequado foi identificado para este período.</p>}</section>
      })}</div>
      <h4>Cuidados e combinações</h4>
      <p>Combinar muitos produtos pode irritar. A ausência de um alerta não garante compatibilidade: confira rótulos e orientação profissional. Se houver irritação, interrompa o produto e procure avaliação.</p>
      {saved.rotina.alertas.length > 0 && <ul>{saved.rotina.alertas.map((a, i) => <li key={i}>{a}</li>)}</ul>}
      <h4>O que pode estar faltando</h4>
      {saved.rotina.faltando.length ? <ul>{saved.rotina.faltando.map(a => <li key={a}>{a}</li>)}</ul> : <p>Nenhuma falta básica foi identificada pelos nomes cadastrados. Isso não confirma a adequação das fórmulas.</p>}
      <p className="field-help">Confira também a validade na embalagem e o prazo de uso após abrir. Uma validade não cadastrada não significa que o produto está dentro do prazo.</p>
    </article>}
  </section>
}
