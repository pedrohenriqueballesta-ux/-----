import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FOLHAS_GOKU_VEGETTO} from '../public/art/personagens/goku/goku-vegetto.mjs';
import {DIRECTIONS} from '../public/render/mapa/camera.mjs';
globalThis.Image=class {complete=true;naturalWidth=1024;};
const {drawGoku}=await import('../public/art/personagens/goku/goku.mjs');
const {art}=await import('../public/art/assets.mjs');

// Vegetto (Pedro, 03/12/2026): aparência da transformação Vegetto do Goku com as folhas dele (cabelo preto).
const ESTADOS = ['parado', 'andar', 'soco', 'rajada', 'kamehameha', 'genki'];
test('seis folhas próprias do Vegetto, grade 5×4', async () => {
  for (const estado of ESTADOS) {
    const [f, chave] = FOLHAS_GOKU_VEGETTO[estado];
    assert.equal(f.file, '/assets/goku/vegetto/' + estado + '.png');
    assert.equal(chave, 'gokuVegetto' + estado[0].toUpperCase() + estado.slice(1));
    const png = await readFile(new URL('../public' + f.file, import.meta.url));
    assert.equal(f.rows, 5); assert.equal(f.columns, 4);
    assert.equal(png.readUInt32BE(16), f.width); assert.equal(png.readUInt32BE(20), f.height);
  }
});

test('na forma Vegetto o drawGoku usa as folhas do Vegetto nas oito direções', () => {
  const casos = [['parado', {}, null], ['andar', { moving: true }, null], ['soco', {}, .6], ['rajada', { rajadaStarted: 9.9 }, null],
    ['kamehameha', { charge: { until: 10.4 } }, null], ['kamehameha', { kameStarted: 9.9 }, null],
    ['genki', { genkiCarga: { started: 9.5 } }, null]];
  for (const facing of DIRECTIONS) for (const [estado, dados, soco] of casos) {
    const desenhos = [], c = { save() {}, restore() {}, translate() {}, scale() {}, drawImage(...a) { desenhos.push(a); } };
    assert.ok(drawGoku(c, { forma: 'vegito', transformed: true, facing, ...dados }, { x: 100, y: 200, travelled: 35 }, 10, soco));
    assert.equal(desenhos[0][0], art[FOLHAS_GOKU_VEGETTO[estado][1]], estado + ' ' + facing.label);
  }
});
