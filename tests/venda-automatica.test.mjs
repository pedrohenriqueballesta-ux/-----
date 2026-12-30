// Venda automática de loot (29/12/2026): consumível pago da Store. Por 24 h dentro das hunts, o item marcado vira zeni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar, naZonaSegura } from '../public/shared/nucleo/config.mjs';
import { ITENS_NEGOCIAVEIS, MAX_ZENI_NORMAL } from '../public/shared/sistemas/itens-negociaveis.mjs';
import { DURACAO_VENDA_AUTOMATICA, ITENS_PREMIUM } from '../public/shared/sistemas/itens-premium.mjs';
import { resumo } from '../public/shared/sistemas/hunt-analyzer.mjs';
import { perfilPersonagem } from '../public/shared/sistemas/perfil.mjs';
import { avancarVendaAutomatica, podeVenderAutomatico, utilidadeDoItem, vendaAutomaticaEmUso } from '../public/shared/sistemas/venda-automatica.mjs';
import { itensAutoloot, textoVendaAutomatica } from '../public/render/hud/autoloot.mjs';

const ITEM = 'cristal-azul', PRECO = ITENS_NEGOCIAVEIS[ITEM].precoNpc;
function cena({ ativa = true, marcar = true } = {}) {
  const g = new Game({ populate: false, random: () => 0 });
  const p = g.addPlayer('a', 'Goku', { level: 50 });
  g.levar(p, lugar('terra-montanhas'));
  Object.assign(p, { x: 28960, y: 2236, seguroAte: 0, autoHunt: true, autoFood: false });
  const acao = d => g.action(p.id, d);
  if (marcar) assert.ok(acao({ type: 'autoloot', item: ITEM, modo: 'vender' }).ok);
  if (ativa) { p.inventory['venda-automatica'] = 1; assert.ok(acao({ type: 'usarConsumivel', item: 'venda-automatica' }).ok); }
  return { g, p, acao, drop: (id = ITEM, n = 1) => g.entregarDrop(p, id, p.x, p.y, [], n) };
}
const qtd = (p, id) => p.inventory[id] || 0;

test('o produto custa 100 moedas e dura 24 horas', () => {
  assert.equal(ITENS_PREMIUM['venda-automatica'].moedas ?? ITENS_PREMIUM['venda-automatica'].preco, 100);
  assert.equal(DURACAO_VENDA_AUTOMATICA, 86400);
});

test('item marcado vira zeni na hora, pelo preço do NPC; o que já estava na mochila e os outros drops ficam', () => {
  const { g, p, drop } = cena();
  assert.equal(qtd(p, 'venda-automatica'), 0, 'gastou uma unidade');
  p.inventory[ITEM] = 5;
  const zeni = p.zeni, sessao = resumo(p);
  drop(ITEM, 3); drop('presa-oozaru');
  assert.equal(p.zeni, zeni + PRECO * 3);
  assert.equal(qtd(p, ITEM), 5);
  assert.equal(qtd(p, 'presa-oozaru'), 1);
  const a = resumo(p);
  assert.equal(a.zeniVendas, PRECO * 3);
  assert.equal(a.zeni - sessao.zeni, PRECO * 3);
  // Loot Tracker: separa o vendido do que foi para a mochila.
  p.lootVenda = []; drop(ITEM, 2);
  const linha = resumo(p).drops.find(d => d.id === ITEM);
  assert.deepEqual([linha.quantidade, linha.vendidos], [5, 3]);
  assert.equal(resumo(p).drops.find(d => d.id === 'presa-oozaru').vendidos, 0);
  assert.equal(a.saldoNpc - sessao.saldoNpc, PRECO * 3 + ITENS_NEGOCIAVEIS['presa-oozaru'].precoNpc, 'não conta em dobro');
  assert.ok(g.snapshot(p.id).self.vendaAtiva);
});

test('vende com a mochila cheia, e um abate de verdade passa pela venda', () => {
  const { g, p, drop } = cena();
  p.stats.capacity = 0;
  const zeni = p.zeni;
  assert.ok(drop());
  assert.equal(p.zeni, zeni + PRECO);
  const m = g.addMob('tiranossauro', p.x + 200, p.y, p.area);
  assert.ok(g.hit(p, m, 1e7));
  assert.equal(qtd(p, ITEM), 0);
  assert.equal(resumo(p).zeniVendas, PRECO * 2);
});

test('sem venda ativa, sem marcar ou no limite de zeni, o item vai para a mochila', () => {
  for (const opcoes of [{ ativa: false }, { marcar: false }]) {
    const { p, drop } = cena(opcoes), zeni = p.zeni;
    drop();
    assert.equal(p.zeni, zeni); assert.equal(qtd(p, ITEM), 1);
  }
  const { p, drop } = cena(); p.zeni = Number.MAX_SAFE_INTEGER;
  drop();
  assert.equal(qtd(p, ITEM), 1); assert.equal(p.zeni, Number.MAX_SAFE_INTEGER);
});

