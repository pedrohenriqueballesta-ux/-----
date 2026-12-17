// Forja de equipamentos (decisões do Pedro, 16/12/2026; ver docs/sistemas/FORJA.md).
// Sem imports: o catálogo de itens usa este módulo para criar as variantes com tier.

// Slots com tier. A calça fica de fora até existir uma forma poderosa com sprite própria.
export const SLOTS_FORJA = Object.freeze(['arma', 'peito', 'cabeca', 'botas']);

// Tier máximo pela raridade (decisão).
export const TIER_MAXIMO = Object.freeze({ comum: 1, incomum: 2, raro: 3, epico: 5, lendario: 10 });

export const FORJA = Object.freeze({
  chanceBase: 0.5,          // PROVISÓRIO: como no Tibia
  bonusNucleo: 0.15,        // PROVISÓRIO: 1 Núcleo dá +15% de sucesso
  protecaoNucleo: 0.5,      // PROVISÓRIO: 1 Núcleo corta pela metade a chance de perder o tier na falha
  fatorZeni: 2,             // PROVISÓRIO: fusão do tier t custa preço de referência × 2^t
  nucleo: 'nucleo-forja',    // Núcleo da Forja (o Exalted Core do Tibia)
  chanceNucleoChefe: 0.03,  // PROVISÓRIO: 3% em todos os chefes (decisão do Pedro)
  pacoteStore: Object.freeze({ quantidade: 10, preco: 100 })   // Store: 10 Núcleos por 100 moedas (decisão do Pedro)
});

// Efeitos em combate: aplicados em forja-efeitos.mjs.
// Chance por tier, índice = tier (PROVISÓRIO: arma e peito do Tibia oficial; cabeça de um servidor privado).
export const EFEITOS_FORJA = Object.freeze({
  arma: Object.freeze([0, 0.005, 0.0105, 0.017, 0.0245, 0.033, 0.0425, 0.053, 0.0645, 0.077, 0.0905]),
  peito: Object.freeze([0, 0.005, 0.0103, 0.0162, 0.0228, 0.03, 0.0378, 0.0462, 0.0552, 0.0648, 0.0751]),
  cabeca: Object.freeze([0, 0.025, 0.0505, 0.077, 0.1045, 0.133, 0.1625, 0.193, 0.2245, 0.257, 0.2905]),
  amplificacaoPorTier: 0.025,
  danoExtra: 0.6,         // arma: o golpe causa +60%
  intervaloCabeca: 2,     // cabeça: confere a cada 2 s
  reducaoCabeca: 2        // cabeça: tira 2 s da recarga
});


// Texto do efeito de uma peça com tier, para a descrição do item.
const pct = n => (Math.round(n * 10000) / 100).toLocaleString('pt-BR') + '%';
export function textoEfeitoTier(slot, tier) {
  if (!tier) return null;
  if (slot === 'arma') return 'Golpe fatal (+60% de dano) ' + pct(EFEITOS_FORJA.arma[tier]);
  if (slot === 'peito') return 'Esquiva ' + pct(EFEITOS_FORJA.peito[tier]);
  if (slot === 'cabeca') return 'Recarga −2 s a cada 2 s: ' + pct(EFEITOS_FORJA.cabeca[tier]);
  if (slot === 'botas') return 'Chance dos outros efeitos ×' + (1 + EFEITOS_FORJA.amplificacaoPorTier * tier).toLocaleString('pt-BR', { minimumFractionDigits: 3 });
  return null;
}

// O tier fica no id do item: "botas-bardock" é o tier 0 e "botas-bardock+2" é o tier 2.
export const idComTier = (base, tier) => tier > 0 ? base + '+' + tier : base;
export function tierDoId(id) {
  const m = /^(.+)\+(\d{1,2})$/.exec(String(id));
  return m ? { base: m[1], tier: Number(m[2]) } : { base: String(id), tier: 0 };
}
export const tierMaximo = item => item?.slot && SLOTS_FORJA.includes(item.slot) ? TIER_MAXIMO[item.raridade] ?? 0 : 0;
