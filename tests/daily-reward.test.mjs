import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { bonusDaily, janelaDiaria, previaDaily, resgatarDaily, resumoDaily, vincularDailyReward } from '../public/shared/sistemas/daily-reward.mjs';
import { taxasRegeneracao } from '../public/shared/sistemas/regeneracao.mjs';
import { montarDaily } from '../public/render/hud/daily-reward-hud.mjs';
import { registrarCondecoracoes, progressoPorPersonagem } from '../server/eventos/condecoracoes.mjs';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste, postTeste, reentrarSessaoTeste } from './auth-helper.mjs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const inicio=Date.parse('2026-12-15T03:00:00Z'),dia=86400000;
const gravar=()=>{};
function cena(conta={personagens:[]}){
 const g=new Game({populate:false}),p=g.addPlayer('p','P',{level:30});
 vincularDailyReward(conta,p);
 return {g,p,conta};
}
test('Brasília renova na meia-noite local sem exigir 24 horas desde o resgate',()=>{
 const {p}=cena();
 assert.equal(janelaDiaria(inicio-1).renovaEm,inicio);
 assert.equal(janelaDiaria(inicio).renovaEm,inicio+dia);
 assert.ok(resgatarDaily(p,inicio-1,gravar).ok);
 assert.ok(resgatarDaily(p,inicio,gravar).ok);
 assert.equal(resgatarDaily(p,inicio,gravar).codigo,'resgatada');
 assert.equal(resumoDaily(p,inicio).sequencia,2);
});
test('ciclos, recorde e bônus são da conta, persistem e expiram quando um dia fica sem resgate',()=>{
 const {g,p,conta}=cena();
 for(let i=0;i<8;i++)assert.ok(resgatarDaily(p,inicio+i*dia,gravar).ok);
 const agora=inicio+7*dia, n=g.addPlayer('n','N');
 vincularDailyReward(JSON.parse(JSON.stringify(conta)),n);
 const r=resumoDaily(n,agora);
 assert.deepEqual([r.sequencia,r.diaCiclo,r.ciclos,r.total,r.recorde],[8,1,1,8,8]);
 assert.equal(resgatarDaily(n,agora,gravar).codigo,'resgatada');
 assert.deepEqual(bonusDaily(n,agora),{hp:10,ki:10,xp:10,zeni:5,loot:5,xpTemporario:0});
 assert.equal(resumoDaily(n,agora+2*dia).recorde,8);
 assert.equal(bonusDaily(n,agora+2*dia).xp,0);
 assert.ok(resgatarDaily(n,agora+2*dia,gravar).ok);
 assert.equal(resumoDaily(n,agora+2*dia).diaCiclo,1);
});
test('mochila cheia e falha ao gravar deixam a recompensa disponível e revertem a entrega',()=>{
 const {p,conta}=cena(),antes=structuredClone(p.inventory);
 const cap=p.stats.capacity;p.stats.capacity=0;
 assert.equal(resgatarDaily(p,inicio,gravar).codigo,'espaco');
 p.stats.capacity=cap;
 assert.equal(resgatarDaily(p,inicio,()=>{throw new Error('falha simulada');}).codigo,'persistencia');
 assert.deepEqual(p.inventory,antes);assert.equal(conta.dailyReward.total,0);
 assert.ok(resgatarDaily(p,inicio,gravar).ok);
});
test('Ki natural recebe o bônus em repouso, e prévia não altera a conta',()=>{
 const {p}=cena();
 for(let i=0;i<3;i++)assert.ok(resgatarDaily(p,inicio+i*dia,gravar).ok);
 p.connected=true;p.shotReady=p.basicReady=0;
 assert.equal(taxasRegeneracao(p,10,inicio+2*dia).kiNatural,4.4);
 p.forma='ssj';assert.equal(taxasRegeneracao(p,10,inicio+2*dia).kiNatural,0);
 assert.equal(previaDaily(p,inicio,{sequencia:7,dias:1}).sequencia,7);
 assert.equal(p.dailyReward.sequencia,3);
});
test('frequência concede marcos pelo recorde histórico da conta',()=>{
 const registro=registrarCondecoracoes(),familia=registro.get('frequencia-diaria');
 assert.deepEqual(familia.niveis.map(n=>n.meta),[7,30,90,180,365,730]);
 const avances=progressoPorPersonagem(registro,{personagem:'p',estatisticas:{frequenciaDiaria:30}},inicio,{});
 assert.equal(avances.find(([d])=>d===familia)?.[1],30);
});

