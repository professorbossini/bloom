import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'

const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'))
const env = { OPENAI_API_KEY: 'fake-runtime-key', BLOOM_CODIGO: 'fake-runtime-code', OPENAI_MODEL: 'gpt-5.4-mini' }
const input = { method: 'POST', headers: { Origin: 'https://professorbossini.dev', 'Content-Type': 'application/json', 'X-Bloom-Codigo': env.BLOOM_CODIGO }, body: JSON.stringify({ pergunta: 'Olá!' }) }

test('workerd: fetch real do Worker usa opções aceitas, sem chamar OpenAI real', async () => {
  let calls = 0
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, scriptPath: new URL('../src/index.js', import.meta.url).pathname,
    compatibilityDate: config.compatibility_date, bindings: env,
    outboundService: async request => {
      calls++
      assert.equal(request.url, 'https://api.openai.com/v1/responses')
      assert.equal(request.headers.get('authorization'), `Bearer ${env.OPENAI_API_KEY}`)
      return Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: 'Conectado no runtime!' }] }] })
    },
  }))
  try {
    const response = await mf.dispatchFetch('https://worker.test/teste', input)
    assert.equal(response.status, 200, await response.clone().text())
    assert.deepEqual(await response.json(), { resposta: 'Conectado no runtime!' })
    assert.equal(calls, 1)
  } finally { await mf.dispose() }
})

test('workerd: redirecionamento não encaminha segredo nem chama destino', async () => {
  let calls = 0
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, scriptPath: new URL('../src/index.js', import.meta.url).pathname,
    compatibilityDate: config.compatibility_date, bindings: env,
    outboundService: async () => { calls++; return new Response(null, { status: 302, headers: { Location: 'https://unexpected.test/' } }) },
  }))
  try {
    const response = await mf.dispatchFetch('https://worker.test/teste', input)
    assert.equal(response.status, 502)
    assert.equal((await response.json()).codigo, 'IA_REDIRECT')
    assert.equal(calls, 1)
  } finally { await mf.dispose() }
})

test('workerd: rota de foto integra imagem e retorno estruturado no transporte nativo', async () => {
  const photo = 'data:image/jpeg;base64,' + btoa('\xff\xd8\xff\xe0label\xff\xd9')
  const product = { nome: '', marca: '', categoria: '' }
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, scriptPath: new URL('../src/index.js', import.meta.url).pathname,
    compatibilityDate: config.compatibility_date, bindings: env,
    outboundService: async request => {
      const body = await request.json()
      assert.equal(body.input[0].content[1].image_url, photo)
      assert.equal(body.store, false)
      return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(product) }] }] })
    },
  }))
  try {
    const response = await mf.dispatchFetch('https://worker.test/produto', { ...input, body: JSON.stringify({ foto: photo }) })
    assert.equal(response.status, 200, await response.clone().text())
    assert.deepEqual(await response.json(), { produto: product })
  } finally { await mf.dispose() }
})
