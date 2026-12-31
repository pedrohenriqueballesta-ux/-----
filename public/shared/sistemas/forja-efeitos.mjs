// Efeitos do tier em combate (Forja, decisões do Pedro, 16/12/2026; docs/sistemas/FORJA.md).
// Arma: chance de +60% de dano. Peito: chance de esquivar do golpe inteiro. Cabeça: a cada 2 s, chance de
// reduzir em 2 s a recarga das técnicas. Botas: multiplicam a chance dos outros três por (1 + 2,5% × tier).
import { NOVOS_ITENS } from './catalogo-itens.mjs';
import { EFEITOS_FORJA } from './forja-config.mjs';
export { EFEITOS_FORJA };

// Recargas de técnicas que a cabeça reduz. Ficam de fora o ataque básico, o disparo de Ki e os consumíveis.
const FORA_DA_CABECA = new Set(['basicReady', 'shotReady', 'kiReady', 'seedReady', 'attackReady']);

// Tier da peça equipada no slot; a peça só vale a partir do nível dela, como os atributos (statsFor).
export function tierEquipado(p, slot) {
  const item = NOVOS_ITENS[p?.equipamentos?.[slot]];
  return item?.tier && item.nivel <= (p.level ?? 0) ? item.tier : 0;
}
export const amplificacao = p => 1 + EFEITOS_FORJA.amplificacaoPorTier * tierEquipado(p, 'botas');
export const chanceEfeito = (p, slot) => EFEITOS_FORJA[slot][tierEquipado(p, slot)] * amplificacao(p);

// Cabeça: a cada 2 s, sorteia; se sair, tira 2 s de todas as recargas de técnicas em andamento.
export function aplicarCabeca(p, tempo, random) {
  if (!tierEquipado(p, 'cabeca')) return false;
  if ((p.forjaCabecaEm ?? 0) > tempo) return false;
  p.forjaCabecaEm = tempo + EFEITOS_FORJA.intervaloCabeca;
  let reduziu = false;
  for (const chave of Object.keys(p)) {
    if (!chave.endsWith('Ready') || FORA_DA_CABECA.has(chave) || !(p[chave] > tempo)) continue;
    if (chave === 'chocolateBeamReady' && p.chocolateEfeito?.ate > tempo) continue;   // a recarga dele ainda nem começou
    if (!reduziu && random() >= chanceEfeito(p, 'cabeca')) return false;
    reduziu = true;
    p[chave] = Math.max(tempo, p[chave] - EFEITOS_FORJA.reducaoCabeca);
  }
  return reduziu;
}
