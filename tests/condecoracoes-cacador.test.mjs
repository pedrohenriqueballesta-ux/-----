import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Eventos } from '../server/eventos/gerenciador.mjs';
import { createGameServer } from '../server.mjs';
import { Armazenamento } from '../server/armazenamento.mjs';
import { Game } from '../public/shared/index.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { abatesCacadorDoSave } from '../public/shared/sistemas/progresso-cacador.mjs';
import { criarSessaoTeste, postTeste, reentrarSessaoTeste } from './auth-helper.mjs';

const marcos=[1000,10000,100000,250000,500000,1000000];
const pessoa=(n,id='guerreiro')=>({personagem:id,estatisticas:{abatesCacador:n}});
const colecao=(eventos,id='guerreiro')=>eventos.perfil({personagem:id}).colecao.filter(d=>d.categoria==='mobs');
const obtidas=lista=>lista.filter(d=>d.obtidas.length).map(d=>d.id);

test('confere os seis PNGs e os IDs oficiais imediatamente antes e no limite de cada marco',async()=>{
  const dir=new URL('../public/assets/condecoracoes/03-cacador-de-monstros/',import.meta.url);
  const manifesto=JSON.parse(await readFile(new URL('manifesto.json',dir),'utf8'));
  assert.deepEqual(manifesto.medalhas.map(d=>d.requisito.quantidade),marcos);
  for(const [i,meta] of marcos.entries()){
    const def=manifesto.medalhas[i], png=await readFile(new URL(def.arquivo,dir));
    assert.deepEqual(png.subarray(0,8),Buffer.from([137,80,78,71,13,10,26,10]));
    assert.equal(png[25],6);
    const eventos=new Eventos({agora:()=>1000});
    eventos.sincronizarCondecoracoes(pessoa(meta-1));
    assert.deepEqual(obtidas(colecao(eventos)),marcos.slice(0,i).map(n=>'hunter_'+n));
    eventos.sincronizarCondecoracoes(pessoa(meta));
    assert.deepEqual(obtidas(colecao(eventos)),marcos.slice(0,i+1).map(n=>'hunter_'+n));
    assert.equal(colecao(eventos)[i].obtidas[0].desbloqueadaEm,1000);
  }
});

test('importa o mínimo verificável do Bestiário e mantém contadores novos em vez de recalcular',()=>{
  const bestiarioAbates={'inicial:inseto':50,'inicial:passaro':20,'dificil:boss':1,'norte:neva':1,'terra-deserto:c20':1};
  assert.equal(abatesCacadorDoSave({kills:1000000,bossKills:800,bestiarioAbates}),70);
  assert.equal(abatesCacadorDoSave({kills:1e6}),0);
  assert.equal(abatesCacadorDoSave({abatesCacador:1234,bestiarioAbates}),1234);
});

function posicionar(game,p){
  game.levar(p,lugar('inicial'));p.x+=170;p.connected=true;
}
function derrotar(game,jogador,tipo='inseto',opcoes={}){
  const mob=game.addMob(tipo,jogador.x+55,jogador.y,'inicial');
  Object.assign(mob,opcoes);
  assert.equal(game.hit(jogador,mob,1e6),true);
  return mob;
}

test('o combate credita uma vez ao jogador registrado, ignorando chefes e abates administrativos',()=>{
  const g=new Game({populate:false}), p=g.addPlayer('p','Guerreiro'), outro=g.addPlayer('outro','Outro');
  posicionar(g,p);posicionar(g,outro);
  const mob=derrotar(g,p);
  assert.equal(g.hit(p,mob,1e6),false);
  derrotar(g,p,'subboss');
  derrotar(g,p,'inseto',{raro:true});
  derrotar(g,p,'inseto',{teste:true});
  p.godmode=true;derrotar(g,p);p.godmode=false;
  const adicional=g.addMob('inseto',p.x+55,p.y,'inicial');
  assert.equal(g.hit(p,adicional,1e6,{credito:outro}),true);
  assert.equal(p.abatesCacador,1);
  assert.equal(outro.abatesCacador,1);
});

test('múltiplos marcos são idempotentes e o lote reverte todas as medalhas se a gravação falhar',()=>{
  const e=new Eventos({agora:()=>1000});
  assert.throws(()=>e.gravarComCondecoracoes([pessoa(1e6)],()=>{throw Error('SQLite');}),/SQLite/);
  assert.deepEqual(obtidas(colecao(e)),[]);
  e.gravarComCondecoracoes([pessoa(1e6)],()=>{});
  const primeira=colecao(e);
  assert.deepEqual(obtidas(primeira),marcos.map(n=>'hunter_'+n));
  e.agora=()=>2000;
  e.sincronizarCondecoracoes(pessoa(1e6));
  assert.deepEqual(colecao(e),primeira);
  assert.deepEqual(obtidas(colecao(e,'outro')),[]);
});

test('servidor persiste contador e medalha na mesma transação e mantém a conquista após reconexão',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'dbi-cacador-'));
  let app;
  try {
    app=await createGameServer({port:0,dataDir:dir});
    let base='http://127.0.0.1:'+app.port;
    const sessao=await criarSessaoTeste(base,'Cacador QA');
    const hud=d=>postTeste(base,'hud',{aba:'condecoracoes',...d},sessao.token);
    const p=app.game.players.get(sessao.playerId);
    posicionar(app.game,p);
    p.abatesCacador=999;
    assert.deepEqual(obtidas((await hud({abatesCacador:1e6})).dados.colecao.filter(d=>d.categoria==='mobs')),[]);
    assert.equal((await hud({operacao:'destacar',ids:['hunter_1000000']})).dados.ok,false);
    derrotar(app.game,p);
    const db=new Armazenamento(dir), estado=db.carregar();db.fechar();
    assert.equal(estado.__auth.contas[0].personagens[0].save.abatesCacador,1000);
    const medalha=estado.__eventos.condecoracoes[sessao.characterId].obtidas.hunter_1000.niveis[0];
    assert.equal(medalha.meta,1000);
    await app.close();app=null;
    app=await createGameServer({port:0,dataDir:dir});
    base='http://127.0.0.1:'+app.port;
    await reentrarSessaoTeste(base,sessao.token);
    const resposta=(await hud({})).dados.colecao.filter(d=>d.categoria==='mobs');
    assert.deepEqual(obtidas(resposta),['hunter_1000']);
    assert.deepEqual(resposta[0].obtidas,[medalha]);
  } finally { await app?.close();await rm(dir,{recursive:true,force:true}); }
});
