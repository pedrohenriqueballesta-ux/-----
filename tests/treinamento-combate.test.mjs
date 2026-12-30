import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { registrarAbateBestiario } from '../public/shared/sistemas/progresso-bestiario.mjs';
import { alterarTreinamento, estadoTreinamento, marcosDaEspecie } from '../public/shared/tecnicas/treinamento.mjs';
import { GALICK, ESTAGIOS_GALICK } from '../public/shared/tecnicas/galick-gun.mjs';
import { CURA, curaPorNivel } from '../public/shared/tecnicas/cura.mjs';
import { duracaoBarreira } from '../public/shared/tecnicas/barreira-ki.mjs';
import { CLONES_BOO, SUPERNOVA_BOO, estagioTecnicasBoo } from '../public/shared/tecnicas/majin-boo.mjs';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste, postTeste, reentrarSessaoTeste } from './auth-helper.mjs';
import { instalarTreinamento } from '../public/render/hud/treinamento-hud.mjs';
import { tradutor } from '../public/client/i18n.mjs';

const hipotese = { 'inicial:inseto': 10000, 'inicial:passaro': 10000, 'inicial:alien': 10000 };
const perto = (obtido, esperado) => assert.ok(Math.abs(obtido - esperado) < 1e-7, `${obtido} != ${esperado}`);
const comprar = (p, tecnica, melhoria) => alterarTreinamento(p, {
  operacao: 'comprar', tecnica, melhoria, rank: p.treinamento.ranks[tecnica + ':' + melhoria] ?? 0,
  versao: p.treinamento.versao,
});

test('marcos por espécie somam abates de hunts e não duplicam na reconexão', () => {
  const g = new Game({ populate: false });
  const mob = { area: 'inicial', type: 'inseto' };
  for (const [meta, anterior, total, seguinte, recompensa] of [[1000, 0, 1, 5000, 1], [5000, 1, 2, 10000, 2], [10000, 2, 4, null, 0]]) {
    const p = g.addPlayer('p' + meta, 'Teste', { bestiarioAbates:{ 'inicial:inseto': meta - 2, 'media:inseto': 1 } });
    assert.equal(estadoTreinamento(p).ganhos, anterior);
    registrarAbateBestiario(p, mob);
    assert.equal(estadoTreinamento(p).ganhos, total);
    assert.deepEqual(marcosDaEspecie(meta), { abates: meta, pontos: total, proximo: seguinte, recompensa });
    const restaurado = g.addPlayer('r' + meta, 'Retorno', g.exportPlayer(p));
    assert.equal(estadoTreinamento(restaurado).disponiveis, total);
    if (meta === 10000) {
      registrarAbateBestiario(restaurado, mob);
      assert.equal(restaurado.bestiarioAbates['inicial:inseto'], 10000);
      assert.equal(estadoTreinamento(restaurado).ganhos, 4);
    }
  }
});

