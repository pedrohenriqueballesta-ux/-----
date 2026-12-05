import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../public/shared/nucleo/game.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {iconeDaForma} from '../public/shared/tecnicas/formas.mjs';
import {barraPadrao,barraValida,acaoDaTecnica,tecnicaDisponivel,TECNICAS,MAGIAS_PERSONAGEM,tecnicasDoPerfil} from '../public/shared/tecnicas/barra-tecnicas.mjs';
import {xpForLevel,statsFor,aplicarGodmode} from '../public/shared/nucleo/characters.mjs';

test('barra antiga migra para oito teclas e preserva consumíveis configurados',()=>{
 const b=barraValida(null,{7:'seed30',8:'food'},15);
 assert.equal(b.length,8);assert.deepEqual(b.slice(0,6),['skill:heal','skill:kame','skill:ryuken','skill:barrier','form:auto','skill:genki']);
 assert.deepEqual(b.slice(6),['item:seed30','item:food']);
 assert.equal(acaoDaTecnica('form:kaioken').forma,'kaioken');
 assert.deepEqual(acaoDaTecnica('item:seed30'),{type:'seed',potency:30});
});

test('catálogo lista habilidades e todas as formas com desbloqueios corretos',()=>{
 // A Rajada de Ki saiu do catálogo no #122; o ramo que a devolve tem teste próprio.
 for(const id of ['skill:heal','skill:dash','skill:kame','skill:barrier','skill:genki','skill:ryuken','skill:superKamehameha','form:kaioken','form:ssj','form:ssj2','form:ssj3','form:ssj4','form:gogeta','form:vegito'])assert.ok(TECNICAS.some(t=>t.id===id));
 assert.equal(TECNICAS.find(t=>t.id==='form:ssj').nivel,100);
 assert.equal(TECNICAS.find(t=>t.id==='form:kaioken').nivel,50);
 assert.equal(TECNICAS.find(t=>t.id==='skill:ryuken').nivel,300);
 assert.equal(TECNICAS.find(t=>t.id==='skill:superKamehameha').nivel,500);
 assert.deepEqual(acaoDaTecnica('skill:superKamehameha'),{type:'skill',skill:'superKamehameha'});
});

// Desde as vocações Vegeta (#121) e Majin Boo (#134) a aba mostra as técnicas e formas de cada vocação.
test('aba Técnicas contém só magias e formas, cada uma com seu ícone disponível',()=>{
 const esperado={
  goku:['skill:heal','skill:kame','skill:barrier','skill:genki','skill:ryuken','skill:superKamehameha','form:kaioken','form:ssj','form:ssj2','form:ssj3','form:ssj4','form:gogeta','form:vegito'],
  vegeta:['skill:heal','skill:galick','skill:bigBangAttack','skill:finalFlash','form:ssj','form:majin','form:ssj4','form:ssjGod','form:ssjBlue','form:ultraEgo'],
  boo:['skill:heal','skill:chocolateBeam','skill:cloneSummoning','skill:supernova','skill:angryExplosion','form:evilBoo','form:superBoo','form:buutenks','form:buuhan','form:kidBoo']
 };
 const deOutraVocacao={goku:['skill:galick','skill:finalFlash','skill:chocolateBeam','form:majin','form:evilBoo'],vegeta:['skill:kame','skill:genki','form:kaioken','form:gogeta','skill:chocolateBeam'],boo:['skill:kame','skill:galick','form:ssj','form:kaioken']};
 for(const [vocacao,ids] of Object.entries(esperado)){
  const perfil=tecnicasDoPerfil(vocacao).map(t=>t.id);
  for(const id of ids)assert.ok(perfil.includes(id),vocacao+' tem '+id);
  for(const id of deOutraVocacao[vocacao])assert.ok(!perfil.includes(id),vocacao+' não mostra '+id);
  assert.ok(perfil.every(id=>id.startsWith('skill:')||id.startsWith('form:')),vocacao+': só magias e formas');
 }
 assert.ok(MAGIAS_PERSONAGEM.every(t=>Boolean(t.imagem||t.icone)));
 for(const t of MAGIAS_PERSONAGEM)if(t.imagem)assert.ok(existsSync(new URL('../public'+t.imagem,import.meta.url)),t.imagem);
});

