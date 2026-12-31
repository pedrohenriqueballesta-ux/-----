// Lua Cheia (Lua de Sangue, etapa 5, 22/12/2026): o Dr. Brief forja com 100 Cristais Azuis, 100 Esmeralda e 100 Vermelhos
// + zeni; usada na zona segura dos Campos de Lava, liga a Lua de Sangue só para quem usou (a cópia da hunt dele) por
// 2 horas, ou soma +2 horas à que já estiver valendo (a dele ou a de todos). O item é gasto.
import { LUA_DE_SANGUE, luaDeSangueRestante } from './lua-de-sangue.mjs';
import { drBriefPerto, saldoZeniForja, debitarZeni } from './forja.mjs';
import { mochilaComporta, reconciliarSlots } from '../nucleo/characters.mjs';

function mexer(p, id, delta) {
  const total = (p.inventory[id] ?? 0) + delta;
  if (total > 0) p.inventory[id] = total; else delete p.inventory[id];
}

// O que falta na mochila para forjar `quantidade` Luas Cheias (lista vazia = tem tudo).
export const faltasLuaCheia = (p, quantidade = 1) => Object.entries(LUA_DE_SANGUE.receita)
  .map(([item, n]) => ({ item, precisa: n * quantidade, tem: p?.inventory?.[item] ?? 0 })).filter(m => m.tem < m.precisa);

// Dr. Brief: cristais + zeni viram Luas Cheias (1 a 10 por vez).
export function forjarLuaCheia(p, { quantidade = 1 } = {}) {
  const falha = reason => ({ ok: false, reason });
  if (!p.connected || p.hp <= 0) return falha('Personagem indisponível.');
  if (!drBriefPerto(p)) return falha('Fale com o Dr. Brief na Corporação Cápsula para forjar a Lua Cheia.');
  if (!Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > 10) return falha('Quantidade inválida.');
  if (faltasLuaCheia(p, quantidade).length) return falha('Faltam cristais: cada Lua Cheia precisa de 100 Cristais Azuis, 100 Esmeralda e 100 Vermelhos.');
  const zeni = LUA_DE_SANGUE.zeniPorLua * quantidade, gastos = Object.fromEntries(Object.entries(LUA_DE_SANGUE.receita).map(([i, n]) => [i, n * quantidade]));
  if (saldoZeniForja(p) < zeni) return falha('Zeni insuficiente para forjar a Lua Cheia.');
  if (!mochilaComporta(p, { [LUA_DE_SANGUE.item]: quantidade }, gastos)) return falha('Libere espaço ou capacidade na mochila para a Lua Cheia.');
  debitarZeni(p, zeni);
  for (const [item, n] of Object.entries(gastos)) mexer(p, item, -n);
  mexer(p, LUA_DE_SANGUE.item, quantidade);
  p.slots = reconciliarSlots(p);
  return { ok: true, quantidade, custo: zeni,
    mensagem: quantidade === 1 ? 'O Dr. Brief forjou uma Lua Cheia.' : 'O Dr. Brief forjou ' + quantidade + ' Luas Cheias.' };
}

// Onde a Lua Cheia pode ser usada: na zona segura (quadrado de chegada) dos Campos de Lava.
export function motivoSemLuaCheia(p, { naZonaSegura }) {
  if (!p.connected || p.hp <= 0) return 'Personagem indisponível.';
  if ((p.inventory[LUA_DE_SANGUE.item] ?? 0) < 1) return 'Você não tem uma Lua Cheia.';
  if (p.salaTreino || p.salaSelo || p.dueloId) return 'Saia desta sala antes de usar a Lua Cheia.';
  if (p.area !== LUA_DE_SANGUE.area || !naZonaSegura) return 'Use a Lua Cheia na zona segura dos Campos de Lava (Vegeta).';
  return null;
}

// Gasta uma Lua Cheia: a Lua do jogador passa a acabar 2 horas depois do que acabaria (a dele ou a de todos).
export function usarLuaCheia(p, agora, global = 0) {
  const restante = luaDeSangueRestante(p, agora, global);
  mexer(p, LUA_DE_SANGUE.item, -1);
  p.slots = reconciliarSlots(p);
  p.luaDeSangueAte = agora + restante + LUA_DE_SANGUE.duracaoMs;
  return restante > 0;   // true: somou às 2 horas de uma Lua que já valia
}
