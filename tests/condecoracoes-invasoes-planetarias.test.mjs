import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { condecorarEvento, registrarCondecoracoes } from '../server/eventos/condecoracoes.mjs';
import { Eventos } from '../server/eventos/gerenciador.mjs';

const pasta=new URL('../public/assets/condecoracoes/07-invasoes-planetarias/',import.meta.url);
const categoria='invasoes-planetarias';
const colecao=(eventos,id)=>eventos.perfil({personagem:id}).colecao.filter(m=>m.categoria===categoria);

test('Invasões Planetárias publica seis artes na ordem oficial do pacote, com requisitos provisórios',async()=>{
  const manifesto=JSON.parse(await readFile(new URL('manifesto.json',pasta),'utf8'));
  const medalhas=colecao(new Eventos(),'jogador');
  assert.deepEqual(medalhas.map(m=>m.id),manifesto.medals.map(m=>m.id));
  assert.deepEqual(medalhas.map(m=>m.niveis[0].meta),[1,10,50,100,250,500]);
  assert.deepEqual((await readdir(pasta)).sort(),['manifesto.json',...manifesto.medals.map(m=>m.asset)].sort());
  for (const [i,medalha] of medalhas.entries()) {
    const arte=manifesto.medals[i];
    assert.equal(medalha.nome['pt-BR'],arte.name);
    assert.equal(medalha.estagio['pt-BR'],arte.material);
    assert.equal(medalha.sprite,'/assets/condecoracoes/07-invasoes-planetarias/'+arte.asset);
    assert.equal(medalha.habilitada,false);
    assert.equal(medalha.fonte,'pendente');
    for (const lang of ['pt-BR','en','es']) {
      assert.ok(medalha.nome[lang] && medalha.descricao[lang] && medalha.requisitos[0][lang]);
    }
    const png=await readFile(new URL(arte.asset,pasta));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[1024,1024,6]);
  }
});

test('sem regra de invasão aprovada, resultados antigos, testes e eventos de outros tipos não concedem medalhas',()=>{
  const eventos=new Eventos();
  const registro=registrarCondecoracoes(), estado=eventos.exportar().condecoracoes;
  const perfil={personagem:'jogador'};
  eventos.sincronizarCondecoracoes({...perfil,estatisticas:{successful_planetary_defenses:500,bossKills:5000}});
  for (const definicao of [categoria,'world-boss','diagnostico-eventos','sala-do-tempo']) {
    for (const resultado of ['COMPLETED','FAILED','COMPLETED']) {
      assert.equal(condecorarEvento(registro,estado,{id:'ocorrencia-1',definicao,resultado},
        {...perfil,pontos:5000,colocacao:1,objetivos:['defesa']},1000),false);
    }
  }
  assert.deepEqual(estado,{});
  assert.equal(eventos.agendar(categoria).ok,false);
  assert.equal(eventos.perfil(perfil,'destacar',['planetary_invasion_01']).ok,false);
  const restaurado=new Eventos({estado:structuredClone(eventos.exportar())});
  assert.ok(colecao(restaurado,perfil.personagem).every(m=>m.progresso===0 && !m.obtidas.length));
});
