import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { abatesBoss, estadoBosstiario, progressoBoss, restaurarBosstiario } from '../public/shared/sistemas/bosstiario.mjs';
import { progressoAposMorte } from '../public/shared/sistemas/progressao.mjs';
import { sortearChefe } from '../public/shared/sistemas/sorteio-chefes.mjs';
import { estadoTreinamento } from '../public/shared/tecnicas/treinamento.mjs';
import { Eventos } from '../server/eventos/gerenciador.mjs';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste, postTeste, reentrarSessaoTeste } from './auth-helper.mjs';

test('abates creditados liberam cada marco uma vez e preservam o Treinamento antigo', () => {
  const game = new Game({ populate:false });
  const p = game.addPlayer('p', 'Teste', {
    bestiarioAbates:{ 'terra-descampado:maquinaPilaf':4999, 'inicial:inseto':1000 },
    treinamento:{ ranks:{ 'ataqueBasico:dano':1 } },
    sagaAndroides:{ venceuInfernal:true },
  });
  assert.equal(abatesBoss(p, 'terra-neve:c17Infernal'), 1);
  assert.equal(p.bestiarioAbates['terra-neve:c17Infernal'], 1);
  assert.equal(estadoTreinamento(p).ganhos, 2);
  const pontosAntigos = estadoBosstiario(p).ganhos;
  const ranks = { ...p.treinamento.ranks };
  game.levar(p, lugar('terra-descampado'));
  p.x += 180;
  const boss = game.addMob('maquinaPilaf', p.x + 50, p.y, p.area);
  for (let i = 0; i < 3; i++) {
    boss.hp = boss.maxHp;
    assert.ok(game.hit({ ...p, id:'clone' }, boss, 1e7, { credito:p }));
  }
  assert.equal(abatesBoss(p, 'terra-descampado:maquinaPilaf'), 5002);
  assert.equal(estadoBosstiario(p).ganhos, pontosAntigos);
  assert.equal(estadoTreinamento(p).ganhos, 2);
  assert.deepEqual(p.treinamento.ranks, ranks);
  assert.equal(progressoBoss('terra-descampado:maquinaPilaf', 4).pontos, 2);
  assert.equal(progressoBoss('terra-descampado:maquinaPilaf', 5).pontos, 4);
  assert.equal(progressoBoss('terra-descampado:maquinaPilaf', 15).proximo, 30);
  assert.equal(progressoBoss('terra-descampado:maquinaPilaf', 30).proximo, null);
  const salvo = JSON.parse(JSON.stringify(game.exportPlayer(p)));
  const restaurado = game.addPlayer('restaurado', 'Teste', salvo);
  assert.equal(abatesBoss(restaurado, 'terra-neve:c17Infernal'), 1);
  assert.equal(estadoTreinamento(restaurado).ganhos, 2);
  assert.equal(estadoBosstiario(restaurado).ganhos, pontosAntigos);
});

