import test from 'node:test';
import assert from 'node:assert/strict';
import { lugar } from '../public/shared/index.mjs';
import { Game } from './_sem-classes.mjs';
import { statsFor, createPlayer, exportPlayer } from '../public/shared/nucleo/characters.mjs';
import { PREY, percentualPrey } from '../public/shared/sistemas/prey-config.mjs';
import { naZonaSegura } from '../public/shared/nucleo/config.mjs';
import { acaoPrey, bonusPrey, catalogoPrey, especiesPrey, estadoPrey, garantirPrey, liberarSegundoSlotPrey, passarTempoPrey, sortearBonus, sortearLista } from '../public/shared/sistemas/prey.mjs';
import { EconomiaPremium } from '../server/premium.mjs';
import { spawnPoints, TIPOS_CHEFE } from '../public/shared/nucleo/enemies.mjs';
import { CHEFES_PESSOAIS_BESTIARIO } from '../public/shared/sistemas/progresso-bestiario.mjs';

// Sequência pseudoaleatória fixa, para os sorteios serem reproduzíveis.
const semente = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const agora = Date.parse('2026-12-16T15:00:00Z');
function cena(nivel = 100) {
  const game = new Game({ populate: false, random: semente() });
  const p = game.addPlayer('p', 'P', { level: nivel });
  p.connected = true;
  return { game, p, ctx: { random: game.random, agora } };
}

test('o catálogo da Prey inclui monstros comuns e chefes sem duplicar espécies', () => {
  const tipos = new Set(spawnPoints(() => .5).filter(m => !m.raro && !TIPOS_CHEFE.has(m.type)).map(m => m.type));
  const mapa = especiesPrey();
  for (const tipo of tipos) assert.ok(mapa.has(tipo), tipo);
  for (const chefe of CHEFES_PESSOAIS_BESTIARIO) assert.equal(mapa.get(chefe.type)?.chefe, true);
  assert.equal(mapa.get('subboss')?.chefe, true);
  assert.equal(catalogoPrey().length, mapa.size);
  // Mesma espécie em duas hunts: uma entrada, com as duas áreas.
  assert.deepEqual([...mapa.get('cellImperfeito').areas].sort(), ['terra-deserto', 'terra-ilha']);
});

test('o sorteio permite zero ou um chefe, inclusive quando o primeiro resultado é um chefe', () => {
  const especies = [...especiesPrey().values()];
  const indice = especies.findIndex(e => e.chefe);
  const comChefe = sortearLista(() => (indice + .5) / especies.length);
  assert.equal(comChefe[0], especies[indice].tipo);
  assert.equal(comChefe.length, 3);
  assert.ok(comChefe.slice(1).every(tipo => !especiesPrey().get(tipo).chefe));
  const quantidades = new Set();
  for (let s = 1; s <= 100; s++) {
    const lista = sortearLista(semente(s * 1009));
    assert.equal(new Set(lista).size, 3);
    quantidades.add(lista.filter(tipo => especiesPrey().get(tipo).chefe).length);
  }
  assert.deepEqual([...quantidades].sort(), [0, 1]);
});

test('lista de 3 criaturas diferentes; escolhe 1 e a lista some até a prey acabar', () => {
  const { p, ctx } = cena();
  assert.equal(p.prey.slots[0].lista.length, PREY.tamanhoLista);
  assert.equal(new Set(p.prey.slots[0].lista).size, PREY.tamanhoLista);
  const tipo = p.prey.slots[0].lista[1];
  assert.equal(acaoPrey(p, { operacao: 'escolher', indice: 5 }, ctx).ok, false);
  assert.ok(acaoPrey(p, { operacao: 'escolher', indice: 1 }, ctx).ok);
  assert.equal(p.prey.slots[0].ativa.tipo, tipo);
  assert.ok(p.prey.slots[0].ativa.estrelas >= PREY.estrelasIniciais[0] && p.prey.slots[0].ativa.estrelas <= PREY.estrelasIniciais[1]);
  assert.equal(p.prey.slots[0].ativa.restante, PREY.duracao);
  assert.deepEqual(p.prey.slots[0].lista, []);
  assert.equal(acaoPrey(p, { operacao: 'escolher', indice: 0 }, ctx).reason, 'Você já tem uma prey ativa neste slot.');
});

