import test from 'node:test'
import assert from 'node:assert/strict'
import { IDBFactory } from 'fake-indexeddb'
import { validFoodAnalysis } from '../ia/src/food-contract.js'
import { saveMeal, readMeals, deleteMeal, analyzeMeal } from '../src/beautyFood.js'
const analysis = { status: 'reconhecida', descricao: 'Parece arroz com feijão. Porções e preparo são incertos.', alimentos: ['Arroz', 'Feijão'], estimativas: { calorias: { min: 300, max: 500 }, proteinas: { min: 10, max: 20 }, carboidratos: { min: 50, max: 80 }, gorduras: { min: 5, max: 15 } }, nutrientes: [{ nome: 'Proteínas', fontes: ['Feijão'], funcao: 'Fornecem aminoácidos para manutenção dos tecidos.' }], sugestao: 'Uma ideia é variar os vegetais na próxima refeição, conforme suas preferências.' }
const photo = 'data:image/jpeg;base64,' + btoa('\xff\xd8\xff\xe0meal\xff\xd9')
const settings = { server: 'https://worker.test', code: 'código' }
test('Beauty Food: aceita somente faixas amplas e coerentes, nunca valor exato', () => {
  assert.ok(validFoodAnalysis(analysis))
  for (const range of [450, { min: 450, max: 450 }, { min: 500, max: 300 }, { min: -10, max: 500 }, { min: 499, max: 500 }, { min: 1.5, max: 500 }]) assert.equal(validFoodAnalysis({ ...analysis, estimativas: { ...analysis.estimativas, calorias: range } }), false)
  assert.equal(validFoodAnalysis({ ...analysis, descricao: 'Este prato tem 450 kcal.' }), false)
  assert.equal(validFoodAnalysis({ ...analysis, sugestao: 'Faça jejum para perder peso.' }), false)
  assert.equal(validFoodAnalysis({ ...analysis, nutrientes: [{ ...analysis.nutrientes[0], fontes: ['Frango inventado'] }] }), false)
})
test('Beauty Food: sem comida ou incerta não admite estimativas nem nutrientes inventados', () => {
  for (const status of ['nao_alimento', 'incerta']) {
    const noFood = { status, descricao: 'Não consigo reconhecer uma refeição nesta foto.', alimentos: [], estimativas: null, nutrientes: [], sugestao: '' }
    assert.ok(validFoodAnalysis(noFood))
    assert.equal(validFoodAnalysis({ ...noFood, estimativas: analysis.estimativas }), false)
    assert.equal(validFoodAnalysis({ ...noFood, alimentos: ['Arroz'] }), false)
  }
})
test('Beauty Food: foto e análise persistem juntas, ordenadas; apagar preserva outros registros', async () => {
  const factory = new IDBFactory()
  const old = { id: 'old', data: '2026-12-10T10:00:00.000Z', foto: photo, analise: analysis }
  const recent = { ...old, id: 'new', data: '2026-12-11T10:00:00.000Z' }
  assert.deepEqual(await readMeals(factory), [])
  await saveMeal(old, factory); await saveMeal(recent, factory)
  assert.deepEqual(await readMeals(factory), [recent, old])
  await deleteMeal('new', factory)
  assert.deepEqual(await readMeals(factory), [old])
  assert.throws(() => saveMeal({ ...old, analise: {} }, factory))
  assert.deepEqual(await readMeals(factory), [old])
})
test('Beauty Food: falha de acesso ao banco é comunicada sem inventar sucesso', async () => {
  const factory = { open() { throw new Error('Quota/permission') } }
  await assert.rejects(readMeals(factory), /Quota/)
  await assert.rejects(saveMeal({ id: 'x', data: new Date().toISOString(), foto: photo, analise: analysis }, factory), /Quota/)
  await assert.rejects(deleteMeal('x', factory), /Quota/)
})
test('Beauty Food: envia só foto, sem cookies; mantém diagnósticos e valida resposta', async () => {
  assert.deepEqual(await analyzeMeal(settings, photo, undefined, async (url, opts) => {
    assert.equal(url, 'https://worker.test/refeicao')
    assert.deepEqual(JSON.parse(opts.body), { foto: photo })
    assert.equal(opts.credentials, 'omit'); assert.equal(opts.redirect, 'error'); assert.equal(opts.cache, 'no-store')
    return Response.json({ analise: analysis })
  }), analysis)
  await assert.rejects(analyzeMeal({}, photo), /Configure/)
  await assert.rejects(analyzeMeal(settings, 'https://evil.test/image'), /reduzida/)
  await assert.rejects(analyzeMeal(settings, photo, undefined, async () => Response.json({ erro: 'Sem créditos [IA_CREDITOS]' }, { status: 429 })), /IA_CREDITOS/)
  await assert.rejects(analyzeMeal(settings, photo, undefined, async () => Response.json({ analise: {} })), /IA_REFEICAO_INVALIDA/)
})
