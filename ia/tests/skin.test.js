import test from 'node:test'
import assert from 'node:assert/strict'
import { handleRequest } from '../src/index.js'
const env = { BLOOM_CODIGO: 'fake-code', OPENAI_API_KEY: 'fake-key', OPENAI_MODEL: 'gpt-5.4-mini' }
const p = { id: 'one', name: 'Hidratante facial', brand: 'Marca', category: 'Skincare', expiry: '2099-12' }
const data = { perfil: { tipo: 'seca', preocupacoes: 'Ressecamento' }, produtos: [p, { ...p, id: 'old', expiry: '2000-01' }] }
const rotina = { manha: [{ produtoId: 'one', funcao: 'Hidrata.' }], noite: [], alertas: ['Confira o rótulo.'], faltando: ['Proteção solar'] }
const response = value => Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(value) }] }] })
function req(body = data, code = env.BLOOM_CODIGO, origin = 'https://professorbossini.dev', method = 'POST') {
  return new Request('https://bloom.test/rotina', { method, headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Bloom-Codigo': code, 'Access-Control-Request-Method': 'POST' }, ...(method === 'POST' ? { body: JSON.stringify(body) } : {}) })
}
const forbidden = () => { assert.fail('Não deve chamar a API') }
test('rotina: origem, autenticação, preflight e validação sem fotos', async () => {
  assert.equal((await handleRequest(req(data, ''), env, forbidden)).status, 401)
  assert.equal((await handleRequest(req(data, env.BLOOM_CODIGO, 'https://evil.test'), env, forbidden)).status, 403)
  assert.equal((await handleRequest(req(data, '', 'https://professorbossini.dev', 'OPTIONS'), env, forbidden)).status, 204)
  for (const invalid of [{ ...data, foto: 'image' }, { ...data, produtos: [{ ...p, photo: 'image' }] }, { ...data, perfil: { tipo: 'seca', preocupacoes: 'x'.repeat(601) } }]) assert.equal((await handleRequest(req(invalid), env, forbidden)).status, 400)
  assert.equal((await handleRequest(req({ ...data, extra: 'x'.repeat(130 * 1024) }), env, forbidden)).status, 413)
})
test('rotina: transporte estruturado sem armazenamento e vencidos excluídos dos elegíveis', async () => {
  const result = await handleRequest(req(), env, async (_, options) => {
    const body = JSON.parse(options.body)
    assert.equal(body.store, false)
    assert.equal(body.max_output_tokens, 3000)
    assert.equal(body.text.format.strict, true)
    const payload = JSON.parse(body.input)
    assert.deepEqual(payload.elegiveis, ['one'])
    assert.deepEqual(payload.vencidos, ['old'])
    assert.match(body.instructions, /Não diagnostique/)
    assert.equal(options.redirect, 'manual')
    return response(rotina)
  })
  assert.equal(result.status, 200)
  assert.equal(result.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await result.json(), { rotina })
})
test('rotina: produto inventado ou vencido é recusado; armário vazio é aceito sem passos', async () => {
  for (const id of ['inventado', 'old']) {
    const r = await handleRequest(req(), env, async () => response({ ...rotina, manha: [{ produtoId: id, funcao: 'x' }] }))
    assert.equal((await r.json()).codigo, 'IA_ROTINA_INVALIDA')
  }
  const r = await handleRequest(req({ ...data, produtos: [] }), env, async () => response({ ...rotina, manha: [] }))
  assert.equal(r.status, 200)
})
