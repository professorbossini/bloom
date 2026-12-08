import test from 'node:test'
import assert from 'node:assert/strict'
import { CATALOG, normalizeName, suggestProducts, productIcon } from '../src/catalog.js'
import { CATEGORIES, createProduct } from '../src/products.js'

test('catálogo contém 100 nomes únicos, categorias válidas e figuras', () => {
  assert.equal(CATALOG.length, 100)
  assert.equal(new Set(CATALOG.map(item => normalizeName(item.name))).size, 100)
  for (const item of CATALOG) {
    assert.ok(CATEGORIES.includes(item.category))
    assert.equal(productIcon(item.name), item.icon)
    assert.ok(suggestProducts(item.name).some(result => result.name === item.name))
  }
})
test('busca parcial, sem acentos, por palavras e aliases', () => {
  assert.ok(suggestProducts('hidratante').length > 1)
  assert.ok(suggestProducts('MASCARA CILI').some(item => item.name === 'Máscara de cílios' && item.category === 'Maquiagem'))
  assert.equal(suggestProducts('rimel')[0].name, 'Máscara de cílios')
  assert.deepEqual(suggestProducts('   '), [])
  assert.deepEqual(suggestProducts('produto inventado'), [])
})
test('figuras em nomes antigos com complementos e preferência por tipo específico', () => {
  assert.equal(productIcon('Meu hidratante facial 50ml'), 'jar')
  assert.equal(productIcon('BATOM LÍQUIDO rosa'), 'wand')
  assert.equal(productIcon('Batom rosa'), 'lipstick')
  assert.equal(productIcon('Rímel'), 'mascara')
  assert.equal(productIcon('Produto especial'), 'generic')
  assert.equal(productIcon('Saboneteira'), 'generic')
})
test('nome livre continua válido e a categoria sugerida pode ser trocada', () => {
  const suggestion = suggestProducts('Batom')[0]
  const edited = createProduct({ name: suggestion.name, brand: 'Minha marca', category: 'Corpo' })
  assert.equal(edited.category, 'Corpo')
  const custom = createProduct({ name: 'Meu produto especial', brand: 'Minha marca', category: 'Cabelo' })
  assert.equal(productIcon(custom.name), 'generic')
})
