import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANETAS, conferir } from '../ferramentas/contato/gerar.mjs';
import { lerPng, escreverPng } from '../ferramentas/contato/png.mjs';

// Contato dos mapas (21/12/2026): a fonte é mapas/contato/<planeta>.png; o código *-passagem.mjs é gerado dela.
for (const p of PLANETAS) test(p.id + ': o código do contato bate com a imagem de mapas/contato (rode npm run contato)', async () => {
  assert.deepEqual(await conferir(p), []);
});

test('PNG do contato: o que se escreve se lê igual (cinza e RGB)', () => {
  const cinza = new Uint8Array([0, 255, 255, 0, 128, 7]), rgb = new Uint8Array([255, 0, 0, 0, 255, 0, 0, 0, 255, 9, 9, 9]);
  const a = lerPng(escreverPng(3, 2, 1, cinza)), b = lerPng(escreverPng(2, 2, 3, rgb));
  assert.deepEqual([a.largura, a.altura], [3, 2]);
  assert.deepEqual([...a.rgba].filter((_, i) => i % 4 === 0), [...cinza]);
  assert.deepEqual([...b.rgba].filter((_, i) => i % 4 !== 3), [...rgb]);
});
