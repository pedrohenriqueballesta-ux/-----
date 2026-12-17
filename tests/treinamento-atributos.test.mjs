import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { statsFor, exportPlayer, aplicarGodmode, bagWeight } from '../public/shared/nucleo/characters.mjs';
import { VOCACOES } from '../public/shared/sistemas/vocacoes.mjs';
import { velocidadeMovimento, VELOCIDADES_MONTARIA } from '../public/shared/sistemas/montarias.mjs';
import { perfilPersonagem } from '../public/shared/sistemas/perfil.mjs';
import { TREINAMENTO } from '../public/shared/tecnicas/treinamento-config.mjs';
import { alterarTreinamento, estadoTreinamento, restaurarTreinamento, ATRIBUTOS_TREINO } from '../public/shared/tecnicas/treinamento.mjs';
import { instalarTreinamento } from '../public/render/hud/treinamento-hud.mjs';
import { tradutor } from '../public/client/i18n.mjs';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste, postTeste, reentrarSessaoTeste } from './auth-helper.mjs';

// 7 espécies concluídas = 28 pontos, o bastante para maximizar os cinco atributos (25).
const muitosPontos = Object.fromEntries(['inseto', 'passaro', 'alien', 'saibaman', 'sentinela', 'guardiao', 'lobo']
  .map(tipo => ['inicial:' + tipo, 10000]));
const perto = (obtido, esperado, msg) => assert.ok(Math.abs(obtido - esperado) < 1e-6, `${msg ?? ''} ${obtido} != ${esperado}`);
const rankDe = (p, id) => p.treinamento.ranks['atributo:' + id] ?? 0;
const treinar = (p, melhoria, dados = {}) => alterarTreinamento(p, { operacao:'comprar', tecnica:'atributos', melhoria,
  rank: rankDe(p, melhoria), versao: p.treinamento.versao, ...dados });
const maximizar = (p, ids = ATRIBUTOS_TREINO) => {
  for (const id of ids) while (rankDe(p, id) < TREINAMENTO.limite) assert.equal(treinar(p, id).ok, true, id);
};
const todosNo = rank => ({ ranks: Object.fromEntries(ATRIBUTOS_TREINO.map(id => ['atributo:' + id, rank])) });
// Esperado calculado à parte: atributos da vocação com o bônus total em 5/5 (+10% e +25 unidades).
function esperado5de5(level, vocacao, extensor = 0) {
  const base = VOCACOES[vocacao].atributos(level);
  return { hp: Math.round(base.hp * 1.1), ki: Math.round(base.ki * 1.1), defense: base.defense * 1.1,
    capacity: base.capacity * (1 + extensor / 100 + .1), mobility: base.mobility + 25 };
}

test('sem ranks investidos os atributos são idênticos aos de antes em todas as vocações', () => {
  for (const vocacao of Object.keys(VOCACOES)) for (const level of [1, 37, 100, 500, 1000]) {
    const antes = VOCACOES[vocacao].atributos(level);
    for (const treino of [undefined, null, { ranks:{} }, { ranks:{ 'skill:heal:cura':5 } }])
      assert.deepEqual(statsFor(level, vocacao, null, 0, treino), { ...antes, atkArma:0 }, vocacao + ' ' + level);
    assert.equal(statsFor(level, vocacao, null, 20, { ranks:{} }).capacity, antes.capacity * 1.2);
  }
  const g = new Game({ populate:false });
  const p = g.addPlayer('antigo', 'Antigo', { level:120, vocacao:'vegeta', inventory:{}, mercadoId:'antigo' });
  assert.deepEqual(p.treinamento.ranks, {});
  assert.equal(p.stats.hp, VOCACOES.vegeta.atributos(120).hp);
  assert.equal(p.stats.mobility, VOCACOES.vegeta.atributos(120).mobility);
  assert.equal(velocidadeMovimento(p, 0), VOCACOES.vegeta.atributos(120).mobility);
});

