import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar, naZonaSegura } from '../public/shared/nucleo/config.mjs';
import { bagWeight } from '../public/shared/nucleo/characters.mjs';

// Bug do Discord (01/12/2026): com cap sobrando, o drop de um mob morto de longe (Kamehameha) ficava no chão.
// O loot só entrava na mochila se o jogador passasse a menos de CONFIG.pickupRadius, e o Auto Hunt não vai buscá-lo.
// Regra: o drop vai direto para a mochila de quem matou; só cai no chão quando não cabe (peso ou espaço da grade).
function cena() {
  const game = new Game({ populate: false, random: () => 0 });
  const p = game.addPlayer('a');
  game.levar(p, lugar('terra-montanhas'));
  // Fora da zona segura da chegada, no meio do vale (pontos de nascimento dos dinossauros).
  p.x = 28960; p.y = 2236; p.seguroAte = 0;
  assert.equal(naZonaSegura(p), false);
  return { game, p };
}
const matarDeLonge = (game, p) => {
  const mob = game.addMob('tiranossauro', p.x + 450, p.y, p.area);
  assert.ok(Math.hypot(mob.x - p.x, mob.y - p.y) > CONFIG.pickupRadius);
  assert.ok(game.hit(p, mob, 1e7));
  return mob;
};

test('cap livre: drop de mob morto de longe vai direto para a mochila', () => {
  const { game, p } = cena();
  assert.ok(450 > CONFIG.pickupRadius);
  matarDeLonge(game, p);
  assert.equal(p.inventory['carne-dinossauro'], 1);
  assert.equal(game.loot.length, 0);
  assert.ok(game.events.some(e => e.type === 'pickup' && e.playerId === p.id && e.item === 'carne-dinossauro'));
});

test('cap cheio: o drop cai no chão, avisa e é recolhido ao passar perto quando liberar peso', () => {
  const { game, p } = cena();
  // Enche o peso até sobrar menos que uma carne (0,4 kg), sem ocupar a grade.
  const livre = p.stats.capacity - bagWeight(p.inventory);
  p.inventory.minerio = (p.inventory.minerio || 0) + Math.floor((livre - 0.1) / CONFIG.itemWeights.minerio);
  assert.ok(p.stats.capacity - bagWeight(p.inventory) < CONFIG.itemWeights['carne-dinossauro']);
  matarDeLonge(game, p);
  assert.equal(p.inventory['carne-dinossauro'] ?? 0, 0);
  const noChao = game.loot.find(l => l.item === 'carne-dinossauro');
  assert.ok(noChao && noChao.owner === p.id);
  assert.ok(game.events.some(e => e.type === 'message' && /Mochila cheia/.test(e.text)));
  // Libera peso e passa por cima: recolhe como antes.
  p.inventory.minerio = 0;
  p.x = noChao.x; p.y = noChao.y;
  game.updatePlayer(p, 0);
  assert.equal(p.inventory['carne-dinossauro'], 1);
  assert.ok(noChao.taken);
});

test('grade cheia com cap livre: item novo cai no chão; item que já tem pilha empilha na mochila', () => {
  const { game, p } = cena();
  // Ocupa os 30 espaços com itens leves e diferentes, deixando peso de sobra.
  const leves = Object.keys(CONFIG.itemWeights).filter(id => id !== 'carne-dinossauro' && id !== 'cristal-azul' && id !== 'seed15')
    .sort((a, b) => CONFIG.itemWeights[a] - CONFIG.itemWeights[b]);
  for (const id of Object.keys(p.inventory)) p.inventory[id] = 0;
  p.slots = [];
  for (const id of leves.slice(0, CONFIG.mochilaSlots)) p.inventory[id] = 1;
  assert.ok(bagWeight(p.inventory) + 1 < p.stats.capacity);
  matarDeLonge(game, p);
  assert.equal(p.inventory['carne-dinossauro'] ?? 0, 0);
  assert.ok(game.loot.some(l => l.item === 'carne-dinossauro'));

  // Com uma pilha de carne já na mochila, a próxima empilha e não cai.
  const outro = cena();
  for (const id of Object.keys(outro.p.inventory)) outro.p.inventory[id] = 0;
  outro.p.slots = [];
  outro.p.inventory['carne-dinossauro'] = 1;
  for (const id of leves.slice(0, CONFIG.mochilaSlots - 1)) outro.p.inventory[id] = 1;
  matarDeLonge(outro.game, outro.p);
  assert.equal(outro.p.inventory['carne-dinossauro'], 2);
  assert.equal(outro.game.loot.some(l => l.item === 'carne-dinossauro'), false);
});
