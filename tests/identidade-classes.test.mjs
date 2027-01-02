import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { curaPorNivel } from '../public/shared/tecnicas/cura.mjs';
import { DUELO } from '../public/shared/sistemas/duelo.mjs';
import { bonusSuperacao, enfraquecer, PERFIS_CLASSES } from '../public/shared/sistemas/identidade-classes.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { mobStats } from '../public/shared/nucleo/enemies.mjs';
import { atributosDeReferencia } from '../public/shared/sistemas/vocacoes.mjs';

function duelo(vocA, vocB, perfil) {
  const g = new Game({ populate: false, beneficiosDeTeste: true }); g.random = g.randomCombat = () => .5;
  g.perfilClasses = PERFIS_CLASSES[perfil ?? 'normal'];
  const novo = (id, vocacao) => { const p = g.addPlayer(id, id, { level: 400, vocacao, character: vocacao }); p.connected = true; return p; };
  const a = novo('aa', vocA), b = novo('bb', vocB); g.tick(.05);
  assert.ok(g.action('aa', { type: 'desafiarDuelo', nome: 'bb' }).ok); assert.ok(g.action('bb', { type: 'responderDuelo', de: 'aa', aceitar: true }).ok);
  for (let t = 0; t < DUELO.contagem + .1; t += .05) g.tick(.05);
  return { g, a, b };
}
const golpe = (g, a, b) => { b.stats = { ...b.stats, hp: 1e9 }; b.hp = 1e9; assert.ok(g.hit(a, b, 1e6)); return 1e9 - b.hp; };
const perto = (x, y, texto) => assert.ok(Math.abs(x / y - 1) < .003, texto + ': ' + x + ' / ' + y);

test('o jogo começa na versão equipe (30/12/2026); a normal não muda nada', () => {
  assert.equal(new Game({ populate: false }).perfilClasses, PERFIS_CLASSES.equipe);
  assert.equal(Object.keys(PERFIS_CLASSES.normal).length, 0);
});

test('Superação: o dano do Goku sobe com a vida perdida e não vale nas fusões', () => {
  const base = (() => { const { g, a, b } = duelo('goku', 'vegeta'); return golpe(g, a, b); })();
  const { g, a, b } = duelo('goku', 'vegeta', 'superacao'), { dano, superacao } = PERFIS_CLASSES.superacao.goku;
  perto(golpe(g, a, b) / base, dano, 'vida cheia');
  a.hp = a.stats.hp * superacao.piso; perto(golpe(g, a, b) / base, dano * (1 + superacao.maximo), 'no piso');
  a.hp = 1; perto(golpe(g, a, b) / base, dano * (1 + superacao.maximo), 'não passa do máximo');
  a.forma = 'gogeta'; assert.equal(bonusSuperacao(g.perfilClasses, a), 0); perto(golpe(g, a, b), base, 'fusão intacta');
});

test('Boo muralha toma menos dano; Boo controlador enfraquece quem acerta, por tempo', () => {
  const base = (() => { const { g, a, b } = duelo('vegeta', 'boo'); return golpe(g, a, b); })();
  const m = duelo('vegeta', 'boo', 'superacao'); perto(golpe(m.g, m.a, m.b) / base, 1 - PERFIS_CLASSES.superacao.boo.resiste, 'muralha');
  const { g, a, b } = duelo('vegeta', 'boo', 'controlador'), e = PERFIS_CLASSES.controlador.boo.enfraquece;
  perto(golpe(g, a, b), base, 'antes de apanhar'); golpe(g, b, a); perto(golpe(g, a, b), base, 'golpe comum não enfraquece');
  enfraquecer(g.perfilClasses, b, a, g.time, 'chocolate'); assert.equal(g.snapshot('aa').players.find(p => p.id === 'aa').enfraquecidoAte, g.time + e.chocolate);
  enfraquecer(g.perfilClasses, b, a, g.time, 'nova'); assert.equal(a.enfraquecido.ate, g.time + e.chocolate, 'não encurta nem acumula');
  perto(golpe(g, a, b) / base, 1 - e.fracao, 'enfraquecido'); g.time += e.chocolate + .1; perto(golpe(g, a, b), base, 'passou');
});