test('servidor salva slots válidos e rejeita IDs desconhecidos ou repetidos',()=>{
 const g=new Game(),p=g.addPlayer('barra','Goku');
 const slots=['skill:kame','skill:heal','form:kaioken','item:ki','skill:barrier','skill:genki',null,null];
 assert.equal(g.action(p.id,{type:'configurarBarra',slots}).ok,true);
 assert.deepEqual(g.exportPlayer(p).barraTecnicas,slots);
 assert.deepEqual(g.addPlayer('copia','Goku',g.exportPlayer(p)).barraTecnicas,slots);
 assert.equal(g.action(p.id,{type:'configurarBarra',slots:[...slots.slice(0,7),'skill:kame']}).ok,false);
 assert.equal(g.action(p.id,{type:'configurarBarra',slots:[...slots.slice(0,7),'skill:inexistente']}).ok,false);
 assert.deepEqual(p.barraTecnicas,slots);
});

test('no nível 500 o SSJ4 troca o Kamehameha padrão; a forma base o restaura',()=>{
 const g=new Game(),p=g.addPlayer('super-padrao','Goku');
 p.level=499;p.stats=statsFor(499);p.xp=xpForLevel(499)-1;
 assert.equal(p.barraTecnicas[1],'skill:kame');
 g.awardXp(p,1);
 assert.equal(p.level,500);
 assert.equal(p.barraTecnicas[1],'skill:kame');
 assert.equal(tecnicaDisponivel('skill:superKamehameha',p),false);
 assert.equal(g.cast(p,'superKamehameha').ok,false);
 assert.equal(g.action(p.id,{type:'transform',forma:'ssj4'}).ok,true);
 assert.equal(p.barraTecnicas[1],'skill:superKamehameha');
 assert.equal(g.snapshot(p.id).self.barraTecnicas[1],'skill:superKamehameha');
 assert.equal(tecnicaDisponivel('skill:superKamehameha',p),true);
 assert.deepEqual(p.barraTecnicas.filter((_,i)=>i!==1),barraPadrao().filter((_,i)=>i!==1));
 assert.equal(g.addPlayer('super-reconexao','Goku',g.exportPlayer(p)).barraTecnicas[1],'skill:kame');
 assert.equal(g.action(p.id,{type:'transform',forma:'ssj4'}).ok,true);
 assert.equal(p.barraTecnicas[1],'skill:kame');
 assert.equal(g.action(p.id,{type:'transform',forma:'ssj4'}).ok,true);
 assert.equal(p.barraTecnicas[1],'skill:superKamehameha');
 const manual=[...p.barraTecnicas];manual[1]='skill:kame';
 assert.equal(g.action(p.id,{type:'configurarBarra',slots:manual}).ok,true);
 assert.equal(g.action(p.id,{type:'transform',forma:'ssj4'}).ok,true);
 assert.equal(g.action(p.id,{type:'transform',forma:'ssj4'}).ok,true);
 assert.equal(p.barraTecnicas[1],'skill:kame');
 assert.equal(g.addPlayer('super-manual','Goku',g.exportPlayer(p)).barraTecnicas[1],'skill:kame');
});

test('outros slots personalizados não impedem a troca; alteração manual do slot do Kamehameha é preservada',()=>{
 const g=new Game(),p=g.addPlayer('super-custom','Goku');
 assert.equal(g.action(p.id,{type:'configurarBarra',slots:[...p.barraTecnicas]}).ok,true);
 p.level=499;p.stats=statsFor(499);p.xp=xpForLevel(499)-1;g.awardXp(p,1);
 assert.equal(p.barraTecnicas[1],'skill:kame');
 assert.equal(g.action(p.id,{type:'transform',forma:'ssj4'}).ok,true);
 assert.equal(p.barraTecnicas[1],'skill:superKamehameha');
 const legado=g.addPlayer('super-legado','Goku',{level:500,barraTecnicas:barraPadrao()});
 assert.equal(legado.barraTecnicas[1],'skill:kame');
 assert.equal(g.action(legado.id,{type:'transform',forma:'ssj4'}).ok,true);
 assert.equal(legado.barraTecnicas[1],'skill:superKamehameha');
 const alterada=[...barraPadrao()];[alterada[0],alterada[1]]=[alterada[1],alterada[0]];
 const legadoCustom=g.addPlayer('super-legado-custom','Goku',{level:500,barraTecnicas:alterada});
 assert.equal(g.action(legadoCustom.id,{type:'transform',forma:'ssj4'}).ok,true);
 assert.deepEqual(legadoCustom.barraTecnicas,alterada);
});

