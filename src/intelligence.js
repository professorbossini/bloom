export const AI_SETTINGS_KEY = 'bloom.ia.settings.v1'
export const TEST_QUESTION = 'Olá! Em uma frase, confirme que está pronto para ajudar no Bloom, meu armário de beleza.'
export function serverAddress(value) {
  const url = new URL(value.trim())
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || !['/', '', '/teste', '/teste/'].includes(url.pathname)) {
    throw new Error('Informe somente o endereço HTTPS do Worker, sem parâmetros, por exemplo https://bloom-ia.sua-conta.workers.dev.')
  }
  return url.origin
}
export function readAISettings(storage) {
  const raw = storage.getItem(AI_SETTINGS_KEY)
  if (!raw) return { server: '', code: '' }
  const data = JSON.parse(raw)
  if (typeof data.server !== 'string' || typeof data.code !== 'string') throw new Error('Configuração inválida.')
  return data
}
export async function testAI({ server, code }, transport = fetch, signal) {
  const response = await transport(`${serverAddress(server)}/teste`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Bloom-Codigo': encodeURIComponent(code) },
    body: JSON.stringify({ pergunta: TEST_QUESTION }), signal, redirect: 'error', credentials: 'omit', cache: 'no-store',
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.erro || 'O servidor recusou o teste. Confira o endereço e o código de acesso.')
  if (typeof data?.resposta !== 'string' || !data.resposta.trim()) throw new Error('O servidor não devolveu uma resposta válida.')
  return data.resposta
}

// A foto recebida do PhotoPicker já foi redesenhada, sem metadados, em JPEG de até 180 KB.
export async function analyzePhoto({ server, code }, photo, transport = fetch, signal) {
  if (!server || !code) throw new Error('Configure o endereço e o código na tela Inteligência primeiro.')
  if (typeof photo !== 'string' || !photo.startsWith('data:image/jpeg;base64,') || photo.length > 245783) throw new Error('Prepare uma foto reduzida antes de analisar. Troque a foto e tente novamente.')
  const response = await transport(`${serverAddress(server)}/produto`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Bloom-Codigo': encodeURIComponent(code) },
    body: JSON.stringify({ foto: photo }), signal, redirect: 'error', credentials: 'omit', cache: 'no-store',
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.erro || `O servidor recusou a análise. Confira se o Worker foi atualizado. [IA_SERVIDOR; HTTP ${response.status}]`)
  const p = data?.produto
  if (!p || typeof p.nome !== 'string' || p.nome.length > 120 || typeof p.marca !== 'string' || p.marca.length > 80 || !['', 'Skincare', 'Maquiagem', 'Cabelo', 'Corpo', 'Perfume'].includes(p.categoria)) throw new Error('O servidor devolveu campos inválidos. [IA_PRODUTO_FORMATO]')
  return { nome: p.nome, marca: p.marca, categoria: p.categoria }
}
