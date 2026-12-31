import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { DUELO } from '../public/shared/sistemas/duelo.mjs';
import { bonusSuperacao, enfraquecer, PERFIS_CLASSES } from '../public/shared/sistemas/identidade-classes.mjs';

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
