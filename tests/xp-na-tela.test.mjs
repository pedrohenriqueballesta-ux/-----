import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, lugar } from '../public/shared/index.mjs';
import { exportPlayer, statsFor } from '../public/shared/nucleo/characters.mjs';
import { xpForLevel } from '../public/shared/sistemas/progressao.mjs';
import { CONFIG } from '../public/shared/nucleo/config.mjs';

// XP do abate na tela e no chat (pedido do Pedro, 16/12/2026): o servidor manda, só para quem matou, o XP já com bônus.
function cena() {
  const game = new Game({ populate: false, random: () => 0.99 });
  const novo = (id, nivel) => {
    const p = game.addPlayer(id, id.toUpperCase(), { level: nivel }); p.stats = { ...statsFor(nivel), hp: 1e9 }; p.hp = p.stats.hp; p.connected = true;
    game.levar(p, lugar('vegeta-lava')); const c = lugar('vegeta-lava').chegada; p.x = c.x + 900; p.y = c.y; p.seguroAte = 0;
    return p;
  };
  const abater = p => {
    const m = game.addMob('oozaru', p.x + 30, p.y, 'vegeta-lava'); m.attackReady = Infinity;
    const xpAntes = p.xp, nivelAntes = p.level;
    game.hit(p, m, 1e9); assert.ok(m.hp <= 0, 'o mob morreu');
    const ev = game.events.filter(e => e.type === 'xp').at(-1);
    return { ev, ganho: p.level === nivelAntes ? p.xp - xpAntes : null, mob: m };
  };
  return { game, novo, abater };
}

test('o abate manda o XP já com todos os bônus, igual ao que entrou no personagem', () => {
  const { game, novo, abater } = cena();
  const p = novo('p', 300);
  const sem = abater(p);
  assert.ok(sem.ev && sem.ev.amount > 0);
  assert.equal(sem.ev.amount, sem.ganho, 'sem bônus: o número é o XP ganho');
  assert.equal(sem.ev.nome, sem.mob.name);
  assert.equal(sem.ev.playerId, p.id);
  // VIP (+30%) e Prey de XP com 10 estrelas (+40%) ao mesmo tempo.
  p.vipAte = game.agora() + 86400000;
  p.prey.slots[0].ativa = { tipo: 'oozaru', bonus: 'xp', estrelas: 10, restante: 100, lock: false, autoBonus: false };
  const com = abater(p);
  assert.equal(com.ev.amount, com.ganho, 'com bônus: o número é o XP ganho');
  assert.equal(com.ev.amount, sem.ev.amount + Math.floor(sem.ev.amount * 70 / 100), 'VIP + Prey = +70%');
  // Mais a poção de XP de 20% da Store (vale caçando numa hunt): os bônus somam.
  p.bonusPremium.xp = { percentual: 20, segundos: 3600 };
  const tudo = abater(p);
  assert.equal(tudo.ev.amount, tudo.ganho, 'com poção: o número é o XP ganho');
  assert.equal(tudo.ev.amount, sem.ev.amount + Math.floor(sem.ev.amount * 90 / 100), 'VIP + Prey + poção 20% = +90%');
});

test('o XP do abate só vai para quem matou', () => {
  const { game, novo, abater } = cena();
  const p = novo('p', 300), outro = novo('q', 300);
  const { ev } = abater(p);
  assert.ok(game.snapshot(p.id).events.some(e => e.id === ev.id), 'quem matou vê');
  assert.ok(!game.snapshot(outro.id).events.some(e => e.id === ev.id), 'quem está perto não vê');
});

test('God Mode credita XP de abate e sobe do nível de teste 800 sem mexer no save real', () => {
  const { game, novo, abater } = cena();
  const p = novo('p', 300), xpReal = p.xp;
  p.prey.slots[0].ativa = { tipo: 'oozaru', bonus: 'xp', estrelas: 10, restante: 100, lock: false, autoBonus: false };
  assert.ok(game.action(p.id, { type:'godmodeConfig', options:{
    ...p.godmodeOptions, level:800, hpInfinite:false, kiInfinite:false, cooldownNormal:true,
  } }).ok);
  assert.ok(game.action(p.id, { type:'godmode' }).ok);
  p.hp = 500;
  p.ki = 100;
  p.bonusPremium.restoXp = 37;
  const primeiro = abater(p);
  assert.ok(primeiro.ganho > 0);
  assert.equal(primeiro.ev.amount, primeiro.ganho);
  assert.equal(p.bonusPremium.restoXp, 37, 'frações de XP real continuam intactas');
  let nivelRealConfirmado = false;
  game.nivelConfirmado = () => { nivelRealConfirmado = true; };
  const meta = xpForLevel(800);
  p.xp = meta - 1;
  const { ev } = abater(p);
  assert.deepEqual([p.level, p.xp], [801, ev.amount - 1]);
  assert.ok(p.hp < p.stats.hp && p.ki < p.stats.ki);
  assert.equal(game.recarga(p, 12), 12);
  assert.equal(nivelRealConfirmado, false);
  assert.deepEqual([exportPlayer(p).level, exportPlayer(p).xp], [300, xpReal]);
  assert.ok(game.action(p.id, { type:'godmodeConfig', options:{ ...p.godmodeOptions, kiInfinite:true } }).ok);
  assert.deepEqual([p.level, p.xp], [801, ev.amount - 1], 'alterar Ki mantém a progressão de teste');
  assert.ok(game.action(p.id, { type:'godmode' }).ok);
  assert.deepEqual([p.level, p.xp], [300, xpReal]);
});

test('God Mode sobe até 1000 e o nível máximo encerra o XP de combate', () => {
  const { game, novo, abater } = cena();
  const p = novo('p', 300);
  assert.ok(game.action(p.id, { type:'godmodeConfig', options:{ ...p.godmodeOptions, level:999 } }).ok);
  assert.ok(game.action(p.id, { type:'godmode' }).ok);
  p.xp = xpForLevel(999) - 1;
  abater(p);
  assert.deepEqual([p.level, p.xp], [CONFIG.progression.nivelMaximo, 0]);
  const contar = () => game.events.filter(e => e.type === 'xp').length, eventos = contar();
  abater(p);
  assert.equal(contar(), eventos, 'no nível máximo não sobe XP na tela');
});