test('compra de Boss é exclusiva por versão e resiste a relogar', async () => {
  const app = await createGameServer({ port:0, dataDir:null });
  try {
    const base = 'http://127.0.0.1:' + app.port;
    const { playerId, token } = await criarSessaoTeste(base, 'Bosstiario');
    const p = app.game.players.get(playerId);
    const ficha = async () => {
      const resposta = await fetch(base + '/api/bestiario', { headers:{ Authorization:'Bearer ' + token } });
      const { chefes } = await resposta.json();
      return chefes.find(m => m.id === 'terra-descampado:maquinaPilaf');
    };
    const bloqueada = await ficha();
    assert.equal(bloqueada.abates, 0);
    assert.ok(!('hp' in bloqueada) && !('drops' in bloqueada));
    app.game.levar(p, lugar('terra-descampado'));
    p.x += 180;
    const boss = app.game.addMob('maquinaPilaf', p.x + 50, p.y, p.area);
    assert.ok(app.game.hit(p, boss, 1e7));
    const revelada = await ficha();
    assert.equal(revelada.abates, 1);
    assert.equal(revelada.hp, boss.maxHp);
    assert.ok(revelada.drops.length > 0);
    p.bestiarioAbates['terra-descampado:maquinaPilaf'] = 5;
    const comprar = (melhoria, versao) =>
      postTeste(base, 'hud', { aba:'bosstiario', operacao:'comprar', melhoria, versao }, token);
    const duas = await Promise.all([comprar('xp', 0), comprar('drop', 0)]);
    assert.equal(duas.filter(({ dados }) => dados.ok).length, 1);
    assert.equal(estadoBosstiario(p).saldo, 1);
    assert.match((await comprar('protecao', 1)).dados.reason, /insuficientes/);
    const { playerId: novo } = await reentrarSessaoTeste(base, token);
    const salvo = estadoBosstiario(app.game.players.get(novo));
    assert.equal(salvo.gastos, 3);
    assert.equal(salvo.versao, 1);
    assert.equal(salvo.melhorias.filter(m => m.nivel === 1).length, 1);
  } finally {
    await app.close();
  }
});

test('drop e XP do Bosstiário funcionam na morte de inimigo comum', () => {
  function derrotar(melhorias) {
    const game = new Game({ populate:false, random:() => .0084 });
    const p = game.addPlayer('p', 'Teste', { level:5, bosstiario:{ niveis:melhorias } });
    game.levar(p, lugar('inicial'));
    p.x += 180;
    const mob = game.addMob('inseto', p.x + 50, p.y, p.area);
    const sementes = p.inventory.seed15 ?? 0;
    assert.ok(game.hit(p, mob, 1e7));
    return { sementes:(p.inventory.seed15 ?? 0) - sementes, xp:p.xp, centesimos:p.bonusPremium.restoXp };
  }
  const base = derrotar({});
  const bonus = derrotar({ drop:5, xp:5 });
  assert.equal(base.sementes, 0);
  assert.equal(bonus.sementes, 1);
  assert.equal(bonus.xp * 100 + bonus.centesimos, base.xp * 110);
});

test('proteção de XP altera a perda real e spawn altera apenas a rolagem', () => {
  const game = new Game({ populate:false });
  const p = game.addPlayer('p', 'Teste', { level:10, xp:700, bosstiario:{ niveis:{ protecao:5 } } });
  const base = progressoAposMorte(p.level, p.xp);
  const esperado = progressoAposMorte(p.level, p.xp, .15);
  game.derrotarJogador(p);
  assert.equal(p.penalidadeMorte.xp, base.perda - Math.floor(base.perda * .15));
  assert.equal(p.level, esperado.nivel);
  assert.equal(p.xp, esperado.xp);
  // Máquina do Pilaf é Frequente (30%) desde 16/12/2026: .31 fica fora dos 30% e dentro dos 33% com o bônus.
  assert.equal(sortearChefe(['maquinaPilaf'], () => .31), null);
  assert.equal(sortearChefe(['maquinaPilaf'], () => .31, { bonusRelativo:.1 }), 'maquinaPilaf');
  assert.equal(sortearChefe(['maquinaPilaf'], () => .999, { garantido:true, bonusRelativo:0 }), 'maquinaPilaf');
  const caça = new Game({ random:() => .31, now:1000 });
  const caçador = caça.addPlayer('caçador', 'Teste', { level:100 });
  caça.levar(caçador, lugar('terra-descampado'));
  const relógio = caça.relogioCaca(caçador);
  relógio.pendentes = 1;
  caça.sorteioDeChefes(0);
  assert.equal(relógio.vivos.maquinaPilaf, undefined);
  caçador.bosstiario.niveis.spawn = 5;
  relógio.pendentes = 1;
  caça.sorteioDeChefes(0);
  assert.equal(relógio.vivos.maquinaPilaf.area, 'terra-descampado');
  relógio.pendentes = 1;
  caça.sorteioDeChefes(0);
  assert.equal(relógio.pendentes, 1, 'um chefe vivo bloqueia a próxima rolagem dele');
});

