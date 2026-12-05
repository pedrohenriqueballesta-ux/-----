import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { MYSTIC_ATTACK, custoMysticAttack, quadroMysticAttack } from '../public/shared/tecnicas/mystic-attack.mjs';
import { REGENERACAO_NAMEKUSEIJIN, custoRegeneracaoNamekuseijin } from '../public/shared/tecnicas/regeneracao-namekuseijin.mjs';
import { estagioMakankosappo } from '../public/shared/tecnicas/makankosappo.mjs';
import { tecnicaPorId, tecnicaDisponivel } from '../public/shared/tecnicas/barra-tecnicas.mjs';
import { segmentosMystic } from '../public/render/vfx/mystic-attack.mjs';

function cena(level=20,vocacao='piccolo',distancia=135) {
  const g=new Game({now:1000,populate:false});
  const p=g.addPlayer('p','Piccolo',{level,vocacao});
  g.levar(p,lugar('inicial'));
  Object.assign(p,{x:3300,y:2150,seguroAte:0});
  const alvo=g.addMob('inseto',p.x+distancia,p.y,p.area);
  alvo.hp=alvo.maxHp=1e6;
  p.targetId=alvo.id;
  return {g,p,alvo};
}
const avance = (g,p,dt) => {g.time+=dt;g.updatePlayer(p,0);};
const mystic = (g,p) => g.cast(p,MYSTIC_ATTACK.id);
test('Mystic Attack valida nível 20, vocação, Ki, alcance, recarga e obstáculos antes de cobrar', () => {
  for(const [nivel,vocacao] of [[19,'piccolo'],[20,'goku'],[20,'vegeta'],[20,'boo']]) {
    const {g,p}=cena(nivel,vocacao);
    assert.equal(mystic(g,p).ok,false);
  }
  const {g,p,alvo}=cena();
  const antes=p.ki,custo=custoMysticAttack(p.stats.ki);
  alvo.x+=200;assert.equal(mystic(g,p).ok,false);alvo.x-=200;
  const obstaculo=g.obstaculoNoTrajeto;
  g.obstaculoNoTrajeto=()=>40;assert.equal(mystic(g,p).ok,false);g.obstaculoNoTrajeto=obstaculo;
  assert.equal(p.ki,antes);
  p.ki=custo-1;assert.equal(mystic(g,p).ok,false);p.ki=antes;
  assert.ok(mystic(g,p).ok);
  assert.equal(p.ki,antes-custo);
  assert.equal(mystic(g,p).ok,false);
  assert.equal(p.ki,antes-custo);
  assert.equal(g.snapshot(p.id).self.mysticAttackRemaining,8);
});

test('puxa o alvo a nove tiles, atravessa a fila de mobs e termina à frente do Piccolo', () => {
  const {g,p,alvo}=cena(20,'piccolo',MYSTIC_ATTACK.alcance+22);
  assert.equal(MYSTIC_ATTACK.alcance/32,9);
  const distancias=[100,165,225];
  const bloqueadores=distancias.map(x=>g.addMob('inseto',p.x+x,p.y,p.area));
  assert.ok(mystic(g,p).ok);
  avance(g,p,.3);assert.equal(alvo.hp,1e6);
  avance(g,p,.081);
  assert.ok(alvo.hp<1e6);
  const depois=alvo.hp;
  assert.ok(g.mobPresoPorMystic(alvo));
  for (let i=0; i<6; i++) {
    avance(g,p,.07);
    g.separarMobs();
  }
  avance(g,p,.1); // Mesmo quando o tick passa do fim da animação, completa a retração.
  assert.ok(Math.abs(alvo.x-(p.x+MYSTIC_ATTACK.alcanceMinPuxao))<1e-8);
  assert.equal(alvo.y,p.y);
  assert.deepEqual(bloqueadores.map(m=>m.x-p.x),distancias);
  assert.ok(bloqueadores.every(m=>m.hp===m.maxHp));
  assert.equal(alvo.hp,depois);
  assert.equal(g.events.filter(e=>e.type==='damage'&&e.targetId===alvo.id).length,1);
  g.levar(p,lugar('vila'));
  assert.equal(p.charge,null);
  assert.equal(g.mobPresoPorMystic(alvo),false);
});

