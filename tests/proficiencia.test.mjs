import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste, postTeste, reentrarSessaoTeste } from './auth-helper.mjs';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { createPlayer, exportPlayer } from '../public/shared/nucleo/characters.mjs';
import { NOVOS_ITENS } from '../public/shared/sistemas/catalogo-itens.mjs';
import {
  PROFICIENCIA, ARMAS_PROFICIENCIA, armaBase, metasProficiencia, nivelProficiencia, xpMobDaFaixa,
  restaurarProficiencia, registrarAbateProficiencia, progressoArma,
  ARVORES_PROFICIENCIA, BONUS_PROFICIENCIA, NIVEIS_PROFICIENCIA, grauArma, valorBonus, descricaoBonus, aplicarEscolhasProficiencia,
  somarBonusArma, bonusProficiencia
} from '../public/shared/sistemas/proficiencia.mjs';

// Proficiência de Armas, etapa 1 (18/12/2026): progresso por arma, ganho por abate e save.

test('cada arma base tem 7 metas: abates da tabela × XP de um mob da faixa da arma (mínimo 10)', () => {
  assert.ok(ARMAS_PROFICIENCIA.length >= 7);
  assert.ok(ARMAS_PROFICIENCIA.every(id => NOVOS_ITENS[id].slot === 'arma' && !NOVOS_ITENS[id].tier));
  const z = metasProficiencia('espada-z');
  assert.deepEqual(z, PROFICIENCIA.abates.map(a => a * xpMobDaFaixa(268)));
  assert.equal(xpMobDaFaixa(1), xpMobDaFaixa(10));
  assert.equal(nivelProficiencia('espada-z', z[0] - 1), 0);
  assert.equal(nivelProficiencia('espada-z', z[0]), 1);
  assert.equal(nivelProficiencia('espada-z', z[6]), 7);
  assert.deepEqual(metasProficiencia('chapeu-tsuru'), []);
});

test('variantes de tier da Forja somam na arma base; o que não é arma fica de fora', () => {
  assert.equal(armaBase('espada-z+2'), 'espada-z');
  assert.equal(armaBase('espada-z'), 'espada-z');
  assert.equal(armaBase('chapeu-tsuru'), null);
  assert.equal(armaBase('nao-existe'), null);
  assert.equal(armaBase(undefined), null);
});

test('restaurar o save descarta ids inválidos e limita XP e escolhas', () => {
  const ultima = metasProficiencia('espada-z').at(-1);
  const r = restaurarProficiencia({ armas: {
    'espada-z': { xp: ultima * 5, escolhas: [0, 2, 3, -1, 'x', 1] },
    'espada-z+2': { xp: 10 }, 'chapeu-tsuru': { xp: 10 }, 'nao-existe': { xp: 10 },
    'lamina-grande-cratera': { xp: -4 }
  } });
  assert.deepEqual(Object.keys(r.armas).sort(), ['espada-z', 'lamina-grande-cratera']);
  assert.equal(r.armas['espada-z'].xp, ultima);
  assert.deepEqual(r.armas['espada-z'].escolhas, [0, 2, null, null, null, 1, null]);
  assert.equal(r.armas['lamina-grande-cratera'].xp, 0);
  assert.deepEqual(restaurarProficiencia(undefined), { armas: {} });
});

test('abate dá a XP do mob à arma equipada (a variante conta na base) e avisa quando ela sobe de nível', () => {
  const p = { equipamentos: { arma: 'espada-z+2' }, proficiencia: { armas: {} } };
  const [meta1] = metasProficiencia('espada-z');
  assert.equal(registrarAbateProficiencia(p, meta1 - 1), null);
  assert.equal(registrarAbateProficiencia(p, 1), 1);
  assert.equal(p.proficiencia.armas['espada-z'].xp, meta1);
  registrarAbateProficiencia(p, 1e12);
  assert.equal(progressoArma(p, 'espada-z').nivel, 7);
  assert.equal(progressoArma(p, 'espada-z').xp, metasProficiencia('espada-z').at(-1));
  assert.equal(progressoArma(p, 'espada-z').proxima, null);
  // Sem arma ou no God Mode não ganha nada.
  const sem = { equipamentos: {}, proficiencia: { armas: {} } };
  assert.equal(registrarAbateProficiencia(sem, 1e9), null);
  const god = { godmode: true, equipamentos: { arma: 'espada-z' }, proficiencia: { armas: {} } };
  assert.equal(registrarAbateProficiencia(god, 1e9), null);
  assert.deepEqual(god.proficiencia.armas, {});
});