test('épico, lendário, tier, poção, comida e item pago nunca podem ser marcados', () => {
  const { p, acao } = cena({ marcar: false });
  for (const [id, item] of Object.entries(ITENS_NEGOCIAVEIS))
    if (podeVenderAutomatico(id)) assert.ok(['comum', 'incomum', 'raro'].includes(item.raridade) && item.precoNpc > 0 && !Object.hasOwn(ITENS_PREMIUM, id), id);
  const epico = Object.keys(ITENS_NEGOCIAVEIS).find(id => ITENS_NEGOCIAVEIS[id].raridade === 'epico');
  for (const item of [epico, 'food', 'carne-dinossauro', 'venda-automatica', '__proto__', null])
    assert.equal(acao({ type: 'autoloot', item, modo: 'vender' }).ok, false, String(item));
  assert.equal(acao({ type: 'autoloot', item: ITEM, modo: 'outro' }).ok, false);
  assert.deepEqual(p.lootVenda, []);
  // Save adulterado: a regra vale também na hora do drop.
  p.lootVenda = [epico];
  const zeni = p.zeni; p.stats.capacity = 1e6;
  p.bonusPremium.venda ??= { segundos: 100 };
  new Game({ populate: false }).entregarDrop(p, epico, p.x, p.y, [], 1);
  assert.equal(p.zeni, zeni); assert.equal(qtd(p, epico), 1);
});

test('cada item fica em uma lista só', () => {
  const { p, acao } = cena({ ativa: false });
  acao({ type: 'autoloot', item: ITEM, modo: 'ignorar' });
  assert.deepEqual([p.lootVenda, p.lootIgnorado], [[], [ITEM]]);
  acao({ type: 'autoloot', item: ITEM, modo: 'vender' });
  assert.deepEqual([p.lootVenda, p.lootIgnorado], [[ITEM], []]);
  acao({ type: 'autoloot', item: ITEM });   // "Não recolher mais" do menu da mochila
  assert.deepEqual([p.lootVenda, p.lootIgnorado], [[], [ITEM]]);
  acao({ type: 'autoloot', item: ITEM, modo: 'guardar' });
  assert.deepEqual([p.lootVenda, p.lootIgnorado], [[], []]);
});

test('o tempo só corre vivo, conectado e dentro da hunt, e avisa ao acabar', () => {
  const { g, p } = cena();
  p.bonusPremium.venda.segundos = 100;
  g.updatePlayer(p, 1);
  assert.equal(p.bonusPremium.venda.segundos, 99);
  p.connected = false; g.updatePlayer(p, 1); p.connected = true;
  g.levar(p, lugar('treinamento') ?? lugar('inicial'));
  const antes = p.bonusPremium.venda.segundos, area = p.area; p.area = null;
  g.updatePlayer(p, 1);
  assert.equal(p.bonusPremium.venda.segundos, antes);
  assert.equal(g.snapshot(p.id).self.vendaAtiva.pausada, true);
  p.area = area; g.levar(p, lugar('terra-montanhas')); Object.assign(p, { x: 28960, y: 2236 });
  p.bonusPremium.venda.segundos = 0.5; g.updatePlayer(p, 1);
  assert.equal(p.bonusPremium.venda, null);
  assert.ok(g.events.some(e => e.type === 'message' && /venda automática terminou/.test(e.text)));
});

test('uma ativa por vez; a renovação automática começa desligada e gasta só uma', () => {
  const { g, p, acao } = cena();
  p.inventory['venda-automatica'] = 2;
  assert.equal(g.usarItemPremium(p, ITENS_PREMIUM['venda-automatica']).ok, false);
  assert.equal(qtd(p, 'venda-automatica'), 2);
  assert.equal(p.autoVenda, false);
  p.bonusPremium.venda = null; g.updatePlayer(p, 0.05);
  assert.equal(qtd(p, 'venda-automatica'), 2, 'desligada não gasta');
  assert.ok(acao({ type: 'toggle', key: 'autoVenda', value: true }).ok);
  for (let i = 0; i < 20; i++) g.updatePlayer(p, 0.05);
  assert.equal(qtd(p, 'venda-automatica'), 1);
  assert.ok(p.bonusPremium.venda);
});

