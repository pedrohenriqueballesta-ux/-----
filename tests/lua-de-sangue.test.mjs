import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LUA_DE_SANGUE, alternarLuaDeSangueTeste, luaDeSangueAtiva, luaDeSangueRestante } from '../public/shared/sistemas/lua-de-sangue.mjs';

test('Lua de Sangue: o teste liga por 2 horas e desliga', () => {
  const p = {}, agora = 1_000_000;
  assert.equal(luaDeSangueAtiva(p, agora), false);
  assert.equal(alternarLuaDeSangueTeste(p, agora), true);
  assert.equal(luaDeSangueRestante(p, agora), 2 * 3600_000);
  assert.equal(luaDeSangueAtiva(p, agora + LUA_DE_SANGUE.duracaoMs), false, 'acaba em 2 horas');
  assert.equal(alternarLuaDeSangueTeste(p, agora + 60_000), false);
  assert.equal(luaDeSangueRestante(p, agora + 60_000), 0);
});

test('Lua de Sangue: a lava adormecida dos Campos de Lava e os vulcões apagados existem', () => {
  for (const arq of ['vegeta/lava-adormecida.webp', 'vegeta/objetos/vulcao-grande-apagado.webp', 'vegeta/objetos/vulcao-sudoeste-apagado.webp', 'vegeta/objetos/vulcao-norte-apagado.webp'])
    assert.ok(existsSync(new URL('../public/assets/' + arq, import.meta.url)), arq);
});

// Etapa 2: força, XP e aura dos Oozarus na Lua de Sangue.
import { Game, lugar } from '../public/shared/index.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { FENDA } from '../public/shared/sistemas/fenda-dimensional-config.mjs';

function cenaLua() {
  const game = new Game({ populate: false, random: () => 0.99 });
  const p = game.addPlayer('p', 'P', { level: 300 }); p.stats = { ...statsFor(300), hp: 1e9 }; p.hp = p.stats.hp; p.connected = true;
  game.levar(p, lugar('vegeta-lava')); const c = lugar('vegeta-lava').chegada; p.x = c.x + 900; p.y = c.y; p.seguroAte = 0;
  const mob = (tipo = 'oozaru') => { const m = game.addMob(tipo, p.x + 30, p.y, 'vegeta-lava'); m.instancia = p.id; m.attackReady = Infinity; return m; };
  return { game, p, mob };
}

test('Lua de Sangue: Oozaru, Oozaru Guerreiro e o chefe Oozaru Dourado ficam 2× mais fortes e voltam ao normal quando ela acaba', () => {
  const { game, p, mob } = cenaLua();
  for (const tipo of ['oozaru', 'oozaruGuerreiro', 'oozaruDourado']) {
    const m = mob(tipo), vida = m.maxHp, ataque = m.attack;
    game.updateMob(m, 0); assert.equal(m.maxHp, vida, 'sem a Lua não muda');
    alternarLuaDeSangueTeste(p, game.agora());
    m.hp = Math.round(vida / 2); game.updateMob(m, 0);
    assert.equal(m.maxHp, vida * 2); assert.equal(m.attack, ataque * 2); assert.equal(m.luaDeSangue, true);
    assert.ok(Math.abs(m.hp - vida) <= 1, 'ferido pela metade continua com metade da barra');
    alternarLuaDeSangueTeste(p, game.agora()); game.updateMob(m, 0);
    assert.equal(m.maxHp, vida); assert.equal(m.attack, ataque); assert.equal(m.luaDeSangue, false);
  }
});

test('Lua de Sangue: só os Oozarus da cópia de quem está com a Lua', () => {
  const { game, p, mob } = cenaLua();
  alternarLuaDeSangueTeste(p, game.agora());
  const outro = game.addPlayer('q', 'Q', { level: 300 });
  const meu = mob(), deOutro = mob(); deOutro.instancia = outro.id;
  const naoOozaru = game.addMob('tiranossauro', p.x, p.y, 'vegeta-lava'); naoOozaru.instancia = p.id;
  const vidaT = naoOozaru.maxHp;
  for (const m of [meu, deOutro, naoOozaru]) game.updateMob(m, 0);
  assert.equal(meu.luaDeSangue, true); assert.ok(!deOutro.luaDeSangue); assert.equal(naoOozaru.maxHp, vidaT);
});

