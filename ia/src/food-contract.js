// Contrato compartilhado: estimativas são sempre intervalos, nunca valores pontuais.
export const FOOD_NOTICE = 'Os valores são estimativas feitas a partir de uma foto e não substituem a orientação de nutricionista. O Beauty Food não prescreve dieta nem orienta emagrecimento.'
export const FOOD_METRICS = { calorias: { label: 'Calorias', unit: 'kcal', max: 10000 }, proteinas: { label: 'Proteínas', unit: 'g', max: 1000 }, carboidratos: { label: 'Carboidratos', unit: 'g', max: 1000 }, gorduras: { label: 'Gorduras', unit: 'g', max: 1000 } }
const exact = (v, keys) => v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k))
const text = (v, max) => typeof v === 'string' && !!v.trim() && v.length <= max
export function validFoodAnalysis(v) {
  if (!exact(v, ['status', 'descricao', 'alimentos', 'estimativas', 'nutrientes', 'sugestao']) || !['reconhecida', 'nao_alimento', 'incerta'].includes(v.status) || !text(v.descricao, 600) || !Array.isArray(v.alimentos) || !Array.isArray(v.nutrientes)) return false
  // Defesa adicional contra valores pontuais na prosa e linguagem fora do escopo.
  const prose = [v.descricao, v.sugestao, ...v.alimentos, ...v.nutrientes.flatMap(n => [n?.nome, n?.funcao])].filter(x => typeof x === 'string').join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (/\d+(?:[.,]\d+)?\s*(?:kcal|calorias?|gramas?|g\b|kg\b)|emagrec|perd(?:a|er) (?:de )?peso|deficit calorico|queimar calorias|pular refeic|compensar calorias|jejum/i.test(prose)) return false
  if (v.status !== 'reconhecida') return v.alimentos.length === 0 && v.estimativas === null && v.nutrientes.length === 0 && v.sugestao === ''
  if (!v.alimentos.length || v.alimentos.length > 15 || !v.alimentos.every(a => text(a, 100)) || new Set(v.alimentos).size !== v.alimentos.length || !text(v.sugestao, 400) || !exact(v.estimativas, Object.keys(FOOD_METRICS))) return false
  for (const [key, metric] of Object.entries(FOOD_METRICS)) {
    const range = v.estimativas[key]
    if (!exact(range, ['min', 'max']) || !Number.isInteger(range.min) || !Number.isInteger(range.max) || range.min < 0 || range.max > metric.max || range.min >= range.max || range.max - range.min < Math.max(key === 'calorias' ? 10 : 1, Math.ceil(range.max * 0.1))) return false
  }
  return v.nutrientes.length <= 8 && v.nutrientes.every(n => exact(n, ['nome', 'fontes', 'funcao']) && text(n.nome, 80) && text(n.funcao, 400) && Array.isArray(n.fontes) && n.fontes.length > 0 && n.fontes.length <= 15 && n.fontes.every(f => v.alimentos.includes(f)))
}
