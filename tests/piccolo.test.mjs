import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { nivelDaTecnica, tecnicaPorId, tecnicasDoPerfil, tecnicaDisponivel } from '../public/shared/tecnicas/barra-tecnicas.mjs';
import { formasDaVocacao, danoDaFormaPiccolo, POTENCIAL_PICCOLO, ORANGE_PICCOLO } from '../public/shared/tecnicas/formas.mjs';
import { DIRECTIONS } from '../public/render/mapa/camera.mjs';
import { SHEET_VIEWS } from '../public/art/sheet-views.mjs';
import { FOLHAS_PICCOLO } from '../public/art/personagens/piccolo/folhas.mjs';

test('Piccolo Base tem ataques comuns no nível 1, sem golpes de outras vocações ou formas', () => {
  const game = new Game({ now: 1000, populate: false });
  const p = game.addPlayer('p', 'Piccolo', { vocacao: 'piccolo' });
  assert.equal(p.character, 'Piccolo');
  assert.equal(p.level, 1);
  assert.equal(p.forma, 'base');
  assert.deepEqual(tecnicasDoPerfil(p.vocacao).filter(t=>!t.planejada).map(t=>t.id).sort(), ['skill:basic','skill:ki','skill:makankosappo','skill:mysticAttack','skill:regeneracaoNamekuseijin','skill:hellzoneGrenade','skill:lightGrenade','skill:heal','form:fusaoNail','form:fusaoKami','form:'+POTENCIAL_PICCOLO,'form:'+ORANGE_PICCOLO].sort());
  assert.equal(nivelDaTecnica(tecnicaPorId('skill:ki'),p.vocacao),CONFIG.skills.ki);
  assert.deepEqual(formasDaVocacao(p.vocacao).map(f=>[f.forma,f.nivel]), [['fusaoNail',100],['fusaoKami',300],[POTENCIAL_PICCOLO,500],[ORANGE_PICCOLO,900]]);
  assert.equal(p.barraTecnicas[4],'form:auto');
  assert.equal(tecnicaDisponivel('form:auto',p),false);
  game.levar(p, lugar('inicial'));
  for (const id of ['basic', 'ki']) assert.equal(game.cast(p, id, true).ok, false, 'safe zone');
  p.x += 180;
  for (const id of ['kame','galick','genki','chocolateBeam','transform','makankosappo']) {
    assert.equal(game.cast(p, id, true).ok, false);
  }
  const alvo = game.addMob('inseto', p.x + 55, p.y, p.area);
  assert.ok(game.cast(p, 'basic').ok);
  assert.equal(alvo.hp, alvo.maxHp);
  game.time += .18;
  game.updatePlayer(p, 0);
  assert.ok(alvo.hp < alvo.maxHp);
  assert.equal(game.cast(p, 'ki', true).ok, false, 'Rajada de Ki só no nível 30');
  p.level = CONFIG.skills.ki;
  const kiAntes = p.ki;
  assert.ok(game.cast(p, 'ki').ok);
  assert.equal(p.ki, kiAntes - CONFIG.skillCosts.ki);
  assert.equal(game.projectiles.length, 0);
  assert.equal(game.cast(p, 'ki').ok, false);
  game.time += .18;
  game.updatePlayer(p, 0);
  assert.equal(game.projectiles.length, 1);
  assert.deepEqual(game.projectiles[0].emissorPiccolo, { x:p.x, y:p.y, forma:'base' });
  assert.equal(game.cast(p, 'ki').ok, false, 'a recarga continua após o disparo');

  const salvo = JSON.parse(JSON.stringify(game.exportPlayer(p)));
  const voltou = game.addPlayer('volta', 'Piccolo', salvo);
  assert.equal(voltou.vocacao, 'piccolo');
  assert.deepEqual(voltou.barraTecnicas, p.barraTecnicas);
  assert.equal(voltou.charge, null);
  assert.equal(voltou.ki, p.ki);
});

