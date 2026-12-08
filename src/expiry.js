const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export function isValidExpiry(value) {
  return typeof value === 'string' && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value)
}

export function formatExpiry(value) {
  if (!isValidExpiry(value)) return ''
  const [year, month] = value.split('-').map(Number)
  return `Vence em ${MONTHS[month - 1]} de ${year}`
}

export function expiryStatus(value, today = new Date()) {
  if (!isValidExpiry(value)) return null
  const [year, month] = value.split('-').map(Number)
  // Comparamos dias do calendário local, sem efeitos de horário de verão.
  // Mês/ano é válido até o fim do último dia daquele mês.
  const lastDay = Date.UTC(year, month, 0)
  const currentDay = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const daysLeft = (lastDay - currentDay) / 86400000
  if (daysLeft < 0) return 'expired'
  if (daysLeft <= 30) return 'soon'
  return null
}

export function expirySummary(products, today = new Date()) {
  return products.reduce((summary, product) => {
    const status = expiryStatus(product.expiry, today)
    if (status) summary[status] += 1
    return summary
  }, { soon: 0, expired: 0 })
}
