import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar, naZonaSegura, idSalaInfernal, SALA_INFERNAL, areaPorId, areaDaSalaSelo } from '../public/shared/nucleo/config.mjs';
import { mobStats } from '../public/shared/nucleo/enemies.mjs';
import { createPlayer, exportPlayer } from '../public/shared/nucleo/characters.mjs';
import { PASSAGEM_INFERNAL, forjarPassagem } from '../public/shared/sistemas/passagem-infernal.mjs';
import { META_ANDROIDES, ID_TASK_ANDROIDES } from '../public/shared/sistemas/saga-androides.mjs';
import { NOVOS_ITENS, dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { ITENS_NEGOCIAVEIS } from '../public/shared/sistemas/itens-negociaveis.mjs';
import { criarBestiario } from '../public/shared/sistemas/bestiario.mjs';
import { CHEFES_PESSOAIS_BESTIARIO } from '../public/shared/sistemas/progresso-bestiario.mjs';

// Passagem Infernal (pedido de 20/12/2026): C17 Infernal (50%) → 5 Fragmentos do Inferno → Passagem no Dr. Brief →
// Super C17 só para quem usou, na Sala Infernal. A task do C17 Infernal fica repetível, com recompensa só na 1ª vez.
const P = PASSAGEM_INFERNAL;

function noDrBrief(itens = {}, zeni = 1e6) {
  const game = new Game({ populate: false });
  const p = game.addPlayer('p', 'P', { level: 100 }); p.connected = true;
  p.planet = 'terra'; p.area = null; p.x = 1480; p.y = 2060; p.zeni = zeni;
  Object.assign(p.inventory, itens);
  return p;
}

// Quem usa a passagem fica numa zona segura (por padrão, o quadrado de chegada das Montanhas Nevadas).
function pronto(area = 'terra-neve', passagens = 1, level = 120) {
  const game = new Game({ populate: false });
  const p = game.addPlayer('p', 'Goku', { level }); p.connected = true;
  game.levar(p, lugar(area)); p.seguroAte = 0;
  p.x += 15; p.y += 10;
  if (passagens) p.inventory[P.passagem] = passagens;
  const chefe = () => [...game.mobs.values()].find(m => m.infernal && m.dono === p.id);
  const mensagens = () => game.events.filter(e => e.type === 'message' && e.playerId === p.id).map(e => e.text);
  const sincronizar = () => { game.proximaSincroniaSaga = 0; game.sincronizarChefesPessoais(); };
  const usar = () => { const r = game.action(p.id, { type: 'usarPassagem' }); if (r.ok) p.seguroAte = 0; return r; };
  return { game, p, chefe, mensagens, sincronizar, usar };
}

test('itens: Fragmento do Inferno e Passagem Infernal no catálogo, negociáveis e sem venda ao NPC', () => {
  assert.equal(NOVOS_ITENS[P.fragmento].nome, 'Fragmento do Inferno');
  assert.equal(NOVOS_ITENS[P.passagem].nome, 'Passagem Infernal');
  assert.equal(NOVOS_ITENS[P.fragmento].precoNpc, null);
  assert.equal(NOVOS_ITENS[P.passagem].precoNpc, null);
  assert.ok(ITENS_NEGOCIAVEIS[P.fragmento] && ITENS_NEGOCIAVEIS[P.passagem]);
  assert.equal(P.chanceFragmento, 0.5);
  assert.equal(P.fragmentosPorPassagem, 5);
  // O Bestiário do C17 Infernal mostra o fragmento com 50%.
  const ficha = criarBestiario(CHEFES_PESSOAIS_BESTIARIO).find(f => f.tipo === 'c17Infernal');
  assert.equal(ficha.drops.find(d => d.item === P.fragmento)?.chance, 0.5);
});

test('Dr. Brief forja 5 fragmentos + zeni numa passagem; sem fragmentos, zeni ou fora do Dr. Brief não forja', () => {
  const p = noDrBrief({ [P.fragmento]: P.fragmentosPorPassagem * 2 + 3 });
  const r = forjarPassagem(p, { quantidade: 2 });
  assert.equal(r.ok, true);
  assert.equal(p.inventory[P.passagem], 2);
  assert.equal(p.inventory[P.fragmento], 3);
  assert.equal(p.zeni, 1e6 - P.zeniPorPassagem * 2);
  assert.equal(forjarPassagem(p).ok, false, 'faltam fragmentos');
  assert.equal(p.inventory[P.passagem], 2, 'nada muda na falha');
  const pobre = noDrBrief({ [P.fragmento]: P.fragmentosPorPassagem }, P.zeniPorPassagem - 1);
  assert.equal(forjarPassagem(pobre).ok, false, 'falta zeni');
  assert.equal(pobre.inventory[P.fragmento], P.fragmentosPorPassagem, 'nada é gasto na falha');
  assert.equal(pobre.inventory[P.passagem], undefined);
  const longe = noDrBrief({ [P.fragmento]: P.fragmentosPorPassagem }); longe.x += 2000;
  assert.equal(forjarPassagem(longe).ok, false);
  for (const quantidade of [0, 11, 1.5, '1']) assert.equal(forjarPassagem(noDrBrief({ [P.fragmento]: 999 }), { quantidade }).ok, false);
});

test('usar a passagem na zona segura leva à Sala Infernal, só do jogador, com o Super C17 da força dele', () => {
  const { game, p, chefe, usar } = pronto('terra-neve', 1, 400);
  assert.equal(naZonaSegura(p), true);
  assert.equal(usar().ok, true);
  assert.equal(p.area, idSalaInfernal('p'));
  assert.equal(p.planet, SALA_INFERNAL.planet);
  assert.equal(areaPorId(p.area).name, 'Sala Infernal');
  assert.equal(areaDaSalaSelo(p.area), true, 'segue as regras da Sala do Selo');
  assert.equal(p.inventory[P.passagem], undefined, 'a passagem foi gasta');
  assert.equal(naZonaSegura(p), false, 'na sala se luta');
  const m = chefe(), esperado = mobStats('superC17', 'terra-neve');
  assert.equal(m.type, 'superC17');
  assert.deepEqual([m.level, m.hp, m.maxHp, m.attack, m.defesa], [esperado.level, esperado.hp, esperado.hp, esperado.attack, esperado.defesa]);
  assert.equal(m.area, p.area);
  // Outro jogador que também usa a passagem vai para a sala dele, sem ver o chefe do primeiro.
  const outro = game.addPlayer('o', 'Vegeta', { level: 120 }); outro.connected = true; game.levar(outro, lugar('terra-neve'));
  outro.inventory[P.passagem] = 1; assert.equal(game.action('o', { type: 'usarPassagem' }).ok, true);
  assert.notEqual(outro.area, p.area);
  assert.equal(game.mesmoLugar(outro, m), false);
  assert.ok(!game.snapshot('o').mobs.some(x => x.id === m.id));
  assert.ok(game.snapshot('p').mobs.some(x => x.id === m.id));
  assert.equal(game.snapshot('p').self.salaSelo.tipo, 'infernal');
  assert.ok(game.snapshot('p').self.salaSelo.restante > 0);
});

test('não usa sem passagem, fora da zona segura, na Sala de Treino nem já dentro de uma sala de chefe', () => {
  assert.equal(pronto('terra-neve', 0).usar().ok, false, 'sem passagem');
  const fora = pronto('terra-neve'); fora.p.x += 400;
  assert.equal(naZonaSegura(fora.p), false);
  assert.equal(fora.usar().ok, false, 'fora da zona segura');
  assert.equal(fora.p.inventory[P.passagem], 1);
  assert.equal(pronto('terra').usar().ok, true, 'na cidade da Terra usa');
  const treino = pronto('terra'); treino.p.salaTreino = { retorno: 'terra' };
  assert.equal(treino.usar().ok, false, 'Sala de Treino');
  const duas = pronto('terra-neve', 2);
  assert.equal(duas.usar().ok, true);
  assert.equal(duas.usar().ok, false, 'já na Sala Infernal');
  assert.equal(duas.p.inventory[P.passagem], 1, 'a segunda passagem não foi gasta');
  // Na Sala do Selo (Jarra Selada) também não.
  const jarra = pronto('terra-neve'); jarra.p.inventory['jarra-selada'] = 1;
  assert.equal(jarra.game.action('p', { type: 'abrirJarra' }).ok, true);
  assert.equal(jarra.usar().ok, false, 'já na Sala do Selo');
  assert.equal(jarra.p.inventory[P.passagem], 1);
});

test('vencer: conta na ficha do Super C17 das Montanhas Nevadas e volta ao ponto onde usou a passagem', () => {
  const { game, p, chefe, usar, sincronizar, mensagens } = pronto('terra-neve', 1, 400);
  const antes = { area: p.area, x: p.x, y: p.y };
  usar();
  const m = chefe();
  game.hit(p, m, 1e12, { ignorarEsquiva: true });
  assert.equal(game.mobs.has(m.id), false);
  assert.equal(p.bestiarioAbates['terra-neve:superC17'], 1);
  assert.equal(p.sagaAndroides.superVencidos, 1, 'conta no Bosstiário do Super C17');
  assert.equal(p.bossKills, 1);
  assert.ok(mensagens().some(t => t.includes('O Super C17 foi derrotado! Você volta em')));
  sincronizar();
  assert.equal(p.area, idSalaInfernal('p'), 'ainda na sala logo após vencer');
  game.time += P.voltaAposVitoria; sincronizar();
  assert.deepEqual({ area: p.area, x: p.x, y: p.y }, antes);
  assert.equal(p.salaSelo, null);
});

test('morrer, o tempo acabar, sair pelo portal ou desconectar: a passagem se perde e o jogador volta', () => {
  for (const caso of ['morrer', 'tempo', 'portal', 'desconectar']) {
    const { game, p, chefe, usar, sincronizar, mensagens } = pronto('terra-neve');
    const antes = { area: p.area, x: p.x, y: p.y };
    usar();
    const m = chefe();
    if (caso === 'morrer') { p.hp = 0; sincronizar(); }
    if (caso === 'tempo') { game.time += P.duracao; sincronizar(); }
    if (caso === 'portal') { Object.assign(p, SALA_INFERNAL.saida); assert.equal(game.action('p', { type: 'portal', destino: 'terra-neve' }).ok, true); }
    if (caso === 'desconectar') { p.connected = false; game.tick(0.05); }
    assert.equal(game.mobs.has(m.id), false, caso);
    assert.equal(p.salaSelo, null, caso);
    assert.equal(p.area, antes.area, caso);
    assert.deepEqual([p.x, p.y], [antes.x, antes.y], caso);
    if (caso !== 'desconectar') assert.ok(mensagens().some(t => t.includes('Super C17') && t.includes('a passagem se perdeu')), caso);
  }
  const { game, chefe, usar, sincronizar } = pronto('terra-neve'); usar();
  game.time += P.duracao - 5; sincronizar();
  assert.ok(chefe(), 'ainda dentro do tempo e vivo: continua');
});

test('no God Mode o Super C17 da passagem é de teste e não conta', () => {
  const { game, p, chefe, usar } = pronto('terra-neve');
  game.action(p.id, { type: 'godmode', enabled: true });
  p.inventory[P.passagem] = 1;
  usar();
  const m = chefe(); assert.equal(m.teste, true);
  game.hit(p, m, 1e12, { ignorarEsquiva: true });
  assert.equal(p.bestiarioAbates['terra-neve:superC17'], undefined);
  assert.equal(p.sagaAndroides.superVencidos, 0);
});

// Task da Saga dos Androides até o C17 Infernal aparecer para o jogador.
const missao = (g, p) => g.snapshot(p.id).self.missoes.find(m => m.id === ID_TASK_ANDROIDES);
function ateOInfernal(g, p) {
  assert.equal(g.action(p.id, { type: 'aceitarMissao', id: ID_TASK_ANDROIDES }).ok, true);
  p.sagaAndroides.contagens.androide16 = META_ANDROIDES - 1;
  const mob = [...g.mobs.values()].find(m => m.type === 'androide17' && m.area === 'terra-neve' && !m.dono);
  mob.hp = mob.maxHp; p.x = mob.x; p.y = mob.y; assert.equal(g.hit(p, mob, 1e9), true);
  g.proximaSincroniaSaga = 0; g.tick(.01);
  const inf = [...g.mobs.values()].find(m => m.dono === p.id && m.type === 'c17Infernal');
  assert.ok(inf, 'o C17 Infernal apareceu');
  return inf;
}

test('o C17 Infernal deixa cair o Fragmento do Inferno em 50% (sem bônus de loot)', () => {
  for (const [sorte, cai] of [[0.49, true], [0.5, false]]) {
    const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 700 }); p.connected = true;
    g.levar(p, lugar('terra-neve'));
    const inf = ateOInfernal(g, p);
    g.random = () => sorte;
    p.x = inf.x; p.y = inf.y; assert.equal(g.hit(p, inf, 1e12, { ignorarEsquiva: true }), true);
    assert.equal(p.inventory[P.fragmento] ?? 0, cai ? 1 : 0, 'sorte ' + sorte);
  }
});

