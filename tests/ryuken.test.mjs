import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../public/shared/nucleo/game.mjs';
import {CONFIG,lugar} from '../public/shared/nucleo/config.mjs';
import {RYUKEN,estaNaBaseDoRyuken} from '../public/shared/tecnicas/ryuken.mjs';

// Ryuken / Punho do Dragão (Pedro, 12/11/2026): dano base ×13,5, 40 Ki, 10 s.
// Desde 16/11/2026 é técnica própria (tecla 8): no SSJ3 o Kamehameha continua na tecla 2.
function cena(level=CONFIG.skills.ssj3){
  const g=new Game({now:1000,populate:false}),p=g.addPlayer('p','Goku',{level});
  g.levar(p,lugar('inicial'));p.x+=300;p.seguroAte=0;p.autoHeal=p.autoFood=false;
  return {g,p};
}
const passar=(g,s)=>{for(let i=0;i<Math.round(s/.05);i++)g.tick(.05);};
// Avança até o dragão acertar (ou o tempo acabar) e devolve o tempo gasto.
const ateAcertar=(g,m,max=3)=>{let t=0;while(m.hp===m.maxHp&&t<max){g.tick(.05);t+=.05;}return t;};
const mob=(g,p,dx)=>{const m=g.addMob('melee',p.x+dx,p.y);m.hp=m.maxHp=1e7;m.speed=0;m.aggro=0;return m;};

test('no SSJ3 o Kamehameha continua na tecla 2 e o Ryuken é outra técnica; o Ryuken exige SSJ3 ou superior',()=>{
  const {g,p}=cena(),m=mob(g,p,120);p.targetId=m.id;
  g.cast(p,'transform');assert.equal(p.forma,'ssj3');
  assert.ok(g.cast(p,'kame').ok);assert.ok(p.charge);assert.equal(p.ryuken,null);
  assert.equal(g.cast(p,'ryuken').ok,false,'não solta os dois ao mesmo tempo');
  passar(g,2);assert.ok(g.cast(p,'ryuken').ok);assert.ok(p.ryuken);
  const {g:g2,p:p2}=cena(),m2=mob(g2,p2,120);p2.targetId=m2.id;
  assert.equal(g2.cast(p2,'ryuken').ok,false,'na forma base não sai');assert.equal(p2.ryuken,null);
  const {g:g3,p:p3}=cena(CONFIG.skills.ryuken-1),m3=mob(g3,p3,120);p3.targetId=m3.id;p3.forma='ssj3';
  assert.equal(g3.cast(p3,'ryuken').ok,false,'antes do nível 300 não sai');
});
test('o Auto Hunt no SSJ3 usa o Ryuken quando está pronto',()=>{
  const {g,p}=cena(),m=mob(g,p,150);p.targetId=m.id;g.cast(p,'transform');
  p.autoHunt=true;p.autoSkills=true;p.autoAttack=false;g.tick(.05);
  assert.ok(p.ryuken,'lançou o Ryuken');assert.equal(p.charge,null);
});
test('Gogeta e Vegetto usam o Ryuken manualmente e no Auto Hunt, inclusive no combo configurado',async()=>{
  const {tecnicaDisponivel}=await import('../public/shared/tecnicas/barra-tecnicas.mjs');
  const {detalhesHabilidade}=await import('../public/render/hud/detalhes-habilidades.mjs');
  for (const [forma,nivel] of [['gogeta',CONFIG.skills.gogeta],['vegito',CONFIG.skills.vegito]]) {
    for (const modo of ['manual','autoHunt','combo']) {
      const {g,p}=cena(nivel),alvo=mob(g,p,150);p.targetId=alvo.id;
      assert.ok(g.cast(p,'transform').ok);
      assert.equal(p.forma,forma);
      assert.ok(tecnicaDisponivel('skill:ryuken',p));
      assert.equal(Object.fromEntries(detalhesHabilidade('ryuken',p).linhas).Estado,'Disponível');
      if (modo==='manual') {
        assert.ok(g.cast(p,'ryuken').ok);
      } else {
        if (modo==='autoHunt') p.superKameReady=g.time+12;
        if (modo==='combo') {
          assert.ok(g.action(p.id,{type:'configurarComboAutoHunt',combo:{ordem:[{id:'ryuken',ki:0}],reserva:20,buff:null}}).ok);
        }
        p.autoHunt=true;p.autoSkills=true;p.autoAttack=false;g.tick(.05);
      }
      assert.ok(p.ryuken,forma+' lançou no modo '+modo);
      ateAcertar(g,alvo);
      assert.ok(alvo.hp<alvo.maxHp);
    }
  }
  const {g,p}=cena(CONFIG.skills.gogeta),alvo=mob(g,p,150);p.targetId=alvo.id;
  assert.ok(g.cast(p,'transform',false,'ssj2').ok);
  assert.equal(g.cast(p,'ryuken').ok,false);
  assert.equal(tecnicaDisponivel('skill:ryuken',p),false);
});