test('Piccolo usa rajada no Auto Hunt e cancela ataques pendentes em mudança de área e ao morrer', () => {
  const game = new Game({ now:1000, populate:false });
  const p = game.addPlayer('p', 'Piccolo', { vocacao:'piccolo', level:CONFIG.skills.ki });
  game.levar(p, lugar('inicial'));
  p.x = 3300; p.y = 2150; p.seguroAte = 0;
  const alvo = game.addMob('inseto', p.x + 170, p.y, p.area);
  p.autoHunt = p.autoAttack = true;
  p.targetId = alvo.id;
  game.updatePlayer(p, 0);
  assert.equal(p.charge?.piccoloBasico, 'rajada');
  game.levar(p, lugar('vila'));
  assert.equal(p.charge, null);
  assert.equal(game.projectiles.length, 0);
  game.levar(p, lugar('inicial'));
  p.x += 180;
  game.time += 1;
  assert.ok(game.cast(p, 'ki').ok);
  game.derrotarJogador(p);
  p.hp = 0;
  assert.equal(p.charge, null);
  game.time = p.respawnAt;
  game.updatePlayer(p, 0);
  assert.equal(p.hp, p.stats.hp);
  assert.equal(game.projectiles.length, 0);
});

test('nove folhas RGBA têm 180 quadros e passam pelo renderer em oito direções', async () => {
  globalThis.Image = class { complete = true; naturalWidth = 1024; };
  const { drawSheet } = await import('../public/art/atlas.mjs');
  const { drawPiccolo, palmaRajadaPiccolo, folhasPiccolo, dedosMakankosappo, punhoMystic, maosLightGrenade, testaMakankosappoOrange } = await import('../public/art/personagens/piccolo/piccolo.mjs');
  const imagem = new Image();
  const pos = { x:100, y:200 };
  const desenhos = [];
  const ctx = { save(){}, restore(){}, translate(){}, scale(x,y){ assert.equal(y,1);assert.equal(x,-1); }, drawImage(...args){desenhos.push(args);} };
  assert.equal(Object.keys(FOLHAS_PICCOLO).length, 9);
  const nail=folhasPiccolo('fusaoNail');
  assert.equal(nail,folhasPiccolo('fusaoKami'));
  assert.notEqual(nail,FOLHAS_PICCOLO);
  assert.equal(Object.keys(nail).length,9);
  const potencial=folhasPiccolo(POTENCIAL_PICCOLO);
  assert.notEqual(nail,potencial);
  assert.equal(Object.keys(potencial).length,9);
  const orange=folhasPiccolo(ORANGE_PICCOLO);
  assert.notEqual(orange,potencial);
  assert.equal(Object.keys(orange).length,9);
  for (const folha of [...Object.values(FOLHAS_PICCOLO),...Object.values(nail),...Object.values(potencial),...Object.values(orange)]) {
    const png = await readFile(new URL('../public' + folha.file, import.meta.url));
    assert.equal(png.readUInt32BE(16), 1024);
    assert.equal(png.readUInt32BE(20), 1536);
    assert.equal(png[25], 6, 'PNG RGBA');
    assert.equal(folha.frames.length, 5);
    for (const linha of folha.frames) assert.equal(linha.length, 4);
    for (const [i,direcao] of DIRECTIONS.entries()) {
      for (let quadro=0; quadro<4; quadro++) {
        assert.ok(drawSheet(ctx, folha, imagem, pos, 76, direcao, quadro));
        const [,x,y,w,h] = desenhos.at(-1);
        assert.deepEqual([x,y,w,h], folha.frames[SHEET_VIEWS[i].row][quadro].slice(0,4));
      }
    }
  }
  const leste = DIRECTIONS[6], oeste = DIRECTIONS[2];
  const direita = palmaRajadaPiccolo(pos,leste), esquerda = palmaRajadaPiccolo(pos,oeste);
  assert.equal(direita.x + esquerda.x, pos.x * 2);
  assert.equal(direita.y, esquerda.y);
  assert.ok(drawPiccolo(ctx, { facing:leste, rajadaStarted:10 }, pos, 10.18));
  assert.deepEqual(desenhos.at(-1).slice(1,5), FOLHAS_PICCOLO.rajada.frames[2][2].slice(0,4));
  for (const ancora of [palmaRajadaPiccolo, dedosMakankosappo,
    (p,d,f)=>punhoMystic(p,d,2,f),(p,d,f)=>maosLightGrenade(p,d,3,f)]) {
    const a=ancora(pos,leste,POTENCIAL_PICCOLO), b=ancora(pos,oeste,POTENCIAL_PICCOLO);
    assert.ok(Math.abs(a.x+b.x-pos.x*2)<1e-9);
    assert.equal(a.y,b.y);
    assert.notDeepEqual(a,ancora(pos,leste,'fusaoKami'));
    const c=ancora(pos,leste,ORANGE_PICCOLO), d=ancora(pos,oeste,ORANGE_PICCOLO);
    assert.ok(Math.abs(c.x+d.x-pos.x*2)<1e-9);
    assert.equal(c.y,d.y);
    assert.notDeepEqual(c,a);
  }
  const testaLeste=testaMakankosappoOrange(pos,leste), testaOeste=testaMakankosappoOrange(pos,oeste);
  assert.ok(Math.abs(testaLeste.x+testaOeste.x-pos.x*2)<1e-9);
  assert.equal(testaLeste.y,testaOeste.y);
});

