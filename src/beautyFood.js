import { serverAddress } from './intelligence.js'
import { validFoodAnalysis } from '../ia/src/food-contract.js'
const DB_NAME = 'bloom-meals'
const STORE = 'analyses'
export function validMealPhoto(photo) {
  return typeof photo === 'string' && photo.startsWith('data:image/jpeg;base64,') && photo.length <= 245783
}
async function transaction(mode, operation, factory = window.indexedDB) {
  const db = await new Promise((resolve, reject) => {
    const request = factory.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      let value
      tx.oncomplete = () => resolve(value)
      tx.onerror = () => reject(tx.error || new Error('Falha no armazenamento.'))
      tx.onabort = () => reject(tx.error || new Error('Gravação interrompida.'))
      operation(tx.objectStore(STORE), result => { value = result })
    })
  } finally { db.close() }
}
export function validMealRecord(record) {
  return record && typeof record.id === 'string' && !!record.id && typeof record.data === 'string' && Number.isFinite(Date.parse(record.data)) && validMealPhoto(record.foto) && validFoodAnalysis(record.analise)
}
export async function readMeals(factory) {
  const records = await transaction('readonly', (store, done) => {
    const request = store.getAll()
    request.onsuccess = () => done(request.result)
  }, factory)
  if (!records.every(validMealRecord)) throw new Error('Há uma análise salva que não pôde ser lida. Nenhum dado foi apagado.')
  return records.sort((a, b) => Date.parse(b.data) - Date.parse(a.data) || b.id.localeCompare(a.id))
}
export function saveMeal(record, factory) {
  if (!validMealRecord(record)) throw new Error('A análise não é válida para salvar.')
  // Foto e resultado são gravados juntos: nenhuma gravação parcial entre bancos.
  return transaction('readwrite', store => store.put(record), factory)
}
export function deleteMeal(id, factory) {
  return transaction('readwrite', store => store.delete(id), factory)
}
export async function analyzeMeal(settings, photo, signal, transport = fetch) {
  if (!settings.server || !settings.code) throw new Error('Configure o endereço e o código na tela Inteligência e clique em Testar primeiro.')
  if (!validMealPhoto(photo)) throw new Error('Escolha uma foto reduzida antes de analisar.')
  const response = await transport(`${serverAddress(settings.server)}/refeicao`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Bloom-Codigo': encodeURIComponent(settings.code) },
    body: JSON.stringify({ foto: photo }), signal, redirect: 'error', credentials: 'omit', cache: 'no-store',
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.erro || `O servidor recusou a análise. Confira se o Worker foi atualizado. [IA_REFEICAO; HTTP ${response.status}]`)
  if (!validFoodAnalysis(data?.analise)) throw new Error('A IA não devolveu faixas ou informações válidas. [IA_REFEICAO_INVALIDA]')
  return data.analise
}
