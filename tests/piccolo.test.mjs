import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { nivelDaTecnica, tecnicaPorId, tecnicasDoPerfil } from '../public/shared/tecnicas/barra-tecnicas.mjs';
import { formasDaVocacao } from '../public/shared/tecnicas/formas.mjs';
import { DIRECTIONS } from '../public/render/mapa/camera.mjs';
import { SHEET_VIEWS } from '../public/art/sheet-views.mjs';
import { FOLHAS_PICCOLO } from '../public/art/personagens/piccolo/folhas.mjs';

test('Piccolo Base tem ataques comuns no nível 1, sem golpes de outras vocações ou formas', () => {
  const game = new Game({ now: 1000, populate: false });
  const p = game.addPlayer('p', 'Piccolo', { vocacao: 'piccolo' });
  assert.equal(p.character, 'Piccolo');
  assert.equal(p.level, 1);
  assert.equal(p.forma, 'base');
  assert.deepEqual(tecnicasDoPerfil(p.vocacao).filter(t=>!t.planejada).map(t=>t.id), ['skill:ki','skill:makankosappo','skill:mysticAttack','skill:regeneracaoNamekuseijin','skill:hellzoneGrenade','skill:lightGrenade','skill:heal']);
  assert.equal(nivelDaTecnica(tecnicaPorId('skill:ki'),p.vocacao),1);
  assert.deepEqual(formasDaVocacao(p.vocacao), []);
  assert.ok(!p.barraTecnicas.some(id => id?.startsWith('form:')));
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
  const kiAntes = p.ki;
  assert.ok(game.cast(p, 'ki').ok);
  assert.equal(p.ki, kiAntes - CONFIG.skillCosts.ki);
  assert.equal(game.projectiles.length, 0);
  assert.equal(game.cast(p, 'ki').ok, false);
  game.time += .18;
  game.updatePlayer(p, 0);
  assert.equal(game.projectiles.length, 1);
  assert.deepEqual(game.projectiles[0].emissorPiccolo, { x:p.x, y:p.y });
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
  const p = game.addPlayer('p', 'Piccolo', { vocacao:'piccolo' });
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
  const { drawPiccolo, palmaRajadaPiccolo } = await import('../public/art/personagens/piccolo/piccolo.mjs');
  const imagem = new Image();
  const pos = { x:100, y:200 };
  const desenhos = [];
  const ctx = { save(){}, restore(){}, translate(){}, scale(x,y){ assert.equal(y,1);assert.equal(x,-1); }, drawImage(...args){desenhos.push(args);} };
  assert.equal(Object.keys(FOLHAS_PICCOLO).length, 9);
  for (const folha of Object.values(FOLHAS_PICCOLO)) {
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
});