test('chefes recebem dano sem puxão e sumir antes do contato elimina o cast', () => {
  const {g,p,alvo}=cena();
  alvo.raro=true;
  assert.ok(mystic(g,p).ok);
  avance(g,p,.7);
  assert.ok(alvo.hp<1e6);
  assert.equal(alvo.x,3435);
  assert.ok(!g.mobPresoPorMystic(alvo));
  avance(g,p,.3);assert.equal(p.charge,null);
  p.mysticAttackReady=0;alvo.raro=false;
  assert.ok(mystic(g,p).ok);
  alvo.x+=210;avance(g,p,.41);
  assert.equal(p.charge,null);
  assert.equal(g.events.filter(e=>e.type==='damage').length,1);
});

test('Auto Hunt inclui Mystic Attack e prefere Regeneração se a vida estiver baixa', () => {
  const {g,p}=cena(250);
  Object.assign(p,{autoHunt:true,autoHeal:true,autoSkills:true,autoAttack:false});
  p.hp=p.stats.hp*.33;
  const ki=p.ki;
  g.updatePlayer(p,0);
  assert.ok(Math.abs(p.hp-p.stats.hp*.33)<1e-8);
  avance(g,p,REGENERACAO_NAMEKUSEIJIN.pulso);
  assert.ok(Math.abs(p.hp-p.stats.hp*.63)<1e-8);
  assert.equal(p.ki,ki-custoRegeneracaoNamekuseijin(p.stats.ki));
  assert.ok(Math.abs(g.snapshot(p.id).self.regeneracaoNamekuseijinRemaining-(12-REGENERACAO_NAMEKUSEIJIN.pulso))<1e-8);
  assert.ok(p.charge?.regeneracaoNamekuseijin);
  avance(g,p,REGENERACAO_NAMEKUSEIJIN.pose);
  p.makankosappoReady=g.time+7;
  p.hellzoneGrenadeReady=g.time+25;
  g.updatePlayer(p,0);
  assert.ok(p.charge?.mysticAttack);
  assert.ok(p.charge.automated);
  assert.equal(p.moving,false);
});

test('as duas autocuras têm limites independentes e a Regeneração respeita Ki e prioridade', () => {
  const {g,p}=cena(250);
  const limite = (key,value) => g.action(p.id,{type:'automationThreshold',key,value});
  const alternar = (key,value) => g.action(p.id,{type:'toggle',key,value});
  assert.ok(limite('healThreshold',80).ok);
  assert.ok(limite('healExtraThreshold',45).ok);
  assert.ok(alternar('autoHealExtra',true).ok);
  p.hp=p.stats.hp*.55;
  g.updatePlayer(p,0);
  assert.equal(p.charge,null,'Auto Hunt desligado');
  p.autoHunt=true;
  g.updatePlayer(p,0);
  assert.equal(p.charge,null,'somente a cura comum passou do limite');
  assert.equal(g.events.filter(e=>e.type==='heal').length,1);
  p.hp=p.stats.hp*.32;
  avance(g,p,.75);
  assert.ok(p.charge?.regeneracaoNamekuseijin,'ambas podem curar, Regeneração tem prioridade');
  assert.equal(g.events.filter(e=>e.type==='heal').length,1,'cura comum aguarda o pulso');
  avance(g,p,REGENERACAO_NAMEKUSEIJIN.pose);
  p.hp=p.stats.hp*.32;
  g.updatePlayer(p,0);
  assert.equal(p.charge,null,'Regeneração em recarga, usa cura comum');
  assert.equal(g.events.filter(e=>e.type==='heal').length,3);

  assert.ok(alternar('autoHeal',false).ok);
  p.regeneracaoNamekuseijinReady=0;
  p.hp=p.stats.hp*.44;
  p.ki=custoRegeneracaoNamekuseijin(p.stats.ki)-1;
  g.updatePlayer(p,0);
  assert.equal(p.charge,null,'a segunda cura exige Ki');
  p.ki=p.stats.ki;
  g.updatePlayer(p,0);
  assert.ok(p.charge?.regeneracaoNamekuseijin,'a segunda cura funciona sozinha');
});