test('HTTP usa a conta autenticada mesmo com datas e personagem forjados e conserva o resgate após reiniciar',async()=>{
 const dataDir=await mkdtemp(join(tmpdir(),'dbi-daily-'));
 let app=await createGameServer({port:0,dataDir});
 try{
  app.game.agora=()=>inicio;
  let base='http://127.0.0.1:'+app.port;
  const sessao=await criarSessaoTeste(base,'Daily A');
  const post=(rota,dados)=>postTeste(base,rota,dados,sessao.token);
  const solicitar=()=>post('action',{type:'resgatarRecompensaDiaria',agora:inicio+40*dia,personagem:'outro',quantidade:999});
  assert.ok((await solicitar()).dados.ok);
  assert.equal(app.game.players.get(sessao.playerId).inventory['pocao-energia'],2);
  await post('auth/criar-personagem',{nome:'Daily B',vocacao:'boo'});
  const conta=[...app.autenticacao.contas.values()][0],alt=conta.personagens[1];
  await post('auth/selecionar',{id:alt.id});
  await post('auth/entrar',{});
  assert.equal((await solicitar()).dados.codigo,'resgatada');
  assert.equal((await post('action',{type:'dailyRewardDiagnostico',sequencia:730})).res.status,403);
  await app.close();
  app=await createGameServer({port:0,dataDir});app.game.agora=()=>inicio;
  base='http://127.0.0.1:'+app.port;
  const volta=await reentrarSessaoTeste(base,sessao.token);
  assert.equal(app.game.players.get(volta.playerId).inventory['pocao-energia'],2);
  assert.equal((await solicitar()).dados.codigo,'resgatada');
 }finally{await app.close();}
});

test('XP de abate soma Daily temporário, frequência e VIP sobre o XP base',()=>{
 const {g,p}=cena();
 for(let i=0;i<7;i++)assert.ok(resgatarDaily(p,inicio+i*dia,gravar).ok);
 const agora=inicio+6*dia;
 g.agora=()=>agora;p.vipAte=agora+dia;p.xp=0;
 g.awardXp(p,100,true);
 assert.equal(p.xp,145);
 g.awardXp(p,100);
 assert.equal(p.xp,275);
 p.godmode=true;
 assert.equal(bonusDaily(p,agora).xp,0);
});

test('HUD renderiza sete recompensas e seis marcos em estados de início, frequência e interrupção',()=>{
 class Elemento {
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.classList={add(){}};}
  append(...filhos){this.children.push(...filhos);}
  replaceChildren(...filhos){this.children=filhos;}
  setAttribute(){}
 }
 const documento=globalThis.document;
 globalThis.document={documentElement:{lang:'pt-BR'},createElement:tag=>new Elemento(tag)};
 const {p}=cena(),container=new Elemento('section'),hud=montarDaily(container,()=>({ok:true}));
 try{
  const bonus=container.children[2],ciclo=container.children[4],botao=container.children[5];
  for(const [sequencia,dias,ativo,disponivel] of [[0,0,0,true],[3,0,1,false],[7,0,5,false],[8,0,5,false],[8,2,0,true]]){
   hud.atualizar(previaDaily(p,inicio,{sequencia,dias}));
   assert.equal(bonus.children.length,6);
   assert.equal(ciclo.children.length,7);
   for(const cartao of [...bonus.children,...ciclo.children]){
    const img=cartao.children[1].children[0];
    assert.deepEqual([img.width,img.height],[36,36]);
   }
   assert.equal(bonus.children.filter(c=>c.dataset.estado==='ativo').length,ativo);
   assert.equal(botao.disabled,!disponivel);
  }
 }finally{hud.fechar();globalThis.document=documento;}
});
