// Nada duplica e nada some (Pedro, 30/12/2026): depósito, Mercado de Jogadores, troca direta e salvamento juntos.
// Soma cada item e o zeni de todos os lugares (mochila, Depot, anúncios, saldo a receber) depois de cada operação.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarSessaoTeste, postTeste } from './auth-helper.mjs';
import { createGameServer } from '../server.mjs';
import { Armazenamento } from '../server/armazenamento.mjs';
import { Game } from '../public/shared/nucleo/game.mjs';
import { exportPlayer, reconciliarSlots } from '../public/shared/nucleo/characters.mjs';
import { POSTOS_DEPOT } from '../public/shared/mundo/depot.mjs';
import { MAX_ZENI_NORMAL } from '../public/shared/sistemas/itens-negociaveis.mjs';
import { avisarVendasAoEntrar, vendasAReceber } from '../public/render/hud/aviso-vendas.mjs';
import { totaisDoDeposito } from '../public/shared/sistemas/deposito.mjs';

const ITENS = ['food', 'ki', 'cristal-azul', 'seed15', 'botas-vegeta'];
const sorteio = semente => () => { semente = semente + 0x6D2B79F5 | 0; let t = Math.imul(semente ^ semente >>> 15, 1 | semente);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function somar(jogadores, mercado) {
  const t = { zeni: [...mercado.creditos.values()].reduce((a, b) => a + b, 0) };
  const mais = (i, q) => { if (q) t[i] = (t[i] ?? 0) + q; };
  for (const p of jogadores) {
    t.zeni += p.zeni;
    for (const [i, q] of Object.entries(p.inventory)) { assert.ok(Number.isSafeInteger(q) && q >= 0, i + ' na mochila: ' + q); mais(i, q); }
    for (const s of p.deposito) if (s) { assert.ok(Number.isSafeInteger(s.qty) && s.qty > 0 && s.qty <= 99999); mais(s.item, s.qty); }
    assert.equal(p.deposito.length, 100); assert.ok(p.zeni >= 0);
  }
  for (const o of mercado.ofertas.values()) { assert.ok(o.quantidade > 0); mais(o.item, o.quantidade); }
  return t;
}

test('milhares de operações aleatórias não duplicam nem somem com item ou zeni', () => {
  let feitas = 0; const ok = {};
  for (let semente = 1; semente <= 12; semente++) {
    const rnd = sorteio(semente), n = m => Math.floor(rnd() * m), um = l => l[n(l.length)];
    let g = new Game({ populate: false }), ps = [0, 1, 2].map(i => g.addPlayer('j' + i, 'Jogador ' + i));
    ps.forEach((p, i) => {
      p.stats.capacity = 600; p.zeni = 5000;
      p.inventory = Object.fromEntries(ITENS.map(id => [id, 20])); p.slots = []; reconciliarSlots(p);
      // Um deles com o Depot quase cheio, para as recusas por falta de espaço acontecerem.
      if (i === 2) p.deposito = p.deposito.map((_, k) => k < 98 ? { item: 'pocao-energia', qty: 1 } : null);
    });
    const antes = somar(ps, g.mercado);
    for (let k = 0; k < 700; k++) {
      const p = um(ps), item = um(ITENS), q = um([1, 2, 5, 0, -1, 1.5, 999, undefined]);
      const ps2 = um([p.slots, p.deposito]), de = Math.max(0, ps2.findIndex(s => s?.item === item)), oferta = um([...g.mercado.ofertas.keys(), 'oferta-9999']);
      const posto = POSTOS_DEPOT[ps.indexOf(p)];
      Object.assign(p, { planet: 'terra', area: null, x: posto.x, y: posto.y + 30, hp: 100 });
      p.connected = rnd() > .03;
      const outro = um(ps);
      const dados = um([
        { type: 'depositoGuardar', de, item, quantidade: q, para: um([undefined, n(101)]) },
        { type: 'depositoGuardar', de, item, quantidade: q },
        { type: 'depositoRetirar', de, item, quantidade: q, para: um([undefined, n(40)]) },
        { type: 'depositoMover', de, item, para: n(101) },
        { type: 'mercadoAnunciar', item, quantidade: q, preco: um([1, 7, 90, 0]) },
        { type: 'mercadoAnunciar', item, quantidade: 3, preco: 9 },
        { type: 'mercadoComprar', id: oferta, quantidade: q }, { type: 'mercadoComprar', id: oferta, quantidade: 1 },
        { type: 'mercadoCancelar', id: oferta }, { type: 'mercadoReceber' }, { type: 'moverSlot', de: n(30), para: n(30) },
        'troca', 'salvar'
      ]);
      if (dados === 'troca') {
        Object.assign(outro, { planet: p.planet, area: p.area, x: p.x + 20, y: p.y, instanciaCidade: p.instanciaCidade });
        if (g.trocas.oferecer(p, outro, { item, quantidade: 2 }, g.time).ok) {
          g.trocas.oferecer(outro, null, { item: um(ITENS), quantidade: 1 }, g.time);
          if (rnd() < .5) p.inventory[item] > 0 && g.action(p.id, { type: 'depositoGuardar', de: p.slots.findIndex(s => s?.item === item), item });
          g.trocas.aceitar(p, g.players); if (g.trocas.aceitar(outro, g.players).concluida) ok.troca = (ok.troca ?? 0) + 1;
          g.trocas.verificar(g.players, g.time);
        }
      } else if (dados === 'salvar') {
        // Reinício do servidor: tudo passa pelo JSON do banco e volta.
        const saves = ps.map(x => JSON.parse(JSON.stringify(exportPlayer(x)))), m = JSON.parse(JSON.stringify(g.mercado.exportar()));
        const cap = ps.map(x => x.stats.capacity);
        g = new Game({ populate: false }); g.mercado.restaurar(m);
        ps = saves.map((s, i) => g.addPlayer('j' + i, s.name, s)); ps.forEach((x, i) => { x.stats.capacity = cap[i]; });
        ok.salvar = (ok.salvar ?? 0) + 1;
      } else if (g.action(p.id, dados).ok) ok[dados.type] = (ok[dados.type] ?? 0) + 1;
      feitas++;
      const agora = somar(ps, g.mercado);
      assert.deepEqual(agora, antes, 'semente ' + semente + ', passo ' + k + ': ' + JSON.stringify(dados));
    }
  }
  assert.equal(feitas, 8400);
  for (const tipo of ['depositoGuardar', 'depositoRetirar', 'depositoMover', 'mercadoAnunciar', 'mercadoComprar', 'mercadoCancelar', 'mercadoReceber', 'troca', 'salvar'])
    assert.ok(ok[tipo] > 20, tipo + ' aconteceu poucas vezes: ' + ok[tipo]);
});

test('ao entrar, o vendedor é avisado uma vez do Zeni que dá para receber', () => {
  const s = (conta, saldo, carteiraReal = 0) => ({ mercado: { conta, saldo, carteiraReal } });
  assert.equal(avisarVendasAoEntrar(s('a', 0)), null);
  assert.equal(avisarVendasAoEntrar(s('a', 50)), null, 'venda durante o jogo é avisada pelo servidor');
  assert.match(avisarVendasAoEntrar(s('b', 1234)), /1\.234 Zeni/);
  assert.equal(avisarVendasAoEntrar(s('b', 1234)), null);
  assert.equal(vendasAReceber(s('b', 100, MAX_ZENI_NORMAL)), 0, 'carteira cheia não deixa o selo aceso');
});

test('servidor: pedidos simultâneos, falha ao gravar, sair e reiniciar não duplicam nem somem', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dbi-conserva-'));
  let app = await createGameServer({ dataDir: dir, port: 0, host: '127.0.0.1', populate: false });
  t.after(() => app.close());
  let base = 'http://127.0.0.1:' + app.server.address().port;
  const s = []; for (const nome of ['Vende Tudo', 'Compra Um', 'Compra Dois']) s.push(await criarSessaoTeste(base, nome));
  const ps = s.map(x => app.game.players.get(x.playerId));
  for (const p of ps) { p.zeni = 1000; p.connected = true; p.inventory.ki = 0; p.deposito[0] = { item: 'ki', qty: 10 }; reconciliarSlots(p); }
  const pedir = (i, dados) => postTeste(base, 'action', dados, s[i].token).then(r => r.dados);
  const total = () => { const x = somar(ps, app.game.mercado); return [x.ki, x.zeni]; }, antes = total();
  const certos = rs => rs.filter(r => r.ok).length;

  // O mesmo estoque anunciado dez vezes ao mesmo tempo: só o que existe vira anúncio.
  assert.equal(certos(await Promise.all(Array.from({ length: 10 }, () => pedir(0, { type: 'mercadoAnunciar', item: 'ki', quantidade: 4, preco: 50 })))), 2);
  assert.deepEqual(total(), antes);
  const [a, b] = [...app.game.mercado.ofertas.keys()];
  // Dois compradores e o vendedor disputam o mesmo anúncio de 4.
  const disputa = await Promise.all([...Array.from({ length: 5 }, () => [pedir(1, { type: 'mercadoComprar', id: a, quantidade: 3 }), pedir(2, { type: 'mercadoComprar', id: a, quantidade: 3 })]).flat(), pedir(0, { type: 'mercadoCancelar', id: a })]);
  assert.ok(certos(disputa) >= 1 && certos(disputa) <= 2); assert.deepEqual(total(), antes);
  // O vendedor que está jogando é avisado da venda; quem comprou recebe só o próprio aviso.
  const avisos = []; const avisar = app.game.notify; app.game.notify = function (p, texto) { avisos.push([p.name, texto]); return avisar.call(this, p, texto); };
  const venda = await pedir(0, { type: 'mercadoAnunciar', item: 'ki', quantidade: 1, preco: 5 }); await pedir(1, { type: 'mercadoComprar', id: venda.id, quantidade: 1 });
  await pedir(1, { type: 'mercadoComprar', id: 'oferta-9999', quantidade: 1 });
  app.game.notify = avisar;
  assert.deepEqual(avisos.filter(([, x]) => x.startsWith('Venda no')).map(([n]) => n), ['Vende Tudo']);
  assert.deepEqual(total(), antes);
  // Cancelar e receber repetidos valem uma vez só.
  assert.equal(certos(await Promise.all(Array.from({ length: 6 }, () => pedir(0, { type: 'mercadoCancelar', id: b })))), 1);
  await pedir(1, { type: 'mercadoComprar', id: (await pedir(0, { type: 'mercadoAnunciar', item: 'ki', quantidade: 1, preco: 5 })).id, quantidade: 1 });
  assert.equal(certos(await Promise.all(Array.from({ length: 6 }, () => pedir(0, { type: 'mercadoReceber' })))), 1);
  assert.deepEqual(total(), antes);

  // O banco falha no meio: a operação volta inteira.
  const oferta = (await pedir(0, { type: 'mercadoAnunciar', item: 'ki', quantidade: 2, preco: 5 })).id;
  const salvar = Armazenamento.prototype.salvar; Armazenamento.prototype.salvar = () => { throw Error('disco cheio'); };
  try {
    const foto = JSON.stringify([ps.map(p => [p.deposito, p.zeni]), [...app.game.mercado.ofertas]]);
    for (const [i, d] of [[1, { type: 'mercadoComprar', id: oferta, quantidade: 1 }], [0, { type: 'mercadoCancelar', id: oferta }], [0, { type: 'mercadoAnunciar', item: 'ki', quantidade: 1, preco: 5 }]]) {
      assert.notEqual((await pedir(i, d)).ok, true);
      assert.equal(JSON.stringify([ps.map(p => [p.deposito, p.zeni]), [...app.game.mercado.ofertas]]), foto, d.type);
    }
  } finally { Armazenamento.prototype.salvar = salvar; }
  // Vendedor fora do jogo: a venda acontece e o saldo espera por ele.
  assert.ok((await pedir(1, { type: 'mercadoComprar', id: oferta, quantidade: 1 })).ok);
  assert.deepEqual(total(), antes);

  // Reinício: o banco devolve exatamente o mesmo total.
  await app.close(); app = await createGameServer({ dataDir: dir, port: 0, host: '127.0.0.1', populate: false });
  const saves = [...app.autenticacao.contas.values()].flatMap(c => c.personagens).map(c => c.save).filter(c => ['Vende Tudo', 'Compra Um', 'Compra Dois'].includes(c.name));
  assert.equal(saves.length, 3);
  const ki = saves.reduce((n, c) => n + (c.inventory.ki || 0) + (totaisDoDeposito(c.deposito).ki ?? 0), 0) + [...app.game.mercado.ofertas.values()].reduce((n, o) => n + o.quantidade, 0);
  const zeni = saves.reduce((n, c) => n + c.zeni, 0) + [...app.game.mercado.creditos.values()].reduce((x, y) => x + y, 0);
  assert.deepEqual([ki, zeni], antes);
  assert.equal([...app.game.mercado.creditos.values()].reduce((x, y) => x + y, 0), 5, 'saldo da venda espera o vendedor');
});