test('Lua de Sangue: o influenciado da Fenda soma as duas forças (vida 6×, ataque 4×)', () => {
  const { game, p, mob } = cenaLua();
  const base = mob(), vida = base.maxHp, ataque = base.attack, I = FENDA.influenciados;
  const m = mob(); Object.assign(m, { fenda: true, influenciado: true, hp: Math.round(m.maxHp * I.vida), maxHp: Math.round(m.maxHp * I.vida), attack: m.attack * I.ataque });
  alternarLuaDeSangueTeste(p, game.agora()); game.updateMob(m, 0);
  assert.equal(m.maxHp, vida * I.vida * 2); assert.equal(m.attack, ataque * I.ataque * 2);
  const visto = game.snapshot(p.id).mobs.find(x => x.id === m.id);
  assert.equal(visto.luaDeSangue, true, 'aura vermelha'); assert.equal(visto.fenda, 'influenciado', 'aura da Fenda junto');
});

test('Lua de Sangue: o abate do Oozaru dá 50% a mais de XP', () => {
  const xpDe = lua => {
    const { game, p, mob } = cenaLua(); if (lua) alternarLuaDeSangueTeste(p, game.agora());
    const m = mob(); game.updateMob(m, 0); game.hit(p, m, 1e12); assert.ok(m.hp <= 0);
    return game.events.filter(e => e.type === 'xp').at(-1).amount;
  };
  const sem = xpDe(false), com = xpDe(true);
  assert.ok(Math.abs(com - sem * 1.5) <= 1, `com ${com}, sem ${sem}`);
});

// Etapa 3: Lua de Sangue automática para todos, a cada 7 dias e 9 horas.
import { luaDeSangueGlobal } from '../public/shared/sistemas/lua-de-sangue.mjs';

test('Lua de Sangue automática: a cada 7 dias e 9 horas, por 2 horas, sempre no mesmo horário', () => {
  const { ancora, cicloMs, duracaoMs } = LUA_DE_SANGUE, H = 3600_000;
  assert.equal(cicloMs, (7 * 24 + 9) * H);
  assert.deepEqual(luaDeSangueGlobal(ancora - 1), { restante: 0, proxima: ancora }, 'antes da primeira');
  assert.equal(luaDeSangueGlobal(ancora).restante, duracaoMs, 'nasce na âncora');
  assert.equal(luaDeSangueGlobal(ancora + 90 * 60_000).restante, 30 * 60_000);
  assert.equal(luaDeSangueGlobal(ancora + duracaoMs).restante, 0, 'acaba em 2 horas');
  assert.equal(luaDeSangueGlobal(ancora + duracaoMs).proxima, ancora + cicloMs);
  assert.equal(luaDeSangueGlobal(ancora + 3 * cicloMs + H).restante, H, 'a quarta Lua, no meio');
  // O horário anda 9 horas a cada Lua e repete a cada 8 (21h, 6h, 15h, 0h... em Brasília).
  const horaBrasilia = n => (new Date(ancora + n * cicloMs).getUTCHours() + 21) % 24;
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(horaBrasilia), [21, 6, 15, 0, 9, 18, 3, 12, 21]);
});

test('Lua de Sangue automática: vale para todos, fortalece os Oozarus e avisa antes, no começo e no fim', () => {
  const { ancora, avisoAntesMs, duracaoMs } = LUA_DE_SANGUE;
  const game = new Game({ populate: false, random: () => 0.99, luaDeSangueAutomatica: true });
  let agora = ancora - avisoAntesMs - 60_000; game.agora = () => agora;
  const p = game.addPlayer('p', 'P', { level: 300 }); p.connected = true; game.levar(p, lugar('vegeta-lava'));
  const m = game.addMob('oozaru', p.x + 400, p.y, 'vegeta-lava'); m.instancia = p.id; m.attackReady = Infinity; const vida = m.maxHp;
  const avisos = () => game.events.filter(e => e.type === 'message' && /Lua de Sangue/.test(e.text)).map(e => e.text);
  game.tick(0.05); assert.equal(avisos().length, 0, 'ligar o servidor não avisa');
  agora = ancora - avisoAntesMs + 1000; game.tick(0.05);
  assert.match(avisos().at(-1), /nasce em 15 minutos/);
  agora = ancora + 1000; game.tick(0.05);
  assert.match(avisos().at(-1), /nasceu nos Campos de Lava/);
  assert.equal(m.maxHp, vida * 2, 'o Oozaru fica 2× mais forte sem o jogador ter ativado nada');
  assert.ok(game.snapshot(p.id).self.luaDeSangue > 0, 'o cliente vê a Lua (lava acesa e clima)');
  agora = ancora + duracaoMs + 1000; game.tick(0.05);
  assert.match(avisos().at(-1), /se pôs/);
  assert.equal(m.maxHp, vida, 'volta ao normal');
  assert.equal(game.snapshot(p.id).self.luaDeSangue, 0);
});

