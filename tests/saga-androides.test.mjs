import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { createPlayer, exportPlayer } from '../public/shared/nucleo/characters.mjs';
import { META_ANDROIDES, ID_TASK_ANDROIDES } from '../public/shared/sistemas/saga-androides.mjs';
import { dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { SORTEIO_CHEFES, chanceDoChefe } from '../public/shared/sistemas/sorteio-chefes.mjs';

// Saga dos Androides (Pedro, 26/11/2026): aceitar → C16, C17 e C18 → C17 Infernal pessoal → Super C17 raro pessoal.
const missao = (g, p) => g.snapshot(p.id).self.missoes.find(m => m.id === ID_TASK_ANDROIDES);
function abater(g, p, tipo, quantos) {
  for (let i = 0; i < quantos; i++) {
    const m = [...g.mobs.values()].find(m => m.type === tipo && m.area === 'terra-neve' && !m.dono);
    assert.ok(m, 'há ' + tipo + ' na Neve');
    m.hp = m.maxHp; p.x = m.x; p.y = m.y;
    assert.equal(g.hit(p, m, 1e9), true); m.hp = m.maxHp;
  }
}
const sincronizar = g => { g.proximaSincroniaSaga = 0; g.tick(.01); };
const pessoal = (g, p, tipo) => [...g.mobs.values()].find(m => m.dono === p.id && m.type === tipo);

test('Saga dos Androides: os abates só contam depois de aceitar a task', () => {
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 700 }); p.connected = true;
  g.levar(p, lugar('terra-neve'));
  assert.equal(missao(g, p).estado, 'disponivel'); assert.equal(missao(g, p).aceitar, true);
  assert.equal(missao(g, p).area, 'terra-neve');
  abater(g, p, 'androide18', 2); assert.equal(p.sagaAndroides.contagens.androide18, 0, 'sem aceitar não conta');
  assert.equal(g.action(p.id, { type: 'aceitarMissao', id: ID_TASK_ANDROIDES }).ok, true);
  assert.equal(missao(g, p).estado, 'andamento');
  assert.equal(g.action(p.id, { type: 'aceitarMissao', id: ID_TASK_ANDROIDES }).ok, false, 'aceitar duas vezes não');
  abater(g, p, 'androide18', 2); assert.equal(p.sagaAndroides.contagens.androide18, 2);
});

test('Saga dos Androides: metas cumpridas chamam o C17 Infernal pessoal; vencê-lo conclui a task e libera o Super C17', () => {
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 700 }), q = g.addPlayer('q', 'Outro', { level: 700 });
  p.connected = q.connected = true; g.levar(p, lugar('terra-neve')); g.levar(q, lugar('terra-neve'));
  g.action(p.id, { type: 'aceitarMissao', id: ID_TASK_ANDROIDES });
  p.sagaAndroides.contagens.androide16 = META_ANDROIDES - 3;
  abater(g, p, 'androide18', 1);
  abater(g, p, 'androide17', 1);
  sincronizar(g); assert.equal(pessoal(g, p, 'c17Infernal'), undefined);
  abater(g, p, 'androide17', 1);
  sincronizar(g); const inf = pessoal(g, p, 'c17Infernal');
  assert.ok(inf, 'o C17 Infernal apareceu'); assert.match(inf.name, /BOSS/);
  assert.ok(!g.snapshot(q.id).mobs.some(m => m.id === inf.id), 'o outro jogador não vê');
  q.x = inf.x; q.y = inf.y; assert.equal(g.hit(q, inf, 1e9), false, 'o outro jogador não atinge');
  assert.equal(p.sagaAndroides.venceuInfernal, false);
  p.x = inf.x; p.y = inf.y; assert.equal(g.hit(p, inf, 1e9), true);
  assert.equal(p.sagaAndroides.venceuInfernal, true, 'desbloqueio registrado no personagem');
  assert.equal(missao(g, p).estado, 'concluida');
  sincronizar(g); assert.equal(pessoal(g, p, 'c17Infernal'), undefined, 'não volta');
  assert.equal(g.action(p.id, { type: 'resgatarMissao', id: ID_TASK_ANDROIDES }).ok, true);
  // Task repetível (20/12/2026): depois do resgate ela volta a ficar disponível, sem recompensa.
  assert.equal(missao(g, p).estado, 'disponivel'); assert.deepEqual(missao(g, p).recompensa, {});
  const volta = createPlayer('p2', 'Goku', exportPlayer(p), 1000);
  assert.equal(volta.sagaAndroides.venceuInfernal, true, 'fica salvo');
  assert.ok(dropsEspecificos('c17Infernal').length && dropsEspecificos('superC17').length, 'os dois chefes têm drop');
});

