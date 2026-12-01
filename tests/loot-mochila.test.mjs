import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar, naZonaSegura } from '../public/shared/nucleo/config.mjs';
import { bagWeight } from '../public/shared/nucleo/characters.mjs';
import { resumo } from '../public/shared/sistemas/hunt-analyzer.mjs';

// Bug do Discord (01/12/2026): com cap sobrando, o drop de um mob morto de longe (Kamehameha) ficava no chão.
// Regra do Pedro (DECIDIDO, 01/12/2026): o drop vai direto para a mochila de quem matou, a qualquer distância, com as
// chances de sempre. Não existe item no chão: sem peso ou espaço livre na mochila, o item se perde.
function cena() {
  const game = new Game({ populate: false, random: () => 0 });
  const p = game.addPlayer('a');
  game.levar(p, lugar('terra-montanhas'));
  // Fora da zona segura da chegada, no meio do vale (pontos de nascimento dos dinossauros).
  p.x = 28960; p.y = 2236; p.seguroAte = 0; p.autoHunt = true;
  assert.equal(naZonaSegura(p), false);
  return { game, p };
}
const matarDeLonge = (game, p) => {
  const mob = game.addMob('tiranossauro', p.x + 450, p.y, p.area);
  assert.ok(Math.hypot(mob.x - p.x, mob.y - p.y) > CONFIG.pickupRadius);
  assert.ok(game.hit(p, mob, 1e7));
  return mob;
};
const leves = Object.keys(CONFIG.itemWeights).filter(id => !['carne-dinossauro', 'cristal-azul', 'seed15'].includes(id))
  .sort((a, b) => CONFIG.itemWeights[a] - CONFIG.itemWeights[b]);
const esvaziar = p => { for (const id of Object.keys(p.inventory)) p.inventory[id] = 0; p.slots = []; };

test('peso e espaço livres: drop de mob morto de longe vai direto para a mochila e conta no Loot Tracker', () => {
  const { game, p } = cena();
  matarDeLonge(game, p);
  assert.equal(p.inventory['carne-dinossauro'], 1);
  assert.equal(game.loot.length, 0);
  assert.ok(game.events.some(e => e.type === 'pickup' && e.playerId === p.id && e.item === 'carne-dinossauro'));
  assert.equal(resumo(p).drops.find(d => d.id === 'carne-dinossauro')?.quantidade, 1);
});

test('sem peso livre: o item se perde, nada vai para o chão e o jogador é avisado', () => {
  const { game, p } = cena();
  const livre = p.stats.capacity - bagWeight(p.inventory);
  p.inventory.minerio = (p.inventory.minerio || 0) + Math.floor((livre - 0.1) / CONFIG.itemWeights.minerio);
  assert.ok(p.stats.capacity - bagWeight(p.inventory) < CONFIG.itemWeights['carne-dinossauro']);
  matarDeLonge(game, p);
  assert.equal(p.inventory['carne-dinossauro'] ?? 0, 0);
  assert.equal(game.loot.length, 0);
  assert.equal(game.snapshot(p.id).loot.length, 0);
  assert.ok(game.events.some(e => e.type === 'message' && /^Mochila cheia: .*Carne de Dinossauro.* se perder/.test(e.text)));
  assert.equal(resumo(p).drops.some(d => d.id === 'carne-dinossauro'), false);
  // Liberar peso depois não traz o item de volta.
  p.inventory.minerio = 0;
  game.updatePlayer(p, 1);
  assert.equal(p.inventory['carne-dinossauro'] ?? 0, 0);
});

test('sem espaço na grade (com peso livre): item novo se perde; item que já tem pilha empilha', () => {
  const { game, p } = cena();
  esvaziar(p);
  for (const id of leves.slice(0, CONFIG.mochilaSlots)) p.inventory[id] = 1;
  assert.ok(bagWeight(p.inventory) + 1 < p.stats.capacity);
  matarDeLonge(game, p);
  assert.equal(p.inventory['carne-dinossauro'] ?? 0, 0);
  assert.equal(game.loot.length, 0);

  const outro = cena();
  esvaziar(outro.p);
  outro.p.inventory['carne-dinossauro'] = 1;
  for (const id of leves.slice(0, CONFIG.mochilaSlots - 1)) outro.p.inventory[id] = 1;
  matarDeLonge(outro.game, outro.p);
  assert.equal(outro.p.inventory['carne-dinossauro'], 2);
  assert.equal(outro.game.loot.length, 0);
});
