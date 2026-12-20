import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { PORTAIS, lugar } from '../public/shared/nucleo/config.mjs';
import { createPlayer, exportPlayer } from '../public/shared/nucleo/characters.mjs';
import { METAS_SAGA_CELL, BILHETE_LABORATORIO } from '../public/shared/sistemas/saga-cell.mjs';
import { dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { abrirHunts } from './_instancias.mjs';

// Saga do Cell (Pedro, 25/11/2026): bilhete do C20 → filhos do Cell → Semiperfeito → Ilha → Semiperfeito → Cell Perfeito.
const etapa = (g, p, n) => g.action(p.id, { type: 'resgatarMissao', id: 'saga-cell-' + n });
const estado = (g, p, n) => g.snapshot(p.id).self.missoes.find(m => m.id === 'saga-cell-' + n).estado;
function abater(g, p, tipo, area, quantos) {
  for (let i = 0; i < quantos; i++) {
    // Hunt instanciada: o mob da cópia do próprio jogador.
    const m = [...g.mobs.values()].find(m => m.type === tipo && m.area === area && !m.dono && (!m.instancia || m.instancia === p.id));
    assert.ok(m, 'há ' + tipo + ' em ' + area);
    m.hp = m.maxHp; p.x = m.x; p.y = m.y;
    assert.equal(g.hit(p, m, 1e9), true); m.hp = m.maxHp;   // volta logo, para a próxima volta do laço
  }
}
function chefePessoal(g, p) { g.proximaSincroniaSaga = 0; g.tick(.01); return [...g.mobs.values()].find(m => m.dono === p.id); }
function viajar(g, p, destino) {
  const portal = PORTAIS.find(o => o.planet === p.planet && o.area === (p.area || null) && o.destinos.includes(destino));
  p.x = portal.x; p.y = portal.y; return g.usePortal(p, destino);
}

test('Saga do Cell: o C20 é o chefe raro do Deserto e derruba o Bilhete de Ouro do Dr. Gero (50%)', () => {
  const g = abrirHunts(new Game({ now: 1000 }));
  assert.ok([...g.mobs.values()].some(m => m.type === 'c20' && m.area === 'terra-deserto' && m.raro));
  assert.deepEqual(dropsEspecificos('c20').find(d => d.item === BILHETE_LABORATORIO)?.chance, .5);
  for (const tipo of ['cellJr', 'cellImperfeito']) assert.ok([...g.mobs.values()].some(m => m.type === tipo && m.area === 'terra-deserto'), tipo);
  for (const tipo of ['androide17Pos', 'androide18Pos', 'cellImperfeito']) assert.ok([...g.mobs.values()].some(m => m.type === tipo && m.area === 'terra-ilha'), tipo);
});

test('Saga do Cell: a cadeia completa, com chefes pessoais e a Ilha da Arena trancada até o Semiperfeito', () => {
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 62 }), q = g.addPlayer('q', 'Outro', { level: 62 });
  const tasks = g.snapshot(p.id).self.missoes.filter(m => m.id.startsWith('saga-cell-'));
  assert.equal(tasks.length, 5);
  assert.ok(tasks.every(m => m.aba === 'tasks' && !m.aceitar));
  assert.deepEqual(tasks.map(m => m.area), ['terra-deserto', 'terra-deserto', 'terra-deserto', 'terra-ilha', 'terra-deserto']);
  p.connected = q.connected = true;
  g.levar(p, lugar('terra-hub')); g.levar(q, lugar('terra-deserto'));
  assert.equal(viajar(g, p, 'terra-ilha').ok, false, 'Ilha trancada no começo');
  assert.equal(estado(g, p, 1), 'disponivel'); assert.equal(estado(g, p, 2), 'bloqueada');
  // 1. Bilhete
  p.inventory[BILHETE_LABORATORIO] = 1; assert.equal(estado(g, p, 1), 'concluida');
  assert.equal(etapa(g, p, 1).ok, true); assert.equal(p.inventory[BILHETE_LABORATORIO] || 0, 0, 'o bilhete é consumido');
  // 2. Filhos do Cell
  g.levar(p, lugar('terra-deserto'));
  abater(g, p, 'cellJr', 'terra-deserto', METAS_SAGA_CELL.filhos.cellJr);
  assert.equal(estado(g, p, 2), 'andamento');
  abater(g, p, 'cellImperfeito', 'terra-deserto', METAS_SAGA_CELL.filhos.cellImperfeito);
  assert.equal(estado(g, p, 2), 'concluida'); assert.equal(etapa(g, p, 2).ok, true);
  // 3. Semiperfeito pessoal no Deserto: o outro jogador não vê nem atinge
  const semi = chefePessoal(g, p);
  assert.equal(semi?.type, 'cellSemiperfeito'); assert.equal(semi.area, 'terra-deserto');
  assert.ok(!g.snapshot(q.id).mobs.some(m => m.id === semi.id), 'outro jogador não vê o chefe pessoal');
  assert.ok(g.snapshot(p.id).mobs.some(m => m.id === semi.id), 'o dono vê');
  q.x = semi.x; q.y = semi.y; assert.equal(g.hit(q, semi, 1e9), false, 'outro jogador não atinge');
  p.x = semi.x; p.y = semi.y; assert.equal(g.hit(p, semi, 1e9), true);
  assert.ok(!g.mobs.has(semi.id), 'o chefe pessoal some ao morrer');
  assert.equal(estado(g, p, 3), 'concluida'); assert.equal(etapa(g, p, 3).ok, true);
  // 4. Ilha liberada; C17, C18 e Cell Imperfeito; o Semiperfeito reaparece na Ilha
  g.levar(p, lugar('terra-hub')); assert.equal(viajar(g, p, 'terra-ilha').ok, true, 'Ilha liberada');
  assert.equal(viajar(g, q, 'terra-ilha').ok, false, 'continua trancada para quem não chegou lá');
  for (const [tipo, n] of Object.entries(METAS_SAGA_CELL.ilha)) abater(g, p, tipo, 'terra-ilha', n);
  const semi2 = chefePessoal(g, p); assert.equal(semi2?.type, 'cellSemiperfeito'); assert.equal(semi2.area, 'terra-ilha');
  p.x = semi2.x; p.y = semi2.y; g.hit(p, semi2, 1e9);
  assert.equal(estado(g, p, 4), 'concluida'); assert.equal(etapa(g, p, 4).ok, true);
  // 5. Cell Perfeito no Deserto
  g.levar(p, lugar('terra-deserto'));
  const perfeito = chefePessoal(g, p); assert.equal(perfeito?.type, 'cellPerfeito'); assert.match(perfeito.name, /BOSS/);
  p.x = perfeito.x; p.y = perfeito.y; g.hit(p, perfeito, 1e9);
  assert.equal(estado(g, p, 5), 'concluida'); assert.equal(etapa(g, p, 5).ok, true);
  // Saga repetível (20/12/2026): volta à etapa do bilhete, contada como concluída, com a Ilha aberta para sempre.
  assert.equal(p.sagaCell.etapa, 0); assert.equal(p.sagaCell.concluidas, 1); assert.equal(chefePessoal(g, p), undefined, 'nada mais pendente');
  // O progresso fica salvo no personagem
  const volta = createPlayer('p2', 'Goku', exportPlayer(p), 1000);
  assert.deepEqual([volta.sagaCell.etapa, volta.sagaCell.concluidas, volta.sagaCell.ilhaLiberada], [0, 1, true]);
});