test('API valida saldo, técnica, rank e reenvios, preserva ranks ao reconectar e devolve pontos na zona segura', async () => {
  const app = await createGameServer({ port: 0, dataDir: null });
  const base = 'http://127.0.0.1:' + app.port;
  try {
    assert.equal((await postTeste(base, 'hud', { aba:'treinamento', operacao:'comprar' })).res.status, 401);
    const { token, playerId } = await criarSessaoTeste(base, 'Guerreiro treino');
    let p = app.game.players.get(playerId);
    p.connected = true;
    p.bestiarioAbates['inicial:inseto'] = 1000;
    const painel = async () => (await fetch(base + '/api/bestiario', { headers:{ Authorization:'Bearer ' + token } })).json();
    const acao = async (dados, versao = p.treinamento.versao) => (await postTeste(base, 'hud', { aba:'treinamento', versao, ...dados }, token)).dados;
    const cura = { operacao:'comprar', tecnica:'skill:heal', melhoria:'cura', rank:0 };
    const antes = await painel();
    assert.equal(antes.treinamento.disponiveis, 1);
    assert.ok(antes.treinamento.tecnicas.some(t => t.id === 'skill:heal'));
    const kame = antes.treinamento.tecnicas.find(t => t.id === 'skill:kame');
    assert.equal(kame.liberada, false);
    assert.equal(kame.nivelMinimo, CONFIG.skills.kame);
    assert.deepEqual(kame.melhorias.map(m => m.id), ['dano','ki','recarga']);
    assert.ok(!antes.treinamento.tecnicas.some(t => t.id === 'skill:galick'));
    assert.equal(antes.inimigos.find(m => m.id === 'inicial:inseto').progresso.proximo, 5000);
    assert.equal((await acao({ ...cura, tecnica:'skill:kame', melhoria:'dano' })).erro, 'treinoBloqueado');
    assert.equal((await acao({ ...cura, melhoria:'dano' })).erro, 'treinoMelhoriaInvalida');
    const versao = p.treinamento.versao;
    const concorrentes = await Promise.all([acao(cura, versao), acao(cura, versao), acao({ ...cura, melhoria:'ki' }, versao)]);
    assert.equal(concorrentes.filter(r => r.ok).length, 1);
    assert.ok(concorrentes.filter(r => !r.ok).every(r => r.erro === 'treinoDesatualizado'));
    assert.equal((await acao({ ...cura, melhoria:'recarga' })).erro, 'treinoSemSaldo');
    assert.equal((await painel()).treinamento.investidos, 1);

    const retorno = await reentrarSessaoTeste(base, token);
    p = app.game.players.get(retorno.playerId);
    p.connected = true;
    assert.equal((await painel()).treinamento.disponiveis, 0);
    assert.equal((await painel()).treinamento.investidos, 1);
    p.bestiarioAbates = { ...hipotese };
    for (let rank = p.treinamento.ranks['skill:heal:cura'] ?? 0; rank < 5; rank++)
      assert.equal((await acao({ ...cura, rank })).ok, true);
    assert.equal((await acao({ ...cura, rank:5 })).erro, 'treinoRankMaximo');
    app.game.levar(p, lugar('inicial'));
    p.x += 180;
    assert.equal((await acao({ operacao:'resetar' })).erro, 'treinoZonaSegura');
    app.game.levar(p, lugar('inicial'));
    const reset = await acao({ operacao:'resetar' });
    assert.equal(reset.ok, true);
    assert.equal(reset.treinamento.disponiveis, 12);
    assert.equal(reset.treinamento.investidos, 0);
    assert.equal((await acao(cura, versao)).erro, 'treinoDesatualizado');
    assert.equal((await painel()).treinamento.investidos, 0);
  } finally {
    await app.close();
  }
});

test('Galick Gun mantém dano, Ki e recarga do treino ao evoluir de estágio', () => {
  const g = new Game({ populate:false, now:1000 });
  let p = g.addPlayer('vegeta', 'Vegeta', { vocacao:'vegeta', level:ESTAGIOS_GALICK[0].nivel, bestiarioAbates:hipotese });
  for (const efeito of ['dano', 'ki', 'recarga']) assert.ok(comprar(p,'skill:galick',efeito).ok);
  const save = g.exportPlayer(p);
  for (const estagio of [ESTAGIOS_GALICK[0], ESTAGIOS_GALICK.at(-1)]) {
    p = g.addPlayer('vegeta-' + estagio.versao, 'Vegeta', { ...save, level:estagio.nivel });
    g.levar(p, lugar('inicial'));
    p.x += 180;
    const mob = g.addMob('inseto', p.x + 70, p.y, p.area);
    p.targetId = mob.id;
    const ki = p.ki;
    assert.ok(g.cast(p,'galick').ok);
    assert.equal(p.charge.versao, estagio.versao);
    perto(ki - p.ki, GALICK.custo * .98);
    perto(p.galickReady - g.time, GALICK.recarga * .98);
    g.time = p.charge.until;
    g.atualizarCargaGalick(p);
    const efeito = g.kamehamehas.find(e => e.galick && e.owner === p.id);
    perto(efeito.damage, p.stats.attack * GALICK.dano * 1.02);
  }
});

