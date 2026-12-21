import {criarSessaoTeste,reentrarSessaoTeste} from './auth-helper.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Game} from '../public/shared/nucleo/game.mjs';
import {preferenciasValidas,PADRAO_PREFERENCIAS} from '../public/shared/sistemas/preferencias.mjs';
import {Guildas} from '../public/shared/sistemas/guildas.mjs';
import {rankingServidor,contasDoServidor} from '../public/shared/nucleo/hud-servidor.mjs';
import {createGameServer} from '../server.mjs';
function cena(){const g=new Game({populate:false}),a=g.addPlayer('a','Lider'),b=g.addPlayer('b','Membro'),c=g.addPlayer('c','Terceiro');return{g,a,b,c};}
const criar={operacao:'criar',nome:'Guerreiros Z',sigla:'DBZ',descricao:'Caça cooperativa',emblema:'★',requisito:1};
const contas=(...p)=>p.map(p=>({id:p.mercadoId,nome:p.name,nivel:p.level,kills:p.kills}));
test('missões retiradas não aparecem, não podem ser resgatadas e deixam de ser acompanhadas no save',()=>{
 const g=new Game({populate:false});
 const p=g.addPlayer('p','Teste',{level:100,missoes:{acompanhada:'dominio-ki',resgatadas:['task-inicial','primeiros-passos']}});
 const atividades=g.snapshot(p.id).self.missoes;
 assert.ok(atividades.every(m=>['task','saga'].includes(m.categoria)));
 assert.ok(atividades.some(m=>m.id==='task-inicial'&&m.estado==='resgatada'));
 assert.equal(p.missoes.acompanhada,null);
 for(const id of ['dominio-ki','patrulha-inicial','caca-diaria','caca-semanal']){
  assert.equal(g.action(p.id,{type:'acompanharMissao',id}).ok,false);
  assert.equal(g.action(p.id,{type:'resgatarMissao',id}).ok,false);
 }
});
test('preferências validam campos e persistem sem modificar combate ou automação',()=>{const{g,a}=cena();assert.deepEqual(preferenciasValidas(null),PADRAO_PREFERENCIAS);g.action(a.id,{type:'preferencias',valor:{fps:30,escalaHud:9,numerosDano:false,autoHunt:true,ataque:9000}});assert.equal(a.preferencias.fps,30);assert.equal(a.preferencias.escalaHud,1.2);assert.equal(a.autoHunt,false);assert.equal(a.stats.attack,12);const b=g.addPlayer('restaurado',a.name,g.exportPlayer(a));assert.deepEqual(b.preferencias,a.preferencias);assert.equal(preferenciasValidas({fps:999,particulas:'false'}).fps,60);});
test('perfil usa atributos reais, bônus atuais e não cria regeneração passiva',()=>{const{g,a}=cena();a.forma='kaioken';let p=g.snapshot(a.id).self.perfil;assert.ok(Math.abs(p.ataqueAtual-12*1.4)<1e-9);assert.equal(p.regeneracao.hp.total,0);assert.equal(p.base.attack,12);a.foodUntil=g.time+10;p=g.snapshot(a.id).self.perfil;assert.ok(p.regeneracao.hp.total>0);});
test('correio usa conteúdo do servidor, mantém leitura e não duplica recompensas',()=>{const{g,a,b}=cena();g.notificarNovidade(a,{id:'presente-teste',aba:'correio',titulo:'Conteúdo de teste',texto:'Somente fixture de teste.',categoria:'recompensas',recompensa:{zeni:20,itens:{ki:1}}});assert.equal(b.novidades.length,0);assert.equal(g.action(a.id,{type:'correio',operacao:'arquivar',id:'presente-teste'}).ok,false);const z=a.zeni;assert.ok(g.action(a.id,{type:'correio',operacao:'resgatar',id:'presente-teste'}).ok);assert.equal(a.zeni,z+20);assert.equal(g.action(a.id,{type:'correio',operacao:'resgatar',id:'presente-teste'}).ok,false);const c=g.addPlayer('d','Teste',g.exportPlayer(a));assert.equal(c.novidades[0].resgatada,true);assert.equal(c.novidades[0].lida,true);assert.ok(g.action(a.id,{type:'correio',operacao:'arquivar',id:'presente-teste'}).ok);});
test('guildas validam nomes, convite, solicitações e hierarquia no servidor',()=>{const{g,a,b,c}=cena(),lista=contas(a,b,c),gs=g.guildas;assert.ok(gs.processar(a,criar,lista).ok);assert.equal(gs.processar(b,criar,lista).ok,false);const id=gs.doJogador(a.mercadoId).id;assert.ok(gs.processar(b,{operacao:'solicitar',guilda:id},lista).ok);assert.equal(gs.processar(c,{operacao:'responderSolicitacao',guilda:id,alvo:b.mercadoId,aceitar:true},lista).ok,false);assert.ok(gs.processar(a,{operacao:'responderSolicitacao',alvo:b.mercadoId,aceitar:true},lista).ok);assert.equal(gs.processar(b,{operacao:'cargo',alvo:a.mercadoId,cargo:'membro'},lista).ok,false);assert.ok(gs.processar(a,{operacao:'convidar',alvo:c.mercadoId},lista).ok);assert.ok(gs.processar(c,{operacao:'responderConvite',guilda:id,aceitar:true},lista).ok);assert.ok(gs.processar(a,{operacao:'cargo',alvo:b.mercadoId,cargo:'vice'},lista).ok);assert.equal(gs.processar(b,{operacao:'expulsar',alvo:a.mercadoId},lista).ok,false);assert.equal(gs.processar(a,{operacao:'sair'},lista).ok,false);assert.ok(gs.processar(a,{operacao:'transferir',alvo:c.mercadoId},lista).ok);assert.ok(gs.processar(a,{operacao:'sair'},lista).ok);const novo=new Guildas();novo.restaurar(gs.exportar());assert.equal(novo.doJogador(c.mercadoId).membros.find(m=>m.id===c.mercadoId).cargo,'lider');assert.equal(novo.doJogador(b.mercadoId).membros.find(m=>m.id===b.mercadoId).cargo,'vice');});
test('ranking pagina jogadores reais, empata corretamente e mostra posição própria fora da página',()=>{const gs=new Guildas(),lista=Array.from({length:25},(_,i)=>({id:'p'+i,nome:'Real '+i,nivel:10,xp:i,poder:10,kills:i,bossKills:0}));const r=rankingServidor(lista,'p0',{categoria:'nivel'},gs);assert.equal(r.linhas.length,20);assert.equal(r.eu.posicao,25);assert.equal(r.paginas,2);const empate=rankingServidor(lista,'p0',{categoria:'poder'},gs);assert.ok(empate.linhas.every(c=>c.posicao===1));assert.equal(rankingServidor([...lista,{...lista[0],id:'god',godmode:true}],'god',{},gs).total,25);const records=contasDoServidor({segredo:{mercadoId:'publico',name:'Real',level:2,xp:0},__guildas:{}},new Map());assert.equal(JSON.stringify(records).includes('segredo'),false);});
test('HTTP persiste configurações, missões, correio e guildas após reiniciar, com autorização',async()=>{const dir=await mkdtemp(join(tmpdir(),'dbi-abas-'));let app=await createGameServer({port:0,dataDir:dir});let token;try{const post=(path,d,t)=>fetch('http://127.0.0.1:'+app.port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:JSON.stringify(d)});const sessao=await criarSessaoTeste('http://127.0.0.1:'+app.port,'Persistir');token=sessao.token;assert.equal((await post('hud',{aba:'guilda'})).status,401);assert.ok((await(await post('hud',{aba:'guilda',...criar},token)).json()).ok);await post('action',{type:'preferencias',valor:{fps:30}},token);await post('action',{type:'acompanharMissao',id:'saga-cell-1'},token);await app.close();app=await createGameServer({port:0,dataDir:dir});const retorno=await reentrarSessaoTeste('http://127.0.0.1:'+app.port,token);const p=app.game.players.get(retorno.playerId);assert.equal(p.preferencias.fps,30);assert.equal(p.missoes.acompanhada,'saga-cell-1');assert.equal(app.game.guildas.doJogador(p.mercadoId).nome,criar.nome);const rank=await(await post('hud',{aba:'ranking'},token)).json();assert.equal(rank.total,1);}finally{await app.close();}});
test('histórico do correio impede novo resgate mesmo se a mensagem antiga sair da lista',()=>{const{g,a}=cena(),mensagem={id:'premio-unico',aba:'correio',titulo:'Fixture',texto:'Teste',recompensa:{zeni:1}};g.notificarNovidade(a,mensagem);assert.ok(g.action(a.id,{type:'correio',operacao:'resgatar',id:mensagem.id}).ok);a.novidades=[];g.notificarNovidade(a,mensagem);assert.equal(g.action(a.id,{type:'correio',operacao:'resgatar',id:mensagem.id}).ok,false);const salvo=g.addPlayer('salvo',a.name,g.exportPlayer(a));assert.ok(salvo.correioResgatadas.includes(mensagem.id));});
test('restaurar guilda não promove membro comum após transferência de liderança',()=>{const gs=new Guildas();gs.restaurar({guildas:[{id:'guilda-1',nome:'Teste',sigla:'TS',emblema:'★',requisito:1,membros:[{id:'membro',cargo:'membro'},{id:'lider',cargo:'lider'}],solicitacoes:[],convites:[]}]});assert.equal(gs.doJogador('membro').membros[0].cargo,'membro');assert.equal(gs.doJogador('lider').membros[1].cargo,'lider');});
test('resgates HTTP simultâneos entregam recompensa uma única vez',async()=>{const app=await createGameServer({port:0,dataDir:null});try{const base='http://127.0.0.1:'+app.port,post=(path,d,token)=>fetch(base+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(d)}).then(r=>r.json());const s=await criarSessaoTeste(base,'Resgate'),p=app.game.players.get(s.playerId);const antes=p.inventory['pocao-energia']??0;const r=await Promise.all([1,2].map(()=>post('action',{type:'resgatarRecompensaDiaria',escolha:{'pocao-energia':30,ki:20}},s.token)));assert.equal(r.filter(v=>v.ok).length,1);assert.equal(p.inventory['pocao-energia'],antes+30);}finally{await app.close();}});
test('ranking identifica vocação e preserva o personagem nos saves antigos e novos',()=>{const{g,a}=cena();const lista=contasDoServidor({},new Map([[a.id,a]]));assert.equal(lista[0].vocacao.id,'goku');assert.equal(lista[0].vocacao.nome,'Goku');assert.equal(lista[0].vocacao.sprite,'goku');const r=rankingServidor(lista,a.mercadoId,{},g.guildas);assert.equal(r.linhas[0].vocacao.id,'goku');const salvo=g.exportPlayer(a);assert.equal(salvo.vocacao,'goku');assert.equal(g.addPlayer('volta','Teste',salvo).character,'Goku');assert.equal(g.addPlayer('legado','Antigo',{level:1}).vocacao,'goku');});
test('perfil discrimina comida, set, repouso e forma com as taxas aplicadas na simulação', () => {
 const {g, a} = cena();
 Object.assign(a, { hp: a.stats.hp - 10, ki: a.stats.ki - 10, foodId: 'carne-oozaru', foodUntil: g.time + 10 });
 a.stats.kiEquipamento = 2;
 const perfil = () => g.snapshot(a.id).self.perfil.regeneracao;
 assert.equal(perfil().hp.total, 5);
 assert.equal(perfil().ki.total, 9);
 assert.deepEqual(perfil().ki.fontes.map(([, taxa]) => taxa), [4, 2, 3]);

 a.forma = 'ssj';
 assert.equal(perfil().ki.total, 1.5);
 assert.deepEqual(perfil().ki.fontes.map(([, taxa]) => taxa), [2, 3, -3.5]);
 const antes = [a.hp, a.ki];
 g.updatePlayer(a, 1);
 assert.equal(a.hp - antes[0], 5);
 assert.equal(a.ki - antes[1], 1.5);

 a.forma = 'base';
 a.foodUntil = g.time;
 a.shotReady = g.time;
 assert.equal(perfil().hp.total, 0);
 assert.equal(perfil().ki.total, 2);
 a.hp = 0;
 assert.deepEqual(perfil().ki.fontes, []);
});
