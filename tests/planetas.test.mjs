import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, PLANETS, PLANETAS_DE_HUNT, PORTAIS, ZONES, MERCADORES, HOUSES, DECORACAO, zonasDe, lugar } from '../public/shared/index.mjs';
import { casaBloqueia, decoracaoBloqueia } from '../public/shared/nucleo/config.mjs';
import { podeAndar } from '../public/shared/mundo/passagem.mjs';
import { abrirHunts } from './_instancias.mjs';

// Regras que valem para todo planeta de hunt (Namekusei hoje; Planeta Vegeta em seguida): quando um
// planeta novo entrar, estes testes conferem a ficha dele sem precisar de teste novo.

test('cada área pertence a um planeta de hunt, com id único no jogo inteiro', () => {
  const ids = ZONES.map(z => z.id);
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos: ' + ids);
  for (const z of ZONES) {
    assert.ok(PLANETS[z.planet]?.hunts, z.id + ' aponta para um planeta de hunt');
    assert.ok(z.cor, z.id + ' tem cor');
    assert.ok(z.x >= 0 && z.y >= 0 && z.x + z.w <= PLANETS[z.planet].w + 1 && z.y + z.h <= PLANETS[z.planet].h + 1, z.id + ' cabe no planeta');
  }
});

test('ficha de cada planeta: Vila segura, hunts do próprio planeta com nível, chegada andável', () => {
  for (const mundo of PLANETAS_DE_HUNT) {
    const vila = lugar(mundo.vila);
    assert.equal(vila.planet, mundo.id); assert.equal(vila.segura, true, mundo.id + ': Vila segura');
    assert.deepEqual(zonasDe(mundo.id).map(z => z.id).sort(), [mundo.vila, ...mundo.hunts].sort(), mundo.id + ': áreas = Vila + hunts');
    for (const id of mundo.hunts) {
      const h = lugar(id);
      assert.equal(h.planet, mundo.id); assert.equal(h.segura, false); assert.ok(h.nivel, id + ' tem faixa de nível');
    }
    for (const z of zonasDe(mundo.id)) assert.ok(podeAndar(mundo.id, z.chegada.x, z.chegada.y, z.id), z.id + ': chegada em chão andável');
  }
});

test('portais: Terra e cada Vila oferecem todos os planetas; cada Vila também leva às hunts; cada hunt tem saída', () => {
  const terra = PORTAIS.filter(o => o.planet === 'terra');
  assert.deepEqual(terra.flatMap(o => o.destinos).sort(), [...PLANETAS_DE_HUNT.map(p => p.vila), 'sala-treino'].sort());
  for (const mundo of PLANETAS_DE_HUNT) {
    const portalInterplanetario = PORTAIS.find(o => o.planet === mundo.id && o.area === mundo.vila && o.id === mundo.vila + '-terra');
    assert.ok(portalInterplanetario, mundo.id + ': portal interplanetário da Vila');
    assert.deepEqual([...portalInterplanetario.destinos].sort(), ['terra', ...PLANETAS_DE_HUNT.filter(p => p.id !== mundo.id).map(p => p.vila)].sort(), mundo.id + ': opções de planeta');
    const daVila = PORTAIS.filter(o => o.planet === mundo.id && o.area === mundo.vila && o !== portalInterplanetario).flatMap(o => o.destinos);
    assert.deepEqual(daVila.sort(), [...mundo.hunts, 'sala-treino'].sort(), mundo.id + ': portais da Vila para hunts e treino');
    for (const id of mundo.hunts) {
      const saida = PORTAIS.filter(o => o.planet === mundo.id && o.area === id);
      assert.equal(saida.length, 1, id + ': uma saída');
      assert.deepEqual([...saida[0].destinos].sort(), [mundo.vila, ...mundo.hunts.filter(h => h !== id)].sort());
    }
  }
  for (const o of PORTAIS) {
    for (const d of o.destinos) assert.ok(lugar(d), o.id + ' → ' + d + ' existe');
    if (o.area) assert.ok(podeAndar(o.planet, o.x, o.y, o.area), o.id + ' fica em chão andável da área');
  }
});

