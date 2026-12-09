import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Eventos } from '../server/eventos/gerenciador.mjs';
import { createGameServer } from '../server.mjs';
import { Armazenamento } from '../server/armazenamento.mjs';
import { xpForLevel } from '../public/shared/nucleo/characters.mjs';
import { criarSessaoTeste, postTeste, reentrarSessaoTeste } from './auth-helper.mjs';

const niveis=[100,300,500,700,900,1000];
const colecao=(eventos,personagem='heroi')=>eventos.perfil({personagem}).colecao.filter(d=>d.categoria==='nivel');
const obtidas=lista=>lista.filter(d=>d.obtidas.length).map(d=>d.id);
const pessoa=nivel=>({personagem:'heroi',estatisticas:{nivel}});

test('progressão usa os IDs e PNGs do manifesto em ordem e só concede ao chegar a cada limite',async()=>{
  const dir=new URL('../public/assets/condecoracoes/02-progressao-de-nivel/',import.meta.url);
  const manifesto=JSON.parse(await readFile(new URL('manifesto.json',dir),'utf8'));
  const agora=Date.UTC(2026,11,6);
  for (const [i,nivel] of niveis.entries()) {
    const meta=manifesto.medalhas[i], png=await readFile(new URL(meta.arquivo,dir));
    assert.equal(meta.id,'level_'+nivel);
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.equal(png[25],6);
    const eventos=new Eventos({agora:()=>agora});
    eventos.sincronizarCondecoracoes(pessoa(nivel-1));
    assert.deepEqual(obtidas(colecao(eventos)),niveis.slice(0,i).map(n=>'level_'+n));
    eventos.sincronizarCondecoracoes(pessoa(nivel));
    assert.deepEqual(obtidas(colecao(eventos)),niveis.slice(0,i+1).map(n=>'level_'+n));
    assert.equal(colecao(eventos)[i].obtidas[0].desbloqueadaEm,agora);
    assert.equal(colecao(eventos)[i].raridadePendente,true);
  }
});

test('salto libera os graus em conjunto, God Mode não concede e cair de nível preserva o que foi conquistado',()=>{
  const eventos=new Eventos({agora:()=>1000});
  eventos.sincronizarCondecoracoes({...pessoa(1000),godmode:true});
  eventos.sincronizarCondecoracoes({...pessoa(1000),contaDeTeste:true});
  assert.deepEqual(obtidas(colecao(eventos)),[]);
  eventos.sincronizarCondecoracoes(pessoa(1000));
  const antes=colecao(eventos);
  assert.deepEqual(obtidas(antes),niveis.map(n=>'level_'+n));
  eventos.agora=()=>2000;
  eventos.sincronizarCondecoracoes(pessoa(50));
  eventos.sincronizarCondecoracoes(pessoa(1000));
  assert.deepEqual(colecao(eventos),antes);
});

test('SQLite confirma a subida real junto à medalha, e o login concede marcos anteriores',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'dbi-condecoracoes-nivel-'));
  let app;
  try {
    app=await createGameServer({port:0,dataDir:dir});
    let base='http://127.0.0.1:'+app.port;
    const sessao=await criarSessaoTeste(base,'Progressao QA');
    const hud=d=>postTeste(base,'hud',{aba:'condecoracoes',...d},sessao.token);
    const p=app.game.players.get(sessao.playerId);
    p.level=99;p.xp=xpForLevel(99)-1;
    let r=await hud({nivel:1000,desbloqueadaEm:1});
    assert.deepEqual(obtidas(r.dados.colecao.filter(d=>d.categoria==='nivel')),[]);
    assert.equal((await hud({operacao:'destacar',ids:['level_100']})).dados.ok,false);
    app.game.awardXp(p,1);
    const persistencia=new Armazenamento(dir), estado=persistencia.carregar();persistencia.fechar();
    assert.equal(estado.__auth.contas[0].personagens[0].save.level,100);
    const medalha=estado.__eventos.condecoracoes[sessao.characterId].obtidas.level_100.niveis[0];
    assert.equal(medalha.meta,100);
    assert.ok(medalha.desbloqueadaEm>1);
    assert.equal((await hud({operacao:'destacar',ids:['level_100']})).dados.ok,true);

    p.level=500; // Simula um save existente que já havia subido antes de a coleção ser instalada.
    await app.close();app=null;
    app=await createGameServer({port:0,dataDir:dir});
    base='http://127.0.0.1:'+app.port;
    await reentrarSessaoTeste(base,sessao.token);
    const login=colecao(app.eventos,sessao.characterId);
    assert.deepEqual(obtidas(login),['level_100','level_300','level_500']);
    assert.equal(login[0].obtidas[0].desbloqueadaEm,medalha.desbloqueadaEm);
    assert.deepEqual((await hud({})).dados.destaques,['level_100']);
  } finally { await app?.close(); await rm(dir,{recursive:true,force:true}); }
});