test('custo 40 Ki, recarga 10 s e dano ×13,5 uma vez por mob dentro da base do dragão',()=>{
  const {g,p}=cena(),alvo=mob(g,p,300),noCaminho=mob(g,p,45);
  const vizinho=mob(g,p,400),acimaDaBase=mob(g,p,300),privado=mob(g,p,200);
  acimaDaBase.y-=95;
  privado.dono='outra-conta';
  const pes={x:alvo.x,y:alvo.y};
  assert.equal(estaNaBaseDoRyuken(vizinho,pes),true);
  assert.equal(estaNaBaseDoRyuken(acimaDaBase,pes),false);
  assert.equal(estaNaBaseDoRyuken(noCaminho,pes),false);
  p.targetId=alvo.id;g.cast(p,'transform');
  const ki=p.ki;assert.ok(g.cast(p,'ryuken').ok);assert.equal(p.ki,ki-40);
  assert.equal(g.cast(p,'ryuken').ok,false,'não lança outro enquanto o primeiro está saindo');
  const gasto=ateAcertar(g,alvo);assert.ok(gasto>=RYUKEN.lancamento,'o dragão só sai depois do lançamento');
  assert.equal(g.ryukenExplosoes.length,1);
  const def=100/(100+(alvo.defesa??1)*3);
  assert.equal(alvo.maxHp-alvo.hp,Math.round(p.stats.attack*13.5*def));
  assert.equal(vizinho.maxHp-vizinho.hp,Math.round(p.stats.attack*13.5*def));
  for (const m of [noCaminho,acimaDaBase,privado]) assert.equal(m.hp,m.maxHp);
  const hp=vizinho.hp;
  g.atualizarRyukens(.1);
  assert.equal(vizinho.hp,hp,'o impacto visual não causa um segundo acerto');
  passar(g,10-gasto-.1);assert.equal(g.cast(p,'ryuken').ok,false,'ainda em recarga');
  passar(g,.2);assert.equal(g.cast(p,'ryuken').ok,true);
});
test('o dragão acompanha o alvo que se move e o snapshot leva lançamento, voo e explosão',()=>{
  // Hunt instanciada (10/12/2026): outro jogador na mesma hunt está em outra cópia e não vê; o efeito vai no snapshot do próprio jogador.
  const {g,p}=cena(),alvo=mob(g,p,200),obs=g.addPlayer('o');g.levar(obs,lugar('inicial'));p.targetId=alvo.id;g.cast(p,'transform');
  g.cast(p,'ryuken');assert.ok(g.snapshot(p.id).players.find(j=>j.id===p.id).ryuken);
  passar(g,RYUKEN.lancamento+.1);
  const voo=g.snapshot(p.id).projectiles.find(s=>s.kind==='ryuken');assert.ok(voo);
  alvo.y+=60;ateAcertar(g,alvo);
  assert.ok(alvo.hp<alvo.maxHp,'alcançou o alvo depois que ele se moveu');
  const [impacto]=g.snapshot(p.id).ryukenExplosoes;
  assert.deepEqual([impacto.x,impacto.y],[alvo.x,alvo.y]);
  alvo.x+=30;alvo.y+=40;
  g.time=impacto.started+RYUKEN.impacto-.01;g.atualizarRyukens(0);
  assert.deepEqual(g.snapshot(p.id).ryukenExplosoes,[impacto],'efeito permanece no ponto de contato');
  g.time+=.02;g.atualizarRyukens(0);
  assert.equal(g.ryukenExplosoes.length,0);
});
test('sem alvo ou fora do alcance não lança; sair do SSJ3 ou morrer cancela',()=>{
  {const {g,p}=cena();g.cast(p,'transform');assert.equal(g.cast(p,'ryuken').ok,false);}
  {const {g,p}=cena(),m=mob(g,p,2000);p.targetId=m.id;g.cast(p,'transform');assert.equal(g.cast(p,'ryuken').ok,false);}
  {const {g,p}=cena(),m=mob(g,p,150);p.targetId=m.id;g.cast(p,'transform');g.cast(p,'ryuken');g.cast(p,'transform');assert.equal(p.forma,'base');
   passar(g,2);assert.equal(m.hp,m.maxHp);assert.equal(g.projectiles.filter(s=>s.kind==='ryuken'&&s.ttl>0).length,0);}
  {const {g,p}=cena(),m=mob(g,p,150);p.targetId=m.id;g.cast(p,'transform');g.cast(p,'ryuken');p.hp=0;passar(g,2);assert.equal(m.hp,m.maxHp);}
});

