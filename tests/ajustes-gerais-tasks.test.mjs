import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { PORTAIS, lugar } from '../public/shared/nucleo/config.mjs';
import { tasksHunt, registrarAbateTask, listarTasks } from '../public/shared/sistemas/tasks-hunt.mjs';
import { spawnPoints, mobStats } from '../public/shared/nucleo/enemies.mjs';
import { bagWeight, fatorArma } from '../public/shared/nucleo/characters.mjs';
import { dropsEspecificos, NOVOS_ITENS, descricaoItem } from '../public/shared/sistemas/catalogo-itens.mjs';
import { xpForLevel } from '../public/shared/sistemas/progressao.mjs';
import { caminhoPorTerra, pesLivres } from '../public/shared/mundo/passagem.mjs';

test('portais da Clareira ficam em círculo, separados e acessíveis a partir da chegada', () => {
 const z=lugar('terra-hub'), entradas=PORTAIS.filter(p=>p.area===z.area);
 assert.equal(entradas.length,8);
 for(const p of entradas) {
  assert.ok(pesLivres(p.planet,p.x,p.y,20,p.area));
  assert.ok(caminhoPorTerra(p.planet,z.chegada,p,p.area));
  assert.ok(Math.abs(Math.hypot(p.x-z.chegada.x,p.y-z.chegada.y)-150)>15);
  for(const outro of entradas)if(p!==outro)assert.ok(Math.hypot(p.x-outro.x,p.y-outro.y)>140);
 }
});

test('task conta espécie e área no servidor, persiste, resgata uma vez por conclusão e a do Yamcha volta a ser aceita', () => {
 const g=new Game({populate:false,random:()=>.5});
 const task=tasksHunt()[0], bloqueada=tasksHunt().at(-1);
 const p=g.addPlayer('p','Teste',{level:8,missoes:{tasks:{[task.id]:task.meta}}});
 const aceitar=id=>g.action(p.id,{type:'aceitarTask',id});
 assert.equal(aceitar(bloqueada.id).ok,false);
 assert.equal(g.action(p.id,{type:'acompanharMissao',id:task.id}).ok,false);
 const abater=(tipo,area)=>{
  g.levar(p,lugar(area));p.x+=170;
  return g.hit(p,g.addMob(tipo,p.x+55,p.y,area),1e6);
 };
 assert.equal(abater(task.tipo,task.area),true);
 assert.equal(p.missoes.tasksAtivas[task.id],undefined);
 assert.equal(aceitar(task.id).ok,true);
 assert.equal(aceitar(task.id).ok,false);
 assert.equal(abater('triceratops',task.area),true);
 assert.equal(abater(task.tipo,'inicial'),true);
 p.godmode=true;assert.equal(abater(task.tipo,task.area),true);p.godmode=false;
 assert.equal(p.missoes.tasksAtivas[task.id],0);
 for(let i=0;i<task.meta;i++)assert.equal(abater(task.tipo,task.area),true);
 const voltou=g.addPlayer('q','Teste',g.exportPlayer(p));
 assert.equal(voltou.missoes.tasksAtivas[task.id],task.meta);
 assert.equal(g.action(voltou.id,{type:'acompanharMissao',id:task.id}).ok,true);
 const zeni=voltou.zeni;

 assert.equal(g.action(voltou.id,{type:'resgatarMissao',id:task.id}).ok,true);
 assert.equal(voltou.zeni-zeni,task.recompensa.zeni);

 assert.equal(voltou.missoes.acompanhada,null);
 assert.equal(g.action(voltou.id,{type:'resgatarMissao',id:task.id}).ok,false);
 const novamente=g.addPlayer('r','Teste',g.exportPlayer(voltou));
 assert.equal(g.action(novamente.id,{type:'resgatarMissao',id:task.id}).ok,false);
 // Repetível (pedido de 22/12/2026): depois do resgate pode ser aceita de novo, com a contagem do zero.
 assert.equal(task.repetivel,true);
 assert.equal(g.action(novamente.id,{type:'aceitarTask',id:task.id}).ok,true);
 assert.equal(novamente.missoes.tasksAtivas[task.id],0);
 // Recompensa só na primeira vez (pedido de 22/12/2026): o painel passa a mostrar só o chefe, e o resgate não paga.
 const naLista=()=>listarTasks(novamente).find(t=>t.id===task.id);
 assert.deepEqual({...naLista().recompensa},{itens:{},chefe:'Yamcha BOSS'});
 assert.match(naLista().descricao,/recompensa vem só na primeira vez/);
 for(let i=0;i<task.meta;i++)registrarAbateTask(novamente,{type:task.tipo,area:task.area});
 const antes=novamente.zeni;
 assert.equal(g.action(novamente.id,{type:'resgatarMissao',id:task.id}).ok,true);
 assert.equal(novamente.zeni,antes);
 // Um encontro por conclusão: o da primeira volta (nunca enfrentado aqui) e o desta.
 assert.equal(novamente.missoes.chefesTaskEncontros.yamchaBoss,2);
});

