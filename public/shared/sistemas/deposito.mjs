// Depósito do Depot (Pedro, 30/12/2026): 100 espaços por personagem, guardados no save, sem limite de peso.
// Aqui os ESPAÇOS são a fonte da verdade (na mochila é p.inventory): cada um é null ou { item, qty }.
// Toda ação confere tudo antes e só então mexe nos dois lados, na mesma chamada: item não duplica nem some.
import { CONFIG } from '../nucleo/config.mjs';
import { bagWeight, mochilaComporta, reconciliarSlots, slotsDaMochila } from '../nucleo/characters.mjs';

export const DEPOSITO = Object.freeze({
  espacos: 100,         // DECIDIDO
  limitePilha: 99999    // o mesmo limite por item da mochila
});

const falha = reason => ({ ok: false, reason });
const itemValido = id => typeof id === 'string' && Object.hasOwn(CONFIG.itemWeights, id);
const indiceValido = (n, total) => Number.isInteger(n) && n >= 0 && n < total;

// Do save: espaço inválido vira vazio. Pilha acima do limite só existe em save adulterado e é cortada.
export function restaurarDeposito(salvo) {
  const lista = Array.isArray(salvo) ? salvo : [];
  return Array.from({ length: DEPOSITO.espacos }, (_, n) => {
    const s = lista[n];
    return s && itemValido(s.item) && Number.isSafeInteger(s.qty) && s.qty > 0
      ? { item: s.item, qty: Math.min(s.qty, DEPOSITO.limitePilha) } : null;
  });
}
// Para o save: sem os vazios do fim, para o personagem que não usa o depósito não carregar 100 "null".
export function exportarDeposito(deposito) {
  const copia = restaurarDeposito(deposito);
  while (copia.length && !copia.at(-1)) copia.pop();
  return copia;
}
// Totais por item, para telas que só listam (ex.: a ficha do personagem à venda no Bazaar).
export function totaisDoDeposito(deposito) {
  const totais = {};
  for (const s of restaurarDeposito(deposito)) if (s) totais[s.item] = (totais[s.item] ?? 0) + s.qty;
  return totais;
}

// O jogador aponta o espaço e o item que está vendo: se o loot ou uma poção mudou o espaço nesse meio-tempo, recusa.
function pilhaPedida(slots, { de, item, quantidade }) {
  if (!indiceValido(de, slots.length) || !itemValido(item)) return falha('Item inválido.');
  const pilha = slots[de];
  if (!pilha || pilha.item !== item) return falha('Esse espaço mudou. Tente de novo.');
  const qtd = quantidade == null ? pilha.qty : quantidade;   // sem quantidade: a pilha toda
  if (!Number.isSafeInteger(qtd) || qtd < 1 || qtd > pilha.qty) return falha('Quantidade inválida.');
  return { ok: true, qtd };
}

// Onde as unidades entram no depósito: [[espaço, quantidade]] ou null se não couber tudo.
function distribuir(deposito, item, qtd, para) {
  const livre = n => !deposito[n] ? DEPOSITO.limitePilha
    : deposito[n].item === item ? DEPOSITO.limitePilha - deposito[n].qty : 0;
  const todos = deposito.map((_, n) => n);
  const ordem = [
    ...(indiceValido(para, deposito.length) ? [para] : []),
    ...todos.filter(n => deposito[n]?.item === item), ...todos.filter(n => !deposito[n])
  ];
  const destinos = []; let resta = qtd;
  for (const n of new Set(ordem)) {
    const entra = Math.min(resta, livre(n));
    if (entra > 0) { destinos.push([n, entra]); resta -= entra; }
    if (!resta) return destinos;
  }
  return null;
}

// Mochila → depósito.
export function guardarNoDeposito(p, { de, item, quantidade, para } = {}) {
  reconciliarSlots(p);
  const pedido = pilhaPedida(p.slots, { de, item, quantidade });
  if (!pedido.ok) return pedido;
  const { qtd } = pedido;
  if (!(p.inventory[item] >= qtd)) return falha('Você não tem essa quantidade na mochila.');
  const destinos = distribuir(p.deposito, item, qtd, para);
  if (!destinos) return falha('O depósito está cheio.');
  p.inventory[item] -= qtd;
  p.slots[de].qty -= qtd; if (!p.slots[de].qty) p.slots[de] = null;   // sai da pilha escolhida, não de outra igual
  for (const [n, entra] of destinos) p.deposito[n] = { item, qty: (p.deposito[n]?.qty ?? 0) + entra };
  reconciliarSlots(p);
  return { ok: true, quantidade: qtd };
}