test('task repetível: aceita de novo, pede os 5.000 androides outra vez e só a 1ª vez dá recompensa', () => {
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 700 }); p.connected = true;
  g.levar(p, lugar('terra-neve'));
  let inf = ateOInfernal(g, p);
  p.x = inf.x; p.y = inf.y; g.hit(p, inf, 1e12, { ignorarEsquiva: true });
  assert.equal(missao(g, p).estado, 'concluida');
  assert.equal(g.action(p.id, { type: 'aceitarMissao', id: ID_TASK_ANDROIDES }).ok, false, 'antes do resgate não repete');
  const zeni = p.zeni;
  assert.equal(g.action(p.id, { type: 'resgatarMissao', id: ID_TASK_ANDROIDES }).ok, true);
  assert.equal(p.zeni, zeni + 1500, 'recompensa da 1ª vez');
  // Depois do resgate: disponível de novo, sem recompensa, e nada conta até aceitar.
  assert.equal(missao(g, p).estado, 'disponivel');
  assert.deepEqual(missao(g, p).recompensa, {});
  assert.equal(p.sagaAndroides.aceita, false);
  // Repetição: as contagens começam do zero.
  inf = ateOInfernal(g, p);
  assert.equal(missao(g, p).estado, 'andamento');
  p.x = inf.x; p.y = inf.y; g.hit(p, inf, 1e12, { ignorarEsquiva: true });
  assert.equal(p.sagaAndroides.infernalVencidos, 2);
  assert.equal(missao(g, p).estado, 'disponivel', 'repetição concluída volta a ficar disponível');
  // O abate em si dá o zeni do chefe; a recompensa da task (1.500 Z) não vem de novo.
  const zeniAposAbate = p.zeni;
  assert.equal(g.action(p.id, { type: 'resgatarMissao', id: ID_TASK_ANDROIDES }).ok, false, 'sem 2ª recompensa');
  assert.equal(p.zeni, zeniAposAbate);
  g.proximaSincroniaSaga = 0; g.tick(.01);
  assert.equal([...g.mobs.values()].find(m => m.dono === p.id && m.type === 'c17Infernal'), undefined, 'não volta sem aceitar');
  assert.equal(p.sagaAndroides.venceuInfernal, true, 'o Super C17 continua liberado na hunt');
  // Fica salvo.
  const volta = createPlayer('p2', 'Goku', exportPlayer(p), 1000);
  assert.equal(volta.sagaAndroides.infernalVencidos, 2);
  assert.equal(volta.sagaAndroides.aceita, false);
});

