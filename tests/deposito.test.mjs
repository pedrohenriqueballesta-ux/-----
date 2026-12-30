import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { createPlayer, exportPlayer, slotsDaMochila } from '../public/shared/nucleo/characters.mjs';
import { DEPOSITO, exportarDeposito, restaurarDeposito, totaisDoDeposito } from '../public/shared/sistemas/deposito.mjs';
import { POSTOS_DEPOT, lugarNoPosto } from '../public/shared/mundo/depot.mjs';
import { fotografiaBazaar } from '../server/bazaar-recursos.mjs';

// Depósito do Depot (30/12/2026): 100 espaços por personagem. O que mais importa: nada duplica e nada some.
const ids = Object.keys(CONFIG.itemWeights);
const copia = v => JSON.parse(JSON.stringify(v));
function cena({ salvo = {} } = {}) {
  const g = new Game({ now: 1000, populate: false });
  const p = g.addPlayer('p', 'P', { level: 850, vocacao: 'goku', inventory: {}, ...salvo });
  p.connected = true; p.stats.capacity = 1e9;
  g.levar(p, lugar('terra')); Object.assign(p, lugarNoPosto(POSTOS_DEPOT[0]));   // o depósito só abre num posto
  return { g, p, agir: dados => g.action('p', dados) };
}
const por = (p, inventory, slots = []) => { p.inventory = { ...inventory }; p.slots = slots; };
const totais = p => {
  const t = totaisDoDeposito(p.deposito);
  for (const [id, n] of Object.entries(p.inventory)) if (n) t[id] = (t[id] ?? 0) + n;
  return Object.fromEntries(Object.entries(t).sort());
};
function conferirMochila(p) {
  const soma = {};
  for (const s of p.slots) if (s) soma[s.item] = (soma[s.item] ?? 0) + s.qty;
  for (const [id, n] of Object.entries(p.inventory)) assert.equal(soma[id] ?? 0, n || 0, 'espaços e total de ' + id);
}

test('guarda e retira a pilha toda ou uma quantidade, no espaço escolhido', () => {
  const { p, agir } = cena(); por(p, { food: 10, ki: 4 }, [{ item: 'food', qty: 10 }, { item: 'ki', qty: 4 }]);
  let r = agir({ type: 'depositoGuardar', de: 0, item: 'food', quantidade: 3, para: 57 });
  assert.equal(r.ok, true); assert.deepEqual(r.deposito[57], { item: 'food', qty: 3 }); assert.equal(p.inventory.food, 7);
  r = agir({ type: 'depositoGuardar', de: 0, item: 'food' });
  assert.deepEqual(r.deposito[57], { item: 'food', qty: 10 }, 'junta na pilha que já existe');
  assert.equal(p.inventory.food, 0); assert.equal(p.slots[0], null);
  r = agir({ type: 'depositoRetirar', de: 57, item: 'food', quantidade: 4, para: 20 });
  assert.equal(r.ok, true); assert.deepEqual(p.slots[20], { item: 'food', qty: 4 }); assert.equal(p.deposito[57].qty, 6);
  r = agir({ type: 'depositoRetirar', de: 57, item: 'food', para: 1 });
  assert.equal(r.ok, true, 'espaço com outro item: a mochila escolhe onde pôr');
  assert.equal(p.inventory.food, 10); assert.deepEqual(p.slots[1], { item: 'ki', qty: 4 }); assert.equal(p.deposito[57], null);
  conferirMochila(p);
});

test('com o mesmo item em duas pilhas, guarda a pilha clicada', () => {
  const { p, agir } = cena(); por(p, { food: 10 }, [{ item: 'food', qty: 8 }, null, { item: 'food', qty: 2 }]);
  assert.ok(agir({ type: 'depositoGuardar', de: 0, item: 'food' }).ok);
  assert.equal(p.slots[0], null); assert.deepEqual(p.slots[2], { item: 'food', qty: 2 });
});

test('depósito: vazio recebe, igual junta até o limite da pilha, diferente troca', () => {
  const { p, agir } = cena();
  p.deposito[0] = { item: 'food', qty: 99990 }; p.deposito[1] = { item: 'food', qty: 20 }; p.deposito[2] = { item: 'ki', qty: 1 };
  assert.ok(agir({ type: 'depositoMover', de: 1, para: 0, item: 'food' }).ok);
  assert.deepEqual([p.deposito[0].qty, p.deposito[1].qty], [99999, 11]);
  assert.ok(agir({ type: 'depositoMover', de: 1, para: 2, item: 'food' }).ok);
  assert.deepEqual([p.deposito[1], p.deposito[2]], [{ item: 'ki', qty: 1 }, { item: 'food', qty: 11 }]);
  assert.ok(agir({ type: 'depositoMover', de: 2, para: 99, item: 'food' }).ok);
  assert.deepEqual([p.deposito[2], p.deposito[99]], [null, { item: 'food', qty: 11 }]);
});

