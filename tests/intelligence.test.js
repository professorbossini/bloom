import test from 'node:test'
import assert from 'node:assert/strict'
import { serverAddress, readAISettings, testAI, AI_SETTINGS_KEY } from '../src/intelligence.js'

test('endereço usa HTTPS e não admite credenciais, parâmetros ou caminhos arbitrários', () => {
  assert.equal(serverAddress('https://bloom.test/teste'), 'https://bloom.test')
  for (const address of ['http://bloom.test', 'https://user:secret@bloom.test', 'https://bloom.test/?code=secret', 'https://bloom.test/path', 'javascript:alert(1)']) assert.throws(() => serverAddress(address))
})
test('configurações locais podem ser reabertas, sem alterar produtos', () => {
  const settings = { server: 'https://bloom.test', code: 'teste' }
  assert.deepEqual(readAISettings({ getItem: key => { assert.equal(key, AI_SETTINGS_KEY); return JSON.stringify(settings) } }), settings)
  assert.deepEqual(readAISettings({ getItem: () => null }), { server: '', code: '' })
})
test('teste envia apenas pergunta e código, sem cookies ou redirecionamento', async () => {
  const answer = await testAI({ server: 'https://bloom.test', code: 'código teste' }, async (url, options) => {
    assert.equal(url, 'https://bloom.test/teste')
    assert.equal(decodeURIComponent(options.headers['X-Bloom-Codigo']), 'código teste')
    assert.equal(options.redirect, 'error')
    assert.equal(options.credentials, 'omit')
    assert.deepEqual(Object.keys(JSON.parse(options.body)), ['pergunta'])
    return Response.json({ resposta: 'Pronto!' })
  })
  assert.equal(answer, 'Pronto!')
  await assert.rejects(testAI({ server: 'https://bloom.test', code: 'x' }, async () => Response.json({ erro: 'Código incorreto' }, { status: 401 })), /Código incorreto/)
})
