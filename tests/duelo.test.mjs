import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { personagemVisivel } from '../public/render/pose-personagem.mjs';
import { createPlayer } from '../public/shared/nucleo/characters.mjs';
import { ARENA_DUELO, areaDaArenaDuelo } from '../public/shared/nucleo/config.mjs';
import { DUELO } from '../public/shared/sistemas/duelo.mjs';

function jogo(vocA = 'goku', vocB = 'vegeta', nivel = 1000) {
  const g = new Game({ populate: false }); g.random = g.randomCombat = () => .5;
  const novo = (id, nome, vocacao) => { const p = g.addPlayer(id, nome, { level: nivel, vocacao, character: vocacao }); p.connected = true; return p; };
  const a = novo('pa', 'Ana', vocA), b = novo('pb', 'Beto', vocB);
  rodar(g, .1); return { g, a, b };
}
function rodar(g, s) { for (let i = 0; i < Math.round(s / .05); i++) g.tick(.05); }
function duelar(g, a, b, luta = true) {
  assert.ok(g.action(a.id, { type: 'desafiarDuelo', nome: b.name }).ok);
  assert.ok(g.action(b.id, { type: 'responderDuelo', de: a.id, aceitar: true }).ok);
  if (luta) rodar(g, DUELO.contagem + .1);
}

test('convite: chega ao outro, recusa e prazo', () => {
  const { g, a, b } = jogo();
  assert.equal(g.action(a.id, { type: 'desafiarDuelo', nome: 'ana' }).ok, false, 'a si mesmo');
  assert.equal(g.action(a.id, { type: 'desafiarDuelo', nome: 'ninguem' }).ok, false);
  assert.ok(g.action(a.id, { type: 'desafiarDuelo', nome: 'BETO' }).ok);
  assert.equal(g.action(a.id, { type: 'desafiarDuelo', nome: 'beto' }).ok, false, 'não repete o convite');
  const [pedido] = g.snapshot(b.id).self.pedidosDuelo;
  assert.equal(pedido.nome, 'Ana'); assert.equal(pedido.nivel, a.level);
  assert.ok(g.action(b.id, { type: 'responderDuelo', de: a.id, aceitar: false }).ok);
  assert.equal(a.dueloId, undefined);
  g.action(a.id, { type: 'desafiarDuelo', nome: 'Beto' }); rodar(g, DUELO.prazoConvite + 1);
  assert.equal(g.action(b.id, { type: 'responderDuelo', de: a.id, aceitar: true }).ok, false, 'expirou');
  assert.equal(g.duelos.pedidos.size, 0);
});

test('só duela quem está na cidade, livre e sem vida infinita', () => {
  const { g, a, b } = jogo();
  Object.assign(b, { planet: 'namek', area: 'inicial' });
  assert.equal(g.action(a.id, { type: 'desafiarDuelo', nome: b.name }).ok, false, 'o outro está na hunt');
  Object.assign(b, { planet: 'terra', area: null });
  g.action(a.id, { type: 'desafiarDuelo', nome: b.name });
  Object.assign(a, { planet: 'namek', area: 'inicial' });
  assert.equal(g.action(b.id, { type: 'responderDuelo', de: a.id, aceitar: true }).ok, false, 'quem desafiou saiu da cidade');
  assert.equal(b.dueloId, undefined);
  Object.assign(a, { planet: 'terra', area: null }); a.godmode = true; a.godmodeOptions = { hpInfinite: true };
  assert.equal(g.action(a.id, { type: 'desafiarDuelo', nome: b.name }).ok, false);
});