test('cada rank custa 1 ponto do Bestiário, vai de 0/5 a 5/5 e o servidor rejeita compras inválidas', () => {
  const g = new Game({ populate:false });
  const p = g.addPlayer('ranks', 'Ranks', { bestiarioAbates:{ 'inicial:inseto':10000, 'inicial:passaro':1000 } });
  assert.equal(estadoTreinamento(p).disponiveis, 5);
  const inicial = estadoTreinamento(p).atributos;
  assert.deepEqual(inicial.map(a => [a.id, a.rank]), ATRIBUTOS_TREINO.map(id => [id, 0]));
  assert.deepEqual(inicial.map(a => a.unidade), ['%', '%', '%', '%', 'un']);
  assert.equal(treinar(p, 'forca').erro, 'treinoMelhoriaInvalida');
  assert.equal(treinar(p, 'dano').erro, 'treinoMelhoriaInvalida');
  assert.equal(treinar(p, 'vida', { rank:1 }).erro, 'treinoDesatualizado');
  assert.equal(treinar(p, 'vida', { versao:p.treinamento.versao + 1 }).erro, 'treinoDesatualizado');
  for (let rank = 1; rank <= 4; rank++) {
    assert.equal(treinar(p, 'vida').ok, true);
    assert.equal(rankDe(p, 'vida'), rank);
    assert.equal(estadoTreinamento(p).disponiveis, 5 - rank);
  }
  // Pontos são compartilhados com as técnicas: o quinto vai para a Cura e acaba o saldo.
  assert.equal(alterarTreinamento(p, { operacao:'comprar', tecnica:'skill:heal', melhoria:'cura', rank:0,
    versao:p.treinamento.versao }).ok, true);
  assert.equal(treinar(p, 'vida').erro, 'treinoSemSaldo');
  assert.equal(rankDe(p, 'vida'), 4);
  p.bestiarioAbates['inicial:alien'] = 10000;
  assert.equal(treinar(p, 'vida').ok, true);
  assert.equal(treinar(p, 'vida').erro, 'treinoRankMaximo');
  assert.equal(rankDe(p, 'vida'), TREINAMENTO.limite);
  assert.equal(estadoTreinamento(p).investidos, 6);
  const vida = estadoTreinamento(p).atributos.find(a => a.id === 'vida');
  assert.equal(vida.proximo, null);
  assert.equal(vida.valor, vida.maximo);
  p.hp = 0;
  assert.equal(treinar(p, 'ki').erro, 'treinoIndisponivel');
});

test('5/5 aplica +10% em vida, Ki, defesa e carga e +25 de velocidade só a pé', () => {
  const g = new Game({ populate:false });
  const p = g.addPlayer('max', 'Max', { level:500, bestiarioAbates:muitosPontos,
    equipamentos:{ mochila:'extensor-mochila-20' }, inventory:{}, mercadoId:'max' });
  const antes = { ...p.stats };
  const vida = p.hp, ki = p.ki;
  maximizar(p);
  const alvo = esperado5de5(500, 'goku', 20);
  assert.equal(p.stats.hp, alvo.hp);
  assert.equal(p.stats.ki, alvo.ki);
  perto(p.stats.defense, alvo.defense + (antes.defense - VOCACOES.goku.atributos(500).defense), 'defesa');
  perto(p.stats.capacity, alvo.capacity, 'carga (soma ao extensor de +20%)');
  assert.equal(p.stats.mobility, alvo.mobility);
  assert.equal(p.stats.attack, antes.attack);
  // Comprar não cura: vida e Ki atuais continuam onde estavam.
  assert.equal(p.hp, vida);
  assert.equal(p.ki, ki);
  assert.equal(velocidadeMovimento(p, 0), alvo.mobility);
  p.montaria = 'nimbus';
  assert.equal(velocidadeMovimento(p, 0), VELOCIDADES_MONTARIA.free);
  p.montaria = 'nimbus-vip'; p.vipAte = 10;
  assert.equal(velocidadeMovimento(p, 0), VELOCIDADES_MONTARIA.vip);
  const perfil = perfilPersonagem(p);
  assert.ok(perfil.buffs.includes('Treinamento: +10% vida máxima · +10% Ki máximo · +10% defesa · +10% capacidade · +25 velocidade a pé.'));
  // A linha de equipamentos continua mostrando só a defesa dos itens, sem a parte treinada.
  const equipada = statsFor(500, 'goku', p.equipamentos).defense - VOCACOES.goku.atributos(500).defense;
  const linhaEquipamentos = perfil.buffs.find(b => b.startsWith('Equipamentos:')) ?? '';
  if (equipada > 0) assert.ok(linhaEquipamentos.includes('+' + equipada.toLocaleString('pt-BR', { maximumFractionDigits:2 }) + ' defesa'));
  else assert.ok(!linhaEquipamentos.includes('defesa'), linhaEquipamentos);
});