test('redistribuir uma técnica devolve só os pontos dela e rejeita reenvio', async () => {
  const app = await createGameServer({ port:0, dataDir:null });
  const base = 'http://127.0.0.1:' + app.port;
  try {
    const { token, playerId } = await criarSessaoTeste(base, 'Redistribuicao');
    const p = app.game.players.get(playerId);
    p.connected = true;
    p.bestiarioAbates['inicial:inseto'] = 10000;
    for (const [tecnica, melhoria] of [['skill:heal','cura'], ['skill:heal','ki'], ['skill:basic','dano']])
      assert.ok(comprar(p,tecnica,melhoria).ok);
    const reset = async (tecnica, versao = p.treinamento.versao) =>
      (await postTeste(base,'hud',{ aba:'treinamento', operacao:'resetarTecnica', tecnica, versao },token)).dados;
    app.game.levar(p,lugar('inicial'));
    p.x += 180;
    assert.equal((await reset('skill:heal')).erro,'treinoZonaSegura');
    app.game.levar(p,lugar('inicial'));
    assert.equal((await reset(undefined)).erro,'treinoMelhoriaInvalida');
    const versao = p.treinamento.versao;
    const primeira = await reset('skill:heal',versao);
    assert.equal(primeira.ok,true);
    assert.equal(primeira.treinamento.disponiveis,3);
    assert.deepEqual(p.treinamento.ranks,{'skill:basic:dano':1});
    assert.ok(comprar(p,'skill:heal','recarga').ok);
    assert.equal((await reset('skill:heal',versao)).erro,'treinoDesatualizado');
    const retorno = await reentrarSessaoTeste(base,token);
    const restaurado = app.game.players.get(retorno.playerId);
    assert.deepEqual(restaurado.treinamento.ranks,{'skill:heal:recarga':1,'skill:basic:dano':1});
    assert.equal(estadoTreinamento(restaurado).disponiveis,2);
  } finally {
    await app.close();
  }
});

test('todas as vocações treinam habilidades comuns e apenas as exclusivas da própria vocação', () => {
  const exclusivas = { goku:'kame', vegeta:'galick', boo:'supernova', piccolo:'makankosappo' };
  const comuns = ['skill:basic', 'skill:heal', 'skill:ki'];
  for (const [vocacao, exclusiva] of Object.entries(exclusivas)) {
    function lutar(treinado) {
      const g = new Game({ populate:false, now:1000 });
      const p = g.addPlayer(vocacao, vocacao, { vocacao, level:300, bestiarioAbates:hipotese });
      const tecnicas = estadoTreinamento(p).tecnicas;
      assert.deepEqual(tecnicas.filter(t => t.comum).map(t => t.id).sort(), comuns);
      assert.ok(tecnicas.some(t => t.id === 'skill:' + exclusiva && !t.comum));
      if (treinado) {
        for (const outra of Object.values(exclusivas).filter(id => id !== exclusiva)) {
          assert.equal(comprar(p,'skill:' + outra,'dano').erro, 'treinoBloqueado');
        }
        for (let rank = 0; rank < 5; rank++) assert.ok(comprar(p,'skill:basic','dano').ok);
        assert.ok(comprar(p,'skill:basic','recarga').ok);
        assert.ok(comprar(p,'skill:' + exclusiva,'dano').ok);
      }
      g.levar(p, lugar('inicial'));
      p.x += 180;
      const alvo = g.addMob('inseto', p.x + 40, p.y, p.area);
      alvo.hp = alvo.maxHp = 100000;
      p.targetId = alvo.id;
      assert.ok(g.cast(p,'basic').ok);
      perto(p.basicReady - g.time, .45 * (treinado ? .98 : 1));
      if (p.charge) {
        g.time = p.charge.until;
        g.updatePlayer(p, 0);
      }
      return alvo.maxHp - alvo.hp;
    }
    const original = lutar(false);
    const treinado = lutar(true);
    assert.ok(original > 0, vocacao);
    assert.ok(treinado > original, vocacao);
    assert.ok(Math.abs(treinado - original * 1.10) <= 1, vocacao);
  }
});

test('God Mode permite ver as melhorias mas não altera o nível necessário para comprar', () => {
  const g = new Game({ populate:false });
  const p = g.addPlayer('dev','Vegeta',{ vocacao:'vegeta', level:1, bestiarioAbates:hipotese });
  assert.ok(g.action(p.id, { type:'godmode' }).ok);
  assert.ok(p.level >= CONFIG.skills.galick);
  const galick = () => estadoTreinamento(p).tecnicas.find(t => t.id === 'skill:galick');
  assert.equal(galick().liberada, false);
  assert.equal(comprar(p,'skill:galick','recarga').erro, 'treinoBloqueado');
  assert.ok(g.action(p.id, { type:'godmode' }).ok);
  p.level = CONFIG.skills.galick;
  assert.equal(galick().liberada, true);
  assert.ok(comprar(p,'skill:galick','recarga').ok);
});

