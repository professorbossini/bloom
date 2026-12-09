import test from 'node:test'
import assert from 'node:assert/strict'
import { handleRequest } from '../src/index.js'
const origin = 'https://professorbossini.github.io'
// Valores fictícios usados apenas pelos testes, sem acesso a nenhuma conta.
const env = { OPENAI_API_KEY: 'chave-ficticia-de-teste', BLOOM_CODIGO: 'codigo-ficticio', OPENAI_MODEL: 'gpt-5.4-mini' }
function request({ method = 'POST', source = origin, code = env.BLOOM_CODIGO, body = JSON.stringify({ pergunta: 'Olá!' }), path = '/teste', headers = {} } = {}) {
  return new Request(`https://worker.test${path}`, { method, headers: { ...(source ? { Origin: source } : {}), ...(code ? { 'X-Bloom-Codigo': encodeURIComponent(code) } : {}), 'Content-Type': 'application/json', ...headers }, ...(['GET','OPTIONS'].includes(method) ? {} : { body }) })
}
const forbiddenCall = () => { throw new Error('A API não deveria ser chamada') }

test('somente as duas origens exatas são permitidas, sem wildcard', async () => {
  for (const source of [null, 'null', 'https://outro.test', 'https://professorbossini.dev.evil.test', 'http://professorbossini.dev']) {
    const response = await handleRequest(request({ source }), env, forbiddenCall)
    assert.equal(response.status, 403)
    assert.equal(response.headers.get('access-control-allow-origin'), null)
  }
  for (const source of [origin, 'https://professorbossini.dev']) {
    const response = await handleRequest(request({ source, code: '' }), env, forbiddenCall)
    assert.equal(response.status, 401)
    assert.equal(response.headers.get('access-control-allow-origin'), source)
  }
})
test('preflight funciona sem código e nunca chama IA', async () => {
  const response = await handleRequest(request({ method: 'OPTIONS', code: '', headers: { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,x-bloom-codigo' } }), env, forbiddenCall)
  assert.equal(response.status, 204)
  assert.equal(response.headers.get('access-control-allow-methods'), 'POST')
  assert.equal((await handleRequest(request({ method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'DELETE' } }), env, forbiddenCall)).status, 403)
})
test('sem código, código errado, caminho/método inválidos e segredo ausente são recusados', async () => {
  for (const code of ['', 'errado']) assert.equal((await handleRequest(request({ code }), env, forbiddenCall)).status, 401)
  assert.equal((await handleRequest(request({ path: '/outra' }), env, forbiddenCall)).status, 404)
  assert.equal((await handleRequest(request({ method: 'GET' }), env, forbiddenCall)).status, 405)
  assert.equal((await handleRequest(request(), {}, forbiddenCall)).status, 503)
})
test('valida JSON, comprimento e corpo limitado antes de chamar a API', async () => {
  for (const body of ['{', '{}', 'null', JSON.stringify({ pergunta: '' }), JSON.stringify({ pergunta: 'a'.repeat(501) }), JSON.stringify({ pergunta: 'Olá', imagem: 'extra' })]) assert.equal((await handleRequest(request({ body }), env, forbiddenCall)).status, 400)
  assert.equal((await handleRequest(request({ body: 'a'.repeat(4097) }), env, forbiddenCall)).status, 413)
  assert.equal((await handleRequest(request({ headers: { 'Content-Type': 'text/plain' } }), env, forbiddenCall)).status, 415)
})
test('usa segredo só no servidor e modelo configurável, sem armazenar resposta na API', async () => {
  const response = await handleRequest(request(), { ...env, OPENAI_MODEL: 'modelo-configurado' }, async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses')
    assert.equal(options.headers.Authorization, `Bearer ${env.OPENAI_API_KEY}`)
    const body = JSON.parse(options.body)
    assert.equal(body.model, 'modelo-configurado')
    assert.equal(body.store, false)
    assert.equal(body.input, 'Olá!')
    assert.equal(body.max_output_tokens, 512)
    assert.ok(!options.body.includes(env.BLOOM_CODIGO))
    return Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: 'Olá, Bloom!' }] }] })
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { resposta: 'Olá, Bloom!' })
})
test('erros da OpenAI não revelam mensagens internas ou segredos', async () => {
  for (const status of [401, 429, 500]) {
    const response = await handleRequest(request(), env, async () => new Response(env.OPENAI_API_KEY, { status }))
    assert.equal(response.status, status === 429 ? 429 : 502)
    assert.ok(!(await response.text()).includes(env.OPENAI_API_KEY))
  }
  assert.equal((await handleRequest(request(), env, async () => { throw new Error(env.OPENAI_API_KEY) })).status, 502)
  assert.equal((await handleRequest(request(), env, async () => Response.json({ output: [] }))).status, 502)
})