test('Saga do Cell: o chefe pessoal some se o dono desconecta ou sai da etapa', () => {
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 62 }); p.connected = true;
  p.sagaCell.etapa = 2; g.levar(p, lugar('terra-deserto'));
  const semi = chefePessoal(g, p); assert.ok(semi);
  p.connected = false; assert.equal(chefePessoal(g, p), undefined); assert.ok(!g.mobs.has(semi.id));
});

test('C20: a absorção de energia suga vida e Ki de quem está perto e cura o C20', () => {
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: 62 }); p.connected = true;
  g.levar(p, lugar('terra-deserto'));
  const c20 = g.addMob('c20', p.x + 300, p.y + 300, 'terra-deserto'); c20.hp = c20.maxHp * .5; c20.attackReady = 0;
  p.x = c20.x + 60; p.y = c20.y; p.seguroAte = 0; p.hp = p.stats.hp; p.ki = p.stats.ki;
  const hpC20 = c20.hp, ki = p.ki, hp = p.hp;
  g.updateMob(c20, .05); assert.equal(c20.telegraph?.kind, 'absorcao'); assert.equal(c20.strike.kind, 'absorcao');
  g.time = c20.telegraph.until + .01; g.updateMob(c20, .05);
  assert.ok(p.hp < hp, 'tirou vida'); assert.ok(p.ki < ki, 'tirou Ki'); assert.ok(c20.hp > hpC20, 'o C20 se curou');
  assert.ok(c20.absorcaoReady > g.time, 'tem recarga');
});