test('God Mode no nível 500 só mostra Super Kamehameha enquanto SSJ4 está ativo',()=>{
 const g=new Game(),p=g.addPlayer('super-godmode','Goku');
 aplicarGodmode(p,true,{level:500});
 assert.equal(p.barraTecnicas[1],'skill:kame');
 assert.equal(g.action(p.id,{type:'transform',forma:'ssj4'}).ok,true);
 assert.equal(p.barraTecnicas[1],'skill:superKamehameha');
 assert.equal(g.action(p.id,{type:'transform',forma:'ssj4'}).ok,true);
 assert.equal(p.barraTecnicas[1],'skill:kame');
 aplicarGodmode(p,false);
 assert.equal(p.barraTecnicas[1],'skill:kame');
});

test('nível 100 pode selecionar Kaioken; nível baixo não pode ativar Super Saiyajin',()=>{
 const g=new Game(),p=g.addPlayer('formas-barra','Goku');p.level=100;
 assert.equal(g.action(p.id,{type:'transform',forma:'kaioken'}).ok,true);assert.equal(p.forma,'kaioken');
 assert.equal(g.action(p.id,{type:'transform',forma:'ssj'}).ok,true);assert.equal(p.forma,'ssj');
 assert.equal(g.action(p.id,{type:'transform',forma:'kaioken'}).ok,true);assert.equal(p.forma,'kaioken');
 assert.equal(g.action(p.id,{type:'transform',forma:'kaioken'}).ok,true);assert.equal(p.forma,'base');
 p.level=50;assert.equal(g.action(p.id,{type:'transform',forma:'ssj'}).ok,false);assert.equal(p.forma,'base');
});

test('restaurar a barra monta o padrão da vocação, persiste e reativa a troca automática do Kamehameha', () => {
 const game = new Game({ populate: false });
 const goku = game.addPlayer('goku-reset', 'Goku', { level: 500, seedSelected: 30, hotkeysConsumiveis: { 7: 'food' } });
 const vegeta = game.addPlayer('vegeta-reset', 'Vegeta', { vocacao: 'vegeta', level: 500 });
 const casos = [
  [goku, ['skill:heal','skill:superKamehameha','skill:ryuken','skill:barrier','form:auto','skill:genki','item:seed30','item:ki']],
  [vegeta, ['skill:heal','skill:galick','skill:bigBangAttack',null,'form:auto','skill:finalFlash','item:food','item:ki']]
 ];
 assert.ok(game.action(goku.id, { type: 'transform', forma: 'ssj4' }).ok);
 for (const [player, esperado] of casos) {
  assert.ok(game.action(player.id, { type: 'configurarBarra', slots: ['skill:heal','item:food',null,null,null,null,null,null] }).ok);
  assert.equal(player.barraPersonalizada, true);
  assert.ok(game.action(player.id, { type: 'restaurarBarraPadrao' }).ok);
  assert.deepEqual(game.snapshot(player.id).self.barraTecnicas, esperado);
  const salvo = game.exportPlayer(player);
  assert.equal(salvo.barraPersonalizada, false);
  assert.equal(salvo.barraKameManual, false);
  const reconectado = game.addPlayer(player.id + '-reconectado', player.name, salvo);
  assert.deepEqual(reconectado.barraTecnicas, esperado.map(id => id === 'skill:superKamehameha' ? 'skill:kame' : id));
 }
 assert.equal(goku.hotkeysConsumiveis[7], 'food');
 assert.ok(game.action(goku.id, { type: 'transform', forma: 'ssj4' }).ok);
 assert.equal(goku.barraTecnicas[1], 'skill:kame');
});

test('restauração de save migra a ordem antiga padrão de Goku e preserva a antiga personalizada', () => {
 const game = new Game({ populate: false });
 const anterior = ['skill:heal','skill:kame','form:auto','skill:barrier','skill:genki','item:seed15','item:ki','skill:ryuken'];
 const padrao = game.addPlayer('antigo-goku', 'Goku', { barraTecnicas: anterior });
 const personalizado = game.addPlayer('goku-personalizado', 'Goku', { barraTecnicas: anterior, barraPersonalizada: true });
 assert.deepEqual(padrao.barraTecnicas, barraPadrao());
 assert.deepEqual(personalizado.barraTecnicas, anterior);
});