test('as fusões respeitam o nível, equipam na HUD e preservam Ki, progressão e reconexão', () => {
  const game=new Game({now:1000,populate:false});
  const p=game.addPlayer('p','Piccolo',{vocacao:'piccolo',level:100});
  assert.equal(tecnicaDisponivel('form:fusaoNail',p),true);
  assert.equal(tecnicaDisponivel('form:fusaoKami',p),false);
  assert.equal(game.cast(p,'transform',true,'fusaoKami').ok,false);
  const {hp,ki}=p;
  assert.ok(game.action(p.id,{type:'transform',forma:'fusaoNail'}).ok);
  assert.equal(p.forma,'fusaoNail');
  assert.equal(p.transformed,true);
  assert.deepEqual([p.hp,p.ki],[hp,ki]);
  assert.equal(game.snapshot(p.id).self.makankosappoVersao,2);
  const salvo=game.exportPlayer(p);
  assert.equal(game.addPlayer('volta','Piccolo',salvo).forma,'base');
  assert.ok(game.cast(p,'transform').ok);
  assert.equal(p.forma,'base');
  const vegeta=game.addPlayer('v','Vegeta',{vocacao:'vegeta',level:300});
  assert.equal(game.cast(vegeta,'transform',true,'fusaoNail').ok,false);

  const kami=game.addPlayer('k','Piccolo',{vocacao:'piccolo',level:300});
  kami.autoHunt=true;
  assert.ok(game.action(kami.id,{type:'configurarComboAutoHunt',combo:{ordem:[],reserva:20,buff:null,buffMaisAlto:true}}).ok);
  assert.equal(kami.forma,'fusaoKami');
  assert.equal(game.snapshot(kami.id).self.makankosappoVersao,3);
  assert.ok(danoDaFormaPiccolo('fusaoKami')>danoDaFormaPiccolo('fusaoNail'));
  game.derrotarJogador(kami);
  assert.equal(kami.forma,'base');
});

test('Soco, Rajada, Mystic, Makankosappo, Regeneração e granadas funcionam nas quatro transformações', () => {
  for (const forma of ['fusaoNail','fusaoKami',POTENCIAL_PICCOLO,ORANGE_PICCOLO]) {
    for (const tecnica of ['basic','ki','mysticAttack','makankosappo','regeneracaoNamekuseijin','hellzoneGrenade','lightGrenade']) {
      const game=new Game({now:1000,populate:false});
      const p=game.addPlayer('p','Piccolo',{vocacao:'piccolo',level:forma===ORANGE_PICCOLO?900:500});
      game.levar(p,lugar('inicial'));
      Object.assign(p,{x:3300,y:2150,seguroAte:0,hp:p.stats.hp*.4});
      const alvo=game.addMob('inseto',p.x+(tecnica==='basic'?50:115),p.y,p.area);
      Object.assign(alvo,{agressivo:false,attack:0,speed:0,hp:1e5,maxHp:1e5});
      p.targetId=alvo.id;
      assert.ok(game.cast(p,'transform',false,forma).ok);
      if (tecnica!=='basic') assert.ok(tecnicaDisponivel('skill:'+tecnica,p),tecnica+' na HUD de '+forma);
      assert.ok(game.cast(p,tecnica).ok,tecnica+' em '+forma);
      for(let i=0;i<35;i++) game.tick(.05);
      if(tecnica==='regeneracaoNamekuseijin') assert.ok(p.hp>p.stats.hp*.6);
      else assert.ok(alvo.hp<alvo.maxHp,tecnica+' acertou em '+forma);
    }
  }
});


