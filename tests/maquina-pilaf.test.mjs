import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { mobStats, spawnPoints } from '../public/shared/nucleo/enemies.mjs';
import { dropsEspecificos, NOVOS_ITENS, descricaoItem } from '../public/shared/sistemas/catalogo-itens.mjs';
import { CATEGORIAS_CHEFE, CATEGORIA_DO_CHEFE, chanceDoChefe } from '../public/shared/sistemas/sorteio-chefes.mjs';

// Rebalanceamento da Máquina do Pilaf (pedido de 16/12/2026, valores PROVISÓRIOS).

test('Máquina do Pilaf: HP 8× e ataque 3,5× o Robô do Pilaf, XP 1.280', () => {
  const m = mobStats('maquinaPilaf', 'terra-descampado'), robo = mobStats('roboPilaf', 'terra-descampado');
  assert.equal(m.hp, 11888); assert.equal(m.hp, robo.hp * 8);
  assert.equal(m.attack, 270); assert.equal(m.attack, Math.round(robo.attack * 3.5));
  assert.equal(m.xp, 1280);
  assert.equal(m.defesa, 22, 'defesa continua a da escala automática');
  assert.equal(m.level, 45);
});

test('categoria Frequente (30% por hora de caça) só para a Máquina do Pilaf', () => {
  assert.deepEqual(CATEGORIAS_CHEFE.frequente, { nome: 'Frequente', chance: .30 });
  assert.equal(chanceDoChefe('maquinaPilaf'), .30);
  assert.deepEqual(Object.keys(CATEGORIA_DO_CHEFE).filter(t => CATEGORIA_DO_CHEFE[t] === 'frequente'), ['maquinaPilaf']);
});

test('drops da Máquina do Pilaf: poções de Energia e de Ki, 25% cada, de 3 a 12 unidades', () => {
  const drops = dropsEspecificos('maquinaPilaf');
  assert.deepEqual(drops.find(d => d.item === 'pocao-energia'), { item: 'pocao-energia', nome: 'Poção de Energia', chance: .25, quantidade: [3, 12] });
  assert.deepEqual(drops.find(d => d.item === 'ki'), { item: 'ki', nome: 'Poção de Ki', chance: .25, quantidade: [3, 12] });
  assert.ok(drops.some(d => d.item === 'minerio' && d.chance === 1));
  assert.ok(drops.some(d => d.item === 'cristal-vermelho' && d.chance === .12));
});

test('derrotar a Máquina do Pilaf entrega as poções em quantidade', () => {
  const ponto = spawnPoints(Math.random).find(s => s.type === 'maquinaPilaf');
  const matar = sorteio => {
    const g = new Game({ populate: false, random: () => sorteio }), p = g.addPlayer('mp', 'Teste', { level: 45 });
    p.connected = true; g.levar(p, lugar('terra-descampado'));
    const m = g.addMob('maquinaPilaf', ponto.x, ponto.y, 'terra-descampado');
    assert.equal(m.maxHp, 11888); assert.equal(m.attack, 270);
    p.x = m.x - 40; p.y = m.y; p.seguroAte = 0;
    const antes = { ...p.inventory }; assert.ok(g.hit(p, m, 1e9));
    return item => (p.inventory[item] || 0) - (antes[item] || 0);
  };
  // Sorteio fixo .24 (< 25%): as duas poções saem com 3 + ⌊.24 × 10⌋ = 5 unidades cada.
  let ganho = matar(.24);
  assert.equal(ganho('pocao-energia'), 5); assert.equal(ganho('ki'), 5);
  ganho = matar(.26);
  assert.equal(ganho('pocao-energia'), 0); assert.equal(ganho('ki'), 0);
});

test('Faixa de Treino passa a ter defesa 3', () => {
  const faixa = NOVOS_ITENS['faixa-treino'];
  assert.equal(faixa.defesa, 3);
  assert.equal(faixa.slot, 'cinto');
  assert.match(descricaoItem(faixa), /Defesa \+3/);
});

test('Gi de Goku Criança (25%, exclusivo) e Faixa de Treino (22%) caem da Máquina do Pilaf', () => {
  const drops = dropsEspecificos('maquinaPilaf');
  assert.equal(drops.find(d => d.item === 'gi-goku-crianca').chance, .25);
  assert.equal(drops.find(d => d.item === 'faixa-treino').chance, .22);
  // O Gi só cai da Máquina; a Faixa continua nos Namekianos com as chances de antes.
  assert.deepEqual(NOVOS_ITENS['gi-goku-crianca'].origem.drops, { maquinaPilaf: .25 });
  assert.deepEqual(NOVOS_ITENS['faixa-treino'].origem.drops, { guerreiro: .00525, veterano: .00735, maquinaPilaf: .22 });
  const ponto = spawnPoints(Math.random).find(s => s.type === 'maquinaPilaf');
  const matar = sorteio => {
    const g = new Game({ populate: false, random: () => sorteio }), p = g.addPlayer('gi', 'Teste', { level: 45 });
    p.connected = true; g.levar(p, lugar('terra-descampado'));
    const m = g.addMob('maquinaPilaf', ponto.x, ponto.y, 'terra-descampado');
    p.x = m.x - 40; p.y = m.y; p.seguroAte = 0;
    const antes = { ...p.inventory }; assert.ok(g.hit(p, m, 1e9));
    return item => (p.inventory[item] || 0) - (antes[item] || 0);
  };
  let ganho = matar(.21);   // abaixo de 22%: os dois saem
  assert.equal(ganho('gi-goku-crianca'), 1); assert.equal(ganho('faixa-treino'), 1);
  ganho = matar(.23);       // entre 22% e 25%: só o Gi
  assert.equal(ganho('gi-goku-crianca'), 1); assert.equal(ganho('faixa-treino'), 0);
  ganho = matar(.26);       // acima de 25%: nenhum
  assert.equal(ganho('gi-goku-crianca'), 0); assert.equal(ganho('faixa-treino'), 0);
});
