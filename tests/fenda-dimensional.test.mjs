import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, CHEFES } from '../public/shared/nucleo/game.mjs';
import { lugar, areaPorId, naZonaSegura, pontoNaZonaSegura, zonaSeguraDaHunt } from '../public/shared/nucleo/config.mjs';
import { mobStats } from '../public/shared/nucleo/enemies.mjs';
import { chaveInstancia } from '../public/shared/mundo/instancias.mjs';
import { chaveBestiario } from '../public/shared/sistemas/progresso-bestiario.mjs';
import { dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { FENDA, novoEstadoFenda, sortearIntervalo, podeVirarFenda, pontosDaInvasao, sortearInvasao } from '../public/shared/sistemas/fenda-dimensional.mjs';

// Fenda Dimensional (pedido de 19/12/2026, ideia das Echo Raids do Tibia). Etapa 1: fenda + Invasão de mobs normais.
const AREA = 'media';
// A fenda não nasce colada na zona segura da entrada da hunt.
const longeDaEntrada = m => !pontoNaZonaSegura(areaPorId(m.area).planet, m.area, m.x, m.y, FENDA.raioInvasao + 10);

function cacando({ autoHunt = false } = {}) {
  const game = new Game();
  const p = game.addPlayer('p', 'Goku', { level: 120 }); p.connected = true;
  game.levar(p, lugar(AREA)); p.seguroAte = 0; p.autoHunt = autoHunt;
  game.sincronizarInstancias();
  p.ultimoAbate = game.time;   // caçando: o relógio só anda até 10 min depois do último abate
  p.fenda = novoEstadoFenda(game.random); p.fenda.alvo = 100;
  const mensagens = () => game.events.filter(e => e.type === 'message' && e.playerId === p.id).map(e => e.text);
  const invasores = () => [...game.mobs.values()].filter(m => m.fenda && m.instancia === p.id);
  // Abre a fenda (relógio no alvo) e devolve onde ela ficou.
  const abrir = () => { game.sincronizarFendas(100); return p.fenda.aberta; };
  // `sorte`: o sorteio do tipo de invasão (0 = bando normal; ver FENDA.chances).
  const pisar = (sorte = 0) => { const f = p.fenda.aberta, r = game.random; p.x = f.x; p.y = f.y; game.random = () => sorte; game.sincronizarFendas(.05); game.random = r; };
  return { game, p, mensagens, invasores, abrir, pisar };
}

test('a fenda nasce onde caiu o último mob comum que o jogador matou', () => {
  const { game, p } = cacando();
  const inst = game.instanciasHunt.get(chaveInstancia(p.id, AREA));
  const vivos = () => [...inst.mobs].map(id => game.mobs.get(id)).filter(m => m.hp > 0);
  const alvo = vivos().find(m => podeVirarFenda(m, CHEFES) && longeDaEntrada(m));
  const onde = { x: alvo.x, y: alvo.y };
  p.x = alvo.x + 20; p.y = alvo.y;
  game.hit(p, alvo, 1e12);
  assert.equal(alvo.hp, 0);
  const antes = vivos().length;
  game.sincronizarFendas(101);
  assert.deepEqual({ ...p.fenda.aberta }, { area: AREA, ...onde, type: alvo.type, name: alvo.name });
  assert.equal(vivos().length, antes, 'nenhum outro mob some: o abatido já virou a fenda');
  assert.equal(p.ultimoAbateFenda, null);
});

test('a fenda nunca nasce colada na zona segura da entrada', () => {
  const { game, p } = cacando();
  const q = zonaSeguraDaHunt(AREA), entrada = { x: q.x + q.w / 2, y: q.y + q.h + 20 };
  assert.equal(longeDaEntrada({ area: AREA, ...entrada }), false);
  // Último abate na porta da zona segura: vale o mob comum mais perto que esteja longe dela.
  p.ultimoAbateFenda = { area: AREA, x: entrada.x, y: entrada.y, type: 'guerreiro', name: 'Guerreiro de Namek' };
  game.sincronizarFendas(101);
  const f = p.fenda.aberta;
  assert.ok(f); assert.ok(longeDaEntrada(f));
  assert.notDeepEqual({ x: f.x, y: f.y }, { x: entrada.x, y: entrada.y });
});

test('sem abate guardado, a fenda nasce no mob comum mais perto do jogador', () => {
  const { game, p } = cacando();
  const inst = game.instanciasHunt.get(chaveInstancia(p.id, AREA));
  const comuns = [...inst.mobs].map(id => game.mobs.get(id)).filter(m => podeVirarFenda(m, CHEFES) && longeDaEntrada(m));
  const perto = comuns[comuns.length - 1];
  p.x = perto.x + 5; p.y = perto.y;
  game.sincronizarFendas(101);
  assert.equal(p.fenda.aberta.x, perto.x); assert.equal(p.fenda.aberta.y, perto.y);
  assert.equal(perto.hp, 0);
});

test('o relógio de caça abre a fenda no lugar de um mob comum da cópia do jogador', () => {
  const { game, p, mensagens } = cacando();
  game.sincronizarFendas(99);
  assert.equal(p.fenda.aberta, null);
  game.sincronizarFendas(2);
  const f = p.fenda.aberta;
  assert.ok(f, 'a fenda abriu');
  assert.equal(f.area, AREA);
  // O mob que virou fenda some e renasce no tempo normal dele.
  const inst = game.instanciasHunt.get(chaveInstancia(p.id, AREA));
  const virou = [...inst.mobs].map(id => game.mobs.get(id)).find(m => m.x === f.x && m.y === f.y && m.type === f.type);
  assert.equal(virou.hp, 0); assert.ok(virou.deadUntil > game.time);
  assert.equal(p.fenda.segundos, 0);
  assert.ok(p.fenda.alvo >= FENDA.intervalo[0] && p.fenda.alvo <= FENDA.intervalo[1]);
  assert.match(mensagens().at(-1), /Fenda Dimensional se abriu/);
  // Snapshot: só quem está na mesma hunt vê a fenda.
  assert.deepEqual(game.snapshot(p.id).self.fenda, { x: f.x, y: f.y, type: f.type });
  // Uma fenda por vez: o relógio para até o jogador pisar.
  game.sincronizarFendas(5000);
  assert.equal(p.fenda.segundos, 0);
});

test('o relógio não anda parado na hunt, fora de hunt ou desconectado', () => {
  const parado = cacando();
  parado.p.ultimoAbate = parado.game.time - FENDA.janela - 1;
  parado.game.sincronizarFendas(500);
  assert.equal(parado.p.fenda.segundos, 0);
  const cidade = cacando();
  cidade.game.levar(cidade.p, lugar('terra'));
  cidade.game.sincronizarFendas(500);
  assert.equal(cidade.p.fenda.segundos, 0);
  const fora = cacando();
  fora.p.connected = false;
  fora.game.sincronizarFendas(500);
  assert.equal(fora.p.fenda.segundos, 0);
});

test('God Mode abre a fenda em 15 s, para testar', () => {
  const { game, p } = cacando();
  p.godmode = true; p.fenda.alvo = 99999;
  game.sincronizarFendas(FENDA.intervaloGodMode - 1); assert.equal(p.fenda.aberta, null);
  game.sincronizarFendas(1); assert.ok(p.fenda.aberta);
});

test('só o jogador ativa a fenda: com o Auto Hunt ligado, passar por cima não faz nada', () => {
  const { game, p, invasores, abrir, pisar } = cacando({ autoHunt: true });
  abrir(); pisar();
  assert.ok(p.fenda.aberta); assert.equal(invasores().length, 0);
  // Longe da fenda também não.
  p.autoHunt = false; p.x += FENDA.raioPisar + 20; game.sincronizarFendas(.05);
  assert.ok(p.fenda.aberta);
});

test('"Entrar na Fenda Dimensional": escolha do jogador, desmarcada a cada login e fora do save', () => {
  const { game, p } = cacando();
  assert.equal(p.autoFenda, false);
  assert.equal(game.snapshot(p.id).self.autoFenda, false);
  assert.equal(game.action(p.id, { type: 'toggle', key: 'autoFenda', value: true }).ok, true);
  assert.equal(p.autoFenda, true);
  assert.equal(game.snapshot(p.id).self.autoFenda, true);
  const salvo = game.exportPlayer(p);
  assert.equal('autoFenda' in salvo, false);
  assert.equal(game.addPlayer('p2', 'Goku', salvo).autoFenda, false);
});

test('com a opção marcada, o Auto Hunt vai direto até a fenda aberta e começa a invasão', () => {
  const { game, p, invasores, abrir } = cacando({ autoHunt: true });
  p.autoAttack = p.autoSkills = true;
  const f = abrir();
  const inicio = { x: p.x, y: p.y }, longe = () => Object.assign(p, inicio);   // onde ele entrou na hunt
  assert.ok(Math.hypot(f.x - p.x, f.y - p.y) > FENDA.raioPisar * 3);
  for (let i = 0; i < 200 && p.fenda.aberta; i++) game.tick(.05);
  assert.ok(p.fenda.aberta, 'sem a opção, o Auto Hunt não entra');
  game.action(p.id, { type: 'toggle', key: 'autoFenda', value: true });
  longe();
  for (let i = 0; i < 1200 && p.fenda.aberta; i++) game.tick(.05);
  assert.equal(p.fenda.aberta, null, 'chegou e pisou');
  assert.ok(invasores().length > 0);
});

test('Auto Hunt com a fenda: primeiro mata quem está atacando, depois anda até ela olhando para a frente', () => {
  const { game, p, invasores, abrir } = cacando({ autoHunt: true });
  p.autoAttack = p.autoSkills = true; p.autoFenda = true;
  const f = abrir();
  // Um mob comum atacando o jogador, colado nele.
  const inst = game.instanciasHunt.get(chaveInstancia(p.id, AREA));
  const agarrado = [...inst.mobs].map(id => game.mobs.get(id)).find(m => m.hp > 0 && podeVirarFenda(m, CHEFES));
  Object.assign(agarrado, { x: p.x + 30, y: p.y, homeX: p.x + 30, homeY: p.y, hp: agarrado.maxHp * 3, maxHp: agarrado.maxHp * 3 });
  game.somarAmeaca(agarrado, p, 1000); agarrado.alvoId = p.id;
  assert.equal(game.fendaDoAutoHunt(p), null, 'com mob atacando, a fenda espera');
  let deCostas = 0, andou = 0, vivoAoEntrar = null;
  for (let i = 0; i < 2400 && p.fenda.aberta; i++) {
    // Passo em que ele foi mesmo para a fenda (o mob pode decidir atacar antes, no mesmo passo, e aí ele luta).
    const antes = { x: p.x, y: p.y }, foraDaEntrada = !naZonaSegura(p);
    game.tick(.05);
    const indo = foraDaEntrada && p.caca?.alvo === 'fenda';
    if (!p.fenda.aberta) vivoAoEntrar = agarrado.hp > 0;
    const dx = p.x - antes.x, dy = p.y - antes.y;
    if (indo && Math.hypot(dx, dy) > 1) { andou++; if (dx * p.facing.x + dy * p.facing.y < 0) deCostas++; }
  }
  assert.equal(p.fenda.aberta, null, 'chegou e pisou');
  assert.equal(vivoAoEntrar, false, 'só foi depois de matar quem atacava');
  assert.ok(andou > 0);
  assert.equal(deCostas, 0, 'nunca anda de costas até a fenda');
  assert.ok(invasores().length > 0);
});

test('pisar rompe a fenda: 8 invasores do mesmo mob, da cópia do jogador, vindo atrás dele', () => {
  const { game, p, mensagens, invasores, abrir, pisar } = cacando();
  const f = abrir(); pisar();
  assert.equal(p.fenda.aberta, null);
  const bando = invasores();
  assert.equal(bando.length, FENDA.invasores);
  const inst = game.instanciasHunt.get(chaveInstancia(p.id, AREA));
  for (const m of bando) {
    assert.equal(m.type, f.type); assert.equal(m.area, AREA);
    assert.ok(inst.mobs.has(m.id), 'entra na cópia (some junto quando ela fecha)');
    assert.ok(m.ameaca.has(p.id), 'já vem atrás do jogador');
    assert.ok(Math.hypot(m.x - f.x, m.y - f.y) <= FENDA.raioInvasao + 1);
  }
  assert.match(mensagens().at(-1), /se rompeu: 8 invasores/);
  const s = game.snapshot(p.id);
  assert.equal(s.self.fenda, null);
  assert.equal(s.self.invasaoFenda.vivos, FENDA.invasores);
  assert.equal(s.mobs.filter(m => m.fenda).length, FENDA.invasores);
  // Durante a invasão o relógio não anda.
  game.sincronizarFendas(5000);
  assert.equal(p.fenda.segundos, 0);
});

test('invasor vencido conta 3 abates no Bestiário e não renasce; o último fecha a invasão', () => {
  const { game, p, mensagens, invasores, abrir, pisar } = cacando();
  abrir(); pisar();
  const [primeiro, ...resto] = invasores(), chave = chaveBestiario(primeiro);
  const antes = p.bestiarioAbates[chave] ?? 0;
  game.hit(p, primeiro, 1e12);
  assert.equal(p.bestiarioAbates[chave], antes + FENDA.abatesBestiario);
  assert.equal(game.mobs.has(primeiro.id), false);
  for (const m of resto) game.hit(p, m, 1e12);
  game.sincronizarFendas(.05);
  assert.equal(p.fenda.invasao, null);
  assert.match(mensagens().at(-1), /Invasão da Fenda vencida/);
  // Mob comum da hunt continua contando 1.
  const comum = [...game.mobs.values()].find(m => m.instancia === p.id && !m.fenda && m.hp > 0 && m.type === primeiro.type);
  if (comum) { const n = p.bestiarioAbates[chave]; game.hit(p, comum, 1e12); assert.equal(p.bestiarioAbates[chave], n + 1); }
});

test('os invasores que sobram somem no fim do prazo', () => {
  const { game, p, mensagens, invasores, abrir, pisar } = cacando();
  abrir(); pisar();
  game.time += FENDA.duracao + 1;
  game.sincronizarFendas(.05);
  assert.equal(invasores().length, 0);
  assert.equal(p.fenda.invasao, null);
  assert.match(mensagens().at(-1), /se fechou e os invasores que sobraram sumiram/);
});

test('invasor tem drop dobrado: com a mesma sorte, o mob comum não dá o item e o invasor dá', () => {
  const { game, p, invasores, abrir, pisar } = cacando();
  abrir(); pisar();
  const invasor = invasores()[0];
  const drop = dropsEspecificos(invasor.type).find(d => d.chance * 2 < 1);
  assert.ok(drop, 'o mob tem algum drop');
  const recebeu = () => (p.inventory[drop.item] ?? 0) + game.loot.filter(l => l.item === drop.item).length;
  const comum = [...game.mobs.values()].find(m => m.instancia === p.id && !m.fenda && m.hp > 0 && m.type === invasor.type);
  game.random = () => drop.chance * 1.5;   // entre a chance normal e a dobrada
  const antes = recebeu();
  if (comum) { game.hit(p, comum, 1e12); assert.equal(recebeu(), antes, 'mob comum: não caiu'); }
  game.hit(p, invasor, 1e12);
  assert.ok(recebeu() > antes, 'invasor: caiu');
});

test('regras puras: quem vira fenda, sorteio do tempo e pontos da invasão', () => {
  assert.equal(podeVirarFenda({ type: 'melee', hp: 10 }, CHEFES), true);
  assert.equal(podeVirarFenda({ type: 'melee', hp: 0 }, CHEFES), false);
  assert.equal(podeVirarFenda({ type: 'melee', hp: 10, raro: true }, CHEFES), false);
  assert.equal(podeVirarFenda({ type: 'melee', hp: 10, fenda: true }, CHEFES), false);
  assert.equal(podeVirarFenda({ type: 'melee', hp: 10, dono: 'p' }, CHEFES), false);
  assert.equal(podeVirarFenda({ type: [...CHEFES][0], hp: 10 }, CHEFES), false);
  assert.equal(sortearIntervalo(() => 0), FENDA.intervalo[0]);
  assert.equal(sortearIntervalo(() => .999999), FENDA.intervalo[1]);
  const livres = pontosDaInvasao({ x: 500, y: 500 }, () => true);
  assert.equal(livres.length, FENDA.invasores);
  assert.ok(livres.every(pt => Math.round(Math.hypot(pt.x - 500, pt.y - 500)) === FENDA.raioInvasao));
  // Sem chão em volta: tenta mais perto e, no fim, nasce em cima da fenda.
  assert.ok(pontosDaInvasao({ x: 500, y: 500 }, () => false).every(pt => pt.x === 500 && pt.y === 500));
});

test('etapa 2: 30% das fendas chamam 4 influenciados com 3× vida e 2× ataque, drop dobrado e 3 abates', () => {
  const { game, p, mensagens, invasores, abrir, pisar } = cacando();
  const f = abrir(); pisar(.7);
  const bando = invasores(), base = mobStats(f.type, AREA);
  assert.equal(bando.length, FENDA.influenciados.quantidade);
  for (const m of bando) {
    assert.equal(m.influenciado, true);
    assert.equal(m.maxHp, Math.round(base.hp * FENDA.influenciados.vida)); assert.equal(m.hp, m.maxHp);
    assert.equal(m.attack, base.attack * FENDA.influenciados.ataque);
  }
  assert.match(mensagens().at(-1), /se rompeu: 4 invasores influenciados .*3× vida e 2× ataque/);
  const s = game.snapshot(p.id);
  assert.ok(s.mobs.filter(m => m.fenda).every(m => m.fenda === 'influenciado'));
  assert.equal(s.self.invasaoFenda.influenciado, true);
  const chave = chaveBestiario(bando[0]), antes = p.bestiarioAbates[chave] ?? 0;
  game.hit(p, bando[0], 1e12);
  assert.equal(p.bestiarioAbates[chave], antes + FENDA.abatesBestiario);
});

test('sorteio do tipo de invasão: 60% normal, 30% influenciado, 10% guardião', () => {
  assert.deepEqual({ ...FENDA.chances }, { normal: .6, influenciado: .3, guardiao: .1 });
  assert.equal(sortearInvasao(() => 0), 'normal');
  assert.equal(sortearInvasao(() => .59), 'normal');
  assert.equal(sortearInvasao(() => .6), 'influenciado');
  assert.equal(sortearInvasao(() => .89), 'influenciado');
  assert.equal(sortearInvasao(() => .9), 'guardiao');
  assert.equal(sortearInvasao(() => .999), 'guardiao');
});

test('etapa 3: o Guardião da Fenda vem com o bando normal, no centro da fenda, bem mais forte', () => {
  const { game, p, mensagens, invasores, abrir, pisar } = cacando();
  const f = abrir(); pisar(.95);
  const todos = invasores(), guardiao = todos.find(m => m.guardiao), bando = todos.filter(m => !m.guardiao), base = mobStats(f.type, AREA), G = FENDA.guardiao;
  assert.equal(bando.length, FENDA.invasores);
  assert.ok(bando.every(m => !m.influenciado));
  assert.ok(guardiao);
  assert.equal(guardiao.type, f.type);
  assert.equal(guardiao.maxHp, Math.round(base.hp * G.vida)); assert.equal(guardiao.hp, guardiao.maxHp);
  assert.equal(guardiao.attack, base.attack * G.ataque);
  assert.match(guardiao.name, /\(Guardião\)$/);
  assert.equal(p.fenda.invasao.guardiao, guardiao.id);
  assert.match(mensagens().at(-1), /Guardião da Fenda .* veio com 8 invasores/);
  const s = game.snapshot(p.id);
  assert.equal(s.mobs.find(m => m.id === guardiao.id).fenda, 'guardiao');
  assert.equal(s.self.invasaoFenda.guardiao, true);
});

test('etapa 3: perto do Guardião vivo os invasores batem 30% mais forte; longe, ou com ele vencido, não', () => {
  const { game, p, mensagens, invasores, abrir, pisar } = cacando();
  abrir(); pisar(.95);
  const guardiao = invasores().find(m => m.guardiao), invasor = invasores().find(m => !m.guardiao), G = FENDA.guardiao;
  invasor.x = guardiao.x + G.raio - 1; invasor.y = guardiao.y;
  assert.equal(game.fatorGuardiao(invasor), G.fortalece);
  assert.equal(game.fatorGuardiao(guardiao), 1, 'o próprio Guardião não se fortalece');
  invasor.x = guardiao.x + G.raio + 1;
  assert.equal(game.fatorGuardiao(invasor), 1);
  assert.equal(game.fatorGuardiao(p), 1, 'jogador nunca');
  invasor.x = guardiao.x;
  // Dano de verdade: com o Guardião perto, o mesmo golpe tira 30% a mais (sorte de combate fixa no teste).
  const golpe = () => { const antes = p.hp; game.hit(invasor, p, 50, { ignorarEsquiva: true }); const dano = antes - p.hp; p.hp = p.stats.hp; return dano; };
  p.hp = p.stats.hp; game.time += 10; p.seguroAte = 0;
  const forte = golpe();
  game.hit(p, guardiao, 1e12);
  game.sincronizarFendas(.05);
  assert.match(mensagens().at(-1), /O Guardião da Fenda caiu/);
  assert.equal(p.fenda.invasao.guardiao, null);
  assert.equal(game.fatorGuardiao(invasor), 1);
  const fraco = golpe();
  assert.ok(forte > 0 && fraco > 0);
  assert.ok(Math.abs(forte / fraco - G.fortalece) < .05, forte + ' / ' + fraco);
});

test('etapa 3: o Guardião conta 10 abates no Bestiário e tem drop triplo', () => {
  const { game, p, invasores, abrir, pisar } = cacando();
  abrir(); pisar(.95);
  const guardiao = invasores().find(m => m.guardiao), invasor = invasores().find(m => !m.guardiao), chave = chaveBestiario(guardiao);
  const drop = dropsEspecificos(guardiao.type).find(d => d.chance * 3 < 1);
  assert.ok(drop);
  const recebeu = () => (p.inventory[drop.item] ?? 0) + game.loot.filter(l => l.item === drop.item).length;
  game.random = () => drop.chance * 2.5;   // entre o dobro (invasor) e o triplo (Guardião)
  const antes = recebeu();
  game.hit(p, invasor, 1e12);
  assert.equal(recebeu(), antes, 'invasor (dobro): não caiu');
  const abates = p.bestiarioAbates[chave] ?? 0;
  game.hit(p, guardiao, 1e12);
  assert.ok(recebeu() > antes, 'Guardião (triplo): caiu');
  assert.equal(p.bestiarioAbates[chave], abates + FENDA.guardiao.abatesBestiario);
});

// ---- Trocar de hunt, voltar, relogar (pedido do Pedro, 19/12/2026: conferir que funciona como explicado) ----
const OUTRA = 'dificil';
const GUARDA = 5 * 60;
// Passa `s` segundos: a cópia da hunt conta o tempo fora e o relógio da fenda recebe o passo.
// A cópia confere quem saiu uma vez por segundo (como no jogo, que roda a cada passo): 1 s e depois o resto.
function passar(game, s) {
  for (const passo of s > 1 ? [1, s - 1] : [s]) { game.time += passo; game.sincronizarInstancias(); game.sincronizarFendas(passo); }
}
const irPara = (game, p, area) => { game.levar(p, lugar(area)); p.seguroAte = 0; game.sincronizarInstancias(); };

test('fenda aberta e troca de hunt: fica guardada 5 min (relógio parado) e espera a volta', () => {
  const { game, p, abrir, pisar, invasores } = cacando();
  const f = abrir();
  irPara(game, p, OUTRA); p.ultimoAbate = game.time;
  passar(game, GUARDA - 30);
  assert.deepEqual(p.fenda.aberta, f, 'ainda guardada');
  assert.equal(p.fenda.segundos, 0, 'relógio parado com a fenda aberta');
  assert.ok(!game.snapshot(p.id).self.fenda, 'na outra hunt ela não aparece');
  irPara(game, p, AREA);
  passar(game, 1);
  assert.deepEqual(p.fenda.aberta, f, 'voltou e a fenda está lá');
  pisar();
  assert.equal(invasores().length, FENDA.invasores);
});

test('fenda aberta e 5 min fora: ela some e o relógio volta a contar, do zero, na hunt atual', () => {
  const { game, p, abrir, mensagens } = cacando();
  abrir();
  const avisos = mensagens().length;
  irPara(game, p, OUTRA);
  passar(game, GUARDA + 2);
  assert.equal(game.instanciasHunt.has(chaveInstancia(p.id, AREA)), false, 'a cópia fechou');
  assert.equal(p.fenda.aberta, null, 'a fenda foi junto');
  assert.equal(p.fenda.segundos, 0);
  // Caçando na hunt nova, o relógio anda e a próxima fenda abre lá.
  p.fenda.alvo = 100; p.ultimoAbate = game.time;
  game.sincronizarFendas(60); assert.equal(p.fenda.segundos, 60);
  game.sincronizarFendas(41);
  assert.equal(p.fenda.aberta?.area, OUTRA);
  assert.equal(mensagens().length, avisos + 1, 'só o aviso da fenda nova');
});

test('invasão em andamento e troca de hunt: volta antes de 5 min e os invasores esperam', () => {
  const { game, p, abrir, pisar, invasores, mensagens } = cacando();
  abrir(); pisar();
  const bando = invasores(), chave = chaveBestiario(bando[0]);
  p.x = bando[0].x; p.y = bando[0].y; game.hit(p, bando[0], 1e12);
  const abates = p.bestiarioAbates[chave];
  irPara(game, p, OUTRA);
  passar(game, GUARDA - 30);
  assert.ok(p.fenda.invasao, 'a invasão continua guardada');
  assert.equal(p.fenda.segundos, 0, 'relógio parado na invasão');
  irPara(game, p, AREA);
  passar(game, 1);
  const vivos = invasores();
  assert.equal(vivos.length, FENDA.invasores - 1, 'os mesmos invasores, menos o que já caiu');
  assert.equal(game.snapshot(p.id).self.invasaoFenda.vivos, vivos.length);
  for (const m of vivos) { p.x = m.x; p.y = m.y; game.hit(p, m, 1e12); }
  passar(game, .05);
  assert.equal(p.fenda.invasao, null);
  assert.match(mensagens().at(-1), /Invasão da Fenda vencida/);
  assert.equal(p.bestiarioAbates[chave], abates + (FENDA.invasores - 1) * FENDA.abatesBestiario);
});

test('invasão em andamento e 5 min fora: some sem aviso, o que já caiu fica contado e o relógio volta', () => {
  const { game, p, abrir, pisar, invasores, mensagens } = cacando();
  abrir(); pisar();
  const bando = invasores(), chave = chaveBestiario(bando[0]);
  p.x = bando[0].x; p.y = bando[0].y; game.hit(p, bando[0], 1e12);
  const abates = p.bestiarioAbates[chave], avisos = mensagens().length;
  irPara(game, p, OUTRA);
  passar(game, GUARDA + 2);
  assert.equal(p.fenda.invasao, null);
  assert.equal(invasores().length, 0, 'os invasores foram com a cópia');
  assert.equal(mensagens().length, avisos, 'sem aviso');
  assert.equal(p.bestiarioAbates[chave], abates, 'o abate de antes continua');
  p.fenda.alvo = 100; p.ultimoAbate = game.time;
  game.sincronizarFendas(101);
  assert.equal(p.fenda.aberta?.area, OUTRA, 'próxima fenda na hunt atual');
});

// Relogar (F5, fechar a aba, queda de internet): o servidor recria o personagem do save; a fenda fica guardada por id.
function relogar(game, p, foraPor = 0) {
  p.connected = false;
  if (foraPor) passar(game, foraPor);
  const novo = game.addPlayer(p.id, p.name, game.exportPlayer(p)); novo.connected = true; novo.seguroAte = 0;
  if (novo.area !== p.area) game.levar(novo, lugar(p.area));
  game.sincronizarInstancias(); game.sincronizarFendas(.05);
  return novo;
}

test('F5 no meio da invasão: volta e a invasão continua, com os mesmos invasores e o mesmo prazo', () => {
  const { game, p, abrir, pisar, invasores, mensagens } = cacando();
  abrir(); pisar();
  const ids = invasores().map(m => m.id).sort(), expira = p.fenda.invasao.expira;
  const novo = relogar(game, p, 30);
  assert.equal(novo.area, AREA);
  assert.ok(novo.fenda.invasao, 'a invasão continua');
  assert.equal(novo.fenda.invasao.expira, expira, 'o prazo não recomeça');
  assert.deepEqual(invasores().map(m => m.id).sort(), ids);
  assert.equal(game.snapshot(novo.id).self.invasaoFenda.vivos, ids.length, 'a placa da invasão volta');
  for (const m of invasores()) { novo.x = m.x; novo.y = m.y; game.hit(novo, m, 1e12); }
  game.sincronizarFendas(.05);
  assert.equal(novo.fenda.invasao, null);
  assert.match(mensagens().at(-1), /Invasão da Fenda vencida/);
});

test('fora mais de 5 min no meio da invasão: some sem aviso, como ao trocar de hunt', () => {
  const { game, p, abrir, pisar, invasores, mensagens } = cacando();
  abrir(); pisar();
  const avisos = mensagens().length;
  const novo = relogar(game, p, GUARDA + 2);
  assert.equal(novo.fenda.invasao, null);
  assert.equal(invasores().length, 0);
  assert.equal(mensagens().length, avisos, 'sem aviso');
});

test('F5 com a fenda aberta ou com o relógio andando: nada se perde', () => {
  const aberta = cacando();
  const f = aberta.abrir();
  const novo = relogar(aberta.game, aberta.p, 20);
  assert.deepEqual(novo.fenda.aberta, f);
  assert.deepEqual(aberta.game.snapshot(novo.id).self.fenda, { x: f.x, y: f.y, type: f.type });
  const relogio = cacando();
  relogio.game.sincronizarFendas(70);
  const outro = relogar(relogio.game, relogio.p);
  assert.equal(outro.fenda.segundos, 70, 'o relógio continua de onde parou');
  assert.equal(outro.fenda.alvo, 100);
});

test('sem estado guardado (servidor perdeu a memória), sobra de invasor na cópia vai embora', () => {
  const { game, p, abrir, pisar, invasores } = cacando();
  abrir(); pisar();
  game.estadosFenda.clear();
  const novo = relogar(game, p);
  assert.ok(game.instanciasHunt.has(chaveInstancia(novo.id, AREA)), 'a cópia continua');
  assert.equal(invasores().length, 0);
  assert.equal(novo.fenda.invasao, null);
  const inst = game.instanciasHunt.get(chaveInstancia(novo.id, AREA));
  assert.ok([...inst.mobs].every(id => game.mobs.has(id)), 'a cópia não guarda id de invasor apagado');
});

test('Auto Hunt com a fenda: mob atacando que ele deixou de lado (sem caminho) não trava a ida', () => {
  const { game, p, abrir } = cacando({ autoHunt: true });
  p.autoFenda = true; p.x += 0;
  const f = abrir();
  const inst = game.instanciasHunt.get(chaveInstancia(p.id, AREA));
  const m = [...inst.mobs].map(id => game.mobs.get(id)).find(c => c.hp > 0 && podeVirarFenda(c, CHEFES));
  Object.assign(m, { x: p.x + 40, y: p.y });
  game.somarAmeaca(m, p, 1000); m.alvoId = p.id;
  // Fora da zona segura da entrada, para o mob valer como atacando.
  p.x = f.x + 60; p.y = f.y; m.x = p.x + 40; m.y = p.y;
  assert.equal(game.fendaDoAutoHunt(p), null, 'atacando: espera');
  (p.ignorar ||= {})[m.id] = game.time + 10;
  assert.deepEqual(game.fendaDoAutoHunt(p), f, 'deixado de lado: segue para a fenda');
});

test('Auto Hunt com a fenda em outra hunt (ou morto): não sai andando atrás dela', () => {
  const { game, p, abrir } = cacando({ autoHunt: true });
  p.autoFenda = true;
  abrir();
  irPara(game, p, OUTRA);
  assert.equal(game.fendaDoAutoHunt(p), null);
  irPara(game, p, AREA);
  p.hp = 0;
  assert.equal(game.fendaDoAutoHunt(p), null);
});

test('Hunt Analyzer: conta as fendas que o jogador entrou na sessão, por tipo, com e sem Auto Hunt', async () => {
  const { resumo } = await import('../public/shared/sistemas/hunt-analyzer.mjs');
  const { game, p, abrir: abrirUma, pisar } = cacando();
  // Depois de cada invasão o relógio sorteia outro alvo: põe no alvo de novo para abrir a próxima já.
  const abrir = () => { p.fenda.alvo = 100; p.ultimoAbate = game.time; return abrirUma(); };
  assert.equal(resumo(p).totalFendas, 0);
  // Sorte do sorteio: faixas na ordem de FENDA.chances (normal, influenciado, guardiao).
  const [cNormal, cInfluenciado] = [FENDA.chances.normal, FENDA.chances.influenciado];
  for (const sorte of [0, cNormal + 0.001, cNormal + cInfluenciado + 0.001]) {
    abrir(); pisar(sorte);
    assert.ok(p.fenda.invasao, 'a invasão começou');
    game.encerrarInvasao(p);
  }
  // Com o Auto Hunt e a opção "Entrar na Fenda Dimensional" também conta.
  p.autoHunt = true; p.autoFenda = true; abrir(); pisar(0);
  const a = resumo(p);
  assert.equal(a.totalFendas, 4);
  assert.deepEqual(a.fendas, { normal: 2, influenciado: 1, guardiao: 1 });
  // Zerar a sessão zera a contagem.
  assert.equal(game.action(p.id, { type: 'huntAnalyzerReset' }).ok, true);
  assert.equal(resumo(p).totalFendas, 0);
});