test('grito aparece só com técnica aceita e preferências persistem', () => {
 const g=new Game({populate:false}), p=g.addPlayer('p','Teste',{level:30});
 assert.equal(g.cast(p,'heal').ok,false);
 p.hp=1;
 assert.equal(g.cast(p,'heal').ok,true);
 assert.equal(g.cast(p,'heal').ok,false);
 assert.deepEqual(g.events.filter(e=>e.type==='skillShout').map(e=>e.text),['Cura de Vida!']);
 assert.equal(g.action(p.id,{type:'preferencias',valor:{gritosTecnicas:false}}).ok,true);
 assert.equal(g.addPlayer('volta','Teste',g.exportPlayer(p)).preferencias.gritosTecnicas,false);
});

test('recompensa proporcional ao nível usa a curva do personagem no momento do resgate', () => {
 const g=new Game({populate:false});
 for(const [area,nivel,fracao] of [['vegeta-planicies',80,.5],['terra-ilha',250,1]]) {
  const task=tasksHunt().find(t=>t.area===area);
  const p=g.addPlayer(area,'Teste',{level:nivel,xp:0,missoes:{tasksAtivas:{[task.id]:task.meta},alvoPlaniciesVermelhas:'hatchiyack'}});
  const zeni=p.zeni;
  assert.ok(g.action(p.id,{type:'resgatarMissao',id:task.id}).ok);
  assert.equal(p.zeni-zeni,task.recompensa.zeni);
  assert.equal(p.level,nivel+Math.floor(fracao));
  assert.equal(p.xp,fracao===1 ? 0 : Math.round(xpForLevel(nivel)*fracao));
 }
});

test('Yamcha BOSS exige a meta, fica disponível para o dono e tem 40% de Botas de Prática', () => {
 const g=new Game({populate:false}), p=g.addPlayer('vale','Teste',{level:8}), q=g.addPlayer('outro','Outro',{level:8});
 for(const jogador of [p,q]){jogador.connected=true;g.levar(jogador,lugar('terra-montanhas'));}
 const task=tasksHunt().find(t=>t.area==='terra-montanhas');
 const sincronizar=()=>{g.proximaSincroniaSaga=0;g.sincronizarChefesPessoais();};
 const chefe=()=>[...g.mobs.values()].find(m=>m.type==='yamchaBoss');
 p.missoes.tasksAtivas[task.id]=task.meta-1;sincronizar();assert.equal(chefe(),undefined);
 registrarAbateTask(p,{type:task.tipo,area:task.area});sincronizar();
 assert.equal(chefe().dono,p.id);
 assert.equal(g.hit(q,chefe(),1e9),false);
 assert.equal(dropsEspecificos('yamchaBoss').find(d=>d.item==='botas-treino').chance,.4);
 p.x=chefe().x;p.y=chefe().y;p.seguroAte=0;
 assert.ok(g.hit(p,chefe(),1e9));sincronizar();assert.equal(chefe(),undefined);
});

