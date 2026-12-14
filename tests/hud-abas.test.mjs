import {criarSessaoTeste,reentrarSessaoTeste} from './auth-helper.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Game} from '../public/shared/nucleo/game.mjs';
import {registrarMissao,listarMissoes,periodos} from '../public/shared/sistemas/missoes.mjs';
import {preferenciasValidas,PADRAO_PREFERENCIAS} from '../public/shared/sistemas/preferencias.mjs';
import {Guildas} from '../public/shared/sistemas/guildas.mjs';
import {rankingServidor,contasDoServidor} from '../public/shared/nucleo/hud-servidor.mjs';
import {bagWeight} from '../public/shared/nucleo/characters.mjs';
import {createGameServer} from '../server.mjs';
function cena(){const g=new Game({populate:false}),a=g.addPlayer('a','Lider'),b=g.addPlayer('b','Membro'),c=g.addPlayer('c','Terceiro');return{g,a,b,c};}
const criar={operacao:'criar',nome:'Guerreiros Z',sigla:'DBZ',descricao:'Caça cooperativa',emblema:'★',requisito:1};
const contas=(...p)=>p.map(p=>({id:p.mercadoId,nome:p.name,nivel:p.level,kills:p.kills}));
test('cada vocação acompanha e resgata somente seus marcos de técnica e forma',()=>{
 const g=new Game({populate:false});
 const marcos={
  goku:['Kamehameha',80,'Super Saiyajin',100],
  vegeta:['Galick Gun',40,'Super Saiyajin',100],
  boo:['Raio de Chocolate',30,'Evil Boo',100],
  piccolo:['Makankosappo',75,'Fusão com Nail',100]
 };
 for(const [vocacao,[tecnica,nivelTecnica,forma,nivelForma]] of Object.entries(marcos)){
  const p=g.addPlayer(vocacao,vocacao,{vocacao,level:nivelTecnica-1});
  const lista=()=>g.snapshot(p.id).self.missoes;
  const principais=()=>lista().filter(m=>m.categoria==='principal');
  const [primeira,segunda]=principais();
  assert.equal(principais().length,2);
  assert.equal(primeira.vocacao,vocacao);
  assert.ok(primeira.descricao.includes(tecnica));
  assert.ok(segunda.descricao.includes(forma));
  assert.equal(primeira.meta,nivelTecnica);
  assert.equal(segunda.meta,nivelForma);
  assert.ok(lista().some(m=>m.id==='caca-diaria'));
  assert.equal(g.action(p.id,{type:'resgatarMissao',id:primeira.id}).ok,false);
  p.level=nivelTecnica;
  assert.equal(principais()[0].estado,'concluida');
  assert.equal(principais()[1].estado,'bloqueada');
  assert.equal(g.action(p.id,{type:'resgatarMissao',id:primeira.id}).ok,true);
  p.level=nivelForma;
  assert.equal(principais()[1].estado,'concluida');
  if(vocacao!=='goku'){
   assert.equal(g.action(p.id,{type:'acompanharMissao',id:'primeiros-passos'}).ok,false);
   assert.equal(g.action(p.id,{type:'resgatarMissao',id:'primeiros-passos'}).ok,false);
  }
 }
});
test('save antigo de Boo preserva recompensas já pagas e limpa o acompanhamento de Goku',()=>{
 const g=new Game({populate:false});
 const boo=g.addPlayer('boo','Boo',{vocacao:'boo',level:100,missoes:{
  resgatadas:['primeiros-passos','dominio-ki'],acompanhada:'dominio-ki'
 }});
 assert.deepEqual(boo.missoes.resgatadas,['boo-raio-de-chocolate','boo-evil-boo']);
 assert.equal(boo.missoes.acompanhada,null);
 assert.equal(g.action(boo.id,{type:'resgatarMissao',id:'boo-raio-de-chocolate'}).ok,false);
 const restaurado=g.addPlayer('restaurado','Boo',g.exportPlayer(boo));
 assert.deepEqual(restaurado.missoes.resgatadas,boo.missoes.resgatadas);
});
test('preferências validam campos e persistem sem modificar combate ou automação',()=>{const{g,a}=cena();assert.deepEqual(preferenciasValidas(null),PADRAO_PREFERENCIAS);g.action(a.id,{type:'preferencias',valor:{fps:30,escalaHud:9,numerosDano:false,autoHunt:true,ataque:9000}});assert.equal(a.preferencias.fps,30);assert.equal(a.preferencias.escalaHud,1.2);assert.equal(a.autoHunt,false);assert.equal(a.stats.attack,12);const b=g.addPlayer('restaurado',a.name,g.exportPlayer(a));assert.deepEqual(b.preferencias,a.preferencias);assert.equal(preferenciasValidas({fps:999,particulas:'false'}).fps,60);});
test('perfil usa atributos reais, bônus atuais e não cria regeneração passiva',()=>{const{g,a}=cena();a.forma='kaioken';let p=g.snapshot(a.id).self.perfil;assert.ok(Math.abs(p.ataqueAtual-12*1.4)<1e-9);assert.equal(p.regeneracao.hp.total,0);assert.equal(p.base.attack,12);a.foodUntil=g.time+10;p=g.snapshot(a.id).self.perfil;assert.ok(p.regeneracao.hp.total>0);});
test('missões usam mortes confirmadas, coleta e técnicas aceitas; eventos visuais não progridem',()=>{const{g,a}=cena();Object.assign(a,{planet:'namek',area:'inicial',x:1000,y:1000});g.emit('damage',{playerId:a.id});assert.equal(a.missoes.diaria.contagens.kills,0);const m=g.addMob('saibaman',1000,1020,'inicial');g.hit(a,m,1e8);assert.equal(a.missoes.diaria.contagens.kills,1);const antes=a.missoes.diaria.contagens.skills;g.cast(a,'nao-existe');assert.equal(a.missoes.diaria.contagens.skills,antes);a.hp=1;g.cast(a,'heal');assert.equal(a.missoes.diaria.contagens.skills,antes+1);g.cast(a,'heal');assert.equal(a.missoes.diaria.contagens.skills,antes+1);});
test('resgates de missão são únicos, exigem espaço e preservam estoque quando falham',()=>{const{g,a}=cena();registrarMissao(a,'coleta',10);a.stats.capacity=0;const antes=structuredClone([a.zeni,a.inventory]);assert.equal(g.action(a.id,{type:'resgatarMissao',id:'coletor'}).ok,false);assert.deepEqual([a.zeni,a.inventory],antes);a.stats.capacity=bagWeight(a.inventory)+1;assert.ok(g.action(a.id,{type:'resgatarMissao',id:'coletor'}).ok);assert.equal(g.action(a.id,{type:'resgatarMissao',id:'coletor'}).ok,false);const salvo=g.addPlayer('save','Teste',g.exportPlayer(a));assert.equal(listarMissoes(salvo).find(m=>m.id==='coletor').estado,'resgatada');});
test('períodos UTC renovam por dia e segunda-feira, mantendo missões permanentes',()=>{const{g,a}=cena(),agora=Date.parse('2026-11-08T23:59:59Z');g.agora=()=>agora;registrarMissao(a,'coleta',10,agora);a.missoes.resgatadas.push('coletor');assert.equal(listarMissoes(a,agora).find(m=>m.id==='coleta-diaria').progresso,5);listarMissoes(a,agora+2000);assert.equal(a.missoes.diaria.contagens.coleta,0);assert.equal(a.missoes.semanal.contagens.coleta,0);assert.ok(a.missoes.resgatadas.includes('coletor'));assert.notEqual(periodos(agora).semanal,periodos(agora+2000).semanal);});
test('correio usa conteúdo do servidor, mantém leitura e não duplica recompensas',()=>{const{g,a,b}=cena();g.notificarNovidade(a,{id:'presente-teste',aba:'correio',titulo:'Conteúdo de teste',texto:'Somente fixture de teste.',categoria:'recompensas',recompensa:{zeni:20,itens:{ki:1}}});assert.equal(b.novidades.length,0);assert.equal(g.action(a.id,{type:'correio',operacao:'arquivar',id:'presente-teste'}).ok,false);const z=a.zeni;assert.ok(g.action(a.id,{type:'correio',operacao:'resgatar',id:'presente-teste'}).ok);assert.equal(a.zeni,z+20);assert.equal(g.action(a.id,{type:'correio',operacao:'resgatar',id:'presente-teste'}).ok,false);const c=g.addPlayer('d','Teste',g.exportPlayer(a));assert.equal(c.novidades[0].resgatada,true);assert.equal(c.novidades[0].lida,true);assert.ok(g.action(a.id,{type:'correio',operacao:'arquivar',id:'presente-teste'}).ok);});
test('guildas validam nomes, convite, solicitações e hierarquia no servidor',()=>{const{g,a,b,c}=cena(),lista=contas(a,b,c),gs=g.guildas;assert.ok(gs.processar(a,criar,lista).ok);assert.equal(gs.processar(b,criar,lista).ok,false);const id=gs.doJogador(a.mercadoId).id;assert.ok(gs.processar(b,{operacao:'solicitar',guilda:id},lista).ok);assert.equal(gs.processar(c,{operacao:'responderSolicitacao',guilda:id,alvo:b.mercadoId,aceitar:true},lista).ok,false);assert.ok(gs.processar(a,{operacao:'responderSolicitacao',alvo:b.mercadoId,aceitar:true},lista).ok);assert.equal(gs.processar(b,{operacao:'cargo',alvo:a.mercadoId,cargo:'membro'},lista).ok,false);assert.ok(gs.processar(a,{operacao:'convidar',alvo:c.mercadoId},lista).ok);assert.ok(gs.processar(c,{operacao:'responderConvite',guilda:id,aceitar:true},lista).ok);assert.ok(gs.processar(a,{operacao:'cargo',alvo:b.mercadoId,cargo:'vice'},lista).ok);assert.equal(gs.processar(b,{operacao:'expulsar',alvo:a.mercadoId},lista).ok,false);assert.equal(gs.processar(a,{operacao:'sair'},lista).ok,false);assert.ok(gs.processar(a,{operacao:'transferir',alvo:c.mercadoId},lista).ok);assert.ok(gs.processar(a,{operacao:'sair'},lista).ok);const novo=new Guildas();novo.restaurar(gs.exportar());assert.equal(novo.doJogador(c.mercadoId).membros.find(m=>m.id===c.mercadoId).cargo,'lider');assert.equal(novo.doJogador(b.mercadoId).membros.find(m=>m.id===b.mercadoId).cargo,'vice');});
test('ranking pagina jogadores reais, empata corretamente e mostra posição própria fora da página',()=>{const gs=new Guildas(),lista=Array.from({length:25},(_,i)=>({id:'p'+i,nome:'Real '+i,nivel:10,xp:i,poder:10,kills:i,bossKills:0}));const r=rankingServidor(lista,'p0',{categoria:'nivel'},gs);assert.equal(r.linhas.length,20);assert.equal(r.eu.posicao,25);assert.equal(r.paginas,2);const empate=rankingServidor(lista,'p0',{categoria:'poder'},gs);assert.ok(empate.linhas.every(c=>c.posicao===1));assert.equal(rankingServidor([...lista,{...lista[0],id:'god',godmode:true}],'god',{},gs).total,25);const records=contasDoServidor({segredo:{mercadoId:'publico',name:'Real',level:2,xp:0},__guildas:{}},new Map());assert.equal(JSON.stringify(records).includes('segredo'),false);});
test('HTTP persiste configurações, missões, correio e guildas após reiniciar, com autorização',async()=>{const dir=await mkdtemp(join(tmpdir(),'dbi-abas-'));let app=await createGameServer({port:0,dataDir:dir});let token;try{const post=(path,d,t)=>fetch('http://127.0.0.1:'+app.port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:JSON.stringify(d)});const sessao=await criarSessaoTeste('http://127.0.0.1:'+app.port,'Persistir');token=sessao.token;assert.equal((await post('hud',{aba:'guilda'})).status,401);assert.ok((await(await post('hud',{aba:'guilda',...criar},token)).json()).ok);await post('action',{type:'preferencias',valor:{fps:30}},token);await post('action',{type:'acompanharMissao',id:'defensor'},token);await app.close();app=await createGameServer({port:0,dataDir:dir});const retorno=await reentrarSessaoTeste('http://127.0.0.1:'+app.port,token);const p=app.game.players.get(retorno.playerId);assert.equal(p.preferencias.fps,30);assert.equal(p.missoes.acompanhada,'defensor');assert.equal(app.game.guildas.doJogador(p.mercadoId).nome,criar.nome);const rank=await(await post('hud',{aba:'ranking'},token)).json();assert.equal(rank.total,1);}finally{await app.close();}});
test('histórico do correio impede novo resgate mesmo se a mensagem antiga sair da lista',()=>{const{g,a}=cena(),mensagem={id:'premio-unico',aba:'correio',titulo:'Fixture',texto:'Teste',recompensa:{zeni:1}};g.notificarNovidade(a,mensagem);assert.ok(g.action(a.id,{type:'correio',operacao:'resgatar',id:mensagem.id}).ok);a.novidades=[];g.notificarNovidade(a,mensagem);assert.equal(g.action(a.id,{type:'correio',operacao:'resgatar',id:mensagem.id}).ok,false);const salvo=g.addPlayer('salvo',a.name,g.exportPlayer(a));assert.ok(salvo.correioResgatadas.includes(mensagem.id));});
test('restaurar guilda não promove membro comum após transferência de liderança',()=>{const gs=new Guildas();gs.restaurar({guildas:[{id:'guilda-1',nome:'Teste',sigla:'TS',emblema:'★',requisito:1,membros:[{id:'membro',cargo:'membro'},{id:'lider',cargo:'lider'}],solicitacoes:[],convites:[]}]});assert.equal(gs.doJogador('membro').membros[0].cargo,'membro');assert.equal(gs.doJogador('lider').membros[1].cargo,'lider');});
test('resgates HTTP simultâneos entregam recompensa uma única vez',async()=>{const app=await createGameServer({port:0,dataDir:null});try{const base='http://127.0.0.1:'+app.port,post=(path,d,token)=>fetch(base+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(d)}).then(r=>r.json());const s=await criarSessaoTeste(base,'Resgate'),p=app.game.players.get(s.playerId);registrarMissao(p,'coleta',10);const antes=p.zeni;const r=await Promise.all([1,2].map(()=>post('action',{type:'resgatarMissao',id:'coletor'},s.token)));assert.equal(r.filter(v=>v.ok).length,1);assert.equal(p.zeni,antes+25);}finally{await app.close();}});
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