test('no jogo, matar um mob com arma equipada dá proficiência; sem arma não', () => {
  const game = new Game({ populate: false });
  const p = game.addPlayer('prof', 'Prof');
  game.levar(p, lugar('media')); p.x += 180;
  const arma = ARMAS_PROFICIENCIA[0];
  assert.ok(game.hit(p, game.addMob('subboss', p.x + 50, p.y, p.area), 1e7));
  assert.deepEqual(p.proficiencia.armas, {});
  p.equipamentos.arma = arma;
  assert.ok(game.hit(p, game.addMob('subboss', p.x + 50, p.y, p.area), 1e7));
  assert.ok(p.proficiencia.armas[arma].xp > 0);
});

test('o progresso vai e volta pelo save do personagem', () => {
  const p = createPlayer('a', 'A');
  p.equipamentos.arma = 'espada-z'; registrarAbateProficiencia(p, 1234);
  p.proficiencia.armas['espada-z'].escolhas[0] = 1;
  const volta = createPlayer('a', 'A', JSON.parse(JSON.stringify(exportPlayer(p))));
  assert.deepEqual(volta.proficiencia, p.proficiencia);
  assert.deepEqual(createPlayer('b', 'B').proficiencia, { armas: {} });
});

// Etapa 2: bônus, árvores e escolhas da janela.
test('toda arma base tem árvore de 7 colunas, com 1 opção nas pontas e até 3 no meio, só de bônus conhecidos', () => {
  for (const id of ARMAS_PROFICIENCIA) {
    const arvore = ARVORES_PROFICIENCIA[id];
    assert.ok(arvore, id);
    assert.equal(arvore.length, NIVEIS_PROFICIENCIA);
    assert.equal(arvore[0].length, 1); assert.equal(arvore.at(-1).length, 1);
    assert.ok(arvore.every(col => col.length >= 1 && col.length <= 3 && col.every(b => Object.hasOwn(BONUS_PROFICIENCIA, b))), id);
  }
});

test('grau vem do nível da arma e a última coluna vale o dobro', () => {
  assert.deepEqual(['espada-yamcha', 'espada-z', 'lamina-grande-cratera'].map(grauArma), [1, 2, 3]);
  assert.equal(valorBonus('espada-z', 0, 'danoFisico'), 6);
  assert.equal(valorBonus('espada-z', 6, 'danoFisico'), 12);
  assert.equal(valorBonus('espada-z+3', 0, 'danoFisico'), 6);
  assert.equal(descricaoBonus('espada-yamcha', 1, 'regenKi'), '+0,5 de Ki por segundo');
});

test('aplicar escolhas: só em colunas liberadas, com opção existente; trocar e limpar é livre', () => {
  const p = { equipamentos: {}, proficiencia: { armas: {} } };
  const vazio = Array(NIVEIS_PROFICIENCIA).fill(null);
  assert.equal(aplicarEscolhasProficiencia(p, 'espada-z', [0, ...vazio.slice(1)]).ok, false, 'nível 1 ainda bloqueado');
  p.proficiencia.armas['espada-z'] = { xp: metasProficiencia('espada-z')[1], escolhas: [...vazio] };
  assert.equal(aplicarEscolhasProficiencia(p, 'espada-z+2', [0, 1, ...vazio.slice(2)]).ok, true);
  assert.deepEqual(p.proficiencia.armas['espada-z'].escolhas, [0, 1, null, null, null, null, null]);
  assert.equal(aplicarEscolhasProficiencia(p, 'espada-z', [1, ...vazio.slice(1)]).ok, false, 'coluna 1 só tem 1 opção');
  assert.equal(aplicarEscolhasProficiencia(p, 'espada-z', [0, 0, 0, ...vazio.slice(3)]).ok, false, 'nível 3 bloqueado');
  assert.equal(aplicarEscolhasProficiencia(p, 'espada-z', [0, 1]).ok, false);
  assert.equal(aplicarEscolhasProficiencia(p, 'chapeu-tsuru', vazio).ok, false);
  assert.deepEqual(p.proficiencia.armas['espada-z'].escolhas, [0, 1, null, null, null, null, null], 'recusa não muda nada');
  assert.equal(aplicarEscolhasProficiencia(p, 'espada-z', [0, 0, ...vazio.slice(2)]).ok, true);
  assert.equal(aplicarEscolhasProficiencia(p, 'espada-z', vazio).ok, true);
  assert.deepEqual(p.proficiencia.armas['espada-z'].escolhas, vazio);
});

