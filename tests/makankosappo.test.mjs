import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { MAKANKOSAPPO, ESTAGIOS_MAKANKOSAPPO, estagioMakankosappo } from '../public/shared/tecnicas/makankosappo.mjs';
import { tecnicaDaVocacao, tecnicaDisponivel, tecnicaPorId } from '../public/shared/tecnicas/barra-tecnicas.mjs';
import { poseCombate } from '../public/render/pose-personagem.mjs';
import { segmentosMakankosappo } from '../public/render/vfx/makankosappo.mjs';

function cena(level=75,vocacao='piccolo',distancia=115) {
  const g = new Game({now:1000,populate:false});
  const p = g.addPlayer('p','Piccolo',{vocacao,level});
  g.levar(p,lugar('inicial'));
  Object.assign(p,{x:3300,y:2150,seguroAte:0});
  const m=g.addMob('inseto',p.x+distancia,p.y,p.area);
  p.targetId=m.id;
  return {g,p,m};
}
const cast = (g,p) => g.cast(p,MAKANKOSAPPO.id,true);
function soltar(g,p) {
  g.time+=MAKANKOSAPPO.carga;
  g.updatePlayer(p,0);
  g.atualizarKamehamehas();
  return g.kamehamehas[0];
}

test('V1 valida vocação, forma, nível, alcance, Ki, recarga e safe zone', () => {
  for (const [nivel,vocacao] of [[74,'piccolo'],[100,'goku'],[100,'vegeta'],[100,'boo']]) {
    const {g,p}=cena(nivel,vocacao);
    assert.equal(cast(g,p).ok,false);
  }
  const {g,p,m}=cena();
  p.forma='ssj'; assert.equal(cast(g,p).ok,false); p.forma='base';
  p.ki=23; assert.equal(cast(g,p).ok,false);p.ki=24;
  m.x+=200; assert.equal(cast(g,p).ok,false);m.x-=200;
  const pos={x:p.x,y:p.y};g.levar(p,lugar('inicial'));assert.equal(cast(g,p).ok,false);Object.assign(p,pos);
  p.targetId=m.id;
  assert.ok(g.cast(p,MAKANKOSAPPO.id).ok);
  assert.equal(p.ki,0);
  assert.equal(g.cast(p,'basic',true).ok,false,'soco não cancela a conjuração');
  assert.equal(g.cast(p,MAKANKOSAPPO.id).ok,false);
  assert.ok(g.snapshot(p.id).self.makankosappoRemaining>0);
  assert.equal(g.kamehamehas.length,0);
});

test('a propagação acerta o primeiro corpo em movimento, congela contato e aplica um único dano', () => {
  const {g,p,m}=cena();
  const frente=g.addMob('inseto',p.x+74,p.y,p.area);
  frente.hp=1;
  assert.ok(g.cast(p,MAKANKOSAPPO.id).ok);
  const feixe=soltar(g,p);
  assert.ok(feixe && !feixe.impacto);
  frente.x+=5;
  const contato=frente.x-g.raioMob(frente);
  g.time+=.2;g.atualizarKamehamehas();
  assert.equal(feixe.impacto.x,contato);
  assert.equal(feixe.impacto.y,p.y);
  assert.equal(frente.hp,0);
  assert.equal(m.hp,m.maxHp);
  assert.equal(g.events.filter(e=>e.type==='damage'&&e.targetId===frente.id).length,1);
  frente.x+=100;
  g.time+=.1;g.atualizarKamehamehas();
  assert.equal(feixe.impacto.x,contato);
  assert.equal(m.hp,m.maxHp);
  assert.equal(g.snapshot(p.id).kamehamehas.filter(k=>k.impacto).length,1);
  g.time+=.65;g.atualizarKamehamehas();assert.equal(g.kamehamehas.length,0);
});

