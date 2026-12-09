import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Eventos } from '../server/eventos/gerenciador.mjs';
import { DURACAO_SALA_DO_TEMPO_MS as LIMITE, SALA_DO_TEMPO_ID as SALA } from '../server/eventos/sala-do-tempo.mjs';
import { Armazenamento } from '../server/armazenamento.mjs';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste,postTeste } from './auth-helper.mjs';

const metas=[10,20,30,50,75,100];
const pasta=new URL('../public/assets/condecoracoes/06-sala-do-tempo/',import.meta.url);
const pessoa=(personagem,campos={})=>({personagem,conta:'conta-'+personagem,name:personagem,
  nivel:80,planet:'terra',area:'vale',x:1,y:2,vivo:true,connected:true,...campos});
const medalhas=(eventos,id='heroi')=>eventos.perfil(pessoa(id)).colecao.filter(m=>m.categoria===SALA);
const metasObtidas=(eventos,id)=>medalhas(eventos,id).flatMap(m=>m.obtidas.map(o=>o.meta));

test('a Sala do Tempo publica seis artes e começa desabilitada, inclusive via API',async()=>{
  const manifesto=JSON.parse(await readFile(new URL('manifesto.json',pasta),'utf8'));
  assert.deepEqual((await readdir(pasta)).sort(),['manifesto.json',...manifesto.medals.map(m=>m.asset)].sort());
  const dir=await mkdtemp(join(tmpdir(),'dbi-sala-do-tempo-'));
  let servidor;
  try {
    servidor=await createGameServer({port:0,dataDir:dir});
    const base='http://127.0.0.1:'+servidor.port, sessao=await criarSessaoTeste(base,'Sala QA');
    const consultar=(aba,campos={})=>postTeste(base,'hud',{aba,...campos},sessao.token);
    const r=(await consultar('condecoracoes',{ondas:100})).dados.colecao.filter(m=>m.categoria===SALA);
    assert.deepEqual(r.map(m=>m.id),manifesto.medals.map(m=>m.id));
    assert.deepEqual(r.map(m=>m.niveis[0].meta),metas);
    for(const [index,medalha] of r.entries()) {
      const def=manifesto.medals[index];
      assert.equal(medalha.habilitada,false);
      assert.equal(medalha.nome['pt-BR'],def.name);
      assert.ok(medalha.nome.en && medalha.nome.es && medalha.descricao.en && medalha.descricao.es);
      const png=await readFile(new URL(def.asset,pasta));
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[1024,1024,6]);
      assert.equal(medalha.progresso,0);
      assert.deepEqual(medalha.obtidas,[]);
    }
    assert.equal((await consultar('eventos',{operacao:'registrarOndaSalaDoTempo',onda:100})).dados.ok,false);
    assert.equal((await consultar('condecoracoes',{operacao:'destacar',ids:['time_chamber_01']})).dados.ok,false);
    assert.equal(servidor.eventos.agendar(SALA).ok,false);
  } finally {
    await servidor?.close();
    await rm(dir,{recursive:true,force:true});
  }
});

