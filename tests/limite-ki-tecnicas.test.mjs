import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { HELLZONE, LIGHT_GRENADE, custoGranadaPiccolo } from '../public/shared/tecnicas/granadas-piccolo.mjs';
import { MYSTIC_ATTACK, custoMysticAttack } from '../public/shared/tecnicas/mystic-attack.mjs';
import { CLONES_BOO, SUPERNOVA_BOO, ANGRY_BOO, custoTecnicaBoo } from '../public/shared/tecnicas/majin-boo.mjs';
import { REGENERACAO_NAMEKUSEIJIN, custoRegeneracaoNamekuseijin } from '../public/shared/tecnicas/regeneracao-namekuseijin.mjs';
import { kiPermiteCombo } from '../public/shared/tecnicas/combo-auto-hunt.mjs';
import { detalhesHabilidade } from '../public/render/hud/detalhes-habilidades.mjs';

// Teto fixo do custo de Ki (pedido de 28/12/2026), PROVISÓRIO: vale o menor entre a % do Ki máximo e o teto.
const casos = [
  ['mysticAttack', MYSTIC_ATTACK, ki => custoMysticAttack(ki), .08, 40],
  ['hellzoneGrenade', HELLZONE, ki => custoGranadaPiccolo(HELLZONE, ki), .2, 100],
  ['lightGrenade', LIGHT_GRENADE, ki => custoGranadaPiccolo(LIGHT_GRENADE, ki), .3, 180],
  ['cloneSummoning', CLONES_BOO, ki => custoTecnicaBoo(CLONES_BOO, ki), .25, 150],
  ['supernova', SUPERNOVA_BOO, ki => custoTecnicaBoo(SUPERNOVA_BOO, ki), .2, 120],
  ['angryExplosion', ANGRY_BOO, ki => custoTecnicaBoo(ANGRY_BOO, ki), .3, 180]
];

test('cada técnica cobra o menor entre a % e o teto, e nunca mais que antes', () => {
  for (const [id, t, custo, fracao, teto] of casos) {
    assert.equal(t.id, id);
    assert.equal(custo(100), Math.ceil(100 * Number((fracao * 100).toFixed(0)) / 100), id + ' com pouco Ki segue a %');
    assert.equal(custo(9433), teto, id + ' no nível alto para no teto');
    for (const ki of [100, 303, 743, 1183, 4483, 11083]) assert.ok(custo(ki) <= Math.ceil(ki * fracao + 1e-9), id + ' ' + ki);
  }
  assert.equal(custoMysticAttack(statsFor(20, 'piccolo').ki), 25, 'no nível em que libera, o Mystic Attack custa o mesmo de antes');
});

test('a Regeneração Namekuseijin segue em % do Ki máximo, sem teto', () => {
  assert.equal(custoRegeneracaoNamekuseijin(9433), Math.ceil(9433 * REGENERACAO_NAMEKUSEIJIN.ki));
});

function cena(vocacao) {
  const g = new Game({ now: 1000, populate: false });
  const p = g.addPlayer('p', 'P', { level: 850, vocacao }); p.connected = true;
  g.levar(p, lugar('inicial')); p.x += 300; p.seguroAte = 0; p.ki = p.stats.ki;
  const m = g.addMob('melee', p.x + 60, p.y, p.area); m.hp = m.maxHp = 1e9; p.targetId = m.id;
  g.updateMob = () => {};
  return { g, p };
}

test('no jogo, o Ki descontado no nível 850 é o teto', () => {
  for (const [id, , , , teto] of casos) {
    const { g, p } = cena(['mysticAttack', 'hellzoneGrenade', 'lightGrenade'].includes(id) ? 'piccolo' : 'boo');
    const antes = p.ki; assert.ok(g.cast(p, id).ok, id);
    // As técnicas do Boo cobram ao concluir a conjuração. Sem regeneração (tempo parado), a diferença é só o custo.
    for (let i = 0; i < 40 && p.ki === antes; i++) { g.time += .05; g.updatePlayer(p, 0); }
    assert.equal(antes - p.ki, teto, id);
  }
});

test('o combo do Auto Hunt e a ficha usam o mesmo teto', () => {
  const { p } = cena('piccolo'); p.comboAutoHunt = { ordem: [], reserva: 0 };
  p.ki = 180; assert.ok(kiPermiteCombo(p, 'lightGrenade')); p.ki = 179; assert.ok(!kiPermiteCombo(p, 'lightGrenade'));
  for (const [id, , , fracao, teto] of casos) {
    const vocacao = ['mysticAttack', 'hellzoneGrenade', 'lightGrenade'].includes(id) ? 'piccolo' : 'boo';
    const linhas = Object.fromEntries(detalhesHabilidade('skill:' + id, { level: 850, vocacao, forma: 'base', ki: 9000, stats: statsFor(850, vocacao) }).linhas);
    assert.equal(linhas.Custo, Math.round(fracao * 100) + '% do Ki máximo, até ' + teto + ' de Ki', id);
  }
});