test('depósito cheio e mochila cheia recusam sem mexer em nada', () => {
  const { p, agir } = cena(); por(p, { [ids[0]]: 5 });
  p.deposito = p.deposito.map(() => ({ item: ids[1], qty: 99999 }));
  let antes = copia([p.inventory, p.deposito]);
  let r = agir({ type: 'depositoGuardar', de: 0, item: ids[0] });
  assert.equal(r.ok, false); assert.match(r.reason, /cheio/); assert.deepEqual(copia([p.inventory, p.deposito]), antes);

  const n = slotsDaMochila(p); por(p, Object.fromEntries(ids.slice(2, 2 + n).map(id => [id, 1])));
  antes = copia([p.inventory, p.deposito]);
  r = agir({ type: 'depositoRetirar', de: 0, item: ids[1] });
  assert.equal(r.ok, false); assert.match(r.reason, /espaço/); assert.deepEqual(copia([p.inventory, p.deposito]), antes);

  por(p, {}); p.stats.capacity = 0.0001;
  r = agir({ type: 'depositoRetirar', de: 0, item: ids[1] });
  assert.equal(r.ok, false); assert.match(r.reason, /Peso/);
  p.stats.capacity = 1e9; por(p, { [ids[1]]: 1 });
  r = agir({ type: 'depositoRetirar', de: 0, item: ids[1] });
  assert.equal(r.ok, false); assert.match(r.reason, /99\.999/);
});

test('todos os itens do jogo entram, saem e sobrevivem ao save', () => {
  for (const id of ids) {
    const { p, agir } = cena(); por(p, { [id]: 2 });
    assert.ok(agir({ type: 'depositoGuardar', de: 0, item: id }).ok, id);
    const volta = createPlayer('q', 'Q', copia(exportPlayer(p)));
    assert.deepEqual(volta.deposito[0], { item: id, qty: 2 }, id);
    assert.ok(agir({ type: 'depositoRetirar', de: 0, item: id }).ok, id);
    assert.equal(p.inventory[id], 2, id);
  }
});

test('pedido adulterado, atrasado ou repetido é recusado sem mexer em nada', () => {
  const { p, agir } = cena(); por(p, { food: 10 }, [{ item: 'food', qty: 10 }]); p.deposito[3] = { item: 'ki', qty: 5 };
  const antes = copia([p.inventory, p.deposito]);
  const ruins = [undefined, null, -1, 1.5, 9999, '0', NaN, Infinity, {}, [0], '__proto__'];
  for (const type of ['depositoGuardar', 'depositoRetirar', 'depositoMover']) {
    const de = type === 'depositoGuardar' ? 0 : 3, item = type === 'depositoGuardar' ? 'food' : 'ki';
    for (const x of ruins) assert.equal(agir({ type, de: x, item, para: 8 }).ok, false, type + ' de ' + String(x));
    for (const x of [...ruins, 'constructor', 'semente', 'crystal']) assert.equal(agir({ type, de, item: x, para: 8 }).ok, false, type + ' item ' + String(x));
    if (type !== 'depositoMover') for (const x of [0, -3, 1.5, 11, '2', NaN, Infinity, {}, [1]])
      assert.equal(agir({ type, de, item, quantidade: x }).ok, false, type + ' quantidade ' + String(x));
  }
  for (const x of [...ruins, 3, 100]) assert.equal(agir({ type: 'depositoMover', de: 3, item: 'ki', para: x }).ok, false, 'para ' + String(x));
  assert.equal(agir({ type: 'depositoGuardar', de: 0, item: 'ki' }).ok, false, 'espaço com outro item');
  assert.deepEqual(copia([p.inventory, p.deposito]), antes);
  assert.ok(agir({ type: 'depositoRetirar', de: 3, item: 'ki' }).ok);
  assert.equal(agir({ type: 'depositoRetirar', de: 3, item: 'ki' }).ok, false, 'o mesmo pedido duas vezes');
  assert.equal(p.inventory.ki, 5);
});

test('milhares de operações ao acaso, com save e recarga no meio: nenhum item duplica nem some', () => {
  let semente = 20261230; const sorte = n => { semente = (semente * 1103515245 + 12345) % 2147483648; return Math.floor(semente / 2147483648 * n); };
  let { g, p } = cena(); const usados = ids.slice(0, 45);
  por(p, Object.fromEntries(usados.slice(0, 30).map((id, i) => [id, 1 + i * 7])));
  p.deposito = p.deposito.map((_, n) => n % 3 ? null : { item: usados[(n * 5) % 45], qty: n % 2 ? 99990 : 12 });
  const antes = totais(p); let feitas = 0;
  for (let i = 0; i < 6000; i++) {
    const tipo = ['depositoGuardar', 'depositoRetirar', 'depositoMover', 'moverSlot'][sorte(4)];
    const lado = tipo === 'depositoGuardar' || tipo === 'moverSlot' ? p.slots : p.deposito, de = sorte(lado.length), pilha = lado[de];
    const r = g.action('p', { type: tipo, de, item: pilha?.item, para: sorte(tipo === 'depositoRetirar' || tipo === 'moverSlot' ? 30 : 100),
      quantidade: pilha && sorte(2) ? 1 + sorte(pilha.qty) : undefined });
    if (r.ok) feitas++;
    if (i % 200 === 0) {
      assert.deepEqual(totais(p), antes, 'passo ' + i); conferirMochila(p);
      ({ g, p } = cena({ salvo: copia(exportPlayer(p)) }));
      assert.deepEqual(totais(p), antes, 'recarga ' + i);
    }
  }
  assert.ok(feitas > 1500, 'operações concluídas: ' + feitas); assert.deepEqual(totais(p), antes);
});

