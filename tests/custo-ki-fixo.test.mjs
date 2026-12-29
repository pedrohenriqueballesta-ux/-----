import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { GRANADAS_PICCOLO } from '../public/shared/tecnicas/granadas-piccolo.mjs';
import { MYSTIC_ATTACK } from '../public/shared/tecnicas/mystic-attack.mjs';
import { TECNICAS_BOO } from '../public/shared/tecnicas/majin-boo.mjs';
import { REGENERACAO_NAMEKUSEIJIN } from '../public/shared/tecnicas/regeneracao-namekuseijin.mjs';
import { kiPermiteCombo } from '../public/shared/tecnicas/combo-auto-hunt.mjs';
import { TECNICAS } from '../public/shared/tecnicas/barra-tecnicas.mjs';
import { detalhesHabilidade } from '../public/render/hud/detalhes-habilidades.mjs';

// Todas as técnicas de todas as classes têm custo de Ki fixo (decisão de 29/12/2026). Os valores são PROVISÓRIOS.
const casos = [
  ['mysticAttack', 'piccolo', MYSTIC_ATTACK, 15],
  ['hellzoneGrenade', 'piccolo', GRANADAS_PICCOLO.hellzoneGrenade, 100],
  ['lightGrenade', 'piccolo', GRANADAS_PICCOLO.lightGrenade, 180],
  ['regeneracaoNamekuseijin', 'piccolo', REGENERACAO_NAMEKUSEIJIN, 400],
  ['cloneSummoning', 'boo', TECNICAS_BOO.cloneSummoning, 150],
  ['supernova', 'boo', TECNICAS_BOO.supernova, 120],
  ['angryExplosion', 'boo', TECNICAS_BOO.angryExplosion, 180]
];

function cena(vocacao, level) {
  const g = new Game({ now: 1000, populate: false });
  const p = g.addPlayer('p', 'P', { level, vocacao }); p.connected = true;
  g.levar(p, lugar('inicial')); p.x += 300; p.seguroAte = 0; p.ki = p.stats.ki;
  const m = g.addMob('melee', p.x + 60, p.y, p.area); m.hp = m.maxHp = 1e9; p.targetId = m.id;
  g.updateMob = () => {};
  return { g, p };
}

test('no jogo, o Ki descontado é o mesmo no nível em que a técnica libera e no 950', () => {
  for (const [id, vocacao, tecnica, custo] of casos) {
    assert.equal(tecnica.custo, custo, id);
    for (const level of [tecnica.nivel, 950]) {
      const { g, p } = cena(vocacao, level); if (id === 'regeneracaoNamekuseijin') p.hp = Math.round(p.stats.hp * .3);
      const antes = p.ki; assert.ok(g.cast(p, id).ok, id + ' ' + level);
      // As técnicas do Boo cobram ao concluir a conjuração. Sem regeneração (tempo parado), a diferença é só o custo.
      for (let i = 0; i < 40 && p.ki === antes; i++) { g.time += .05; g.updatePlayer(p, 0); }
      assert.equal(antes - p.ki, custo, id + ' ' + level);
    }
  }
});

test('nenhuma técnica do catálogo cobra % do Ki máximo, e a ficha mostra o valor fixo', () => {
  for (const t of TECNICAS) assert.doesNotMatch(String(t.custo ?? ''), /%/, t.id);
  for (const [id, vocacao, , custo] of casos) {
    assert.equal(TECNICAS.find(t => t.id === 'skill:' + id).custo, custo + ' Ki', id);
    const linhas = Object.fromEntries(detalhesHabilidade('skill:' + id, { level: 950, vocacao, forma: 'base', ki: 9000, stats: statsFor(950, vocacao) }).linhas);
    assert.equal(linhas.Custo, custo + ' Ki', id);
  }
});

test('o combo do Auto Hunt usa o custo fixo', () => {
  for (const [id, vocacao, , custo] of casos.filter(([id]) => id !== 'regeneracaoNamekuseijin')) {
    const { p } = cena(vocacao, 850); p.comboAutoHunt = { ordem: [], reserva: 0 };
    p.ki = custo; assert.ok(kiPermiteCombo(p, id), id); p.ki = custo - 1; assert.ok(!kiPermiteCombo(p, id), id);
  }
});