// Depósito → mochila, com o peso, os espaços e o limite por item de sempre.
export function retirarDoDeposito(p, { de, item, quantidade, para } = {}) {
  const pedido = pilhaPedida(p.deposito, { de, item, quantidade });
  if (!pedido.ok) return pedido;
  const { qtd } = pedido;
  if (!mochilaComporta(p, { [item]: qtd })) {
    if ((p.inventory[item] || 0) + qtd > 99999) return falha('A mochila não aceita mais de 99.999 deste item.');
    if (bagWeight(p.inventory) + qtd * CONFIG.itemWeights[item] > p.stats.capacity + 0.0001)
      return falha('Peso demais para a mochila. Retire uma quantidade menor.');
    return falha('Mochila sem espaço livre.');
  }
  reconciliarSlots(p);
  p.deposito[de].qty -= qtd; if (!p.deposito[de].qty) p.deposito[de] = null;
  p.inventory[item] = (p.inventory[item] || 0) + qtd;
  // Espaço escolhido (arrastar): vale se estiver vazio ou com o mesmo item; senão a mochila escolhe.
  const alvo = indiceValido(para, slotsDaMochila(p)) ? p.slots[para] : undefined;
  if (alvo === null || alvo?.item === item) p.slots[para] = { item, qty: (alvo?.qty ?? 0) + qtd };
  reconciliarSlots(p);
  return { ok: true, quantidade: qtd };
}

// Arrumar dentro do depósito: vazio recebe, igual junta (até o limite da pilha), diferente troca de lugar.
export function moverNoDeposito(p, { de, para, item } = {}) {
  if (!indiceValido(para, p.deposito.length) || de === para) return falha('Espaço inválido.');
  const pedido = pilhaPedida(p.deposito, { de, item });
  if (!pedido.ok) return pedido;
  const origem = p.deposito[de], alvo = p.deposito[para];
  if (alvo?.item === origem.item) {
    const passa = Math.min(origem.qty, DEPOSITO.limitePilha - alvo.qty);
    alvo.qty += passa; origem.qty -= passa; if (!origem.qty) p.deposito[de] = null;
  } else { p.deposito[para] = origem; p.deposito[de] = alvo; }
  return { ok: true };
}

// Mercado de Jogadores (30/12/2026): o anúncio sai do depósito e o item não vendido volta para ele. Tudo ou nada.
export function tirarDoDeposito(p, item, qtd) {
  if (!Number.isSafeInteger(qtd) || qtd < 1 || (totaisDoDeposito(p.deposito)[item] ?? 0) < qtd) return false;
  for (let n = p.deposito.length - 1, resta = qtd; n >= 0 && resta; n--) {   // das últimas pilhas para as primeiras
    const pilha = p.deposito[n]; if (pilha?.item !== item) continue;
    const sai = Math.min(resta, pilha.qty); pilha.qty -= sai; resta -= sai;
    if (!pilha.qty) p.deposito[n] = null;
  }
  return true;
}
export function porNoDeposito(p, item, qtd) {
  const destinos = itemValido(item) && Number.isSafeInteger(qtd) && qtd > 0 && distribuir(p.deposito, item, qtd);
  if (!destinos) return false;
  for (const [n, entra] of destinos) p.deposito[n] = { item, qty: (p.deposito[n]?.qty ?? 0) + entra };
  return true;
}

// As ações do jogador; cada resposta leva o depósito atual (ele fica fora do estado enviado a cada instante).
const ACOES = { depositoAbrir: () => ({ ok: true }), depositoGuardar: guardarNoDeposito,
  depositoRetirar: retirarDoDeposito, depositoMover: moverNoDeposito };
export const acaoDeDeposito = tipo => typeof tipo === 'string' && Object.hasOwn(ACOES, tipo);
export function executarDeposito(p, dados) {
  return { ...ACOES[dados.type](p, dados), deposito: p.deposito.map(s => s && { ...s }) };
}
