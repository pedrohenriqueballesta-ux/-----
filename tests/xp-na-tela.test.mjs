import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, lugar } from '../public/shared/index.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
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

test('God Mode mostra o XP com bônus sem creditar; nível máximo não mostra', () => {
  const { game, novo, abater } = cena();
  const p = novo('p', 300);
  p.prey.slots[0].ativa = { tipo: 'oozaru', bonus: 'xp', estrelas: 10, restante: 100, lock: false, autoBonus: false };
  const base = abater(p).ev.amount;
  p.godmode = true;
  const xpAntes = p.xp, { ev } = abater(p);
  assert.equal(ev.amount, base, 'mesmo número, com o bônus da Prey');
  assert.equal(p.xp, xpAntes, 'não credita');
  p.godmode = false; p.level = CONFIG.progression.nivelMaximo;
  const contar = () => game.events.filter(e => e.type === 'xp').length, eventos = contar();
  abater(p);
  assert.equal(contar(), eventos, 'no nível máximo não sobe XP na tela');
});
