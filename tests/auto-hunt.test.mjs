import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { CURA } from '../public/shared/tecnicas/cura.mjs';
import { GALICK } from '../public/shared/tecnicas/galick-gun.mjs';

test('Galick Gun completa a canalização e preserva o instante inicial da pose', () => {
  const { g, p } = cena({ level: CONFIG.skills.galick, vocacao: 'vegeta' }); p.autoHunt = false;
  const alvo = g.addMob('saibaman', p.x + 140, p.y, p.area);
  p.targetId = alvo.id;
  assert.ok(g.cast(p, 'galick').ok);
  const inicio = p.charge.started;
  while (g.time + .02 < inicio + GALICK.carga) g.tick(.02);
  assert.equal(g.kamehamehas.filter(k => k.galick).length, 0);
  g.tick(.021);
  const disparo = g.kamehamehas.find(k => k.galick);
  assert.ok(disparo);
  assert.equal(disparo.castStarted, inicio);
  assert.ok(disparo.started - inicio >= GALICK.carga);
});

for (const [skill, vocacao, forma] of [
  ['chocolateBeam', 'boo', 'base'], ['supernova', 'boo', 'base'],
  ['finalFlash', 'vegeta', 'ssj'], ['bigBangAttack', 'vegeta', 'ssj'],
  ['ryuken', 'goku', 'ssj3'], ['genki', 'goku', 'base']
]) {
  test(skill + ': Auto Hunt fica parado até o fim da pose de disparo e volta a avançar', () => {
    const { g, p } = cena({ level: 500, vocacao });
    Object.assign(p, { forma, x: 3100, y: 2200, autoAttack: false, autoSkills: true });
    const alvo = g.addMob('saibaman', p.x + 160, p.y, p.area);
    alvo.hp = alvo.maxHp = 1e9;
    g.updateMob = () => {};
    g.steer = (e, m, dt, velocidade) => { e.x += Math.min(m.x-e.x, velocidade * dt); e.moving = true; return true; };
    assert.ok(g.action(p.id, { type: 'configurarComboAutoHunt', combo: {
      ordem: [{ id: skill, ki: 0, minMobs: 1 }], reserva: 0, buff: null
    } }).ok);
    g.tick(.01);
    const canalizando = () => p.charge || p.ryuken || g.genkiCharges[0];
    assert.ok(canalizando());
    const ponto = { x: p.x, y: p.y };
    for (let i = 0; i < 300 && canalizando(); i++) {
      g.tick(.01);
      assert.deepEqual({ x: p.x, y: p.y }, ponto);
      assert.equal(p.moving, false);
    }
    assert.ok(!canalizando(), 'completa a canalização');
    const saiu = g.kamehamehas.length || g.projectiles.some(s => s.kind === skill)
      || p.ryukenLancado || p.genkiLancado || (p.booLancado?.tipo === 'supernova');
    assert.ok(saiu, 'a técnica foi lançada');
    // Pose de disparo na tela: segue parado até ela acabar (Pedro, 03/12/2026: antes a pose deslizava).
    for (let i = 0; i < 100 && g.emPoseDeDisparo(p); i++) { assert.deepEqual({ x: p.x, y: p.y }, ponto); g.tick(.01); }
    assert.ok(!g.emPoseDeDisparo(p), 'a pose de disparo termina');
    g.tick(.01);
    assert.ok(p.x > ponto.x && p.moving, 'retoma a aproximação quando a pose acaba');
    if (skill === 'finalFlash') {
      assert.deepEqual(g.kamehamehas[0].emissor, ponto);
      assert.ok(!g.kamehamehas[0].impacto, 'não espera o feixe atingir o alvo');
    }
  });
}

function cena(save) {
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p', 'Guerreiro', save);
  g.levar(p, lugar('inicial')); p.x += 180; p.seguroAte = 0;
  p.autoFood = false; p.autoHeal = false; p.autoHunt = true;
  return { g, p };
}
const limitar = (g, p, key, value) => g.action(p.id, { type: 'automationThreshold', key, value });