test('Prey Card: 1 troca o bônus sem baixar estrelas; 5 escolhem a criatura direto', () => {
  const { p, ctx } = cena();
  acaoPrey(p, { operacao: 'escolher', indice: 0 }, ctx);
  assert.match(acaoPrey(p, { operacao: 'trocarBonus' }, ctx).reason, /Prey Card/);
  p.prey.cards = 30;
  for (let i = 0; i < 20; i++) {
    const { estrelas: antes, bonus } = p.prey.slots[0].ativa;
    assert.ok(acaoPrey(p, { operacao: 'trocarBonus' }, ctx).ok);
    assert.ok(p.prey.slots[0].ativa.estrelas >= antes, 'estrelas nunca caem');
    assert.notEqual(p.prey.slots[0].ativa.bonus, bonus, 'o card sempre troca o tipo de bônus');
  }
  assert.equal(p.prey.cards, 10);
  assert.equal(acaoPrey(p, { operacao: 'escolherDireto', tipo: 'naoExiste' }, ctx).ok, false);
  const chefe = p.prey.slots[0].ativa.tipo === 'freezaBoss' ? 'superC17' : 'freezaBoss';
  assert.ok(acaoPrey(p, { operacao: 'escolherDireto', tipo: chefe }, ctx).ok);
  assert.equal(p.prey.slots[0].ativa.tipo, chefe);
  assert.equal(p.prey.cards, 5);
  assert.equal(acaoPrey(p, { operacao: 'escolherDireto', tipo: chefe }, ctx).ok, false, 'já é a prey');
  assert.ok(acaoPrey(p, { operacao: 'escolherDireto', tipo: 'oozaru' }, ctx).ok);
  assert.equal(p.prey.cards, 0);
  assert.match(acaoPrey(p, { operacao: 'escolherDireto', tipo: 'nail' }, ctx).reason, /5 Prey Cards/);
});

test('trocar bônus sorteia estrelas entre as atuais e 10', () => {
  for (let s = 1; s < 50; s++) {
    const r = sortearBonus(semente(s), 8);
    assert.ok(r.estrelas >= 8 && r.estrelas <= 10);
    assert.ok(Object.keys(PREY.bonus).includes(r.bonus));
    // Com 10 estrelas a troca continua valendo: mantém 10 e muda o tipo, para qualquer sorteio.
    for (const atual of Object.keys(PREY.bonus)) {
      const t = sortearBonus(semente(s), 10, atual);
      assert.equal(t.estrelas, 10);
      assert.notEqual(t.bonus, atual);
    }
  }
});

test('rerrolar troca os três monstros, inclusive depois de escolher e relogar', () => {
  const { game, p, ctx } = cena();
  ctx.random = () => 0;
  const original = [...p.prey.slots[0].lista];
  assert.ok(acaoPrey(p, { operacao:'escolher', indice:0 }, ctx).ok);
  const volta = game.addPlayer('volta', 'V', exportPlayer(p));
  assert.ok(acaoPrey(volta, { operacao:'novaLista' }, ctx).ok);
  let anterior = original;
  for (let i = 0; i < 5; i++) {
    const lista = volta.prey.slots[0].lista;
    assert.equal(new Set(lista).size, 3);
    assert.ok(lista.every(tipo => !anterior.includes(tipo)));
    assert.ok(lista.filter(tipo => especiesPrey().get(tipo).chefe).length <= 1);
    anterior = [...lista];
    assert.ok(acaoPrey(volta, { operacao:'novaLista' }, { ...ctx, agora:ctx.agora+(i+1)*PREY.intervaloGratis }).ok);
  }
});

test('saves com mais de um chefe na lista recebem três alternativas sem pagar', () => {
  const game = new Game({ populate:false, random:() => 0 });
  const p = game.addPlayer('p', 'P', { zeni:300, prey:{ cards:9, slots:[{
    lista:['freezaBoss','superC17','broly'],
  }] } });
  assert.equal(p.prey.slots[0].ativa, null);
  assert.equal(new Set(p.prey.slots[0].lista).size, 3);
  assert.ok(p.prey.slots[0].lista.every(tipo => !['freezaBoss','superC17','broly'].includes(tipo)));
  assert.ok(p.prey.slots[0].lista.filter(tipo => especiesPrey().get(tipo).chefe).length <= 1);
  assert.equal(p.prey.cards, 9);
  assert.equal(p.zeni, 300);
});

