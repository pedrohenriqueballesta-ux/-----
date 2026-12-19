import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { CELL_PERFEITO } from '../public/shared/sistemas/saga-cell.mjs';
import { KAME } from '../public/shared/tecnicas/kamehameha.mjs';
import { GALICK } from '../public/shared/tecnicas/galick-gun.mjs';
import { ALTURA_CELL, KAME_CELL, MAOS_CELL, indiceDirecao, maoDoCell, efeitoCargaCell, efeitoFeixeCell, registrarFeixeCell, feixesCell, fimDoFeixeCell } from '../public/render/vfx/kamehameha-cell.mjs';

// Pedro, 18/12/2026: o Kamehameha do Cell usa a arte do Galick Gun do Vegeta (carga, raio e impacto).

test('Kamehameha do Cell usa a maior versão da folha do Galick', async () => {
  assert.equal(KAME_CELL.versao, 5);
  const original = globalThis.Image; globalThis.Image = class { complete = false; naturalWidth = 0; };
  try {
    const { LUTADORES } = await import('../public/art/lutadores.mjs');
    assert.equal(ALTURA_CELL, LUTADORES.cellPerfeito.altura, 'mesma altura do Cell desenhado no jogo');
  } finally { globalThis.Image = original; }
});

test('o raio nasce na energia das mãos do Cell nas 8 direções', () => {
  assert.equal(MAOS_CELL.length, 8);
  const nomes = ['leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste', 'norte', 'nordeste'];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, d = { x: Math.cos(a), y: Math.sin(a) };
    assert.equal(indiceDirecao(d), i, nomes[i]);
    const mao = maoDoCell({ x: 0, y: 0 }, d);
    // desenharGalick sobe GALICK.alturaMao a partir do ponto devolvido: a origem cai na energia medida na folha.
    assert.deepEqual([Math.round(mao.x), Math.round(mao.y - GALICK.alturaMao)], MAOS_CELL[i], nomes[i]);
  }
  // Leste e oeste espelhados; energia sempre acima dos pés.
  assert.ok(MAOS_CELL[0][0] > 0 && MAOS_CELL[4][0] < 0 && MAOS_CELL.every(([, y]) => y < 0));
});

test('carga do Galick no aviso; o raio cresce até o alvo e o impacto do Galick sai no contato', () => {
  const carga = efeitoCargaCell({ x: 0, y: 0 }, { dx: 1, dy: 0, started: 10 });
  assert.equal(carga.carga, true); assert.equal(carga.started, 10); assert.equal(carga.versao, 5);
  registrarFeixeCell({ id: 's1', owner: 'cell', alvoId: 'p', emissor: { x: 0, y: 0 }, started: 20, chegaEm: 20.4 });
  const [f] = feixesCell(20.1);
  const voando = efeitoFeixeCell(f, { x: 400, y: 0 }, 20.1);
  assert.deepEqual(voando.mao, maoDoCell({ x: 0, y: 0 }, { x: 1, y: 0 }));
  assert.deepEqual(voando.pesAlvo, { x: 400, y: 0 });
  assert.equal(voando.efeito.started, 20); assert.ok(Math.abs(voando.efeito.tempoVoo - .4) < 1e-9);
  assert.equal(voando.efeito.impacto, undefined);
  const contato = efeitoFeixeCell(f, { x: 400, y: 0 }, 20.45);
  assert.equal(contato.efeito.impacto.started, 20.4);
  assert.deepEqual(contato.efeito.impacto.pesAlvo, { x: 400, y: 0 });
  // Guardado até o impacto do Galick terminar, mesmo depois que o projétil do servidor some.
  const fim = 20.4 + GALICK.impactoQuadros * GALICK.impactoQuadro;
  assert.ok(Math.abs(fimDoFeixeCell(f) - fim) < 1e-9);
  assert.equal(feixesCell(fim - .01).length, 1);
  assert.equal(feixesCell(fim + .1).length, 0);
});

test('servidor: o golpe continua TARGET e chega quando o raio fica do tamanho máximo', () => {
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Goku', { level: 300 }); p.connected = true;
  g.levar(p, lugar('terra-deserto'));
  const c = g.addMob('cellPerfeito', p.x + 400, p.y + 300, 'terra-deserto'); c.attackReady = 0;
  p.x = c.x + 300; p.y = c.y; p.seguroAte = 0;
  g.updateMob(c, .05);
  assert.equal(c.strike.kind, 'kameCell');
  assert.ok(Math.abs(c.strike.until - c.telegraph.until - CELL_PERFEITO.kamePose) < 1e-9, 'pose segura enquanto o raio dura');
  g.time = c.telegraph.until + .01; g.updateMob(c, .05);
  const kame = g.projectiles.find(s => s.visual === 'kameCell' && s.owner === c.id);
  assert.deepEqual(kame.emissor, { x: c.x, y: c.y });
  assert.ok(Math.abs(kame.chegaEm - kame.started - CELL_PERFEITO.kameTempoVoo) < 1e-6, 'chega em 0,4 s');
  assert.equal(CELL_PERFEITO.kameTempoVoo, (9 - KAME.primeiroFeixe) * KAME.quadro);
});
