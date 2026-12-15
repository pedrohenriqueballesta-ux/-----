import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { INSTANCIA_HUNT, huntInstanciada } from '../public/shared/mundo/instancias.mjs';

// Hunts instanciadas (Pedro, 10/12/2026): cada jogador caça numa cópia só dele; cidades seguem compartilhadas.
function cena() {
  const g = new Game({ now: 1000, random: () => 0.5 });
  const p = g.addPlayer('p', 'Goku', { level: 20 }), q = g.addPlayer('q', 'Goku', { level: 20 });
  p.connected = q.connected = true;
  return { g, p, q };
}
const daCopia = (g, dono, area) => [...g.mobs.values()].filter(m => m.instancia === dono && m.area === area);

test('hunts são instanciadas; vilas, cidades e a Terra não', () => {
  for (const area of ['inicial', 'norte', 'vegeta-lava', 'terra-deserto', 'terra-floresta']) assert.equal(huntInstanciada(area), true, area);
  for (const area of ['vila', 'vegeta-cidade', 'terra-hub', null, undefined]) assert.equal(huntInstanciada(area), false, String(area));
});

test('o mundo liga sem mobs de hunt; cada jogador que entra ganha a própria cópia, com os mesmos mobs do molde', () => {
  const { g, p, q } = cena();
  assert.equal([...g.mobs.values()].filter(m => m.area === 'inicial').length, 0, 'ninguém na hunt, nenhum mob');
  g.levar(p, lugar('inicial')); g.levar(q, lugar('inicial'));
  const dp = daCopia(g, p.id, 'inicial'), dq = daCopia(g, q.id, 'inicial');
  assert.equal(dp.length, 20); assert.equal(dq.length, 20);
  assert.deepEqual(dp.map(m => m.type).sort(), dq.map(m => m.type).sort());
  assert.ok(dp.every(m => !dq.includes(m)), 'mobs diferentes');
  assert.equal(g.garantirInstancia(p, 'inicial').mobs.size, 20, 'entrar de novo não duplica');
});

test('na hunt, um jogador não vê nem enfrenta o outro nem os mobs dele; na vila os dois se veem', () => {
  const { g, p, q } = cena();
  g.levar(p, lugar('inicial')); g.levar(q, lugar('inicial')); q.x = p.x; q.y = p.y;
  const sp = g.snapshot(p.id);
  assert.ok(!sp.players.some(j => j.id === q.id), 'não vê o outro jogador');
  assert.ok(sp.mobs.length > 0 && sp.mobs.every(m => g.mobs.get(m.id).instancia === p.id), 'só vê os mobs da própria cópia');
  const doOutro = daCopia(g, q.id, 'inicial')[0];
  assert.equal(g.mesmoLugar(p, doOutro), false);
  p.x = doOutro.x; p.y = doOutro.y; p.seguroAte = 0;
  assert.notEqual(g.nearestMob?.(p)?.id, doOutro.id, 'o alvo mais perto nunca é o mob do outro');
  g.levar(p, lugar('vila')); g.levar(q, lugar('vila'));
  assert.ok(g.snapshot(p.id).players.some(j => j.id === q.id), 'na vila se veem');
});

test('efeitos de um jogador na hunt não aparecem para o outro', () => {
  const { g, p, q } = cena();
  g.levar(p, lugar('inicial')); g.levar(q, lugar('inicial'));
  g.emit('punch', { x: p.x, y: p.y, dx: 1, dy: 0, playerId: p.id });
  assert.ok(g.snapshot(p.id).events.some(e => e.type === 'punch' && e.playerId === p.id));
  assert.ok(!g.snapshot(q.id).events.some(e => e.type === 'punch' && e.playerId === p.id));
});

