import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { condecorarEvento, registrarCondecoracoes } from '../server/eventos/condecoracoes.mjs';
import { Eventos } from '../server/eventos/gerenciador.mjs';

const pasta=new URL('../public/assets/condecoracoes/09-fendas-dimensionais/',import.meta.url);
const categoria='fendas-dimensionais';
const pessoa={personagem:'viajante'};
const colecao=eventos=>eventos.perfil(pessoa).colecao.filter(d=>d.categoria===categoria);

test('Fendas Dimensionais mantém seis artes RGBA, nomes e graus oficiais na ordem do manifesto',async()=>{
  const manifesto=JSON.parse(await readFile(new URL('manifesto.json',pasta),'utf8'));
  const medalhas=colecao(new Eventos());
  assert.deepEqual(medalhas.map(m=>m.id),['rift_01','rift_02','rift_03','rift_04','rift_05','rift_06']);
  assert.deepEqual(medalhas.map(m=>m.estagio['pt-BR']),['Bronze','Prata','Ouro','Platina','Diamante','Lendária']);
  assert.deepEqual((await readdir(pasta)).sort(),['manifesto.json',...manifesto.medalhas.map(d=>d.asset)].sort());
  for(const [i,m] of medalhas.entries()){
    const oficial=manifesto.medalhas[i];
    assert.equal(m.id,oficial.id);
    assert.equal(m.nome['pt-BR'],oficial.nome);
    assert.equal(m.sprite,'/assets/condecoracoes/09-fendas-dimensionais/'+oficial.asset);
    assert.ok(m.nome.en && m.nome.es && m.descricao.en && m.descricao.es);
    assert.equal(m.habilitada,false);
    assert.deepEqual(m.niveis,[]);
    const png=await readFile(new URL(oficial.asset,pasta));
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[1024,1024,6]);
  }
});

test('Fendas pendentes não creditam entrada, conclusões repetidas ou histórico sem comprovação',()=>{
  const eventos=new Eventos(), registro=registrarCondecoracoes(), estado=eventos.exportar().condecoracoes;
  eventos.sincronizarCondecoracoes({...pessoa,estatisticas:{portaisVisitados:250,fendasConcluidas:250}});
  const participante={...pessoa,pontos:100,colocacao:1,objetivos:['exploracao']};
  for(const resultado of [undefined,'FAILED','COMPLETED','COMPLETED']){
    assert.equal(condecorarEvento(registro,estado,{id:'fenda-1',definicao:categoria,resultado},participante,1000),false);
  }
  assert.equal(eventos.agendar(categoria).ok,false);
  assert.equal(eventos.perfil(pessoa,'destacar',['rift_01']).ok,false);
  assert.deepEqual(estado,{});
  const restaurado=new Eventos({estado:structuredClone(eventos.exportar())});
  assert.ok(colecao(restaurado).every(d=>d.progresso===0 && d.obtidas.length===0));
});
