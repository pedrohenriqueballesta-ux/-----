import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { bonusDaily, janelaDiaria, previaDaily, resgatarDaily, resumoDaily, vincularDailyReward } from '../public/shared/sistemas/daily-reward.mjs';
import { taxasRegeneracao } from '../public/shared/sistemas/regeneracao.mjs';
import { estadoTreinamento } from '../public/shared/tecnicas/treinamento.mjs';
import { createPlayer, exportPlayer as serializePlayer } from '../public/shared/nucleo/characters.mjs';
import { montarDaily } from '../public/render/hud/daily-reward-hud.mjs';
import { registrarCondecoracoes, progressoPorPersonagem } from '../server/eventos/condecoracoes.mjs';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste, postTeste, reentrarSessaoTeste } from './auth-helper.mjs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const inicio=Date.parse('2026-12-15T03:00:00Z'),dia=86400000;
const gravar=()=>{};
// Divisão do dia 1 (50 poções somadas); nos outros dias o resgate ignora a escolha.
const escolha={'pocao-energia':30,ki:20};
function cena(conta={personagens:[]}){
 const g=new Game({populate:false}),p=g.addPlayer('p','P',{level:30});
 vincularDailyReward(conta,p);
 return {g,p,conta};
}
test('Brasília renova na meia-noite local sem exigir 24 horas desde o resgate',()=>{
 const {p}=cena();
 assert.equal(janelaDiaria(inicio-1).renovaEm,inicio);
 assert.equal(janelaDiaria(inicio).renovaEm,inicio+dia);
 assert.ok(resgatarDaily(p,inicio-1,gravar,escolha).ok);
 assert.ok(resgatarDaily(p,inicio,gravar,escolha).ok);
 assert.equal(resgatarDaily(p,inicio,gravar,escolha).codigo,'resgatada');
 assert.equal(resumoDaily(p,inicio).sequencia,2);
});
test('ciclos, recorde e bônus são da conta, persistem e expiram quando um dia fica sem resgate',()=>{
 const {g,p,conta}=cena();
 for(let i=0;i<8;i++)assert.ok(resgatarDaily(p,inicio+i*dia,gravar,escolha).ok);
 const agora=inicio+7*dia, n=g.addPlayer('n','N');
 vincularDailyReward(JSON.parse(JSON.stringify(conta)),n);
 const r=resumoDaily(n,agora);
 assert.deepEqual([r.sequencia,r.diaCiclo,r.ciclos,r.total,r.recorde],[8,1,1,8,8]);
 assert.equal(resgatarDaily(n,agora,gravar,escolha).codigo,'resgatada');
 assert.deepEqual(bonusDaily(n,agora),{hp:10,ki:10,xp:10,zeni:5,loot:5,xpTemporario:0});
 assert.equal(resumoDaily(n,agora+2*dia).recorde,8);
 assert.equal(bonusDaily(n,agora+2*dia).xp,0);
 assert.ok(resgatarDaily(n,agora+2*dia,gravar,escolha).ok);
 // Trilha como no Tibia: depois de 8 resgates e um dia sem resgate, a sequência recomeça mas a trilha segue no dia 2.
 assert.equal(resumoDaily(n,agora+2*dia).diaCiclo,2);
 assert.equal(resumoDaily(n,agora+2*dia).sequencia,1);
});
test('mochila cheia e falha ao gravar deixam a recompensa disponível e revertem a entrega',()=>{
 const {p,conta}=cena(),antes=structuredClone(p.inventory);
 const cap=p.stats.capacity;p.stats.capacity=0;
 assert.equal(resgatarDaily(p,inicio,gravar,escolha).codigo,'espaco');
 p.stats.capacity=cap;
 assert.equal(resgatarDaily(p,inicio,()=>{throw new Error('falha simulada');},escolha).codigo,'persistencia');
 assert.deepEqual(p.inventory,antes);assert.equal(conta.dailyReward.total,0);
 assert.ok(resgatarDaily(p,inicio,gravar,escolha).ok);
});
test('Ki natural recebe o bônus em repouso, e prévia não altera a conta',()=>{
 const {p}=cena();
 for(let i=0;i<3;i++)assert.ok(resgatarDaily(p,inicio+i*dia,gravar,escolha).ok);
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
  const solicitar=()=>post('action',{type:'resgatarRecompensaDiaria',agora:inicio+40*dia,personagem:'outro',quantidade:999,escolha});
  assert.ok((await solicitar()).dados.ok);
  assert.equal(app.game.players.get(sessao.playerId).inventory['pocao-energia'],30);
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
  assert.equal(app.game.players.get(volta.playerId).inventory['pocao-energia'],30);
  assert.equal((await solicitar()).dados.codigo,'resgatada');
 }finally{await app.close();}
});

