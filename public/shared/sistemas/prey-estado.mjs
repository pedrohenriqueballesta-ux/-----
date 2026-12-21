// Estado salvo do Prey no personagem (sem dependências do jogo, para o characters.mjs restaurar sem ciclo).
//   slots: um estado por slot (o 2º só vale com segundoSlot); segundoSlot: liberado na Store, permanente;
//   acompanhar: mostra o tempo das preys no painel de acompanhamento da tela (junto da task e do Bestiário).
import { PREY, TIPOS_BONUS_PREY } from './prey-config.mjs';

export const novoSlotPrey = () => ({ lista: [], listaAnterior: [], ativa: null, proximoGratis: 0, girosPagos: 0 });
export function novaPrey() { return { slots: Array.from({ length: PREY.slots }, novoSlotPrey), segundoSlot: false, acompanhar: false, cards: 0 }; }

function restaurarSlot(salvo) {
  const slot = novoSlotPrey();
  if (!salvo || typeof salvo !== 'object') return slot;
  const tiposSalvos = lista => Array.isArray(lista) ? [...new Set(lista.filter(t => typeof t === 'string'))].slice(0, PREY.tamanhoLista) : [];
  slot.lista = tiposSalvos(salvo.lista);
  slot.listaAnterior = tiposSalvos(salvo.listaAnterior);
  const a = salvo.ativa;
  if (a && typeof a.tipo === 'string' && TIPOS_BONUS_PREY.includes(a.bonus) && Number.isInteger(a.estrelas)
    && a.estrelas >= 1 && a.estrelas <= PREY.estrelasMaximas && Number.isFinite(a.restante) && a.restante > 0)
    slot.ativa = { tipo: a.tipo, bonus: a.bonus, estrelas: a.estrelas, restante: Math.min(a.restante, PREY.duracao), lock: a.lock === true,
      autoBonus: a.lock !== true && a.autoBonus === true };
  if (Number.isFinite(salvo.proximoGratis) && salvo.proximoGratis > 0) slot.proximoGratis = salvo.proximoGratis;
  if (Number.isSafeInteger(salvo.girosPagos) && salvo.girosPagos > 0) slot.girosPagos = Math.min(salvo.girosPagos, PREY.maxDobras);
  return slot;
}
export function restaurarPrey(salvo, cardsDaMochila) {
  const prey = novaPrey();
  const saldo = n => Number.isSafeInteger(n) && n > 0 ? n : 0;
  prey.cards = Math.min(Number.MAX_SAFE_INTEGER, saldo(salvo?.cards) + saldo(cardsDaMochila));
  if (!salvo || typeof salvo !== 'object') return prey;
  // Saves da primeira versão (1 slot, sem `slots`) viram o 1º slot.
  const salvos = Array.isArray(salvo.slots) ? salvo.slots : [salvo];
  prey.slots = prey.slots.map((_, i) => restaurarSlot(salvos[i]));
  prey.segundoSlot = salvo.segundoSlot === true;
  prey.acompanhar = salvo.acompanhar === true;
  return prey;
}
