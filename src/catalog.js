// Seleção editorial de 100 tipos comuns, sem marcas; não é um ranking de vendas.
const groups = {
  Skincare: `Hidratante facial|jar
Protetor solar|tube
Sabonete facial|pump
Gel de limpeza facial|tube
Espuma de limpeza facial|pump
Água micelar|bottle
Demaquilante|bottle
Demaquilante bifásico|bottle
Óleo de limpeza facial|pump
Balm de limpeza|jar
Tônico facial|bottle
Sérum facial|dropper
Sérum de vitamina C|dropper
Sérum de ácido hialurônico|dropper
Sérum de niacinamida|dropper
Creme com retinol|tube
Creme para área dos olhos|tube
Esfoliante facial|tube
Máscara facial de argila|jar
Máscara facial em tecido|sachet
Máscara facial hidratante|jar
Hidratante labial|lipstick
Esfoliante labial|jar
Bruma facial|spray
Gel secativo|tube`,
  Maquiagem: `Base líquida|pump
Base em bastão|stick
Base em pó|compact
Corretivo líquido|wand
Corretivo em bastão|stick
Pó compacto|compact
Pó solto|jar
Blush em pó|compact
Blush cremoso|compact
Blush líquido|wand
Iluminador em pó|compact
Iluminador líquido|dropper
Contorno em bastão|stick
Bronzer|compact
Primer facial|tube
Fixador de maquiagem|spray
Paleta de sombras|palette
Sombra líquida|wand
Delineador líquido|wand
Lápis de olho|pencil
Máscara de cílios|mascara
Lápis de sobrancelha|pencil
Gel de sobrancelha|mascara
Batom|lipstick
Batom líquido|wand
Gloss labial|wand
Lip tint|wand
Lápis labial|pencil
Esmalte|polish
Removedor de esmalte|bottle`,
  Cabelo: `Shampoo|bottle
Condicionador|bottle
Shampoo anticaspa|bottle
Shampoo a seco|spray
Shampoo matizador|bottle
Shampoo antirresíduos|bottle
Máscara de hidratação capilar|jar
Máscara de nutrição capilar|jar
Máscara de reconstrução capilar|jar
Creme para pentear|pump
Leave-in|tube
Protetor térmico|spray
Óleo capilar|pump
Reparador de pontas|dropper
Sérum capilar|dropper
Tônico capilar|bottle
Gel capilar|jar
Gelatina capilar|jar
Pomada capilar|jar
Cera capilar|jar
Mousse capilar|pump
Spray fixador de cabelo|spray
Ativador de cachos|pump
Tintura de cabelo|tube
Tonalizante capilar|tube`,
  Corpo: `Hidratante corporal|pump
Manteiga corporal|jar
Óleo corporal|bottle
Sabonete líquido corporal|pump
Sabonete em barra|soap
Esfoliante corporal|jar
Desodorante aerossol|spray
Desodorante roll-on|rollon
Desodorante em creme|jar
Creme para mãos|tube
Creme para pés|tube
Creme depilatório|tube
Gel pós-sol|tube
Autobronzeador|pump
Óleo para cutículas|polish`,
  Perfume: `Perfume|perfume
Colônia|perfume
Body splash|spray
Perfume em óleo|rollon
Perfume sólido|jar`,
}
export const CATALOG = Object.entries(groups).flatMap(([category, rows]) => rows.split('\n').map(row => {
  const [name, icon] = row.split('|')
  return { name, category, icon }
}))
export function normalizeName(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}
const aliases = { rimel: 'Máscara de cílios', xampu: 'Shampoo', 'creme de pentear': 'Creme para pentear', 'mascara capilar': 'Máscara de hidratação capilar', 'protetor solar facial': 'Protetor solar' }
export function suggestProducts(query) {
  const normalized = normalizeName(query)
  if (!normalized) return []
  const tokens = normalized.split(' ')
  const alias = aliases[normalized]
  return CATALOG.filter(item => tokens.every(token => normalizeName(item.name).includes(token)) || item.name === alias)
    .sort((a, b) => Number(normalizeName(b.name).startsWith(normalized)) - Number(normalizeName(a.name).startsWith(normalized)))
}
export function productIcon(name) {
  const normalized = normalizeName(name)
  const alias = aliases[normalized]
  // Reconhece também nomes antigos com complementos, dando preferência ao tipo mais específico.
  const match = CATALOG.filter(item => item.name === alias || (` ${normalized} `).includes(` ${normalizeName(item.name)} `))
    .sort((a, b) => b.name.length - a.name.length)[0]
  return match?.icon ?? 'generic'
}
