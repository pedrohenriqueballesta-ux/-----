import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { TROCA } from '../public/shared/sistemas/troca.mjs';

// Safe Trade (19/12/2026): 1 item por lado, oferta fixa, troca na hora com os dois aceites.
function cena() {
  const game = new Game({ populate: false });
  const a = game.addPlayer('a', 'Goku'), b = game.addPlayer('b', 'Vegeta');
  for (const p of [a, b]) { game.levar(p, lugar('media')); p.x = 1000; p.y = 1000; p.seguroAte = 0; }
  b.x += 60;
  a.inventory['espada-z'] = 1; a.inventory.food = 5;
  b.inventory['chapeu-tsuru'] = 2;
  const ac = (p, d) => game.action(p.id, d);
  const mensagens = p => game.events.filter(e => e.type === 'message' && e.playerId === p.id).map(e => e.text);
  return { game, a, b, ac, mensagens };
}

test('troca completa: pedido, resposta, dois aceites e os itens trocam de mochila na hora', () => {
  const { game, a, b, ac, mensagens } = cena();
  assert.ok(ac(a, { type: 'trocaOferecer', alvo: 'b', item: 'espada-z', quantidade: 1 }).ok);
  assert.ok(mensagens(b).some(t => t.includes('Goku quer trocar com você')));
  assert.equal(ac(a, { type: 'trocaAceitar' }).ok, false, 'sem oferta do outro lado não aceita');
  assert.ok(ac(b, { type: 'trocaOferecer', item: 'chapeu-tsuru', quantidade: 2 }).ok);
  const vista = game.snapshot('b').self.troca;
  assert.deepEqual([vista.eu.item, vista.outro.item, vista.outro.nome], ['chapeu-tsuru', 'espada-z', 'Goku']);
  assert.ok(ac(a, { type: 'trocaAceitar' }).ok);
  assert.equal(a.inventory['espada-z'], 1, 'um aceite só não troca');
  assert.equal(game.snapshot('b').self.troca.outro.aceitou, true);
  assert.deepEqual(ac(b, { type: 'trocaAceitar' }), { ok: true, concluida: true });
  assert.equal(a.inventory['espada-z'], undefined); assert.equal(a.inventory['chapeu-tsuru'], 2);
  assert.equal(b.inventory['espada-z'], 1); assert.equal(b.inventory['chapeu-tsuru'], undefined);
  assert.ok(mensagens(a).some(t => t === 'Troca concluída: você deu 1 × Espada Z e recebeu 2 × Chapéu do Mestre Tsuru.'));
  assert.equal(game.snapshot('a').self.troca, null);
});

test('oferta fixa, uma troca por vez, quantidade e item conferidos', () => {
  const { game, a, b, ac } = cena();
  const c = game.addPlayer('c', 'Piccolo'); game.levar(c, lugar('media')); c.x = 1000; c.y = 1040; c.inventory.food = 1;
  assert.equal(ac(a, { type: 'trocaOferecer', alvo: 'b', item: 'espada-z', quantidade: 2 }).ok, false);
  assert.equal(ac(a, { type: 'trocaOferecer', alvo: 'b', item: 'nada', quantidade: 1 }).ok, false);
  assert.equal(ac(a, { type: 'trocaOferecer', alvo: 'a', item: 'food', quantidade: 1 }).ok, false, 'consigo mesmo não');
  assert.ok(ac(a, { type: 'trocaOferecer', alvo: 'b', item: 'food', quantidade: 3 }).ok);
  assert.equal(ac(a, { type: 'trocaOferecer', item: 'espada-z', quantidade: 1 }).ok, false, 'oferta fixa');
  assert.equal(ac(c, { type: 'trocaOferecer', alvo: 'b', item: 'food', quantidade: 1 }).ok, false, 'b já está numa troca');
  assert.equal(ac(b, { type: 'trocaOferecer', alvo: 'c', item: 'chapeu-tsuru', quantidade: 1 }).ok, false, 'b não abre outra');
  // b responde e depois rejeita: nada sai da mochila de ninguém.
  assert.ok(ac(b, { type: 'trocaOferecer', item: 'chapeu-tsuru', quantidade: 1 }).ok);
  assert.ok(ac(b, { type: 'trocaRejeitar' }).ok);
  assert.equal(game.snapshot('a').self.troca, null);
  assert.equal(a.inventory.food, 5, 'rejeitar não mexe em nada');
});

