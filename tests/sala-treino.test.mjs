import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, PORTAIS, SALA_TREINO, lugar, portaisNoLugar } from '../public/shared/index.mjs';
import { caminhoPorTerra, pesLivres } from '../public/shared/mundo/passagem.mjs';
import { createGameServer } from '../server.mjs';
import { criarSessaoTeste, postTeste } from './auth-helper.mjs';

const entradas = PORTAIS.filter(portal => portal.destinos.includes(SALA_TREINO.id));

test('entrada de treino fica em chão acessível e a saída devolve à origem', () => {
  const g = new Game({populate:false,now:1000});
  const p = g.addPlayer('p');
  assert.deepEqual(entradas.map(o=>o.area),[null,'vila','vegeta-cidade','terra-hub']);
  for (const entrada of entradas) {
    const origem = lugar(entrada.area || 'terra');
    assert.ok(pesLivres(entrada.planet,entrada.x,entrada.y,20,entrada.area));
    assert.ok(caminhoPorTerra(entrada.planet,origem.chegada,entrada,entrada.area));
    g.levar(p,origem);
    assert.equal(g.usePortal(p,SALA_TREINO.id).ok,false,'longe do portal');
    p.x=entrada.x;p.y=entrada.y;
    assert.equal(g.usePortal(p,SALA_TREINO.id).ok,true);
    assert.equal(g.instanciasHunt.size,0,'a sala não abre uma cópia de hunt');
    assert.equal(g.snapshot(p.id).mobs.filter(m=>m.type==='bonecoTreino').length,3);
    assert.equal(g.usePortal(p,'media').ok,false,'não viaja direto para uma hunt');
    const [saida] = portaisNoLugar(p.planet,p.area,p.salaTreino.retorno);
    p.x=saida.x;p.y=saida.y;
    assert.equal(g.usePortal(p,origem.id).ok,true);
    assert.equal(p.planet,origem.planet);
    assert.equal(p.area,origem.area);
    assert.equal(g.mobs.size,0);
  }
});

test('sala isola jogadores e efeitos, mede dano e preserva os recursos do mundo', () => {
  const g = new Game({populate:false,now:1000});
  const a = g.addPlayer('a','A',{level:100}), b = g.addPlayer('b','B',{level:100});
  const entrada = entradas.find(portal=>portal.area==='vila');
  for (const p of [a,b]) {
    g.levar(p,lugar('vila'));p.x=entrada.x;p.y=entrada.y;
    p.ki=17;p.healReady=g.time+2;
    assert.ok(g.usePortal(p,SALA_TREINO.id).ok);
  }
  assert.notEqual(a.area,b.area);
  const sa = g.snapshot(a.id), sb = g.snapshot(b.id);
  assert.deepEqual(sa.players.map(p=>p.id),[a.id]);
  assert.deepEqual(sb.players.map(p=>p.id),[b.id]);
  assert.ok(sa.mobs.every(m=>!sb.mobs.some(outro=>m.id===outro.id)));
  assert.equal(g.hit(a,g.mobs.get(sb.mobs[0].id),1e9),false);
  assert.equal(g.action(a.id,{type:'hunt',enabled:true}).ok,false);
  const save = g.exportPlayer(a);
  assert.ok(g.action(a.id,{type:'salaTreinoRecursos',recurso:'ki'}).ok);
  assert.ok(g.action(a.id,{type:'salaTreinoRecursos',recurso:'hp'}).ok);
  assert.equal(g.action(a.id,{type:'potion'}).ok,false);
  const alvo = g.mobs.get(sa.mobs[1].id);
  a.x=alvo.x;a.y=alvo.y+55;a.targetId=alvo.id;
  assert.ok(g.cast(a,'basic').ok);
  const medicao = g.snapshot(a.id).self.salaTreino;
  assert.ok(medicao.ultimoDano>0);
  assert.equal(medicao.danoTotal,medicao.ultimoDano);
  assert.equal(medicao.acertos,1);
  assert.ok(g.cast(a,'ki').ok);
  const ultima=g.snapshot(a.id).self.salaTreino.tecnica;
  assert.equal(ultima.id,'ki');
  assert.equal(ultima.ki,7);
  assert.ok(ultima.recarga>0);
  g.time += 2.1;
  assert.ok(g.cast(a,'heal').ok);
  assert.equal(g.snapshot(a.id).self.salaTreino.tecnica.id,'heal');
  assert.ok(g.hit(a,alvo,1e9));
  assert.equal(alvo.hp,alvo.maxHp);
  assert.equal(g.snapshot(b.id).events.some(e=>e.targetId===alvo.id||e.playerId===a.id),false);
  const apos = g.exportPlayer(a);
  for (const chave of ['xp','kills','zeni','hp','ki','healReady','inventory','missoes','bestiarioAbates'])
    assert.deepEqual(apos[chave],save[chave],chave);
  assert.ok(g.sairDaSalaTreino(a));
  assert.equal(a.ki,17);
  assert.equal(a.healReady,save.healReady);
  assert.equal(a.area,'vila');
  assert.equal(g.mobs.size,3,'sair não remove os bonecos de outra pessoa');
});

test('servidor encerra o treino ao sair da sessão e remove os bonecos', async () => {
  const app = await createGameServer({port:0,dataDir:null});
  const base = 'http://127.0.0.1:' + app.port;
  try {
    const { token, playerId } = await criarSessaoTeste(base,'Treino QA');
    const p = app.game.players.get(playerId);
    const entrada = entradas.find(o=>o.area===null);
    p.connected=true;p.x=entrada.x;p.y=entrada.y;
    assert.equal((await postTeste(base,'action',{type:'portal',destino:SALA_TREINO.id},token)).dados.ok,true);
    assert.ok(p.salaTreino);
    assert.equal((await postTeste(base,'auth/sair',{},token)).dados.ok,true);
    assert.equal(p.salaTreino,null);
    assert.equal(p.planet,'terra');
    assert.equal([...app.game.mobs.values()].some(m=>m.bonecoTreino),false);
  } finally {
    await app.close();
  }
});