test('duelo inteiro: contagem, morte sem perda, placar e volta ao mesmo lugar', () => {
  const { g, a, b } = jogo();
  a.x += 40; a.hp = a.stats.hp / 2; b.ki = 10; b.kameReady = 5000;
  const antes = [a, b].map(p => ({ planet: p.planet, area: p.area ?? null, x: p.x, y: p.y, hp: p.hp, xp: p.xp, level: p.level, inv: JSON.stringify(p.inventory) }));
  duelar(g, a, b, false);
  assert.ok(areaDaArenaDuelo(a.area) && a.area === b.area);
  assert.equal(a.hp, a.stats.hp); assert.equal(b.ki, b.stats.ki);
  assert.equal(g.hit(a, b, 1e4), false, 'na contagem ninguém apanha');
  g.setInput(a.id, { x: 1, y: 0 }); const x = a.x; rodar(g, 1); assert.equal(a.x, x, 'parado na contagem');
  rodar(g, DUELO.contagem);
  assert.equal(g.snapshot(a.id).self.duelo.fase, 'luta'); assert.equal(a.targetId, b.id);
  assert.ok(g.hit(a, b, 1e9)); assert.equal(b.hp, 0);
  const s = g.snapshot(b.id).self; assert.equal(s.duelo.venceu, false); assert.equal(g.snapshot(a.id).self.duelo.venceu, true);
  assert.equal(g.hit(b, a, 1e9), false, 'acabou: o vencedor não apanha mais');
  rodar(g, DUELO.resultado + .2);
  for (const [i, p] of [a, b].entries()) {
    const f = antes[i]; assert.equal(p.dueloId, null);
    assert.deepEqual([p.planet, p.area ?? null, Math.round(p.x), Math.round(p.y)], [f.planet, f.area, Math.round(f.x), Math.round(f.y)]);
    assert.deepEqual([p.xp, p.level, JSON.stringify(p.inventory)], [f.xp, f.level, f.inv]); assert.ok(p.hp >= f.hp && p.hp > 0);
  }
  assert.equal(b.kameReady, 5000, 'recargas de antes');
  assert.deepEqual(a.placarDuelo, { vitorias: 1, derrotas: 0 }); assert.deepEqual(b.placarDuelo, { vitorias: 0, derrotas: 1 });
  assert.equal(g.duelos.ativos.size, 0);
  assert.deepEqual(createPlayer('x', 'Ana', g.exportPlayer(a)).placarDuelo, { vitorias: 1, derrotas: 0 }, 'o placar é salvo');
});

test('sem limite de tempo; poção vale na luta e é gasta de verdade', () => {
  const { g, a, b } = jogo(); a.inventory['pocao-energia'] = 3; a.inventory.seed100 = 2; duelar(g, a, b, false);
  assert.equal(g.action(a.id, { type: 'seed', potency: 100 }).ok, false, 'na contagem não');
  rodar(g, DUELO.contagem + .1); a.hp = 5; a.ki = 5;
  assert.ok(g.action(a.id, { type: 'seed', potency: 100 }).ok); assert.equal(a.hp, a.stats.hp);
  a.hp = 5; assert.ok(g.action(a.id, { type: 'usarConsumivel', item: 'pocao-energia' }).ok); assert.ok(a.hp > 5);
  rodar(g, 400); assert.equal(g.duelos.emLuta(a), true, 'passou dos 3 minutos e a luta continua');
  assert.ok(g.action(b.id, { type: 'desistirDuelo' }).ok); rodar(g, DUELO.resultado + .2);
  assert.equal(a.inventory.seed100, 1); assert.equal(a.inventory['pocao-energia'], 2);
  assert.equal(a.placarDuelo.vitorias, 1); assert.equal(b.placarDuelo.derrotas, 1);
});

test('queda de conexão: volta antes do prazo ou perde; sair do jogo é derrota e grava o estado de antes', () => {
  let { g, a, b } = jogo(); b.hp = 50; duelar(g, a, b);
  b.caiuEm = g.time; rodar(g, 5); b.caiuEm = null; rodar(g, 20); assert.ok(g.duelos.emLuta(a), 'voltou a tempo');
  assert.equal(Math.round(g.exportPlayer(b).hp), 50);
  b.caiuEm = g.time; rodar(g, DUELO.semConexao + .2); assert.equal(g.snapshot(a.id).self.duelo.venceu, true);
  rodar(g, DUELO.resultado + .2); assert.equal(b.dueloId, null);
  ({ g, a, b } = jogo()); duelar(g, a, b); b.connected = false; rodar(g, .1); assert.equal(g.duelos.de(a).vencedor, a.id);
  // Entrou de novo no meio: é outro objeto, o duelo antigo não o alcança.
  ({ g, a, b } = jogo()); duelar(g, a, b); const novo = g.addPlayer(b.id, b.name, g.exportPlayer(b)); novo.connected = true;
  rodar(g, DUELO.resultado + .3); assert.equal(a.dueloId, null); assert.equal(a.placarDuelo.vitorias, 1); assert.ok(!novo.dueloId); assert.equal(g.duelos.ativos.size, 0);
});

