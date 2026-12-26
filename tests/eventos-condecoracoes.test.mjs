import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { Eventos } from '../server/eventos/gerenciador.mjs';
import { registrarEventos } from '../server/eventos/registro.mjs';
import { horariosDoEvento } from '../server/eventos/agenda.mjs';
import { criacaoConfiavel } from '../server/eventos/condecoracoes.mjs';
import { prepararEntrega } from '../server/eventos/integracao.mjs';
import { createGameServer } from '../server.mjs';
import { xpForLevel } from '../public/shared/nucleo/characters.mjs';
import { Game } from '../public/shared/index.mjs';
import { criarSessaoTeste, postTeste, reentrarSessaoTeste } from './auth-helper.mjs';

const inicio=Date.UTC(2026,0,1);
const participante=(personagem='jogador',outros={})=>({
  personagem,conta:'conta-'+personagem, name:personagem, nivel:100, planet:'terra',area:'vale',
  x:1,y:2,vivo:true,connected:true,...outros,
});
const definicao=(d={})=>({
  id:'ensaio', nome:'Ensaio', descricao:'Definição da suíte', categoria:'amostra',
  modalidade:'publico', duracaoMs:5000, aberturaMs:500, anuncioMs:1000, max:3, nivelMin:5,
  pesos:{objetivos:1,dano:1,atividade:100}, contribuicaoMinima:2,
  validarContribuicao:({contexto})=>contexto?.confirmado===true,
  vitoria:o=>Object.values(o.participantes).some(p=>p.objetivos.includes('vitoria')),
  recompensas:[{id:'ficha',criterio:'ranking',ate:1,premios:[{tipo:'medalhas',quantidade:4},{tipo:'zeni',quantidade:9}]}],
  ...d,
});
const medalha=(d={})=>({
  id:'vencedor', nome:'Vencedor', descricao:'Venceu ocorrências qualificadas', categoria:'eventos-coletivos',
  raridade:'rara', sprite:'evento', fonte:'evento', evento:'ensaio', criterio:'vitoria', niveis:[{meta:1},{meta:2}],...d,
});
function ambiente(opcoes={}) {
  let tempo=inicio, salvo;
  const tempoPara=v=>{tempo=v;};
  const estado=()=>structuredClone(salvo);
  const eventos=new Eventos({definicoes:[definicao()], ...opcoes, agora:()=>tempo,
    persistir:()=>{opcoes.persistir?.(); salvo=structuredClone(eventos.exportar());}});
  const ir=t=>{tempoPara(t);eventos.tick();};
  const abrir=(quando=tempo+1000)=>{const r=eventos.agendar('ensaio',{inicio:quando}); assert.equal(r.ok,true); ir(quando-500); return r.id;};
  const concluir=(ocorrencia,personagem='jogador')=>{
    assert.equal(eventos.contribuir({ocorrencia,personagem,id:'resultado',tipo:'objetivos',valor:2,objetivo:'vitoria',contexto:{confirmado:true}}),true);
    eventos.tick();
  };
  return {eventos,ir,abrir,concluir,estado,tempoPara};
}

test('valida configuração e agenda UTC diária, semanal, mensal, aleatória, sazonal e por condições do mundo',()=>{
  assert.throws(()=>registrarEventos([definicao(),definicao()]),/id/);
  assert.throws(()=>registrarEventos([definicao({modalidade:'individual'})]),/lotação/);
  const agora=Date.UTC(2026,0,31,13);
  const hs=agenda=>horariosDoEvento(registrarEventos([definicao({agenda})]).get('ensaio'),agora);
  assert.equal(hs({tipo:'diario',desde:Date.UTC(2026,0,30,10),horaUtc:14})[0],Date.UTC(2026,0,31,14));
  assert.equal(hs({tipo:'semanal',diaSemanaUtc:0,horaUtc:15})[0],Date.UTC(2026,1,1,15));
  assert.equal(hs({tipo:'mensal',diaMes:31,horaUtc:12})[0],Date.UTC(2026,2,31,12));
  const aleatorio={tipo:'aleatorio',intervaloMs:86400000};
  assert.deepEqual(hs(aleatorio),hs({...aleatorio}));
  assert.deepEqual(hs({tipo:'sazonal',horarios:[agora+2000,agora+2000,agora+6000]}),[agora+2000,agora+6000]);
  const {eventos}=ambiente({definicoes:[definicao({agenda:{tipo:'mundo'}})]});
  assert.equal(eventos.agendar('ensaio').ok,false);
  const sinal={inicio:inicio+2000,origem:'mundo',chave:'sinal-1'};
  assert.deepEqual(eventos.agendar('ensaio',sinal),eventos.agendar('ensaio',sinal));
});