test('perda de alvo, troca de área e obstáculo não criam impacto nem dano', () => {
  const {g,p,m}=cena();
  assert.ok(g.cast(p,MAKANKOSAPPO.id).ok);
  m.hp=0; soltar(g,p);assert.equal(g.kamehamehas.length,0);
  m.hp=m.maxHp;p.makankosappoReady=0;
  assert.ok(g.cast(p,MAKANKOSAPPO.id).ok);
  g.levar(p,lugar('vila'));assert.equal(p.charge,null);
  const cenaParede=cena();
  assert.ok(cenaParede.g.cast(cenaParede.p,MAKANKOSAPPO.id).ok);
  cenaParede.g.obstaculoNoTrajeto=()=>35;
  const feixe=soltar(cenaParede.g,cenaParede.p);
  cenaParede.g.time+=.2;cenaParede.g.atualizarKamehamehas();
  assert.equal(feixe.fim.distancia,35);
  assert.ok(feixe.bloqueadoEm && !feixe.impacto);
  assert.equal(cenaParede.p.makankosappoAtivo,null);
  assert.equal(cenaParede.m.hp,cenaParede.m.maxHp);
});

test('Auto Hunt usa o mesmo disparo e respeita a reserva do combo', () => {
  const {g,p}=cena();
  Object.assign(p,{autoHunt:true,autoSkills:true,autoAttack:false,
    comboAutoHunt:{ordem:[{id:MAKANKOSAPPO.id,ki:0}],reserva:90,buff:null}});
  p.ki=Math.round(p.stats.ki*.9);
  g.updatePlayer(p,0);
  assert.equal(p.charge,null);
  p.comboAutoHunt.reserva=0;
  g.updatePlayer(p,0);
  assert.equal(p.charge?.makankosappo,true);
  assert.equal(p.charge?.automated,true);
  assert.equal(p.moving,false);
});

test('mantém Piccolo parado com os dedos estendidos até o impacto e retoma a caça no tick seguinte', () => {
  const {g,p,m}=cena(900,'piccolo',250);
  m.hp=m.maxHp=100000;
  p.autoHunt=true;
  p.autoSkills=false;
  p.autoAttack=false;
  const x=p.x,y=p.y;
  assert.ok(cast(g,p).ok);
  const feixe=soltar(g,p);
  g.tick(.1);
  assert.deepEqual([p.x,p.y,p.moving],[x,y,false]);
  assert.ok(!feixe.impacto);
  const estado=g.snapshot(p.id);
  assert.equal(poseCombate(estado.players[0],estado,estado.time).makankosappo?.disparado,true);
  assert.equal(g.cast(p,'basic',true).ok,false);
  g.time+=.4;
  g.atualizarKamehamehas();
  assert.ok(feixe.impacto);
  g.tick(.1);
  assert.ok(p.x>x);
  const depois=g.snapshot(p.id);
  assert.equal(poseCombate(depois.players[0],depois,depois.time).makankosappo,undefined);
});

test('ícones disponíveis e cinco estágios usando o atlas sem esticar os anéis', () => {
  for (const t of [tecnicaPorId('skill:makankosappo'),...['hellzoneGrenade','lightGrenade'].map(id=>tecnicaPorId('skill:'+id))]) {
    const png=readFileSync(new URL('../public'+t.imagem,import.meta.url));
    assert.equal(png.readUInt32BE(16),1024);
    assert.equal(png.readUInt32BE(20),1024);
    assert.equal(tecnicaDaVocacao(t.id,'goku'),false);
    assert.equal(tecnicaDisponivel(t.id,{vocacao:'piccolo',forma:'base',level:1000,ki:999,stats:{ki:1000}}),true);
  }
  assert.equal(estagioMakankosappo(74),undefined);
  const arte=readFileSync(new URL('../public/assets/skills/piccolo/makankosappo/feixe.png',import.meta.url));
  assert.equal(arte.readUInt32BE(16),576*4);
  assert.equal(arte.readUInt32BE(20),320*4);
  for (const stage of ESTAGIOS_MAKANKOSAPPO) {
    assert.equal(estagioMakankosappo(stage.nivel),stage);
    for (let quadro=1;quadro<16;quadro++) {
      const curto=segmentosMakankosappo(3,quadro);
      const normal=segmentosMakankosappo(192,quadro);
      const longo=segmentosMakankosappo(stage.alcance,quadro);
      for (const [trechos,alcance] of [[curto,3],[normal,192],[longo,stage.alcance]]) {
        const ponta=trechos.at(-1);
        assert.ok(trechos.every(t=>t.largura>0 && t.destino>0));
        assert.ok(Math.abs(ponta.x+ponta.destino-alcance)<1e-8);
      }
      assert.deepEqual(normal.filter((_,i)=>i%2).map(t=>t.destino),longo.filter((_,i)=>i%2).map(t=>t.destino));
    }
  }
});