test('os bônus não se acumulam em recálculos: nível, equipamento, morte, God Mode e restauração', () => {
  const g = new Game({ populate:false, now:1000 });
  const p = g.addPlayer('recalc', 'Recalc', { level:60, bestiarioAbates:muitosPontos,
    inventory:{ 'faixa-treino':1 }, mercadoId:'recalc' });
  maximizar(p);
  const confere = (msg) => {
    const alvo = esperado5de5(p.level, 'goku');
    const equipado = statsFor(p.level, 'goku', p.equipamentos).defense - VOCACOES.goku.atributos(p.level).defense;
    assert.equal(p.stats.hp, alvo.hp, msg);
    assert.equal(p.stats.ki, alvo.ki, msg);
    perto(p.stats.defense, alvo.defense + equipado, msg);
    perto(p.stats.capacity, alvo.capacity, msg);
    assert.equal(p.stats.mobility, alvo.mobility, msg);
  };
  confere('após comprar');
  for (let i = 0; i < 3; i++) {
    assert.equal(alterarTreinamento(p, { operacao:'comprar', tecnica:'atributos', melhoria:'vida', rank:5, versao:p.treinamento.versao }).ok, false);
  }
  confere('após compras rejeitadas');
  g.awardXp(p, 10 ** 9);
  assert.ok(p.level > 60);
  confere('após subir de nível');
  assert.equal(g.equiparItem(p, 'faixa-treino', { slot:'cinto' }).ok, true);
  confere('após equipar');
  assert.equal(g.equiparItem(p, null, { slot:'cinto', esperado:'faixa-treino' }).ok, true);
  confere('após desequipar');
  p.hp = 0;
  g.derrotarJogador(p);
  confere('após morrer');
  g.time = p.respawnAt;
  g.tick(0.05);
  assert.equal(p.hp, p.stats.hp);
  confere('após renascer');
  aplicarGodmode(p, true, { level:900, capacityInfinite:false });
  confere('no God Mode');
  assert.equal(p.hp, p.stats.hp);
  aplicarGodmode(p, false);
  confere('ao sair do God Mode');
  const restaurado = g.addPlayer('recalc2', 'Recalc', exportPlayer(p));
  assert.deepEqual(restaurado.treinamento.ranks, p.treinamento.ranks);
  assert.deepEqual(restaurado.stats, p.stats);
  const deNovo = g.addPlayer('recalc3', 'Recalc', exportPlayer(restaurado));
  assert.deepEqual(deNovo.stats, p.stats);
});

test('o save guarda só ranks válidos e a restauração recalcula do zero', () => {
  const ranks = { 'atributo:vida':5, 'atributo:kiMaximo':6, 'atributo:defesa':-1, 'atributo:capacidade':'3',
    'atributo:velocidade':2.5, 'atributo:forca':3, 'skill:heal:cura':2 };
  assert.deepEqual(restaurarTreinamento({ ranks, versao:4 }), { ranks:{ 'atributo:vida':5, 'skill:heal:cura':2 }, versao:4 });
  const g = new Game({ populate:false });
  const p = g.addPlayer('save', 'Save', { level:200, treinamento:{ ranks, versao:4 }, hp:999999, inventory:{}, mercadoId:'save' });
  assert.equal(p.stats.hp, Math.round(VOCACOES.goku.atributos(200).hp * 1.1));
  assert.equal(p.hp, p.stats.hp);
  assert.equal(p.stats.ki, VOCACOES.goku.atributos(200).ki);
  assert.deepEqual(exportPlayer(p).treinamento, { ranks:{ 'atributo:vida':5, 'skill:heal:cura':2 }, versao:4 });
});

