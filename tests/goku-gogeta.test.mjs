import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FOLHAS_GOKU_SSJ} from '../public/art/personagens/goku/goku-ssj.mjs';
import {FOLHAS_GOKU_GOGETA} from '../public/art/personagens/goku/goku-gogeta.mjs';
import {DIRECTIONS} from '../public/render/mapa/camera.mjs';
globalThis.Image=class {complete=true;naturalWidth=1024;};
const {drawGoku}=await import('../public/art/personagens/goku/goku.mjs');
const {art}=await import('../public/art/assets.mjs');

// Gogeta (Pedro, 02/12/2026): aparência da transformação Gogeta do Goku com as folhas dele (cabelo preto).
// Parado, andar, soco e rajada próprios; Kamehameha e Genki Dama nas do Super Saiyajin até as folhas chegarem.
test('quatro folhas próprias do Gogeta, grade 5×4, e Kamehameha/Genki nas do Super Saiyajin', async () => {
  for (const estado of ['parado', 'andar', 'soco', 'rajada']) {
    const [f, chave] = FOLHAS_GOKU_GOGETA[estado];
    assert.equal(f.file, '/assets/goku/gogeta/' + estado + '.png');
    assert.equal(chave, 'gokuGogeta' + estado[0].toUpperCase() + estado.slice(1));
    const png = await readFile(new URL('../public' + f.file, import.meta.url));
    assert.equal(f.rows, 5); assert.equal(f.columns, 4);
    assert.equal(png.readUInt32BE(16), f.width); assert.equal(png.readUInt32BE(20), f.height);
  }
  assert.equal(FOLHAS_GOKU_GOGETA.kamehameha, FOLHAS_GOKU_SSJ.kamehameha);
  assert.equal(FOLHAS_GOKU_GOGETA.genki, FOLHAS_GOKU_SSJ.genki);
});

test('na forma Gogeta o drawGoku usa as folhas do Gogeta nas oito direções', () => {
  const casos = [['parado', {}, null], ['andar', { moving: true }, null], ['soco', {}, .6], ['rajada', { rajadaStarted: 9.9 }, null]];
  for (const facing of DIRECTIONS) for (const [estado, dados, soco] of casos) {
    const desenhos = [], c = { save() {}, restore() {}, translate() {}, scale() {}, drawImage(...a) { desenhos.push(a); } };
    assert.ok(drawGoku(c, { forma: 'gogeta', transformed: true, facing, ...dados }, { x: 100, y: 200, travelled: 35 }, 10, soco));
    assert.equal(desenhos[0][0], art[FOLHAS_GOKU_GOGETA[estado][1]], estado + ' ' + facing.label);
  }
  // Vegetto segue nas folhas do Super Saiyajin.
  const desenhos = [], c = { save() {}, restore() {}, translate() {}, scale() {}, drawImage(...a) { desenhos.push(a); } };
  drawGoku(c, { forma: 'vegito', transformed: true, facing: DIRECTIONS[0] }, { x: 0, y: 0 }, 10, null);
  assert.equal(desenhos[0][0], art[FOLHAS_GOKU_SSJ.parado[1]]);
});
