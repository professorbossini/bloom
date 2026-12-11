import { readProducts } from './products.js'
import { serverAddress } from './intelligence.js'
import { validProfile, validSkinInput, validRoutine, calendarMonth } from '../ia/src/skin-contract.js'
export const PROFILE_KEY = 'bloom.skin.profile.v1'
export const ROUTINE_KEY = 'bloom.skin.routine.v1'
export function skinProducts(storage) {
  return readProducts(storage).map(({ id, name, brand, category, expiry }) => ({ id, name, brand, category, expiry: expiry || '' }))
}
export function readSkinProfile(storage) {
  const raw = storage.getItem(PROFILE_KEY)
  if (!raw) return null
  const value = JSON.parse(raw)
  if (!validProfile(value)) throw new Error('Não foi possível ler o perfil salvo. Preencha e salve seu perfil novamente.')
  return value
}
export function readSkinRoutine(storage) {
  const raw = storage.getItem(ROUTINE_KEY)
  if (!raw) return null
  const value = JSON.parse(raw)
  if (!value || !Number.isFinite(Date.parse(value.data)) || !validSkinInput(value.contexto) || typeof value.assinatura !== 'string' || !validRoutine(value.rotina, value.contexto.produtos, calendarMonth(new Date(value.data)))) throw new Error('Não foi possível ler a rotina salva. Peça uma nova rotina; os produtos não foram alterados.')
  return value
}
export async function requestRoutine(settings, input, signal, transport = fetch) {
  if (!settings.server || !settings.code) throw new Error('Configure o endereço e o código na tela Inteligência e clique em Testar primeiro.')
  if (!validSkinInput(input)) throw new Error('Confira seu perfil e os dados dos produtos. O Skin Lab aceita até 200 produtos por rotina.')
  const response = await transport(`${serverAddress(settings.server)}/rotina`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Bloom-Codigo': encodeURIComponent(settings.code) },
    body: JSON.stringify(input), signal, redirect: 'error', credentials: 'omit', cache: 'no-store',
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.erro || `O servidor recusou a rotina. Confira se o Worker foi atualizado. [IA_ROTINA; HTTP ${response.status}]`)
  if (!validRoutine(data?.rotina, input.produtos)) throw new Error('O servidor devolveu uma rotina inválida ou com produtos indisponíveis. [IA_ROTINA_INVALIDA]')
  return data.rotina
}