test('cura, absorção e duração alteram efeitos reais, inclusive invocações', () => {
  const g = new Game({ populate:false, now:1000 });
  const p = g.addPlayer('goku','Goku',{ level:50, bestiarioAbates:hipotese });
  g.levar(p,lugar('inicial'));
  p.x += 180;
  for (const efeito of ['cura','ki','recarga']) assert.ok(comprar(p,'skill:heal',efeito).ok);
  for (const efeito of ['absorcao','duracao']) assert.ok(comprar(p,'skill:barrier',efeito).ok);
  const cura = curaPorNivel(p.level), ki = p.ki;
  const vida = p.hp = p.stats.hp * .2;
  assert.ok(g.cast(p,'heal').ok);
  perto(p.hp - vida, p.stats.hp * cura.percentual * 1.02);
  perto(ki - p.ki, cura.custo * .98);
  perto(p.healReady - g.time, CURA.cooldown * .98);
  assert.ok(g.cast(p,'barrier').ok);
  perto(p.barrierUntil - g.time, duracaoBarreira(p.forma,p.vocacao) * 1.02);
  perto(p.barrierReady - p.barrierUntil, CONFIG.skillCooldowns.barrier);
  p.seguroAte = 0;
  const antes = p.hp, bruto = 1000;
  assert.ok(g.hit(null,p,bruto));
  assert.equal(antes - p.hp, Math.round(bruto * (1 - .72 * 1.02) * 100 / (100 + p.stats.defense * 3)));

  const boo = g.addPlayer('boo','Boo',{ vocacao:'boo', level:60, bestiarioAbates:hipotese });
  for (const efeito of ['dano','duracao']) assert.ok(comprar(boo,'skill:cloneSummoning',efeito).ok);
  const carga = { id:'teste-clone', forma:'base', direction:{x:1,y:0}, started:g.time, until:g.time + 1 };
  g.combateBoo.materializar(boo,carga,[{planet:boo.planet,area:boo.area,x:boo.x,y:boo.y}]);
  const [clone] = g.combateBoo.clones.values();
  perto(clone.expiresAt - clone.activeAt, CLONES_BOO.duracao * 1.02);
  perto(clone.ataque, boo.stats.attack * CLONES_BOO.dano * 1.02);
});