test('mercador só atende quem está no mesmo planeta e na mesma área', () => {
  const game = new Game({ now: 1000, populate: false, random: () => 0.99 }), p = game.addPlayer('a');
  const m = MERCADORES[0];
  game.levar(p, lugar(m.area)); p.x = m.x; p.y = m.y + 40;
  assert.equal(game.buy(p, 'food').ok, true, 'perto do mercador, na Vila');
  p.planet = 'terra'; p.area = null;
  assert.equal(game.buy(p, 'food').ok, false, 'mesmas coordenadas em outro planeta');
});

test('mobs nascem no planeta da área deles', () => {
  const game = abrirHunts(new Game({ now: 1000, random: () => 0.5 }));
  assert.ok(game.mobs.size > 0);
  for (const m of game.mobs.values()) assert.equal(m.planet, lugar(m.area).planet, m.type + ' em ' + m.area);
});

test('casas e árvores só bloqueiam no planeta delas', () => {
  const casa = HOUSES[0], arvore = DECORACAO.find(d => d.raio);
  assert.equal(casaBloqueia(casa.planet, casa.x, casa.pegada.centro), true);
  assert.equal(casaBloqueia('outro', casa.x, casa.pegada.centro), false);
  assert.equal(decoracaoBloqueia(arvore.planet, arvore.x, arvore.y), true);
  assert.equal(decoracaoBloqueia('outro', arvore.x, arvore.y), false);
});

test('árvores e cristais da Floresta Seca bloqueiam pela base na máscara do Planeta Vegeta', async () => {
  const { VEGETA_OBJETOS } = await import('../public/art/cenario/vegeta-objetos.mjs');
  for (const objeto of VEGETA_OBJETOS) {
    const x = objeto.x * PLANETS.vegeta.escala, y = objeto.y * PLANETS.vegeta.escala;
    assert.equal(podeAndar('vegeta', x, y, 'vegeta-floresta'), false, objeto.id + ': a base está marcada como obstáculo');
  }
});

test('Planeta Vegeta: caça automática roda cada uma das 5 hunts no nível recomendado sem travar', async () => {
  const { statsFor } = await import('../public/shared/nucleo/characters.mjs');
  for (const area of PLANETS.vegeta.hunts) {
    const game = new Game({ now: 1000, random: () => 0.5 }), p = game.addPlayer('a'), nivel = lugar(area).nivel[0];
    p.level = nivel; p.stats = statsFor(nivel); p.hp = p.stats.hp; p.ki = p.stats.ki;
    game.levar(p, lugar(area)); game.action(p.id, { type: 'hunt' });
    const mobs = [...game.mobs.values()].filter(m => m.area === area);
    assert.ok(mobs.length >= 10, area + ': mobs suficientes (' + mobs.length + ')');
    // Morrer desliga a caça; o jogador religa ao voltar (aqui, logo que renasce).
    for (let i = 0; i < 120 / 0.05; i++) { game.tick(0.05); if (p.hp > 0 && !p.autoHunt) game.action(p.id, { type: 'hunt' }); }
    // Planícies e Cânions são de propósito duros no nível mínimo (Pedro, 05/11): 3 abates em 2 min já é caça viva.
    // Desde 30/12/2026 o Goku é o tanque e bate menos; desde 01/01/2027 (dano 0,42, decidido também na hunt), na Grande Cratera sem
    // equipamento é 1.
    assert.ok(p.kills >= (area === 'vegeta-cratera' ? 1 : 3), area + ': só ' + p.kills + ' abates em 2 min');
    assert.equal(p.planet, 'vegeta'); assert.equal(p.area, area, area + ': saiu da hunt');
  }
});

test('Namekusei: caça automática nas três hunts originais sem ficar presa em água ou obstáculos', async () => {
  const { statsFor } = await import('../public/shared/nucleo/characters.mjs');
  for (const area of ['inicial','media','dificil']) {
    const game = new Game({ now: 1000, random: () => 0.5 }), p = game.addPlayer('a'), nivel = lugar(area).nivel[0];
    p.level = nivel; p.stats = statsFor(nivel); p.hp = p.stats.hp; p.ki = p.stats.ki;
    game.levar(p, lugar(area)); game.action(p.id, { type: 'hunt' });
    for (let i = 0; i < 60 / 0.05; i++) game.tick(0.05);
    // 4: no Planalto (380–470 desde 18/12/2026) o ritmo é o das hunts vizinhas, ~4 por minuto no nível de entrada.
    // Desde 30/12/2026 o Goku é o tanque e bate menos (decidido, mesmo no começo do jogo); desde 01/01/2027, com dano 0,42, são 2, e 1 no Planalto,
    // sem equipamento.
    assert.ok(p.kills >= (area === 'dificil' ? 1 : 2), area + ': só ' + p.kills + ' abates em 60 s');
    assert.ok(p.hp > 0, area + ': permaneceu vivo');
    assert.equal(p.area, area); assert.equal(p.autoHunt, true);
  }
});

