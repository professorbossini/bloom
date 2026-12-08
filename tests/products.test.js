import test from 'node:test'
import assert from 'node:assert/strict'
import { CATEGORIES, STORAGE_KEY, createProduct, readProducts, writeProducts } from '../src/products.js'

function memoryStorage() {
  const data = new Map()
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
}

test('cadastros persistem na ordem mais recente primeiro; exclusão preserva os demais', () => {
  const storage = memoryStorage()
  assert.deepEqual(readProducts(storage), [])
  const first = createProduct({ name: '  Sérum  ', brand: '  Marca A  ', category: 'Skincare' })
  const second = createProduct({ name: 'Batom', brand: 'Marca B', category: 'Maquiagem' })
  assert.equal(first.name, 'Sérum')
  assert.equal(first.brand, 'Marca A')
  assert.notEqual(first.id, second.id)
  writeProducts(storage, [first])
  writeProducts(storage, [second, ...readProducts(storage)])
  assert.deepEqual(readProducts(storage), [second, first])
  writeProducts(storage, readProducts(storage).filter(item => item.id !== second.id))
  assert.deepEqual(readProducts(storage), [first])
  writeProducts(storage, [])
  assert.deepEqual(readProducts(storage), [])
})

test('aceita as cinco categorias e rejeita campos vazios ou categoria desconhecida', () => {
  for (const category of CATEGORIES) assert.equal(createProduct({ name: 'Produto', brand: 'Marca', category }).category, category)
  for (const fields of [{ name: '  ', brand: 'Marca', category: 'Corpo' }, { name: 'Produto', brand: ' ', category: 'Cabelo' }, { name: 'Produto', brand: 'Marca', category: 'Outra' }]) assert.throws(() => createProduct(fields))
})

test('dados inválidos não são apagados durante a leitura', () => {
  const storage = memoryStorage()
  for (const raw of ['{', '{}', '[null]', '[{"id":"1"}]']) {
    storage.setItem(STORAGE_KEY, raw)
    assert.throws(() => readProducts(storage))
    assert.equal(storage.getItem(STORAGE_KEY), raw)
  }
})

test('falha na gravação é comunicada sem modificar os produtos salvos', () => {
  const storage = memoryStorage()
  writeProducts(storage, [])
  storage.setItem = () => { throw new Error('QuotaExceededError') }
  assert.throws(() => writeProducts(storage, [createProduct({ name: 'Perfume', brand: 'Marca', category: 'Perfume' })]))
  assert.deepEqual(readProducts(storage), [])
})
