import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'

const runtimeModules = ['index.js', 'skin-contract.js', 'skin-routine.js', 'food-contract.js', 'food-analysis.js'].map(name => ({ type: 'ESModule', path: new URL(`../src/${name}`, import.meta.url).pathname }))
const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'))
const env = { OPENAI_API_KEY: 'fake-runtime-key', BLOOM_CODIGO: 'fake-runtime-code', OPENAI_MODEL: 'gpt-5.4-mini' }
const input = { method: 'POST', headers: { Origin: 'https://professorbossini.dev', 'Content-Type': 'application/json', 'X-Bloom-Codigo': env.BLOOM_CODIGO }, body: JSON.stringify({ pergunta: 'Olá!' }) }

test('workerd: fetch real do Worker usa opções aceitas, sem chamar OpenAI real', async () => {
  let calls = 0
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: runtimeModules,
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
    modules: runtimeModules,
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
    modules: runtimeModules,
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

test('workerd: rotina com módulos, data brasileira e retorno estruturado', async () => {
  const data = { perfil: { tipo: 'normal', preocupacoes: '' }, produtos: [] }
  const routine = { manha: [], noite: [], alertas: ['Sem produtos identificáveis.'], faltando: ['Limpeza suave', 'Hidratação', 'Proteção solar'] }
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: runtimeModules, compatibilityDate: config.compatibility_date, bindings: env,
    outboundService: async request => {
      const body = await request.json()
      assert.match(JSON.parse(body.input).mesAtual, /^\d{4}-\d{2}$/)
      assert.equal(body.text.format.name, 'rotina_skin_lab')
      return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(routine) }] }] })
    },
  }))
  try {
    const response = await mf.dispatchFetch('https://worker.test/rotina', { ...input, body: JSON.stringify(data) })
    assert.equal(response.status, 200, await response.clone().text())
    assert.deepEqual(await response.json(), { rotina: routine })
  } finally { await mf.dispose() }
})

test('workerd: refeição envia imagem e retorna não reconhecimento sem inventar valores', async () => {
  const foto = 'data:image/jpeg;base64,' + btoa('\xff\xd8\xff\xe0meal\xff\xd9')
  const analise = { status: 'nao_alimento', descricao: 'Não vejo comida nesta imagem.', alimentos: [], estimativas: null, nutrientes: [], sugestao: '' }
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: runtimeModules, compatibilityDate: config.compatibility_date, bindings: env,
    outboundService: async request => {
      const body = await request.json()
      assert.equal(body.input[0].content[1].image_url, foto)
      assert.equal(body.text.format.name, 'beauty_food')
      return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(analise) }] }] })
    },
  }))
  try {
    const response = await mf.dispatchFetch('https://worker.test/refeicao', { ...input, body: JSON.stringify({ foto }) })
    assert.equal(response.status, 200, await response.clone().text())
    assert.deepEqual(await response.json(), { analise })
  } finally { await mf.dispose() }
})
