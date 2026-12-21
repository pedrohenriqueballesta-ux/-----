import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, lugar } from '../public/shared/index.mjs';
import { NOVOS_ITENS, descricaoItem } from '../public/shared/sistemas/catalogo-itens.mjs';
import { EFEITOS_FORJA, chanceEfeito, amplificacao, tierEquipado, aplicarCabeca } from '../public/shared/sistemas/forja-efeitos.mjs';

// Forja, etapa 4 (pedido do Pedro, 16/12/2026): efeitos do tier em combate.
const ARMA = 'espada-janemba', PEITO = 'armadura-cell', CABECA = 'bandana-bardock', BOTAS = 'botas-gogeta';

function jogador(equipamentos, random = () => 0.5) {
  const game = new Game({ populate: false, random, randomCombat: random });
  const p = game.addPlayer('p', 'P', { level: 400, equipamentos }); p.connected = true;
  game.levar(p, lugar('media')); const c = lugar('media').chegada; p.x = c.x + 900; p.y = c.y; p.seguroAte = 0;
  return { game, p };
}

test('chance por slot e tier, botas multiplicam as outras', () => {
  const { p } = jogador({ arma: ARMA + '+10', peito: PEITO + '+5', cabeca: CABECA + '+3', botas: BOTAS + '+4' });
  assert.equal(tierEquipado(p, 'arma'), 10);
  assert.equal(amplificacao(p), 1.1);
  assert.ok(Math.abs(chanceEfeito(p, 'arma') - 0.0905 * 1.1) < 1e-12);
  assert.ok(Math.abs(chanceEfeito(p, 'peito') - 0.03 * 1.1) < 1e-12);
  assert.ok(Math.abs(chanceEfeito(p, 'cabeca') - 0.077 * 1.1) < 1e-12);
  const { p: sem } = jogador({ arma: ARMA });
  assert.equal(chanceEfeito(sem, 'arma'), 0, 'peça no tier 0 não tem efeito');
  const { p: baixo } = jogador({});
  baixo.level = 100; baixo.equipamentos.arma = ARMA + '+3';
  assert.equal(tierEquipado(baixo, 'arma'), 0, 'abaixo do nível da peça, o tier não vale');
});

test('descrição da peça mostra o efeito do tier', () => {
  assert.match(descricaoItem(NOVOS_ITENS[ARMA + '+2']), /Golpe fatal \(\+60% de dano\) 1,05%/);
  assert.match(descricaoItem(NOVOS_ITENS[PEITO + '+1']), /Esquiva 0,5%/);
  assert.match(descricaoItem(NOVOS_ITENS[CABECA + '+3']), /Recarga −2 s a cada 2 s: 7,7%/);
  assert.match(descricaoItem(NOVOS_ITENS[BOTAS + '+4']), /Chance dos outros efeitos ×1,100/);
});

test('arma: golpe fatal causa +60% de dano quando o sorteio sai', () => {
  const dano = (equip, sorteio) => {
    // O 1º sorteio do golpe é o do golpe fatal; os seguintes (variação do dano) ficam iguais nos dois casos.
    let primeiro = true;
    const { game, p } = jogador({ arma: equip }, () => primeiro ? (primeiro = false, sorteio) : 0.5);
    primeiro = true;
    const m = game.addMob('guerreiro', p.x + 30, p.y, 'media'); m.hp = m.maxHp = 1e9; m.attackReady = Infinity;
    game.events = [];
    game.hit(p, m, 1000);
    return { perdido: 1e9 - m.hp, alvo:m.id, eventos: game.events.filter(e => e.type === 'forja'), dano: game.events.find(e => e.type === 'damage') };
  };
  const normal = dano(ARMA + '+10', 0.5), fatal = dano(ARMA + '+10', 0.01), semTier = dano(ARMA, 0.5);
  assert.equal(normal.eventos.length, 0);
  assert.equal(fatal.eventos[0].texto, 'Golpe fatal!');
  assert.equal(fatal.eventos[0].targetId, fatal.alvo);
  // O número de dano do golpe fatal vem marcado (o cliente desenha maior e em vermelho).
  assert.equal(fatal.dano.fatal, true);
  assert.equal(normal.dano.fatal, undefined);
  assert.ok(Math.abs(fatal.perdido / normal.perdido - 1.6) < 0.01, fatal.perdido + ' / ' + normal.perdido);
  assert.equal(semTier.perdido, normal.perdido);
});

