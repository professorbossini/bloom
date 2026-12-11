// Contrato compartilhado entre aplicativo e Worker; não contém segredos.
export const SKIN_TYPES = ['seca', 'oleosa', 'mista', 'normal', 'sensível']
export const SKIN_NOTICE = 'Orientação geral de skincare. Não substitui a avaliação de dermatologista e não faz diagnóstico.'
export const MISSING_TYPES = ['Limpeza suave', 'Hidratação', 'Proteção solar']
const categories = ['Skincare', 'Maquiagem', 'Cabelo', 'Corpo', 'Perfume']
const exact = (value, keys) => value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))
const text = (value, max, empty = false) => typeof value === 'string' && value.length <= max && (empty || !!value.trim())
export function validProfile(value) {
  return exact(value, ['tipo', 'preocupacoes']) && SKIN_TYPES.includes(value.tipo) && text(value.preocupacoes, 600, true)
}
export function validSkinInput(value) {
  return exact(value, ['perfil', 'produtos']) && validProfile(value.perfil) && Array.isArray(value.produtos) && value.produtos.length <= 200 && new Set(value.produtos.map(p => p?.id)).size === value.produtos.length && value.produtos.every(p =>
    exact(p, ['id', 'name', 'brand', 'category', 'expiry']) && text(p.id, 100) && text(p.name, 120) && text(p.brand, 80) && categories.includes(p.category) && (p.expiry === '' || typeof p.expiry === 'string' && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(p.expiry)))
}
export function calendarMonth(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit' }).formatToParts(date)
  return `${parts.find(p => p.type === 'year').value}-${parts.find(p => p.type === 'month').value}`
}
export function expiredProducts(products, month = calendarMonth()) {
  return products.filter(p => p.expiry && p.expiry < month)
}
export function eligibleProducts(products, month = calendarMonth()) {
  const expired = new Set(expiredProducts(products, month).map(p => p.id))
  return products.filter(p => p.category === 'Skincare' && !expired.has(p.id))
}
export function validRoutine(value, products, month = calendarMonth()) {
  if (!exact(value, ['manha', 'noite', 'alertas', 'faltando'])) return false
  const ids = new Set(eligibleProducts(products, month).map(p => p.id))
  for (const period of ['manha', 'noite']) {
    const steps = value[period]
    if (!Array.isArray(steps) || steps.length > 10 || new Set(steps.map(s => s?.produtoId)).size !== steps.length || !steps.every(s => exact(s, ['produtoId', 'funcao']) && ids.has(s.produtoId) && text(s.funcao, 300))) return false
  }
  return Array.isArray(value.alertas) && value.alertas.length <= 10 && value.alertas.every(a => text(a, 500)) && Array.isArray(value.faltando) && value.faltando.length <= 3 && new Set(value.faltando).size === value.faltando.length && value.faltando.every(a => MISSING_TYPES.includes(a))
}
export function skinFingerprint(input, month = calendarMonth()) {
  return JSON.stringify({ perfil: input.perfil, produtos: [...input.produtos].sort((a, b) => a.id.localeCompare(b.id)), mes: month })
}
