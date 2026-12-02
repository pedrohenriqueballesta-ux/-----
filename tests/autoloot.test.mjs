import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar, naZonaSegura } from '../public/shared/nucleo/config.mjs';
import { LIMITE_LOOT_IGNORADO } from '../public/shared/nucleo/characters.mjs';
import { resumo } from '../public/shared/sistemas/hunt-analyzer.mjs';

// Autoloot (Pedro, 02/12/2026): o jogador marca itens para não recolher; o drop deles some sem aviso.
function cena() {
  const game = new Game({ populate: false, random: () => 0 });
  const p = game.addPlayer('a', 'Goku', { level: 50 });
  game.levar(p, lugar('terra-montanhas'));
  p.x = 28960; p.y = 2236; p.seguroAte = 0; p.autoHunt = true;
  assert.equal(naZonaSegura(p), false);
  return { game, p };
}
const matar = (game, p) => { const m = game.addMob('tiranossauro', p.x + 200, p.y, p.area); assert.ok(game.hit(p, m, 1e7)); };

test('item marcado não é recolhido, some sem aviso e não conta no Loot Tracker; os outros seguem normais', () => {
  const { game, p } = cena();
  assert.deepEqual(p.lootIgnorado, []);
  assert.equal(game.action(p.id, { type: 'autoloot', item: 'carne-dinossauro' }).ok, true);
  assert.deepEqual(game.snapshot(p.id).self.lootIgnorado, ['carne-dinossauro']);
  matar(game, p);
  assert.equal(p.inventory['carne-dinossauro'] ?? 0, 0);
  assert.equal(game.loot.length, 0);
  assert.equal(game.events.some(e => e.type === 'message' && /Mochila cheia/.test(e.text)), false, 'sem aviso de item perdido');
  assert.equal(resumo(p).drops.some(d => d.id === 'carne-dinossauro'), false);
  assert.equal(p.inventory['cristal-azul'], 1, 'outro drop do mesmo abate continua entrando');
});

test('voltar a recolher, repetir a marcação e itens inválidos', () => {
  const { game, p } = cena();
  game.action(p.id, { type: 'autoloot', item: 'carne-dinossauro' });
  game.action(p.id, { type: 'autoloot', item: 'carne-dinossauro' });
  assert.deepEqual(p.lootIgnorado, ['carne-dinossauro'], 'sem repetidos');
  assert.equal(game.action(p.id, { type: 'autoloot', item: 'carne-dinossauro', recolher: true }).ok, true);
  assert.deepEqual(p.lootIgnorado, []);
  matar(game, p);
  assert.equal(p.inventory['carne-dinossauro'], 1);
  for (const item of ['nao-existe', '__proto__', 42, null]) assert.equal(game.action(p.id, { type: 'autoloot', item }).ok, false);
  assert.ok(LIMITE_LOOT_IGNORADO >= 100);
});

test('a lista é salva por personagem e volta ao carregar', () => {
  const { game, p } = cena();
  game.action(p.id, { type: 'autoloot', item: 'carne-dinossauro' });
  game.action(p.id, { type: 'autoloot', item: 'armadura-saiyajin' });
  const salvo = game.exportPlayer(p);
  assert.deepEqual(salvo.lootIgnorado, ['carne-dinossauro', 'armadura-saiyajin']);
  const outro = new Game({ populate: false }).addPlayer('b', 'Goku', { ...salvo, lootIgnorado: [...salvo.lootIgnorado, 'nao-existe', 'carne-dinossauro'] });
  assert.deepEqual(outro.lootIgnorado, ['carne-dinossauro', 'armadura-saiyajin']);
  assert.deepEqual(new Game({ populate: false }).addPlayer('c', 'Goku', {}).lootIgnorado, []);
});