test('preset do Piccolo tem dois slots de cura e substitui Mystic Attack somente na barra padrão no nível 400', () => {
 const game=new Game({populate:false});
 const p=game.addPlayer('piccolo-padrao','Piccolo',{vocacao:'piccolo',level:399});
 assert.deepEqual(p.barraTecnicas.slice(0,6),[
  'skill:heal','skill:makankosappo','skill:mysticAttack','skill:hellzoneGrenade','form:auto','skill:regeneracaoNamekuseijin'
 ]);
 game.awardXp(p,xpForLevel(399));
 assert.equal(p.level,400);
 assert.equal(p.barraTecnicas[2],'skill:lightGrenade');
 assert.ok(tecnicasDoPerfil('piccolo').some(t=>t.id==='skill:mysticAttack'));

 const custom=game.addPlayer('piccolo-custom','Piccolo',{vocacao:'piccolo',level:399});
 const slots=['skill:lightGrenade','skill:makankosappo',null,'skill:hellzoneGrenade','form:auto',
  'skill:regeneracaoNamekuseijin','skill:mysticAttack','item:ki'];
 assert.ok(game.action(custom.id,{type:'configurarBarra',slots}).ok);
 game.awardXp(custom,xpForLevel(399));
 assert.equal(custom.level,400);
 assert.deepEqual(custom.barraTecnicas,slots);
 const voltou=game.addPlayer('piccolo-reconectado','Piccolo',game.exportPlayer(custom));
 assert.deepEqual(voltou.barraTecnicas,slots);
 assert.ok(game.action(voltou.id,{type:'restaurarBarraPadrao'}).ok);
 assert.deepEqual(voltou.barraTecnicas,p.barraTecnicas);
});

test('preset anterior do Piccolo é atualizado ao reconectar, com os consumíveis preservados',()=>{
 const game=new Game({populate:false});
 const anterior=['skill:heal','skill:makankosappo','skill:mysticAttack','skill:hellzoneGrenade',
  'skill:regeneracaoNamekuseijin','skill:lightGrenade','item:food','item:ki'];
 const dados={vocacao:'piccolo',level:500,barraTecnicas:anterior,hotkeysConsumiveis:{7:'food',8:'ki'}};
 const p=game.addPlayer('piccolo-antigo','Piccolo',dados);
 const custom=game.addPlayer('piccolo-antigo-editado','Piccolo',{...dados,barraPersonalizada:true});
 assert.deepEqual(p.barraTecnicas,['skill:heal','skill:makankosappo','skill:lightGrenade','skill:hellzoneGrenade','form:auto',
  'skill:regeneracaoNamekuseijin','item:food','item:ki']);
 assert.deepEqual(custom.barraTecnicas,anterior);
 aplicarGodmode(p,true,{level:399});
 assert.equal(p.barraTecnicas[2],'skill:mysticAttack');
 aplicarGodmode(p,false);
 assert.equal(p.barraTecnicas[2],'skill:lightGrenade');
});

test('ícones do slot automático do Piccolo correspondem à forma liberada e são PNGs quadrados',()=>{
 const formas=[
  [100,'fusaoNail','fusao-nail'],
  [300,'fusaoKami','fusao-kami'],
  [500,'potencialDespertado','potencial-despertado'],
  [900,'orangePiccolo','orange-piccolo']
 ];
 assert.equal(tecnicaDisponivel('form:auto',{vocacao:'piccolo',level:99,forma:'base'}),false);
 for(const [level,forma,arquivo] of formas){
  const p={vocacao:'piccolo',level,forma:'base'};
  assert.equal(tecnicaDisponivel('form:auto',p),true);
  assert.deepEqual(acaoDaTecnica('form:auto',p),{type:'transform',forma});
  const caminho='/assets/skills/transformacoes/piccolo/'+arquivo+'.png';
  assert.equal(iconeDaForma(forma,p.vocacao),caminho);
  const png=readFileSync(new URL('../public'+caminho,import.meta.url));
  assert.equal(png.toString('ascii',1,4),'PNG');
  assert.equal(png.readUInt32BE(16),1024);
  assert.equal(png.readUInt32BE(20),1024);
 }
});
