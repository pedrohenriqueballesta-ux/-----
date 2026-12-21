// Restauração da Bulma (pedido do Pedro, 17/12/2026; docs/sistemas/RESTAURACAO.md): peças danificadas + Aglomerados
// de Minério + zeni viram a peça restaurada, sem sorteio. A peça é a mesma que cai dos monstros (mesmo id).
// Quantidades e preços PROVISÓRIOS. 21/12/2026: de 50 peças + 200 minérios para 100 peças + 300 minérios.
import { NOVOS_ITENS } from './catalogo-itens.mjs';
import { INTERACOES } from '../mundo/terra-cidade.mjs';
import { reconciliarSlots } from '../nucleo/characters.mjs';
import { saldoZeniForja, debitarZeni } from './forja.mjs';

// `danificado`: a peça danificada da receita (o tooltip dela avisa que pode ser restaurada).
const receita = (resultado, danificado, materiais, zeni) => Object.freeze({ resultado, danificado, materiais: Object.freeze(materiais), zeni });
export const RECEITAS_RESTAURACAO = Object.freeze([
  receita('armadura-saiyajin', 'fragmento-saiyajin', { 'fragmento-saiyajin': 100, minerio: 300 }, 10000),
  receita('scouter-raditz', 'scouter-danificado', { 'scouter-danificado': 100, minerio: 300 }, 10000)
]);
export const receitaRestauracao = id => RECEITAS_RESTAURACAO.find(r => r.resultado === id) ?? null;
export const restauracaoDoDanificado = id => RECEITAS_RESTAURACAO.find(r => r.danificado === id) ?? null;

// A Bulma fica na porta da Corporação Cápsula, ao lado do Dr. Brief (mesmo alcance da Forja).
const ALCANCE_BULMA = 260;
const BULMA = INTERACOES.flatMap(i => i.estaticos ?? []).find(e => e.nome === 'Bulma');
export const bulmaPerto = p => Boolean(BULMA) && p.planet === 'terra' && p.area == null &&
  Math.hypot(p.x - BULMA.x, p.y - BULMA.y) <= ALCANCE_BULMA;

// O que falta na mochila para a receita (lista vazia = tem tudo).
export const faltasRestauracao = (p, r) => Object.entries(r.materiais)
  .map(([item, precisa]) => ({ item, precisa, tem: p?.inventory?.[item] ?? 0 })).filter(m => m.tem < m.precisa);

function mexer(p, id, delta) {
  const total = (p.inventory[id] ?? 0) + delta;
  if (total > 0) p.inventory[id] = total; else delete p.inventory[id];
}

export function restaurarItem(p, { resultado } = {}) {
  const falha = reason => ({ ok: false, reason });
  if (!p.connected || p.hp <= 0) return falha('Personagem indisponível.');
  if (!bulmaPerto(p)) return falha('Fale com a Bulma na Corporação Cápsula para restaurar peças.');
  const r = typeof resultado === 'string' ? receitaRestauracao(resultado) : null;
  if (!r) return falha('Esta peça não pode ser restaurada.');
  const faltas = faltasRestauracao(p, r);
  if (faltas.length) return falha('Faltam ' + faltas.map(m => (m.precisa - m.tem) + ' ' + NOVOS_ITENS[m.item].nome).join(' e ') + '.');
  if (saldoZeniForja(p) < r.zeni) return falha('Zeni insuficiente para a restauração.');
  debitarZeni(p, r.zeni);
  for (const [item, qtd] of Object.entries(r.materiais)) mexer(p, item, -qtd);
  mexer(p, r.resultado, 1);
  p.slots = reconciliarSlots(p);
  return { ok: true, resultado: r.resultado, custo: r.zeni, mensagem: 'A Bulma restaurou a peça: você recebeu ' + NOVOS_ITENS[r.resultado].nome + '.' };
}