test('duelos simultâneos não se misturam, e quem está na cidade não vê nem apanha', () => {
  const { g, a, b } = jogo();
  const outros = ['c', 'd', 'e'].map(id => { const p = g.addPlayer('p' + id, 'J' + id, { level: 1000, vocacao: 'goku' }); p.connected = true; return p; });
  const [c, d, e] = outros; duelar(g, a, b); duelar(g, c, d);
  assert.notEqual(a.area, c.area); assert.equal(g.hit(a, c, 100), false); assert.equal(g.hit(a, e, 100), false);
  assert.deepEqual(g.snapshot(a.id).players.map(p => p.id).sort(), [a.id, b.id]);
  g.hit(a, b, 100); const dano = s => g.snapshot(s.id).events.filter(x => x.type === 'damage').length;
  assert.equal(dano(a), 1); assert.equal(dano(b), 1); assert.equal(dano(c), 0); assert.equal(dano(e), 0);
  assert.equal(g.action(e.id, { type: 'desafiarDuelo', nome: a.name }).ok, false, 'já está num duelo');
});

test('na arena não vale God Mode, jarra nem portal; God Mode não conta no placar', () => {
  const { g, a, b } = jogo(); g.action(a.id, { type: 'godmode' });
  g.action(a.id, { type: 'godmodeConfig', options: { level: 1000, hpInfinite: false, kiInfinite: false, zeniInfinite: false, capacityInfinite: false } });
  duelar(g, a, b);
  for (const type of ['godmode', 'abrirJarra', 'usarPassagem', 'usarLuaCheia']) assert.equal(g.action(a.id, { type }).ok, false, type);
  assert.equal(a.autoHunt, false); assert.ok(areaDaArenaDuelo(a.area)); assert.equal(ARENA_DUELO.pvp, true);
  g.hit(a, b, 1e9); rodar(g, DUELO.resultado + .2); assert.equal(a.placarDuelo.vitorias, 0); assert.equal(b.placarDuelo.derrotas, 0);
});

