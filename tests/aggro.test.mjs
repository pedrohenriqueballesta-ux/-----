import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, lugar } from '../public/shared/index.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { mobStats } from '../public/shared/nucleo/enemies.mjs';

// Mundo vazio numa hunt larga do Vegeta, com um mob e jogadores colocados à mão.
function cena({ tipo = 'oozaru', area = 'vegeta-lava', jogadores = 1 } = {}) {
  const game = new Game({ now: 1000, populate: false, random: () => 0.5 });
  const ps = Array.from({ length: jogadores }, (_, i) => {
    const p = game.addPlayer('p' + i); p.level = 60; p.stats = statsFor(60); p.hp = p.stats.hp;
    game.levar(p, lugar(area)); p.seguroAte = 0; return p;
  });
  const c = lugar(area).chegada, m = game.addMob(tipo, c.x + 600, c.y, area);
  m.attackReady = Infinity; // só movimento e escolha de alvo, sem dano no meio
  return { game, ps, m };
}
const passar = (game, s) => { for (let t = 0; t < s; t += 0.05) game.tick(0.05); };
const colocar = (p, m, dx, dy = 0) => { p.x = m.x + dx; p.y = m.y + dy; p.input = { x: 0, y: 0 }; };

test('aggro por proximidade: mob agressivo nota o jogador a ~420 (antes só a 300) e vai até ele', () => {
  const { game, ps: [p], m } = cena();
  colocar(p, m, -420);
  passar(game, 0.1); assert.equal(m.alvoId, p.id);
  const antes = Math.hypot(p.x - m.x, p.y - m.y); passar(game, 2);
  assert.ok(Math.hypot(p.x - m.x, p.y - m.y) < antes - 100, 'perseguiu');
});

test('fora do raio de aggro o mob fica parado em casa', () => {
  const { game, ps: [p], m } = cena();
  colocar(p, m, -(m.aggro + 80)); passar(game, 2);
  assert.equal(m.alvoId ?? null, null); assert.ok(Math.hypot(m.x - m.homeX, m.y - m.homeY) < 12);
});

test('aggro por ataque: mob atingido de longe reage, e mob neutro só reage quando provocado', () => {
  const { game, ps: [p], m } = cena();
  m.agressivo = false; colocar(p, m, -700);
  passar(game, 1); assert.equal(m.alvoId ?? null, null, 'neutro ignora quem passa');
  colocar(p, m, -200); passar(game, 1); assert.equal(m.alvoId ?? null, null, 'nem de perto');
  game.hit(p, m, 50); passar(game, 0.1);
  assert.equal(m.alvoId, p.id, 'provocado, persegue');
});

test('limite de perseguição: passa do limite, larga o alvo, volta para casa e recupera a vida', () => {
  const { game, ps: [p], m } = cena();
  colocar(p, m, -100); game.hit(p, m, 400); const ferido = m.hp;
  m.x = m.homeX - m.perseguicao - 10; colocar(p, m, -100);
  passar(game, 0.1); assert.equal(m.voltando, true); assert.equal(m.alvoId, null);
  passar(game, 20);
  assert.ok(Math.hypot(m.x - m.homeX, m.y - m.homeY) < 40, 'voltou'); assert.equal(m.voltando, false);
  assert.ok(m.hp > ferido && m.hp === m.maxHp, 'curado ao chegar');
});

test('perda de aggro: jogador morto, desconectado ou em área protegida deixa de ser alvo', () => {
  for (const sumir of [p => { p.hp = 0; }, p => { p.connected = false; }, (p, game) => { p.seguroAte = game.time + 10; }]) {
    const { game, ps: [p], m } = cena();
    colocar(p, m, -200); passar(game, 0.1); assert.equal(m.alvoId, p.id);
    sumir(p, game); passar(game, 0.1);
    assert.ok(!m.ameaca?.has(p.id), 'esqueceu');
  }
});

test('vários jogadores: persegue quem causou mais ameaça e não troca de alvo à toa', () => {
  const { game, ps: [a, b], m } = cena({ jogadores: 2 });
  colocar(a, m, -150); colocar(b, m, 150);
  game.hit(a, m, 100); passar(game, 0.1); assert.equal(m.alvoId, a.id);
  game.hit(b, m, 110); passar(game, 0.1); assert.equal(m.alvoId, a.id, '10% a mais não basta (folga de 20%)');
  game.hit(b, m, 100); passar(game, 0.1); assert.equal(m.alvoId, b.id, 'bem mais ameaça troca o alvo');
});

