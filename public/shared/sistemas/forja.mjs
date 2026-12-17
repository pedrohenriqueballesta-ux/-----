// Forja de equipamentos: fusão de 2 itens idênticos no mesmo tier (decisões do Pedro, 16/12/2026; docs/sistemas/FORJA.md).
// O servidor valida e sorteia; zeni e Núcleos saem do saldo e da mochila deste personagem.
import { FORJA, idComTier, tierDoId, tierMaximo } from './forja-config.mjs';
import { NOVOS_ITENS } from './catalogo-itens.mjs';
import { INTERACOES } from '../mundo/terra-cidade.mjs';
import { reconciliarSlots } from '../nucleo/characters.mjs';

// A Forja fica no Dr. Brief, na Corporação Cápsula (mesmo alcance da interação do cliente).
const ALCANCE_DR_BRIEF = 260;
const DR_BRIEF = INTERACOES.flatMap(i => i.estaticos ?? []).find(e => e.nome === 'Dr. Brief');
export const drBriefPerto = p => Boolean(DR_BRIEF) && p.planet === 'terra' && p.area == null &&
  Math.hypot(p.x - DR_BRIEF.x, p.y - DR_BRIEF.y) <= ALCANCE_DR_BRIEF;

// Mesma regra da loja e da Prey: no God Mode com Zeni infinito usa o saldo de teste; sem ele, cobra do saldo real.
const cobraDoReal = p => p.godmode && p.zeniReal != null && !p.godmodeOptions?.zeniInfinite;
export const saldoZeniForja = p => (cobraDoReal(p) ? p.zeniReal : p.zeni) ?? 0;
export function debitarZeni(p, valor) {
  if (saldoZeniForja(p) < valor) return false;
  if (cobraDoReal(p)) { p.zeniReal -= valor; p.zeni = p.zeniReal; }
  else p.zeni -= valor;
  return true;
}
export const nucleosForja = p => p.inventory?.[FORJA.nucleo] ?? 0;

// Peça que pode ir à Forja: equipamento de um slot com tier, abaixo do tier máximo da raridade.
export function infoFusao(id) {
  const item = Object.hasOwn(NOVOS_ITENS, id) ? NOVOS_ITENS[id] : null;
  if (!item) return null;
  const { base, tier } = tierDoId(id);
  const peca = NOVOS_ITENS[base];
  const maximo = tierMaximo(peca);
  if (!maximo || tier >= maximo) return null;
  return { id, base, tier, maximo, resultado: idComTier(base, tier + 1), custo: peca.precoReferencia * FORJA.fatorZeni ** tier };
}
export const chanceFusao = usarChance => FORJA.chanceBase + (usarChance ? FORJA.bonusNucleo : 0);
// Na falha, chance de o segundo item perder 1 tier (ou quebrar no tier 0).
export const chancePerda = usarProtecao => usarProtecao ? 1 - FORJA.protecaoNucleo : 1;

function mexer(p, id, delta) {
  const total = (p.inventory[id] ?? 0) + delta;
  if (total > 0) p.inventory[id] = total; else delete p.inventory[id];
}

export function fundirItens(p, { item, nucleoChance = false, nucleoProtecao = false } = {}, random = Math.random) {
  const falha = reason => ({ ok: false, reason });
  if (!p.connected || p.hp <= 0) return falha('Personagem indisponível.');
  if (!drBriefPerto(p)) return falha('Fale com o Dr. Brief na Corporação Cápsula para usar a Forja.');
  if (typeof nucleoChance !== 'boolean' || typeof nucleoProtecao !== 'boolean') return falha('Opção de Núcleo inválida.');
  const info = typeof item === 'string' ? infoFusao(item) : null;
  if (!info) return falha('Esta peça não pode ir à Forja ou já está no tier máximo.');
  if ((p.inventory[item] ?? 0) < 2) return falha('A fusão precisa de 2 peças iguais, no mesmo tier, na mochila.');
  const nucleos = Number(nucleoChance) + Number(nucleoProtecao);
  if (nucleosForja(p) < nucleos) return falha('Núcleos da Forja insuficientes.');
  if (saldoZeniForja(p) < info.custo) return falha('Zeni insuficiente para a fusão.');
  debitarZeni(p, info.custo);
  if (nucleos) mexer(p, FORJA.nucleo, -nucleos);
  const sucesso = random() < chanceFusao(nucleoChance);
  let perdeu = false, quebrou = false;
  if (sucesso) {
    mexer(p, item, -2);
    mexer(p, info.resultado, 1);
  } else if (random() < chancePerda(nucleoProtecao)) {
    // O primeiro item fica intacto; o segundo perde 1 tier ou quebra no tier 0.
    perdeu = true;
    mexer(p, item, -1);
    if (info.tier > 0) mexer(p, idComTier(info.base, info.tier - 1), 1);
    else quebrou = true;
  }
  p.slots = reconciliarSlots(p);
  const nome = id => NOVOS_ITENS[id].nome;
  const mensagem = sucesso ? 'Fusão bem-sucedida! Você recebeu ' + nome(info.resultado) + '.'
    : quebrou ? 'A fusão falhou e a segunda peça quebrou.'
      : perdeu ? 'A fusão falhou e a segunda peça caiu para ' + nome(idComTier(info.base, info.tier - 1)) + '.'
        : 'A fusão falhou, mas o Núcleo protegeu as duas peças.';
  return { ok: true, sucesso, perdeu, quebrou, resultado: sucesso ? info.resultado : null, custo: info.custo, nucleos, mensagem };
}