test('transições, conflito de agenda, elegibilidade, lotação, saída e retorno do adaptador',()=>{
  const retornos=[];
  const {eventos,abrir,ir,concluir}=ambiente({definicoes:[
    definicao({max:2,exclusividade:'arena',retorno:origem=>({...origem,x:9})}),
    definicao({id:'paralelo',exclusividade:'arena'}),
  ],instancias:{reservar:(d,o,p)=>({id:'local',origem:{x:p.x}}),reconectar:()=>true,liberar:(d,o,p,origem)=>retornos.push(origem.x)}});
  const quando=inicio+1000, id=abrir(quando);
  assert.equal(eventos.entrar(id,participante('baixo',{nivel:1})).codigo,'nivel');
  assert.equal(eventos.entrar(id,participante('god',{godmode:true})).codigo,'personagem');
  assert.equal(eventos.entrar(id,participante()).ok,true);
  assert.equal(eventos.entrar(id,participante('outro')).ok,true);
  assert.equal(eventos.entrar(id,participante('terceiro')).codigo,'lotado');
  assert.equal(eventos.sair(id,participante('outro')).ok,true);
  const conflito=eventos.agendar('paralelo',{inicio:quando+100}).id;
  ir(quando+100);
  assert.equal(eventos.ocorrencia(conflito).estado,'CANCELLED');
  assert.equal(eventos.ocorrencia(id).estado,'ACTIVE');
  concluir(id);
  assert.equal(eventos.ocorrencia(id).resultado,'COMPLETED');
  assert.deepEqual(Object.keys(eventos.ocorrencia(id).transicoes),['SCHEDULED','ANNOUNCED','OPEN','ACTIVE','COMPLETED','REWARDING','CLOSED']);
  assert.deepEqual(retornos,[9,9]);
  assert.equal(eventos.cancelar(id).ok,false);
});

test('ranking, contribuição efetiva, duplicações, atividade AFK, recompensas pendentes e falha de escrita',()=>{
  let falhar=false;
  const {eventos,ir,abrir,concluir,estado}=ambiente({persistir:()=>{if(falhar)throw Error('SQLite indisponível');}});
  const id=abrir(), a=participante(), b=participante('outro');
  eventos.entrar(id,a);eventos.entrar(id,b);ir(inicio+1000);
  const contrib={ocorrencia:id,personagem:b.personagem,id:'atividade-1',tipo:'atividade',valor:200,contexto:{confirmado:true}};
  assert.equal(eventos.contribuir({...contrib,contexto:null}),false);
  assert.equal(eventos.contribuir(contrib),true);
  assert.equal(eventos.contribuir(contrib),false);
  concluir(id);
  assert.equal(eventos.resumo(b).recompensas.length,0);
  assert.equal(eventos.resumo(a).estatisticas.melhor,1);
  const premio=eventos.resumo(a).recompensas[0];
  assert.equal(premio.premios[0].tipo,'fichas');
  assert.equal(eventos.resgatar(premio.id,b,()=>{}).ok,false);
  assert.equal(eventos.resgatar(premio.id,{...a,connected:false},()=>{}).ok,false);
  assert.equal(eventos.resgatar(premio.id,a,()=>({ok:false,codigo:'mochila'})).codigo,'mochila');
  let carteira=0;
  const entregar=ps=>({ok:true,aplicar:()=>{carteira+=ps[0].quantidade;},desfazer:()=>{carteira-=ps[0].quantidade;}});
  falhar=true;
  assert.throws(()=>eventos.resgatar(premio.id,a,entregar),/SQLite/);
  assert.equal(carteira,0);
  assert.equal(eventos.resumo(a).fichas,0);
  falhar=false;
  assert.equal(eventos.resgatar(premio.id,a,entregar).ok,true);
  assert.equal(carteira,9);
  const restaurado=new Eventos({definicoes:[definicao()],estado:estado()});
  assert.equal(restaurado.resumo(a).fichas,4);
  assert.equal(restaurado.resgatar(premio.id,a,entregar).repetido,true);
  assert.equal(carteira,9);
});