test('Planícies Vermelhas: Tsufurujin Guerreiro < General < Hatchiyack, os três socam e disparam ki', async () => {
  const { SOCA_E_ATIRA } = await import('../public/shared/nucleo/game.mjs');
  const game = abrirHunts(new Game({ now: 1000, random: () => 0.5 }));
  const mobs = [...game.mobs.values()].filter(m => m.area === 'vegeta-planicies');
  const n = t => mobs.filter(m => m.type === t).length;
  assert.deepEqual([n('tsufuruGuerreiro'), n('tsufuruGeneral'), n('hatchiyack')], [8, 5, 3]);
  const [g, m, h] = ['tsufuruGuerreiro', 'tsufuruGeneral', 'hatchiyack'].map(t => mobs.find(x => x.type === t));
  assert.ok(g.maxHp < m.maxHp && m.maxHp < h.maxHp && g.attack < m.attack && m.attack < h.attack && g.xp < m.xp && m.xp < h.xp);
  assert.deepEqual([g.name, m.name, h.name], ['Tsufurujin Guerreiro', 'Tsufurujin General', 'Hatchiyack']);
  for (const t of ['tsufuruGuerreiro', 'tsufuruGeneral', 'hatchiyack']) assert.ok(SOCA_E_ATIRA.has(t));
});

test('Cânions: Dodoria < Zarbon, 10 na hunt (6 / 4); Floresta Seca: Nappa < Raditz < Bardock, 16 (8 / 5 / 3)', async () => {
  const { SOCA_E_ATIRA } = await import('../public/shared/nucleo/game.mjs');
  const game = abrirHunts(new Game({ now: 1000, random: () => 0.5 }));
  const em = area => [...game.mobs.values()].filter(m => m.area === area);
  const n = (area, t) => em(area).filter(m => m.type === t).length;
  assert.deepEqual([n('vegeta-canions', 'dodoria'), n('vegeta-canions', 'zarbon')], [6, 4]);
  assert.deepEqual([n('vegeta-floresta', 'nappa'), n('vegeta-floresta', 'raditz'), n('vegeta-floresta', 'bardock')], [8, 5, 3]);
  const [d, z] = ['dodoria', 'zarbon'].map(t => em('vegeta-canions').find(x => x.type === t));
  assert.deepEqual([d.name, z.name], ['Dodoria', 'Zarbon']);
  assert.ok(d.maxHp < z.maxHp && d.attack < z.attack && d.xp < z.xp);
  const [a, b, c] = ['nappa', 'raditz', 'bardock'].map(t => em('vegeta-floresta').find(x => x.type === t));
  assert.deepEqual([a.name, b.name, c.name], ['Nappa', 'Raditz', 'Bardock']);
  assert.ok(a.maxHp < b.maxHp && b.maxHp < c.maxHp && a.attack < b.attack && b.attack < c.attack);
  for (const t of ['dodoria', 'zarbon', 'nappa', 'raditz', 'bardock']) assert.ok(SOCA_E_ATIRA.has(t));
});