test('ação proficiencia no jogo aplica as escolhas e o snapshot mostra o progresso', () => {
  const game = new Game({ populate: false });
  const p = game.addPlayer('prof2', 'Prof');
  p.proficiencia.armas['espada-yamcha'] = { xp: metasProficiencia('espada-yamcha')[0], escolhas: Array(7).fill(null) };
  assert.equal(game.action(p.id, { type: 'proficiencia', arma: 'espada-yamcha', escolhas: [0, null, null, null, null, null, null] }).ok, true);
  assert.equal(game.action(p.id, { type: 'proficiencia', arma: 'espada-yamcha', escolhas: [0, 0, null, null, null, null, null] }).ok, false);
  assert.deepEqual(game.snapshot(p.id).self.proficiencia.armas['espada-yamcha'].escolhas, [0, null, null, null, null, null, null]);
});

// Etapa 3: efeitos em combate.
const vazio7 = () => Array(NIVEIS_PROFICIENCIA).fill(null);
function comArma(game, id, arma, escolhas, nivel = 300) {
  const p = game.addPlayer(id, 'Prof');
  p.level = nivel; p.inventory[arma] = 1;
  assert.ok(game.action(p.id, { type: 'equiparItem', item: arma, slot: 'arma' }).ok);
  p.proficiencia.armas[armaBase(arma)] = { xp: metasProficiencia(arma).at(-1), escolhas: vazio7() };
  if (escolhas) assert.ok(game.action(p.id, { type: 'proficiencia', arma, escolhas }).ok);
  return p;
}

test('soma dos bônus: só escolhas em níveis liberados; última coluna em dobro; sem arma ou abaixo do nível dela, nada', () => {
  const prof = { armas: { 'espada-z': { xp: metasProficiencia('espada-z')[1], escolhas: [0, 1, 0, null, null, null, 0] } } };
  const b = somarBonusArma('espada-z+1', prof);
  assert.equal(b.danoFisico, 6); assert.equal(b.danoKi, 6); assert.equal(b.defesa, 0, 'nível 3 não liberado');
  prof.armas['espada-z'].xp = metasProficiencia('espada-z').at(-1);
  assert.equal(somarBonusArma('espada-z', prof).danoFisico, 6 + 12);
  assert.equal(bonusProficiencia({ level: 300, equipamentos: {}, proficiencia: prof }).danoFisico, 0);
  assert.equal(bonusProficiencia({ level: 100, equipamentos: { arma: 'espada-z' }, proficiencia: prof }).danoFisico, 0);
  assert.equal(bonusProficiencia({ level: 300, equipamentos: { arma: 'espada-z' }, proficiencia: prof }).danoFisico, 18);
});

test('bônus de atributo entram ao aplicar e saem ao tirar a arma (vida, Ki, defesa, regenerações, recarga, velocidade)', () => {
  const game = new Game({ populate: false });
  const p = comArma(game, 'attr', 'luvas-super-c17', null, 700);   // grau III
  const antes = { ...p.stats };
  // Luvas: [danoKi] [regenKi|rouboKi] [recarga|velocidade] [danoKi|crit|chefes] [vidaMax|kiMax] [esquiva|defesa] [recarga]
  assert.ok(game.action(p.id, { type: 'proficiencia', arma: 'luvas-super-c17', escolhas: [0, 0, 1, 0, 0, 1, 0] }).ok);
  assert.equal(p.stats.hp, antes.hp + 1500);
  assert.equal(p.stats.defense, antes.defense + 20);
  assert.equal(p.stats.mobility, antes.mobility + 20);
  assert.equal(p.stats.kiEquipamento, antes.kiEquipamento + 3);
  assert.ok(Math.abs(p.stats.reducaoRecarga - ((antes.reducaoRecarga ?? 0) + 0.04)) < 1e-9);
  assert.ok(game.action(p.id, { type: 'desequiparItem', item: 'luvas-super-c17', slot: 'arma' }).ok);
  assert.equal(p.stats.mobility < antes.mobility + 20, true, 'sem a arma, sem a velocidade da proficiência');
  assert.equal(p.stats.reducaoRecarga ?? 0, 0);
  assert.ok(game.action(p.id, { type: 'equiparItem', item: 'luvas-super-c17', slot: 'arma' }).ok);
  assert.equal(p.stats.hp, antes.hp + 1500, 'reequipar volta tudo');
});