test('nova lista: grátis a cada 20 h; o giro pago dobra a cada vez e volta ao base no grátis; descarta a prey ativa', () => {
  const { p, ctx } = cena(64);
  acaoPrey(p, { operacao: 'escolher', indice: 0 }, ctx);
  p.zeni = 10000;
  assert.ok(acaoPrey(p, { operacao: 'novaLista' }, ctx).ok);
  assert.equal(p.zeni, 10000, 'primeira é grátis');
  assert.equal(p.prey.slots[0].ativa, null);
  assert.equal(p.prey.slots[0].lista.length, 3);
  const pagos = [];
  for (let i = 0; i < 3; i++) {
    const antes = p.zeni, listaAnterior = [...p.prey.slots[0].lista];
    assert.ok(acaoPrey(p, { operacao: 'novaLista' }, ctx).ok);
    assert.ok(p.prey.slots[0].lista.every(tipo => !listaAnterior.includes(tipo)));
    pagos.push(antes - p.zeni);
  }
  assert.deepEqual(pagos, [640, 1280, 2560], 'nível 64: 640 Z e dobrando');
  assert.equal(estadoPrey(p, agora).slots[0].custoLista, 5120);
  p.zeni = 5000;
  assert.match(acaoPrey(p, { operacao: 'novaLista' }, ctx).reason, /Zeni insuficiente/);
  assert.equal(p.prey.slots[0].girosPagos, 3, 'giro recusado não conta');
  const depois = { ...ctx, agora: agora + PREY.intervaloGratis };
  assert.ok(acaoPrey(p, { operacao: 'novaLista' }, depois).ok);
  assert.equal(p.zeni, 5000, 'depois de 20 h volta a ser grátis');
  assert.equal(estadoPrey(p, depois.agora).slots[0].custoLista, 640, 'e o preço volta ao base');
  // O contador de giros fica salvo.
  p.prey.slots[0].girosPagos = 2;
  assert.equal(createPlayer('v', 'V', JSON.parse(JSON.stringify(exportPlayer(p)))).prey.slots[0].girosPagos, 2);
});

// Personagem numa hunt, fora da zona segura, para o tempo poder correr.
function naHunt(game, p, area = 'vegeta-lava') {
  game.levar(p, lugar(area)); const c = lugar(area).chegada;
  p.x = c.x + 900; p.y = c.y; p.seguroAte = 0;
  assert.equal(naZonaSegura(p), false);
}

test('o tempo desce matando qualquer monstro em qualquer hunt; para na zona segura, na cidade e sem abates (como no Tibia)', () => {
  const { game, p, ctx } = cena();
  p.prey.cards = 5; acaoPrey(p, { operacao: 'escolherDireto', tipo: 'oozaru' }, ctx);
  const t = 5000, passar = s => passarTempoPrey(p, s, game.random, t);
  naHunt(game, p, 'media');                       // Campo de Batalha: não tem Oozaru
  passar(60);
  assert.equal(p.prey.slots[0].ativa.restante, PREY.duracao, 'sem abate recente, pausa');
  p.ultimoAbate = t - 10;                          // acabou de matar um Guerreiro de Namek
  passar(60);
  assert.equal(p.prey.slots[0].ativa.restante, PREY.duracao - 60, 'matando outro monstro em outra hunt, desce');
  assert.equal(estadoPrey(p, agora, t).slots[0].ativa.cacando, true);
  p.ultimoAbate = t - PREY.janelaCaca - 1; passar(60);
  assert.equal(p.prey.slots[0].ativa.restante, PREY.duracao - 60, 'parou de matar há mais que a janela, pausa');
  p.ultimoAbate = t;
  const { x, y } = lugar('media').chegada; Object.assign(p, { x, y });
  assert.equal(naZonaSegura(p), true); passar(60);
  assert.equal(p.prey.slots[0].ativa.restante, PREY.duracao - 60, 'na zona segura da hunt, pausa');
  game.levar(p, lugar('terra')); passar(60);
  assert.equal(p.prey.slots[0].ativa.restante, PREY.duracao - 60, 'na cidade, pausa');
  naHunt(game, p); p.connected = false; passar(60);
  assert.equal(p.prey.slots[0].ativa.restante, PREY.duracao - 60, 'deslogado, pausa');
  assert.equal(estadoPrey(p, agora, t).slots[0].ativa.cacando, false);
});

test('fim do tempo: sem lock a prey acaba e sai lista nova; com lock e 5 cards renova', () => {
  const { game, p, ctx } = cena(), t = 100;
  p.prey.cards = 10;
  acaoPrey(p, { operacao: 'escolherDireto', tipo: 'oozaru' }, ctx);
  naHunt(game, p); p.ultimoAbate = t;
  acaoPrey(p, { operacao: 'lock', ligado: true }, ctx);
  const { bonus, estrelas } = p.prey.slots[0].ativa;
  assert.deepEqual(passarTempoPrey(p, PREY.duracao, game.random, t), [{ slot: 0, renovou: true, tipo: 'oozaru' }]);
  assert.deepEqual([p.prey.slots[0].ativa.tipo, p.prey.slots[0].ativa.bonus, p.prey.slots[0].ativa.estrelas, p.prey.slots[0].ativa.restante], ['oozaru', bonus, estrelas, PREY.duracao]);
  assert.equal(p.prey.cards ?? 0, 0);
  // Lock ligado, mas sem cards: termina.
  assert.equal(passarTempoPrey(p, PREY.duracao, game.random, t)[0].semCards, true);
  assert.equal(p.prey.slots[0].ativa, null);
  assert.equal(p.prey.slots[0].lista.length, 3);
  // Sem lock: termina.
  acaoPrey(p, { operacao: 'escolher', indice: 0 }, ctx);
  assert.equal(passarTempoPrey(p, PREY.duracao + 1, game.random, t)[0].acabou, true);
  assert.equal(p.prey.slots[0].ativa, null);
});