test('redistribuir atributos exige zona segura, devolve só esses pontos e limita vida e Ki ao novo máximo', () => {
  const g = new Game({ populate:false });
  const p = g.addPlayer('reset', 'Reset', { level:80, bestiarioAbates:muitosPontos, inventory:{}, mercadoId:'reset' });
  maximizar(p, ['vida', 'kiMaximo', 'capacidade']);
  assert.equal(alterarTreinamento(p, { operacao:'comprar', tecnica:'skill:heal', melhoria:'cura', rank:0, versao:p.treinamento.versao }).ok, true);
  p.hp = p.stats.hp; p.ki = p.stats.ki;
  g.levar(p, lugar('inicial'));
  p.x += 180;
  const fora = alterarTreinamento(p, { operacao:'resetarTecnica', tecnica:'atributos', versao:p.treinamento.versao });
  assert.equal(fora.erro, 'treinoZonaSegura');
  g.levar(p, lugar('inicial'));
  // Mochila acima da carga sem treino: o limite fica retido, como ao tirar o extensor.
  const semTreino = VOCACOES.goku.atributos(80).capacity;
  p.inventory.food = Math.ceil(semTreino * 1.05 / CONFIG.itemWeights.food);
  assert.ok(bagWeight(p.inventory) > semTreino);
  const r = alterarTreinamento(p, { operacao:'resetarTecnica', tecnica:'atributos', versao:p.treinamento.versao });
  assert.equal(r.ok, true);
  assert.deepEqual(p.treinamento.ranks, { 'skill:heal:cura':1 });
  assert.equal(r.treinamento.investidos, 1);
  assert.equal(p.stats.hp, VOCACOES.goku.atributos(80).hp);
  assert.equal(p.hp, p.stats.hp);
  assert.equal(p.ki, p.stats.ki);
  assert.ok(p.stats.capacity >= bagWeight(p.inventory) - 1e-9);
  p.inventory.food = 0;
  g.tick(0.05);
  assert.equal(alterarTreinamento(p, { operacao:'resetarTecnica', tecnica:'atributos', versao:p.treinamento.versao }).erro, 'treinoSemRanks');
});

test('defesa e velocidade treinadas mudam o dano recebido e o deslocamento no jogo', () => {
  const g = new Game({ populate:false, now:1000 });
  const comum = g.addPlayer('a', 'A', { level:300, inventory:{}, mercadoId:'a' });
  const treinado = g.addPlayer('b', 'B', { level:300, bestiarioAbates:muitosPontos, inventory:{}, mercadoId:'b' });
  maximizar(treinado, ['defesa', 'velocidade']);
  for (const p of [comum, treinado]) { g.levar(p, lugar('inicial')); p.x += 300; p.y += 40 * (p === comum ? 1 : -1); p.seguroAte = 0; }
  const mob = g.addMob('inseto', comum.x + 50, comum.y, comum.area);
  const vidaComum = comum.hp, vidaTreinado = treinado.hp;
  assert.ok(g.hit(mob, comum, 5000));
  assert.ok(g.hit(mob, treinado, 5000));
  const danoComum = vidaComum - comum.hp, danoTreinado = vidaTreinado - treinado.hp;
  assert.ok(danoTreinado < danoComum, `${danoTreinado} < ${danoComum}`);
  const fator = d => 100 / (100 + d * 3);
  // O dano é arredondado para inteiro: a proporção bate com a fórmula de defesa até esse arredondamento.
  assert.ok(Math.abs(danoTreinado / danoComum - fator(treinado.stats.defense) / fator(comum.stats.defense)) < 2e-3);

  for (const p of [comum, treinado]) { p.input = { x:1, y:0 }; p.inputAt = g.time; p.hp = p.stats.hp; }
  const inicio = [comum.x, treinado.x];
  g.tick(0.1);
  const andouComum = comum.x - inicio[0], andouTreinado = treinado.x - inicio[1];
  perto(andouTreinado - andouComum, 25 * 0.1, 'diferença de deslocamento');
});

test('API compra atributos, valida no servidor e preserva os bônus ao reconectar', async () => {
  const app = await createGameServer({ port:0, dataDir:null });
  const base = 'http://127.0.0.1:' + app.port;
  try {
    const { token, playerId } = await criarSessaoTeste(base, 'Treino atributos');
    let p = app.game.players.get(playerId);
    p.connected = true;
    p.bestiarioAbates['inicial:inseto'] = 5000;
    const acao = async dados => (await postTeste(base, 'hud', { aba:'treinamento', versao:p.treinamento.versao, ...dados }, token)).dados;
    const vida = { operacao:'comprar', tecnica:'atributos', melhoria:'vida' };
    const painel = await (await fetch(base + '/api/bestiario', { headers:{ Authorization:'Bearer ' + token } })).json();
    assert.deepEqual(painel.treinamento.atributos.map(a => a.id), ATRIBUTOS_TREINO);
    const versao = p.treinamento.versao;
    const concorrentes = await Promise.all([1, 2, 3].map(() => acao({ ...vida, rank:0, versao })));
    assert.equal(concorrentes.filter(r => r.ok).length, 1);
    assert.equal((await acao({ ...vida, rank:1 })).ok, true);
    assert.equal((await acao({ ...vida, rank:2 })).erro, 'treinoSemSaldo');
    const hpTreinado = p.stats.hp;
    assert.equal(hpTreinado, Math.round(VOCACOES.goku.atributos(p.level).hp * 1.04));
    const retorno = await reentrarSessaoTeste(base, token);
    p = app.game.players.get(retorno.playerId);
    assert.equal(p.treinamento.ranks['atributo:vida'], 2);
    assert.equal(p.stats.hp, hpTreinado);
  } finally {
    await app.close();
  }
});

