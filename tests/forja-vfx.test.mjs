import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FORJA_VFX, quadroForja, usaVfxForja } from '../public/render/vfx/forja.mjs';

test('folhas RGBA encaixam nos 20 quadros sem repetir a animação', () => {
  for (const nome of ['fatal', 'esquiva']) {
    const png = readFileSync(new URL('../public/assets/vfx/forja/' + nome + '.png', import.meta.url));
    assert.equal(png.readUInt32BE(16), FORJA_VFX.largura * FORJA_VFX.colunas);
    assert.equal(png.readUInt32BE(20), FORJA_VFX.altura * 2);
    assert.equal(png[25], 6);
  }
  for (let quadro = 0; quadro < 20; quadro++) {
    assert.equal(quadroForja(quadro * .05), quadro);
    assert.equal(quadroForja(quadro * .05 + .049), quadro);
  }
  assert.equal(quadroForja(-.01), -1);
  assert.equal(quadroForja(1), -1);
  assert.equal(quadroForja(2), -1);
});

test('só os eventos de Fatal e Esquiva da Forja usam as folhas', () => {
  assert.equal(usaVfxForja({ type:'forja', efeito:'arma' }), true);
  assert.equal(usaVfxForja({ type:'forja', efeito:'peito' }), true);
  assert.equal(usaVfxForja({ type:'forja', efeito:'cabeca' }), false);
  assert.equal(usaVfxForja({ type:'damage', fatal:true }), false);
});
