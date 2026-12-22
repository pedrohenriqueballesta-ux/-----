import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, lugar } from '../public/shared/index.mjs';

// Relato de 22/12/2026: Oozaru empurrando a borda e até virado para trás, sem chegar ao jogador. A rota era feita
// para um corpo de raio 24, e o Oozaru (pés a 56 px do centro) não passava nas frestas por onde ela ia.
const perseguir = (jogador, mob, tipo = 'oozaru', area = 'vegeta-lava') => {
  const g = new Game({ now: 1000, populate: false, random: () => .5 });
  const p = g.addPlayer('p', 'Teste'); p.connected = true;
  g.levar(p, lugar(area)); Object.assign(p, jogador, { seguroAte: 0 });
  const m = g.addMob(tipo, mob.x, mob.y, area); Object.assign(m, { homeX: mob.x, homeY: mob.y, attack: 0, perseguicao: 5000 });
  g.somarAmeaca(m, p, 50);
  for (let t = 0; t < 30; t += .05) { p.hp = p.stats.hp; p.inputAt = g.time; Object.assign(p, jogador); g.tick(.05); if (g.distanciaAoCorpo(p, m) < 75) return t; }
  return null;
};

test('Oozaru contorna a fresta estreita e chega ao jogador nos Campos de Lava', () => {
  assert.notEqual(perseguir({ x: 7688, y: 2400 }, { x: 7160, y: 2538 }), null);
});

test('Oozaru diante de um bolsão onde não cabe vai ao ponto alcançável mais perto', () => {
  assert.notEqual(perseguir({ x: 5241, y: 2855 }, { x: 5492, y: 3062 }), null);
});

test('mobs grandes (Oozarus, Broly, Tiranossauro, chefes) nascem onde o corpo cabe e ligados à chegada', async () => {
  const { spawnPoints, mobStats } = await import('../public/shared/nucleo/enemies.mjs');
  const { pesLivres, pontoAlcancavelDesde } = await import('../public/shared/mundo/passagem.mjs');
  const { areaPorId } = await import('../public/shared/nucleo/config.mjs');
  for (const semente of [1, 7, 99]) {
    let s = semente; const random = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (const m of spawnPoints(random)) {
      if (!['vegeta-lava', 'vegeta-cratera', 'terra-montanhas'].includes(m.area)) continue;
      const corpo = mobStats(m.type, m.area).corpo || 0; if (corpo < 20) continue;
      const z = areaPorId(m.area), folga = Math.round((22 + corpo) / 0.6);
      assert.ok(pesLivres(z.planet, m.x, m.y, folga, m.area) && pontoAlcancavelDesde(z.planet, z.chegada, m, m.area, 49, folga), `${m.type} em ${m.area} (${Math.round(m.x)}, ${Math.round(m.y)})`);
    }
  }
});
