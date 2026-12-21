import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/index.mjs';
import { fundirItens, infoFusao, chanceFusao, chancePerda } from '../public/shared/sistemas/forja.mjs';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste, postTeste } from './auth-helper.mjs';

// Forja, etapa 3 (pedido do Pedro, 16/12/2026): fusão de 2 itens idênticos no Dr. Brief.
const B = 'bandana-bardock';           // rara, cabeça, tier máximo 3, referência 1.440 Z
const NUCLEO = 'nucleo-forja';

function noDrBrief(itens = {}, zeni = 1e6) {
  const game = new Game({ populate: false });
  const p = game.addPlayer('p', 'P', { level: 100 }); p.connected = true;
  p.planet = 'terra'; p.area = null; p.x = 1480; p.y = 2060;
  p.zeni = zeni;
  Object.assign(p.inventory, itens);
  return p;
}
const sequencia = (...valores) => () => valores.shift();

test('custo dobra a cada tier e o tier máximo para a Forja', () => {
  assert.equal(infoFusao(B).custo, 1440);
  assert.equal(infoFusao(B + '+1').custo, 2880);
  assert.equal(infoFusao(B + '+2').custo, 5760);
  assert.equal(infoFusao(B + '+3'), null, 'tier máximo da rara é 3');
  assert.equal(infoFusao('calca-piccolo'), null, 'calça não tem tier');
  assert.equal(infoFusao('minerio'), null);
  assert.equal(chanceFusao(false), 0.5); assert.equal(chanceFusao(true), 0.65);
  assert.equal(chancePerda(false), 1); assert.equal(chancePerda(true), 0.5);
});

test('sucesso: as duas peças viram uma com 1 tier a mais e o zeni é cobrado', () => {
  const p = noDrBrief({ [B]: 2 });
  const r = fundirItens(p, { item: B }, sequencia(0.49));
  assert.equal(r.ok, true); assert.equal(r.sucesso, true);
  assert.equal(p.inventory[B], undefined);
  assert.equal(p.inventory[B + '+1'], 1);
  assert.equal(p.zeni, 1e6 - 1440);
  assert.match(r.mensagem, /Bandana de Guerreiro \(Tier 1\)/);
});

test('falha no tier 0: a primeira peça fica e a segunda quebra', () => {
  const p = noDrBrief({ [B]: 2 });
  const r = fundirItens(p, { item: B }, sequencia(0.5, 0));
  assert.equal(r.sucesso, false); assert.equal(r.quebrou, true);
  assert.equal(p.inventory[B], 1);
  assert.equal(p.zeni, 1e6 - 1440, 'o zeni é gasto mesmo na falha');
});

test('falha no tier 2: a segunda peça cai para o tier 1', () => {
  const p = noDrBrief({ [B + '+2']: 2 });
  const r = fundirItens(p, { item: B + '+2' }, sequencia(0.9, 0.3));
  assert.equal(r.perdeu, true); assert.equal(r.quebrou, false);
  assert.equal(p.inventory[B + '+2'], 1);
  assert.equal(p.inventory[B + '+1'], 1);
});

test('Núcleo de chance: 65% de sucesso; Núcleo de proteção: metade da chance de perder', () => {
  const p = noDrBrief({ [B]: 2, [NUCLEO]: 3 });
  assert.equal(fundirItens(p, { item: B, nucleoChance: true }, sequencia(0.6)).sucesso, true, '0,6 passa com o Núcleo');
  assert.equal(p.inventory[NUCLEO], 2);
  p.inventory[B] = 2;
  const r = fundirItens(p, { item: B, nucleoProtecao: true }, sequencia(0.9, 0.5));
  assert.equal(r.sucesso, false); assert.equal(r.perdeu, false, 'sorteio 0,5 não perde com proteção');
  assert.equal(p.inventory[B], 2, 'as duas peças ficam');
  assert.equal(p.inventory[NUCLEO], 1);
  const ambos = fundirItens(p, { item: B, nucleoChance: true, nucleoProtecao: true }, sequencia(0.9, 0.1));
  assert.equal(ambos.ok, false, 'faltam Núcleos para os dois usos');
  assert.equal(p.inventory[NUCLEO], 1);
});

test('recusas não gastam nada', () => {
  const longe = noDrBrief({ [B]: 2 }); longe.x = 5000;
  assert.match(fundirItens(longe, { item: B }).reason, /Dr\. Brief/);
  const uma = noDrBrief({ [B]: 1 });
  assert.match(fundirItens(uma, { item: B }).reason, /2 peças iguais/);
  const pobre = noDrBrief({ [B]: 2 }, 100);
  assert.match(fundirItens(pobre, { item: B }).reason, /Zeni insuficiente/);
  assert.equal(pobre.inventory[B], 2); assert.equal(pobre.zeni, 100);
  const maximo = noDrBrief({ [B + '+3']: 2 });
  assert.match(fundirItens(maximo, { item: B + '+3' }).reason, /tier máximo/);
  const invalido = noDrBrief({ [B]: 2 });
  assert.match(fundirItens(invalido, { item: B, nucleoChance: 'sim' }).reason, /Núcleo inválida/);
});

test('a rota da Forja no servidor funde e salva', async () => {
  const app = await createGameServer({ port: 0, dataDir: null });
  try {
    const base = 'http://127.0.0.1:' + app.port;
    const { playerId, token } = await criarSessaoTeste(base, 'Forja');
    const p = app.game.players.get(playerId);
    p.planet = 'terra'; p.area = null; p.x = 1480; p.y = 2060; p.zeni = 1e6; p.inventory[B] = 2;
    app.game.random = () => 0;
    const { dados } = await postTeste(base, 'hud', { aba: 'forja', item: B }, token);
    assert.equal(dados.ok, true); assert.equal(dados.sucesso, true);
    assert.equal(p.inventory[B + '+1'], 1);
  } finally { await app.close(); }
});
