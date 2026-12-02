import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { CELL_PERFEITO } from '../public/shared/sistemas/saga-cell.mjs';
import { KAME, ESTAGIOS_KAME, IMPACTO_KAME, estagioKame } from '../public/shared/tecnicas/kamehameha.mjs';
import { ALTURA_CELL, KAME_CELL, MAOS_CELL, indiceDirecao, maoDoCell, efeitoCargaCell, efeitoFeixeCell, registrarFeixeCell, feixesCell } from '../public/render/vfx/kamehameha-cell.mjs';

// Pedro, 01/12/2026: o Kamehameha do Cell usa a mesma folha e a mesma animação do Kamehameha do Goku, sem arte nova.

test('Kamehameha do Cell usa a folha do Goku (maior estágio), escalada pelo corpo do Cell', async () => {
  assert.equal(KAME_CELL.nivel, ESTAGIOS_KAME.at(-1).nivel);
  assert.ok(Math.abs(KAME_CELL.escalaCorpo - 92 / 70) < 1e-9);
  const original = globalThis.Image; globalThis.Image = class { complete = false; naturalWidth = 0; };
  try {
    const { LUTADORES } = await import('../public/art/lutadores.mjs');
    assert.equal(ALTURA_CELL, LUTADORES.cellPerfeito.altura, 'mesma altura do Cell desenhado no jogo');
  } finally { globalThis.Image = original; }
  assert.ok(Math.abs(KAME_CELL.duracaoFeixe - 12 * KAME.quadro) < 1e-9);
});

test('o raio nasce na energia das mãos do Cell nas 8 direções', () => {
  assert.equal(MAOS_CELL.length, 8);
  const nomes = ['leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste', 'norte', 'nordeste'];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, d = { x: Math.cos(a), y: Math.sin(a) };
    assert.equal(indiceDirecao(d), i, nomes[i]);
    const mao = maoDoCell({ x: 0, y: 0 }, d);
    // Desenhada KAME_CELL.alturaMao acima do ponto devolvido, a origem cai na energia medida na folha.
    assert.deepEqual([Math.round(mao.x), Math.round(mao.y - KAME_CELL.alturaMao)], MAOS_CELL[i], nomes[i]);
  }
  // Leste e oeste espelhados; energia sempre acima dos pés.
  assert.ok(MAOS_CELL[0][0] > 0 && MAOS_CELL[4][0] < 0 && MAOS_CELL.every(([, y]) => y < 0));
});

test('carga no aviso segura os 4 quadros de carga; o raio vai até o alvo e explode no contato', () => {
  const carga = efeitoCargaCell({ x: 0, y: 0 }, { dx: 1, dy: 0, started: 10 }, 12);
  assert.ok(carga.tempo < 10 + KAME.primeiroFeixe * KAME.quadro, 'não passa para o raio antes de soltar');
  registrarFeixeCell({ id: 's1', owner: 'cell', alvoId: 'p', emissor: { x: 0, y: 0 }, started: 20, chegaEm: 20.4 });
  const [f] = feixesCell(20.1);
  const voando = efeitoFeixeCell(f, { x: 400, y: 0 }, 20.1);
  assert.equal(voando.nivel, KAME_CELL.nivel);
  const mao = maoDoCell({ x: 0, y: 0 }, { x: 1, y: 0 });
  const ateOAlvo = Math.hypot(400 - mao.x, 0 - mao.y) - KAME_CELL.corpoAlvo;
  assert.ok(Math.abs(voando.alcanceAlvo - ateOAlvo) < 1e-9, 'alcance até o corpo do alvo, não o fixo do estágio');
  assert.equal(voando.impacto, undefined);
  const contato = efeitoFeixeCell(f, { x: 400, y: 0 }, 20.45);
  assert.equal(contato.impacto.started, 20.4);
  const d = contato.direction, borda = { x: 400 - d.x * KAME_CELL.corpoAlvo, y: 0 - d.y * KAME_CELL.corpoAlvo };
  assert.ok(Math.abs(contato.impacto.contatoX - borda.x) < 1e-9 && Math.abs(contato.impacto.contatoY - borda.y) < 1e-9, 'explode na borda do corpo do alvo');
  // Guardado até o raio acabar e a explosão de contato terminar, mesmo depois que o projétil do servidor some.
  const fimExplosao = 20.4 + IMPACTO_KAME.quadros * IMPACTO_KAME.quadro;
  assert.equal(feixesCell(fimExplosao - .01).length, 1);
  assert.ok(efeitoFeixeCell(f, { x: 400, y: 0 }, fimExplosao - .01).impacto, 'explosão ainda na tela');
  assert.equal(feixesCell(fimExplosao + .1).length, 0);
  assert.ok(estagioKame(KAME_CELL.nivel).alcance > 0);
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
