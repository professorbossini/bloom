import { useRef, useState } from 'react'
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

  function closeForm() {
    setFormOpen(false)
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
    <button className="primary-button add-product" ref={addButton} type="button" disabled={!!initial.error}
      aria-expanded={isFormOpen} aria-controls="product-form" onClick={() => { setFormOpen(true); setMessage('') }}>
      <span aria-hidden="true">＋ </span>Adicionar produto
    </button>
    {error && <p className="form-error" role="alert">{error}</p>}
    <p className="save-status" role="status">{message}</p>
    {isFormOpen && <form id="product-form" className="product-form" onSubmit={addProduct} aria-labelledby="form-title">
      <h3 id="form-title">Um novo favorito</h3>
      <label htmlFor="product-name">Nome do produto</label>
      <input id="product-name" name="name" required maxLength={120} autoFocus placeholder="Ex.: Hidratante facial" />
      <label htmlFor="product-brand">Marca</label>
      <input id="product-brand" name="brand" required maxLength={80} placeholder="Ex.: A marca do seu favorito" />
      <label htmlFor="product-category">Categoria</label>
      <select id="product-category" name="category" required defaultValue="">
        <option value="" disabled>Selecione uma categoria</option>
        {CATEGORIES.map(category => <option key={category}>{category}</option>)}
      </select>
      <div className="form-actions">
        <button className="primary-button" type="submit">Salvar produto</button>
        <button className="secondary-button" type="button" onClick={closeForm}>Cancelar</button>
      </div>
    </form>}
    {products.length ? <ul className="product-grid">
      {products.map(product => <li key={product.id} className="product-card">
        <span className="product-category">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="product-brand">{product.brand}</p>
        <button type="button" className="delete-button" aria-label={`Excluir ${product.name}`} onClick={() => removeProduct(product)} disabled={!!initial.error}>Excluir</button>
      </li>)}
    </ul> : !initial.error && children}
    <p className="storage-note">Seus produtos ficam salvos neste navegador, neste aparelho.</p>
  </section>
}