test('poção de Ki e Cura de Vida usam o mesmo cooldown configurado', () => {
  const { g, p } = cena();
  assert.equal(CONFIG.kiCooldown, CURA.cooldown);
  p.ki = 0;
  assert.equal(g.usePotion(p).ok, true);
  assert.equal(p.kiReady, g.time + CURA.cooldown);

  p.hp = 1; p.ki = p.stats.ki;
  assert.equal(g.cast(p, 'heal').ok, true);
  assert.equal(p.healReady, g.time + CURA.cooldown);
});

test('limites padrão de recuperação são validados no servidor', () => {
  const { g, p } = cena();
  assert.deepEqual([p.healThreshold, p.kiThreshold, p.energyPotionThreshold, p.seedThreshold], [70, 25, 50, 30]);
  for (const key of ['healThreshold', 'kiThreshold', 'energyPotionThreshold', 'seedThreshold']) {
    for (const value of [0, -1, 101, 40.5, '60', null, NaN, Infinity]) {
      const antes = p[key]; assert.equal(limitar(g, p, key, value).ok, false); assert.equal(p[key], antes);
    }
    assert.equal(limitar(g, p, key, 1).ok, true);
    assert.equal(limitar(g, p, key, 100).ok, true);
    assert.equal(g.snapshot(p.id).self[key], 100);
  }
  assert.equal(limitar(g, p, 'hp', 99).ok, false);
  assert.equal(limitar(g, p, '__proto__', 99).ok, false);
  assert.equal(g.action(p.id, { type: 'healThreshold', value: 70 }).ok, true, 'ação anterior compatível');
});

test('poção usa o limite personalizado, estoque e recarga existente, sem duplicar uso', () => {
  const { g, p } = cena(); p.autoKi = true;
  limitar(g, p, 'kiThreshold', 60); p.ki = p.stats.ki * .6;
  const itens = p.inventory.ki;
  g.updatePlayer(p, 0); assert.equal(p.inventory.ki, itens, 'limite exato não usa');
  p.ki -= 1; const ki = p.ki;
  g.updatePlayer(p, 0);
  assert.equal(p.inventory.ki, itens - 1);
  assert.equal(p.ki, Math.min(p.stats.ki, ki + p.stats.ki * .45));
  assert.equal(p.kiReady, g.time + CONFIG.kiCooldown);
  p.ki = 0; g.updatePlayer(p, 0); assert.equal(p.inventory.ki, itens - 1);
  g.time = p.kiReady; g.updatePlayer(p, 0); assert.equal(p.inventory.ki, itens - 2);
  p.inventory.ki = 0; p.ki = 0; g.time += CONFIG.kiCooldown;
  g.updatePlayer(p, 0); assert.equal(p.ki, 0, 'sem item não recupera Ki');
});

test('Poção de Energia respeita o limite e usa a mesma recarga que a Poção de Ki', () => {
  const { g, p } = cena();
  p.inventory['pocao-energia'] = 1;
  assert.equal(p.autoEnergyPotion, false);
  g.action(p.id, { type: 'toggle', key: 'autoEnergyPotion', value: true });
  limitar(g, p, 'energyPotionThreshold', 60);
  p.hp = p.stats.hp * .6;
  g.updatePlayer(p, 0);
  assert.equal(p.inventory['pocao-energia'], 1, 'não usa no limite exato');

  p.hp = p.stats.hp * .125;
  p.ki = p.stats.ki * .2;
  const hp = p.hp, ki = p.ki, estoqueKi = p.inventory.ki;
  p.autoKi = true;
  g.updatePlayer(p, 0);
  assert.equal(p.inventory['pocao-energia'], 0);
  assert.equal(p.hp, hp + p.stats.hp * .15);
  assert.equal(p.ki, ki);
  assert.equal(p.inventory.ki, estoqueKi);
  g.updatePlayer(p, 0);
  assert.equal(p.inventory.ki, estoqueKi, 'recarga bloqueia a poção de Ki');
  g.time = p.kiReady;
  g.updatePlayer(p, 0);
  assert.equal(p.inventory.ki, estoqueKi - 1, 'sem estoque de Energia, usa a poção de Ki');
});

