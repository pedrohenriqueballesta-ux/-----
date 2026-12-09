import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { condecorarEvento, registrarCondecoracoes } from '../server/eventos/condecoracoes.mjs';
import { Eventos } from '../server/eventos/gerenciador.mjs';

const pasta=new URL('../public/assets/condecoracoes/08-esferas-do-dragao/',import.meta.url);
const categoria='esferas-do-dragao';
const personagem={personagem:'jogador'};
const colecao=eventos=>eventos.perfil(personagem).colecao.filter(m=>m.categoria===categoria);

test('Esferas do Dragão registra sete artes em ordem, com IDs únicos e sem metas fictícias',async()=>{
  const manifesto=JSON.parse(await readFile(new URL('manifesto.json',pasta),'utf8'));
  const catalogo=new Eventos().perfil(personagem).colecao;
  const medalhas=catalogo.filter(m=>m.categoria===categoria);
  assert.equal(medalhas.length,7);
  assert.deepEqual(medalhas.map(m=>m.nome['pt-BR']),[
    'Primeiro Desejo','Chamado de Shenlong','Guardião das Esferas','Escolhido de Shenlong',
    'Mestre dos Desejos','Lenda de Shenlong','Legado de Shenlong',
  ]);
  assert.deepEqual(medalhas.map(m=>m.id),manifesto.medals.map(m=>m.id));
  assert.equal(new Set(catalogo.map(m=>m.id)).size,catalogo.length);
  assert.deepEqual((await readdir(pasta)).sort(),['manifesto.json',...manifesto.medals.map(m=>m.asset)].sort());
  for(const id of manifesto.original_plan_superseded) assert.ok(!catalogo.some(m=>m.id===id));
  for(const [i,medalha] of medalhas.entries()) {
    const def=manifesto.medals[i];
    assert.equal(def.stars,i+1);
    assert.equal(def.unlock.threshold,null);
    assert.equal(medalha.nome['pt-BR'],def.name);
    assert.equal(medalha.nome.en,def.translations.en);
    assert.equal(medalha.nome.es,def.translations.es);
    assert.equal(medalha.sprite,'/assets/condecoracoes/08-esferas-do-dragao/'+def.asset);
    assert.equal(medalha.fonte,'pendente');
    assert.equal(medalha.habilitada,false);
    assert.deepEqual(medalha.requisitos,[]);
    assert.deepEqual(medalha.niveis,[]);
    const png=await readFile(new URL(def.asset,pasta));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[1024,1024,6]);
  }
});

test('posse de esferas e supostos desejos não alteram condecorações pendentes nem o save',()=>{
  const eventos=new Eventos(), registro=registrarCondecoracoes();
  const dados=eventos.exportar().condecoracoes;
  eventos.sincronizarCondecoracoes({...personagem,estatisticas:{desejos:500,esferas:7}});
  for (const definicao of [categoria,'shenlong','porunga','world-boss']) {
    for (const resultado of ['COMPLETED','FAILED','COMPLETED']) {
      assert.equal(condecorarEvento(registro,dados,{id:'evento-1',definicao,resultado},
        {...personagem,objetivos:['desejo'],pontos:500,colocacao:1},1000),false);
    }
  }
  assert.deepEqual(dados,{});
  assert.equal(eventos.perfil(personagem,'destacar',['dragon_first_wish']).ok,false);
  const restaurado=new Eventos({estado:structuredClone(eventos.exportar())});
  assert.ok(colecao(restaurado).every(m=>m.progresso===0 && !m.obtidas.length));
});
