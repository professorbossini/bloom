export const CATEGORIES = ['Skincare', 'Maquiagem', 'Cabelo', 'Corpo', 'Perfume']
export const STORAGE_KEY = 'bloom.products.v1'

// A ordem do array preserva a ordem de cadastro, inclusive no mesmo milissegundo.
export function readProducts(storage) {
  const raw = storage.getItem(STORAGE_KEY)
  if (raw === null) return []
  const products = JSON.parse(raw)
  if (!Array.isArray(products) || products.some(product =>
    !product || typeof product.id !== 'string' ||
    typeof product.name !== 'string' || !product.name.trim() ||
    typeof product.brand !== 'string' || !product.brand.trim() ||
    !CATEGORIES.includes(product.category)
  )) throw new Error('Dados de produtos inválidos.')
  return products
}

export function createProduct({ name, brand, category }) {
  const product = { id: crypto.randomUUID(), name: name.trim(), brand: brand.trim(), category }
  if (!product.name || !product.brand || !CATEGORIES.includes(category)) {
    throw new Error('Preencha o nome, a marca e a categoria.')
  }
  return product
}

export function writeProducts(storage, products) {
  // Só atualizamos a interface depois de a gravação ter sido concluída.
  storage.setItem(STORAGE_KEY, JSON.stringify(products))
}