test('bônus valem só contra a espécie da prey: dano, dano recebido, XP e loot', () => {
  const game = new Game({ populate: false, random: () => 0.99 });
  const p = game.addPlayer('p', 'P', { level: 60 }); p.stats = { ...statsFor(60), hp: 1e9 }; p.hp = p.stats.hp; p.connected = true;
  naHunt(game, p); const c = { x: p.x - 300, y: p.y };
  const golpe = tipo => { const m = game.addMob(tipo, c.x + 300, c.y, 'vegeta-lava'); m.hp = m.maxHp = 1e9; game.hit(p, m, 1000); return 1e9 - m.hp; };
  const recebido = tipo => { const m = game.addMob(tipo, c.x + 300, c.y, 'vegeta-lava'); p.hp = p.stats.hp; p.dashUntil = 0; p.barrierUntil = 0; game.hit(m, p, 1000); return p.stats.hp - p.hp; };
  const [danoSem, recebidoSem] = [golpe('oozaru'), recebido('oozaru')];
  assert.ok(danoSem > 0 && recebidoSem > 0, 'os golpes acertam');
  p.prey.slots[0].ativa = { tipo: 'oozaru', bonus: 'dano', estrelas: 10, restante: 100, lock: false };
  assert.equal(golpe('oozaru'), Math.round(danoSem * 1.25), 'dano +25% com 10 estrelas');
  assert.equal(golpe('oozaruGuerreiro'), golpe('oozaruGuerreiro'));
  assert.equal(recebido('oozaru'), recebidoSem, 'bônus de dano não reduz o recebido');
  p.prey.slots[0].ativa.bonus = 'reducao';
  assert.equal(recebido('oozaru'), Math.round(recebidoSem * 0.7), 'dano recebido −30%');
  assert.equal(golpe('oozaru'), danoSem);
  p.prey.slots[0].ativa.bonus = 'xp'; p.prey.slots[0].ativa.estrelas = 1;
  p.xp = 0; game.awardXp(p, 1000, true, true, 'oozaru'); assert.equal(p.xp, 1130, 'XP +13% com 1 estrela');
  p.xp = 0; game.awardXp(p, 1000, true, true, 'nail'); assert.equal(p.xp, 1000);
  p.prey.slots[0].ativa.bonus = 'loot';
  assert.equal(bonusPrey(p, 'oozaru', 'loot'), percentualPrey('loot', 1));
  assert.equal(bonusPrey(p, 'oozaru', 'xp'), 0);
  assert.equal(bonusPrey(p, 'nail', 'loot'), 0);
});

test('prey fica salva no personagem e chega ao cliente no snapshot', () => {
  const { game, p, ctx } = cena();
  p.prey.cards = 5;
  acaoPrey(p, { operacao: 'escolherDireto', tipo: 'broly' }, ctx);
  acaoPrey(p, { operacao: 'lock', ligado: true }, ctx);
  p.prey.slots[0].ativa.restante = 1234.5;
  const volta = createPlayer('v', 'V', JSON.parse(JSON.stringify(exportPlayer(p))));
  assert.deepEqual(volta.prey.slots[0].ativa, p.prey.slots[0].ativa);
  assert.equal(volta.prey.slots[0].proximoGratis, p.prey.slots[0].proximoGratis);
  const r = game.snapshot(p.id).self.prey;
  assert.equal(r.slots[0].ativa.nome, 'Broly');
  assert.equal(r.slots[0].ativa.restante, 1235);
  assert.equal(r.slots[0].ativa.lock, true);
  // Save corrompido ou espécie removida não quebra: volta a ter lista.
  const quebrado = createPlayer('q', 'Q', { prey: { ativa: { tipo: 'sumiu', bonus: 'xp', estrelas: 3, restante: 50 }, lista: [1, 'x'] } });
  garantirPrey(quebrado, semente());
  assert.equal(quebrado.prey.slots[0].ativa, null);
  assert.equal(quebrado.prey.slots[0].lista.length, 3);
});

