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
  const [products, setProducts] = useState(initial.products)
  const [isFormOpen, setFormOpen] = useState(false)
  const [error, setError] = useState(initial.error)
  const [message, setMessage] = useState('')
  const addButton = useRef(null)
  const [category, setCategory] = useState('')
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

  function closeForm() {
    setFormOpen(false)
    setCategory('')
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

  function addProduct(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    let product
    try { product = createProduct(fields) }
    catch (error) { setError(error.message); return }
    if (persist([product, ...products])) {
      setMessage('Produto adicionado ao seu armário.')
      closeForm()
    }
  }

  function removeProduct(product) {
    if (!window.confirm(`Excluir “${product.name}” do seu armário? Essa ação não pode ser desfeita.`)) return
    if (persist(products.filter(item => item.id !== product.id))) {
      setMessage('Produto excluído do seu armário.')
      addButton.current?.focus()
    }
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
    {error && <p className="form-error" role="alert">{error}</p>}
    <p className="save-status" role="status">{message}</p>
    {isFormOpen && <form id="product-form" className="product-form" onSubmit={addProduct} aria-labelledby="form-title">
      <h3 id="form-title">Um novo favorito</h3>
      <label htmlFor="product-name">Nome do produto</label>
      <ProductNameInput onSelect={item => setCategory(item.category)} />
      <label htmlFor="product-brand">Marca</label>
      <input id="product-brand" name="brand" required maxLength={80} placeholder="Ex.: A marca do seu favorito" />
      <label htmlFor="product-category">Categoria</label>
      <select id="product-category" name="category" required value={category} onChange={event => setCategory(event.target.value)}>
        <option value="" disabled>Selecione uma categoria</option>
        {CATEGORIES.map(category => <option key={category}>{category}</option>)}
      </select>
      <label htmlFor="product-expiry">Validade <span className="optional-label">(opcional)</span></label>
      <input id="product-expiry" type="month" name="expiry" min="1000-01" max="9999-12" placeholder="AAAA-MM" aria-describedby="expiry-help" />
      <p id="expiry-help" className="field-help">Mês e ano. Consideramos o último dia do mês como vencimento.</p>
      <div className="form-actions">
        <button className="primary-button" type="submit">Salvar produto</button>
        <button className="secondary-button" type="button" onClick={closeForm}>Cancelar</button>
      </div>
    </form>}
    {products.length ? <ul className="product-grid">
      {products.map(product => {
        const status = expiryStatus(product.expiry, today)
        return <li key={product.id} className="product-card">
        <ProductIcon type={productIcon(product.name)} />
        <span className="product-category">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="product-brand">{product.brand}</p>
        {formatExpiry(product.expiry) && <p className="product-expiry">{formatExpiry(product.expiry)}</p>}
        {status && <span className={`expiry-badge product-expiry-badge ${status}`}>{status === 'expired' ? 'Vencido' : 'Vence em breve'}</span>}
        <button type="button" className="delete-button" aria-label={`Excluir ${product.name}`} onClick={() => removeProduct(product)} disabled={!!initial.error}>Excluir</button>
      </li>})}
    </ul> : !initial.error && children}
    <p className="storage-note">Seus produtos ficam salvos neste navegador, neste aparelho.</p>
  </section>
}