for (const [va, vb] of [['goku', 'vegeta'], ['piccolo', 'boo']]) test('duelo no automático: ' + va + ' x ' + vb + ' se aproximam, lutam, usam poção e acaba', () => {
  const { g, a, b } = jogo(va, vb, 500); duelar(g, a, b, false);
  for (const p of [a, b]) {
    assert.ok(g.action(p.id, { type: 'hunt', enabled: true }).ok, 'liga já na contagem');
    Object.assign(p, { autoEnergyPotion: true, energyPotionThreshold: 60, autoHeal: false, autoHealExtra: false }); p.inventory['pocao-energia'] = 3;
  }
  a.stats.attack *= 3;
  let s = 0; while (g.duelos.de(a)?.fase !== 'fim' && s < 400) { rodar(g, 1); s++; }
  assert.equal(g.duelos.de(a)?.fase, 'fim', 'a luta termina'); assert.equal(g.snapshot(a.id).self.duelo.venceu, true);
  assert.equal(b.inventory['pocao-energia'] ?? 0, 0, 'o automático bebeu as poções'); assert.ok(b.hp <= 0);
  rodar(g, DUELO.resultado + .2); assert.equal(a.autoHunt, false, 'desliga ao voltar para a cidade');
});
test('tier e Proficiência valem no duelo; dano contra chefes, não', async () => {
  const { definirNivelProficiencia, aplicarEscolhasProficiencia, bonusProficiencia } = await import('../public/shared/sistemas/proficiencia.mjs');
  const { g, a, b } = jogo('vegeta', 'goku', 1000); duelar(g, a, b);
  const bater = (sorte, soco = true) => { b.stats = { ...b.stats, hp: 1e8 }; b.hp = 1e8; g.randomCombat = () => sorte; g.hit(a, b, 1e5, { soco }); g.randomCombat = () => .5; return 1e8 - b.hp; };
  const perto = (x, y, texto) => assert.ok(Math.abs(x / y - 1) < .005, texto + ': ' + x + ' / ' + y);
  a.equipamentos.arma = 'espada-janemba'; const comum = bater(.5), sorte = bater(0);
  a.equipamentos.arma = 'espada-janemba+6'; perto(bater(0) / sorte, 1.6, 'golpe fatal'); perto(bater(.5), comum, 'sem sorte não muda');
  a.equipamentos.arma = 'espada-janemba';
  assert.ok(definirNivelProficiencia(a, 'espada-janemba', 7).ok); assert.ok(aplicarEscolhasProficiencia(a, 'espada-janemba', [0, 0, 1, 0, 0, 0, 0]).ok);
  const prof = bonusProficiencia(a); assert.ok(prof.danoFisico > 0 && prof.danoKi > 0 && prof.danoChefes > 0 && prof.rouboVida > 0);
  perto(bater(.5) / comum, 1 + prof.danoFisico / 100, 'dano físico, sem o de chefes'); perto(bater(.5, false) / comum, 1 + prof.danoKi / 100, 'dano de Ki');
  a.hp = 1; bater(.5); assert.ok(a.hp > 1, 'roubo de vida');
  assert.ok(aplicarEscolhasProficiencia(a, 'espada-janemba', [0, 0, 0, 0, 0, 0, 0]).ok);
  perto(bater(0) / sorte, (1 + prof.danoFisico / 100) * 1.1, 'crítico');
  b.dashUntil = 0; g.duelos.desistir(b); const hp = b.hp; g.hit(a, b, 1e5, { soco: true }); assert.equal(b.hp, hp, 'acabou a luta, acabou o dano');
});
test('Barreira de Ki segura 35% no duelo e 45% na hunt; o treino soma nos dois', () => {
  const { g, a, b } = jogo('vegeta', 'goku', 1000);
  const passa = golpe => { const medir = ligada => { b.hp = b.stats.hp = 1e8; b.barrierUntil = ligada ? g.time + 9 : 0; golpe(); return 1e8 - b.hp; }; return medir(true) / medir(false); };
  const perto = (x, y) => assert.ok(Math.abs(x - y) < .002, x + ' / ' + y);
  b.treinamento.ranks['skill:barrier:absorcao'] = 0; b.stats = { ...b.stats };
  b.area = 'vegeta-lava'; b.planet = 'vegeta'; b.seguroAte = 0; const m = g.addMob('saibaman', b.x + 30, b.y, 'vegeta-lava'); m.planet = b.planet;
  const mob = () => assert.ok(g.hit(m, b, 1e6)); perto(passa(mob), .55); b.treinamento.ranks['skill:barrier:absorcao'] = 5; perto(passa(mob), 1 - .45 * 1.1);
  const d = jogo('vegeta', 'goku', 1000); duelar(d.g, d.a, d.b); d.b.stats = { ...d.b.stats };
  const pvp = rank => { d.b.treinamento.ranks['skill:barrier:absorcao'] = rank; const medir = ligada => { d.b.hp = d.b.stats.hp = 1e8; d.b.barrierUntil = ligada ? d.g.time + 9 : 0; assert.ok(d.g.hit(d.a, d.b, 1e6)); return 1e8 - d.b.hp; }; return medir(true) / medir(false); };
  perto(pvp(0), .65); perto(pvp(5), 1 - .35 * 1.1);
});
test('combo escolhido vale no duelo, mesmo com mínimo de mobs', () => {
  const { g, a, b } = jogo('boo', 'goku', 1000); duelar(g, a, b); b.stats = { ...b.stats, hp: 1e8 }; b.hp = 1e8;
  const combo = { reserva: 0, buff: null, buffMaisAlto: false, ordem: [{ id: 'angryExplosion', ki: 0, minMobs: 4 }, { id: 'supernova', ki: 0, minMobs: 4 }] };
  const r = g.action(a.id, { type: 'configurarComboAutoHunt', combo }); assert.ok(r.ok, r.reason);
  g.action(a.id, { type: 'hunt', enabled: true }); const usou = new Set();
  for (let i = 0; i < 600; i++) { g.tick(.05); if (a.charge?.booTecnica) usou.add(a.charge.booTecnica); }
  assert.deepEqual([...usou].sort(), ['angryExplosion', 'supernova']);
});