test('Cell Semiperfeito: carrega a bola na cauda, lança no alvo e explode onde ele está', () => {
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: 62 }); p.connected = true;
  g.levar(p, lugar('terra-deserto'));
  const semi = g.addMob('cellSemiperfeito', p.x + 400, p.y + 300, 'terra-deserto'); semi.attackReady = 0;
  p.x = semi.x + 300; p.y = semi.y; p.seguroAte = 0; p.hp = p.stats.hp; const hp = p.hp;
  g.updateMob(semi, .05);
  assert.equal(semi.telegraph?.kind, 'bolaNegra'); assert.equal(semi.strike.kind, 'cauda'); assert.ok(semi.caudaReady > g.time, 'tem recarga');
  g.time = semi.telegraph.until + .01; g.updateMob(semi, .05);
  assert.ok(p.hp < hp, 'a bola acertou o alvo');
});

test('Cell Perfeito: Kamehameha de longe e auto-regeneração uma vez abaixo de 30%', () => {
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: lugar('terra-ilha').nivel[1] }); p.connected = true;
  g.levar(p, lugar('terra-deserto'));
  const c = g.addMob('cellPerfeito', p.x + 400, p.y + 300, 'terra-deserto'); c.attackReady = 0;
  p.x = c.x + 300; p.y = c.y; p.seguroAte = 0;
  g.updateMob(c, .05);
  assert.equal(c.strike?.kind, 'kameCell'); assert.ok(c.telegraph?.kame && c.telegraph.alvoId === p.id, 'Kamehameha mira o alvo (target)');
  g.time = c.telegraph.until + .01; g.updateMob(c, .05);
  const kame = g.projectiles.find(s => s.visual === 'kameCell' && s.owner === c.id); assert.ok(kame, 'o Kamehameha saiu');
  assert.equal(kame.kind, 'mobKiTarget', 'persegue o alvo'); assert.equal(kame.alvoId, p.id);
  const hp = p.hp; for (let i = 0; i < 60 && kame.ttl !== 0; i++) { p.x += 5; g.tick(.05); } assert.ok(p.hp < hp, 'acertou mesmo com o alvo andando');
  c.telegraph = null; c.hp = c.maxHp * .2; const antes = c.hp;
  g.updateMob(c, .05); assert.equal(c.strike.kind, 'regeneracao'); assert.ok(c.regenerou);
  g.time = c.regenerando + .01; g.updateMob(c, .05); assert.ok(c.hp > antes, 'regenerou');
  c.hp = c.maxHp * .1; g.updateMob(c, .05); assert.notEqual(c.strike?.kind === 'regeneracao' && c.regenerando > 0, true, 'só uma vez');
});