test('God Mode: com Zeni infinito o giro usa o saldo de teste; sem infinito cobra do saldo real (igual à loja)', () => {
  const { p, ctx } = cena(64);
  acaoPrey(p, { operacao: 'novaLista' }, ctx);   // gasta o giro grátis
  Object.assign(p, { godmode: true, zeniReal: 100, zeni: 999999999, godmodeOptions: { zeniInfinite: true } });
  assert.equal(estadoPrey(p, agora).zeni, 999999999, 'o rodapé mostra o saldo que paga o giro');
  assert.ok(acaoPrey(p, { operacao: 'novaLista' }, ctx).ok, 'Zeni infinito paga o giro');
  assert.equal(p.zeniReal, 100, 'saldo real intocado');
  p.godmodeOptions.zeniInfinite = false; p.zeni = p.zeniReal;
  assert.equal(estadoPrey(p, agora).zeni, 100, 'sem Zeni infinito, mostra o saldo real');
  assert.match(acaoPrey(p, { operacao: 'novaLista' }, ctx).reason, /Zeni insuficiente/, 'sem infinito vale o saldo real');
  p.zeniReal = p.zeni = 5000;
  assert.ok(acaoPrey(p, { operacao: 'novaLista' }, ctx).ok);
  assert.deepEqual([p.zeniReal, p.zeni], [3720, 3720], 'segundo giro pago: 1.280 Z do saldo real');
});

test('no jogo: matar um Guerreiro de Namek faz descer o tempo de uma prey de Oozaru', () => {
  const game = new Game({ populate: false, random: semente() });
  const p = game.addPlayer('p', 'P', { level: 100 }); p.stats = statsFor(100); p.hp = p.stats.hp; p.connected = true;
  p.prey.cards = 5; acaoPrey(p, { operacao: 'escolherDireto', tipo: 'oozaru' }, { random: game.random, agora });
  naHunt(game, p, 'media');
  for (let i = 0; i < 10; i++) game.tick(0.1);
  assert.equal(p.prey.slots[0].ativa.restante, PREY.duracao, 'antes de matar, pausado');
  const m = game.addMob('guerreiro', p.x + 40, p.y, 'media'); m.attackReady = Infinity;
  game.hit(p, m, 1e9);
  assert.ok(m.hp <= 0);
  for (let i = 0; i < 50; i++) game.tick(0.1);
  assert.ok(p.prey.slots[0].ativa.restante <= PREY.duracao - 4.9 && p.prey.slots[0].ativa.restante >= PREY.duracao - 5.1, String(p.prey.slots[0].ativa.restante));
});

test('trocar o bônus volta o tempo a 2 h; renovar com bônus novo gasta 1 card; só uma caixa de renovação por vez', () => {
  const { game, p, ctx } = cena(), t = 100;
  p.prey.cards = 3;
  acaoPrey(p, { operacao: 'escolher', indice: 0 }, ctx);
  p.prey.slots[0].ativa.restante = 1000;
  assert.ok(acaoPrey(p, { operacao: 'trocarBonus' }, ctx).ok);
  assert.equal(p.prey.slots[0].ativa.restante, PREY.duracao, 'o tempo recomeça');
  // Caixas: ligar uma desliga a outra.
  assert.ok(acaoPrey(p, { operacao: 'lock', ligado: true }, ctx).ok);
  assert.ok(acaoPrey(p, { operacao: 'autoBonus', ligado: true }, ctx).ok);
  assert.deepEqual([p.prey.slots[0].ativa.lock, p.prey.slots[0].ativa.autoBonus], [false, true]);
  assert.ok(acaoPrey(p, { operacao: 'lock', ligado: true }, ctx).ok);
  assert.deepEqual([p.prey.slots[0].ativa.lock, p.prey.slots[0].ativa.autoBonus], [true, false]);
  acaoPrey(p, { operacao: 'autoBonus', ligado: true }, ctx);
  // Ao acabar o tempo, renova a mesma criatura com bônus novo (estrelas não caem) por 1 card.
  const { tipo, estrelas, bonus: bonusAntes } = p.prey.slots[0].ativa;
  naHunt(game, p); p.ultimoAbate = t;
  const r = passarTempoPrey(p, PREY.duracao, game.random, t);
  assert.deepEqual(r, [{ slot: 0, renovou: true, bonusNovo: true, tipo }]);
  assert.equal(p.prey.slots[0].ativa.tipo, tipo);
  assert.ok(p.prey.slots[0].ativa.estrelas >= estrelas);
  assert.notEqual(p.prey.slots[0].ativa.bonus, bonusAntes, 'renovar com bônus novo também troca o tipo');
  assert.equal(p.prey.slots[0].ativa.restante, PREY.duracao);
  assert.equal(p.prey.cards, 1);
  assert.equal(estadoPrey(p, agora, t).slots[0].ativa.autoBonus, true);
  // A escolha fica salva.
  assert.equal(createPlayer('v', 'V', JSON.parse(JSON.stringify(exportPlayer(p)))).prey.slots[0].ativa.autoBonus, true);
  // Sem cards: a prey termina.
  p.prey.cards = 0;
  assert.equal(passarTempoPrey(p, PREY.duracao, game.random, t)[0].semCards, true);
  assert.equal(p.prey.slots[0].ativa, null);
});