test('painel do treino atualiza saldo, prévia e disponibilidade após compra, recarga e reset', async () => {
  const g = new Game({ populate:false });
  const p = g.addPlayer('hud','Teste',{ bestiarioAbates:{ 'inicial:inseto':1000 } });
  const criar = (tag, texto = '') => ({
    tag, texto, filhos:[], append(...filhos) { this.filhos.push(...filhos); },
    replaceChildren() { this.filhos = []; }, setAttribute() {},
    focus() { this.focado = true; }, scrollIntoView() { this.rolou = true; },
  });
  const painel = criar('section');
  let perguntas = [], resposta = false;
  const confirmar = async pedido => { perguntas.push(pedido.texto); return resposta; };
  const treino = instalarTreinamento({ criar, painel, t:tradutor(), numero:String, confirmar,
    comprar: dados => alterarTreinamento(p, dados), atualizarSaldo() {} });
  const [saldo, filtros, lista, rodape] = painel.filhos;
  const [porTecnica, porEfeito] = filtros.filhos.map(label => label.filhos[0]);
  const reset = rodape.filhos[0];
  const grupo = titulo => lista.filhos.find(g => g.filhos[0]?.texto === titulo);
  const primeiraMelhoria = () => grupo('Habilidades comuns').filhos[1].filhos[1];
  const botao = () => primeiraMelhoria().filhos[1];
  const bonus = () => primeiraMelhoria().filhos[0].filhos[0].texto;
  treino.focar('skill:basic');
  treino.aplicar(estadoTreinamento(p));
  assert.equal(lista.filhos[0].filhos[0].texto, 'Atributos do personagem');
  assert.ok(grupo('Habilidades comuns'));
  const ataqueBasico = grupo('Habilidades comuns').filhos.find(cartao => cartao.filhos[0]?.filhos[1] === 'Ataque básico');
  assert.ok(ataqueBasico?.focado && ataqueBasico.rolou);
  const kame = grupo('Habilidades da vocação').filhos.find(cartao => cartao.filhos[0]?.filhos[1] === 'Kamehameha');
  assert.match(kame.filhos[1].texto, /nível 80/);
  assert.equal(kame.filhos[2].filhos[1].disabled, true);
  assert.equal(kame.filhos[2].filhos[0].filhos[0].texto, 'Dano: +0% → +2%');
  assert.match(saldo.textContent, /1 disponíveis/);
  assert.equal(bonus(), 'Cura: +0% → +2%');
  await botao().onclick();
  assert.match(saldo.textContent, /0 disponíveis/);
  assert.equal(bonus(), 'Cura: +2% → +4%');
  assert.equal(botao().disabled, true);
  porTecnica.value = 'investida';
  porTecnica.onchange();
  assert.equal(lista.filhos.length, 1);
  assert.equal(lista.filhos[0].filhos.length, 2);
  porEfeito.value = 'cura';
  porEfeito.onchange();
  assert.equal(primeiraMelhoria().filhos[0].filhos[0].texto, 'Cura: +2% → +4%');
  assert.equal(lista.filhos[0].filhos[1].filhos.length, 3); // Título, melhoria de cura e redistribuição.
  porEfeito.value = 'dano';
  porEfeito.onchange();
  assert.equal(lista.filhos[0].texto, 'Nenhuma técnica corresponde aos filtros.');
  treino.focar('skill:basic');
  assert.equal(porTecnica.value, '');
  assert.equal(porEfeito.value, '');
  treino.reiniciar();
  treino.aplicar(estadoTreinamento(p));
  assert.equal(bonus(), 'Cura: +2% → +4%');

  g.levar(p, lugar('inicial'));
  p.x += 180;
  treino.aplicar(estadoTreinamento(p));
  assert.equal(reset.disabled, true);
  g.levar(p, lugar('inicial'));
  treino.zonaSegura(true);
  assert.equal(reset.disabled, false);
  await reset.onclick();
  assert.equal(bonus(), 'Cura: +2% → +4%');   // Cancelou: nada muda.
  resposta = true;
  await reset.onclick();
  assert.match(perguntas.at(-1), /recuperar 1 ponto/);
  assert.equal(bonus(), 'Cura: +0% → +2%');
  assert.match(saldo.textContent, /1 disponíveis/);
  await botao().onclick();
  const resetTecnica = grupo('Habilidades comuns').filhos[1].filhos.at(-1).filhos[0];
  await resetTecnica.onclick();
  assert.match(perguntas.at(-1), /Cura de Vida.*recuperar 1 ponto/);
  assert.equal(bonus(), 'Cura: +0% → +2%');
  assert.match(saldo.textContent, /1 disponíveis/);
});

test('o bônus de dano da Supernova vale para cada pulso do efeito persistente', () => {
  const g = new Game({ populate:false, now:1000 });
  const p = g.addPlayer('boo','Boo',{ vocacao:'boo', level:100, bestiarioAbates:hipotese });
  assert.ok(comprar(p, 'skill:supernova', 'dano').ok);
  g.levar(p, lugar('inicial'));
  p.x += 180;
  const alvo = g.addMob('inseto', p.x + 60, p.y, p.area);
  alvo.hp = alvo.maxHp = 100000;
  p.targetId = alvo.id;
  assert.ok(g.cast(p, SUPERNOVA_BOO.id).ok);
  g.time = p.charge.until;
  g.combateBoo.atualizarCarga(p);
  const [efeito] = g.combateBoo.efeitos.values();
  const dano = Math.round(p.stats.attack * estagioTecnicasBoo('base').danoNova * 1.02 * 100 / (100 + alvo.defesa * 3));
  g.time = efeito.started + SUPERNOVA_BOO.pulsoInicial + SUPERNOVA_BOO.intervalo;
  g.combateBoo.atualizarEfeitos(0);
  assert.equal(efeito.pulsos, 2);
  assert.equal(alvo.hp, 100000 - dano * 2);
});