test('Saga do Cell repetível: refaz com outro bilhete, sem as recompensas das etapas e com a Ilha sempre aberta', async () => {
  const { ilhaLiberada } = await import('../public/shared/sistemas/saga-cell.mjs');
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 300 }); p.connected = true;
  const missao = n => g.snapshot(p.id).self.missoes.find(m => m.id === 'saga-cell-' + n);
  // Primeira vez: recompensas normais. Atalho: cumpre as metas direto e vence o chefe pendente.
  const vencerChefe = () => { const c = chefePessoal(g, p); p.x = c.x; p.y = c.y; assert.equal(g.hit(p, c, 1e12, { ignorarEsquiva: true }), true); };
  const sagaInteira = () => {
    p.inventory[BILHETE_LABORATORIO] = (p.inventory[BILHETE_LABORATORIO] || 0) + 1;
    assert.equal(etapa(g, p, 1).ok, true);
    Object.assign(p.sagaCell.contagens, METAS_SAGA_CELL.filhos); assert.equal(etapa(g, p, 2).ok, true);
    g.levar(p, lugar('terra-deserto')); vencerChefe(); assert.equal(etapa(g, p, 3).ok, true);
    g.levar(p, lugar('terra-ilha')); Object.assign(p.sagaCell.contagens, METAS_SAGA_CELL.ilha); vencerChefe(); assert.equal(etapa(g, p, 4).ok, true);
    g.levar(p, lugar('terra-deserto')); vencerChefe(); assert.equal(etapa(g, p, 5).ok, true);
  };
  assert.deepEqual(missao(5).recompensa, { zeni: 2000, xp: 2000, itens: { seed30: 1 } });
  // Sementes de outras fontes (inventário inicial, drops) não entram na conta: compara antes e depois do resgate.
  const sementes = () => p.inventory.seed30 || 0;
  let antes = sementes();
  sagaInteira();
  assert.equal(p.sagaCell.concluidas, 1);
  assert.ok(sementes() >= antes + 1, 'Semente 30% da primeira vez');
  // Repetição: etapas sem recompensa, a etapa do bilhete explica o porquê, e a Ilha continua aberta na etapa 0.
  assert.equal(p.sagaCell.etapa, 0); assert.equal(ilhaLiberada(p), true);
  assert.ok([1, 2, 3, 4, 5].every(n => Object.keys(missao(n).recompensa).length === 0));
  assert.match(missao(1).descricao, /concluída 1 vez.*equipamentos do Cell/);
  assert.equal(missao(1).estado, 'disponivel', 'sem bilhete não recomeça');
  assert.equal(etapa(g, p, 1).ok, false);
  const zeni = p.zeni, resgate5 = () => g.events.filter(e => e.type === 'message' && e.playerId === p.id && e.text === 'Recompensa recebida: Saga do Cell · O Cell Perfeito.').length;
  const recebidas = resgate5();
  assert.equal(recebidas, 1, 'a 1ª vez pagou a última etapa');
  sagaInteira();
  assert.equal(p.sagaCell.concluidas, 2);
  assert.equal(resgate5(), recebidas, 'sem 2ª recompensa da última etapa');
  assert.ok(p.zeni >= zeni, 'só o zeni dos abates');
  assert.ok(g.events.some(e => e.type === 'message' && e.playerId === p.id && /^Etapa concluída: /.test(e.text)));
  // Bosstiário: cada saga venceu o Semiperfeito duas vezes e o Perfeito uma.
  const { abatesDeChefeUnico } = await import('../public/shared/sistemas/progresso-bestiario.mjs');
  assert.equal(abatesDeChefeUnico(p, 'terra-deserto:cellPerfeito'), 2);
});

test('Saga do Cell: save de quem já tinha fechado a saga volta à etapa do bilhete, concluída e com a Ilha aberta', () => {
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 300 });
  const salvo = exportPlayer(p); salvo.sagaCell = { etapa: 5, contagens: {}, venceu: false };
  const q = createPlayer('q', 'Goku', salvo, 1000);
  assert.deepEqual([q.sagaCell.etapa, q.sagaCell.concluidas, q.sagaCell.ilhaLiberada], [0, 1, true]);
});

test('loot do Cell (20/12/2026, −10 pontos): Semiperfeito Botas 7% e Calça 12%; Perfeito Botas 16%, Calça 22%, Capacete 20% e Armadura 19%', () => {
  const chance = (mob, item) => dropsEspecificos(mob).find(d => d.item === item)?.chance;
  assert.deepEqual([chance('cellSemiperfeito', 'botas-cell'), chance('cellSemiperfeito', 'calca-cell')], [0.07, 0.12]);
  assert.deepEqual(['botas-cell', 'calca-cell', 'capacete-cell', 'armadura-cell'].map(i => chance('cellPerfeito', i)), [0.16, 0.22, 0.2, 0.19]);
});
