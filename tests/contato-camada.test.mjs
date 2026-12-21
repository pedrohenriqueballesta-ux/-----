import test from 'node:test';
import assert from 'node:assert/strict';
import { motivoBloqueio, podeAndar, celulaDeRotaLivre, celulaDeRota } from '../public/shared/mundo/passagem.mjs';
import { PLANETS, ZONES } from '../public/shared/nucleo/config.mjs';

// Camada de contato (modo dev, 21/12/2026): ela não pode mostrar algo diferente do que o movimento faz.
let semente = 7; const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
for (const planet of ['namek', 'vegeta', 'terra-hunts', 'terra']) test(planet + ': a camada de contato diz "anda" exatamente onde o movimento anda', () => {
  const mundo = PLANETS[planet], areas = [null, ...ZONES.filter(z => z.planet === planet).map(z => z.id)];
  let bloqueios = 0;
  for (let i = 0; i < 4000; i++) {
    const area = areas[i % areas.length], x = sorte() * mundo.w, y = sorte() * mundo.h, motivo = motivoBloqueio(planet, x, y, area);
    assert.equal(motivo === null, podeAndar(planet, x, y, area), JSON.stringify({ area, x, y, motivo }));
    if (motivo) bloqueios++;
  }
  assert.ok(bloqueios > 0, 'o sorteio encontrou bloqueios');
});

test('grade de rota na camada: célula sobre parede não é livre; célula em chão aberto passa com folga', () => {
  const c = celulaDeRota('vegeta');
  // Campos de Lava, a sudeste da chegada (chão aberto, 5800, 2900) e no paredão a oeste (5000, 2700).
  assert.equal(celulaDeRotaLivre('vegeta', 'vegeta-lava', Math.floor(5800 / c.cw), Math.floor(2900 / c.ch)), 'folga');
  assert.equal(celulaDeRotaLivre('vegeta', 'vegeta-lava', Math.floor(5000 / c.cw), Math.floor(2700 / c.ch)), null);
});