test('na recarga compartilhada, Auto Hunt prioriza o menor percentual entre os recursos elegíveis', () => {
  const casos = [
    { hp: .125, ki: .05, consumir: 'ki' },
    { hp: .125, ki: .125, consumir: 'pocao-energia' },
    { hp: .125, ki: .05, limiteKi: 5, consumir: 'pocao-energia' },
    { hp: .0625, ki: .125, estoqueEnergia: 0, consumir: 'ki' },
    { hp: .0625, ki: .125, autoEnergia: false, consumir: 'ki' },
  ];
  for (const { hp, ki, limiteKi = 25, estoqueEnergia = 1, autoEnergia = true, consumir } of casos) {
    const { g, p } = cena();
    p.autoEnergyPotion = autoEnergia;
    p.autoKi = true;
    p.kiThreshold = limiteKi;
    p.inventory['pocao-energia'] = estoqueEnergia;
    p.hp = p.stats.hp * hp;
    p.ki = p.stats.ki * ki;
    const estoqueKi = p.inventory.ki;
    g.updatePlayer(p, 0);
    assert.equal(p.inventory.ki, estoqueKi - Number(consumir === 'ki'));
    assert.equal(p.inventory['pocao-energia'], estoqueEnergia - Number(consumir === 'pocao-energia'));
    assert.equal(p.kiReady, g.time + CONFIG.kiCooldown);
  }
});

test('semente usa potência selecionada, limite próprio e mesma recarga para todas as potências', () => {
  const { g, p } = cena(); p.autoSeed = true; p.hp = p.stats.hp * .6;
  limitar(g, p, 'seedThreshold', 60);
  g.action(p.id, { type: 'selectSeed', potency: 30 });
  const n = p.inventory.seed30;
  g.updatePlayer(p, 0); assert.equal(p.inventory.seed30, n);
  p.hp -= 1; const hp = p.hp; g.updatePlayer(p, 0);
  assert.equal(p.inventory.seed30, n - 1); assert.equal(p.hp, hp + p.stats.hp * .3);
  assert.equal(p.seedReady, g.time + CONFIG.seedCooldown);
  g.action(p.id, { type: 'selectSeed', potency: 100 }); p.hp = 1;
  const n100 = p.inventory.seed100;
  g.updatePlayer(p, 0); assert.equal(p.inventory.seed100, n100);
  g.time = p.seedReady; g.updatePlayer(p, 0);
  assert.equal(p.inventory.seed100, n100 - 1); assert.equal(p.hp, p.stats.hp);
});

test('controles desligados, safe zone e desconexão impedem consumo automático', () => {
  for (const modo of ['desligado', 'principal desligado', 'safe', 'desconectado']) {
    const { g, p } = cena(); p.autoKi = modo !== 'desligado'; p.autoSeed = modo !== 'desligado';
    p.autoEnergyPotion = modo !== 'desligado'; p.inventory['pocao-energia'] = 1;
    p.hp = 1; p.ki = 0;
    if (modo === 'principal desligado') p.autoHunt = false;
    if (modo === 'safe') g.levar(p, lugar('inicial'));
    if (modo === 'desconectado') p.connected = false;
    const inventario = { ...p.inventory };
    g.updatePlayer(p, 0); assert.deepEqual(p.inventory, inventario, modo);
  }
});

