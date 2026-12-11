import test from 'node:test'
import assert from 'node:assert/strict'
import { skinProducts, readSkinProfile, readSkinRoutine, requestRoutine, PROFILE_KEY, ROUTINE_KEY } from '../src/skinLab.js'
import { validSkinInput, validRoutine, expiredProducts, calendarMonth, skinFingerprint } from '../ia/src/skin-contract.js'
const p = { id: 'one', name: 'Hidratante facial', brand: 'Marca', category: 'Skincare', expiry: '2099-12' }
const input = { perfil: { tipo: 'sensível', preocupacoes: 'Ressecamento' }, produtos: [p] }
const routine = { manha: [{ produtoId: 'one', funcao: 'Ajuda a hidratar a pele.' }], noite: [], alertas: [], faltando: ['Proteção solar'] }
const storage = data => ({ getItem: key => data[key] ?? null })
test('Skin Lab: projeção elimina fotos e extras; perfil e rotina são independentes do armário', () => {
  const s = storage({ 'bloom.products.v1': JSON.stringify([{ ...p, photo: 'secret-photo', anything: 'extra' }]), [PROFILE_KEY]: JSON.stringify(input.perfil) })
  assert.deepEqual(skinProducts(s), [p])
  assert.deepEqual(readSkinProfile(s), input.perfil)
  assert.equal(readSkinRoutine(s), null)
  const data = '2026-12-11T15:00:00.000Z'
  const saved = { data, contexto: input, assinatura: skinFingerprint(input, '2026-12'), rotina: routine }
  assert.deepEqual(readSkinRoutine(storage({ [ROUTINE_KEY]: JSON.stringify(saved) })), saved)
  assert.throws(() => readSkinRoutine(storage({ [ROUTINE_KEY]: '{}' })))
})
test('Skin Lab: validade até fim do mês; bloqueia vencidos, produtos inexistentes e categorias inadequadas', () => {
  assert.equal(calendarMonth(new Date('2027-01-01T01:00:00Z')), '2026-12')
  assert.equal(expiredProducts([{ ...p, expiry: '2026-12' }], '2026-12').length, 0)
  assert.equal(expiredProducts([{ ...p, expiry: '2026-12' }], '2027-01').length, 1)
  assert.ok(validRoutine(routine, [p]))
  assert.equal(validRoutine(routine, []), false)
  assert.equal(validRoutine(routine, [{ ...p, expiry: '2000-01' }]), false)
  assert.equal(validRoutine(routine, [{ ...p, category: 'Cabelo' }]), false)
  assert.equal(validRoutine({ ...routine, manha: [...routine.manha, ...routine.manha] }, [p]), false)
  assert.equal(validRoutine({ ...routine, faltando: ['Compre Marca X'] }, [p]), false)
})
test('Skin Lab: perfil, limites, IDs e campos extras são validados', () => {
  assert.ok(validSkinInput(input))
  for (const bad of [{ ...input, fotos: [] }, { ...input, perfil: { tipo: 'outra', preocupacoes: '' } }, { ...input, produtos: [p, p] }, { ...input, produtos: [{ ...p, expiry: '2026-13' }] }, { ...input, perfil: { ...input.perfil, preocupacoes: 'x'.repeat(601) } }]) assert.equal(validSkinInput(bad), false)
  assert.notEqual(skinFingerprint(input, '2026-12'), skinFingerprint(input, '2027-01'))
  assert.notEqual(skinFingerprint(input), skinFingerprint({ ...input, produtos: [] }))
})
test('Skin Lab: contrato HTTP, retorno validado e diagnóstico preservado', async () => {
  const settings = { server: 'https://bloom.test', code: 'código' }
  assert.deepEqual(await requestRoutine(settings, input, undefined, async (url, options) => {
    assert.equal(url, 'https://bloom.test/rotina')
    assert.deepEqual(JSON.parse(options.body), input)
    assert.equal(options.credentials, 'omit')
    return Response.json({ rotina: routine })
  }), routine)
  await assert.rejects(requestRoutine({}, input), /Configure/)
  await assert.rejects(requestRoutine(settings, input, undefined, async () => Response.json({ erro: 'Sem cota [IA_CREDITOS]' }, { status: 429 })), /IA_CREDITOS/)
  await assert.rejects(requestRoutine(settings, input, undefined, async () => Response.json({ rotina: { ...routine, manha: [{ produtoId: 'inventado', funcao: 'x' }] } })), /IA_ROTINA_INVALIDA/)
})
