// Passagem Infernal (pedido de 20/12/2026): forjar fragmentos no Dr. Brief e conferir onde a passagem pode ser usada.
// O chefe nasce e a luta acaba em game.mjs (usarPassagemInfernal, sairDaSalaSelo e sincronizarSalasSelo).
import { PASSAGEM_INFERNAL } from './passagem-infernal-config.mjs';
import { drBriefPerto, saldoZeniForja, debitarZeni } from './forja.mjs';
import { mochilaComporta, reconciliarSlots } from '../nucleo/characters.mjs';

export { PASSAGEM_INFERNAL };

function mexer(p, id, delta) {
  const total = (p.inventory[id] ?? 0) + delta;
  if (total > 0) p.inventory[id] = total; else delete p.inventory[id];
}

// Dr. Brief: Fragmentos do Inferno + zeni viram passagens (1 a 10 por vez).
export function forjarPassagem(p, { quantidade = 1 } = {}) {
  const falha = reason => ({ ok: false, reason });
  if (!p.connected || p.hp <= 0) return falha('Personagem indisponível.');
  if (!drBriefPerto(p)) return falha('Fale com o Dr. Brief na Corporação Cápsula para forjar uma passagem.');
  if (!Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > 10) return falha('Quantidade inválida.');
  const fragmentos = PASSAGEM_INFERNAL.fragmentosPorPassagem * quantidade, zeni = PASSAGEM_INFERNAL.zeniPorPassagem * quantidade;
  if ((p.inventory[PASSAGEM_INFERNAL.fragmento] ?? 0) < fragmentos)
    return falha('Faltam Fragmentos do Inferno: cada passagem precisa de ' + PASSAGEM_INFERNAL.fragmentosPorPassagem + '.');
  if (saldoZeniForja(p) < zeni) return falha('Zeni insuficiente para forjar a passagem.');
  if (!mochilaComporta(p, { [PASSAGEM_INFERNAL.passagem]: quantidade }, { [PASSAGEM_INFERNAL.fragmento]: fragmentos }))
    return falha('Libere espaço ou capacidade na mochila para a passagem.');
  debitarZeni(p, zeni);
  mexer(p, PASSAGEM_INFERNAL.fragmento, -fragmentos);
  mexer(p, PASSAGEM_INFERNAL.passagem, quantidade);
  p.slots = reconciliarSlots(p);
  return { ok: true, quantidade, custo: zeni, fragmentos,
    mensagem: quantidade === 1 ? 'O Dr. Brief forjou uma Passagem Infernal.' : 'O Dr. Brief forjou ' + quantidade + ' Passagens Infernais.' };
}

// Onde a passagem é usada: numa zona segura (Depot da Terra, vila ou o quadrado de chegada de uma hunt), como a Jarra Selada.
export function motivoSemPassagem(p, { naZonaSegura }) {
  if (!p.connected || p.hp <= 0) return 'Personagem indisponível.';
  if ((p.inventory[PASSAGEM_INFERNAL.passagem] ?? 0) < 1) return 'Você não tem uma Passagem Infernal.';
  if (p.salaTreino || p.salaSelo || p.dueloId) return 'Saia desta sala antes de usar a passagem.';
  if (!naZonaSegura) return 'Use a passagem numa zona segura: Depot da Terra, vila ou o quadrado de chegada de uma hunt.';
  return null;
}
