import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste, postTeste } from './auth-helper.mjs';

test('perfil pelo ranking é autenticado, usa a mesma projeção pública para o dono e terceiros e mostra apenas medalhas destacadas',async()=>{
  const app=await createGameServer({port:0,dataDir:null});
  try {
    const base='http://127.0.0.1:'+app.port;
    const dono=await criarSessaoTeste(base,'Veterano QA');
    const visitante=await criarSessaoTeste(base,'Visitante QA');
    const jogador=app.game.players.get(dono.playerId);
    Object.assign(jogador,{
      connected:true,level:300,forma:'ssj3',skin:'natalino',hp:11,ki:7,zeni:651,
      kills:30,bossKills:2,x:500,y:600,
    });
    jogador.stats.defense=999999;
    const pessoa={personagem:dono.characterId,criadoEm:Date.now()-400*86400000};
    app.eventos.sincronizarCondecoracoes(pessoa);
    assert.equal(app.eventos.perfil(pessoa,'destacar',['service_3_months']).ok,true);
    const consulta={aba:'ranking',operacao:'perfilPublico',id:jogador.mercadoId};
    const anonimato=await postTeste(base,'hud',consulta);
    assert.equal(anonimato.res.status,401);
    const externo=(await postTeste(base,'hud',{...consulta,contaId:dono.conta.id,campos:['ki','inventory','bonusPremium']},visitante.token)).dados;
    const proprio=(await postTeste(base,'hud',consulta,dono.token)).dados;
    assert.deepEqual(proprio,externo);
    assert.deepEqual(Object.keys(externo).sort(),['abates','aparencia','atributos','medalhas','nivel','nome','ok','vocacao']);
    assert.deepEqual(externo.aparencia,{forma:'ssj3',skin:'natalino'});
    assert.deepEqual(Object.keys(externo.atributos).sort(),['ataque','defesa','hp','poder']);
    assert.notEqual(externo.atributos.hp,jogador.hp);
    assert.notEqual(externo.atributos.defesa,jogador.stats.defense);
    assert.deepEqual(externo.abates,{mobs:30,chefes:2});
    assert.deepEqual(externo.medalhas.map(m=>m.id),['service_3_months']);
    assert.equal(Object.hasOwn(externo.medalhas[0],'desbloqueadaEm'),false);

    jogador.godmode=true;
    assert.deepEqual((await postTeste(base,'hud',consulta,visitante.token)).dados,{ok:false});
    jogador.godmode=false;
    await postTeste(base,'auth/voltar',{},dono.token);
    const offline=(await postTeste(base,'hud',consulta,visitante.token)).dados;
    assert.deepEqual(offline.aparencia,{forma:'base',skin:'natalino'});
    assert.deepEqual(offline.medalhas,externo.medalhas);
    assert.deepEqual((await postTeste(base,'hud',{...consulta,id:'__proto__'},visitante.token)).dados,{ok:false});
  } finally { await app.close(); }
});