test('preferências de recuperação e potência persistem sem reativar caça ao reconectar', () => {
  const { g, p } = cena();
  for (const [key, value] of [['healThreshold', 65], ['kiThreshold', 45], ['energyPotionThreshold', 40], ['seedThreshold', 20]]) limitar(g, p, key, value);
  for (const key of ['autoHeal', 'autoKi', 'autoEnergyPotion', 'autoSeed']) g.action(p.id, { type: 'toggle', key, value: true });
  g.action(p.id, { type: 'selectSeed', potency: 50 });
  p.autoHunt = true; p.autoAttack = true; p.autoSkills = true;
  const salvo = g.exportPlayer(p), q = g.addPlayer('reconectado', 'Teste', salvo);
  assert.deepEqual([q.healThreshold, q.kiThreshold, q.energyPotionThreshold, q.seedThreshold, q.seedSelected], [65,45,40,20,50]);
  assert.deepEqual([q.autoHeal, q.autoKi, q.autoEnergyPotion, q.autoSeed, q.autoFood], [true,true,true,true,false]);
  assert.deepEqual([q.autoHunt, q.autoAttack, q.autoSkills], [false,false,false]);
  const antigo = g.addPlayer('antigo', 'Antigo', { kiThreshold: '90', seedThreshold: -5, seedSelected: 999 });
  assert.deepEqual([antigo.kiThreshold, antigo.seedThreshold, antigo.seedSelected], [25,30,15]);
});

test('iniciar e pausar a caça preserva limites de recuperação e toggles independentes', () => {
  const { g, p } = cena(); limitar(g, p, 'kiThreshold', 55); limitar(g, p, 'seedThreshold', 35);
  assert.equal(g.action(p.id, { type: 'hunt', enabled: true }).ok, true);
  assert.equal(p.autoHunt, true); assert.equal(p.autoAttack, true); assert.equal(p.autoSkills, true);
  g.action(p.id, { type: 'toggle', key: 'autoSkills', value: false });
  assert.equal(p.autoHunt, true); assert.equal(p.autoSkills, false);
  g.action(p.id, { type: 'hunt', enabled: false });
  assert.equal(p.autoHunt, false); assert.deepEqual([p.kiThreshold,p.seedThreshold], [55,35]);
});

test('Auto Hunt OFF bloqueia todo combate e recuperação mesmo com opções marcadas', () => {
  const { g, p } = cena();
  for (const key of ['autoAttack','autoSkills','autoHeal','autoKi','autoSeed','autoFood']) p[key] = true;
  g.action(p.id, { type: 'hunt', enabled: false });
  const m = g.addMob('melee', p.x + 30, p.y, p.area); m.hp = m.maxHp = 10000;
  p.targetId = m.id; p.hp = 1; p.ki = p.stats.ki * .1;
  const antes = structuredClone([p.hp,p.ki,p.inventory,m.hp]);
  g.updatePlayer(p, 0);
  assert.deepEqual([p.hp,p.ki,p.inventory,m.hp], antes);
  assert.equal(p.charge, null); assert.equal(g.projectiles.length, 0);
  assert.ok(['autoAttack','autoSkills','autoHeal','autoKi','autoSeed','autoFood'].every(key => p[key]));
  p.ki = p.stats.ki;
  assert.equal(g.cast(p, 'heal').ok, true, 'uso manual continua disponível');
});

test('desligar cancela carga automática pendente e preserva carga manual', () => {
  for (const automated of [true,false]) {
    const { g, p } = cena();
    const alvo = g.addMob('melee', p.x+70, p.y, p.area);
    p.charge = { targetId:alvo.id, automated, until: g.time + .2, started: g.time, direction: {x:1,y:0}, nivel:1 };
    g.action(p.id, { type:'hunt', enabled:false });
    g.updatePlayer(p, 0);
    assert.equal(Boolean(p.charge), !automated);
  }
});