test('Yamcha BOSS solta Poção de Energia e Poção de Ki em quantidade de 2 a 10 (20% cada)', () => {
 const drops=dropsEspecificos('yamchaBoss');
 for(const item of ['pocao-energia','ki'])assert.deepEqual(drops.find(d=>d.item===item),{item,nome:item==='ki'?'Poção de Ki':'Poção de Energia',chance:.2,quantidade:[2,10]});
 assert.ok(!dropsEspecificos('yamcha').some(d=>d.item==='pocao-energia'));
 const s=mobStats('yamchaBoss','terra-montanhas'),rex=mobStats('tiranossauro','terra-montanhas');
 assert.equal(s.hp,rex.hp*15,'15× o HP do T-Rex');assert.equal(s.attack,rex.attack*15,'15× o ataque do T-Rex');
 const matar=(sorteio,capacidade)=>{
  const g=new Game({populate:false,random:()=>sorteio}),p=g.addPlayer('y','Teste',{level:10});p.connected=true;
  g.levar(p,lugar('terra-montanhas'));p.missoes.chefesTaskEncontros.yamchaBoss=1;
  g.proximaSincroniaSaga=0;g.sincronizarChefesPessoais();
  const m=[...g.mobs.values()].find(m=>m.type==='yamchaBoss');p.x=m.x;p.y=m.y;p.seguroAte=0;
  if(capacidade!=null)p.stats.capacity=capacidade(p);
  const antes={...p.inventory};assert.ok(g.hit(p,m,1e9));
  return {p,g,ganho:item=>(p.inventory[item]||0)-(antes[item]||0)};
 };
 // Sorteio fixo .19: as duas poções saem (.19 < 20%) com 2 + ⌊.19×9⌋ = 3 unidades cada.
 let r=matar(.19);assert.equal(r.ganho('pocao-energia'),3);assert.equal(r.ganho('ki'),3);
 r=matar(.25);assert.equal(r.ganho('pocao-energia'),0);assert.equal(r.ganho('ki'),0);
 // Mochila quase cheia: entram as unidades que cabem e o restante é avisado como perdido.
 r=matar(.19,p=>bagWeight(p.inventory)+0.2*2+0.05);
 assert.ok(r.ganho('pocao-energia')+r.ganho('ki')<6);
 assert.match(r.g.events.filter(e=>e.type==='message').map(e=>e.text).join(' '),/Mochila cheia: .*×\d/);
});

test('Espada do Yamcha: 15% no chefe Yamcha, rara, sem nível mínimo e com Atk 14 no golpe básico', () => {
 const item=NOVOS_ITENS['espada-yamcha'];
 assert.deepEqual({nome:item.nome,raridade:item.raridade,slot:item.slot,nivel:item.nivel,defesa:item.defesa,kiPorSegundo:item.kiPorSegundo,ataque:item.ataque,peso:item.peso,precoNpc:item.precoNpc},
  {nome:'Espada do Yamcha',raridade:'raro',slot:'arma',nivel:1,defesa:0,kiPorSegundo:.52,ataque:14,peso:3.2,precoNpc:1000});
 assert.equal(dropsEspecificos('yamchaBoss').find(d=>d.item==='espada-yamcha').chance,.15);
 assert.match(descricaoItem(item),/Atk 14 \(ataque físico ×1,28\)/);
 // Sorteio fixo .14 (< 15%): a espada cai na mochila de quem derrotou o chefe.
 const g=new Game({populate:false,random:()=>.14}),p=g.addPlayer('e','Teste',{level:1});p.connected=true;
 g.levar(p,lugar('terra-montanhas'));p.missoes.chefesTaskEncontros.yamchaBoss=1;
 g.proximaSincroniaSaga=0;g.sincronizarChefesPessoais();
 const m=[...g.mobs.values()].find(m=>m.type==='yamchaBoss');p.x=m.x;p.y=m.y;p.seguroAte=0;
 assert.ok(g.hit(p,m,1e9));assert.equal(p.inventory['espada-yamcha'],1);
 // Nível 1 já equipa; o Atk entra no golpe básico pelo fatorArma (1 + 14 ÷ 50).
 const res=g.equiparItem(p,'espada-yamcha',{slot:'arma',esperado:p.equipamentos.arma??null});
 assert.notEqual(res?.ok,false,JSON.stringify(res));
 assert.equal(p.equipamentos.arma,'espada-yamcha');assert.equal(p.stats.atkArma,14);assert.equal(fatorArma(p.stats.atkArma),1.28);
});