test('o dano não cresce com o tempo de luta (decidido em 30/12/2026)', () => {
  const { g, a, b } = duelo('vegeta', 'goku', 'equipe'), antes = golpe(g, a, b); g.time += 300; perto(golpe(g, a, b), antes, 'depois de 5 minutos');
});

test('só God Mode em desenvolvimento troca a versão', () => {
  const g = new Game({ populate: false, beneficiosDeTeste: true }), p = g.addPlayer('p', 'P', { level: 50 }); p.connected = true;
  const trocar = perfil => g.action('p', { type: 'testePerfilClasses', perfil }).ok;
  assert.equal(trocar('superacao'), false); p.godmode = true; assert.equal(trocar('nada'), false);
  assert.equal(trocar('superacao'), true); assert.equal(g.perfilClasses, PERFIS_CLASSES.superacao); assert.equal(trocar('normal'), true);
  g.beneficiosDeTeste = false; assert.equal(trocar('controlador'), false);
});

test('versão equipe: o monstro que o Boo acerta bate menos em qualquer jogador, e o Goku é tank que cresce com pouca vida', () => {
  const g = new Game({ populate: false }); g.random = g.randomCombat = () => .5; g.perfilClasses = PERFIS_CLASSES.equipe;
  const novo = (id, vocacao) => { const p = g.addPlayer(id, id, { level: 400, vocacao, character: vocacao }); p.connected = true; p.planet = 'vegeta'; p.area = 'vegeta-lava'; p.seguroAte = 0; p.stats = { ...p.stats, hp: 1e9 }; p.hp = 1e9; return p; };
  const boo = novo('b', 'boo'), amigo = novo('v', 'vegeta'), goku = novo('g', 'goku');
  const m = g.addMob('subboss', boo.x + 30, boo.y, 'vegeta-lava'); m.planet = 'vegeta'; m.hp = m.maxHp = 9e8;
  const apanhar = p => { p.hp = 1e9; assert.ok(g.hit(m, p, 1e6)); return 1e9 - p.hp; };
  const cheio = apanhar(amigo), noGoku = apanhar(goku); assert.ok(g.hit(boo, m, 1e4)); perto(apanhar(amigo), cheio, 'soco não enfraquece');
  enfraquecer(g.perfilClasses, boo, m, g.time, 'nova'); assert.ok(g.snapshot('b').mobs.find(x => x.id === m.id).enfraquecidoAte > g.time);
  perto(apanhar(amigo) / cheio, 1 - g.perfilClasses.boo.enfraquece.fracao, 'amigo'); perto(apanhar(goku) / noGoku, 1 - g.perfilClasses.boo.enfraquece.fracao, 'goku');
  const semTracos = (g.perfilClasses = PERFIS_CLASSES.normal, m.enfraquecido = null, apanhar(goku)); perto(noGoku / semTracos, 1 - PERFIS_CLASSES.equipe.goku.resiste, 'tank');
  goku.hp = 1; assert.equal(bonusSuperacao(PERFIS_CLASSES.equipe, goku), PERFIS_CLASSES.equipe.goku.superacao.maximo);
});

test('Raio de Chocolate e Supernova enfraquecem de verdade, no monstro e no duelo; no perfil normal, não', () => {
  for (const perfil of ['equipe', 'normal']) for (const magia of ['chocolateBeam', 'supernova']) {
    const { g, a, b } = duelo('boo', 'vegeta', perfil); b.x = a.x + 60; b.y = a.y; b.stats = { ...b.stats, hp: 1e8 }; b.hp = 1e8;
    assert.ok(g.cast(a, magia).ok, magia); let viu = false; for (let i = 0; i < 80; i++) { g.tick(.05); viu ||= b.enfraquecido?.ate > g.time; }
    assert.ok(b.hp < 1e8, magia + ' acertou'); assert.equal(viu, perfil === 'equipe', perfil + ' ' + magia);
    assert.equal(Boolean(g.snapshot('aa').self.enfraquece), perfil === 'equipe');
  }
});