test('distância, God Mode e Sala de Treino impedem de começar', () => {
  const { a, b, ac } = cena();
  b.x = a.x + TROCA.distanciaInicio + 10;
  assert.match(ac(a, { type: 'trocaOferecer', alvo: 'b', item: 'food', quantidade: 1 }).reason, /mais perto/);
  b.x = a.x + 60;
  ac(a, { type: 'godmode' });
  assert.match(ac(a, { type: 'trocaOferecer', alvo: 'b', item: 'food', quantidade: 1 }).reason, /God Mode/);
  ac(a, { type: 'godmode' });
  ac(b, { type: 'godmode' });
  assert.match(ac(a, { type: 'trocaOferecer', alvo: 'b', item: 'food', quantidade: 1 }).reason, /Vegeta não pode trocar/);
});

test('cancela no tick: afastar, item ofertado saiu da mochila, desconectar e pedido sem resposta', () => {
  const casos = [
    ({ b }) => { b.x += TROCA.distanciaMaxima + 50; },
    ({ a }) => { a.inventory.food = 2; },
    ({ b }) => { b.connected = false; },
    ({ game }) => { game.time += TROCA.expiraPedido + 1; }
  ];
  for (const mexer of casos) {
    const s = cena();
    assert.ok(s.ac(s.a, { type: 'trocaOferecer', alvo: 'b', item: 'food', quantidade: 3 }).ok);
    mexer(s); s.game.tick(0.05);
    assert.equal(s.game.snapshot('a').self.troca, null, mexer.toString());
    assert.ok(s.mensagens(s.a).some(t => t.startsWith('Troca cancelada')), mexer.toString());
    assert.equal(s.a.inventory.food, mexer === casos[1] ? 2 : 5);
  }
});

test('sem espaço na hora de trocar, nada muda e a troca cancela com aviso', () => {
  const { game, a, b, ac, mensagens } = cena();
  ac(a, { type: 'trocaOferecer', alvo: 'b', item: 'espada-z', quantidade: 1 });
  ac(b, { type: 'trocaOferecer', item: 'chapeu-tsuru', quantidade: 1 });
  b.stats.capacity = 0.1;
  ac(a, { type: 'trocaAceitar' });
  assert.equal(ac(b, { type: 'trocaAceitar' }).ok, false);
  assert.equal(a.inventory['espada-z'], 1); assert.equal(b.inventory['chapeu-tsuru'], 2);
  assert.ok(mensagens(a).some(t => t.includes('Vegeta não tem espaço')));
  assert.equal(game.snapshot('b').self.troca, null);
});

test('a resposta também vem pela mira: clicar em quem começou vale; em outro personagem é recusado', () => {
  const { game, a, b, ac } = cena();
  const c = game.addPlayer('c', 'Piccolo'); game.levar(c, lugar('media')); c.x = 1000; c.y = 1040;
  assert.ok(ac(a, { type: 'trocaOferecer', alvo: 'b', item: 'food', quantidade: 1 }).ok);
  assert.match(ac(b, { type: 'trocaOferecer', alvo: 'c', item: 'chapeu-tsuru', quantidade: 1 }).reason, /já está numa troca/);
  assert.ok(ac(b, { type: 'trocaOferecer', alvo: 'a', item: 'chapeu-tsuru', quantidade: 1 }).ok);
  assert.equal(game.snapshot('a').self.troca.outro.item, 'chapeu-tsuru');
});

