import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { createPlayer, exportPlayer } from '../public/shared/nucleo/characters.mjs';
import { SORTEIO_CHEFES, CATEGORIAS_CHEFE, CATEGORIA_DO_CHEFE, sortearChefe, chanceDoChefe, restaurarRelogioCaca } from '../public/shared/sistemas/sorteio-chefes.mjs';
import { CHEFES_TESTE } from '../public/shared/nucleo/enemies.mjs';

// Chefe por tempo por sorteio da hora de caça (Pedro, 10/12/2026).
function cena(area = 'terra-descampado') {
  let sorte = 0.99;
  const g = new Game({ now: 1000, random: () => sorte });
  const p = g.addPlayer('p', 'Goku', { level: 900 }); p.connected = true;
  g.levar(p, lugar(area)); p.seguroAte = 0;
  return { g, p, sortear: v => { sorte = v; } };
}
const chefeDa = (g, p, tipo) => [...g.mobs.values()].find(m => m.instancia === p.id && m.type === tipo);
const fecharHora = (g, p) => { p.ultimoAbate = g.time; p.relogioCaca.segundos = SORTEIO_CHEFES.hora - 0.01; g.tick(0.05); };

test('categorias e chances decididas pelo Pedro', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(CATEGORIAS_CHEFE).map(([k, v]) => [k, v.chance])), { frequente: 0.30, comum: 0.15, incomum: 0.05, raro: 0.015, lendario: 0.003 });
  assert.deepEqual(CATEGORIA_DO_CHEFE, { maquinaPilaf: 'frequente', c20: 'incomum', tenshinhanBoss: 'comum',
    oozaruDourado: 'raro', freezaTerceira: 'lendario', freezaBoss: 'lendario', superC17: 'lendario' });
  const g = new Game({ now: 1000 });
  const porTempo = [...g.chefesPorArea.values()].flat().sort();
  assert.deepEqual(porTempo, Object.keys(CATEGORIA_DO_CHEFE).sort(), 'todo chefe por tempo tem categoria');
  assert.ok(!CHEFES_TESTE.filter(b => b.pessoal && b.type !== 'superC17').some(b => CATEGORIA_DO_CHEFE[b.type]), 'chefes de task (sagas) ficam fora');
});

test('um sorteio dá no máximo um chefe; as faixas de raridade não se sobrepõem', () => {
  const livres = ['maquinaPilaf', 'freezaTerceira'];
  assert.equal(sortearChefe(livres, () => 0.001), 'freezaTerceira');
  assert.equal(sortearChefe(livres, () => 0.0031), 'maquinaPilaf');
  // Máquina do Pilaf é Frequente (30%) desde 16/12/2026: faixa de 0,3% a 30,3% depois do Freeza 3ª.
  assert.equal(sortearChefe(livres, () => 0.302), 'maquinaPilaf');
  assert.equal(sortearChefe(livres, () => 0.304), null);
  assert.equal(sortearChefe(['maquinaPilaf'], () => 0.30), null);
  assert.equal(sortearChefe([], () => 0), null);
  let s = 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, n = 200000, conta = {};
  for (let i = 0; i < n; i++) { const t = sortearChefe(['c20'], r); if (t) conta[t] = (conta[t] || 0) + 1; }
  assert.ok(Math.abs(conta.c20 / n - chanceDoChefe('c20')) < 0.002, 'C20 (Incomum desde 17/12/2026) sai em ~5% das horas');
});

test('o relógio anda só com mob morto nos últimos 10 min, em hunt com chefe por tempo ou na cidade', () => {
  const { g, p } = cena();
  for (let i = 0; i < 20; i++) g.tick(0.05);
  assert.equal(p.relogioCaca.segundos, 0, 'sem ter matado nada, não anda');
  p.ultimoAbate = g.time; for (let i = 0; i < 20; i++) g.tick(0.05);
  assert.ok(Math.abs(p.relogioCaca.segundos - 1) < 1e-6, 'anda na hunt com chefe');
  g.time += SORTEIO_CHEFES.janela; const antes = p.relogioCaca.segundos; g.tick(0.05);
  assert.equal(p.relogioCaca.segundos, antes, 'passaram 10 min do último mob: para');
  g.levar(p, lugar('vila')); p.ultimoAbate = g.time; g.tick(0.05);
  assert.ok(p.relogioCaca.segundos > antes, 'na cidade anda, até os 10 min');
  g.levar(p, lugar('inicial')); p.ultimoAbate = g.time; const naCidade = p.relogioCaca.segundos; g.tick(0.05);
  assert.equal(p.relogioCaca.segundos, naCidade, 'hunt sem chefe por tempo: não anda');
});

test('matar um mob marca o último abate', () => {
  const { g, p } = cena('inicial');
  const m = [...g.mobs.values()].find(m => m.instancia === p.id && !m.raro);
  p.x = m.x; p.y = m.y; assert.equal(g.hit(p, m, 1e9), true); assert.equal(p.ultimoAbate, g.time);
});