test('ao sair, a cópia fica guardada 5 min (volta igual); depois some e na volta a hunt está cheia de novo', () => {
  const { g, p } = cena();
  g.levar(p, lugar('inicial'));
  const antes = daCopia(g, p.id, 'inicial'), ferido = antes[0]; ferido.hp = 1;
  g.levar(p, lugar('vila')); g.tick(.05);
  g.time += INSTANCIA_HUNT.guarda - 10; g.proximaRevisaoInstancias = 0; g.tick(.05);
  assert.ok(g.mobs.has(ferido.id), 'ainda guardada antes dos 5 min');
  g.levar(p, lugar('inicial')); g.tick(.05);
  assert.equal(g.mobs.get(ferido.id)?.hp, 1, 'voltou e encontrou como deixou');
  g.levar(p, lugar('vila')); g.tick(.05);
  g.time += INSTANCIA_HUNT.guarda + 1; g.proximaRevisaoInstancias = 0; g.tick(.05);
  assert.equal(daCopia(g, p.id, 'inicial').length, 0, 'depois dos 5 min a cópia some');
  g.levar(p, lugar('inicial'));
  const nova = daCopia(g, p.id, 'inicial');
  assert.equal(nova.length, 20); assert.ok(nova.every(m => m.hp === m.maxHp), 'hunt cheia de novo');
});

test('desconectar também guarda a cópia por 5 min', () => {
  const { g, p } = cena();
  g.levar(p, lugar('inicial')); const um = daCopia(g, p.id, 'inicial')[0];
  p.connected = false; g.tick(.05);
  g.time += INSTANCIA_HUNT.guarda - 5; g.proximaRevisaoInstancias = 0; g.tick(.05);
  assert.ok(g.mobs.has(um.id));
  g.time += 10; g.proximaRevisaoInstancias = 0; g.tick(.05);
  assert.ok(!g.mobs.has(um.id));
});

test('o chefe por tempo sorteado continua vivo quando a cópia é desfeita e aberta de novo', () => {
  const { g, p } = cena();
  g.levar(p, lugar('terra-descampado'));
  const chefe = daCopia(g, p.id, 'terra-descampado').find(m => m.type === 'maquinaPilaf');
  assert.equal(chefe.hp, 0); assert.equal(chefe.deadUntil, Infinity, 'só aparece no sorteio');
  g.levar(p, lugar('vila')); g.proximaRevisaoInstancias = 0; g.tick(.05); g.time += INSTANCIA_HUNT.guarda + 1; g.proximaRevisaoInstancias = 0; g.tick(.05);
  g.levar(p, lugar('terra-descampado'));
  assert.equal(daCopia(g, p.id, 'terra-descampado').find(m => m.type === 'maquinaPilaf').hp, 0, 'cópia nova, chefe continua fora');
  // Sorteado e vivo quando a cópia some: volta vivo.
  p.relogioCaca.vivos.maquinaPilaf = { area: 'terra-descampado', ate: g.time + 3600 };
  g.levar(p, lugar('vila')); g.proximaRevisaoInstancias = 0; g.tick(.05); g.time += INSTANCIA_HUNT.guarda + 1; g.proximaRevisaoInstancias = 0; g.tick(.05);
  g.levar(p, lugar('terra-descampado'));
  const vivo = daCopia(g, p.id, 'terra-descampado').find(m => m.type === 'maquinaPilaf');
  assert.equal(vivo.hp, vivo.maxHp, 'o chefe vivo esperou por ele');
});

test('o catálogo do mundo (bestiário) lista os mobs de todas as hunts sem nenhuma cópia aberta', () => {
  const g = new Game({ now: 1000, random: () => 0.5 });
  const tipos = new Set(g.mobsDoMundo().map(m => m.area + ':' + m.type));
  for (const chave of ['inicial:passaro', 'norte:neva', 'norte:freezaTerceira', 'vegeta-lava:oozaruDourado', 'terra-floresta:tenshinhanBoss']) assert.ok(tipos.has(chave), chave);
  assert.equal(g.mobs.size, [...g.mobs.values()].filter(m => !m.instancia).length, 'nada foi instanciado');
});

test('separar mobs só compara mobs da mesma cópia: muitos jogadores na mesma hunt não travam o tick', () => {
  const g = new Game({ now: 1000, random: () => 0.5 });
  for (let i = 0; i < 40; i++) { const j = g.addPlayer('j' + i, 'Goku', { level: 20 }); j.connected = true; g.levar(j, lugar('inicial')); }
  assert.equal([...g.mobs.values()].filter(m => m.area === 'inicial').length, 40 * 20);
  const t0 = performance.now(); for (let i = 0; i < 5; i++) g.tick(.05);
  const porTick = (performance.now() - t0) / 5;
  assert.ok(porTick < 250, 'tick com 40 cópias: ' + porTick.toFixed(1) + ' ms');
});