// ---- Casos de borda e conservação de itens (pedido do Pedro: sem chance de bug nem de duplicar item). ----
import { CONFIG } from '../public/shared/nucleo/config.mjs';
import { bagWeight, reconciliarSlots } from '../public/shared/nucleo/characters.mjs';
const total = (...ps) => { const soma = {}; for (const p of ps) for (const [id, q] of Object.entries(p.inventory)) soma[id] = (soma[id] || 0) + q; return soma; };
const encherMochila = (p, menos = 0) => {   // ocupa todos os espaços (menos `menos`) com itens leves diferentes
  const leves = Object.keys(CONFIG.itemWeights).filter(id => !['food', 'espada-z', 'chapeu-tsuru'].includes(id) && CONFIG.itemWeights[id] <= 0.5);
  p.inventory = { ...p.inventory };
  for (let i = Object.keys(p.inventory).length, j = 0; i < CONFIG.mochilaSlots - menos; i++, j++) p.inventory[leves[j]] = 1;
  p.slots = []; reconciliarSlots(p); p.stats.capacity = 1e6;
};
function fecharTroca(s, da, recebe) {
  assert.ok(s.ac(s.a, { type: 'trocaOferecer', alvo: 'b', ...da }).ok);
  assert.ok(s.ac(s.b, { type: 'trocaOferecer', alvo: 'a', ...recebe }).ok);
  s.ac(s.a, { type: 'trocaAceitar' });
  return s.ac(s.b, { type: 'trocaAceitar' });
}

test('mochila sem espaço livre: recusa receber item novo; aceita se a pilha que sai libera o espaço', () => {
  // b está com todos os 30 espaços ocupados e oferece só 1 de 2 chapéus: a pilha continua, não sobra espaço.
  let s = cena(); encherMochila(s.b);
  const antes = total(s.a, s.b);
  assert.equal(fecharTroca(s, { item: 'espada-z', quantidade: 1 }, { item: 'chapeu-tsuru', quantidade: 1 }).ok, false);
  assert.deepEqual(total(s.a, s.b), antes, 'nada mudou');
  assert.ok(s.mensagens(s.a).some(t => t.includes('Vegeta não tem espaço')));
  assert.equal(s.game.snapshot('a').self.troca, null);
  // Mesma mochila cheia, mas b entrega a pilha inteira: o espaço dela recebe a espada.
  s = cena(); encherMochila(s.b);
  assert.deepEqual(fecharTroca(s, { item: 'espada-z', quantidade: 1 }, { item: 'chapeu-tsuru', quantidade: 2 }), { ok: true, concluida: true });
  assert.equal(s.b.inventory['espada-z'], 1); assert.equal(s.b.inventory['chapeu-tsuru'], undefined);
  assert.ok(reconciliarSlots(s.b).some(x => x?.item === 'espada-z'));
});

test('mochila cheia recebendo um item que já tem: empilha e troca normalmente', () => {
  const s = cena(); encherMochila(s.b); s.b.inventory.food = 1; delete s.b.inventory[Object.keys(s.b.inventory).find(id => !['chapeu-tsuru', 'food'].includes(id))];
  s.b.slots = []; reconciliarSlots(s.b);
  assert.deepEqual(fecharTroca(s, { item: 'food', quantidade: 3 }, { item: 'chapeu-tsuru', quantidade: 1 }), { ok: true, concluida: true });
  assert.equal(s.b.inventory.food, 4);
});

