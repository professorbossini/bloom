import { useEffect, useRef, useState } from 'react'
import PhotoPicker from './PhotoPicker.jsx'
import BloomDialog from './BloomDialog.jsx'
import { readAISettings } from './intelligence.js'
import { readMeals, saveMeal, deleteMeal, analyzeMeal } from './beautyFood.js'
import { FOOD_NOTICE, FOOD_METRICS } from '../ia/src/food-contract.js'
const title = record => record.analise.status === 'reconhecida' ? record.analise.alimentos.join(', ') : record.analise.status === 'nao_alimento' ? 'Não foi identificada comida' : 'Não foi possível reconhecer a refeição'
const dateLabel = date => new Date(date).toLocaleString('pt-BR')

export default function BeautyFood() {
  const [photo, setPhoto] = useState(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [ready, setReady] = useState(false)
  const [records, setRecords] = useState([])
  const [latestId, setLatestId] = useState(null)
  const [pending, setPending] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const request = useRef(null)
  const alive = useRef(false)
  const historyTitle = useRef(null)
  useEffect(() => {
    let active = true
    alive.current = true
    readMeals().then(items => { if (active) { setRecords(items); setReady(true) } }).catch(() => { if (active) setError('Não foi possível abrir as análises deste aparelho. Reabra o Bloom ou confira as permissões de armazenamento. Nenhum dado foi apagado.') })
    return () => { active = false; alive.current = false; request.current?.abort(); request.current = null }
  }, [])
  function cancel() { request.current?.abort(); request.current = null; setBusy(false); setMessage('Análise cancelada. Seu histórico foi mantido.') }
  function changePhoto(value) { cancel(); setPhoto(value); setError(''); setMessage('') }
  async function persist(record) {
    setSaving(true)
    try {
      await saveMeal(record)
      if (alive.current) {
        setRecords(items => [record, ...items.filter(r => r.id !== record.id)].sort((a, b) => Date.parse(b.data) - Date.parse(a.data)))
        setLatestId(record.id); setPending(null); setPhoto(null); setError(''); setMessage('Análise e foto salvas neste aparelho.')
      }
    } catch {
      if (alive.current) { setPending(record); setError('A análise ficou pronta, mas não foi possível salvá-la neste aparelho. Ela aparece abaixo como não salva. Libere espaço e tente salvar novamente antes de sair desta tela.') }
    } finally { if (alive.current) setSaving(false) }
  }
  async function analyze() {
    if (!photo || photoBusy || request.current || saving || pending || !ready) return
    setError(''); setMessage('')
    if (!navigator.onLine) { setError('Conecte-se à internet para analisar a refeição. Seu histórico continua disponível offline.'); return }
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    const timer = setTimeout(() => controller.abort(), 55000)
    try {
      const capturedPhoto = photo
      const result = await analyzeMeal(readAISettings(window.localStorage), capturedPhoto, controller.signal)
      if (request.current !== controller || controller.signal.aborted) return
      // Depois da resposta, não há mais chamada de IA; a gravação local é atômica.
      request.current = null; setBusy(false)
      await persist({ id: crypto.randomUUID(), data: new Date().toISOString(), foto: capturedPhoto, analise: result })
    } catch (e) {
      if (request.current === controller) setError(controller.signal.aborted ? 'A análise demorou demais. Tente novamente. [IA_TIMEOUT_CLIENTE]' : e instanceof TypeError ? 'Não foi possível acessar o servidor. Confira a conexão e o endereço em Inteligência. [IA_CONEXAO_CLIENTE]' : e.message)
    } finally { clearTimeout(timer); if (request.current === controller) { request.current = null; setBusy(false) } }
  }
  async function remove() {
    if (!deleting || saving) return
    setSaving(true); setDeleteError('')
    try {
      await deleteMeal(deleting.id)
      if (alive.current) { setRecords(items => items.filter(r => r.id !== deleting.id)); setDeleting(null); setMessage('Análise e foto apagadas deste aparelho.'); historyTitle.current?.focus() }
    } catch { if (alive.current) setDeleteError('Não foi possível apagar. A análise foi mantida; tente novamente.') }
    finally { if (alive.current) setSaving(false) }
  }
  return <section className="beauty-food" aria-labelledby="food-title">
    <span className="eyebrow">BELEZA E ALIMENTAÇÃO</span>
    <h2 id="food-title">Beauty Food</h2>
    <p>Um olhar sobre os alimentos do seu prato e o cuidado com pele, cabelo e unhas.</p>
    <aside className="skin-notice" aria-label="Aviso sobre estimativas nutricionais">{FOOD_NOTICE}</aside>
    <div className="product-form">
      <h3>Sua refeição</h3>
      <PhotoPicker value={photo} onChange={changePhoto} onBusy={setPhotoBusy} disabled={!ready || saving || !!pending} subject="refeição" actionLabel="Analisar refeição" optional={false} />
      <p className="field-help">Ao analisar, a foto reduzida será enviada ao servidor e à OpenAI. Enquadre uma refeição com boa luz. A análise e a foto ficam salvas somente neste aparelho.</p>
      <div className="form-actions">
        <button type="button" className="primary-button" onClick={analyze} disabled={!ready || !photo || photoBusy || busy || saving || !!pending} aria-busy={busy}>{busy ? 'Analisando refeição…' : 'Analisar refeição'}</button>
        {busy && <button type="button" className="secondary-button" onClick={cancel}>Cancelar análise</button>}
      </div>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <p className="save-status" role="status">{busy ? 'Observando o prato e preparando estimativas…' : message}</p>
    {pending && <article className="food-card"><h3>Análise ainda não salva</h3><MealDetails record={pending} /><button type="button" className="primary-button" disabled={saving} onClick={() => persist(pending)}>{saving ? 'Salvando…' : 'Tentar salvar novamente'}</button></article>}
    <h3 ref={historyTitle} tabIndex={-1}>Suas análises <span className="count">{records.length}</span></h3>
    {!ready && <p role="status">Histórico indisponível até a leitura do armazenamento.</p>}
    {ready && !records.length && <p>Suas análises aparecerão aqui, com foto e data, para consultar mesmo sem internet.</p>}
    <ul className="food-history">{records.map(record => <li className="food-card" key={record.id}>
      <div className="food-summary"><img src={record.foto} alt="Foto da refeição analisada" loading="lazy" /><div><h4>{title(record)}</h4><time dateTime={record.data}>{dateLabel(record.data)}</time></div></div>
      <details open={record.id === latestId || undefined}><summary>Ver análise</summary><MealDetails record={record} showPhoto={false} /></details>
      <button type="button" className="delete-button" disabled={saving} aria-label={`Excluir análise de ${dateLabel(record.data)}`} onClick={() => { setDeleting(record); setDeleteError('') }}>Excluir análise</button>
    </li>)}</ul>
    {deleting && <BloomDialog titleId="delete-meal-title" onClose={() => setDeleting(null)} locked={saving}>
      <h3 id="delete-meal-title">Excluir análise?</h3>
      <p>Apagar a análise de {dateLabel(deleting.data)} e sua foto? Essa ação não pode ser desfeita.</p>
      {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
      <div className="form-actions"><button type="button" className="secondary-button" autoFocus disabled={saving} onClick={() => setDeleting(null)}>Cancelar</button><button type="button" className="primary-button" disabled={saving} onClick={remove}>{saving ? 'Excluindo…' : 'Excluir'}</button></div>
    </BloomDialog>}
  </section>
}

function MealDetails({ record, showPhoto = true }) {
  const analysis = record.analise
  return <div className="food-details">
    {showPhoto && <><img className="photo-preview" src={record.foto} alt="Foto da refeição analisada" /><p><time dateTime={record.data}>{dateLabel(record.data)}</time></p></>}
    <p>{analysis.descricao}</p>
    {analysis.status === 'reconhecida' ? <>
      <h4>O que parece estar no prato</h4><ul>{analysis.alimentos.map(a => <li key={a}>{a}</li>)}</ul>
      <h4>Faixas aproximadas da refeição visível</h4>
      <dl className="food-ranges">{Object.entries(FOOD_METRICS).map(([key, m]) => <div key={key}><dt>{m.label}</dt><dd>{analysis.estimativas[key].min.toLocaleString('pt-BR')}–{analysis.estimativas[key].max.toLocaleString('pt-BR')} {m.unit}</dd></div>)}</dl>
      <p className="field-help">Porção, ingredientes ocultos e preparo podem mudar muito esses valores. As faixas não são metas de consumo.</p>
      <h4>Nutrientes e beleza</h4>
      {analysis.nutrientes.length ? <ul>{analysis.nutrientes.map((n, i) => <li key={i}><strong>{n.nome}</strong> — possíveis fontes: {n.fontes.join(', ')}.<p>{n.funcao}</p></li>)}</ul> : <p>Não foi possível relacionar nutrientes com segurança aos alimentos reconhecidos.</p>}
      <h4>Uma ideia para a próxima refeição</h4><p>{analysis.sugestao}</p>
    </> : <p className="skin-notice">{title(record)}. Nenhuma estimativa nutricional foi gerada. Tente outra foto com o prato mais visível.</p>}
  </div>
}
