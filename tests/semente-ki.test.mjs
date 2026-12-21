import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, lugar } from '../public/shared/index.mjs';

// Semente dos Deuses: recupera a mesma % de vida e de Ki (pedido do Pedro, 16/12/2026).
function preparar() {
  const game = new Game({ populate: false });
  const p = game.addPlayer('p', 'P', { level: 100 }); p.connected = true;
  game.levar(p, lugar('media'));
  for (const n of [15, 30, 50, 100]) p.inventory['seed' + n] = 5;
  return { game, p };
}

test('cada semente recupera a sua % de vida e de Ki', () => {
  for (const n of [15, 30, 50, 100]) {
    const { game, p } = preparar();
    p.hp = 1; p.ki = 0;
    assert.equal(game.useSeed(p, n).ok, true);
    assert.equal(p.hp, Math.min(p.stats.hp, 1 + p.stats.hp * n / 100));
    assert.equal(p.ki, Math.min(p.stats.ki, p.stats.ki * n / 100));
    assert.equal(p.inventory['seed' + n], 4);
  }
});

test('com a vida cheia, a semente ainda recupera o Ki; com os dois cheios, recusa', () => {
  const { game, p } = preparar();
  p.hp = p.stats.hp; p.ki = 0;
  assert.equal(game.useSeed(p, 30).ok, true);
  assert.equal(p.ki, p.stats.ki * 0.3);
  game.time = p.seedReady;
  p.ki = p.stats.ki;
  assert.equal(game.useSeed(p, 30).ok, false);
  assert.equal(p.inventory.seed30, 4);
});

test('o Ki não passa do máximo', () => {
  const { game, p } = preparar();
  p.hp = 1; p.ki = p.stats.ki - 1;
  game.useSeed(p, 100);
  assert.equal(p.ki, p.stats.ki);
});