test('sem capacidade de peso: recusa; conta o peso do item que sai', () => {
  let s = cena();
  const pesoEspada = CONFIG.itemWeights['espada-z'], pesoChapeu = CONFIG.itemWeights['chapeu-tsuru'];
  // b só aguenta o que já tem: receber a espada (mais pesada) e dar 1 chapéu passa do limite.
  s.b.stats.capacity = bagWeight(s.b.inventory) + pesoEspada - pesoChapeu - 0.01;
  const antes = total(s.a, s.b);
  assert.equal(fecharTroca(s, { item: 'espada-z', quantidade: 1 }, { item: 'chapeu-tsuru', quantidade: 1 }).ok, false);
  assert.deepEqual(total(s.a, s.b), antes);
  // Com exatamente o espaço de peso que sobra depois de dar o chapéu, passa.
  s = cena();
  s.b.stats.capacity = bagWeight(s.b.inventory) + pesoEspada - pesoChapeu;
  assert.deepEqual(fecharTroca(s, { item: 'espada-z', quantidade: 1 }, { item: 'chapeu-tsuru', quantidade: 1 }), { ok: true, concluida: true });
  // O lado a também é conferido: a sem capacidade para os 2 chapéus.
  s = cena(); s.a.stats.capacity = bagWeight(s.a.inventory) - pesoEspada + 2 * pesoChapeu - 0.01;
  assert.equal(fecharTroca(s, { item: 'espada-z', quantidade: 1 }, { item: 'chapeu-tsuru', quantidade: 2 }).ok, false);
  assert.ok(s.mensagens(s.b).some(t => t.includes('Goku não tem espaço')));
});

test('limite de 99.999 por item: recusa a troca que passaria do limite', () => {
  const s = cena(); s.b.inventory.food = 99999; s.b.stats.capacity = 1e9;
  assert.equal(fecharTroca(s, { item: 'food', quantidade: 1 }, { item: 'chapeu-tsuru', quantidade: 1 }).ok, false);
  assert.equal(s.b.inventory.food, 99999); assert.equal(s.a.inventory.food, 5);
});

test('os dois oferecem o mesmo item: as quantidades se compensam e nada duplica', () => {
  const s = cena(); s.b.inventory.food = 2;
  assert.deepEqual(fecharTroca(s, { item: 'food', quantidade: 5 }, { item: 'food', quantidade: 2 }), { ok: true, concluida: true });
  assert.deepEqual([s.a.inventory.food, s.b.inventory.food], [2, 5]);
});

test('mexer no item ofertado antes do segundo aceite (mesmo antes do tick) cancela sem trocar nada', () => {
  const mexidas = {
    usar: s => { s.a.inventory.food -= 3; },
    equipar: s => { s.a.level = 300; assert.ok(s.ac(s.a, { type: 'equiparItem', item: 'espada-z', slot: 'arma' }).ok); },
    excluir: s => { s.a.inventory = { ...s.a.inventory }; delete s.a.inventory['espada-z']; },
    guardarEAnunciar: s => { s.a.inventory['espada-z']--; s.a.deposito[0] = { item: 'espada-z', qty: 1 };
      assert.ok(s.game.mercado.anunciar(s.a, { item: 'espada-z', quantidade: 1, preco: 10 }, 0).ok); }
  };
  for (const [nome, mexer] of Object.entries(mexidas)) {
    const s = cena(), item = nome === 'usar' ? 'food' : 'espada-z', quantidade = nome === 'usar' ? 3 : 1;
    assert.ok(s.ac(s.a, { type: 'trocaOferecer', alvo: 'b', item, quantidade }).ok);
    assert.ok(s.ac(s.b, { type: 'trocaOferecer', alvo: 'a', item: 'chapeu-tsuru', quantidade: 2 }).ok);
    assert.ok(s.ac(s.a, { type: 'trocaAceitar' }).ok);
    mexer(s);
    const antes = total(s.a, s.b);
    assert.equal(s.ac(s.b, { type: 'trocaAceitar' }).ok, false, nome);
    assert.deepEqual(total(s.a, s.b), antes, nome + ': nada se moveu');
    assert.equal(s.b.inventory['chapeu-tsuru'], 2, nome);
    assert.equal(s.game.snapshot('a').self.troca, null, nome);
  }
});

test('aceitar de novo, aceitar depois de concluída e rejeitar depois não fazem nada', () => {
  const s = cena();
  assert.ok(fecharTroca(s, { item: 'espada-z', quantidade: 1 }, { item: 'chapeu-tsuru', quantidade: 1 }).concluida);
  const depois = total(s.a, s.b);
  for (const p of [s.a, s.b]) for (const type of ['trocaAceitar', 'trocaRejeitar', 'trocaAceitar']) assert.equal(s.ac(p, { type }).ok, false);
  assert.deepEqual(total(s.a, s.b), depois);
});

