import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { curaComidaComum, efeitoComida } from '../public/shared/tecnicas/consumiveis-hotkeys.mjs';
import { CONSUMIVEIS_LOOT } from '../public/shared/tecnicas/consumiveis-loot.mjs';

// Teto da cura da comida comum (pedido de 29/12/2026). O valor 10 é PROVISÓRIO.
const CLASSES = ['goku', 'vegeta', 'piccolo', 'boo'];

test('a comida comum cresce com o nível só até 10 de vida por segundo, em todas as classes', () => {
  assert.equal(CONFIG.foodHealMaximo, 10);
  for (const vocacao of CLASSES) {
    for (const nivel of [1, 10, 25, 40]) {
      const stats = statsFor(nivel, vocacao);
      assert.equal(curaComidaComum(stats), 2 * stats.healing, vocacao + ' ' + nivel);
      assert.ok(curaComidaComum(stats) < 10);
    }
    for (const nivel of [55, 120, 340, 850]) assert.equal(curaComidaComum(statsFor(nivel, vocacao)), 10, vocacao + ' ' + nivel);
  }
});

test('no jogo, um segundo de comida comum no nível 340 cura 10 de vida', () => {
  const g = new Game({ now: 1000, populate: false });
  const p = g.addPlayer('p', 'P', { level: 340, vocacao: 'goku', inventory: { food: 1 } }); p.connected = true;
  g.levar(p, lugar('inicial')); p.autoHeal = false;
  p.hp = 1000; p.foodId = 'food'; p.foodUntil = g.time + 100;
  delete p.stats.hpEquipamento;
  for (let i = 0; i < 10; i++) g.tick(.1);
  assert.ok(Math.abs(p.hp - 1010) < 1e-6, 'vida ' + p.hp);
});

test('as carnes e a Fruta de Namek não mudam com o teto', () => {
  const stats = statsFor(850, 'goku');
  for (const id of ['carne-porunga', 'carne-dinossauro', 'carne-oozaru', 'fruta-namek'])
    assert.equal(efeitoComida({ foodId: id, stats }), CONSUMIVEIS_LOOT[id]);
});
