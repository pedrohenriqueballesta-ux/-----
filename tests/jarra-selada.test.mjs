import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar, naZonaSegura, idSalaSelo, SALA_SELO } from '../public/shared/nucleo/config.mjs';
import { mobStats } from '../public/shared/nucleo/enemies.mjs';
import { JARRA_SELADA, selarJarra, huntDaForca } from '../public/shared/sistemas/jarra-selada.mjs';
import { NOVOS_ITENS, dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { ITENS_NEGOCIAVEIS } from '../public/shared/sistemas/itens-negociaveis.mjs';

// Jarra Selada (pedido de 19/12/2026): Fragmentos de Selo → Jarra no Dr. Brief → Rei Piccolo BOSS só para quem abriu, na Sala do Selo.
const J = JARRA_SELADA;

function noDrBrief(itens = {}, zeni = 1e6) {
  const game = new Game({ populate: false });
  const p = game.addPlayer('p', 'P', { level: 100 }); p.connected = true;
  p.planet = 'terra'; p.area = null; p.x = 1480; p.y = 2060; p.zeni = zeni;
  Object.assign(p.inventory, itens);
  return p;
}

// Quem abre a jarra fica numa zona segura (por padrão, o quadrado de chegada do Campo de Batalha).
function pronto(area = 'media', jarras = 1, level = 120) {
  const game = new Game({ populate: false });
  const p = game.addPlayer('p', 'Goku', { level }); p.connected = true;
  game.levar(p, area === 'terra' ? lugar('terra') : lugar(area)); p.seguroAte = 0;
  p.x += 15; p.y += 10;
  if (jarras) p.inventory[J.jarra] = jarras;
  const chefe = () => [...game.mobs.values()].find(m => m.jarra && m.dono === p.id);
  const mensagens = () => game.events.filter(e => e.type === 'message' && e.playerId === p.id).map(e => e.text);
  const sincronizar = () => { game.proximaSincroniaSaga = 0; game.sincronizarChefesPessoais(); };
  // Na sala, sem a proteção de chegada, para o teste poder bater logo.
  const abrir = () => { const r = game.action(p.id, { type: 'abrirJarra' }); if (r.ok) p.seguroAte = 0; return r; };
  return { game, p, chefe, mensagens, sincronizar, abrir };
}

test('itens: fragmento e jarra no catálogo, negociáveis, a jarra sem venda ao NPC', () => {
  assert.equal(NOVOS_ITENS[J.fragmento].nome, 'Fragmento de Selo');
  assert.equal(NOVOS_ITENS[J.jarra].nome, 'Jarra Selada');
  assert.equal(NOVOS_ITENS[J.jarra].precoNpc, null);
  assert.ok(ITENS_NEGOCIAVEIS[J.fragmento] && ITENS_NEGOCIAVEIS[J.jarra]);
  const drops = Object.fromEntries(dropsEspecificos(J.chefe).map(d => [d.item, d.chance]));
  assert.equal(drops['nucleo-forja'], 0.03, 'Núcleo da Forja: 3% como todo chefe (20/12/2026)');
  assert.equal(drops['prey-card'], undefined, 'o Prey Card só vem da recompensa diária e da Store (20/12/2026)');
});

test('Dr. Brief sela 20 fragmentos + zeni numa jarra; sem fragmentos, zeni ou fora do Dr. Brief não sela', () => {
  const p = noDrBrief({ [J.fragmento]: J.fragmentosPorJarra * 2 + 3 });
  const r = selarJarra(p, { quantidade: 2 });
  assert.equal(r.ok, true);
  assert.equal(p.inventory[J.jarra], 2);
  assert.equal(p.inventory[J.fragmento], 3);
  assert.equal(p.zeni, 1e6 - J.zeniPorJarra * 2);
  assert.equal(selarJarra(p).ok, false, 'faltam fragmentos');
  const pobre = noDrBrief({ [J.fragmento]: J.fragmentosPorJarra }, J.zeniPorJarra - 1);
  assert.equal(selarJarra(pobre).ok, false, 'falta zeni');
  assert.equal(pobre.inventory[J.fragmento], J.fragmentosPorJarra, 'nada é gasto na falha');
  const longe = noDrBrief({ [J.fragmento]: J.fragmentosPorJarra }); longe.x += 2000;
  assert.equal(selarJarra(longe).ok, false);
  for (const quantidade of [0, 11, 1.5, '1']) assert.equal(selarJarra(noDrBrief({ [J.fragmento]: 999 }), { quantidade }).ok, false);
});

test('abrir a jarra na zona segura leva à Sala do Selo, só do jogador, com o Rei Piccolo BOSS', () => {
  const { game, p, chefe, abrir } = pronto('media');
  assert.equal(naZonaSegura(p), true);
  assert.equal(abrir().ok, true);
  assert.equal(p.area, idSalaSelo('p'));
  assert.equal(p.planet, SALA_SELO.planet);
  assert.equal(p.inventory[J.jarra], undefined, 'a jarra foi gasta');
  assert.equal(naZonaSegura(p), false, 'na sala se luta');
  const m = chefe();
  assert.equal(m.name, 'Rei Piccolo BOSS');
  assert.equal(m.area, p.area);
  // Outro jogador que também abre a jarra vai para a sala dele, sem ver o chefe do primeiro.
  const outro = game.addPlayer('o', 'Vegeta', { level: 120 }); outro.connected = true; game.levar(outro, lugar('media'));
  outro.inventory[J.jarra] = 1; assert.equal(game.action('o', { type: 'abrirJarra' }).ok, true);
  assert.notEqual(outro.area, p.area);
  assert.equal(game.mesmoLugar(outro, m), false);
  assert.ok(!game.snapshot('o').mobs.some(x => x.id === m.id));
  assert.ok(game.snapshot('p').mobs.some(x => x.id === m.id && x.chefe));
  assert.ok(game.snapshot('p').self.salaSelo.restante > 0);
});

test('a força do chefe é a da hunt do nível de quem abre, não a do lugar onde abriu', () => {
  assert.equal(huntDaForca(5).id, 'inicial');
  assert.equal(huntDaForca(455).id, 'dificil');
  assert.equal(huntDaForca(1000).id, 'vegeta-cratera');
  for (const [nivel, area] of [[30, 'media'], [455, 'media'], [455, 'terra'], [999, 'terra-montanhas']]) {
    const { chefe, abrir } = pronto(area, 1, nivel);
    assert.equal(abrir().ok, true, nivel + ' em ' + area);
    const m = chefe(), esperado = mobStats(J.chefe, huntDaForca(nivel).id);
    assert.deepEqual([m.level, m.hp, m.maxHp, m.attack, m.defesa, m.xp], [esperado.level, esperado.hp, esperado.hp, esperado.attack, esperado.defesa, esperado.xp], nivel + ' em ' + area);
  }
  // Nível 999 abrindo no Vale da Cachoeira enfrenta o chefe da Grande Cratera.
  const alto = pronto('terra-montanhas', 1, 999); alto.abrir();
  assert.equal(alto.chefe().level, 1000);
});

test('não abre sem jarra, fora da zona segura, na Sala de Treino nem já dentro da Sala do Selo', () => {
  assert.equal(pronto('media', 0).abrir().ok, false, 'sem jarra');
  const fora = pronto('media'); fora.p.x += 400;
  assert.equal(naZonaSegura(fora.p), false);
  assert.equal(fora.abrir().ok, false, 'fora da zona segura');
  assert.equal(fora.p.inventory[J.jarra], 1);
  assert.equal(pronto('terra').abrir().ok, true, 'na cidade da Terra abre');
  assert.equal(pronto('vila').abrir().ok, true, 'na Vila Namekiana abre');
  const treino = pronto('terra'); treino.p.salaTreino = { retorno: 'terra' };
  assert.equal(treino.abrir().ok, false, 'Sala de Treino');
  const duas = pronto('media', 2);
  assert.equal(duas.abrir().ok, true);
  assert.equal(duas.abrir().ok, false, 'já na Sala do Selo');
  assert.equal(duas.p.inventory[J.jarra], 1, 'a segunda jarra não foi gasta');
});

test('vencer: conta no Bosstiário numa ficha só e volta ao ponto onde abriu a jarra depois de alguns segundos', () => {
  const { game, p, chefe, abrir, sincronizar, mensagens } = pronto('media');
  const antes = { area: p.area, x: p.x, y: p.y };
  abrir();
  const m = chefe();
  game.hit(p, m, 1e12, { ignorarEsquiva: true });
  assert.equal(game.mobs.has(m.id), false);
  assert.equal(p.bestiarioAbates['jarra-selada:reiPiccolo'], 1);
  assert.equal(p.bossKills, 1);
  assert.ok(mensagens().some(t => t.includes('Você volta em')));
  sincronizar();
  assert.equal(p.area, idSalaSelo('p'), 'ainda na sala logo após vencer');
  game.time += J.voltaAposVitoria; sincronizar();
  assert.deepEqual({ area: p.area, x: p.x, y: p.y }, antes);
  assert.equal(p.salaSelo, null);
});

test('morrer, o tempo acabar, sair pelo portal ou desconectar: a jarra se perde e o jogador volta', () => {
  for (const caso of ['morrer', 'tempo', 'portal', 'desconectar']) {
    const { game, p, chefe, abrir, sincronizar, mensagens } = pronto('media');
    const antes = { area: p.area, x: p.x, y: p.y };
    abrir();
    const m = chefe();
    if (caso === 'morrer') { p.hp = 0; sincronizar(); }
    if (caso === 'tempo') { game.time += J.duracao; sincronizar(); }
    if (caso === 'portal') { Object.assign(p, SALA_SELO.saida); assert.equal(game.action('p', { type: 'portal', destino: 'media' }).ok, true); }
    if (caso === 'desconectar') { p.connected = false; game.tick(0.05); }
    assert.equal(game.mobs.has(m.id), false, caso);
    assert.equal(p.salaSelo, null, caso);
    assert.equal(p.area, antes.area, caso);
    assert.deepEqual([p.x, p.y], [antes.x, antes.y], caso);
    if (caso !== 'desconectar') assert.ok(mensagens().some(t => t.includes('a jarra se perdeu')), caso);
  }
  // Ainda dentro do tempo e vivo: continua.
  const { game, chefe, abrir, sincronizar } = pronto('media'); abrir();
  game.time += J.duracao - 5; sincronizar();
  assert.ok(chefe());
});

test('selo: quem fica no círculo é paralisado (não anda nem usa técnica) e depois volta ao normal', () => {
  const { game, p, chefe, abrir } = pronto('media');
  abrir();
  const m = chefe();
  p.stats.hp = p.hp = 1e12; p.seguroAte = 0;   // aguenta a luta para o teste
  let selado = false;
  for (let i = 0; i < 400 && !selado; i++) { game.tick(0.05); Object.assign(p, { x: m.x + 60, y: m.y }); selado = p.seladoAte > game.time; }
  assert.ok(selado, 'o selo fechou com o jogador dentro');
  assert.ok(game.events.some(e => e.type === 'forja' && e.efeito === 'selo' && e.playerId === p.id));
  assert.ok(game.snapshot('p').players.find(x => x.id === p.id).selado);
  assert.equal(game.cast(p, 'basic').ok, false, 'sem técnicas selado');
  const antes = { x: p.x, y: p.y };
  game.action(p.id, { type: 'input', x: 1, y: 0 });
  game.tick(0.2);
  assert.ok(Math.hypot(p.x - antes.x, p.y - antes.y) < 1, 'não anda selado');
  game.time = p.seladoAte + 0.01;
  assert.equal(game.snapshot('p').players.find(x => x.id === p.id).selado, null);
});

test('no God Mode o chefe da jarra é de teste e não conta', () => {
  const { game, p, chefe, abrir } = pronto('media');
  game.action(p.id, { type: 'godmode', enabled: true });
  p.inventory[J.jarra] = 1;
  abrir();
  const m = chefe(); assert.equal(m.teste, true);
  game.hit(p, m, 1e12, { ignorarEsquiva: true });
  assert.equal(p.bestiarioAbates['jarra-selada:reiPiccolo'], undefined);
});

test('Fragmento de Selo cai de mob comum de hunt, não de chefe nem fora de hunt', () => {
  const { game, p } = pronto('media', 0);
  p.x += 400; game.random = () => 0;
  const mob = game.addMob('guerreiro', p.x + 30, p.y, 'media'); mob.instancia = p.id;
  game.hit(p, mob, 1e9, { ignorarEsquiva: true });
  assert.equal(p.inventory[J.fragmento], 1);
  const g2 = pronto('media', 0); g2.p.x += 400; g2.game.random = () => 0;
  const chefe = g2.game.addMob('neva', g2.p.x + 30, g2.p.y, 'media'); chefe.instancia = g2.p.id;
  g2.game.hit(g2.p, chefe, 1e12, { ignorarEsquiva: true });
  assert.equal(g2.p.inventory[J.fragmento], undefined);
});

test('Manto de Piccolo Daimaoh: só dos chefes, um pouco mais no Rei Piccolo BOSS que na Neva BOSS', () => {
  const chance = mob => dropsEspecificos(mob).find(d => d.item === 'capa-daimaoh')?.chance;
  assert.equal(chance('piccoloDaimaoh'), undefined, 'o mob comum não derruba mais');
  assert.equal(chance('neva'), 0.0099);
  assert.equal(chance(J.chefe), 0.015);
  assert.ok(chance(J.chefe) > chance('neva'));
});

test('Manto de Piccolo Daimaoh: nível 25, defesa 8, 3 Ki/s e bônus em porcentagem (defesa +3%, recarga −0,5%, vida +3%)', async () => {
  const { statsFor, atualizarAtributosEquipamento } = await import('../public/shared/nucleo/characters.mjs');
  const m = NOVOS_ITENS['capa-daimaoh'];
  assert.deepEqual([m.nivel, m.defesa, m.kiPorSegundo, m.defesaPercentual, m.reducaoRecarga, m.vidaPercentual], [25, 8, 3, .03, .005, .03]);
  for (const nivel of [30, 900]) {
    const sem = statsFor(nivel, 'goku', {}), com = statsFor(nivel, 'goku', { peito: 'capa-daimaoh' });
    assert.equal(com.hp, Math.round(sem.hp * 1.03), 'vida +3% no nível ' + nivel);
    assert.ok(Math.abs(com.defense - (sem.defense * 1.03 + 8)) < 1e-9, 'defesa +3% e +8 no nível ' + nivel);
    assert.equal(com.reducaoRecarga, .005);
    assert.equal(com.vidaPercentual, .03);
  }
  // Abaixo do nível 25 a peça não vale.
  assert.equal(statsFor(20, 'goku', { peito: 'capa-daimaoh' }).hp, statsFor(20, 'goku', {}).hp);
  // Equipar soma a vida extra no máximo e no atual; tirar subtrai, sem curar nem acumular.
  const game = new Game({ populate: false }); const p = game.addPlayer('p', 'Goku', { level: 300 });
  const base = p.stats.hp; p.hp = base - 100;
  p.equipamentos.peito = 'capa-daimaoh'; atualizarAtributosEquipamento(p);
  assert.equal(p.stats.hp, Math.round(statsFor(300, p.vocacao, {}).hp * 1.03));
  assert.equal(p.hp, p.stats.hp - 100);
  delete p.equipamentos.peito; atualizarAtributosEquipamento(p);
  assert.equal(p.stats.hp, base); assert.equal(p.hp, base - 100); assert.equal(p.stats.vidaPercentual, undefined);
});

test('Manto de Piccolo Daimaoh soma com o treino de Vida e de Defesa (com e sem pontos de treino)', async () => {
  const { statsFor } = await import('../public/shared/nucleo/characters.mjs');
  const manto = { peito: 'capa-daimaoh' };
  for (const nivel of [30, 900]) {
    const base = statsFor(nivel, 'goku', {});
    for (const ranks of [0, 1, 5, 20]) {
      // Cada rank de treino dá 2% (valor provisório do treino); as porcentagens somam sobre a base do nível e da vocação.
      const treino = { ranks: { 'atributo:vida': ranks, 'atributo:defesa': ranks } }, pct = ranks * .02;
      const soTreino = statsFor(nivel, 'goku', {}, 0, treino), comManto = statsFor(nivel, 'goku', manto, 0, treino);
      assert.equal(soTreino.hp, Math.round(base.hp * (1 + pct)), `vida só com ${ranks} ranks no nível ${nivel}`);
      assert.equal(comManto.hp, Math.round(base.hp * (1 + pct + .03)), `vida com ${ranks} ranks + Manto no nível ${nivel}`);
      assert.ok(Math.abs(comManto.defense - (base.defense * (1 + pct + .03) + 8)) < 1e-9, `defesa com ${ranks} ranks + Manto no nível ${nivel}`);
      assert.ok(comManto.hp > soTreino.hp, `o Manto sempre acrescenta vida (${ranks} ranks, nível ${nivel})`);
    }
  }
});

test('Rei Piccolo: sementes de 15% (35%, 2 a 12) e de 30% (20%, 2 a 6), o máximo é o mais raro', async () => {
  const { chancesQuantidade, sortearQuantidade } = await import('../public/shared/sistemas/catalogo-itens.mjs');
  const drops = Object.fromEntries(dropsEspecificos(J.chefe).filter(d => d.item.startsWith('seed')).map(d => [d.item, d]));
  assert.deepEqual([drops.seed15.chance, drops.seed15.quantidade], [.35, [2, 12]]);
  assert.deepEqual([drops.seed30.chance, drops.seed30.quantidade], [.2, [2, 6]]);
  for (const d of Object.values(drops)) {
    const c = chancesQuantidade(d);
    assert.ok(Math.abs(c.reduce((s, [, p]) => s + p, 0) - 1) < 1e-9);
    for (let i = 1; i < c.length; i++) assert.ok(c[i][1] < c[i - 1][1], 'cada unidade a mais é mais rara');
    assert.equal(sortearQuantidade(d, () => 0), d.quantidade[0]);
    assert.equal(sortearQuantidade(d, () => 0.999999), d.quantidade[1]);
  }
  assert.ok(chancesQuantidade(drops.seed15).at(-1)[1] < .005, '12 sementes: menos de 0,5% dos drops');
  // Sem a semente de 15% comum dos mobs: a do abate vem só da linha em quantidade.
  const { game, p, chefe, abrir } = pronto('media');
  abrir();
  game.random = () => 0;
  const antes = p.inventory.seed15 ?? 0, antes30 = p.inventory.seed30 ?? 0;
  game.hit(p, chefe(), 1e12, { ignorarEsquiva: true });
  assert.equal((p.inventory.seed15 ?? 0) - antes, 2);
  assert.equal((p.inventory.seed30 ?? 0) - antes30, 2);
});