test('tempo, lista e renovação voltam ao carregar o save; valores inválidos são descartados', () => {
  const { g, p } = cena(); p.autoVenda = true; p.bonusPremium.venda.segundos = 1234;
  const salvo = JSON.parse(JSON.stringify(g.exportPlayer(p)));
  const q = new Game({ populate: false }).addPlayer('b', 'Goku', salvo);
  assert.deepEqual([q.bonusPremium.venda, q.lootVenda, q.autoVenda], [{ segundos: 1234 }, [ITEM], true]);
  salvo.bonusPremium.venda = { segundos: 1e9 }; salvo.lootVenda = ['nao-existe', 3];
  const r = new Game({ populate: false }).addPlayer('c', 'Goku', salvo);
  assert.equal(r.bonusPremium.venda.segundos, DURACAO_VENDA_AUTOMATICA); assert.deepEqual(r.lootVenda, []);
  const novo = new Game({ populate: false }).addPlayer('d', 'Goku', {});
  assert.deepEqual([novo.bonusPremium.venda, novo.lootVenda, novo.autoVenda], [null, [], false]);
});

test('a tela avisa dos itens com uso no jogo e mostra o estado', () => {
  for (const id of ['fragmento-saiyajin', 'scouter-danificado', 'minerio', 'cristal-azul', 'bilhete-laboratorio']) assert.ok(utilidadeDoItem(id), id);
  assert.equal(utilidadeDoItem('presa-oozaru'), null);
  assert.match(textoVendaAutomatica({ inventory: {}, lootVenda: [ITEM] }), /Store.*vão para a mochila/);
  assert.match(textoVendaAutomatica({ vendaAtiva: { segundos: 3661, pausada: true } }, 500), /01:01:01 \(pausada.*500 Z/);
  assert.deepEqual(itensAutoloot({ lootVenda: [ITEM], inventory: { food: 3 } }, [{ id: 'carne-dinossauro' }]).sort(), ['carne-dinossauro', ITEM].sort());
});

test('no limite de zeni avisa uma vez, guarda o item e volta a vender quando houver espaço', () => {
  const { g, p, drop } = cena(); p.zeni = MAX_ZENI_NORMAL - PRECO + 1;
  const avisos = () => g.events.filter(e => e.type === 'message' && /zeni está no limite/.test(e.text)).length;
  drop(); drop();
  assert.equal(avisos(), 1);
  assert.equal(qtd(p, ITEM), 2);
  p.zeni = 0; drop();
  assert.equal(p.zeni, PRECO); assert.equal(qtd(p, ITEM), 2);
});

test('na Sala de Treinamento o tempo para e a tela mostra pausada', () => {
  const { g, p } = cena(), antes = p.bonusPremium.venda.segundos;
  p.salaTreino = { retorno: {} };
  assert.equal(vendaAutomaticaEmUso(p), false);
  assert.equal(avancarVendaAutomatica(p, 5), false);
  assert.equal(p.bonusPremium.venda.segundos, antes);
  assert.equal(g.snapshot(p.id).self.vendaAtiva.pausada, true);
});

test('a renovação acontece no mesmo passo, mesmo carregando um golpe, e avisa que renovou', () => {
  const { g, p } = cena();
  p.autoVenda = true; p.inventory['venda-automatica'] = 1; p.bonusPremium.venda.segundos = 0.01;
  p.charge = { skill: 'kamehameha', until: g.time + 5, automated: true };
  g.updatePlayer(p, 0.05);
  assert.equal(p.bonusPremium.venda?.segundos, DURACAO_VENDA_AUTOMATICA);
  assert.equal(qtd(p, 'venda-automatica'), 0);
  const textos = g.events.filter(e => e.type === 'message').map(e => e.text);
  assert.ok(textos.some(t => /renovada/.test(t))); assert.equal(textos.some(t => /venda automática terminou/.test(t)), false);
});

test('o timer é o primeiro dos efeitos do personagem', () => {
  const { p } = cena(); p.bonusPremium.venda.segundos = 3661;
  assert.equal(perfilPersonagem(p).buffs[0], 'Venda automática de loot · 01:01:01 restantes.');
  p.bonusPremium.venda = null;
  assert.equal(perfilPersonagem(p).buffs.some(t => /Venda automática/.test(t)), false);
});

test('morrer AFK não gasta o tempo: renasce na zona segura com a venda pausada, e volta a correr ao sair', () => {
  const { g, p } = cena(), { x, y } = p;
  p.hp = 0; g.derrotarJogador(p);
  const antes = p.bonusPremium.venda.segundos;
  for (let i = 0; i < 1200; i++) g.tick(0.05);
  assert.ok(p.hp > 0); assert.equal(p.autoHunt, false); assert.equal(naZonaSegura(p), true);
  assert.equal(p.bonusPremium.venda.segundos, antes);
  assert.equal(g.snapshot(p.id).self.vendaAtiva.pausada, true);
  assert.match(perfilPersonagem(p).buffs[0], /pausada/);
  Object.assign(p, { x, y }); g.updatePlayer(p, 1);
  assert.equal(p.bonusPremium.venda.segundos, antes - 1);
});