test('Auto Hunt seleciona mob alcançável entre o raio antigo e 700 unidades, com e sem técnicas',()=>{
 for(const autoSkills of [false,true]){
  const {g,p}=cena();p.autoSkills=autoSkills;
  const alvo=g.addMob('melee',p.x+600,p.y,p.area);alvo.speed=0;alvo.agressivo=false;
  const antes=p.x;g.tick(.01);
  assert.equal(p.targetId,alvo.id);assert.ok(p.x>antes,'começa a perseguir sem esperar patrulha aproximar');
 }
});
test('raio maior não seleciona mob fora de 700, morto, protegido ou de outra hunt',()=>{
 const {g,p}=cena();
 const longe=g.addMob('melee',p.x+701,p.y,p.area);
 const morto=g.addMob('melee',p.x+100,p.y,p.area);morto.hp=0;
 const outro=g.addMob('melee',p.x+200,p.y,'media');
 assert.equal(g.alvoMaisProximo(p),null);
 const seguro=g.addMob('melee',lugar('inicial').chegada.x,lugar('inicial').chegada.y,p.area);
 // addMob evita a zona segura; posiciona explicitamente para validar a filtragem.
 seguro.x=lugar('inicial').chegada.x;seguro.y=lugar('inicial').chegada.y;
 assert.equal(g.alvoMaisProximo(p),null);
 assert.ok(longe.hp>0&&outro.hp>0);assert.equal(CONFIG.autoHuntRaio,700);
});

for (const [tipo, raro] of [['subboss', false], ['neva', true]]) {
  test('Auto Hunt interrompe a perseguição de mob comum para derrotar ' + tipo, () => {
    const { g, p } = cena({ level: 100 });
    p.autoAttack = true;
    p.autoSkills = false;
    const comum = g.addMob('melee', p.x + 110, p.y, p.area);
    comum.agressivo = false;
    g.tick(.05);
    assert.equal(p.targetId, comum.id);

    const chefe = g.addMob(tipo, p.x + 155, p.y, p.area);
    chefe.raro = raro;
    chefe.hp = 1;
    g.tick(.05);
    assert.equal(p.targetId, chefe.id);
    for (let i = 0; i < 30 && chefe.hp > 0; i++) g.tick(.05);
    assert.equal(chefe.hp, 0, 'o ataque automático derrota o chefe');
    g.tick(.05);
    assert.equal(p.targetId, comum.id, 'retoma o alvo comum quando o chefe cai');
  });
}

test('Auto Hunt prioriza o chefe que mira o jogador e ignora o chefe pessoal alheio', () => {
  const { g, p } = cena();
  const protegido = g.addMob('cellSemiperfeito', p.x + 60, p.y, p.area);
  protegido.dono = 'outro-jogador';
  const perto = g.addMob('subboss', p.x + 130, p.y, p.area);
  const ameaca = g.addMob('neva', p.x + 230, p.y, p.area);
  p.targetId = perto.id;
  assert.equal(g.alvoMaisProximo(p), perto);
  ameaca.alvoId = p.id;
  assert.equal(g.alvoMaisProximo(p), ameaca);
  perto.hp = 0;
  ameaca.hp = 0;
  assert.equal(g.alvoMaisProximo(p), null);
});

test('Auto Hunt não desliza na pose do soco: fica parado ~0,36 s e depois continua a aproximação', () => {
  const { g, p } = cena({ level: 100 });
  Object.assign(p, { autoAttack: true, autoSkills: false });
  const alvo = g.addMob('melee', p.x + 65, p.y, p.area);
  alvo.hp = alvo.maxHp = 1e9; alvo.agressivo = false;
  g.updateMob = () => {};
  g.steer = (e, m, dt, velocidade) => { e.x += Math.min(m.x - e.x, velocidade * dt); e.moving = true; return true; };
  const ponto = p.x;
  g.tick(.01);
  const soco = g.events.find(e => e.type === 'punch' && e.playerId === p.id);
  assert.ok(soco, 'socou ao chegar perto');
  assert.equal(p.x, ponto, 'nem o passo em que o soco sai desliza');
  while (g.time - soco.at < .34) { g.tick(.02); assert.equal(p.x, ponto); assert.equal(p.moving, false); }
  for (let i = 0; i < 5; i++) g.tick(.02);
  assert.ok(p.x > ponto, 'volta a andar quando a pose acaba');
});