test('Raio de Chocolate quebra a defesa: o alvo toma mais dano de qualquer um, por 6 s; a Supernova não', () => {
  const g = new Game({ populate: false }); g.random = g.randomCombat = () => .5; g.perfilClasses = PERFIS_CLASSES.equipe;
  const novo = (id, vocacao) => { const p = g.addPlayer(id, id, { level: 400, vocacao, character: vocacao }); p.connected = true; p.planet = 'vegeta'; p.area = 'vegeta-lava'; p.seguroAte = 0; return p; };
  const boo = novo('b', 'boo'), amigo = novo('v', 'vegeta'), e = PERFIS_CLASSES.equipe.boo.enfraquece;
  const m = g.addMob('subboss', boo.x + 30, boo.y, 'vegeta-lava'); m.planet = 'vegeta'; m.maxHp = 1e9;
  const bater = p => { m.hp = 1e9; assert.ok(g.hit(p, m, 1e6)); return 1e9 - m.hp; };
  const doAmigo = bater(amigo), doBoo = bater(boo);
  enfraquecer(g.perfilClasses, boo, m, g.time, 'nova'); perto(bater(amigo), doAmigo, 'supernova não quebra');
  enfraquecer(g.perfilClasses, boo, m, g.time, 'chocolate'); perto(bater(amigo) / doAmigo, 1 + e.quebra, 'amigo'); perto(bater(boo) / doBoo, 1 + e.quebra, 'boo');
  assert.ok(g.snapshot('b').mobs.find(x => x.id === m.id).defesaQuebradaAte > g.time);
  g.time += e.chocolate + .1; perto(bater(amigo), doAmigo, 'passou');
});

test('identidade nos atributos (01/01/2027): vida e defesa em ordem, do tanque ao controlador e ao curandeiro', () => {
  for (const nivel of [10, 100, 500, 1000]) {
    const [goku, vegeta, piccolo, boo] = ['goku', 'vegeta', 'piccolo', 'boo'].map(v => statsFor(nivel, v));
    assert.ok(goku.hp > boo.hp && boo.hp > vegeta.hp && vegeta.hp > piccolo.hp, 'vida no ' + nivel);
    assert.ok(goku.defense > boo.defense && boo.defense > piccolo.defense, 'defesa no ' + nivel);
  }
  assert.ok(PERFIS_CLASSES.equipe.piccolo.cura === 2 && PERFIS_CLASSES.equipe.goku.dano < 1);
});

test('cada transformação do Goku aumenta a defesa; nas fusões e nas outras classes, não', () => {
  const { g, a, b } = duelo('vegeta', 'goku', 'equipe'), defesa = b.stats.defense, { resiste, defesaForma } = PERFIS_CLASSES.equipe.goku;
  const levar = forma => { b.forma = forma; return golpe(g, a, b); }, conta = bonus => 100 / (100 + defesa * (1 + bonus) * 3);
  const base = levar('base'); let anterior = base;
  for (const [forma, bonus] of Object.entries(defesaForma)) {
    const dano = levar(forma); assert.ok(dano < anterior, forma); perto(dano / base, conta(bonus) / conta(0), forma); anterior = dano;
  }
  // Fusão: sem resistência nem defesa de forma, e a barra maior não a deixa durar mais do que antes.
  const vidaAgora = statsFor(b.level, 'goku').hp, vidaAntes = atributosDeReferencia(b.level).hp;
  for (const fusao of ['gogeta', 'vegito']) perto(levar(fusao) / vidaAgora, base / (1 - resiste) / vidaAntes, fusao);
  const v = duelo('goku', 'vegeta', 'equipe'), semForma = golpe(v.g, v.a, v.b); v.b.forma = 'ssj4'; perto(golpe(v.g, v.a, v.b), semForma, 'Vegeta');
});

test('mexer na vida das classes não muda os monstros: a régua deles é congelada', () => {
  assert.equal(atributosDeReferencia(100).hp, 2298); assert.equal(atributosDeReferencia(500).hp, 11098);
  const { hp, attack } = mobStats('oozaru', 'vegeta-lava'); assert.deepEqual([hp, attack], [14566, 3290]);
});

test('Majin e SSJ4 do Goku batem 10% menos (01/01/2027); as outras formas, as fusões e o SSJ4 do Vegeta, não', () => {
  for (const [voc, cortadas, livres] of [['vegeta', ['majin'], ['ssj', 'ssj4', 'ssjGod', 'ssjBlue', 'ultraEgo']], ['goku', ['ssj4'], ['kaioken', 'ssj', 'ssj2', 'ssj3']]]) {
    const { g, a, b } = duelo(voc, 'boo', 'equipe'), bater = forma => { a.forma = forma; a.hp = a.stats.hp; return golpe(g, a, b); };
    const base = bater('base');
    for (const forma of cortadas) perto(bater(forma) / base, .9, voc + ' ' + forma);
    for (const forma of livres) perto(bater(forma) / base, 1, voc + ' ' + forma);
    if (voc === 'goku') perto(bater('gogeta') / base, 1 / PERFIS_CLASSES.equipe.goku.dano, 'gogeta');
  }
});

