import test from 'node:test'
import assert from 'node:assert/strict'
import { handleRequest } from '../src/index.js'
const env = { BLOOM_CODIGO: 'fake-code', OPENAI_API_KEY: 'fake-key', OPENAI_MODEL: 'gpt-5.4-mini' }
const foto = 'data:image/jpeg;base64,' + btoa('\xff\xd8\xff\xe0meal\xff\xd9')
const analysis = { status: 'reconhecida', descricao: 'Parece uma porção de arroz; preparo e quantidade são incertos.', alimentos: ['Arroz'], estimativas: { calorias: { min: 150, max: 250 }, proteinas: { min: 2, max: 5 }, carboidratos: { min: 30, max: 50 }, gorduras: { min: 0, max: 5 } }, nutrientes: [], sugestao: 'Você pode variar os vegetais na próxima refeição, se fizer sentido para suas preferências.' }
function req(body = { foto }, code = env.BLOOM_CODIGO, origin = 'https://professorbossini.dev', method = 'POST') {
  return new Request('https://worker.test/refeicao', { method, headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Bloom-Codigo': code, 'Access-Control-Request-Method': 'POST' }, ...(method === 'POST' ? { body: JSON.stringify(body) } : {}) })
}
const out = value => Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(value) }] }] })
const forbidden = () => assert.fail('Não deve chamar OpenAI')
test('refeição: autenticação, CORS, preflight, limite e JPEG sem URL externa', async () => {
  assert.equal((await handleRequest(req({ foto }, ''), env, forbidden)).status, 401)
  assert.equal((await handleRequest(req({ foto }, env.BLOOM_CODIGO, 'https://evil.test'), env, forbidden)).status, 403)
  assert.equal((await handleRequest(req({ foto }, '', 'https://professorbossini.dev', 'OPTIONS'), env, forbidden)).status, 204)
  for (const body of [{ foto: 'https://evil.test' }, { foto, extra: 'x' }, { foto: 'data:image/jpeg;base64,YWJj' }]) assert.equal((await handleRequest(req(body), env, forbidden)).status, 400)
  assert.equal((await handleRequest(req({ foto: 'x'.repeat(260 * 1024) }), env, forbidden)).status, 413)
})
test('refeição: imagem, esquema e no-store; mantém resposta por faixas', async () => {
  const r = await handleRequest(req(), env, async (_, opts) => {
    const body = JSON.parse(opts.body)
    assert.equal(body.input[0].content[1].image_url, foto)
    assert.equal(body.text.format.name, 'beauty_food')
    assert.equal(body.store, false)
    assert.match(body.instructions, /Não faça diagnóstico/)
    assert.equal(opts.redirect, 'manual')
    return out(analysis)
  })
  assert.equal(r.status, 200)
  assert.equal(r.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await r.json(), { analise: analysis })
})
test('refeição: imagem não reconhecida não inventa macros; intervalos inválidos são recusados', async () => {
  const empty = { status: 'incerta', descricao: 'Foto pouco nítida.', alimentos: [], estimativas: null, nutrientes: [], sugestao: '' }
  assert.deepEqual(await (await handleRequest(req(), env, async () => out(empty))).json(), { analise: empty })
  for (const invalid of [{ ...empty, estimativas: analysis.estimativas }, { ...analysis, estimativas: { ...analysis.estimativas, calorias: { min: 200, max: 200 } } }]) {
    const r = await handleRequest(req(), env, async () => out(invalid))
    assert.equal((await r.json()).codigo, 'IA_REFEICAO_INVALIDA')
  }
  const r = await handleRequest(req(), env, async () => Response.json({ error: { code: 'insufficient_quota', message: 'secret-do-not-echo' } }, { status: 429 }))
  const message = await r.text()
  assert.match(message, /IA_CREDITOS/); assert.ok(!message.includes('secret-do-not-echo'))
})