test('Lua de Sangue automática: desligada nos testes e no cliente, a Lua de todos não acontece sozinha', () => {
  const game = new Game({ populate: false });
  game.agora = () => LUA_DE_SANGUE.ancora + 1000;
  assert.equal(game.luaGlobalRestante(), 0);
  game.luaGlobalForcadaAte = game.agora() + 1000;   // /lua todos (teste de dev)
  assert.equal(game.luaGlobalRestante(), 1000);
});

// Etapa 4: drops do conjunto do Goku nos Oozarus da Lua.
test('Lua de Sangue: o Oozaru da Lua deixa cair o conjunto do Goku, e sem a Lua não', () => {
  const pecas = LUA_DE_SANGUE.drops.map(d => d.item);
  assert.deepEqual([...pecas].sort(), ['botas-goku', 'calca-goku', 'gi-goku']);
  const abate = (lua, tipo) => {
    const game = new Game({ populate: false, random: () => 0 });   // todo sorteio de drop sai
    const p = game.addPlayer('p', 'P', { level: 300 }); p.stats = { ...statsFor(300), hp: 1e9 }; p.hp = p.stats.hp; p.connected = true;
    game.levar(p, lugar('vegeta-lava')); const c = lugar('vegeta-lava').chegada; p.x = c.x + 900; p.y = c.y; p.seguroAte = 0;
    p.stats.carga = 1e9; if (lua) alternarLuaDeSangueTeste(p, game.agora());
    const m = game.addMob(tipo, p.x + 30, p.y, 'vegeta-lava'); m.instancia = p.id; m.attackReady = Infinity;
    game.updateMob(m, 0); game.hit(p, m, 1e12); assert.ok(m.hp <= 0);
    return pecas.map(i => p.inventory[i] || 0);
  };
  for (const tipo of ['oozaru', 'oozaruGuerreiro']) {
    assert.deepEqual(abate(true, tipo), [1, 1, 1], tipo + ' na Lua');
    assert.deepEqual(abate(false, tipo), [0, 0, 0], tipo + ' sem a Lua');
  }
  // O chefe também: na Lua, o conjunto inteiro; fora dela, só a Armadura do Goku de sempre (botas e calça não).
  const [botas, armadura, calca] = abate(true, 'oozaruDourado');
  assert.ok(botas >= 1 && armadura >= 1 && calca >= 1, 'chefe na Lua');
  const fora = abate(false, 'oozaruDourado');
  assert.equal(fora[0], 0); assert.equal(fora[2], 0);
});

// Etapa 5: item Lua Cheia (forja no Dr. Brief, uso na zona segura dos Campos de Lava, +2 h, item gasto, salvo no banco).
import { forjarLuaCheia } from '../public/shared/sistemas/lua-cheia.mjs';
import { NOVOS_ITENS } from '../public/shared/sistemas/catalogo-itens.mjs';
import { createPlayer, exportPlayer } from '../public/shared/nucleo/characters.mjs';
import { naZonaSegura } from '../public/shared/nucleo/config.mjs';

const CRISTAIS = n => ({ 'cristal-azul': n, 'cristal-esmeralda': n, 'cristal-vermelho': n });
function noDrBrief(itens = {}, zeni = 1e6) {
  const game = new Game({ populate: false });
  const p = game.addPlayer('p', 'P', { level: 100 }); p.connected = true;
  p.planet = 'terra'; p.area = null; p.x = 1480; p.y = 2060; p.zeni = zeni; Object.assign(p.inventory, itens);
  return p;
}