test('2º slot: trancado até liberar; depois tem lista, giro grátis e preço próprios, sem repetir criatura do outro slot', () => {
  const { game, p, ctx } = cena(64);
  assert.equal(estadoPrey(p, agora).slots[1].bloqueado, true);
  assert.match(acaoPrey(p, { slot: 1, operacao: 'novaLista' }, ctx).reason, /Store/);
  assert.equal(acaoPrey(p, { slot: 2, operacao: 'novaLista' }, ctx).reason, 'Slot inválido.');
  // Dado do 2º slot sem liberar não dá bônus.
  p.prey.slots[1].ativa = { tipo: 'nail', bonus: 'xp', estrelas: 5, restante: 100, lock: false, autoBonus: false };
  assert.equal(bonusPrey(p, 'nail', 'xp'), 0);
  assert.equal(liberarSegundoSlotPrey(p, game.random), true);
  assert.equal(liberarSegundoSlotPrey(p, game.random), false, 'só libera uma vez');
  const [s0, s1] = p.prey.slots;
  assert.equal(s1.ativa, null, 'começa limpo');
  assert.equal(s1.lista.length, 3);
  assert.equal(s0.lista.filter(t => s1.lista.includes(t)).length, 0, 'listas sem criatura em comum');
  // Escolhe nos dois; a mesma criatura não entra nos dois slots.
  p.prey.cards = 10;
  assert.ok(acaoPrey(p, { slot: 0, operacao: 'escolherDireto', tipo: 'oozaru' }, ctx).ok);
  assert.match(acaoPrey(p, { slot: 1, operacao: 'escolherDireto', tipo: 'oozaru' }, ctx).reason, /outro slot/);
  assert.equal(p.prey.cards, 5, 'recusa não gasta card');
  assert.ok(!p.prey.slots[1].lista.includes('oozaru'), 'a lista do 2º slot não oferece a prey do 1º');
  assert.ok(acaoPrey(p, { slot: 1, operacao: 'escolher', indice: 0 }, ctx).ok);
  const tipo2 = p.prey.slots[1].ativa.tipo;
  assert.notEqual(tipo2, 'oozaru');
  // Bônus de cada slot vale para a sua criatura.
  p.prey.slots[1].ativa.bonus = 'xp';
  assert.equal(bonusPrey(p, tipo2, 'xp'), percentualPrey('xp', p.prey.slots[1].ativa.estrelas));
  // Giro grátis e preço por slot.
  p.zeni = 10000;
  assert.ok(acaoPrey(p, { slot: 1, operacao: 'novaLista' }, ctx).ok);
  assert.equal(p.zeni, 10000, 'grátis do 2º slot');
  assert.ok(acaoPrey(p, { slot: 1, operacao: 'novaLista' }, ctx).ok);
  assert.equal(p.zeni, 9360, 'pago do 2º slot');
  assert.ok(acaoPrey(p, { slot: 0, operacao: 'novaLista' }, ctx).ok);
  assert.equal(p.zeni, 9360, 'o 1º slot ainda tinha o grátis');
  const e = estadoPrey(p, agora);
  assert.deepEqual([e.slots[0].custoLista, e.slots[1].custoLista], [640, 1280]);
  // Tempo desce nos dois slots juntos.
  acaoPrey(p, { slot: 0, operacao: 'escolher', indice: 0 }, ctx); acaoPrey(p, { slot: 1, operacao: 'escolher', indice: 0 }, ctx);
  naHunt(game, p); p.ultimoAbate = 50; passarTempoPrey(p, 60, game.random, 50);
  assert.deepEqual(p.prey.slots.map(s => s.ativa.restante), [PREY.duracao - 60, PREY.duracao - 60]);
  // Fica salvo.
  const volta = createPlayer('v', 'V', JSON.parse(JSON.stringify(exportPlayer(p))));
  assert.equal(volta.prey.segundoSlot, true);
  assert.deepEqual(volta.prey.slots, p.prey.slots);
});

