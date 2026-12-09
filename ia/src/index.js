const ORIGINS = new Set(['https://professorbossini.github.io', 'https://professorbossini.dev'])
const MAX_BODY = 4096

async function sameSecret(received, expected) {
  const encoder = new TextEncoder()
  const [left, right] = await Promise.all([received, expected].map(value => crypto.subtle.digest('SHA-256', encoder.encode(value))))
  const a = new Uint8Array(left), b = new Uint8Array(right)
  let difference = 0
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i]
  return difference === 0
}

async function readBody(request) {
  if (Number(request.headers.get('content-length')) > MAX_BODY) throw new Error('large')
  const reader = request.body?.getReader()
  if (!reader) throw new Error('invalid')
  const chunks = []
  let length = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      length += value.byteLength
      if (length > MAX_BODY) { await reader.cancel(); throw new Error('large') }
      chunks.push(value)
    }
  } finally { reader.releaseLock() }
  const bytes = new Uint8Array(length)
  let offset = 0
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length }
  return JSON.parse(new TextDecoder().decode(bytes))
}

// O parâmetro de transporte permite testar sem usar uma chave real ou consumir a API.
export async function handleRequest(request, env, transport = fetch) {
  const origin = request.headers.get('Origin')
  const allowed = ORIGINS.has(origin)
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
    ...(allowed ? { 'Access-Control-Allow-Origin': origin } : {}),
  }
  const reply = (status, body) => new Response(JSON.stringify(body), { status, headers })
  if (!allowed) return reply(403, { erro: 'Origem não permitida.' })
  if (new URL(request.url).pathname !== '/teste') return reply(404, { erro: 'Endereço não encontrado.' })
  // Preflight não usa segredos nem chama a OpenAI. A chamada POST sempre exige o código.
  if (request.method === 'OPTIONS') {
    const requested = (request.headers.get('Access-Control-Request-Headers') || '').toLowerCase().split(',').map(value => value.trim()).filter(Boolean)
    if (request.headers.get('Access-Control-Request-Method') !== 'POST' || requested.some(value => !['content-type', 'x-bloom-codigo'].includes(value))) return reply(403, { erro: 'Solicitação não permitida.' })
    return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type, X-Bloom-Codigo', 'Access-Control-Max-Age': '600' } })
  }
  if (request.method !== 'POST') return reply(405, { erro: 'Use POST para testar.' })
  if (!env.BLOOM_CODIGO || !env.OPENAI_API_KEY || !env.OPENAI_MODEL) return reply(503, { erro: 'Servidor ainda não configurado. Confira os segredos e o modelo na Cloudflare.' })
  let code = ''
  try { code = decodeURIComponent(request.headers.get('X-Bloom-Codigo') || '') } catch { /* Código malformado é recusado. */ }
  if (!code || code.length > 256 || !await sameSecret(code, env.BLOOM_CODIGO)) return reply(401, { erro: 'Código de acesso incorreto.' })
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415, { erro: 'Envie JSON.' })
  let data
  try { data = await readBody(request) } catch (error) {
    return reply(error.message === 'large' ? 413 : 400, { erro: error.message === 'large' ? 'Pergunta muito grande.' : 'JSON inválido.' })
  }
  if (!data || typeof data.pergunta !== 'string' || !data.pergunta.trim() || data.pergunta.trim().length > 500 || Object.keys(data).some(key => key !== 'pergunta')) return reply(400, { erro: 'Envie somente uma pergunta de 1 a 500 caracteres.' })
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 25000)
  try {
    const response = await transport('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        instructions: 'Você é o assistente do Bloom, um armário de beleza. Responda em português do Brasil, de forma breve, em até três frases.',
        input: data.pergunta.trim(),
        max_output_tokens: 512,
        store: false,
      }),
      signal: controller.signal,
      redirect: 'error',
    })
    if (!response.ok) return reply(response.status === 429 ? 429 : 502, { erro: response.status === 429 ? 'A IA atingiu um limite de uso ou de créditos. Verifique sua conta OpenAI e tente novamente.' : 'Não foi possível consultar a IA. Confira a chave, o modelo e a conta OpenAI no servidor.' })
    const result = await response.json()
    const answer = (result.output || []).filter(item => item.type === 'message').flatMap(item => item.content || []).filter(item => item.type === 'output_text').map(item => item.text).join('\n').trim()
    if (!answer || result.status === 'incomplete') return reply(502, { erro: 'A IA não retornou uma resposta completa. Tente novamente.' })
    return reply(200, { resposta: answer })
  } catch {
    return reply(controller.signal.aborted ? 504 : 502, { erro: controller.signal.aborted ? 'A IA demorou para responder. Tente novamente.' : 'Não foi possível conectar à IA. Tente novamente.' })
  } finally { clearTimeout(timer) }
}
export default { fetch: (request, env) => handleRequest(request, env) }
