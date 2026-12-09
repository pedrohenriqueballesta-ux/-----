import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { condecorarEvento, registrarCondecoracoes } from '../server/eventos/condecoracoes.mjs';
import { Eventos } from '../server/eventos/gerenciador.mjs';
import { Armazenamento } from '../server/armazenamento.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const ids=[
  'world_boss_1', 'world_boss_10', 'world_boss_50', 'world_boss_100',
  'world_boss_250', 'world_boss_500', 'world_boss_first_place', 'world_boss_all',
];
const pasta=new URL('../public/assets/condecoracoes/05-world-boss/',import.meta.url);
const colecao=(eventos,personagem)=>eventos.perfil({personagem}).colecao.filter(m=>m.categoria==='world-boss');

test('catálogo World Boss publica as oito artes e os requisitos oficiais em três idiomas',async()=>{
  const manifesto=JSON.parse(await readFile(new URL('manifesto.json',pasta),'utf8'));
  const medalhas=colecao(new Eventos(),'jogador');
  assert.deepEqual(medalhas.map(m=>m.id),ids);
  assert.deepEqual(medalhas.map(m=>m.niveis[0]?.meta??null),[1,10,50,100,250,500,1,null]);
  assert.deepEqual((await readdir(pasta)).sort(),['manifesto.json',...ids.map(id=>id+'.png')].sort());
  for (const medalha of medalhas) {
    const oficial=manifesto.medalhas.find(m=>m.id===medalha.id);
    assert.equal(medalha.nome['pt-BR'],oficial.nome);
    assert.equal(medalha.estagio['pt-BR'],oficial.estagio);
    assert.equal(medalha.sprite,'/assets/condecoracoes/05-world-boss/'+oficial.arquivo);
    assert.equal(medalha.habilitada,false);
    assert.equal(medalha.fonte,medalha.id==='world_boss_all'?'colecao-world-boss':'pendente');
    assert.deepEqual(medalha.obtidas,[]);
    for (const idioma of ['pt-BR','en','es']) assert.ok(medalha.requisitos[0][idioma]);
    const png=await readFile(new URL(oficial.arquivo,pasta));
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.equal(png[25],6);
    assert.equal(png.readUInt32BE(16),1024);
    assert.equal(png.readUInt32BE(20),1024);
  }
});

test('vitórias, ranking, repetições e dados antigos não habilitam condecorações pendentes',()=>{
  const eventos=new Eventos(), registro=registrarCondecoracoes();
  const estado=eventos.exportar().condecoracoes;
  const pessoa={personagem:'jogador',colocacao:1,objetivos:[]};
  eventos.sincronizarCondecoracoes({...pessoa,estatisticas:{bossKills:999,worldBossWins:500},worldBossWins:500});
  for (const resultado of ['FAILED','COMPLETED','COMPLETED']) {
    for (const marcas of [{},{teste:true}]) {
      for (const participante of [pessoa,{...pessoa,invalido:true},{...pessoa,simulado:true}]) {
        assert.equal(condecorarEvento(registro,estado,
          {id:'world-boss-1',definicao:'world-boss',resultado,...marcas},participante,1000),false);
      }
    }
  }
  assert.deepEqual(estado,{});
  assert.equal(eventos.perfil(pessoa,'destacar',[ids[0]]).ok,false);
  const restaurado=new Eventos({estado:structuredClone(eventos.exportar())});
  for (const id of [pessoa.personagem,'outro']) assert.ok(colecao(restaurado,id).every(m=>!m.obtidas.length));
});

const definirChefe=(id,especie=id)=>({
  id,especieColecaoWorldBoss:especie,categoria:'world-boss',modalidade:'cooperativo',
  nome:id,descricao:'Ocorrência de teste automatizado',max:5,
  aberturaMs:500,anuncioMs:500,duracaoMs:2000,pesos:{dano:1,objetivos:1},contribuicaoMinima:5,
  validarContribuicao:({contexto})=>contexto?.confirmado===true,
  vitoria:o=>Object.values(o.participantes).some(p=>p.objetivos.includes('derrotado')),
});