test('peito: esquiva anula o golpe recebido', () => {
  const { game, p } = jogador({ peito: PEITO + '+5' }, () => 0.001);
  const m = game.addMob('guerreiro', p.x + 30, p.y, 'media');
  const hp = p.hp;
  game.events = [];
  assert.equal(game.hit(m, p, 500), false);
  assert.equal(p.hp, hp);
  const forja = game.events.filter(e => e.type === 'forja');
  assert.deepEqual(forja.map(e => [e.efeito, e.targetId]), [['peito', p.id]]);
  assert.equal(game.events.some(e => e.type === 'damage'), false);
});

test('cabeça: a cada 2 s, tira 2 s das recargas de técnicas, mas não das poções nem do básico', () => {
  const { p } = jogador({ cabeca: CABECA + '+3' });
  p.kameReady = 10; p.barrierReady = 3; p.kiReady = 10; p.basicReady = 10;
  assert.equal(aplicarCabeca(p, 2, () => 0.9), false, 'sorteio não saiu');
  assert.equal(p.kameReady, 10);
  assert.equal(aplicarCabeca(p, 3, () => 0), false, 'ainda não passaram 2 s');
  assert.equal(aplicarCabeca(p, 4, () => 0), true);
  assert.equal(p.kameReady, 8);
  assert.equal(p.barrierReady, 3, 'recarga já acabada não muda');
  assert.equal(p.kiReady, 10); assert.equal(p.basicReady, 10);
});

test('cabeça funciona no loop do jogo fora da zona segura', () => {
  const { game, p } = jogador({ cabeca: CABECA + '+3' }, () => 0);
  p.kameReady = game.time + 30;
  for (let i = 0; i < 25; i++) game.tick(0.1);
  assert.ok(p.kameReady <= game.time + 30 - 2 - 2.4, 'reduziu ao menos uma vez');
});

test('tooltip da peça mostra o tier, o efeito com a % e a chance com as botas', async () => {
  const { detalhesItem } = await import('../public/render/hud/detalhes-habilidades.mjs');
  const botas = Object.values(NOVOS_ITENS).find(i => i.slot === 'botas' && i.tier === 4);
  const estado = { level: 1000, inventory: {}, equipamentos: { botas: botas.id } };
  const linhas = id => Object.fromEntries(detalhesItem(id, estado, 'equipado').linhas);
  const arma = linhas(ARMA + '+6');
  assert.equal(arma['Tier'], '6 de 10');
  assert.match(arma['Golpe fatal'], /^4,25% de chance de \+60% de dano/);
  assert.equal(arma['Com suas botas'], '4,68% de chance');
  assert.match(linhas(botas.id)['Amplificação'], /^\+10%/);
  assert.match(linhas(ARMA)['Forja'], /tier 10/);
});

test('cabeça funciona mesmo com o personagem preso numa técnica (carga ou feixe)', () => {
  // Na hunt o personagem passa quase o tempo todo carregando técnicas; o sorteio da cabeça não pode depender disso.
  const { game, p } = jogador({ cabeca: CABECA + '+3' }, () => 0);
  p.makankosappoAtivo = { direction: 'right' };
  p.kameReady = game.time + 30;
  for (let i = 0; i < 25; i++) { p.makankosappoAtivo = { direction: 'right' }; game.tick(0.1); }
  assert.ok(p.kameReady <= game.time + 30 - 2 - 2.4, 'reduziu ao menos uma vez durante a técnica');
});
