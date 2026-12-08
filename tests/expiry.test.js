import test from 'node:test'
import assert from 'node:assert/strict'
import { expiryStatus, expirySummary, formatExpiry, isValidExpiry } from '../src/expiry.js'
import { createProduct, readProducts, writeProducts, STORAGE_KEY } from '../src/products.js'
const day = (year, month, date, hour = 12) => new Date(year, month - 1, date, hour)

test('validade por extenso e validação de mês e ano', () => {
  assert.equal(formatExpiry('2027-03'), 'Vence em março de 2027')
  for (const value of ['', undefined, null, '2027-13', '2027-00', '27-03', '2027-3', 'texto']) {
    assert.equal(isValidExpiry(value), false)
    assert.equal(formatExpiry(value), '')
    assert.equal(expiryStatus(value), null)
  }
  assert.throws(() => createProduct({ name: 'Creme', brand: 'Marca', category: 'Corpo', expiry: '2027-13' }))
})

test('aviso inclui hoje e 30 dias, exclui 31; vencimento só no mês seguinte', () => {
  assert.equal(expiryStatus('2027-03', day(2027, 2, 28)), null)
  assert.equal(expiryStatus('2027-03', day(2027, 3, 1)), 'soon')
  assert.equal(expiryStatus('2027-03', day(2027, 3, 31, 23)), 'soon')
  assert.equal(expiryStatus('2027-03', day(2027, 4, 1, 0)), 'expired')
})

test('fevereiro bissexto e mudança de ano', () => {
  assert.equal(expiryStatus('2028-02', day(2028, 2, 29, 23)), 'soon')
  assert.equal(expiryStatus('2028-02', day(2028, 3, 1)), 'expired')
  assert.equal(expiryStatus('2027-02', day(2027, 3, 1)), 'expired')
  assert.equal(expiryStatus('2026-12', day(2027, 1, 1)), 'expired')
  assert.equal(expiryStatus('2027-01', day(2026, 12, 31)), null)
  assert.equal(expiryStatus('2027-01', day(2027, 1, 1)), 'soon')
})

test('resumo conta somente produtos próximos ou vencidos', () => {
  assert.deepEqual(expirySummary([{ expiry: '2027-02' }, { expiry: '2027-03' }, { expiry: '2027-03' }, { expiry: '2027-04' }, {}], day(2027, 3, 1)), { expired: 1, soon: 2 })
  assert.deepEqual(expirySummary([], day(2027, 3, 1)), { expired: 0, soon: 0 })
})

test('produtos antigos são preservados sem validade ao salvar novos produtos', () => {
  const old = { id: 'antigo', name: 'Creme', brand: 'Marca', category: 'Corpo' }
  let raw = JSON.stringify([old])
  const storage = { getItem: key => { assert.equal(key, STORAGE_KEY); return raw }, setItem: (key, value) => { raw = value } }
  assert.deepEqual(readProducts(storage), [old])
  const next = createProduct({ name: 'Perfume', brand: 'Marca', category: 'Perfume', expiry: '2027-03' })
  writeProducts(storage, [next, ...readProducts(storage)])
  assert.deepEqual(readProducts(storage), [next, old])
  assert.equal(readProducts(storage)[1].expiry, undefined)
  assert.equal(readProducts(storage)[0].expiry, '2027-03')
  assert.equal(createProduct({ name: 'Creme', brand: 'Marca', category: 'Corpo', expiry: '' }).expiry, undefined)
})