test('Super C17 é lendário, só participa do sorteio após o Infernal e espera na instância', () => {
  let sorte = .99;
  const g = new Game({ now: 1000, random: () => sorte });
  const p = g.addPlayer('p', 'Goku', { level: 700 }), q = g.addPlayer('q', 'Outro', { level: 700 });
  p.connected = q.connected = true;
  g.levar(p, lugar('terra-neve')); g.levar(q, lugar('terra-neve'));
  const chefe = jogador => [...g.mobs.values()].find(m => m.instancia === jogador.id && m.type === 'superC17');
  const fecharHora = jogador => {
    jogador.relogioCaca.segundos = SORTEIO_CHEFES.hora - .01;
    jogador.ultimoAbate = g.time;
    g.sorteioDeChefes(.05);
  };
  sorte = .001; fecharHora(p);
  assert.equal(chefe(p).hp, 0);
  p.sagaAndroides.venceuInfernal = true;
  sorte = .004; fecharHora(p);
  assert.equal(chefe(p).hp, 0);
  assert.equal(chanceDoChefe('superC17'), .003);
  sorte = .001; fecharHora(p);
  const s = chefe(p);
  assert.ok(s.hp > 0);
  assert.equal(chefe(q).hp, 0);
  assert.ok(!g.snapshot(q.id).mobs.some(m => m.id === s.id));
  g.levar(p, lugar('terra-hub')); g.levar(p, lugar('terra-neve'));
  assert.equal(chefe(p).id, s.id);
  p.x = s.x; p.y = s.y; p.seguroAte = 0;
  assert.equal(g.hit(p, s, 1e9), true);
  assert.equal(s.hp, 0);
  assert.equal(p.relogioCaca.vivos.superC17, undefined);
  assert.equal(p.sagaAndroides.superVencidos, 1);
});

test('a task antiga da Neve dá lugar à saga e transfere os abates de C17 sem duplicá-los', () => {
  const g = new Game({ populate:false });
  const p = g.addPlayer('p', 'Goku', { level:700,
    missoes:{ tasksAtivas:{ 'task-terra-neve':40 }, acompanhada:'task-terra-neve' },
    sagaAndroides:{ aceita:true, contagens:{ androide17:10, androide18:3 } }
  });
  assert.ok(!g.snapshot(p.id).self.missoes.some(m => m.id === 'task-terra-neve'));
  assert.equal(g.action(p.id, { type:'aceitarTask', id:'task-terra-neve' }).ok, false);
  assert.equal(missao(g,p).progresso, 43);
  assert.equal(p.missoes.acompanhada, null);
  const volta = g.addPlayer('volta', 'Goku', exportPlayer(p));
  assert.equal(missao(g,volta).progresso, 43);
});

test('C17 Infernal e Super C17: golpe especial TARGET (rajadas brancas e Shocking Death Ball) persegue o alvo e acerta', () => {
  for (const [tipo, golpe, visual] of [['c17Infernal', 'rajadasBrancas', 'rajadaBranca'], ['superC17', 'deathBall', 'deathBall']]) {
    const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: 700 }); p.connected = true;
    g.levar(p, lugar('terra-neve'));
    const m = g.addMob(tipo, p.x + 300, p.y + 250, 'terra-neve'); m.attackReady = 0;
    p.x = m.x + 60; p.y = m.y; p.seguroAte = 0;   // de perto também (sem distância mínima)
    g.updateMob(m, .05);
    assert.equal(m.strike?.kind, golpe, tipo + ' usa o golpe especial'); assert.equal(m.telegraph?.alvoId, p.id);
    assert.ok(m.especialReady > g.time, 'tem recarga');
    g.time = m.telegraph.until + .01; g.updateMob(m, .05);
    const s = g.projectiles.find(s => s.visual === visual && s.owner === m.id);
    assert.ok(s, 'o projétil saiu'); assert.equal(s.kind, 'mobKiTarget', 'persegue o alvo');
    const hp = p.hp; for (let i = 0; i < 80 && s.ttl !== 0; i++) { p.x += 4; g.tick(.05); }
    assert.ok(p.hp < hp, tipo + ': acertou mesmo com o alvo andando');
  }
});