test('reconexão após reinicialização, encerramento expirado e cancelamento sem prêmio',()=>{
  const {eventos,abrir,ir,estado}=ambiente();
  const id=abrir(); eventos.entrar(id,participante()); ir(inicio+1000);
  let agora=inicio+1500;
  const recuperado=new Eventos({definicoes:[definicao()],estado:estado(),agora:()=>agora});
  assert.equal(recuperado.ocorrencia(id).participantes.jogador.offlineDesde,agora);
  recuperado.reconectar('jogador');
  assert.equal(recuperado.ocorrencia(id).participantes.jogador.offlineDesde,null);
  agora=inicio+6500;recuperado.tick();
  assert.equal(recuperado.ocorrencia(id).resultado,'FAILED');
  assert.equal(recuperado.resumo(participante()).recompensas.length,0);
  const outro=recuperado.agendar('ensaio',{inicio:agora+2000}).id;
  assert.equal(recuperado.cancelar(outro).ok,true);
  assert.equal(recuperado.ocorrencia(outro).estado,'CANCELLED');
});

test('idade real em UTC, marcos permanentes, fundador desabilitado e data legada desconhecida',()=>{
  const criacao=Date.UTC(2025,7,31,14);
  const conta={usuario:'normal',criadoEm:criacao-1000};
  const c={id:randomUUID(),criadoEm:criacao};
  assert.equal(criacaoConfiavel(conta,c,inicio),criacao);
  assert.equal(criacaoConfiavel(conta,{...c,id:'a'.repeat(32)},inicio),null);
  assert.equal(criacaoConfiavel(conta,{...c,criadoEm:null},inicio),null);
  assert.equal(criacaoConfiavel(conta,{...c,criadoEm:inicio+1},inicio),null);
  assert.equal(criacaoConfiavel({...conta,usuario:'dev'},c,inicio),null);
  const {eventos,tempoPara,estado}=ambiente();
  const p=participante(c.id,{criadoEm:criacao});
  tempoPara(Date.UTC(2025,10,30,14)-1);eventos.sincronizarCondecoracoes(p);
  assert.equal(eventos.perfil(p).colecao[0].obtidas.length,0);
  tempoPara(Date.UTC(2025,10,30,14));eventos.sincronizarCondecoracoes(p);
  assert.deepEqual(eventos.perfil(p).colecao[0].obtidas.map(n=>n.meta),[3]);
  tempoPara(Date.UTC(2026,1,28,14));eventos.sincronizarCondecoracoes({...p,godmode:true});
  assert.equal(eventos.perfil(p).colecao[0].obtidas.length,1);
  eventos.sincronizarCondecoracoes(p);eventos.sincronizarCondecoracoes(p);
  assert.deepEqual(eventos.perfil(p).colecao[0].obtidas.map(n=>n.meta),[3,6]);
  assert.equal(eventos.perfil(p).colecao.find(d=>d.id==='fundador').habilitada,false);
  assert.equal(eventos.perfil(p,'destacar',['fundador']).ok,false);
  assert.equal(eventos.perfil(p,'destacar',['tempo-de-servico','tempo-de-servico']).ok,false);
  assert.equal(eventos.perfil(p,'desbloquear',['fundador']).ok,false);
  assert.equal(eventos.perfil(p,'destacar',['tempo-de-servico']).ok,true);
  const restaurado=new Eventos({definicoes:[definicao()],estado:estado()});
  assert.deepEqual(restaurado.perfil(p).destaques,['tempo-de-servico']);
  assert.deepEqual(restaurado.perfil(participante('outro')).destaques,[]);
});