test('Matador de Lendas conta espécies oficiais uma vez, persiste e mantém a medalha ao ampliar a coleção',async()=>{
  const pasta=await mkdtemp(join(tmpdir(),'world-boss-condecoracoes-'));
  let agora=1000, banco=new Armazenamento(pasta), eventos;
  const definicoes=[definirChefe('chefe-a'),definirChefe('encore-a','chefe-a'),definirChefe('chefe-b'),
    {...definirChefe('chefe-teste'),especieColecaoWorldBoss:undefined,teste:true}];
  const abrirServidor=()=>new Eventos({definicoes,agora:()=>agora,estado:banco.carregar().__eventos,
    persistir:()=>banco.salvar({__eventos:eventos.exportar()})});
  const pessoa=personagem=>({personagem,conta:'conta-'+personagem,name:personagem,vivo:true,connected:true,nivel:1});
  const progresso=id=>colecao(eventos,id).find(m=>m.id==='world_boss_all');
  function rodada(chefe,{vitoria=true,teste=false}={}){
    const inicio=agora+1000;
    const {id}=eventos.agendar(chefe,{inicio});
    agora=inicio-500; eventos.tick();
    for (const idPessoa of ['aliado','finalizador','presenca','dev']) {
      const p={...pessoa(idPessoa),teste,contaDeTeste:idPessoa==='dev'};
      assert.equal(eventos.entrar(id,p).ok,teste || idPessoa!=='dev');
    }
    agora=inicio; eventos.tick();
    eventos.desconectar('aliado'); eventos.reconectar('aliado');
    const dano={ocorrencia:id,personagem:'aliado',tipo:'dano',valor:5,id:'contribuicao'};
    assert.equal(eventos.contribuir(dano),false);
    assert.equal(eventos.contribuir({...dano,contexto:{confirmado:true}}),true);
    assert.equal(eventos.contribuir({...dano,contexto:{confirmado:true}}),false);
    if(vitoria) assert.equal(eventos.contribuir({ocorrencia:id,personagem:'finalizador',tipo:'objetivos',
      valor:8,id:'objetivo',objetivo:'derrotado',contexto:{confirmado:true}}),true);
    agora+=vitoria?1:2000;
    eventos.tick();
    eventos.tick();
    assert.equal(eventos.ocorrencia(id).resultado,vitoria?'COMPLETED':'FAILED');
  }

  try {
    eventos=abrirServidor();
    assert.equal(progresso('aliado').niveis[0].meta,2);
    rodada('chefe-a',{vitoria:false});
    rodada('chefe-teste',{teste:true});
    assert.equal(progresso('aliado').progresso,0);
    rodada('chefe-a');
    rodada('encore-a');
    assert.equal(progresso('aliado').progresso,1);
    assert.deepEqual(progresso('aliado').obtidas,[]);
    banco.fechar();
    banco=new Armazenamento(pasta);
    eventos=abrirServidor();
    assert.equal(progresso('aliado').progresso,1);
    rodada('chefe-b');

    assert.equal(progresso('aliado').progresso,2);
    assert.deepEqual(progresso('aliado').obtidas,[{meta:2,desbloqueadaEm:agora,progresso:2}]);
    assert.equal(progresso('presenca').progresso,0);
    assert.equal(progresso('dev').progresso,0);
    const registro=banco.carregar().__eventos.condecoracoes.aliado.obtidas.world_boss_all;
    assert.deepEqual(Object.keys(registro.evidencias).sort(),['chefe-a','chefe-b']);
    assert.equal(eventos.perfil(pessoa('aliado'),'destacar',['world_boss_all']).ok,true);

    definicoes.push(definirChefe('chefe-c'));
    banco.fechar();
    banco=new Armazenamento(pasta);
    eventos=abrirServidor();
    eventos.reconectar('aliado');
    assert.deepEqual(progresso('aliado').obtidas,registro.niveis);
    assert.deepEqual(eventos.perfil(pessoa('aliado')).destaques,['world_boss_all']);
    assert.ok(colecao(eventos,'aliado').filter(m=>m.id!=='world_boss_all').every(m=>!m.obtidas.length));
  } finally {
    banco.fechar();
    await rm(pasta,{recursive:true,force:true});
  }
});

test('uma espécie oficial exige validação de contribuição e condição de vitória configuradas no servidor',()=>{
  for(const campos of [{vitoria:null},{validarContribuicao:null},{contribuicaoMinima:undefined},{teste:true}]) {
    assert.throws(()=>new Eventos({definicoes:[{...definirChefe('chefe'),...campos}]}),/coleção oficial/);
  }
});