test('Lua Cheia: o Dr. Brief forja com 100 de cada cristal + zeni; sem cristais, zeni ou longe dele não forja', () => {
  const L = LUA_DE_SANGUE;
  assert.equal(NOVOS_ITENS[L.item].nome, 'Lua Cheia');
  assert.deepEqual(L.receita, CRISTAIS(100));
  const p = noDrBrief(CRISTAIS(105));
  const r = forjarLuaCheia(p); assert.equal(r.ok, true, r.reason);
  assert.equal(p.inventory[L.item], 1); assert.deepEqual([p.inventory['cristal-azul'], p.inventory['cristal-esmeralda'], p.inventory['cristal-vermelho']], [5, 5, 5]);
  assert.equal(p.zeni, 1e6 - L.zeniPorLua);
  assert.equal(forjarLuaCheia(p).ok, false, 'faltam cristais'); assert.equal(p.inventory[L.item], 1, 'nada muda na falha');
  const semEsmeralda = noDrBrief({ ...CRISTAIS(100), 'cristal-esmeralda': 99 }); assert.equal(forjarLuaCheia(semEsmeralda).ok, false);
  const pobre = noDrBrief(CRISTAIS(100), L.zeniPorLua - 1); assert.equal(forjarLuaCheia(pobre).ok, false, 'falta zeni');
  assert.equal(pobre.inventory['cristal-azul'], 100, 'nada é gasto na falha');
  const longe = noDrBrief(CRISTAIS(100)); longe.x += 2000; assert.equal(forjarLuaCheia(longe).ok, false);
});

test('Lua Cheia: só na zona segura dos Campos de Lava; liga a Lua de quem usou por 2 h, soma +2 h e o item é gasto', () => {
  const H = 3600_000, game = new Game({ populate: false }); let agora = 5e12; game.agora = () => agora;
  const p = game.addPlayer('p', 'P', { level: 300 }); p.connected = true; p.inventory[LUA_DE_SANGUE.item] = 3;
  const outro = game.addPlayer('q', 'Q', { level: 300 }); outro.connected = true; game.levar(outro, lugar('vegeta-lava'));
  game.levar(p, lugar('terra-neve'));
  assert.equal(game.usarLuaCheia(p).ok, false, 'fora dos Campos de Lava'); assert.equal(p.inventory[LUA_DE_SANGUE.item], 3);
  game.levar(p, lugar('vegeta-lava')); assert.ok(naZonaSegura(p));
  p.x += 900; assert.ok(!naZonaSegura(p)); assert.equal(game.usarLuaCheia(p).ok, false, 'fora da zona segura');
  game.levar(p, lugar('vegeta-lava'));
  assert.equal(game.usarLuaCheia(p).ok, true);
  assert.equal(p.inventory[LUA_DE_SANGUE.item], 2, 'gasta o item');
  assert.equal(luaDeSangueRestante(p, agora), 2 * H);
  assert.equal(luaDeSangueRestante(outro, agora), 0, 'só para quem usou');
  agora += 30 * 60_000; game.usarLuaCheia(p);
  assert.equal(luaDeSangueRestante(p, agora), 3.5 * H, 'soma +2 h ao que faltava');
  // Com a Lua de todos valendo, a Lua Cheia soma +2 h a ela.
  const q = game.addPlayer('r', 'R', { level: 300 }); q.connected = true; q.inventory[LUA_DE_SANGUE.item] = 1; game.levar(q, lugar('vegeta-lava'));
  game.luaGlobalForcadaAte = agora + H; game.usarLuaCheia(q);
  assert.equal(luaDeSangueRestante(q, agora, game.luaGlobalRestante()), 3 * H);
  game.luaGlobalForcadaAte = 0; assert.equal(luaDeSangueRestante(q, agora, game.luaGlobalRestante()), 3 * H, 'continua depois que a de todos acaba');
});

test('Lua Cheia: o tempo da Lua do jogador é salvo e volta ao carregar o personagem', () => {
  const p = createPlayer('p', 'P', { level: 100 }); p.luaDeSangueAte = 1_234_567_890_123;
  const salvo = JSON.parse(JSON.stringify(exportPlayer(p)));
  assert.equal(salvo.luaDeSangueAte, 1_234_567_890_123);
  assert.equal(createPlayer('p', 'P', salvo).luaDeSangueAte, 1_234_567_890_123);
  assert.equal(createPlayer('p', 'P', { ...salvo, luaDeSangueAte: 'x' }).luaDeSangueAte, 0, 'valor estranho vira 0');
});