test('condecorações por conclusão qualificada evoluem, só uma vez por ocorrência, exceto eventos administrativos ou God Mode',()=>{
  const {eventos,ir,abrir,concluir}=ambiente({condecoracoes:[medalha(),medalha({id:'teste',evento:'privado'})],
    definicoes:[definicao(),definicao({id:'privado',teste:true})]});
  const p=participante(), outro=participante('invalido');
  for(let i=1;i<=2;i++) {
    const quando=inicio+i*2000, id=abrir(quando);
    eventos.entrar(id,p);eventos.entrar(id,outro);ir(quando);
    eventos.contribuir({ocorrencia:id,personagem:outro.personagem,tipo:'dano',id:'dano',valor:20,contexto:{confirmado:true}});
    eventos.invalidarParticipacao(outro.personagem);
    concluir(id);eventos.tick();
  }
  assert.deepEqual(eventos.perfil(p).colecao.find(d=>d.id==='vencedor').obtidas.map(n=>n.meta),[1,2]);
  assert.equal(eventos.perfil(outro).colecao.find(d=>d.id==='vencedor').obtidas.length,0);
  const quando=inicio+7000, teste=eventos.agendar('privado',{inicio:quando}).id;
  ir(quando-500);assert.equal(eventos.entrar(teste,p).ok,false);
  eventos.entrar(teste,{...p,teste:true});ir(quando);concluir(teste);
  assert.equal(eventos.perfil(p).colecao.find(d=>d.id==='teste').obtidas.length,0);
  assert.equal(eventos.resumo(p).historico.some(o=>o.id===teste),false);
});

test('prepara itens e Zeni em cópia e mantém lotes pendentes quando a mochila está cheia',()=>{
  const game=new Game({populate:false}), p=game.addPlayer('teste','Teste');
  const zeni=p.zeni, antes=p.inventory.food??0;
  assert.equal(prepararEntrega(game,p,[{tipo:'item',item:'food',quantidade:99999}]).codigo,'mochila');
  const entrega=prepararEntrega(game,p,[{tipo:'item',item:'food',quantidade:1},{tipo:'zeni',quantidade:4},{tipo:'xp',quantidade:8}]);
  assert.equal(entrega.ok,true);assert.equal(p.zeni,zeni);
  entrega.aplicar();assert.equal(p.zeni,zeni+4);assert.equal(p.inventory.food,antes+1);
  entrega.desfazer();assert.equal(p.zeni,zeni);assert.equal(p.inventory.food??0,antes);
});

