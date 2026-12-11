import { analyzePhoto, readAISettings } from './intelligence.js'
import BloomDialog from './BloomDialog.jsx'
import BrandInput from './BrandInput.jsx'
import PhotoPicker from './PhotoPicker.jsx'
import { readPhotos, savePhoto } from './photos.js'
import ProductIcon from './ProductIcon.jsx'
import ProductNameInput from './ProductNameInput.jsx'
import { productIcon } from './catalog.js'
import { useEffect, useRef, useState } from 'react'
import { expiryStatus, expirySummary, formatExpiry } from './expiry.js'
import { CATEGORIES, createProduct, readProducts, writeProducts } from './products.js'

export default function Closet({ children }) {
  const [initial] = useState(() => {
    try { return { products: readProducts(window.localStorage), error: '' } }
    catch { return { products: [], error: 'Não foi possível ler os produtos salvos. Reabra o aplicativo ou verifique o armazenamento do navegador. Os dados existentes não foram alterados.' } }
  })
  const [deleting, setDeleting] = useState(null)
  const deleteTrigger = useRef(null)
  const [products, setProducts] = useState(initial.products)
  const [isFormOpen, setFormOpen] = useState(false)
  const [error, setError] = useState(initial.error)
  const [message, setMessage] = useState('')
  const addButton = useRef(null)
  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [aiBusy, setAIBusy] = useState(false)
  const [aiError, setAIError] = useState('')
  const [aiMessage, setAIMessage] = useState('')
  const aiRequest = useRef(null)
  useEffect(() => () => aiRequest.current?.abort(), [])
  const [category, setCategory] = useState('')
  const [photos, setPhotos] = useState({})
  const [photoReady, setPhotoReady] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [draftPhoto, setDraftPhoto] = useState(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingPhoto, setEditingPhoto] = useState(null)
  const [editedPhoto, setEditedPhoto] = useState(null)
  const [editBusy, setEditBusy] = useState(false)
  const photoTrigger = useRef(null)
  useEffect(() => {
    let active = true
    readPhotos().then(saved => { if (active) { setPhotos(saved); setPhotoReady(true) } })
      .catch(() => { if (active) setPhotoError('Não foi possível acessar as fotos deste aparelho. Reabra o aplicativo ou verifique as permissões de armazenamento do navegador.') })
    return () => { active = false }
  }, [])
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    const refresh = () => setToday(new Date())
    const timer = window.setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  const summary = expirySummary(products, today)

  function resetAnalysis() {
    aiRequest.current?.abort()
    aiRequest.current = null
    setAIBusy(false); setAIError(''); setAIMessage('')
  }
  async function fillWithAI() {
    if (aiRequest.current || !draftPhoto || photoBusy || saving) return
    setAIError(''); setAIMessage('')
    let settings
    try { settings = readAISettings(window.localStorage) } catch { setAIError('Configure o endereço e o código na tela Inteligência primeiro.'); return }
    if (!settings.server || !settings.code) { setAIError('Configure o endereço e o código na tela Inteligência e clique em Testar primeiro.'); return }
    if (!navigator.onLine) { setAIError('Conecte-se à internet para analisar a foto. O cadastro manual continua disponível.'); return }
    const controller = new AbortController()
    aiRequest.current = controller
    setAIBusy(true)
    const timer = setTimeout(() => controller.abort(), 30000)
    try {
      const product = await analyzePhoto(settings, draftPhoto, fetch, controller.signal)
      if (aiRequest.current !== controller || controller.signal.aborted) return
      setName(product.nome); setBrand(product.marca); setCategory(product.categoria)
      setAIMessage('Confira as sugestões antes de salvar. Campos que a IA não identificou ficaram em branco.')
    } catch (error) {
      if (aiRequest.current === controller) setAIError(controller.signal.aborted ? 'A análise demorou demais. Tente novamente. [IA_TIMEOUT_CLIENTE]' : error instanceof TypeError ? 'Não foi possível acessar o servidor. Confira a conexão, o endereço e o domínio permitido. [IA_CONEXAO_CLIENTE]' : error.message)
    } finally {
      clearTimeout(timer)
      if (aiRequest.current === controller) { aiRequest.current = null; setAIBusy(false) }
    }
  }
  function closeForm() {
    resetAnalysis()
    setName(''); setBrand('')
    setFormOpen(false)
    setCategory('')
    setDraftPhoto(null)
    setPhotoBusy(false)
    addButton.current?.focus()
  }

  function persist(next) {
    try {
      writeProducts(window.localStorage, next)
      setProducts(next)
      setError('')
      return true
    } catch {
      setError('Não foi possível salvar a alteração neste aparelho. Verifique o espaço disponível e as permissões de armazenamento do navegador e tente novamente.')
      setMessage('')
      return false
    }
  }

  async function addProduct(event) {
    event.preventDefault()
    if (photoBusy || saving || aiBusy) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    let product
    try { product = createProduct(fields) }
    catch (error) { setError(error.message); return }
    setSaving(true)
    try {
      if (draftPhoto) await savePhoto(product.id, draftPhoto)
      if (persist([product, ...products])) {
        if (draftPhoto) setPhotos(previous => ({ ...previous, [product.id]: draftPhoto }))
        setMessage('Produto adicionado ao seu armário.')
        closeForm()
      } else if (draftPhoto) {
        await savePhoto(product.id, null)
      }
    } catch {
      setError('Não foi possível salvar a foto neste aparelho. Tente novamente ou remova a foto para cadastrar o produto sem ela.')
    } finally { setSaving(false) }
  }

  function closePhotoEditor() {
    setEditingPhoto(null)
    setEditedPhoto(null)
    setEditBusy(false)
    photoTrigger.current?.focus()
  }

  async function updatePhoto(event) {
    event.preventDefault()
    if (editBusy || saving) return
    setSaving(true)
    try {
      await savePhoto(editingPhoto.id, editedPhoto)
      setPhotos(previous => ({ ...previous, [editingPhoto.id]: editedPhoto }))
      setMessage(editedPhoto ? 'Foto salva neste aparelho.' : 'Foto removida. A figura do produto voltou a aparecer.')
      setError('')
      closePhotoEditor()
    } catch {
      setError('Não foi possível salvar a foto. A foto anterior foi mantida; verifique o espaço disponível e tente novamente.')
    } finally { setSaving(false) }
  }

  function cancelDelete() {
    setDeleting(null)
    deleteTrigger.current?.focus()
  }

  async function removeProduct() {
    if (saving || !deleting) return
    const product = deleting
    setSaving(true)
    if (persist(products.filter(item => item.id !== product.id))) {
      setDeleting(null)
      setMessage('Produto excluído do seu armário.')
      setPhotos(previous => { const next = { ...previous }; delete next[product.id]; return next })
      try { await savePhoto(product.id, null) } catch { setError('Produto excluído, mas não foi possível limpar a foto do armazenamento deste aparelho.') }
      addButton.current?.focus()
    }
    setSaving(false)
  }

  return <section className="closet" aria-labelledby="closet-title">
    <div className="section-heading">
      <h2 id="closet-title">Meu armário de beleza</h2>
      <span className="count">{products.length} {products.length === 1 ? 'produto' : 'produtos'}</span>
    </div>
    {!initial.error && <div className="expiry-summary" aria-label="Resumo das validades" role="status">
      <span className="expiry-badge soon"><strong>{summary.soon}</strong> {summary.soon === 1 ? 'produto vence em breve' : 'produtos vencem em breve'}</span>
      <span className="expiry-badge expired"><strong>{summary.expired}</strong> {summary.expired === 1 ? 'produto vencido' : 'produtos vencidos'}</span>
    </div>}
    <button className="primary-button add-product" ref={addButton} type="button" disabled={!!initial.error}
      aria-expanded={isFormOpen} aria-controls="product-form" onClick={() => { setFormOpen(true); setMessage('') }}>
      <span aria-hidden="true">＋ </span>Adicionar produto
    </button>
    {photoError && <p className="form-error" role="alert">{photoError}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <p className="save-status" role="status">{message}</p>
    {isFormOpen && <form id="product-form" className="product-form" onSubmit={addProduct} aria-labelledby="form-title">
      <h3 id="form-title">Um novo favorito</h3>
      <fieldset className="ai-product-fields" disabled={aiBusy || saving}>
      <label htmlFor="product-name">Nome do produto</label>
      <ProductNameInput value={name} onChange={setName} onSelect={item => setCategory(item.category)} />
      <label htmlFor="product-brand">Marca</label>
      <BrandInput value={brand} onChange={setBrand} />
      <label htmlFor="product-category">Categoria</label>
      <select id="product-category" name="category" required value={category} onChange={event => setCategory(event.target.value)}>
        <option value="" disabled>Selecione uma categoria</option>
        {CATEGORIES.map(category => <option key={category}>{category}</option>)}
      </select>
      <label htmlFor="product-expiry">Validade <span className="optional-label">(opcional)</span></label>
      <input id="product-expiry" type="month" name="expiry" min="1000-01" max="9999-12" placeholder="AAAA-MM" aria-describedby="expiry-help" />
      <p id="expiry-help" className="field-help">Mês e ano. Consideramos o último dia do mês como vencimento.</p>
      </fieldset>
      <PhotoPicker value={draftPhoto} onChange={photo => { resetAnalysis(); setDraftPhoto(photo) }} onBusy={setPhotoBusy} disabled={!photoReady || saving} />
      {draftPhoto && <div className="photo-ai">
        <button type="button" className="secondary-button" onClick={fillWithAI} disabled={aiBusy || photoBusy || saving} aria-busy={aiBusy}>{aiBusy ? 'Analisando…' : 'Preencher com IA'}</button>
        <p className="field-help">Ao clicar, a foto reduzida será enviada ao servidor e à OpenAI para ler o rótulo. Confira nome, marca e categoria antes de salvar.</p>
      </div>}
      {aiError && <p className="form-error" role="alert">{aiError}</p>}
      <p role="status">{aiBusy ? 'Lendo o rótulo…' : aiMessage}</p>
      <div className="form-actions">
        <button className="primary-button" type="submit" disabled={photoBusy || saving || aiBusy}>Salvar produto</button>
        <button className="secondary-button" type="button" onClick={closeForm} disabled={saving}>Cancelar</button>
      </div>
    </form>}
    {products.length ? <ul className="product-grid">
      {products.map(product => {
        const status = expiryStatus(product.expiry, today)
        return <li key={product.id} className="product-card">
        {photos[product.id] ? <img className="product-photo" src={photos[product.id]} alt={`Foto de ${product.name}`} /> : <ProductIcon type={productIcon(product.name)} />}
        <span className="product-category">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="product-brand">{product.brand}</p>
        {formatExpiry(product.expiry) && <p className="product-expiry">{formatExpiry(product.expiry)}</p>}
        {status && <span className={`expiry-badge product-expiry-badge ${status}`}>{status === 'expired' ? 'Vencido' : 'Vence em breve'}</span>}
        <button type="button" className="secondary-button photo-edit-button" disabled={!photoReady || saving || !!initial.error}
          aria-label={`${photos[product.id] ? 'Alterar' : 'Adicionar'} foto de ${product.name}`} onClick={event => {
            photoTrigger.current = event.currentTarget
            setEditingPhoto(product); setEditedPhoto(photos[product.id] || null); setError('')
          }}>{photos[product.id] ? 'Alterar foto' : 'Adicionar foto'}</button>
        <button type="button" className="delete-button" aria-label={`Excluir ${product.name}`} onClick={event => { deleteTrigger.current = event.currentTarget; setError(''); setDeleting(product) }} disabled={!!initial.error || saving}>Excluir</button>
      </li>})}
    </ul> : !initial.error && children}
    {deleting && <BloomDialog titleId="delete-title" onClose={cancelDelete} locked={saving}>
      <h3 id="delete-title">Excluir produto?</h3>
      <p>Deseja excluir <strong className="delete-product-name">{deleting.name}</strong> do seu armário? Essa ação não pode ser desfeita.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="button" className="secondary-button" autoFocus onClick={cancelDelete} disabled={saving}>Cancelar</button>
        <button type="button" className="primary-button" onClick={removeProduct} disabled={saving}>{saving ? 'Excluindo…' : 'Excluir'}</button>
      </div>
    </BloomDialog>}
    {editingPhoto && <PhotoDialog onClose={closePhotoEditor} saving={saving}>
      <form onSubmit={updatePhoto}>
        <h3 id="photo-editor-title">Foto de {editingPhoto.name}</h3>
        <PhotoPicker value={editedPhoto} onChange={setEditedPhoto} onBusy={setEditBusy} disabled={saving} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="primary-button" disabled={editBusy || saving}>Salvar foto</button>
          <button type="button" className="secondary-button" onClick={closePhotoEditor} disabled={saving}>Cancelar</button>
        </div>
      </form>
    </PhotoDialog>}
    <p className="storage-note">Seus produtos ficam salvos neste navegador, neste aparelho.</p>
  </section>
}

function PhotoDialog({ children, onClose, saving }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])
  return <dialog ref={dialog} className="photo-dialog" aria-labelledby="photo-editor-title" onCancel={event => {
    event.preventDefault()
    if (!saving) onClose()
  }}>{children}</dialog>
}
