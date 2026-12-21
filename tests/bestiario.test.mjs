import {criarSessaoTeste, postTeste, reentrarSessaoTeste} from './auth-helper.mjs';
﻿import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { listarTasks, tasksHunt } from '../public/shared/sistemas/tasks-hunt.mjs';
import { dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { CHEFES_PESSOAIS_BESTIARIO, registrarAbateBestiario } from '../public/shared/sistemas/progresso-bestiario.mjs';
import { bestiarioDoPersonagem, criarBestiario } from '../public/shared/sistemas/bestiario.mjs';
import { mobStats, janelaRenascimento } from '../public/shared/nucleo/enemies.mjs';
import { areaPorId, lugar } from '../public/shared/nucleo/config.mjs';
import { RECOMPENSAS_MOBS, TIPOS_CHEFE, faixaZeniMob, fracaoCristalAzul } from '../public/shared/sistemas/recompensas-mobs.mjs';
import { huntInstanciada } from '../public/shared/mundo/instancias.mjs';
import { createGameServer } from '../server.mjs';
import { fichasMaisPertoDoPonto, textoAcompanhamentoBestiario } from '../public/render/hud/bestiario.mjs';
import { marcosDaEspecie } from '../public/shared/tecnicas/treinamento.mjs';
import { CATEGORIA_DO_CHEFE, CATEGORIAS_CHEFE } from '../public/shared/sistemas/sorteio-chefes.mjs';
import { abrirHunts } from './_instancias.mjs';

test('catálogo cobre todas as espécies/locais do mundo, inclusive chefes ainda mortos', () => {
  const g=abrirHunts(new Game()),catalogo=criarBestiario(g.mobs.values());
  const especies=new Set([...g.mobs.values()].map(m=>m.area+':'+m.type));
  assert.deepEqual(new Set(catalogo.map(m=>m.id)),especies);
  // 47: o Yamcha comum saiu do Vale da Cachoeira; a ficha do chefe de task (yamchaBoss) vem de CHEFES_PESSOAIS_BESTIARIO.
  assert.equal(catalogo.length,47);
  assert.ok(!catalogo.some(m=>m.tipo==='yamcha'),'Yamcha só como chefe de task');
  assert.ok(!catalogo.some(m=>m.tipo==='oozaruSuper'),'espécie reservada não aparece como encontrada no mundo');
  for(const m of catalogo){
    const stats=mobStats(m.tipo,m.area);assert.equal(m.hp,stats.hp);assert.equal(m.ataque,stats.attack);assert.equal(m.defesa,stats.defesa);assert.equal(m.xp,stats.xp);
    assert.equal(m.nivel,stats.level,'nível-base usado pela redução de XP');
    assert.deepEqual(m.recomendado,areaPorId(m.area).nivel);
    const respawn = janelaRenascimento(m.tipo, m.area);
    // Chefe por tempo: aparece por sorteio da hora de caça, sem tempo de renascimento.
    if (CATEGORIA_DO_CHEFE[m.tipo]) { assert.equal(m.renascimento,null); assert.equal(m.aparecimento.chance,CATEGORIAS_CHEFE[CATEGORIA_DO_CHEFE[m.tipo]].chance); }
    else if (m.chefeDeTask) assert.equal(m.renascimento,null);
    else assert.deepEqual(m.renascimento,[respawn.minimo,respawn.maximo]);
  }
  const freeza=catalogo.find(m=>m.tipo==='freezaBoss');assert.ok(freeza.raro);assert.match(freeza.observacoes.join(' '),/40%/);
  for(const m of g.mobs.values())m.hp=1;
  assert.deepEqual(criarBestiario(g.mobs.values()),catalogo,'HP atual não contamina atributos de referência');
});

test('drops e Zeni do catálogo mostram recompensas e chances do servidor', () => {
  assert.deepEqual(RECOMPENSAS_MOBS,{zeniMinimo:3,zeniVariacao:4,fracaoCristal:.16,chanceSemente15:.008});
  assert.deepEqual(faixaZeniMob(25),[4,7]);
  assert.deepEqual(faixaZeniMob(100),[10,13]);
  assert.deepEqual(faixaZeniMob(150,true),[278,278]);
  const g=abrirHunts(new Game()),catalogo=criarBestiario(g.mobs.values());
  for(const m of catalogo){
    assert.deepEqual(m.zeni,faixaZeniMob(m.nivel,m.raro));
    assert.deepEqual(m.drops.slice(0,2).map(d=>d.item),['cristal-azul','seed15']);
    // Jarra Selada (19/12/2026): o Fragmento de Selo vem logo depois, em todo mob comum de hunt.
    const fragmento = m.drops[2]?.item === 'fragmento-selo' ? 1 : 0;
    assert.equal(fragmento, Number(!m.raro && !TIPOS_CHEFE.has(m.tipo) && huntInstanciada(m.area)), m.id);
    if (fragmento) assert.equal(m.drops[2].chance, .01);
    assert.deepEqual(m.drops.slice(2 + fragmento),dropsEspecificos(m.tipo));
    assert.equal(m.drops[0].fracaoLoot,fracaoCristalAzul(m.tipo));
    assert.equal(m.drops.filter(d => d.item === 'cristal-azul').length,1);
    assert.equal(m.drops[1].chance,.008);
  }
});

test('Porunga BOSS e Oozaru Dourado pagam a recompensa exibida e garantem materiais mesmo com sorteio alto', () => {
  for (const [tipo, area, materiais] of [
    ['boss', 'dificil', ['cristal-esmeralda', 'garra-porunga']],
    ['oozaruDourado', 'vegeta-lava', ['cristal-vermelho', 'pele-oozaru', 'presa-oozaru']],
  ]) {
    const game = new Game({ now: 1000, populate: false, random: () => .999 });
    const p = game.addPlayer('teste', 'Teste');
    game.levar(p, lugar(area));
    p.x += 180;
    const chefe = game.addMob(tipo, p.x + 50, p.y, area);
    chefe.raro = true;
    const [ficha] = criarBestiario([chefe]);
    assert.ok(ficha.zeni[0] > faixaZeniMob(chefe.level)[1]);
    assert.ok(ficha.drops.some(d => d.chance < 1 && d.chance > .05 &&
      ['capa-piccolo','armadura-vegeta'].includes(d.item)));
    assert.equal(ficha.abatesParaDrops, 1);
    const saldo = p.zeni, antes = { ...p.inventory };
    assert.equal(game.hit(p, chefe, 1e7), true);
    assert.deepEqual(bestiarioDoPersonagem([ficha], p)[0].drops, ficha.drops);
    assert.equal(p.zeni - saldo, ficha.zeni[0]);
    assert.ok(game.events.some(e => e.type === 'message' && e.text.includes(ficha.zeni[0].toLocaleString('pt-BR') + ' Zeni')));
    for (const item of materiais) {
      assert.equal(ficha.drops.find(d => d.item === item).chance, 1);
      assert.equal((p.inventory[item] || 0) - (antes[item] || 0), 1);
    }
  }
});

test('API oculta atributos e chances até os abates exigidos e separa personagens e hunts', async () => {
  const app = await createGameServer({ port: 0, dataDir: null });
  try {
    const base = 'http://127.0.0.1:' + app.port;
    const catalogo = criarBestiario([...app.game.mobsDoMundo(), ...CHEFES_PESSOAIS_BESTIARIO]);
    const r = await fetch(base + '/api/bestiario');
    assert.equal(r.status, 401);
    const sessao = await criarSessaoTeste(base, 'Bestiario');
    const outraSessao = await criarSessaoTeste(base, 'Outra Ficha');
    const p = app.game.players.get(sessao.playerId);
    const chave = 'inicial:inseto';
    const headers = token => ({ Authorization: 'Bearer ' + token });
    async function carregar(token = sessao.token) {
      const resposta = await fetch(base + '/api/bestiario', { headers: headers(token) });
      assert.equal(resposta.status, 200);
      assert.equal(resposta.headers.get('cache-control'), 'no-store');
      const { inimigos, chefes, revisao } = await resposta.json();
      assert.deepEqual(inimigos.map(m => m.id), catalogo.filter(m => !m.chefe).map(m => m.id));
      // O Rei Piccolo da Jarra Selada entra à parte, com a força do nível de quem consulta (tests/bosstiario.test.mjs).
      assert.deepEqual(chefes.map(m => m.id).filter(id => id !== 'jarra-selada:reiPiccolo'), catalogo.filter(m => m.chefe).map(m => m.id));
      assert.equal(chefes.filter(m => m.id === 'jarra-selada:reiPiccolo').length, 1);
      for (const m of inimigos) {
        assert.ok(!('x' in m) && !('y' in m) && !('inventory' in m));
      }
      return { inimigos, ficha: inimigos.find(m => m.id === chave), revisao };
    }
    const { ficha: bloqueada } = await carregar();
    assert.deepEqual(Object.keys(bloqueada).sort(), [
      'abates', 'abatesParaDrops', 'id', 'local', 'nome', 'nomePlaneta', 'planeta', 'progresso', 'recomendado', 'tipo'
    ]);
    assert.equal(bloqueada.abates, 0);
    assert.equal(bloqueada.abatesParaDrops, 50);

    app.game.levar(p, lugar('inicial'));
    p.x += 180;
    const mob = app.game.addMob('inseto', p.x + 50, p.y, p.area);
    function abater(atacante = p) {
      mob.hp = mob.maxHp;
      assert.equal(app.game.hit(atacante, mob, 1e7, { credito: p }), true);
      assert.equal(mob.hp, 0);
    }
    p.godmode = true;
    abater();
    p.godmode = false;
    mob.teste = true;
    abater();
    mob.teste = false;
    assert.equal((await carregar()).ficha.abates, 0);

    abater({ ...p, id: 'clone-de-teste' });
    const { ficha: revelada, revisao } = await carregar();
    assert.equal(revelada.abates, 1);
    assert.equal(revisao, 1);
    assert.equal(revelada.hp, mob.maxHp);
    assert.equal(revelada.ataque, mob.attack);
    assert.ok(!('drops' in revelada));
    assert.equal((await carregar(outraSessao.token)).ficha.abates, 0);
    assert.ok((await carregar()).inimigos.filter(m => m.tipo === mob.type && m.id !== chave).every(m => !m.abates));

    for (let i = 1; i < 49; i++) abater();
    const { ficha: quase } = await carregar();
    assert.equal(quase.abates, 49);
    assert.ok(!('drops' in quase));

    abater();
    const { ficha: completa } = await carregar();
    assert.equal(completa.abates, 50);
    assert.deepEqual(completa.drops, catalogo.find(m => m.id === chave).drops);

    const salvo = JSON.parse(JSON.stringify(app.game.exportPlayer(p)));
    const restaurado = new Game({ populate: false }).addPlayer('restaurado', p.name, salvo);
    assert.deepEqual(bestiarioDoPersonagem(catalogo, restaurado).find(m => m.id === chave), completa);
  } finally {
    await app.close();
  }
});

test('God Mode de desenvolvimento revela Broly e Rei Vegeta e avança a task da Grande Cratera', () => {
  const g = new Game({ populate:false, random:()=>.5, beneficiosDeTeste:true });
  const task = tasksHunt().find(t => t.area === 'vegeta-cratera');
  const p = g.addPlayer('p', 'Teste', { level:1, godmodeOptions:{ level:task.nivel, cooldownNormal:true, hpInfinite:false, kiInfinite:false } });
  assert.ok(g.action(p.id, { type:'godmode' }).ok);
  assert.equal(p.levelReal, 1);
  assert.ok(g.action(p.id, { type:'aceitarTask', id:task.id }).ok);
  g.levar(p, lugar(task.area));
  p.x += 180;

  function abater(tipo, flags = {}) {
    const mob = Object.assign(g.addMob(tipo, p.x + 60, p.y, p.area), flags);
    assert.ok(g.hit(p, mob, 1e8));
    assert.equal(mob.hp, 0);
    return mob;
  }
  const broly = abater('broly'), reiVegeta = abater('reiVegeta');
  abater('broly', { teste:true });
  abater('freezaBoss', { raro:true, invocacaoDeTeste:true });
  const freeza = abater('freezaBoss', { raro:true });
  const catalogo = criarBestiario([broly, reiVegeta, freeza]);
  const conferir = personagem => {
    const fichas = bestiarioDoPersonagem(catalogo, personagem);
    assert.equal(fichas.length, 3);
    for (const ficha of fichas) {
      assert.equal(ficha.abates, 1, ficha.nome);
      assert.ok(ficha.hp > 0, ficha.nome);
    }
    assert.equal(listarTasks(personagem).find(t => t.id === task.id).progresso, 1);
  };
  conferir(p);
  const voltou = g.addPlayer('volta', p.name, g.exportPlayer(p));
  conferir(voltou);
  assert.ok(g.action(voltou.id, { type:'godmode' }).ok);
  assert.equal(voltou.level, 1);
  conferir(voltou);
});

test('chefes de saga com vitória antiga ficam completos mesmo em saves sem contagem', () => {
  const g = new Game({ populate: false });
  const p = g.addPlayer('antigo', 'Antigo', { sagaCell: { etapa: 4 }, sagaAndroides: { venceuInfernal: true } });
  const catalogo = criarBestiario(CHEFES_PESSOAIS_BESTIARIO);
  const fichas = bestiarioDoPersonagem(catalogo, p);
  assert.equal(fichas.filter(m => m.tipo === 'cellSemiperfeito' && m.drops).length, 2);
  assert.ok(fichas.find(m => m.tipo === 'c17Infernal').drops);
  assert.equal(fichas.find(m => m.tipo === 'cellPerfeito').abates, 0);
  assert.equal(fichas.find(m => m.tipo === 'superC17').abatesParaDrops, 1);
});

test('subchefes revelam a ficha completa no primeiro abate', () => {
  const game = new Game({ populate: false });
  const p = game.addPlayer('teste', 'Teste');
  game.levar(p, lugar('media'));
  p.x += 180;
  const mob = game.addMob('subboss', p.x + 50, p.y, p.area);
  const catalogo = criarBestiario([mob]);
  const [bloqueada] = bestiarioDoPersonagem(catalogo, p);
  assert.ok(!('hp' in bloqueada) && !('drops' in bloqueada));
  assert.equal(game.hit(p, mob, 1e7), true);
  const [revelada] = bestiarioDoPersonagem(catalogo, p);
  assert.equal(revelada.abates, 1);
  assert.equal(revelada.hp, mob.maxHp);
  assert.deepEqual(revelada.drops, catalogo[0].drops);
});

test('filtro ordena por abates restantes, reúne a espécie e exclui fichas concluídas', () => {
  const ficha = (id,tipo,abates) => ({ id, tipo, progresso:marcosDaEspecie(abates) });
  const fichas = [ficha('a:alien','alien',4900),ficha('b:inseto','inseto',995),ficha('c:inseto','inseto',995),
    ficha('d:passaro','passaro',10000),ficha('a:saibaman','saibaman',1001),ficha('b:robo','robo',0)];
  assert.deepEqual(fichasMaisPertoDoPonto(fichas).map(f=>f.id),['b:inseto','a:alien','b:robo','a:saibaman']);
  assert.equal(fichas.length,6);
});

test('acompanha uma espécie por personagem com atualização na HUD e restauração no save', async () => {
  const app = await createGameServer({port:0,dataDir:null});
  try {
    const base = 'http://127.0.0.1:' + app.port;
    const { token, playerId } = await criarSessaoTeste(base,'Rastreio QA');
    const outro = await criarSessaoTeste(base,'Outro Rastreio');
    const p = app.game.players.get(playerId);
    const headers = {Authorization:'Bearer '+token};
    const acompanhar = async id => (await postTeste(base,'hud',{aba:'bestiario',operacao:'acompanhar',id},token)).dados;
    const painel = async (valor=token) => (await fetch(base+'/api/bestiario',{headers:{Authorization:'Bearer '+valor}})).json();
    p.bestiarioAbates['inicial:inseto'] = 4779;
    assert.equal((await acompanhar('inicial:especie-inexistente')).ok,false);
    const seguido = (await acompanhar('inicial:inseto')).acompanhado;
    assert.deepEqual(seguido.progresso,marcosDaEspecie(4779));
    assert.equal((await painel(outro.token)).acompanhado,null);
    registrarAbateBestiario(p,{area:'media',type:'inseto'});
    const controle = new AbortController();
    try {
      const stream = await fetch(base+'/api/events',{headers,signal:controle.signal});
      const reader = stream.body.getReader(), decoder = new TextDecoder();
      let buffer = '';
      do {
        const bloco = await reader.read();
        assert.equal(bloco.done,false);
        buffer += decoder.decode(bloco.value,{stream:true});
      } while (!buffer.includes('data: ') || !buffer.slice(buffer.indexOf('data: ')).includes('\n\n'));
      const snapshot = JSON.parse(buffer.split('data: ')[1].split('\n\n')[0]);
      assert.deepEqual(snapshot.bestiarioAcompanhado.progresso,marcosDaEspecie(4780));
      assert.match(textoAcompanhamentoBestiario(snapshot.bestiarioAcompanhado,'pt-BR'),/4\.780\/5\.000.*faltam 220/);
    } finally {
      controle.abort();
    }
    await reentrarSessaoTeste(base,token);
    assert.equal((await painel()).acompanhado.id,'inicial:inseto');
    assert.equal((await acompanhar('inicial:passaro')).acompanhado.id,'inicial:passaro');
    assert.equal((await acompanhar(null)).acompanhado,null);
    await reentrarSessaoTeste(base,token);
    assert.equal((await painel()).acompanhado,null);
  } finally {
    await app.close();
  }
});