test('configuração da segunda cura valida vocação e limites e persiste por personagem', () => {
  const {g,p}=cena(250);
  const antigo=g.addPlayer('legado','Piccolo antigo',{vocacao:'piccolo',level:250,autoHeal:true,healThreshold:42});
  assert.equal(antigo.autoHealExtra,true);
  assert.equal(antigo.healExtraThreshold,42);
  const novo=g.addPlayer('novo','Piccolo novo',{vocacao:'piccolo'});
  assert.equal(novo.autoHealExtra,false);
  const limite = (personagem,value) => g.action(personagem.id,{type:'automationThreshold',key:'healExtraThreshold',value});
  const alternar = (personagem,value) => g.action(personagem.id,{type:'toggle',key:'autoHealExtra',value});
  for (const valor of [0,101,70.5,'45']) assert.equal(limite(p,valor).ok,false);
  assert.equal(alternar(p,'sim').ok,false);
  const goku=g.addPlayer('goku','Goku',{vocacao:'goku',level:250,autoHealExtra:true});
  assert.equal(goku.autoHealExtra,false);
  assert.equal(limite(goku,45).ok,false);
  assert.equal(alternar(goku,true).ok,false);
  assert.ok(limite(p,42).ok);
  assert.ok(alternar(p,false).ok);
  const salvo=g.exportPlayer(p);
  const restaurado=g.addPlayer('restaurado','Piccolo restaurado',salvo);
  assert.equal(restaurado.autoHealExtra,false);
  assert.equal(restaurado.healExtraThreshold,42);
  assert.equal(g.snapshot(restaurado.id).self.healExtraThreshold,42);
});

test('Regeneração exige nível 250, tem recarga própria e limita a cura ao HP máximo', () => {
  const t=REGENERACAO_NAMEKUSEIJIN;
  const a=cena(249);
  assert.equal(a.g.cast(a.p,t.id).ok,false);
  const b=cena(250,'vegeta');
  assert.equal(b.g.cast(b.p,t.id).ok,false);
  const {g,p}=cena(250);
  p.hp=p.stats.hp*.88;
  assert.ok(g.cast(p,t.id).ok);
  avance(g,p,t.pulso);
  assert.equal(p.hp,p.stats.hp);
  avance(g,p,t.pose);
  p.hp*=.5;
  assert.equal(g.cast(p,t.id).ok,false);
});

test('marcos, atlas de 16 quadros e retrato oficial são consistentes', () => {
  for (const [id,nivel,planejada] of [
    ['mysticAttack',20,false],['makankosappo',75,false],['hellzoneGrenade',150,false],
    ['regeneracaoNamekuseijin',250,false],['lightGrenade',400,false]
  ]) {
    const chave='skill:'+id;
    assert.equal(tecnicaPorId(chave).nivel,nivel);
    const estado={vocacao:'piccolo',level:nivel,ki:1000,forma:'base',stats:{ki:1000}};
    assert.equal(tecnicaDisponivel(chave,{...estado,level:nivel-1}),false);
    assert.equal(tecnicaDisponivel(chave,estado),!planejada);
  }
  assert.deepEqual([75,100,300,500,900].map(n=>estagioMakankosappo(n).alcance/32),[6,8,10,12,14]);
  assert.equal(quadroMysticAttack(.45,false),7);
  assert.equal(quadroMysticAttack(.45,true),8);
  assert.equal(quadroMysticAttack(.89,true),-1);
  assert.equal(segmentosMystic(120,12,true).comprimento,120);
  assert.ok(segmentosMystic(120,12,false).comprimento<120);
  for (const [arquivo,w,h] of [[MYSTIC_ATTACK.imagem,2560,1024],['/assets/hud/vocacoes/profile_piccolo.png',1254,1254]]) {
    const png=readFileSync(new URL('../public'+arquivo,import.meta.url));
    assert.equal(png.readUInt32BE(16),w);
    assert.equal(png.readUInt32BE(20),h);
    assert.equal(png[25],6);
  }
});