const TECNICAS = {
  goku: [['basic'], ['ki'], ['kame'], ['genki'], ['ryuken', 'ssj3'], ['superKamehameha', 'ssj4'], ['purificador', 'gogeta'], ['bigBangKame', 'vegito']],
  vegeta: [['basic'], ['ki'], ['galick'], ['bigBangAttack', 'ssj'], ['finalFlash', 'ssj']],
  boo: [['basic'], ['ki'], ['chocolateBeam'], ['supernova'], ['angryExplosion'], ['clones']],
  piccolo: [['basic'], ['ki'], ['makankosappo'], ['mysticAttack'], ['lightGrenade'], ['hellzone']]
};
for (const [voc, lista] of Object.entries(TECNICAS)) for (const [skill, forma] of lista) test('técnica acerta o adversário: ' + voc + ' ' + skill, async () => {
  const boo = await import('../public/shared/tecnicas/majin-boo.mjs'), pic = await import('../public/shared/tecnicas/granadas-piccolo.mjs').catch(() => null);
  const ids = { supernova: boo.SUPERNOVA_BOO.id, angryExplosion: boo.ANGRY_BOO.id, clones: boo.CLONES_BOO.id, lightGrenade: pic?.LIGHT_GRENADE?.id, hellzone: pic?.HELLZONE?.id };
  const { g, a, b } = jogo(voc, 'goku', 1000); duelar(g, a, b);
  b.x = a.x + 60; b.y = a.y; if (forma) a.forma = forma;
  b.stats = { ...b.stats, hp: 1e7 }; b.hp = 1e7; const x = b.x;
  const r = g.cast(a, ids[skill] ?? skill); assert.ok(r.ok, JSON.stringify(r) + ' ' + JSON.stringify(g.events.filter(e => e.type === 'message').at(-1)));
  rodar(g, 6);
  assert.ok(b.hp < 1e7 - 1, 'causou dano'); assert.equal(b.x, x, 'ninguém é puxado'); assert.ok(!b.chocolate);
});

test('quem cai no duelo some inteiro do mapa; o vencedor e quem está de pé continuam (pedido de 30/12/2026)', () => {
  const g = new Game({ populate: false }), novo = id => { const p = g.addPlayer(id, id, { level: 100 }); p.connected = true; return p; };
  const a = novo('caiu'), b = novo('ficou'); g.tick(.05);
  assert.ok(g.action(a.id, { type: 'desafiarDuelo', nome: b.name }).ok); assert.ok(g.action(b.id, { type: 'responderDuelo', de: a.id, aceitar: true }).ok);
  for (let t = 0; t < DUELO.contagem + .1; t += .05) g.tick(.05);
  const visiveis = quem => g.snapshot(quem).players.filter(personagemVisivel).map(p => p.id).sort();
  assert.deepEqual(visiveis(b.id), ['caiu', 'ficou']);
  assert.ok(g.hit(b, a, 1e9));
  assert.deepEqual(visiveis(b.id), ['ficou'], 'na tela de quem venceu'); assert.deepEqual(visiveis(a.id), ['ficou'], 'na tela de quem perdeu');
  for (let t = 0; t < DUELO.resultado + .2; t += .05) g.tick(.05);
  assert.ok(visiveis(a.id).includes('caiu'), 'volta a aparecer depois do duelo');
});