test('dano físico só no soco, dano de Ki nas técnicas, crítico +10% + dano crítico, contra monstros', () => {
  const dano = (escolhas, soco, chance = 0.999) => {
    const game = new Game({ populate: false });
    game.randomCombat = () => chance;   // sem variação aleatória; 0.999 = nada sorteado
    const p = comArma(game, 'dmg', 'espada-tao-pai-pai', escolhas, 100);
    game.levar(p, lugar('media')); p.x += 180;
    const mob = game.addMob('subboss', p.x + 50, p.y, p.area); mob.hp = mob.maxHp = 1e9;
    game.hit(p, mob, 10000, { soco });
    return 1e9 - mob.hp;
  };
  const base = dano(null, true), baseKi = dano(null, false);
  // Tao Pai Pai: [crit] [danoCritico|danoFisico] ... ; grau I: danoFisico +4%.
  assert.ok(Math.abs(dano([null, 1, null, null, null, null, null], true) / base - 1.04) < 0.002);
  assert.equal(dano([null, 1, null, null, null, null, null], false), baseKi, 'dano físico não vale para técnica');
  // Crítico garantido (sorteio 0): +10% de base + 15 pts de dano crítico = +25%. O fatal da Forja não existe aqui.
  const crit = dano([0, 0, null, null, null, null, null], true, 0);
  const semCrit = dano(null, true, 0);
  assert.ok(Math.abs(crit / semCrit - 1.25) < 0.002, String(crit / semCrit));
});

test('crítico marca o número de dano e não vale contra jogador; XP extra soma nos abates', () => {
  const game = new Game({ populate: false });
  game.randomCombat = () => 0;
  const p = comArma(game, 'crit', 'espada-tao-pai-pai', [0, null, null, null, null, null, null], 100);
  game.levar(p, lugar('media')); p.x += 180;
  const mob = game.addMob('subboss', p.x + 50, p.y, p.area); mob.hp = mob.maxHp = 1e9;
  game.events = [];
  game.hit(p, mob, 1000, { soco: true });
  assert.ok(game.events.some(e => e.type === 'damage' && e.critico));
  const y = comArma(game, 'xp', 'espada-yamcha', [null, null, null, null, null, null, 0], 50);
  assert.equal(bonusProficiencia(y).xpExtra, 4);
});

test('roubo de vida devolve parte do dano do soco; esquiva soma na do peito', () => {
  const game = new Game({ populate: false });
  game.randomCombat = () => 0.999;
  // Janemba: [danoFisico] [rouboVida|rouboKi] ...; grau II: 2%.
  const p = comArma(game, 'roubo', 'espada-janemba', [null, 0, null, null, null, null, null], 300);
  game.levar(p, lugar('media')); p.x += 180;
  const mob = game.addMob('subboss', p.x + 50, p.y, p.area); mob.hp = mob.maxHp = 1e9;
  p.hp = 1;
  game.hit(p, mob, 10000, { soco: true });
  const causado = 1e9 - mob.hp;
  assert.ok(Math.abs(p.hp - (1 + causado * 0.02)) < 1e-6);
  game.hit(p, mob, 10000, { soco: false });
  assert.ok(Math.abs(p.hp - (1 + causado * 0.02)) < 1e-6, 'técnica não rouba');
  const e = comArma(game, 'esq', 'espada-yamcha', [null, null, null, null, null, 0, null], 50);
  assert.equal(bonusProficiencia(e).esquiva, 0.5);
});

test('God Mode: definir o nível de teste da arma e, ao desligar, voltar a proficiência real (e o save guarda a real)', () => {
  const game = new Game({ populate: false });
  const p = game.addPlayer('god', 'God');
  p.proficiencia.armas['espada-z'] = { xp: 5, escolhas: Array(7).fill(null) };
  assert.equal(game.action(p.id, { type: 'godmodeProficiencia', arma: 'espada-z', nivel: 3 }).ok, false, 'precisa do God Mode');
  game.action(p.id, { type: 'godmode' });
  assert.ok(game.action(p.id, { type: 'godmodeProficiencia', arma: 'espada-z+1', nivel: 3 }).ok);
  assert.equal(progressoArma(p, 'espada-z').nivel, 3);
  assert.ok(game.action(p.id, { type: 'proficiencia', arma: 'espada-z', escolhas: [0, 0, 0, null, null, null, null] }).ok);
  assert.ok(game.action(p.id, { type: 'godmodeProficiencia', arma: 'espada-z', nivel: 1 }).ok);
  assert.deepEqual(p.proficiencia.armas['espada-z'].escolhas, [0, null, null, null, null, null, null]);
  assert.equal(game.action(p.id, { type: 'godmodeProficiencia', arma: 'espada-z', nivel: 8 }).ok, false);
  assert.equal(exportPlayer(p).proficiencia.armas['espada-z'].xp, 5, 'o save guarda a real');
  game.action(p.id, { type: 'godmode' });
  assert.deepEqual(p.proficiencia.armas['espada-z'], { xp: 5, escolhas: Array(7).fill(null) });
});

