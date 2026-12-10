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
import { abatesChefesRarosDoSave } from '../public/shared/sistemas/progresso-chefes-raros.mjs';
import { criarSessaoTeste, postTeste, reentrarSessaoTeste } from './auth-helper.mjs';

const marcos=[10,50,100,250,500,1000];
const medalhas=(eventos,id='heroi')=>eventos.perfil({personagem:id}).colecao.filter(m=>m.id.startsWith('rare_boss_'));
const obtidas=lista=>lista.filter(m=>m.obtidas.length).map(m=>m.id);
const personagem=(n,id='heroi')=>({personagem:id,estatisticas:{abatesChefesRarosHunt:n}});

test('as seis medalhas oficiais avançam ao atingir cada marco e preservam data e estágio',async()=>{
  const dir=new URL('../public/assets/condecoracoes/04-matador-de-chefes-raros/',import.meta.url);
  const manifesto=JSON.parse(await readFile(new URL('manifesto.json',dir),'utf8'));
  assert.deepEqual(manifesto.medalhas.map(d=>d.requisito.quantidade),marcos);
  for(const [i,meta] of marcos.entries()){
    const def=manifesto.medalhas[i], dados=await readFile(new URL(def.arquivo,dir));
    assert.equal(dados.subarray(1,4).toString(),'PNG');
    assert.equal(dados[25],6);
    let agora=1000;
    const e=new Eventos({agora:()=>agora});
    e.sincronizarCondecoracoes(personagem(meta-1));
    assert.deepEqual(obtidas(medalhas(e)),marcos.slice(0,i).map(n=>'rare_boss_'+n));
    e.sincronizarCondecoracoes(personagem(meta));
    assert.deepEqual(obtidas(medalhas(e)),marcos.slice(0,i+1).map(n=>'rare_boss_'+n));
    const medalha=medalhas(e)[i];
    assert.equal(medalha.id,def.id);
    assert.equal(medalha.nome['pt-BR'],def.nome);
    assert.equal(medalha.estagio['pt-BR'],def.estagio);
    assert.equal(medalha.obtidas[0].desbloqueadaEm,1000);
    agora=2000;
    e.sincronizarCondecoracoes(personagem(meta));
    assert.deepEqual(medalhas(e)[i].obtidas,medalha.obtidas);
    assert.deepEqual(obtidas(medalhas(e,'outro')),[]);
  }
});

test('o histórico anterior não separa chefes naturais de invocações e permanece no campo original',()=>{
  assert.equal(abatesChefesRarosDoSave({bossKills:1000,bestiarioAbates:{'norte:neva':1}}),0);
  assert.equal(abatesChefesRarosDoSave({abatesChefesRarosHunt:15,bossKills:1000}),15);
});

function nascer(g,m){
  g.time=m.deadUntil;
  g.updateMob(m,0);
  assert.ok(m.hp>0);
}
function perto(g,p,m){
  g.levar(p,lugar(m.area));p.x=m.x;p.y=m.y;p.connected=true;
}
// Hunt instanciada: a Neva é a da cópia da Cratera de Nail do jogador.
function neva(g,p){g.levar(p,lugar('norte'));return [...g.mobs.values()].find(m=>m.type==='neva'&&m.instancia===p.id);}

test('só o ciclo natural do raro da hunt conta e mantém o crédito de combate por personagem',()=>{
  const g=new Game(), p=g.addPlayer('p','Primeiro'), q=g.addPlayer('q','Segundo'), raro=neva(g,p);
  nascer(g,raro);perto(g,p,raro);perto(g,q,raro);
  assert.equal(g.hit(p,raro,1e9,{credito:q}),true);
  assert.equal(g.hit(p,raro,1e9,{credito:q}),false);
  assert.equal(p.abatesChefesRarosHunt,0);
  assert.equal(q.abatesChefesRarosHunt,1);

  p.godmode=true;
  assert.equal(g.action(p.id,{type:'godmodeSpawnBoss',boss:'neva'}).ok,true);
  p.godmode=false;
  perto(g,p,raro);g.hit(p,raro,1e9);
  assert.equal(p.abatesChefesRarosHunt,0);

  nascer(g,raro);perto(g,p,raro);
  p.godmode=true;g.hit(p,raro,1e9);p.godmode=false;
  assert.equal(p.abatesChefesRarosHunt,0);
  nascer(g,raro);perto(g,p,raro);
  raro.eventoOcorrenciaId='world-boss:teste';
  g.hit(p,raro,1e9);
  delete raro.eventoOcorrenciaId;
  for (const [tipo,marcas] of [['inseto',{}],['subboss',{}],['neva',{raro:true,worldBoss:true}],
    ['superC17',{raro:true,dono:p.id}]]) {
    const m=g.addMob(tipo,raro.x,raro.y,raro.area);
    Object.assign(m,marcas);
    g.hit(p,m,1e9);
  }
  assert.equal(p.abatesChefesRarosHunt,0);
  nascer(g,raro);perto(g,p,raro);g.hit(p,raro,1e9);
  assert.equal(p.abatesChefesRarosHunt,1);
});

test('o servidor grava abate e medalha na mesma transação, sem aceitar contadores do cliente',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'dbi-chefes-raros-medalhas-'));
  let app;
  try {
    app=await createGameServer({port:0,dataDir:dir});
    let base='http://127.0.0.1:'+app.port;
    const u=await criarSessaoTeste(base,'Matador QA');
    const hud=d=>postTeste(base,'hud',{aba:'condecoracoes',...d},u.token);
    const p=app.game.players.get(u.playerId), raro=neva(app.game,p);
    p.abatesChefesRarosHunt=9;
    assert.deepEqual(obtidas((await hud({abatesChefesRarosHunt:1000})).dados.colecao.filter(d=>d.categoria==='chefes')),[]);
    assert.equal((await hud({operacao:'destacar',ids:['rare_boss_1000']})).dados.ok,false);
    nascer(app.game,raro);perto(app.game,p,raro);
    assert.equal(app.game.hit(p,raro,1e9),true);
    const db=new Armazenamento(dir), s=db.carregar();db.fechar();
    assert.equal(s.__auth.contas[0].personagens[0].save.abatesChefesRarosHunt,10);
    const registro=s.__eventos.condecoracoes[u.characterId].obtidas.rare_boss_10.niveis;
    assert.equal(registro.length,1);
    await app.close();app=null;
    app=await createGameServer({port:0,dataDir:dir});
    base='http://127.0.0.1:'+app.port;
    await reentrarSessaoTeste(base,u.token);
    assert.equal(app.game.players.get(u.playerId).abatesChefesRarosHunt,10);
    assert.deepEqual(medalhas(app.eventos,u.characterId)[0].obtidas,registro);
    assert.equal((await hud({operacao:'destacar',ids:['rare_boss_10']})).dados.ok,true);
  } finally { await app?.close();await rm(dir,{recursive:true,force:true}); }
});