test('vitória de boss coletivo usa o ranking e só conta ocorrências oficiais concluídas', () => {
  const participantes = Object.fromEntries([
    { personagem:'alice', pontos:11 },
    { personagem:'bruno', pontos:10 },
    { personagem:'baixo', pontos:9 },
    { personagem:'saiu', pontos:100, saiu:12 },
    { personagem:'simulador', pontos:100, simulado:true },
  ].map(p => [p.personagem, { entrada:1, ...p }]));
  const oficial = { definicao:'raid', participantes, resultado:'COMPLETED', estado:'CLOSED' };
  const contexto = {
    registro:new Map([['raid', { especieColecaoWorldBoss:'Raid_1', contribuicaoMinima:10 }]]),
    estado:{ ocorrencias:{ primeira:oficial, segunda:{ ...oficial }, teste:{ ...oficial, teste:true },
      pendente:{ ...oficial, estado:'RESOLVING' }, perdida:{ ...oficial, resultado:'FAILED' } } }
  };
  const vitorias = Eventos.prototype.vitoriasBosstiario.call(contexto);
  assert.deepEqual(vitorias, new Map([['alice', { 'world-boss:Raid_1':2 }], ['bruno', { 'world-boss:Raid_1':2 }]]));
  assert.deepEqual(restaurarBosstiario({ coletivos:vitorias.get('alice') }).coletivos, vitorias.get('alice'));
});

test('Rei Piccolo da Jarra Selada tem ficha no Bosstiário (não no Bestiário) com a força do nível do personagem', async () => {
  const app = await createGameServer({ port:0, dataDir:null });
  try {
    const base = 'http://127.0.0.1:' + app.port;
    const { playerId, token } = await criarSessaoTeste(base, 'Jarra Ficha');
    const p = app.game.players.get(playerId);
    const ler = async () => (await fetch(base + '/api/bestiario', { headers:{ Authorization:'Bearer ' + token } })).json();
    p.level = 300;
    let dados = await ler();
    assert.equal(dados.inimigos.some(m => m.tipo === 'reiPiccolo'), false, 'fora do Bestiário');
    let ficha = dados.chefes.find(m => m.id === 'jarra-selada:reiPiccolo');
    assert.ok(ficha, 'ficha no Bosstiário');
    assert.equal(ficha.local, 'Sala do Selo (Jarra Selada)');
    assert.deepEqual(ficha.recomendado, [300, 380], 'força da hunt do nível 300');
    assert.equal(ficha.abates, 0);
    assert.equal(ficha.drops, undefined, 'drops só depois de vencer');
    p.bestiarioAbates['jarra-selada:reiPiccolo'] = 5; p.bestiarioRevisao++;
    dados = await ler();
    ficha = dados.chefes.find(m => m.id === 'jarra-selada:reiPiccolo');
    assert.equal(ficha.abates, 5);
    assert.equal(ficha.progresso.pontos, 4);
    assert.ok(ficha.drops.some(d => d.item === 'capa-daimaoh'));
    // Mesmos atributos do chefe que nasce na Sala do Selo (mobStats com a hunt da força, a Floresta Seca no nível 300).
    const { mobStats } = await import('../public/shared/nucleo/enemies.mjs');
    const s = mobStats('reiPiccolo', 'vegeta-floresta');
    assert.deepEqual([ficha.nivel, ficha.hp, ficha.ataque, ficha.defesa], [s.level, s.hp, s.attack, s.defesa]);
    p.level = 150;
    assert.deepEqual((await ler()).chefes.find(m => m.id === 'jarra-selada:reiPiccolo').recomendado, [140, 180]);
  } finally { await app.close(); }
});
