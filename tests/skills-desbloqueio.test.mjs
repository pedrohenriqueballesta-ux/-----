import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { xpForLevel } from '../public/shared/sistemas/progressao.mjs';

function jogador(level) {
  const game = new Game({ now: 1000, populate: false });
  const p = game.addPlayer('nivel-' + level, 'Goku', { level });
  game.levar(p, lugar('inicial')); p.x += 250; p.seguroAte = 0; p.autoHeal = false;
  return { game, p };
}

test('a progressão de habilidades preserva cura inicial e espaça os demais desbloqueios', () => {
  assert.deepEqual(
    [CONFIG.skills.ki, CONFIG.skills.dash, CONFIG.skills.kame, CONFIG.skills.barrier, CONFIG.skills.genki],
    [30, 20, 80, 40, 200]
  ); // Goku (Pedro, 01/12/2026): Kamehameha no 80 e Barreira no 40
  const { game, p } = jogador(1);
  p.hp = Math.floor(p.stats.hp / 2);
  assert.equal(game.cast(p, 'heal').ok, true, 'cura disponível no nível inicial');
});

// Pedro, 01/12/2026: todas as vocações começam só com o soco (e a Cura); a Rajada de Ki libera no nível 30.
test('Rajada de Ki libera no nível 30 para todas as classes; Imagem Residual continua no 20', () => {
  for (const vocacao of ['goku', 'vegeta', 'boo', 'piccolo']) {
    for (const [level, libera] of [[1, false], [29, false], [30, true]]) {
      // Um jogo por golpe: no Majin Boo o soco e a rajada deixam uma carga curta que bloqueia o golpe seguinte.
      const novo = () => {
        const game = new Game({ now: 1000, populate: false });
        const p = game.addPlayer(vocacao + level, 'Teste', { level, vocacao });
        game.levar(p, lugar('inicial')); p.x += 250; p.seguroAte = 0;
        return { game, p };
      };
      const soco = novo(); assert.equal(soco.game.cast(soco.p, 'basic').ok, true, 'soco desde o nível 1');
      const { game, p } = novo();
      assert.equal(game.cast(p, 'ki').ok, libera, vocacao + ' nível ' + level);
      if (!libera) assert.ok(game.events.some(e => e.type === 'message' && /Rajada de Ki libera no nível 30/.test(e.text)));
    }
  }
  const semDash = jogador(CONFIG.skills.dash - 1); assert.equal(semDash.game.cast(semDash.p, 'dash').ok, false);
  const dash = jogador(CONFIG.skills.dash); assert.equal(dash.game.cast(dash.p, 'dash').ok, true);
});

test('Kamehameha libera no nível 80, Barreira no 40 e Genki Dama no 200', () => {
  const semKame = jogador(CONFIG.skills.kame - 1);
  assert.equal(semKame.game.cast(semKame.p, 'kame').ok, false);
  const kame = jogador(CONFIG.skills.kame);
  const alvo = kame.game.addMob('melee', kame.p.x + 100, kame.p.y, kame.p.area);
  kame.p.targetId = alvo.id;
  assert.equal(kame.game.cast(kame.p, 'kame').ok, true);

  const semBarreira = jogador(CONFIG.skills.barrier - 1);
  assert.equal(semBarreira.game.cast(semBarreira.p, 'barrier').ok, false);
  const barreira = jogador(CONFIG.skills.barrier);
  assert.equal(barreira.game.cast(barreira.p, 'barrier').ok, true);

  const semGenki = jogador(CONFIG.skills.genki - 1);
  assert.equal(semGenki.game.cast(semGenki.p, 'genki').ok, false);
  const genki = jogador(CONFIG.skills.genki);
  assert.equal(genki.game.cast(genki.p, 'genki').ok, true);
});

test('Ryuken no marco do SSJ3 e Super Kamehameha no do SSJ4, ambos implementados', () => {
  assert.equal(CONFIG.skills.ryuken, CONFIG.skills.ssj3);
  assert.equal(CONFIG.skills.superKamehameha, CONFIG.skills.ssj4);
  assert.deepEqual(CONFIG.plannedSkillUnlocks, {});
});

test('Auto Hunt não usa a Rajada de Ki antes do nível 30, em nenhuma vocação', () => {
  for (const vocacao of ['goku', 'vegeta', 'boo', 'piccolo']) {
    for (const [level, usa] of [[29, false], [30, true]]) {
      const game = new Game({ now: 1000, populate: false });
      const p = game.addPlayer(vocacao + level, 'Teste', { level, vocacao });
      game.levar(p, lugar('inicial')); p.x += 180; p.seguroAte = 0;
      const alvo = game.addMob('saibaman', p.x + 180, p.y, p.area);
      alvo.hp = alvo.maxHp = 1e6;
      game.alvoMaisProximo = () => alvo; game.steer = () => true;
      // Piccolo sem técnicas: o Mystic Attack (nível 20) também gasta Ki; a rajada vem do Ataque automático.
      Object.assign(p, { autoHunt: true, autoAttack: true, autoSkills: vocacao !== 'piccolo', autoHeal: false });
      const ki = p.ki;
      for (let i = 0; i < 30; i++) game.updatePlayer(p, .02);
      const rajadas = game.projectiles.some(s => s.owner === p.id && s.kind === 'ki') || Boolean(p.charge?.booKi || p.charge?.piccoloBasico === 'rajada') || p.ki < ki;
      assert.equal(rajadas, usa, vocacao + ' nível ' + level);
    }
  }
});

test('ao chegar ao nível 30, todas as classes recebem o aviso da Rajada de Ki', () => {
  for (const vocacao of ['goku', 'vegeta', 'boo', 'piccolo']) {
    const game = new Game({ now: 1000, populate: false });
    const p = game.addPlayer(vocacao, 'Teste', { level: 29, vocacao }), avisos = [];
    game.notify = (_, texto) => avisos.push(texto);
    game.awardXp(p, xpForLevel(29));
    assert.equal(p.level, 30, vocacao);
    assert.ok(avisos.some(a => a.includes('Rajada de Ki')), vocacao);
  }
});