test('save da primeira versão (1 slot) vira o 1º slot', () => {
  const v = createPlayer('v', 'V', { prey: { ativa: { tipo: 'oozaru', bonus: 'xp', estrelas: 4, restante: 900, lock: true }, lista: [], proximoGratis: 123, girosPagos: 2 } });
  assert.equal(v.prey.segundoSlot, false);
  assert.deepEqual([v.prey.slots[0].ativa.tipo, v.prey.slots[0].ativa.lock, v.prey.slots[0].proximoGratis, v.prey.slots[0].girosPagos], ['oozaru', true, 123, 2]);
  assert.equal(v.prey.slots[1].ativa, null);
});

test('Store: o 2º slot custa 200 moedas, libera o slot do personagem e não vende duas vezes', () => {
  const { game, p } = cena();
  p.personagemId = 'c1';
  const conta = { id: 'a1', premium: { saldo: 450 } }, loja = new EconomiaPremium({ ambiente: 'development', agora: () => agora });
  const produto = loja.estado(conta, p).produtos.find(x => x.id === 'prey-slot');
  assert.equal(produto.preco, PREY.precoSlot);
  assert.equal(produto.preco, 200);
  const q = loja.preparar(conta, p, 'prey-slot'); assert.ok(q.ok, q.reason);
  assert.ok(loja.confirmar(conta, p, q.cotacao.id).ok);
  assert.equal(loja.carteira(conta).saldo, 250);
  assert.equal(p.prey.segundoSlot, true);
  assert.equal(p.prey.slots[1].lista.length, 3);
  assert.equal(estadoPrey(p, agora).slots[1].bloqueado, false);
  assert.match(loja.preparar(conta, p, 'prey-slot').reason, /já liberou/);
  assert.match(loja.estado(conta, p).produtos.find(x => x.id === 'prey-slot').impedimento, /já liberou/);
  // Outro personagem da conta continua com o slot trancado.
  const outro = game.addPlayer('q', 'Q', { level: 10 });
  assert.equal(outro.prey.segundoSlot, false);
});

// Confere no jogo, com abates de verdade, que os 4 bônus chegam ao personagem em cada um dos dois slots.
test('os 4 bônus chegam ao personagem nos dois slots (dano, dano recebido, XP e loot em abate real)', () => {
  for (const slot of [0, 1]) {
    let sorte = 0.99;
    const game = new Game({ populate: false, random: () => sorte });
    const p = game.addPlayer('p', 'P', { level: 300 }); p.stats = { ...statsFor(300), hp: 1e9 }; p.hp = p.stats.hp; p.connected = true;
    liberarSegundoSlotPrey(p, game.random);
    naHunt(game, p); const c = { x: p.x - 300, y: p.y };
    const outro = 1 - slot, tipo = 'oozaru';
    // O outro slot fica com outra criatura, com o mesmo bônus, para provar que não vaza para o Oozaru.
    const prey = (bonus, estrelas = 10) => {
      p.prey.slots[slot].ativa = { tipo, bonus, estrelas, restante: 100, lock: false, autoBonus: false };
      p.prey.slots[outro].ativa = { tipo: 'nail', bonus, estrelas: 10, restante: 100, lock: false, autoBonus: false };
    };
    const semPrey = () => { p.prey.slots[slot].ativa = null; p.prey.slots[outro].ativa = null; };
    const golpe = () => { const m = game.addMob(tipo, c.x + 300, c.y, 'vegeta-lava'); m.hp = m.maxHp = 1e9; game.hit(p, m, 1000); return 1e9 - m.hp; };
    const recebido = () => { const m = game.addMob(tipo, c.x + 300, c.y, 'vegeta-lava'); p.hp = p.stats.hp; p.dashUntil = 0; p.barrierUntil = 0; game.hit(m, p, 1000); return p.stats.hp - p.hp; };
    const abate = () => {
      const m = game.addMob(tipo, c.x + 330, c.y, 'vegeta-lava'); m.attackReady = Infinity;
      const xp = p.xp, sementes = p.inventory.seed15 ?? 0;
      game.hit(p, m, 1e12); assert.ok(m.hp <= 0, 'o mob morreu');
      return { xp: p.xp - xp, sementes: (p.inventory.seed15 ?? 0) - sementes };
    };

    semPrey();
    const [danoBase, recebidoBase] = [golpe(), recebido()];
    assert.ok(danoBase > 0 && recebidoBase > 0, 'os golpes acertam');
    prey('dano');
    assert.equal(golpe(), Math.round(danoBase * 1.25), 'slot ' + (slot + 1) + ': dano +25%');
    prey('reducao');
    // O jogo arredonda o dano depois da defesa: aceita 1 ponto de diferença.
    assert.ok(Math.abs(recebido() - recebidoBase * 0.7) <= 1, 'slot ' + (slot + 1) + ': dano recebido −30%');

    semPrey(); p.xp = 0;
    const xpBase = abate().xp;
    prey('xp'); p.xp = 0;
    assert.ok(xpBase > 0);
    assert.equal(abate().xp, Math.round(xpBase * 1.4), 'slot ' + (slot + 1) + ': XP +40% no abate');

    // Semente 15% cai com 0,8%: com a sorte fixa em 0,9%, só cai com o +40% de loot da prey.
    sorte = 0.009; semPrey();
    assert.equal(abate().sementes, 0, 'sem prey não cai');
    prey('loot');
    assert.equal(abate().sementes, 1, 'slot ' + (slot + 1) + ': com prey de loot cai');
    prey('xp');
    assert.equal(abate().sementes, 0, 'bônus de XP não mexe no loot');
  }
});