test('Piccolo e Boo batem 20% mais nas formas altas; a cura para de subir em 3% (01/01/2027)', () => {
  for (const [voc, altas, baixas] of [['piccolo', ['fusaoKami', 'potencialDespertado', 'orangePiccolo'], ['fusaoNail']], ['boo', ['superBoo', 'buutenks', 'buuhan', 'kidBoo'], ['evilBoo']]]) {
    const { g, a, b } = duelo(voc, 'vegeta', 'equipe'), bater = forma => { a.forma = forma; return golpe(g, a, b); }, base = bater('base');
    for (const forma of altas) perto(bater(forma) / base, 1.2, voc + ' ' + forma);
    for (const forma of baixas) perto(bater(forma) / base, 1, voc + ' ' + forma);
  }
  assert.deepEqual([1, 20, 50, 100, 150, 1000].map(n => curaPorNivel(n).percentual), [.02, .025, .03, .03, .03, .03]);
});

test('o controle do Boo cresce a cada forma: quebra e duração sobem, o enfraquecer não (02/01/2027)', () => {
  const esperado = { base: [.15, 6, 4], evilBoo: [.15, 6, 4], superBoo: [.2, 6.5, 4.5], buutenks: [.25, 7, 5], buuhan: [.3, 7.5, 5.5], kidBoo: [.35, 8, 6] };
  const { g, a, b } = duelo('boo', 'vegeta', 'equipe');
  for (const [forma, [quebra, chocolate, nova]] of Object.entries(esperado)) {
    a.forma = forma; b.enfraquecido = b.defesaQuebrada = null; const antes = golpe(g, a, b);
    enfraquecer(g.perfilClasses, a, b, g.time, 'nova'); perto(b.enfraquecido.ate - g.time, nova, forma + ' nova'); assert.equal(b.defesaQuebrada, null);
    enfraquecer(g.perfilClasses, a, b, g.time, 'chocolate'); perto(b.defesaQuebrada.ate - g.time, chocolate, forma + ' chocolate');
    assert.equal(b.enfraquecido.fracao, .35); perto(golpe(g, a, b) / antes, 1 + quebra, forma + ' quebra');
    assert.deepEqual(g.snapshot('aa').self.enfraquece, { fracao: .35, quebra, chocolate, nova }, 'o painel da magia mostra o valor da forma');
  }
});

test('no SSJ4 as quatro magias do Goku saem com 30% a menos; nas outras formas e no soco, não (02/01/2027)', () => {
  const lancar = (perfil, forma, magia) => {
    const { g, a, b } = duelo('goku', 'vegeta', perfil); Object.assign(a, { level: 750, forma, ki: 1e6 }); a.stats = { ...a.stats, ki: 1e6, hp: 1e9 }; a.hp = 1e9;
    b.stats = { ...b.stats, hp: 1e9 }; b.hp = 1e9; b.x = a.x + 90; b.y = a.y; a.targetId = b.id;
    assert.ok(g.cast(a, magia).ok, forma + ' ' + magia);
    const origem = { kame: () => g.kamehamehas[0]?.damage, superKamehameha: () => g.kamehamehas[0]?.damage, ryuken: () => a.ryuken?.damage, genki: () => g.genkiCharges[0]?.damage }[magia];
    for (let i = 0; i < 60; i++) { const dano = origem(); if (dano) return dano; g.tick(.05); }
    assert.fail('não saiu: ' + magia);
  };
  for (const magia of ['kame', 'superKamehameha', 'ryuken', 'genki']) perto(lancar('equipe', 'ssj4', magia) / lancar('normal', 'ssj4', magia), .7, magia);
  for (const forma of ['ssj3', 'gogeta']) for (const magia of ['kame', 'ryuken', 'genki']) perto(lancar('equipe', forma, magia) / lancar('normal', forma, magia), 1, forma + ' ' + magia);
});