test('a melhor tentativa valida ondas completas, mortes e prazo e persiste cada marco uma vez',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'dbi-sala-tentativas-'));
  let banco=new Armazenamento(dir), agora=100_000, eventos, falhar=false;
  const liberadas=[];
  const opcoes={
    agora:()=>agora,
    salaDoTempo:{habilitada:true,prazoReconexaoMs:10_000,
      chaveTentativa:(p,t)=>p.personagem+'-'+Math.floor(t/86_400_000)},
    instancias:{reservar:(_d,o,p)=>({id:o.id+':'+p.personagem}),reconectar:()=>true,
      liberar:(_d,_o,p)=>liberadas.push(p.instancia.id)},
    persistir:()=>{
      if(falhar) throw Error('Falha de escrita simulada');
      banco.salvar({__eventos:eventos.exportar()});
    },
  };
  function reservar(id='heroi',inicio=agora+60_000){
    const r=eventos.agendar(SALA,{inicio,chave:id+'-'+inicio});
    assert.equal(r.ok,true);
    eventos.tick();
    return {ocorrencia:r.id,personagem:id,instancia:r.id+':'+id,inicio};
  }
  const entrar=r=>eventos.entrar(r.ocorrencia,pessoa(r.personagem));
  const onda=(r,n)=>eventos.registrarOndaSalaDoTempo({...r,onda:n});
  const avancar=t=>{agora=t;eventos.tick();};
  const dia=86_400_000;
  try {
    eventos=new Eventos(opcoes);
    const primeira=reservar();
    const paralela=reservar('outro',primeira.inicio);
    assert.equal(eventos.entrar(primeira.ocorrencia,pessoa('dev',{contaDeTeste:true})).codigo,'personagem');
    assert.equal(entrar(primeira).ok,true);
    assert.equal(entrar(paralela).ok,true);
    avancar(primeira.inicio);
    assert.equal(onda({...primeira,instancia:paralela.instancia},1),false);
    assert.equal(onda({...primeira,personagem:'outro'},1),false);
    assert.equal(eventos.contribuir({...primeira,tipo:'especial-ondas',id:'onda-1',valor:1,
      contexto:{origem:'onda confirmada pela instância',instancia:primeira.instancia,onda:1}}),false);
    assert.equal(onda(primeira,2),false);
    for(let n=1;n<=9;n++) assert.equal(onda(primeira,n),true);
    assert.equal(onda(primeira,9),false);
    assert.equal(eventos.registrarMorteSalaDoTempo(primeira),true);
    assert.equal(eventos.registrarMorteSalaDoTempo(primeira),false);
    assert.equal(medalhas(eventos)[0].progresso,9);
    assert.deepEqual(metasObtidas(eventos),[]);
    assert.deepEqual(metasObtidas(eventos,'outro'),[]);
    assert.ok(liberadas.includes(primeira.instancia));
    assert.equal(entrar(reservar()).codigo,'tentativaSala');

    avancar(dia+100_000);
    const segunda=reservar();
    assert.equal(entrar(segunda).ok,true);
    avancar(segunda.inicio);
    for(let n=1;n<=10;n++) assert.equal(onda(segunda,n),true);
    eventos.desconectar('heroi');
    assert.equal(onda(segunda,11),false);
    eventos.reconectar('heroi');
    falhar=true;
    assert.throws(()=>eventos.registrarMorteSalaDoTempo(segunda),/Falha de escrita/);
    assert.deepEqual(metasObtidas(eventos),[]);
    falhar=false;
    assert.equal(eventos.registrarMorteSalaDoTempo(segunda),true);
    assert.deepEqual(metasObtidas(eventos),[10]);
    const dataObtida=medalhas(eventos)[0].obtidas[0].desbloqueadaEm;

    banco.fechar();banco=new Armazenamento(dir);
    eventos=new Eventos({...opcoes,estado:banco.carregar().__eventos});
    assert.deepEqual(metasObtidas(eventos),[10]);
    assert.equal(entrar(reservar()).codigo,'tentativaSala');

    avancar(2*dia+100_000);
    const tope=reservar();
    assert.equal(entrar(tope).ok,true);
    avancar(tope.inicio);
    for(let n=1;n<=101;n++) assert.equal(onda(tope,n),true);
    assert.deepEqual(metasObtidas(eventos),[10]);
    agora=tope.inicio+LIMITE;
    assert.equal(onda(tope,102),false);
    eventos.tick();
    eventos.tick();
    assert.deepEqual(metasObtidas(eventos),metas);
    assert.ok(medalhas(eventos).every(m=>m.progresso===101 && m.obtidas.length===1));
    assert.equal(medalhas(eventos)[0].obtidas[0].desbloqueadaEm,dataObtida);
    assert.equal(medalhas(eventos,'outro')[0].progresso,0);
  } finally {
    banco.fechar();
    await rm(dir,{recursive:true,force:true});
  }
});

test('a ativação exige integração explícita da arena, política diária e prazo de reconexão',()=>{
  assert.throws(()=>new Eventos({salaDoTempo:{habilitada:true}}),/exige adaptador/);
  assert.throws(()=>new Eventos({definicoes:[{id:SALA}]}),/configuração autoritativa/);
});