test('XP de abate soma frequência e VIP sobre o XP base; o dia 7 entrega a Poção de XP 15% na mochila',()=>{
 const {g,p}=cena();
 for(let i=0;i<7;i++)assert.ok(resgatarDaily(p,inicio+i*dia,gravar,escolha).ok);
 const agora=inicio+6*dia;
 g.agora=()=>agora;p.vipAte=agora+dia;p.xp=0;
 g.awardXp(p,100,true);
 assert.equal(p.inventory['pocao-xp-15'],1);
 assert.equal(p.xp,140);
 g.awardXp(p,100);
 assert.equal(p.xp,270);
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

test('ciclo novo: 50 poções divididas, Prey Card, Poções de XP, 100 sementes e ponto de treino do personagem',()=>{
 const {p}=cena(),antes=structuredClone(p.inventory),qtd=id=>(p.inventory[id]??0)-(antes[id]??0);
 const disponiveis=()=>estadoTreinamento(p).disponiveis,pontosAntes=disponiveis();
 // Dia 1: a soma tem de fechar 50, só energia e Ki, inteiros não negativos.
 for(const errada of [undefined,{'pocao-energia':30,ki:19},{'pocao-energia':51,ki:-1},{'pocao-energia':25,food:25},{'pocao-energia':25.5,ki:24.5},[50]])
  assert.equal(resgatarDaily(p,inicio,gravar,errada).codigo,'escolha');
 assert.equal(resumoDaily(p,inicio).sequencia,0,'escolha inválida não conta o dia');
 assert.ok(resgatarDaily(p,inicio,gravar,{'pocao-energia':50,ki:0}).ok);
 assert.deepEqual([qtd('pocao-energia'),qtd('ki')],[50,0]);
 const dias=[[1,'prey-card',1],[2,'pocao-xp-10',1],[3,'seed15',100],[4,'prey-card',2]];
 for(const [i,id,total] of dias){assert.ok(resgatarDaily(p,inicio+i*dia,gravar,escolha).ok);assert.equal(id==='prey-card'?p.prey.cards:qtd(id),total);}
 assert.ok(resgatarDaily(p,inicio+5*dia,gravar,escolha).ok);
 assert.equal(p.creditoTreinoDaily,1);assert.equal(disponiveis(),pontosAntes+1,'dia 6 dá um ponto de treino livre');
 assert.ok(resgatarDaily(p,inicio+6*dia,gravar,escolha).ok);
 assert.equal(qtd('pocao-xp-15'),1);
 // O ponto de treino é salvo no personagem.
 const volta=createPlayer('v','V',serializePlayer(p));
 assert.equal(volta.creditoTreinoDaily,1);
 // Segundo ciclo, dia 1 com divisão mista.
 assert.ok(resgatarDaily(p,inicio+7*dia,gravar,{'pocao-energia':30,ki:20}).ok);
 assert.deepEqual([qtd('pocao-energia'),qtd('ki')],[80,20]);
});

test('falha ao gravar devolve o ponto de treino do dia 6',()=>{
 const {p}=cena();
 for(let i=0;i<5;i++)assert.ok(resgatarDaily(p,inicio+i*dia,gravar,escolha).ok);
 assert.equal(resgatarDaily(p,inicio+5*dia,()=>{throw new Error('falha simulada');},escolha).codigo,'persistencia');
 assert.equal(p.creditoTreinoDaily??0,0);
 assert.ok(resgatarDaily(p,inicio+5*dia,gravar,escolha).ok);
 assert.equal(p.creditoTreinoDaily,1);
});

test('Prey Card diário dispensa espaço e o saldo volta se a gravação falhar',()=>{
 const {p}=cena();
 assert.ok(resgatarDaily(p,inicio,gravar,escolha).ok);
 p.stats.capacity=0;
 const antes={...p.inventory};
 const falhar=()=>{throw new Error('falha simulada');};
 assert.equal(resgatarDaily(p,inicio+dia,falhar).codigo,'persistencia');
 assert.equal(p.prey.cards,0);
 assert.ok(resgatarDaily(p,inicio+dia,gravar).ok);
 assert.equal(p.prey.cards,1);
 assert.deepEqual(p.inventory,antes);
});

test('faltar um dia zera a sequência e os bônus, mas a trilha continua de onde parou (modelo do Tibia)',()=>{
 const {p}=cena(),quarta=inicio,sexta=inicio+2*dia;
 assert.ok(resgatarDaily(p,quarta,gravar,escolha).ok);          // dia 1
 assert.ok(resgatarDaily(p,quarta+dia,gravar,escolha).ok);      // dia 2 (quinta)
 assert.equal(bonusDaily(p,quarta+dia).hp,10,'sequência 2 liga o primeiro bônus');
 // Sexta sem resgate; sábado ele volta.
 const sabado=quarta+3*dia,antes=resumoDaily(p,sabado);
 assert.deepEqual([antes.sequencia,antes.proximo],[0,3],'sequência zerou, próxima entrega é o dia 3');
 assert.equal(bonusDaily(p,sabado).hp,0,'bônus de frequência caem com a falta');
 const prey=p.prey.cards??0,xp=p.inventory['pocao-xp-10']??0;
 assert.ok(resgatarDaily(p,sabado,gravar,escolha).ok);
 assert.equal(p.inventory['pocao-xp-10'],xp+1,'entregou o dia 3, não voltou ao dia 1');
 assert.equal(p.prey.cards,prey);
 const r=resumoDaily(p,sabado);
 assert.deepEqual([r.sequencia,r.diaCiclo,r.recorde],[1,3,2]);
 // Exemplo do Pedro: resgata o dia 1 na quarta, falta na quinta, pega o dia 2 na sexta.
 const {p:q}=cena();
 assert.ok(resgatarDaily(q,quarta,gravar,escolha).ok);
 assert.equal(resumoDaily(q,sexta).proximo,2);
 assert.ok(resgatarDaily(q,sexta,gravar,escolha).ok);
 assert.equal(q.prey.cards,1);
});