test('HUD autenticada recusa controle de terceiros e preserva destaques em SQLite após reconexão',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'dbi-fase01-api-')); let app;
  try {
    app=await createGameServer({port:0,dataDir:dir});
    let base='http://127.0.0.1:'+app.port;
    const u=await criarSessaoTeste(base,'Colecionador'), conta=app.autenticacao.contas.get(u.conta.id);
    const antes=await postTeste(base,'hud',{aba:'condecoracoes'},u.token);
    assert.equal(antes.dados.criacaoConhecida,true);
    assert.equal(antes.dados.colecao[0].obtidas.length,0);
    assert.equal((await postTeste(base,'hud',{aba:'eventos',operacao:'adminListar'},u.token)).dados.codigo,'permissao');
    assert.deepEqual((await postTeste(base,'hud',{aba:'eventos'},u.token)).dados.eventos,[]);
    assert.equal((await postTeste(base,'hud',{aba:'eventos',operacao:'contribuir',valor:99999},u.token)).dados.ok,false);
    assert.equal((await postTeste(base,'hud',{aba:'condecoracoes',operacao:'destacar',ids:['tempo-de-servico'],criadoEm:1},u.token)).dados.ok,false);
    const personagem=conta.personagens[0], antigo=Date.now()-210*86_400_000;
    conta.criadoEm=personagem.criadoEm=antigo;
    const legitimo=await postTeste(base,'hud',{aba:'condecoracoes'},u.token);
    assert.equal(legitimo.dados.colecao[0].obtidas.length,2);
    const salvo=await postTeste(base,'hud',{aba:'condecoracoes',operacao:'destacar',ids:['tempo-de-servico']},u.token);
    assert.deepEqual(salvo.dados.destaques,['tempo-de-servico']);
    await app.close(); app=null;
    app=await createGameServer({port:0,dataDir:dir,administradoresEventos:[conta.id],mfaObrigatorio:false});
    base='http://127.0.0.1:'+app.port;
    await reentrarSessaoTeste(base,u.token);
    assert.deepEqual((await postTeste(base,'hud',{aba:'condecoracoes'},u.token)).dados.destaques,['tempo-de-servico']);
    assert.equal((await postTeste(base,'hud',{aba:'eventos',operacao:'adminListar'},u.token)).res.status,200);
    assert.equal((await postTeste(base,'hud',{aba:'eventos',operacao:'adminTeste'},u.token)).dados.codigo,'permissao');
    await app.close(); app=null;
    const db=new DatabaseSync(join(dir,'jogo.db'));
    db.prepare('UPDATE estado SET valor=? WHERE chave=?').run('{corrompido','__eventos'); db.close();
    await assert.rejects(()=>createGameServer({port:0,dataDir:dir}),/__eventos/);
    const preservado=new DatabaseSync(join(dir,'jogo.db'));
    assert.equal(preservado.prepare('SELECT valor FROM estado WHERE chave=?').get('__eventos').valor,'{corrompido');
    preservado.close();
  } finally {
    await app?.close();
    await rm(dir,{recursive:true,force:true});
  }
});

test('duas solicitações de resgate e reinício do servidor persistem a entrega e as fichas como uma transação',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'dbi-fase01-entrega-')); let app, controle, consumoSse;
  const def=definicao({nivelMin:1,aberturaMs:1000,anuncioMs:1000});
  def.recompensas[0].premios.push({tipo:'xp',quantidade:1});
  try {
    app=await createGameServer({port:0,dataDir:dir,definicoesEventos:[def]});
    let base='http://127.0.0.1:'+app.port;
    const u=await criarSessaoTeste(base,'Entrega de evento');
    const conectar=async()=>{
      controle=new AbortController();
      const resposta=await fetch(base+'/api/events',{headers:{Authorization:'Bearer '+u.token},signal:controle.signal});
      assert.equal(resposta.status,200);
      consumoSse=resposta.body.pipeTo(new WritableStream()).catch(erro=>{if(erro.name!=='AbortError')throw erro;});
    };
    await conectar();
    const fake=Date.now(); app.eventos.agora=()=>fake;
    const plano=app.eventos.agendar('ensaio',{inicio:fake+1000});
    assert.equal(plano.ok,true);app.eventos.tick();
    const hud=(d={})=>postTeste(base,'hud',{aba:'eventos',...d},u.token);
    assert.equal((await hud({operacao:'entrar',id:plano.id})).dados.ok,true);
    app.eventos.agora=()=>fake+1000;app.eventos.tick();
    assert.equal(app.eventos.contribuir({ocorrencia:plano.id,personagem:u.characterId,tipo:'objetivos',id:'feito',objetivo:'vitoria',valor:2,contexto:{confirmado:true}}),true);
    app.eventos.tick();
    const premio=(await hud()).dados.recompensas[0];
    const p=[...app.sessions.values()][0], zeni=p.zeni;
    p.level=99;p.xp=xpForLevel(99)-1;
    const entregas=await Promise.all([hud({operacao:'resgatar',id:premio.id}),hud({operacao:'resgatar',id:premio.id})]);
    assert.ok(entregas.every(r=>r.dados.ok),JSON.stringify(entregas.map(r=>r.dados)));
    assert.equal(entregas.filter(r=>r.dados.repetido).length,1);
    assert.equal(p.zeni,zeni+9);
    assert.equal(p.level,100);
    assert.equal((await postTeste(base,'hud',{aba:'condecoracoes'},u.token)).dados.colecao.find(d=>d.id==='level_100').obtidas.length,1);
    assert.equal((await hud()).dados.fichas,4);
    controle.abort();await consumoSse;
    await app.close();app=null;
    app=await createGameServer({port:0,dataDir:dir,definicoesEventos:[def]});
    base='http://127.0.0.1:'+app.port;
    await reentrarSessaoTeste(base,u.token);
    await conectar();
    assert.equal((await hud({operacao:'resgatar',id:premio.id})).dados.repetido,true);
    assert.equal((await hud()).dados.fichas,4);
    assert.equal([...app.sessions.values()][0].zeni,zeni+9);
    assert.equal([...app.sessions.values()][0].level,100);
  } finally {
    controle?.abort();await consumoSse;await app?.close();await rm(dir,{recursive:true,force:true});
  }
});