test('Raio de Chocolate: a recarga só conta depois que o efeito acaba, no duelo e na hunt (decisão de 31/12/2026)', () => {
  const { g, a, b } = jogo('boo', 'goku'); duelar(g, a, b);
  b.x = a.x + 60; b.y = a.y; b.stats = { ...b.stats, hp: 1e7 }; b.hp = 1e7; a.targetId = b.id;
  assert.ok(g.cast(a, 'chocolateBeam').ok);
  for (let t = 0; t < 3 && !b.defesaQuebrada; t += .05) g.tick(.05);
  const fim = b.defesaQuebrada.ate; assert.ok(Math.abs(fim - g.time - 6) < .06, 'efeito de 6 s');
  assert.ok(Math.abs(a.chocolateBeamReady - fim - 6.4) < 1e-6, 'volta 6,4 s depois do fim do efeito');
  while (g.time < fim + 6.3) g.tick(.05);
  assert.equal(g.cast(a, 'chocolateBeam').ok, false, 'ainda em recarga');
  while (g.time < fim + 6.5) g.tick(.05);
  assert.ok(g.cast(a, 'chocolateBeam').ok, 'pronto de novo');

  const h = new Game({ populate: false }); h.random = h.randomCombat = () => .5;
  const boo = h.addPlayer('boo', 'Boo', { level: 100, vocacao: 'boo', character: 'boo' }); boo.connected = true;
  const m = h.addMob('subboss', boo.x + 30, boo.y, 'vegeta-lava'); m.planet = 'vegeta'; m.hp = m.maxHp = 1e9;
  Object.assign(boo, { planet: m.planet, area: m.area, targetId: m.id }); h.updateMob = () => {};
  assert.ok(h.cast(boo, 'chocolateBeam').ok);
  for (let t = 0; t < 3 && !m.defesaQuebrada; t += .05) h.tick(.05);
  assert.ok(Math.abs(boo.chocolateBeamReady - m.defesaQuebrada.ate - 6.4) < 1e-6, 'igual na hunt'); assert.ok(m.chocolate, 'o monstro continua preso');
});

test('Raio de Chocolate: treino e itens encurtam só a recarga, nunca o efeito, em todas as formas (decisão de 31/12/2026)', async () => {
  const { FORMAS_BOO } = await import('../public/shared/tecnicas/formas.mjs'), { aplicarCabeca } = await import('../public/shared/sistemas/forja-efeitos.mjs');
  for (const forma of ['base', ...FORMAS_BOO.map(f => f.forma)]) {
    const { g, a, b } = jogo('boo', 'goku'); duelar(g, a, b); a.forma = forma;
    b.x = a.x + 60; b.y = a.y; b.stats = { ...b.stats, hp: 1e9 }; b.hp = 1e9; a.targetId = b.id; a.stats = { ...a.stats, reducaoRecarga: .5 };
    assert.ok(g.cast(a, 'chocolateBeam').ok, forma);
    for (let t = 0; t < 3 && !b.defesaQuebrada; t += .05) g.tick(.05);
    assert.ok(Math.abs(a.chocolateBeamReady - b.defesaQuebrada.ate - 3.2) < 1e-6, forma + ': metade da recarga, contada do fim do efeito');
    a.equipamentos = { ...a.equipamentos, cabeca: 'capacete-freeza+5' }; const antes = a.chocolateBeamReady;
    for (let i = 0; i < 3; i++) { a.forjaCabecaEm = 0; aplicarCabeca(a, g.time, () => 0); }
    assert.equal(a.chocolateBeamReady, antes, forma + ': o capacete não adianta durante o efeito');
    a.forjaCabecaEm = 0; aplicarCabeca(a, b.defesaQuebrada.ate + .1, () => 0); assert.ok(a.chocolateBeamReady < antes, forma + ': depois do efeito, adianta');
  }
});

test('Raio de Chocolate: se o alvo cai antes, o efeito acabou e a recarga começa ali', () => {
  const g = new Game({ populate: false }); g.random = g.randomCombat = () => .5; g.updateMob = () => {};
  const boo = g.addPlayer('boo', 'Boo', { level: 100, vocacao: 'boo', character: 'boo' }); boo.connected = true;
  const m = g.addMob('subboss', boo.x + 30, boo.y, 'vegeta-lava'); m.planet = 'vegeta'; m.hp = m.maxHp = 1e9;
  Object.assign(boo, { planet: m.planet, area: m.area, targetId: m.id });
  assert.ok(g.cast(boo, 'chocolateBeam').ok);
  for (let t = 0; t < 3 && !m.defesaQuebrada; t += .05) g.tick(.05);
  g.mobs.delete(m.id); g.tick(.05);
  assert.ok(Math.abs(boo.chocolateBeamReady - g.time - 6.4) < .11); assert.equal(boo.chocolateEfeito, null);
});