test('save: antigo abre vazio, sujeira vira vazio, vazios do fim não pesam', () => {
  assert.equal(createPlayer('a', 'A', { level: 5 }).deposito.length, DEPOSITO.espacos);
  assert.deepEqual(exportPlayer(createPlayer('a', 'A')).deposito, []);
  const sujo = restaurarDeposito([{ item: 'food', qty: 2 }, { item: 'nada', qty: 1 }, { item: '__proto__', qty: 1 }, { item: 'food', qty: -1 },
    { item: 'food', qty: 1.5 }, 'x', { item: 'ki', qty: 1e9 }, ...Array(200).fill({ item: 'ki', qty: 1 })]);
  assert.equal(sujo.length, 100); assert.deepEqual(sujo.slice(0, 7), [{ item: 'food', qty: 2 }, null, null, null, null, null, { item: 'ki', qty: 99999 }]);
  for (const x of [null, {}, 'abc', 7]) assert.ok(restaurarDeposito(x).every(s => s === null));
  assert.equal(exportarDeposito(restaurarDeposito([null, { item: 'food', qty: 1 }, null])).length, 2);
});

test('cada personagem tem o seu; não vai no estado de cada instante nem para outro jogador', () => {
  const { g, p, agir } = cena(); por(p, { food: 3 });
  const q = g.addPlayer('q', 'Q', { level: 10, vocacao: 'goku' }); q.connected = true;
  g.levar(q, lugar('terra')); Object.assign(q, lugarNoPosto(POSTOS_DEPOT[1]));
  agir({ type: 'depositoGuardar', de: 0, item: 'food' });
  assert.ok(q.deposito.every(s => !s)); assert.ok(g.action('q', { type: 'depositoAbrir' }).deposito.every(s => !s));
  assert.equal(JSON.stringify(g.snapshot('p')).includes('"deposito"'), false);
  const r = agir({ type: 'depositoAbrir' }); r.deposito[0].qty = 999;
  assert.equal(p.deposito[0].qty, 3, 'a resposta é uma cópia');
});

test('item oferecido em troca e depois guardado: a troca cai e nada é entregue', () => {
  const { g, p, agir } = cena(); por(p, { food: 3 });
  const q = g.addPlayer('q', 'Q', { level: 10, vocacao: 'goku' }); q.connected = true; q.stats.capacity = 1e9;
  Object.assign(q, { x: p.x, y: p.y, planet: p.planet, area: p.area, instanciaCidade: p.instanciaCidade }); por(q, { ki: 2 });
  assert.ok(agir({ type: 'trocaOferecer', alvo: 'q', item: 'food', quantidade: 3 }).ok);
  assert.ok(g.action('q', { type: 'trocaOferecer', item: 'ki', quantidade: 2 }).ok);
  assert.ok(agir({ type: 'depositoGuardar', de: 0, item: 'food' }).ok);
  agir({ type: 'trocaAceitar' }); g.action('q', { type: 'trocaAceitar' });
  assert.equal(p.deposito[0].qty, 3); assert.equal(q.inventory.food || 0, 0); assert.equal(q.inventory.ki, 2);
});

test('fora de um posto do Depot o depósito não abre: nem na chegada nem em outro planeta', () => {
  const { g, p, agir } = cena(); por(p, { food: 3 });
  for (const id of ['terra', 'vila']) for (const type of ['depositoAbrir', 'depositoGuardar', 'depositoRetirar', 'depositoMover']) {
    g.levar(p, lugar(id));
    const r = agir({ type, de: 0, item: 'food', para: 1 }); assert.equal(r.ok, false); assert.equal(r.deposito, undefined);
  }
  assert.equal(p.inventory.food, 3);
});

test('Bazaar: a ficha do personagem à venda mostra o que está no depósito', () => {
  const { p } = cena(); p.deposito[4] = { item: 'food', qty: 7 }; p.deposito[9] = { item: 'food', qty: 1 };
  const ficha = fotografiaBazaar({ id: 'c1', save: copia(exportPlayer(p)) }, { perfil: () => ({ colecao: [], destaques: [] }) });
  assert.equal(ficha.deposito.length, 1); assert.equal(ficha.deposito[0].quantidade, 8);
});