test('acompanhar o tempo na tela: liga e desliga para a prey toda, fica salvo e chega no snapshot', () => {
  const { game, p, ctx } = cena();
  assert.equal(game.snapshot(p.id).self.prey.acompanhar, false, 'começa desligado');
  assert.ok(acaoPrey(p, { operacao: 'acompanhar', ligado: true }, ctx).ok);
  assert.equal(game.snapshot(p.id).self.prey.acompanhar, true);
  // Vale mesmo com o 2º slot trancado (não depende de slot).
  assert.ok(acaoPrey(p, { operacao: 'acompanhar', ligado: true, slot: 1 }, ctx).ok);
  assert.equal(createPlayer('v', 'V', JSON.parse(JSON.stringify(exportPlayer(p)))).prey.acompanhar, true);
  assert.ok(acaoPrey(p, { operacao: 'acompanhar', ligado: false }, ctx).ok);
  assert.equal(p.prey.acompanhar, false);
});

test('Store: pacote credita o personagem mesmo com a mochila cheia', () => {
  const { p } = cena();
  p.personagemId = 'c1';
  const conta = { id: 'a1', premium: { saldo: 450 } }, loja = new EconomiaPremium({ ambiente: 'development', agora: () => agora });
  const produto = loja.estado(conta, p).produtos.find(x => x.id === 'prey-cards-10');
  assert.deepEqual([produto.preco, produto.cardsPrey, produto.categoria], [100, 10, 'beneficios']);
  assert.equal(produto.maxQuantidade, 4, 'com 450 moedas cabem 4 pacotes');
  const comprar = qtd => { const q = loja.preparar(conta, p, 'prey-cards-10', qtd); if (!q.ok) return q; return loja.confirmar(conta, p, q.cotacao.id); };
  assert.ok(comprar(1).ok);
  assert.deepEqual([p.prey.cards, loja.carteira(conta).saldo], [10, 350]);
  assert.ok(p.slots.every(s => s?.item !== 'prey-card'));
  assert.equal(p.inventory['prey-card'], undefined);
  assert.ok(comprar(3).ok, 'vários pacotes de uma vez');
  assert.deepEqual([p.prey.cards, loja.carteira(conta).saldo], [40, 50]);
  assert.match(comprar(1).reason, /Saldo premium insuficiente/);
  conta.premium.saldo = 1000;
  p.stats.capacity = 0;
  p.slots.fill({ item:'food', quantidade:1 });
  const inventario = { ...p.inventory }, slots = p.slots.slice();
  const proposta = loja.preparar(conta, p, 'prey-cards-10', 2);
  assert.ok(proposta.ok);
  assert.ok(loja.confirmar(conta, p, proposta.cotacao.id).ok);
  assert.equal(loja.confirmar(conta, p, proposta.cotacao.id).repetida, true);
  assert.deepEqual([p.prey.cards, loja.carteira(conta).saldo], [60, 800]);
  assert.deepEqual(p.inventory, inventario);
  assert.deepEqual(p.slots, slots);
});

test('Prey Cards antigos da mochila e do Mercado viram saldo uma única vez', () => {
  const game = new Game({ populate:false });
  game.mercado.restaurar({ ofertas:[{
    id:'oferta-1', vendedorId:'personagem-antigo', vendedor:'P', item:PREY.card, quantidade:7, preco:20, criadoEm:1,
  }] });
  assert.deepEqual(game.mercado.publico().ofertas, []);
  const p = game.addPlayer('p', 'P', {
    mercadoId:'personagem-antigo', inventory:{ [PREY.card]:4 }, slots:[{ item:PREY.card, quantidade:4 }],
  });
  assert.equal(p.prey.cards, 11);
  assert.equal(p.inventory[PREY.card], undefined);
  assert.ok(p.slots.every(s => s?.item !== PREY.card));
  assert.deepEqual(game.mercado.exportar().ofertas, []);
  const volta = game.addPlayer('volta', 'P', exportPlayer(p));
  assert.equal(volta.prey.cards, 11);
});
