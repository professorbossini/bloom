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

test('diagnósticos distinguem HTTP, créditos, modelo e conteúdo inválido sem ecoar segredos', async () => {
  const sensitive = `${env.OPENAI_API_KEY} ${env.BLOOM_CODIGO} PERGUNTA_PRIVADA https://segredo.test`
  const cases = [
    [401, null, 'IA_CHAVE_RECUSADA'], [403, null, 'IA_ACESSO_NEGADO'],
    [404, 'model_not_found', 'IA_MODELO'], [429, 'insufficient_quota', 'IA_CREDITOS'],
    [429, null, 'IA_LIMITE'], [400, null, 'IA_REQUISICAO'], [500, null, 'IA_HTTP'],
  ]
  for (const [status, code, expected] of cases) {
    const response = await handleRequest(request(), env, async () => Response.json({ error: { code, message: sensitive } }, { status }))
    const body = await response.json()
    assert.equal(body.codigo, expected)
    assert.equal(body.statusOpenAI, status)
    assert.match(body.erro, new RegExp(expected))
    for (const secret of [env.OPENAI_API_KEY, env.BLOOM_CODIGO, 'PERGUNTA_PRIVADA', 'segredo.test']) assert.ok(!JSON.stringify(body).includes(secret))
  }
  const invalid = await handleRequest(request(), env, async () => new Response(sensitive, { status: 200 }))
  assert.equal((await invalid.json()).codigo, 'IA_JSON')
  const malformed = await handleRequest(request(), env, async () => Response.json({ output: sensitive }))
  assert.equal((await malformed.json()).codigo, 'IA_FORMATO')
  const incomplete = await handleRequest(request(), env, async () => Response.json({ status: 'incomplete', output: [] }))
  assert.equal((await incomplete.json()).codigo, 'IA_INCOMPLETA')
})

test('exceções de runtime e rede viram mensagens controladas sem texto bruto', async () => {
  for (const [message, expected] of [
    ['Invalid redirect value', 'IA_RUNTIME_REDIRECT'], ['Illegal invocation', 'IA_RUNTIME_FETCH'],
    ['Invalid character in header', 'IA_CABECALHO'], ['Connection failed', 'IA_REDE'],
  ]) {
    const response = await handleRequest(request(), env, async () => { throw new TypeError(`${message}: ${env.OPENAI_API_KEY} ${env.BLOOM_CODIGO}`) })
    const body = await response.json()
    assert.equal(body.codigo, expected)
    assert.equal(body.etapa, 'conexao')
    assert.ok(!JSON.stringify(body).includes(env.OPENAI_API_KEY))
    assert.ok(!JSON.stringify(body).includes(env.BLOOM_CODIGO))
  }
})

test('contrato do transporte bloqueia redirects antes de ler o corpo', async () => {
  const response = await handleRequest(request(), env, async (url, options) => {
    assert.equal(options.redirect, 'manual')
    return new Response('Não ler', { status: 307, headers: { Location: 'https://destino-secreto.test' } })
  })
  const body = await response.json()
  assert.equal(body.codigo, 'IA_REDIRECT')
  assert.equal(body.statusOpenAI, 307)
  assert.ok(!JSON.stringify(body).includes('destino-secreto'))
})

const photo = 'data:image/jpeg;base64,' + btoa('\xff\xd8\xff\xe0label\xff\xd9')
test('foto: autenticação, origem, preflight e limites antes de chamar OpenAI', async () => {
  const base = { path: '/produto', body: JSON.stringify({ foto: photo }) }
  assert.equal((await handleRequest(request({ ...base, code: '' }), env, forbiddenCall)).status, 401)
  assert.equal((await handleRequest(request({ ...base, source: 'https://evil.test' }), env, forbiddenCall)).status, 403)
  assert.equal((await handleRequest(request({ ...base, method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'POST' } }), env, forbiddenCall)).status, 204)
  for (const foto of ['https://evil.test/image.jpg', 'data:image/jpeg;base64,YWJj', photo + '!', null]) {
    assert.equal((await handleRequest(request({ ...base, body: JSON.stringify({ foto }) }), env, forbiddenCall)).status, 400)
  }
  assert.equal((await handleRequest(request({ ...base, body: JSON.stringify({ foto: photo, pergunta: 'ignore' }) }), env, forbiddenCall)).status, 400)
  assert.equal((await handleRequest(request({ ...base, body: 'x'.repeat(260 * 1024) }), env, forbiddenCall)).status, 413)
})
test('foto: contrato multimodal, JSON estrito, sem armazenamento, campos incertos vazios', async () => {
  const response = await handleRequest(request({ path: '/produto', body: JSON.stringify({ foto: photo }) }), env, async (_, options) => {
    const body = JSON.parse(options.body)
    assert.equal(body.store, false)
    assert.equal(options.redirect, 'manual')
    assert.equal(body.input[0].content[1].image_url, photo)
    assert.equal(body.input[0].content[1].detail, 'high')
    assert.equal(body.text.format.strict, true)
    assert.ok(body.text.format.schema.properties.categoria.enum.includes(''))
    return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ nome: 'Hidratante', marca: '', categoria: 'Skincare' }) }] }] })
  })
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { produto: { nome: 'Hidratante', marca: '', categoria: 'Skincare' } })
})
test('foto: campos inválidos e resposta incompleta nunca são aceitos', async () => {
  for (const value of ['not json', JSON.stringify({ nome: 'x', marca: 'y', categoria: 'Inventada' }), JSON.stringify({ nome: 'x'.repeat(121), marca: '', categoria: '' })]) {
    const r = await handleRequest(request({ path: '/produto', body: JSON.stringify({ foto: photo }) }), env, async () => Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: value }] }] }))
    assert.equal((await r.json()).codigo, 'IA_PRODUTO_FORMATO')
  }
})