test('save de quem já resgatou antes do repetível: a task fica disponível e o C17 Infernal não aparece sozinho', () => {
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 700 }); p.connected = true;
  const salvo = exportPlayer(p);
  // Como ficava antes: aceita para sempre, metas cumpridas, Infernal vencido e recompensa resgatada.
  salvo.sagaAndroides = { aceita: true, contagens: { androide18: 0, androide17: 0, androide16: META_ANDROIDES }, venceuInfernal: true, resgatada: true, superVencidos: 3 };
  const q = g.addPlayer('q', 'Goku', salvo); q.connected = true;
  g.levar(q, lugar('terra-neve'));
  assert.equal(q.sagaAndroides.aceita, false);
  assert.equal(q.sagaAndroides.superVencidos, 3);
  g.proximaSincroniaSaga = 0; g.tick(.01);
  assert.equal([...g.mobs.values()].find(m => m.dono === q.id && m.type === 'c17Infernal'), undefined);
  assert.equal(missao(g, q).estado, 'disponivel');
  assert.equal(g.action(q.id, { type: 'aceitarMissao', id: ID_TASK_ANDROIDES }).ok, true);
  assert.equal(q.sagaAndroides.contagens.androide16, 0, 'a repetição começa do zero');
});

test('drops do Super C17: Núcleo da Forja 3% e Poção de XP +10% 2%, que entra na mochila', () => {
  const drops = Object.fromEntries(dropsEspecificos('superC17').map(d => [d.item, d]));
  assert.equal(drops['nucleo-forja'].chance, 0.03);
  assert.equal(drops['pocao-xp-10'].chance, 0.02);
  assert.equal(drops['pocao-xp-10'].nome, 'Poção de XP · +10%');
  assert.equal(drops['luvas-super-c17'].chance, 0.05);
  assert.equal(drops['prey-card'], undefined);
  // Com a sorte toda a favor, o Super C17 da passagem entrega a poção e o núcleo na mochila.
  const { game, p, chefe, usar } = pronto('terra-neve', 1, 400);
  usar(); game.random = () => 0;
  game.hit(p, chefe(), 1e12, { ignorarEsquiva: true });
  assert.equal(p.inventory['pocao-xp-10'], 1);
  assert.equal(p.inventory['nucleo-forja'], 1);
});

