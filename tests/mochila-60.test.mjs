import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG } from '../public/shared/nucleo/config.mjs';
import { createPlayer, exportPlayer, mochilaComporta, slotsDaMochila } from '../public/shared/nucleo/characters.mjs';
import { NOVOS_ITENS } from '../public/shared/sistemas/catalogo-itens.mjs';
import { limiteCompra } from '../public/shared/sistemas/loja.mjs';
import { EconomiaPremium } from '../server/premium.mjs';

// Mochila de 60 espaços na Store (pedido de 29/12/2026). O preço de 200 moedas é PROVISÓRIO.
const agora = Date.parse('2026-12-29T12:00:00Z');
const itens = Object.values(NOVOS_ITENS).filter(i => !i.tier && i.id !== 'food').map(i => i.id);
function cena(expandida = false) {
  const g = new Game({ now: 1000, populate: false });
  const p = g.addPlayer('p', 'P', { level: 850, vocacao: 'goku', mochilaExpandida: expandida });
  p.connected = true; p.personagemId = 'c1'; p.stats.capacity = 1e6;
  return { g, p };
}
const encher = (p, n) => { p.inventory = Object.fromEntries(itens.slice(0, n).map(id => [id, 1])); p.slots = []; };
const comprar = (loja, conta, p) => {
  const q = loja.preparar(conta, p, 'mochila-60'); assert.ok(q.ok, q.reason);
  return loja.confirmar(conta, p, q.cotacao.id);
};

test('Store: custa 200 moedas, abre 60 espaços na hora, só no personagem que comprou, e não vende duas vezes', () => {
  const { g, p } = cena(), conta = { id: 'a1', premium: { saldo: 450 } };
  const loja = new EconomiaPremium({ ambiente: 'development', agora: () => agora });
  encher(p, 30); assert.equal(g.addItem(p, itens[30]), false, 'com 30 tipos, o 31º não cabe');
  assert.equal(loja.estado(conta, p).produtos.find(x => x.id === 'mochila-60').preco, 200);
  assert.ok(comprar(loja, conta, p).ok);
  assert.equal(loja.carteira(conta).saldo, 250);
  assert.equal(p.slots.length, 60); assert.equal(slotsDaMochila(p), 60);
  assert.equal(p.slots.filter(Boolean).length, 30, 'nada se perde na compra');
  assert.ok(g.addItem(p, itens[30]));
  assert.match(loja.preparar(conta, p, 'mochila-60').reason, /já tem a mochila/);
  assert.equal(loja.carteira(conta).saldo, 250);
  assert.equal(slotsDaMochila(g.addPlayer('q', 'Q', { level: 10 })), 30);
});

test('sem moedas, a compra é recusada e a mochila continua com 30', () => {
  const { p } = cena(), conta = { id: 'a1', premium: { saldo: 199 } };
  const loja = new EconomiaPremium({ ambiente: 'development', agora: () => agora });
  assert.match(loja.preparar(conta, p, 'mochila-60').reason, /insuficiente/);
  assert.equal(slotsDaMochila(p), 30);
});

test('os 60 espaços recebem loot, movem, dividem, descartam e equipam sem perder nada', () => {
  const { g, p } = cena(true);
  encher(p, 59); assert.ok(g.addItem(p, itens[59])); assert.equal(g.addItem(p, itens[60]), false, 'o 61º tipo não cabe');
  assert.equal(p.inventory[itens[60]], undefined);
  assert.equal(g.snapshot(p.id).self.slots.filter(Boolean).length, 60);
  assert.equal(limiteCompra({ ...p, zeni: 1e6 }, 'food'), 0, 'loja usa os mesmos 60 espaços');
  encher(p, 10); g.snapshot(p.id);
  assert.ok(g.action(p.id, { type: 'moverSlot', de: 0, para: 59 }).ok);
  assert.deepEqual(p.slots[59], { item: itens[0], qty: 1 });
  assert.equal(g.action(p.id, { type: 'moverSlot', de: 59, para: 60 }).ok, false);
  p.inventory[itens[0]] = 5; g.snapshot(p.id);
  assert.ok(g.action(p.id, { type: 'dividirSlot', de: 59, quantidade: 2 }).ok);
  assert.ok(g.action(p.id, { type: 'descartarSlot', de: 59 }).ok);
  assert.equal(p.inventory[itens[0]], 2);
  // Equipar e tirar uma peça guardada além do 30º espaço.
  p.inventory = { 'botas-brancas': 1 }; p.slots = Array(60).fill(null); p.slots[45] = { item: 'botas-brancas', qty: 1 }; p.equipamentos = {};
  assert.ok(g.action(p.id, { type: 'equiparItem', item: 'botas-brancas', slot: 'botas', de: 45 }).ok);
  assert.equal(p.equipamentos.botas, 'botas-brancas');
  assert.ok(g.action(p.id, { type: 'desequiparItem', item: 'botas-brancas', slot: 'botas', para: 50 }).ok);
  assert.deepEqual(p.slots[50], { item: 'botas-brancas', qty: 1 }); assert.equal(p.slots.length, 60);
});

test('o save guarda a expansão e o lugar de cada item; personagem antigo continua com 30', () => {
  const { g, p } = cena(true); encher(p, 45); g.snapshot(p.id);
  g.action(p.id, { type: 'moverSlot', de: 3, para: 58 });
  const salvo = JSON.parse(JSON.stringify(exportPlayer(p)));
  const novo = createPlayer('p', 'P', salvo);
  assert.equal(novo.mochilaExpandida, true); assert.deepEqual(novo.slots, p.slots);
  assert.ok(mochilaComporta({ ...novo, stats: { ...novo.stats, capacity: 1e6 } }, { [itens[50]]: 1 }));
  delete salvo.mochilaExpandida;
  assert.equal(createPlayer('p', 'P', salvo).slots.length, CONFIG.mochilaSlots);
});
