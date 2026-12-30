// Venda automática de loot (pedido de 29/12/2026): consumível da Store. Por 24 horas DENTRO DAS HUNTS, o item que o
// jogador marcou como "Vender" na aba Autoloot vira zeni na hora em que cai, pelo preço do NPC, sem passar pela mochila.
// Só vende o que cair dali em diante; nunca mexe no que já está guardado.
import { areaPorId, naZonaSegura } from '../nucleo/config.mjs';
import { ITENS_NEGOCIAVEIS, creditarZeni } from './itens-negociaveis.mjs';
import { itemElegivelVendaNpc } from './venda-npc.mjs';
import { tierDoId } from './forja-config.mjs';
import { RECEITAS_RESTAURACAO } from './restauracao.mjs';
import { JARRA_SELADA } from './jarra-selada-config.mjs';
import { LUA_DE_SANGUE } from './lua-de-sangue.mjs';
import { BILHETE_LABORATORIO } from './saga-cell.mjs';

// Mesma regra do "Vender tudo" do mercador (até Raro, sem consumíveis) e, além disso, nunca peça com tier da Forja.
export const podeVenderAutomatico = id => typeof id === 'string' && itemElegivelVendaNpc(id) &&
  ITENS_NEGOCIAVEIS[id].precoNpc > 0 && !tierDoId(id).tier;

// Itens com utilidade no jogo: a tela avisa antes de marcar para vender.
export function utilidadeDoItem(id) {
  const receita = RECEITAS_RESTAURACAO.find(r => Object.hasOwn(r.materiais, id));
  if (receita) return 'Restauração da Bulma';
  if (id === JARRA_SELADA.fragmento) return 'Jarra Selada';
  if (Object.hasOwn(LUA_DE_SANGUE.receita, id)) return 'Lua Cheia';
  if (id === BILHETE_LABORATORIO) return 'Saga do Cell';
  return null;
}

// O tempo só corre (e só vende) com o personagem conectado, vivo e dentro de uma hunt, fora da zona segura dela: quem
// morre AFK renasce ali com o Auto Hunt desligado e não pode perder o item pago parado (decisão de 29/12/2026).
// Da zona segura não se causa dano (game.mjs, hit), então não há venda sem gastar tempo.
export function vendaAutomaticaEmUso(p) {
  const area = areaPorId(p.area);
  return Boolean(p.bonusPremium?.venda && p.connected && p.hp > 0 && !p.salaTreino && area?.nivel && !area.segura && !naZonaSegura(p));
}
// Devolve true no instante em que o tempo acaba.
export function avancarVendaAutomatica(p, dt) {
  if (!vendaAutomaticaEmUso(p)) return false;
  p.bonusPremium.venda.segundos -= dt;
  if (p.bonusPremium.venda.segundos > 0) return false;
  p.bonusPremium.venda = null;
  return true;
}
// O item seria vendido, mas a conta está no limite de zeni: quem chama avisa o jogador.
export const vendaNoLimite = (p, id) => Boolean(p.lootVenda?.includes(id) && vendaAutomaticaEmUso(p) && podeVenderAutomatico(id));
// Vende o drop marcado e devolve o zeni. 0 = não vendeu (o drop segue o caminho normal, para a mochila).
export function venderDropAutomatico(p, id, quantidade) {
  if (!p.lootVenda?.includes(id) || !vendaAutomaticaEmUso(p) || !podeVenderAutomatico(id)) return 0;
  const total = ITENS_NEGOCIAVEIS[id].precoNpc * quantidade;
  return creditarZeni(p, total) ? total : 0;
}
