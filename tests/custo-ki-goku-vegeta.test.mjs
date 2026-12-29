import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { custoKame } from '../public/shared/tecnicas/kamehameha.mjs';
import { kiPermiteCombo } from '../public/shared/tecnicas/combo-auto-hunt.mjs';
import { tecnicaPorId } from '../public/shared/tecnicas/barra-tecnicas.mjs';
import { detalhesHabilidade } from '../public/render/hud/detalhes-habilidades.mjs';
import { dadosTecnica } from '../public/render/hud/barra-tecnicas-hud.mjs';

// Custo de Ki do Goku e do Vegeta (pedido de 29/12/2026). Valores PROVISÓRIOS.
function cena(vocacao, level, forma = 'base') {
  const g = new Game({ now: 1000, populate: false });
  const p = g.addPlayer('p', 'P', { level, vocacao }); p.connected = true;
  g.levar(p, lugar('inicial')); p.x += 300; p.seguroAte = 0; p.forma = forma; p.ki = p.stats.ki;
  const m = g.addMob('melee', p.x + 60, p.y, p.area); m.hp = m.maxHp = 1e9; p.targetId = m.id;
  g.updateMob = () => {};
  return { g, p, m };
}

test('Kamehameha custa 15 até o nível 99 e 40 do 100 em diante, no jogo, no combo e nas fichas', () => {
  for (const [level, custo] of [[80, 15], [99, 15], [100, 40], [850, 40]]) {
    const { g, p } = cena('goku', level), antes = p.ki;
    assert.equal(custoKame(level), custo);
    assert.ok(g.cast(p, 'kame').ok); assert.equal(antes - p.ki, custo, 'nível ' + level);
    p.comboAutoHunt = { ordem: [], reserva: 0 };
    p.ki = custo; assert.ok(kiPermiteCombo(p, 'kame')); p.ki = custo - 1; assert.ok(!kiPermiteCombo(p, 'kame'));
    assert.equal(Object.fromEntries(detalhesHabilidade('kame', { level, vocacao: 'goku', forma: 'base', ki: 500 }).linhas).Custo, custo + ' Ki');
    assert.equal(dadosTecnica(tecnicaPorId('skill:kame'), { level }).custo, custo + ' Ki');
  }
});

test('Big Bang Attack custa 50 e Final Flash 80', () => {
  for (const [id, custo] of [['bigBangAttack', 50], ['finalFlash', 80]]) {
    assert.equal(CONFIG.skillCosts[id], custo);
    const { g, p } = cena('vegeta', 250, 'majin'), antes = p.ki;
    assert.ok(g.cast(p, id).ok, id); assert.equal(antes - p.ki, custo, id);
  }
});

test('o Auto Hunt do Goku solta o Kamehameha com pouco Ki em qualquer nível, como as outras classes', () => {
  for (const level of [80, 99, 100]) {
    const { g, p, m } = cena('goku', level);
    g.alvoMaisProximo = () => m; g.steer = () => true;
    Object.assign(p, { autoHunt: true, autoAttack: false, autoSkills: true, autoHeal: false, autoKi: false });
    p.ki = p.stats.ki * .3;
    for (let i = 0; i < 5; i++) g.updatePlayer(p, .02);
    assert.ok(p.charge?.kame, 'nível ' + level);
  }
});