test('relogar mantém a configuração de teste por arma e Resetar restaura o progresso real', async () => {
  const app = await createGameServer({ port: 0, dataDir: null, ambiente: 'development' });
  try {
    const base = 'http://127.0.0.1:' + app.port;
    const sessao = await criarSessaoTeste(base, 'Proficiência Teste');
    const acao = async dados => {
      const r = await postTeste(base, 'action', dados, sessao.token);
      assert.ok(r.dados.ok, JSON.stringify(r.dados));
    };
    const arma = 'luvas-super-c17', segunda = 'espada-yamcha';
    const xp = metasProficiencia(arma)[0], xpSegunda = metasProficiencia(segunda)[0];
    const vazias = Array(NIVEIS_PROFICIENCIA).fill(null);
    const primeiroBonus = [0, ...vazias.slice(1)];
    const escolhasTeste = [0, 0, 1, 0, 0, 1, 0];
    const p = app.game.players.get(sessao.playerId);
    p.proficiencia.armas[arma] = { xp, escolhas: [...vazias] };
    p.proficiencia.armas[segunda] = { xp: xpSegunda, escolhas: [...vazias] };
    await acao({ type: 'proficiencia', arma, escolhas: primeiroBonus });
    await acao({ type: 'godmode' });
    await acao({ type: 'godmodeProficiencia', arma, nivel: 7 });
    await acao({ type: 'proficiencia', arma, escolhas: escolhasTeste });
    await acao({ type: 'proficiencia', arma: segunda, escolhas: primeiroBonus });

    const relogar = async () => {
      const entrou = await reentrarSessaoTeste(base, sessao.token);
      return app.game.players.get(entrou.playerId);
    };
    let jogador = await relogar();
    assert.equal(progressoArma(jogador, arma).nivel, 7);
    assert.deepEqual(progressoArma(jogador, arma).escolhas, escolhasTeste);
    assert.deepEqual(app.game.snapshot(jogador.id).self.armasProficienciaTeste, [arma]);
    await acao({ type: 'godmode' });
    assert.equal(progressoArma(jogador, arma).xp, xp);
    assert.deepEqual(progressoArma(jogador, arma).escolhas, primeiroBonus);
    assert.deepEqual(progressoArma(jogador, segunda).escolhas, primeiroBonus);
    await acao({ type: 'godmode' });
    assert.equal(progressoArma(jogador, arma).nivel, 7);

    await acao({ type: 'proficiencia', arma, operacao: 'resetar' });
    jogador = await relogar();
    assert.equal(progressoArma(jogador, arma).xp, xp);
    assert.deepEqual(progressoArma(jogador, arma).escolhas, primeiroBonus);
    assert.deepEqual(app.game.snapshot(jogador.id).self.armasProficienciaTeste, []);
    await acao({ type: 'godmode' });
    await acao({ type: 'proficiencia', arma, operacao: 'resetar' });
    jogador = await relogar();
    assert.equal(progressoArma(jogador, arma).xp, xp);
    assert.deepEqual(progressoArma(jogador, arma).escolhas, vazias);
  } finally {
    await app.close();
  }
});

test('roubo de vida e de Ki mostram o número próprio (marcado como roubo) só para o que entrou', () => {
  const game = new Game({ populate: false });
  game.randomCombat = () => 0.999;
  const p = comArma(game, 'num', 'espada-janemba', [null, 0, null, null, null, null, null], 300);
  game.levar(p, lugar('media')); p.x += 180;
  const mob = game.addMob('subboss', p.x + 50, p.y, p.area); mob.hp = mob.maxHp = 1e9;
  p.hp = 1; game.events = [];
  game.hit(p, mob, 10000, { soco: true });
  const ev = game.events.find(e => e.type === 'heal' && e.roubo === 'vida');
  assert.ok(ev && ev.amount >= 1 && ev.text.endsWith(' HP'));
  p.hp = p.stats.hp; game.events = [];
  game.hit(p, mob, 10000, { soco: true });
  assert.equal(game.events.some(e => e.roubo), false, 'com a vida cheia não aparece número');
});
