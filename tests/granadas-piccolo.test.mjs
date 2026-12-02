import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Game} from '../public/shared/nucleo/game.mjs';
import {lugar} from '../public/shared/nucleo/config.mjs';
import {HELLZONE,LIGHT_GRENADE,custoGranadaPiccolo} from '../public/shared/tecnicas/granadas-piccolo.mjs';
import {REGENERACAO_NAMEKUSEIJIN} from '../public/shared/tecnicas/regeneracao-namekuseijin.mjs';

function cena(level=400,vocacao='piccolo') {
  const g=new Game({now:1000,populate:false});
  const p=g.addPlayer('p','Piccolo',{level,vocacao});
  g.levar(p,lugar('inicial'));
  Object.assign(p,{x:3300,y:2150,seguroAte:0});
  const mob=(dx,dy,dono=p.id)=>{
    const m=g.addMob('inseto',p.x+dx,p.y+dy,p.area);
    Object.assign(m,{dono,hp:1e6,maxHp:1e6,agressivo:false,speed:0});
    return m;
  };
  return {g,p,mob};
}
const impactos=g=>g.events.filter(e=>e.type==='granadaPiccoloImpacto');
function soltar(g,p,t) {g.time+=t.carga;g.updatePlayer(p,0);}
function avancar(g,dt) {
  g.time+=dt;
  for(const s of g.projectiles) g.atualizarGranadaPiccolo(s,dt);
  g.projectiles=g.projectiles.filter(s=>s.ttl>0);
}
test('granadas validam vocação, nível, Ki, recarga e segurança antes de cobrar',()=>{
  for(const t of [HELLZONE,LIGHT_GRENADE]) {
    for(const [nivel,vocacao] of [[t.nivel-1,'piccolo'],[t.nivel,'vegeta']]) {
      const {g,p,mob}=cena(nivel,vocacao);p.targetId=mob(92,0).id;
      assert.equal(g.cast(p,t.id,true).ok,false);
    }
    const {g,p,mob}=cena(t.nivel);p.targetId=mob(92,0).id;
    const custo=custoGranadaPiccolo(t,p.stats.ki);
    p.ki=custo-1;assert.equal(g.cast(p,t.id).ok,false);
    p.ki=custo;p.seguroAte=g.time+1;assert.equal(g.cast(p,t.id).ok,false);p.seguroAte=0;
    assert.ok(g.cast(p,t.id).ok);assert.equal(p.ki,0);
    soltar(g,p,t);
    p.ki=custo;assert.equal(g.cast(p,t.id).ok,false);
    assert.equal(p.ki,custo);
    assert.ok(g.snapshot(p.id).self[t.id+'Remaining']>0);
  }
});
test('Hellzone lança em oito direções sem alvo e cada impacto para só a esfera correspondente',()=>{
  const {g,p,mob}=cena(150);
  const norte=mob(0,-95),leste=mob(90,0),atras=mob(155,0);
  assert.ok(g.cast(p,HELLZONE.id).ok);
  soltar(g,p,HELLZONE);
  assert.equal(g.projectiles.length,8);
  assert.equal(new Set(g.projectiles.map(s=>s.id)).size,8);
  assert.equal(new Set(g.projectiles.map(s=>s.castId)).size,1);
  assert.ok(g.projectiles.every(s=>Math.abs(Math.hypot(s.dx,s.dy)-1)<1e-8));
  avancar(g,.45);
  assert.equal(g.projectiles.length,6);
  assert.equal(impactos(g).length,2);
  assert.ok(norte.hp<norte.maxHp && leste.hp<leste.maxHp);
  assert.equal(atras.hp,atras.maxHp);
  avancar(g,.5);
  assert.equal(g.projectiles.length,0);assert.equal(impactos(g).length,2);
  const perto=cena(150),sobreposto=perto.mob(0,0);
  assert.ok(perto.g.cast(perto.p,HELLZONE.id).ok);soltar(perto.g,perto.p,HELLZONE);avancar(perto.g,.1);
  assert.equal(perto.g.events.filter(e=>e.type==='damage'&&e.targetId===sobreposto.id).length,1);
});
test('Light Grenade ignora o mob que cruza a trajetória, segue o alvo marcado e aplica a área uma vez',()=>{
  const {g,p,mob}=cena();
  const cruza=mob(80,55), marcado=mob(228,0), vizinho=mob(244,87), pessoalAlheio=mob(238,44,'outro');
  p.targetId=marcado.id;
  assert.ok(g.cast(p,LIGHT_GRENADE.id).ok);soltar(g,p,LIGHT_GRENADE);
  const [projetil]=g.projectiles;
  p.targetId=cruza.id;
  cruza.y=p.y;
  avancar(g,.32);
  assert.equal(impactos(g).length,0);
  assert.equal(cruza.hp,cruza.maxHp);
  assert.ok(projetil.x>cruza.x);
  marcado.y+=42;
  avancar(g,.48);
  const [impacto]=impactos(g);
  assert.ok(impacto);
  assert.ok(Math.abs(Math.hypot(impacto.x-marcado.x,impacto.y-marcado.y)-g.raioMob(marcado))<1e-8);
  assert.equal(g.projectiles.length,0);
  for(const m of [marcado,vizinho]) assert.equal(g.events.filter(e=>e.type==='damage'&&e.targetId===m.id).length,1);
  assert.equal(cruza.hp,cruza.maxHp);
  assert.equal(pessoalAlheio.hp,pessoalAlheio.maxHp);
  const x=impacto.x, y=impacto.y;
  marcado.x+=200;
  g.atualizarGranadaPiccolo(projetil,1);
  assert.equal(impactos(g).length,1);
  assert.deepEqual([impacto.x,impacto.y],[x,y]);
});
test('Light Grenade termina sem explosão se o alvo morrer, escapar do alcance ou ficar atrás de uma parede',()=>{
  for(const caso of ['morte','alcance','parede']) {
    const {g,p,mob}=cena(),m=mob(215,0), outro=mob(85,0);
    p.targetId=m.id;
    assert.ok(g.cast(p,LIGHT_GRENADE.id).ok);soltar(g,p,LIGHT_GRENADE);
    if(caso==='parede') g.obstaculoNoTrajeto=()=>30;
    else if(caso==='alcance') m.y+=250;
    else m.hp=0;
    const hp=m.hp;
    avancar(g,1);
    assert.equal(g.projectiles.length,0);
    assert.equal(m.hp,hp);
    assert.equal(outro.hp,outro.maxHp);
    assert.equal(impactos(g).length,0);
  }
});
test('Auto Hunt usa as granadas válidas e o portal limpa conjuração, projéteis e impactos',()=>{
  for(const t of [HELLZONE,LIGHT_GRENADE]) {
    const {g,p,mob}=cena(t.nivel);
    Object.assign(p,{autoHunt:true,autoSkills:true,autoAttack:false,comboAutoHunt:{ordem:[{id:t.id,ki:0}],reserva:20,buff:null}});
    assert.equal(g.cast(p,t.id,true).ok,false);
    mob(105,0);
    g.updatePlayer(p,0);
    assert.equal(p.charge?.granadaPiccolo,t.id);
    soltar(g,p,t);avancar(g,.4);
    assert.equal(impactos(g).length,1);
    g.levar(p,lugar('vila'));
    assert.equal(p.charge,null);
    assert.equal(g.projectiles.length,0);
    assert.equal(impactos(g).length,0);
  }
});
test('Regeneração aplica um único pulso e cancela na troca de área antes do pulso',()=>{
  const {g,p}=cena(),t=REGENERACAO_NAMEKUSEIJIN;
  p.hp=p.stats.hp/4;
  assert.ok(g.cast(p,t.id).ok);
  const anterior=p.hp;
  g.time+=t.pulso-.01;g.updatePlayer(p,0);
  assert.equal(p.hp,anterior);
  g.time+=.02;g.updatePlayer(p,0);g.updatePlayer(p,0);
  assert.equal(p.hp,anterior+p.stats.hp*.30);
  assert.equal(g.events.filter(e=>e.type==='heal').length,1);
  assert.equal(g.snapshot(p.id).players[0].charge?.liberada,true);
  g.time+=t.recarga;g.updatePlayer(p,0);
  assert.ok(g.cast(p,t.id).ok);
  const antes=p.hp;
  g.levar(p,lugar('vila'));
  g.time+=t.pose;g.updatePlayer(p,0);
  assert.equal(p.hp,antes);
});
test('sete folhas carregam os 16 quadros e os canais de transparência esperados',()=>{
  for(const nome of ['hellzone_carga','hellzone_trajeto','hellzone_impacto','light_carga','light_trajeto','light_impacto','regeneracao_rgba']) {
    const png=readFileSync(new URL('../public/assets/skills/piccolo/'+nome+'.png',import.meta.url));
    const regen=nome.startsWith('regeneracao');
    assert.equal(png.readUInt32BE(16),regen?2560:1664);
    assert.equal(png.readUInt32BE(20),regen?1152:1920);
    assert.equal(png[25],6);
  }
});