test('dados inválidos são recusados (quantidade quebrada, negativa, texto, enorme, item de outro tipo)', () => {
  const s = cena();
  for (const quantidade of [0, -1, 1.5, '1', null, Number.MAX_SAFE_INTEGER, NaN])
    assert.equal(s.ac(s.a, { type: 'trocaOferecer', alvo: 'b', item: 'food', quantidade }).ok, false, String(quantidade));
  for (const item of [null, 42, '__proto__', 'constructor', 'toString'])
    assert.equal(s.ac(s.a, { type: 'trocaOferecer', alvo: 'b', item, quantidade: 1 }).ok, false, String(item));
  for (const alvo of ['nao-existe', 42, null])
    assert.equal(s.ac(s.a, { type: 'trocaOferecer', alvo, item: 'food', quantidade: 1 }).ok, false, String(alvo));
  assert.equal(s.game.snapshot('a').self.troca, null);
});

test('sair e voltar (personagem recriado) cancela a troca; nada se move', () => {
  const s = cena();
  assert.ok(s.ac(s.a, { type: 'trocaOferecer', alvo: 'b', item: 'espada-z', quantidade: 1 }).ok);
  assert.ok(s.ac(s.b, { type: 'trocaOferecer', alvo: 'a', item: 'chapeu-tsuru', quantidade: 1 }).ok);
  const salvo = s.game.exportPlayer(s.a);
  s.game.players.delete('a'); const volta = s.game.addPlayer('a', 'Goku', salvo);
  s.game.tick(0.05);
  assert.equal(volta.trocaId ?? null, null);
  assert.equal(s.ac(s.b, { type: 'trocaAceitar' }).ok, false);
  assert.equal(volta.inventory['espada-z'], 1); assert.equal(s.b.inventory['chapeu-tsuru'], 2);
});

test('estresse: 3.000 ações aleatórias entre 3 personagens nunca criam nem somem itens', () => {
  const s = cena(), c = s.game.addPlayer('c', 'Piccolo');
  s.game.levar(c, lugar('media')); c.x = 1000; c.y = 1030;
  const ps = [s.a, s.b, c];
  for (const p of ps) { p.inventory = { food: 20, ki: 10, 'espada-z': 2, 'chapeu-tsuru': 3 }; p.stats.capacity = 60; p.slots = []; reconciliarSlots(p); }
  let semente = 12345; const rand = () => (semente = (semente * 1103515245 + 12345) % 2147483648) / 2147483648;
  const escolha = lista => lista[Math.floor(rand() * lista.length)];
  const inicial = total(...ps); let concluidas = 0;
  for (let i = 0; i < 3000; i++) {
    const p = escolha(ps), outro = escolha(ps.filter(q => q !== p)), r = rand();
    const item = escolha(['food', 'ki', 'espada-z', 'chapeu-tsuru', 'seed15']), quantidade = escolha([1, 2, 3, 5, 25]);
    if (r < 0.4) s.ac(p, { type: 'trocaOferecer', alvo: outro.id, item, quantidade });
    else if (r < 0.75) { if (s.ac(p, { type: 'trocaAceitar' }).concluida) concluidas++; }
    else if (r < 0.82) s.ac(p, { type: 'trocaRejeitar' });
    else if (r < 0.9) { const q = escolha(Object.keys(p.inventory)); p.stats.capacity = 30 + rand() * 60; void q; }
    else s.game.tick(0.05);
    for (const q of ps) for (const [id, n] of Object.entries(q.inventory)) assert.ok(Number.isSafeInteger(n) && n > 0, q.name + ' ' + id + ' = ' + n);
    assert.deepEqual(total(...ps), inicial, 'ação ' + i);
  }
  assert.ok(concluidas > 20, 'concluídas: ' + concluidas);
});