test('Potencial Despertado usa o V4, entra no Auto Hunt e limpa efeitos ao voltar à base', () => {
  const game=new Game({now:1000,populate:false});
  const bloqueado=game.addPlayer('b','Piccolo',{vocacao:'piccolo',level:499});
  assert.equal(tecnicaDisponivel('form:'+POTENCIAL_PICCOLO,bloqueado),false);
  assert.equal(game.cast(bloqueado,'transform',true,POTENCIAL_PICCOLO).ok,false);
  const p=game.addPlayer('p','Piccolo',{vocacao:'piccolo',level:500});
  game.levar(p,lugar('inicial'));
  Object.assign(p,{x:3300,y:2150,seguroAte:0,autoHunt:true});
  assert.ok(game.action(p.id,{type:'configurarComboAutoHunt',combo:{ordem:[],reserva:20,buff:null,buffMaisAlto:true}}).ok);
  assert.equal(p.forma,POTENCIAL_PICCOLO);
  assert.equal(game.snapshot(p.id).self.makankosappoVersao,4);
  const alvo=game.addMob('inseto',p.x+175,p.y,p.area);
  p.targetId=alvo.id;
  p.autoHunt=false;
  assert.ok(game.cast(p,'ki').ok);
  game.time+=.18;
  game.updatePlayer(p,0);
  assert.ok(game.projectiles.some(s=>s.owner===p.id&&s.emissorPiccolo?.forma===POTENCIAL_PICCOLO));
  assert.ok(game.cast(p,'transform').ok);
  assert.equal(p.forma,'base');
  assert.ok(!game.projectiles.some(s=>s.owner===p.id));
  assert.ok(p.shotReady>game.time);
  assert.ok(game.cast(p,'transform').ok);
  p.ki=24;
  assert.ok(game.cast(p,'makankosappo').ok);
  assert.equal(p.forma,'base');
  assert.equal(p.charge,null);
  assert.ok(p.makankosappoReady>game.time);
});


test('Orange Piccolo libera no 900, seleciona V5 no Auto Hunt e limpa técnicas ao sair da forma', () => {
  const game=new Game({now:1000,populate:false});
  const bloqueado=game.addPlayer('b','Piccolo',{vocacao:'piccolo',level:899});
  assert.equal(tecnicaDisponivel('form:'+ORANGE_PICCOLO,bloqueado),false);
  assert.equal(game.cast(bloqueado,'transform',true,ORANGE_PICCOLO).ok,false);
  const p=game.addPlayer('p','Piccolo',{vocacao:'piccolo',level:900});
  const outro=game.addPlayer('o','Piccolo',{vocacao:'piccolo',level:900});
  for(const j of [p,outro]) game.levar(j,lugar('inicial'));
  Object.assign(p,{x:3300,y:2150,seguroAte:0,autoHunt:true});
  assert.ok(game.action(p.id,{type:'configurarComboAutoHunt',combo:{ordem:[],reserva:20,buff:null,buffMaisAlto:true}}).ok);
  assert.equal(p.forma,ORANGE_PICCOLO);
  assert.equal(game.snapshot(p.id).self.makankosappoVersao,5);
  // Hunt instanciada (10/12/2026): outro jogador na mesma hunt está em outra cópia e não vê; o efeito vai no snapshot do próprio jogador.
  assert.equal(game.snapshot(p.id).players.find(j=>j.id===p.id).forma,ORANGE_PICCOLO);
  assert.equal(game.snapshot(outro.id).players.some(j=>j.id===p.id),false);
  assert.ok(danoDaFormaPiccolo(ORANGE_PICCOLO)>danoDaFormaPiccolo(POTENCIAL_PICCOLO));   // desde 28/12/2026
  assert.equal(game.addPlayer('volta','Piccolo',game.exportPlayer(p)).forma,'base');

  const alvo=game.addMob('inseto',p.x+175,p.y,p.area);
  p.targetId=alvo.id;
  p.autoHunt=false;
  assert.ok(game.cast(p,'ki').ok);
  game.time+=.18;
  game.updatePlayer(p,0);
  assert.ok(game.projectiles.some(s=>s.owner===p.id&&s.emissorPiccolo?.forma===ORANGE_PICCOLO));
  assert.ok(game.cast(p,'transform').ok);
  assert.equal(p.forma,'base');
  assert.ok(!game.projectiles.some(s=>s.owner===p.id));
  assert.ok(p.shotReady>game.time);

  assert.ok(game.cast(p,'transform').ok);
  p.ki=24;
  assert.ok(game.cast(p,'makankosappo').ok);
  assert.equal(p.forma,'base');
  assert.equal(p.charge,null);
  assert.ok(p.makankosappoReady>game.time);
});