test('Fragmento do Inferno: o C17 Infernal invocado pelo God Mode também derruba, e nenhum outro monstro derruba', async () => {
  const { spawnPoints, CHEFES_TESTE } = await import('../public/shared/nucleo/enemies.mjs');
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 900 }); p.connected = true;
  g.levar(p, lugar('terra-neve'));
  g.action(p.id, { type: 'godmode', enabled: true });
  assert.equal(g.action(p.id, { type: 'godmodeSpawnBoss', boss: 'c17Infernal' }).ok, true);
  const inf = [...g.mobs.values()].find(m => m.dono === p.id && m.type === 'c17Infernal');
  assert.equal(inf.teste, true);
  g.random = () => 0; p.x = inf.x; p.y = inf.y;
  g.hit(p, inf, 1e14, { ignorarEsquiva: true });
  assert.equal(p.inventory[P.fragmento], 1, 'o chefe de teste também derruba');
  // Com a sorte toda a favor (todo drop sai), só o C17 Infernal derruba o fragmento.
  const tipos = new Set([...spawnPoints(() => .5)].map(s => s.type));
  for (const b of CHEFES_TESTE) tipos.add(b.type);
  tipos.delete('c17Infernal');
  for (const tipo of tipos) {
    const g2 = new Game({ populate: false }), q = g2.addPlayer('q', 'Goku', { level: 900 }); q.connected = true;
    g2.levar(q, lugar('terra-neve')); q.seguroAte = 0; q.x += 400; g2.random = () => 0;
    const m = g2.addMob(tipo, q.x + 30, q.y, 'terra-neve'); m.instancia = q.id; m.dono = q.id;
    g2.hit(q, m, 1e14, { ignorarEsquiva: true });
    assert.equal(q.inventory[P.fragmento], undefined, tipo + ' não derruba o fragmento');
  }
});