test('Vale da Cachoeira não tem Yamcha comum: ele só nasce como chefe de task', () => {
 const vale=spawnPoints(Math.random).filter(m=>m.area==='terra-montanhas');
 assert.equal(vale.length,10);
 assert.ok(vale.every(m=>!m.type.startsWith('yamcha')));
});

test('abates antigos de Tsufurujin não contam como Hatchiyack e progresso novo sobrevive ao save', () => {
 const g=new Game({populate:false}), id='task-vegeta-planicies';
 const p=g.addPlayer('p','Teste',{level:50,missoes:{tasksAtivas:{[id]:220}}});
 assert.equal(p.missoes.tasksAtivas[id],0);
 p.missoes.tasksAtivas[id]=120;
 const salvo=g.addPlayer('salvo','Teste',g.exportPlayer(p));
 assert.equal(salvo.missoes.tasksAtivas[id],120);
});

test('drops do Planalto do Porunga: Espada Z e Punho do Dragão (pedido de 22/12/2026)', async () => {
 const { existsSync } = await import('node:fs');
 const espada=NOVOS_ITENS['espada-z'], punho=NOVOS_ITENS['punho-dragao'];
 assert.deepEqual({nivel:espada.nivel,defesa:espada.defesa,kiPorSegundo:espada.kiPorSegundo,ataque:espada.ataque,slot:espada.slot},
  {nivel:268,defesa:8,kiPorSegundo:4.5,ataque:40,slot:'arma'});
 assert.deepEqual({nome:punho.nome,nivel:punho.nivel,defesa:punho.defesa,kiPorSegundo:punho.kiPorSegundo,ataque:punho.ataque,peso:punho.peso,slot:punho.slot},
  {nome:'Punho do Dragão',nivel:260,defesa:21,kiPorSegundo:2.5,ataque:15,peso:2.2,slot:'braco'});
 const chance=(mob,item)=>dropsEspecificos(mob).find(d=>d.item===item)?.chance;
 assert.equal(chance('boss','espada-z'),.02);
 assert.equal(chance('boss','punho-dragao'),.04);
 // Média de 5.000 Porungas comuns por Punho (sem bônus de loot): chance 1/5.000.
 assert.equal(chance('porunga','punho-dragao'),1/5000);
 assert.equal(chance('porunga','espada-z'),undefined);
 assert.ok(existsSync(new URL('../public'+punho.icone,import.meta.url)));
});

test('Faixa Saiyajin: 0,125% no Raditz e no Bardock, defesa 6, 1,5 Ki/s e 1,5 vida/s (pedido de 22/12/2026)', async () => {
 const { existsSync } = await import('node:fs');
 const { statsFor } = await import('../public/shared/nucleo/characters.mjs');
 const faixa=NOVOS_ITENS['faixa-saiyajin'];
 assert.deepEqual({nome:faixa.nome,slot:faixa.slot,defesa:faixa.defesa,kiPorSegundo:faixa.kiPorSegundo},{nome:'Faixa Saiyajin',slot:'cinto',defesa:6,kiPorSegundo:1.5});
 for(const mob of ['raditz','bardock'])assert.equal(dropsEspecificos(mob).find(d=>d.item==='faixa-saiyajin').chance,.00125);
 const sem=statsFor(300,'goku'),com=statsFor(300,'goku',{cinto:'faixa-saiyajin'});
 assert.equal(faixa.hpPorSegundo,1.5);
 assert.equal(Number(((com.hpEquipamento??0)-(sem.hpEquipamento??0)).toFixed(2)),1.5);
 assert.ok(existsSync(new URL('../public'+faixa.icone,import.meta.url)));
});