test('tooltip: o botão 2 segue Kamehameha no SSJ3 e o botão 8 mostra o Ryuken',async()=>{
  const {detalhesHabilidade}=await import('../public/render/hud/detalhes-habilidades.mjs');
  const r=detalhesHabilidade('ryuken',{level:CONFIG.skills.ryuken,forma:'ssj3'}),l=Object.fromEntries(r.linhas);
  assert.match(r.nome,/Ryuken/);assert.equal(l.Custo,'40 Ki');assert.equal(l.Estado,'Disponível');
  assert.match(Object.fromEntries(detalhesHabilidade('ryuken',{level:CONFIG.skills.ryuken,forma:'ssj2'}).linhas).Estado,/Super Saiyajin 3/);
  assert.equal(detalhesHabilidade('kame',{level:CONFIG.skills.ryuken,forma:'ssj3'}).nome,'Kamehameha');
});
test('Ryuken começa no slot 3, que pode receber outras técnicas',async()=>{
  const {ATALHOS}=await import('../public/shared/tecnicas/atalhos.mjs');
  const {barraPadrao,barraValida}=await import('../public/shared/tecnicas/barra-tecnicas.mjs');
  assert.deepEqual(ATALHOS.filter(a=>a.teclas.includes('8')).map(a=>a.id),['barraTecnicas']);
  assert.equal(ATALHOS.some(a=>a.teclas.includes('9')),false);
  assert.equal(barraPadrao()[2],'skill:ryuken');
  const nova=[...barraPadrao()];nova[2]='skill:superKamehameha';
  assert.deepEqual(barraValida(nova),nova);
});

test('voo começa no punho e percorre todo o trajeto na nova velocidade',async()=>{
  const {g,p}=cena(),alvo=mob(g,p,240);p.targetId=alvo.id;g.cast(p,"transform");assert.ok(g.cast(p,"ryuken").ok);
  g.time=p.ryuken.until;
  g.atualizarRyukens(.05);
  const s=g.projectiles.find(x=>x.kind==='ryuken');assert.ok(s);
  assert.ok(s.x>p.x && s.x-p.x<40,'começa no punho');
  assert.equal(s.speed,250);
  const {x,y}=s;
  g.time+=.1;
  g.atualizarRyukens(.1);
  assert.ok(Math.abs(Math.hypot(s.x-x,s.y-y)-25)<1e-8);
  assert.equal(alvo.hp,alvo.maxHp);
  globalThis.Image=globalThis.Image||class{complete=true;naturalWidth=1024;};
  const {quadroRyuken}=await import('../public/render/vfx/ryuken.mjs');
  assert.equal(quadroRyuken('lancamento',RYUKEN.lancamento+.2),-1,'sem segurar, o lançamento some');
  assert.deepEqual([0,.05,.10,.15,.2,.98].map(t=>quadroRyuken('voo',t)),[0,1,2,3,4,4]);
  assert.deepEqual([0,.28,.62,1.1,1.22,1.47,RYUKEN.impacto].map(t=>quadroRyuken('impacto',t)),[0,4,8,12,13,15,-1]);
});
