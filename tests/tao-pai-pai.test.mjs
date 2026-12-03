import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import { Game } from '../public/shared/index.mjs';
import { mobStats } from '../public/shared/nucleo/enemies.mjs';
import { TAO_PAI_PAI_PARADO } from '../public/art/personagens/tao-pai-pai/tao-pai-pai-parado.mjs';
import { TAO_PAI_PAI_PASSO } from '../public/art/personagens/tao-pai-pai/tao-pai-pai-andar.mjs';
import { TAO_PAI_PAI_SOCO } from '../public/art/personagens/tao-pai-pai/tao-pai-pai-soco.mjs';
import { TAO_PAI_PAI_KI } from '../public/art/personagens/tao-pai-pai/tao-pai-pai-ki.mjs';

// Tao Pai Pai (Pedro, 03/12/2026): mob comum da Floresta do Sudeste, no lugar do Dodoria, com os números dele.
test('Floresta do Sudeste: Tao Pai Pai no lugar do Dodoria (7 / 5 com o Zarbon); Cânions sem mudança', () => {
  const game = new Game({ now: 1000, random: () => 0.5 });
  const n = (area, t) => [...game.mobs.values()].filter(m => m.area === area && m.type === t).length;
  assert.deepEqual([n('terra-floresta', 'taoPaiPai'), n('terra-floresta', 'zarbon'), n('terra-floresta', 'dodoria')], [7, 5, 0]);
  assert.deepEqual([n('vegeta-canions', 'dodoria'), n('vegeta-canions', 'zarbon'), n('vegeta-canions', 'taoPaiPai')], [6, 4, 0]);
});

test('Tao Pai Pai tem os mesmos números do Dodoria, soca de perto e atira o Dodonpa (amarelo) que persegue', async () => {
  const { SOCA_E_ATIRA } = await import('../public/shared/nucleo/game.mjs');
  const tao = mobStats('taoPaiPai', 'terra-floresta'), dodoria = mobStats('dodoria', 'terra-floresta');
  assert.equal(tao.name, 'Tao Pai Pai');
  for (const k of ['level', 'hp', 'attack', 'defesa', 'xp', 'speed']) assert.equal(tao[k], dodoria[k], k);
  assert.ok(SOCA_E_ATIRA.has('taoPaiPai'));
  assert.equal(tao.projetil.cor, 50);
});

test('quatro folhas do Tao Pai Pai, grade 5×4, no tamanho do PNG', async () => {
  for (const f of [TAO_PAI_PAI_PARADO, TAO_PAI_PAI_PASSO, TAO_PAI_PAI_SOCO, TAO_PAI_PAI_KI]) {
    const png = await readFile(new URL('../public' + f.file, import.meta.url));
    assert.equal(f.rows, 5); assert.equal(f.columns, 4);
    assert.equal(png.readUInt32BE(16), f.width); assert.equal(png.readUInt32BE(20), f.height);
  }
});