test('painel de Missões: a task mostra o caminho até o Super C17, com os fragmentos e as passagens da mochila', () => {
  const g = new Game({ now: 1000 }), p = g.addPlayer('p', 'Goku', { level: 700 }); p.connected = true;
  let c = missao(g, p).caminho;
  assert.equal(c.titulo, 'Como enfrentar o Super C17');
  assert.equal(c.passos.length, 4);
  assert.match(c.passos[1], /Fragmento do Inferno \(50%\)/);
  assert.match(c.passos[2], /5 fragmentos.*Dr\. Brief \(10\.000 Z\)/);
  assert.match(c.passos[3], /Sala Infernal/);
  assert.deepEqual([c.fragmentos, c.meta, c.passagens], [0, 5, 0]);
  assert.match(c.nota, /só da primeira vez/);
  p.inventory[P.fragmento] = 3; p.inventory[P.passagem] = 2;
  c = missao(g, p).caminho;
  assert.deepEqual([c.fragmentos, c.passagens], [3, 2]);
  // Depois do resgate: a nota fala da repetição e de quantas vezes venceu o C17 Infernal.
  Object.assign(p.sagaAndroides, { venceuInfernal: true, resgatada: true, aceita: false, infernalVencidos: 3 });
  assert.match(missao(g, p).caminho.nota, /Task repetível.*vencido 3 vezes/);
});
