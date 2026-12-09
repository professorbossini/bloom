// Seleção editorial de marcas conhecidas no Brasil, não um ranking de vendas.
// Catálogo local: nenhuma consulta externa é feita durante o cadastro.
export const BRANDS = `Natura
O Boticário
Avon
Eudora
Quem Disse, Berenice?
Vult
Dailus
Ruby Rose
Bruna Tavares
Mari Maria Makeup
Boca Rosa
Niina Secrets
Océane
Tracta
Payot
Vizzela
Fran by Franciny Ehlke
Catharine Hill
Dalla
Mahav
Luisance
Max Love
Zanphy
Sallve
Principia
Creamy
Simple Organic
ADCOS
Dermage
Bioage
Skelt
Sundown
Nivea
Dove
Neutrogena
CeraVe
Cetaphil
La Roche-Posay
Vichy
Bioderma
Avène
Eucerin
ISDIN
Mantecorp Skincare
Darrows
Granado
Phebo
L'Occitane
The Body Shop
Johnson's
Vasenol
Monange
Paixão
Leite de Rosas
Rexona
Seda
TRESemmé
Pantene
L'Oréal Paris
Garnier
Elseve
Salon Line
Skala
Lola Cosmetics
Novex
Embelleze
Bio Extratus
Haskell
Inoar
Amend
Wella Professionals
L'Oréal Professionnel
Kérastase
Schwarzkopf Professional
Keune
Redken
Sebastian Professional
Moroccanoil
Braé
Acquaflora
Risqué
Colorama
Impala
Maybelline
Revlon
Mary Kay
MAC
Clinique
Lancôme
Dior
Chanel
Carolina Herrera
Rabanne
Calvin Klein
Versace
Jean Paul Gaultier
Givenchy
Sephora Collection
Rare Beauty
Fenty Beauty`.split('\n').sort((a, b) => a.localeCompare(b, 'pt-BR'))

export function normalizeBrand(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
}
export function suggestBrands(query) {
  const search = normalizeBrand(query)
  if (!search) return []
  return BRANDS.filter(brand => normalizeBrand(brand).includes(search))
    .sort((a, b) => Number(normalizeBrand(b).startsWith(search)) - Number(normalizeBrand(a).startsWith(search)))
}