test('aba Treinamento mostra atributo, rank, efeito por rank, total em 5/5, custo e valor real', async () => {
  const g = new Game({ populate:false });
  const p = g.addPlayer('hud', 'Hud', { level:500, bestiarioAbates:{ 'inicial:inseto':10000, 'inicial:passaro':1000 } });
  const criar = (tag, texto = '') => ({
    tag, texto, filhos:[], append(...filhos) { this.filhos.push(...filhos); },
    replaceChildren() { this.filhos = []; }, setAttribute() {}, focus() {}, scrollIntoView() {},
  });
  const painel = criar('section');
  const numero = n => n.toLocaleString('pt-BR');
  const treino = instalarTreinamento({ criar, painel, t:tradutor(), numero,
    comprar: dados => alterarTreinamento(p, dados), atualizarSaldo() {} });
  const [saldo, filtros, lista] = painel.filhos;
  const porEfeito = filtros.filhos[1].filhos[0];
  treino.aplicar(estadoTreinamento(p));
  const grupo = lista.filhos[0];
  assert.equal(grupo.filhos[0].texto, 'Atributos do personagem');
  assert.equal(grupo.filhos[1].filhos[0].filhos[0], 'Treino de atributos');
  // A lista é redesenhada a cada compra: busca o cartão atual em vez de guardar o antigo.
  const linha = id => lista.filhos[0].filhos[1].filhos[1 + ATRIBUTOS_TREINO.indexOf(id)];
  // Cada linha: ícone do atributo, descrição e botão Investir.
  const textos = id => linha(id).filhos.at(-2).filhos.map(f => f.texto);
  const icones = { vida:'vida', kiMaximo:'ki', defesa:'defesa', capacidade:'carga', velocidade:'velocidade' };
  for (const id of ATRIBUTOS_TREINO) assert.equal(linha(id).filhos[0].src, '/assets/treino/atributos/' + icones[id] + '.png', id);
  assert.deepEqual(textos('vida'), ['Vida máxima: +0% → +2%', 'Rank 0/5 · Custo: 1 ponto', '+2% por rank · 5/5: +10%',
    'Atual: 11.098 → 11.320 · em 5/5: 12.208']);
  assert.deepEqual(textos('velocidade').slice(0, 3), ['Velocidade a pé: +0 unidades → +5 unidades', 'Rank 0/5 · Custo: 1 ponto',
    '+5 unidades por rank · 5/5: +25 unidades']);
  assert.match(textos('capacidade')[3], /kg/);
  assert.match(saldo.textContent, /5 disponíveis/);
  for (let i = 0; i < 5; i++) await linha('vida').filhos.at(-1).onclick();
  assert.deepEqual(textos('vida').slice(0, 2), ['Vida máxima: +10% (máximo)', 'Rank 5/5 · Custo: 1 ponto']);
  assert.equal(textos('vida')[3], 'Atual: 12.208');
  assert.equal(linha('vida').filhos.at(-1).disabled, true);
  assert.match(saldo.textContent, /0 disponíveis/);
  assert.equal(p.stats.hp, 12208);
  porEfeito.value = 'atributos';
  porEfeito.onchange();
  assert.equal(lista.filhos.length, 1);
  assert.equal(lista.filhos[0].filhos[1].filhos.length, 1 + ATRIBUTOS_TREINO.length + 1); // Título, 5 linhas, redistribuição.
  porEfeito.value = 'cura';
  porEfeito.onchange();
  assert.ok(!lista.filhos.some(g => g.filhos[0]?.texto === 'Atributos do personagem'));
});
