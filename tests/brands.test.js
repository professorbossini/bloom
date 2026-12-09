import test from 'node:test'
import assert from 'node:assert/strict'
import { BRANDS, normalizeBrand, suggestBrands } from '../src/brands.js'
import { createProduct } from '../src/products.js'

test('100 marcas únicas, todas encontradas pelo nome', () => {
  assert.equal(BRANDS.length, 100)
  assert.equal(new Set(BRANDS.map(normalizeBrand)).size, 100)
  for (const brand of BRANDS) assert.ok(suggestBrands(brand).includes(brand))
})
test('busca ignora acentos, maiúsculas, pontuação e espaços', () => {
  assert.ok(suggestBrands('BOTICARIO').includes('O Boticário'))
  assert.ok(suggestBrands('loreal').includes("L'Oréal Paris"))
  assert.ok(suggestBrands('la roche').includes('La Roche-Posay'))
  assert.ok(suggestBrands('kerast').includes('Kérastase'))
  assert.deepEqual(suggestBrands('   '), [])
  assert.deepEqual(suggestBrands('???'), [])
  assert.deepEqual(suggestBrands('Marca Inventada XYZ'), [])
})
test('marca fora do catálogo continua aceita sem alteração de categoria', () => {
  const product = createProduct({ name: 'Creme', brand: '  Minha Marca XYZ  ', category: 'Corpo' })
  assert.equal(product.brand, 'Minha Marca XYZ')
  assert.equal(product.category, 'Corpo')
})
