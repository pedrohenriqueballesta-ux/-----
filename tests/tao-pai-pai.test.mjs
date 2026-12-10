import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import { Game } from '../public/shared/index.mjs';
import { mobStats } from '../public/shared/nucleo/enemies.mjs';
import { TAO_PAI_PAI_PARADO } from '../public/art/personagens/tao-pai-pai/tao-pai-pai-parado.mjs';
import { TAO_PAI_PAI_PASSO } from '../public/art/personagens/tao-pai-pai/tao-pai-pai-andar.mjs';
import { TAO_PAI_PAI_SOCO } from '../public/art/personagens/tao-pai-pai/tao-pai-pai-soco.mjs';
import { TAO_PAI_PAI_KI } from '../public/art/personagens/tao-pai-pai/tao-pai-pai-ki.mjs';
import { abrirHunts } from './_instancias.mjs';

// Floresta do Sudeste (Pedro, 04/12/2026): Tao Pai Pai, Chaos e Tenshinhan; o Zarbon sai. Cânions sem mudança.
test('Floresta do Sudeste: Tao Pai Pai, Chaos e Tenshinhan (5 / 4 / 3); Cânions sem mudança', () => {
  const game = abrirHunts(new Game({ now: 1000, random: () => 0.5 }));
  const n = (area, t) => [...game.mobs.values()].filter(m => m.area === area && m.type === t).length;
  assert.deepEqual(['taoPaiPai', 'chaos', 'tenshinhan', 'zarbon', 'dodoria'].map(t => n('terra-floresta', t)), [5, 4, 3, 0, 0]);
  assert.deepEqual([n('vegeta-canions', 'dodoria'), n('vegeta-canions', 'zarbon'), n('vegeta-canions', 'taoPaiPai')], [6, 4, 0]);
});

test('Chaos < Tao Pai Pai < Tenshinhan; os três socam e atiram (Tao com o Dodonpa amarelo)', async () => {
  const { SOCA_E_ATIRA } = await import('../public/shared/nucleo/game.mjs');
  const [c, t, s] = ['chaos', 'taoPaiPai', 'tenshinhan'].map(x => mobStats(x, 'terra-floresta'));
  assert.deepEqual([c.name, t.name, s.name], ['Chaos', 'Tao Pai Pai', 'Tenshinhan']);
  assert.ok(c.hp < t.hp && t.hp < s.hp && c.attack < t.attack && t.attack < s.attack);
  for (const x of ['chaos', 'taoPaiPai', 'tenshinhan']) assert.ok(SOCA_E_ATIRA.has(x), x);
  assert.equal(t.projetil.cor, 50);
});

test('quatro folhas do Tao Pai Pai, grade 5×4, no tamanho do PNG', async () => {
  for (const f of [TAO_PAI_PAI_PARADO, TAO_PAI_PAI_PASSO, TAO_PAI_PAI_SOCO, TAO_PAI_PAI_KI]) {
    const png = await readFile(new URL('../public' + f.file, import.meta.url));
    assert.equal(f.rows, 5); assert.equal(f.columns, 4);
    assert.equal(png.readUInt32BE(16), f.width); assert.equal(png.readUInt32BE(20), f.height);
  }
});