test('gancho de combate envia só HP perdido e abate do alvo marcado, excluindo o God Mode',()=>{
  const contribuicoes=[];
  const game = new Game({populate:false,eventoCombate:d=>contribuicoes.push(d)});
  const jogador=game.addPlayer('ator','Ator');
  Object.assign(jogador,{connected:true,personagemId:'ator',planet:'namekusei',area:'norte',x:1500,y:1500});
  const mob={id:'alvo',type:'inseto',name:'Alvo',hp:6,x:1520,y:1500,planet:jogador.planet,area:jogador.area,defesa:0,
    eventoOcorrenciaId:'ensaio:1',eventoInstanciaId:'ensaio:1:grupo',xp:0,level:1};
  game.mobs.set(mob.id,mob);
  assert.equal(game.hit(jogador,mob,2),true);
  jogador.godmode=true;game.hit(jogador,mob,1);jogador.godmode=false;
  assert.equal(game.hit(jogador,mob,500),true);
  assert.equal(game.hit(jogador,mob,500),false);
  assert.deepEqual(contribuicoes.map(d=>[d.dano,d.abate,d.contexto.instancia]),[[2,false,'ensaio:1:grupo'],[3,true,'ensaio:1:grupo']]);
});

test('Coleção 01 mantém os IDs e as oito artes do manifesto e permite destacar cada grau obtido',async()=>{
  const { readFile } = await import('node:fs/promises');
  const manifesto=JSON.parse(await readFile(new URL('../public/assets/condecoracoes/01-tempo-de-servico/manifesto.json',import.meta.url),'utf8'));
  for (const d of manifesto.medalhas) {
    const png=await readFile(new URL('../public/assets/condecoracoes/01-tempo-de-servico/'+d.arquivo,import.meta.url));
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.equal(png[25],6);
  }
  const {eventos,tempoPara,estado}=ambiente();
  const p=participante('veterano',{criadoEm:Date.UTC(2026,0,31)});
  tempoPara(Date.UTC(2026,6,31));
  eventos.sincronizarCondecoracoes(p);
  const colecao=eventos.perfil(p).colecao;
  assert.deepEqual(colecao[0].niveis.map(n=>n.id),manifesto.medalhas.slice(1).map(n=>n.id));
  assert.deepEqual(colecao.find(d=>d.idArte==='service_founder').obtidas,[]);
  assert.equal(eventos.perfil(p,'destacar',['service_founder']).ok,false);
  assert.equal(eventos.perfil(p,'destacar',['service_1_year']).ok,false);
  const ids=['service_3_months','service_6_months'];
  assert.deepEqual(eventos.perfil(p,'destacar',ids).destaques,ids);
  assert.deepEqual(new Eventos({estado:estado()}).perfil(p).destaques,ids);
});