test('hora fechada na hunt sorteia ali; sem chefe, não avisa nada', () => {
  const { g, p, sortear } = cena();
  sortear(0.5); fecharHora(g, p);
  assert.equal(chefeDa(g, p, 'maquinaPilaf').hp, 0); assert.equal(p.relogioCaca.pendentes, 0, 'sorteio usado');
  assert.ok(!g.events.some(e => e.type === 'message' && e.playerId === p.id), 'sem aviso quando não sai chefe');
  sortear(0.1); fecharHora(g, p);
  const chefe = chefeDa(g, p, 'maquinaPilaf');
  assert.equal(chefe.hp, chefe.maxHp); assert.ok(p.relogioCaca.vivos.maquinaPilaf.ate - g.time > 24 * 3600 - 1);
  assert.ok(g.events.some(e => e.type === 'message' && e.playerId === p.id && /Pilaf/.test(e.text)), 'avisa o jogador');
  assert.ok(!g.events.some(e => e.type === 'chat'), 'Comum não vai para o Global');
});

test('hora fechada na cidade vira sorteio pendente, resolvido na próxima hunt com chefe livre', () => {
  const { g, p, sortear } = cena();
  g.levar(p, lugar('vila')); sortear(0.1); fecharHora(g, p);
  assert.equal(p.relogioCaca.pendentes, 1);
  g.levar(p, lugar('inicial')); g.tick(0.05); assert.equal(p.relogioCaca.pendentes, 1, 'hunt sem chefe não usa o sorteio');
  g.levar(p, lugar('terra-descampado')); g.tick(0.05);
  assert.equal(p.relogioCaca.pendentes, 0); assert.equal(chefeDa(g, p, 'maquinaPilaf').hp > 0, true);
});

test('chefe vivo não é sorteado de novo: a hora fica pendente; na Cratera de Nail ainda pode sair o Freeza 3ª', () => {
  const { g, p, sortear } = cena();
  sortear(0.1); fecharHora(g, p); assert.ok(chefeDa(g, p, 'maquinaPilaf').hp > 0);
  fecharHora(g, p); assert.equal(p.relogioCaca.pendentes, 1, 'Pilaf vivo: hora guardada');
  g.levar(p, lugar('norte')); sortear(0.001); g.tick(0.05);
  assert.equal(p.relogioCaca.pendentes, 0); assert.ok(chefeDa(g, p, 'freezaTerceira').hp > 0, 'Lendário na Cratera de Nail');
  assert.equal(chefeDa(g, p, 'neva').hp, 0, 'um chefe por sorteio');
  const global = g.events.find(e => e.type === 'chat' && e.canal === 'global');
  assert.ok(global && /Freeza/.test(global.texto) && /Lendário/.test(global.texto), 'Lendário também no Global');
  sortear(0.1); fecharHora(g, p); assert.equal(chefeDa(g, p, 'neva').hp, 0, 'Neva só aparece pela task');
  fecharHora(g, p); assert.equal(p.relogioCaca.pendentes, 2, 'Freeza vivo: guarda as duas horas');
});

test('o chefe sorteado espera até 24 h; depois vai embora', () => {
  const { g, p, sortear } = cena();
  sortear(0.1); fecharHora(g, p); const chefe = chefeDa(g, p, 'maquinaPilaf');
  g.levar(p, lugar('vila')); g.time += 23 * 3600; g.tick(0.05);
  g.levar(p, lugar('terra-descampado')); g.tick(0.05);
  assert.ok(chefeDa(g, p, 'maquinaPilaf').hp > 0, 'ainda espera');
  g.time += 3600; g.tick(0.05);
  assert.equal(chefeDa(g, p, 'maquinaPilaf').hp, 0, 'passou de 24 h'); assert.equal(p.relogioCaca.vivos.maquinaPilaf, undefined);
  assert.ok(chefe);
});

test('matar o chefe sorteado libera o próximo sorteio dele e conta como chefe raro natural', () => {
  const { g, p, sortear } = cena();
  sortear(0.1); fecharHora(g, p); const chefe = chefeDa(g, p, 'maquinaPilaf');
  p.x = chefe.x; p.y = chefe.y; const antes = p.abatesChefesRarosHunt;
  assert.equal(g.hit(p, chefe, 1e12), true);
  assert.equal(p.relogioCaca.vivos.maquinaPilaf, undefined); assert.equal(chefe.deadUntil, Infinity);
  assert.equal(p.abatesChefesRarosHunt, antes + 1);
  fecharHora(g, p); assert.ok(chefe.hp > 0, 'sai de novo no sorteio seguinte');
});

test('o relógio de caça é salvo no personagem e restaurado com validação', () => {
  const { g, p, sortear } = cena();
  sortear(0.1); fecharHora(g, p); p.relogioCaca.segundos = 1234; p.relogioCaca.pendentes = 2;
  const salvo = JSON.parse(JSON.stringify(exportPlayer(p)));
  const volta = createPlayer('x', 'Goku', salvo);
  assert.equal(volta.relogioCaca.segundos, 1234); assert.equal(volta.relogioCaca.pendentes, 2);
  assert.deepEqual(volta.relogioCaca.vivos.maquinaPilaf, p.relogioCaca.vivos.maquinaPilaf);
  assert.deepEqual(restaurarRelogioCaca({ segundos: -5, pendentes: 999, vivos: { cellPerfeito: { area: 'x', ate: 1 }, neva: { area: 'norte', ate: 'a' } } }),
    { segundos: 0, pendentes: SORTEIO_CHEFES.maxPendentes, vivos: {} });
});
