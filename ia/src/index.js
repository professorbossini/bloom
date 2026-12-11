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
export async function handleRequest(request, env, transport = (input, options) => globalThis.fetch(input, options)) {
  const origin = request.headers.get('Origin')
  const allowed = ORIGINS.has(origin)
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
    ...(allowed ? { 'Access-Control-Allow-Origin': origin } : {}),
  }
  const reply = (status, body) => new Response(JSON.stringify(body), { status, headers })
  // Mensagens e códigos definidos aqui; nunca repassamos mensagens, headers ou corpos brutos do provedor.
  const fail = (status, codigo, etapa, motivo, upstreamStatus) => reply(status, {
    erro: `${motivo} [${codigo}${upstreamStatus ? `; HTTP OpenAI ${upstreamStatus}` : ''}; etapa: ${etapa}; versão: ia-2026-12-11.1]`,
    codigo, etapa, versao: 'ia-2026-12-11.1', ...(upstreamStatus ? { statusOpenAI: upstreamStatus } : {}),
  })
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
  let stage = 'conexao'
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
      // Compatível com a data do Worker: não segue redirects e não encaminha a chave.
      redirect: 'manual',
    })
    if (response.status >= 300 && response.status < 400) {
      return fail(502, 'IA_REDIRECT', 'conexao', 'A API respondeu com um redirecionamento inesperado. Ele foi bloqueado para proteger a chave.', response.status)
    }
    stage = 'leitura'
    if (!response.ok) {
      // Só comparamos códigos conhecidos; conteúdo livre (inclusive error.message) nunca sai do Worker.
      const provider = await response.json().catch(() => null)
      const code = provider?.error?.code
      if (response.status === 401) return fail(502, 'IA_CHAVE_RECUSADA', 'api', 'A OpenAI recusou a chave. Confira OPENAI_API_KEY no Worker.', response.status)
      if (response.status === 403) return fail(502, 'IA_ACESSO_NEGADO', 'api', 'A OpenAI negou acesso. Confira as permissões e o projeto da chave.', response.status)
      if (code === 'model_not_found' || response.status === 404) return fail(502, 'IA_MODELO', 'api', 'O modelo não foi encontrado ou não está disponível para este projeto.', response.status)
      if (code === 'insufficient_quota') return fail(429, 'IA_CREDITOS', 'api', 'A conta OpenAI está sem cota ou créditos disponíveis. Confira o faturamento.', response.status)
      if (response.status === 429) return fail(429, 'IA_LIMITE', 'api', 'A OpenAI atingiu um limite de uso. Aguarde e confira os limites do projeto.', response.status)
      if (response.status === 400 || response.status === 422) return fail(502, 'IA_REQUISICAO', 'api', 'A OpenAI recusou o formato ou os parâmetros da consulta. Informe este código para revisar a integração.', response.status)
      return fail(502, 'IA_HTTP', 'api', 'A API OpenAI retornou um erro. Tente novamente e informe este código se persistir.', response.status)
    }
    let result
    try { result = await response.json() } catch {
      if (controller.signal.aborted) return fail(504, 'IA_TIMEOUT', 'leitura', 'A IA demorou mais de 25 segundos para responder.')
      return fail(502, 'IA_JSON', 'leitura', 'A API respondeu, mas o conteúdo recebido não é um JSON válido.')
    }
    stage = 'resposta'
    if (!Array.isArray(result?.output)) return fail(502, 'IA_FORMATO', stage, 'A API respondeu em um formato inesperado.')
    const answer = result.output.filter(item => item?.type === 'message').flatMap(item => Array.isArray(item.content) ? item.content : []).filter(item => item?.type === 'output_text' && typeof item.text === 'string').map(item => item.text).join('\n').trim()
    if (result.status === 'incomplete') return fail(502, 'IA_INCOMPLETA', stage, 'A IA atingiu um limite antes de concluir a resposta.')
    if (!answer) return fail(502, 'IA_SEM_TEXTO', stage, 'A IA respondeu sem texto para exibir.')
    return reply(200, { resposta: answer })
  } catch (error) {
    if (controller.signal.aborted) return fail(504, 'IA_TIMEOUT', stage, 'A IA demorou mais de 25 segundos para responder.')
    const detail = typeof error?.message === 'string' ? error.message : ''
    if (/invalid redirect|redirect value|fetch_redirect_error/i.test(detail)) return fail(502, 'IA_RUNTIME_REDIRECT', stage, 'A configuração de redirecionamento não é aceita pelo ambiente do Worker. Atualize o servidor.')
    if (/illegal invocation/i.test(detail)) return fail(502, 'IA_RUNTIME_FETCH', stage, 'O ambiente recusou a forma de chamar a conexão HTTP. Atualize o servidor.')
    if (/header|ByteString|ISO-8859|invalid character/i.test(detail)) return fail(502, 'IA_CABECALHO', stage, 'Não foi possível montar a autenticação HTTP. Confira se a chave foi copiada sem quebras de linha ou caracteres extras.')
    return fail(502, 'IA_REDE', stage, 'O Worker não conseguiu completar a comunicação com a OpenAI. Tente novamente; se persistir, informe este código.')

  } finally { clearTimeout(timer) }
}
export default { fetch: (request, env) => handleRequest(request, env) }