test('Campos de Lava: Oozaru < Oozaru Guerreiro; Oozaru Dourado é chefe raro de 6 a 12 h, em qualquer ponto da hunt', async () => {
  const { SOCA_E_ATIRA, CHEFES } = await import('../public/shared/nucleo/game.mjs');
  const { renasceEm, pontoNoCirculo } = await import('../public/shared/nucleo/enemies.mjs');
  const { podeAndar } = await import('../public/shared/mundo/passagem.mjs');
  const game = abrirHunts(new Game({ now: 1000, random: () => 0.5 }));
  const mobs = [...game.mobs.values()].filter(m => m.area === 'vegeta-lava');
  const n = t => mobs.filter(m => m.type === t).length;
  assert.ok(n('oozaru') > n('oozaruGuerreiro') && n('oozaruGuerreiro') > 0 && n('oozaruDourado') === 1 && n('oozaruSuper') === 0);
  const [o, g, s] = ['oozaru', 'oozaruGuerreiro', 'oozaruDourado'].map(t => mobs.find(x => x.type === t));
  assert.deepEqual([o.name, g.name, s.name], ['Oozaru', 'Oozaru Guerreiro', 'Oozaru Dourado BOSS']);
  assert.ok(o.maxHp < g.maxHp && g.maxHp * 4 < s.maxHp && o.attack < g.attack && g.attack < s.attack);
  for (const t of ['oozaru', 'oozaruGuerreiro']) assert.ok(SOCA_E_ATIRA.has(t));
  assert.ok(CHEFES.has('oozaruDourado'), 'Oozaru Dourado é classificado como chefe');
  // Chefe por tempo: começa morto e só aparece no sorteio da hora de caça (Raro, 1,5%).
  assert.ok(s.raro && s.hp === 0 && s.deadUntil === Infinity);
  assert.equal(renasceEm('oozaruDourado', () => 0), 6 * 3600); assert.equal(renasceEm('oozaruDourado', () => 1), 12 * 3600);
  // Nasce em pontos diferentes da hunt, sempre em chão andável dela.
  let semente = 12345; const sorte = () => (semente = (semente * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pontos = Array.from({ length: 8 }, () => pontoNoCirculo(sorte, 'vegeta-lava'));
  for (const pt of pontos) assert.ok(podeAndar('vegeta', pt.x, pt.y, 'vegeta-lava'));
  assert.ok(new Set(pontos.map(pt => Math.round(pt.x / 500) + ':' + Math.round(pt.y / 500))).size >= 3, 'pontos espalhados pela hunt');
});

test('Freeza BOSS: nasce em pé (Death Beam), entra na nave a 40% da vida e fica mais forte (Supernova)', async () => {
  const { CHEFES, FREEZA } = await import('../public/shared/nucleo/game.mjs');
  const { statsFor } = await import('../public/shared/nucleo/characters.mjs');
  const game = new Game({ now: 1000, populate: false, random: () => 0.5 }), p = game.addPlayer('a');
  const destino = lugar('vegeta-cratera');
  p.level = destino.nivel[1]; p.stats = statsFor(p.level); p.hp = p.stats.hp; game.levar(p, destino); p.x += 180; p.seguroAte = 0;
  const f = game.addMob('freezaBoss', p.x + 200, p.y, 'vegeta-cratera');
  assert.ok(CHEFES.has('freezaBoss'));
  for (let i = 0; i < 40; i++) game.tick(0.05);
  assert.equal(f.forma, 'pe'); const ataquePe = f.attack;
  // Em pé: o golpe é o Death Beam (raio rápido).
  let viuBeam = false; for (let i = 0; i < 80 && !viuBeam; i++) { game.tick(0.05); viuBeam = game.projectiles.some(s => s.kind === 'deathbeam'); }
  assert.ok(viuBeam, 'soltou Death Beam');
  // A 40% da vida: transição, depois nave com mais ataque e defesa.
  f.hp = Math.floor(f.maxHp * 0.39); f.telegraph = null; game.tick(0.05);
  assert.ok(f.transicao, 'começou a entrar na nave');
  assert.ok(game.events.some(e => e.type === 'freezaNave'));
  for (let i = 0; i < 30; i++) game.tick(0.05);
  assert.equal(f.forma, 'nave'); assert.ok(f.attack > ataquePe);
  // Na nave: o golpe é a Supernova, que acerta em área no ponto marcado.
  f.attackReady = 0; let nova = null; for (let i = 0; i < 40 && !nova; i++) { game.tick(0.05); if (f.telegraph?.kind === 'supernova') nova = f.telegraph; }
  assert.ok(nova && nova.radius === FREEZA.novaRaio, 'carregou a Supernova');
  const vida = p.hp; for (let i = 0; i < 60; i++) game.tick(0.05);
  assert.ok(game.events.some(e => e.type === 'supernova')); assert.ok(p.hp < vida, 'a Supernova acertou');
  // Morreu e renasceu: volta em pé.
  f.hp = 0; f.deadUntil = game.time; game.tick(0.05); assert.equal(f.forma, 'pe');
});

test('Grande Cratera: Rei Vegeta < Broly no lugar dos Porungas; o Freeza continua como chefe raro', async () => {
  const { SOCA_E_ATIRA } = await import('../public/shared/nucleo/game.mjs');
  const game = abrirHunts(new Game({ now: 1000, random: () => 0.5 }));
  const mobs = [...game.mobs.values()].filter(m => m.area === 'vegeta-cratera');
  const n = t => mobs.filter(m => m.type === t).length;
  assert.equal(n('porunga'), 0);
  assert.deepEqual([n('reiVegeta'), n('broly'), n('freezaBoss')], [6, 4, 1], '60% Rei Vegeta, 40% Broly');
  const [r, b] = ['reiVegeta', 'broly'].map(t => mobs.find(x => x.type === t));
  assert.deepEqual([r.name, b.name], ['Rei Vegeta', 'Broly']);
  assert.ok(r.maxHp < b.maxHp && r.attack < b.attack && r.xp < b.xp);
  assert.ok(SOCA_E_ATIRA.has('reiVegeta') && SOCA_E_ATIRA.has('broly'));
});

test('Supernova mira o personagem: a área acompanha o alvo até explodir nele', async () => {
  const { statsFor } = await import('../public/shared/nucleo/characters.mjs');
  const game = new Game({ now: 1000, populate: false, random: () => 0.5 }), p = game.addPlayer('a');
  p.level = 60; p.stats = statsFor(60); p.hp = p.stats.hp; game.levar(p, lugar('vegeta-cratera')); p.x += 180; p.seguroAte = 0;
  const f = game.addMob('freezaBoss', p.x + 200, p.y, 'vegeta-cratera');
  f.hp = Math.floor(f.maxHp * 0.3); for (let i = 0; i < 40; i++) game.tick(0.05);
  assert.equal(f.forma, 'nave');
  f.attackReady = 0; let nova = null; for (let i = 0; i < 40 && !nova; i++) { game.tick(0.05); if (f.telegraph?.kind === 'supernova') nova = f.telegraph; }
  assert.ok(nova, 'carregou a Supernova');
  // O jogador corre para longe durante a carga: a área vai junto e a bola explode onde ele está.
  p.x += 260; p.y += 120; const vida = p.hp;
  for (let i = 0; i < 4; i++) game.tick(0.05);
  assert.ok(Math.hypot(nova.x - p.x, nova.y - p.y) < 1, 'área seguiu o jogador');
  for (let i = 0; i < 60; i++) game.tick(0.05);
  const exp = game.events.find(e => e.type === 'supernova');
  assert.ok(exp && Math.hypot(exp.x - p.x, exp.y - p.y) < 1, 'explodiu em cima do jogador');
  assert.ok(p.hp < vida, 'acertou');
});

test('Oozaru Dourado: bola negra mira o personagem; de perto, pancada em área com os dois punhos', async () => {
  const { statsFor } = await import('../public/shared/nucleo/characters.mjs');
  const game = new Game({ now: 1000, populate: false, random: () => 0.5 }), p = game.addPlayer('a');
  const destino = lugar('vegeta-lava');
  p.level = destino.nivel[1]; p.stats = statsFor(p.level); p.hp = p.stats.hp; game.levar(p, destino); p.x += 180; p.seguroAte = 0;
  const o = game.addMob('oozaruDourado', p.x + 350, p.y, 'vegeta-lava'); o.attackReady = 0;
  let laser = null; for (let i = 0; i < 20 && !laser; i++) { game.tick(0.05); if (o.telegraph?.kind === 'bolaNegra') laser = o.telegraph; }
  assert.ok(laser, 'de longe: carrega a bola negra');
  p.y += 150; game.tick(0.05); assert.ok(Math.abs(laser.ty - p.y) < 1, 'a mira acompanha o personagem');
  const vida = p.hp; for (let i = 0; i < 30; i++) game.tick(0.05);
  assert.ok(game.events.some(e => e.type === 'bolaNegra') && p.hp < vida, 'a bola acertou');
  o.attackReady = 0; o.telegraph = null; p.x = o.x - 80; p.y = o.y;
  let pancada = null; for (let i = 0; i < 20 && !pancada; i++) { game.tick(0.05); if (o.telegraph?.kind === 'pancada') pancada = o.telegraph; }
  assert.ok(pancada, 'de perto: pancada');
  const v2 = p.hp; for (let i = 0; i < 30; i++) game.tick(0.05);
  assert.ok(game.events.some(e => e.type === 'pancada') && p.hp < v2, 'a pancada acertou');
});