test('configurável por mob, com padrões: mob grande enxerga mais longe; chefe persegue menos longe', () => {
  const comum = mobStats('tsufuruGuerreiro', 'vegeta-planicies'), oozaru = mobStats('oozaru', 'vegeta-lava'), chefe = mobStats('oozaruSuper', 'vegeta-lava');
  assert.equal(comum.agressivo, true);
  assert.ok(oozaru.aggro > comum.aggro && chefe.aggro > oozaru.aggro);
  assert.ok(chefe.perseguicao < comum.perseguicao);
});

test('caça automática segue funcionando com o aggro (abate mobs e não fica presa)', () => {
  const game = new Game({ now: 1000, random: () => 0.5 }), p = game.addPlayer('a');
  p.level = 70; p.stats = statsFor(70); p.hp = p.stats.hp; game.levar(p, lugar('vegeta-planicies')); game.action(p.id, { type: 'hunt' });
  for (let i = 0; i < 120 / 0.05; i++) { game.tick(0.05); if (p.hp > 0 && !p.autoHunt) game.action(p.id, { type: 'hunt' }); }
  assert.ok(p.kills >= 3, 'abates: ' + p.kills); assert.equal(p.area, 'vegeta-planicies');
});

test('V5 marca apenas o mob atingido por quem está jogando', () => {
  const { game, ps:[p,q], m } = cena({ jogadores:2 });
  colocar(p,m,-100); colocar(q,m,100);
  const outro = game.addMob('oozaru', m.x + 80, m.y, m.area);
  const estado = jogador => game.snapshot(jogador.id).self;
  p.targetId = m.id;
  assert.equal(estado(p).alvoAtacadoId,null);
  game.somarAmeaca(m,p,20);
  game.somarAmeaca(outro,p,20);
  assert.equal(game.alvoDoMob(m),p);
  assert.equal(game.alvoDoMob(outro),p);
  assert.equal('sobAggro' in estado(p), false);
  assert.equal('sobAggro' in estado(q), false);
  assert.equal(estado(p).alvoAtacadoId,null);

  assert.ok(game.hit(p,m,10,{soco:true}));
  assert.ok(game.hit(p,outro,10));
  assert.equal(estado(p).alvoAtacadoId,m.id);
  assert.equal(estado(q).alvoAtacadoId,null);
  assert.ok(game.snapshot(p.id).mobs.every(mob => !('aggroLocal' in mob)));
  p.targetId = outro.id;
  assert.equal(estado(p).alvoAtacadoId,null);
  assert.ok(game.hit(p,outro,10));
  assert.equal(estado(p).alvoAtacadoId,outro.id);
  outro.hp = 0;
  assert.equal(estado(p).alvoAtacadoId,null);
});

test('atlas V5 tem âncora fixa e completa o loop de 16 quadros em 800 ms', async () => {
  const { readFileSync } = await import('node:fs');
  const { INDICADOR_AGGRO: vfx, LARGURA_INDICADOR_AGGRO, quadroIndicadorAggro } = await import('../public/render/vfx/indicador-aggro.mjs');
  const png = readFileSync(new URL('../public' + vfx.caminho, import.meta.url));
  assert.equal(png.readUInt32BE(16),1256);
  assert.equal(png.readUInt32BE(20),1256);
  assert.equal(png[25],6);
  assert.equal(LARGURA_INDICADOR_AGGRO,86);
  assert.deepEqual([vfx.ancoraX,vfx.ancoraY],[157,192]);
  assert.deepEqual([0,.05,.75,.799,.8,.85,1.6].map(quadroIndicadorAggro),[0,1,15,15,0,1,0]);
});

test('marca do voador usa a mesma âncora da sprite durante o deslocamento', async t => {
  const imagem = globalThis.Image;
  t.after(() => { if (imagem) globalThis.Image = imagem; else delete globalThis.Image; });
  globalThis.Image = class { complete = true; naturalWidth = 1256; };
  const { drawVoador } = await import('../public/art/voadores.mjs');
  const desenhar = (x, y, tempo) => {
    const chamadas = [];
    const ctx = {
      save(){}, restore(){}, scale(){},
      translate(x,y){ chamadas.push(['sprite', x, y + 6]); },
      drawImage(){}
    };
    assert.ok(drawVoador(ctx,'inseto',x,y,tempo,{x:1,y:0},0,.2,
      pes => chamadas.push(['marca', pes.x, pes.y])));
    assert.deepEqual(chamadas[0].slice(1),chamadas[1].slice(1));
    return chamadas[0].slice(1);
  };
  assert.notDeepEqual(desenhar(100,150,1),desenhar(140,173,1.15));
});
