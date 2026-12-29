import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { norm } from '../public/shared/nucleo/math.mjs';
import { KAME, ESTAGIOS_KAME, estagioKame, quadroKame, geometriaKame, origemKame, atingidoPeloKame, IMPACTO_KAME, atingidoPeloImpactoKame } from '../public/shared/tecnicas/kamehameha.mjs';

const mesmaDirecao = (a, b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-9);
const passar = (g, s) => { for (let i = 0; i < Math.round(s / .01); i++) g.tick(.01); };
function cena(nivel = CONFIG.skills.kame) {
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p');
  g.levar(p, lugar('inicial')); p.x += 300; p.seguroAte = 0;
  p.level = nivel; p.stats = statsFor(nivel); p.hp = p.stats.hp; p.ki = p.stats.ki;
  p.autoAttack = false; p.autoSkills = false;
  const mob = (x, y = 0, area = p.area) => {
    const m = g.addMob('melee', p.x + KAME.mao + x, p.y + y, area);
    m.hp = m.maxHp = 100000; m.speed = 0; m.attackReady = Infinity; m.agressivo = false; return m;
  };
  return { g, p, mob };
}
test('estágios começam no desbloqueio e evoluem nos níveis 40, 80, 120, 160 e 200', () => {
  for (const [nivel, esperado] of [[1,40],[39,40],[40,40],[79,40],[80,80],[119,80],[120,120],[159,120],[160,160],[199,160],[200,200],[1000,200]]) assert.equal(estagioKame(nivel).nivel, esperado);
  for (let i = 0; i < 16; i++) assert.equal(quadroKame(i * .08 + .001), i);
  assert.equal(quadroKame(1.28), -1); assert.equal(quadroKame(-.01), -1);
});
for (const e of ESTAGIOS_KAME) {
  test('estágio ' + e.nivel + ' (arte ' + e.pacote + '): 16 quadros RGBA e alcance máximo exato', async () => {
    const png = await readFile(new URL('../public' + e.imagem, import.meta.url));
    assert.equal(png.readUInt32BE(16), 443 * 4); assert.equal(png.readUInt32BE(20), 221 * 4); assert.equal(png[25], 6);
    const json = JSON.parse(await readFile(new URL('../public/assets/skills/kamehameha/nivel-' + e.pacote + '/animation.json', import.meta.url)));
    assert.equal(json.frame_count, 16); assert.equal(json.range_tiles * json.tile_size, e.alcance);
    assert.equal(e.quadros.length, 16);
    const alcances = e.quadros.map((q, i) => {
      assert.ok(q.ponta < 443 && q.esquerda >= 0 && q.topo >= 0 && q.fundo < 221);
      return geometriaKame(e.nivel, i * .08 + .001).alcance;
    });
    assert.ok(Math.abs(Math.max(...alcances) - e.alcance) < .0001);
    assert.equal(alcances[0], 0);
  });
  test('estágio ' + e.nivel + ': acerta alvos e preserva custo e dano', () => {
    const { g, p, mob } = cena(Math.max(CONFIG.skills.kame, e.nivel));
    const a = mob(25), b = mob(57), longe = mob(e.alcance + 2), atras = mob(-30), lado = mob(50, 150), outroLugar = mob(40, 0, 'media');
    p.targetId = a.id;
    const ki = p.ki; assert.equal(g.cast(p, 'kame').ok, true);
    assert.equal(ki - p.ki, p.level >= 100 ? 40 : 15); assert.equal(p.kameReady - g.time, CONFIG.skillCooldowns.kame);
    passar(g, .6); assert.equal(a.hp, a.maxHp, 'sem dano durante carga');
    passar(g, 1.5);
    for (const m of [a, b]) { assert.ok(m.hp < m.maxHp); assert.equal(g.events.filter(ev => ev.type === 'damage' && ev.targetId === m.id).length, 1); }
    for (const m of [longe, atras, lado, outroLugar]) assert.equal(m.hp, m.maxHp);
    const esperado = Math.max(1, Math.round(p.stats.attack * 4.2 * 100 / (100 + (a.defesa ?? 1) * 3)));
    assert.equal(a.maxHp - a.hp, esperado, 'mesma fórmula de dano');
    assert.equal(g.kamehamehas.length, 0, 'limpa efeitos concluídos');
  });
}
test('colisão acompanha todas as oito direções', () => {
  const g = geometriaKame(200, .721);
  for (let i = 0; i < 8; i++) {
    const d = { x: Math.cos(i * Math.PI / 4), y: Math.sin(i * Math.PI / 4) }, o = origemKame({ x: 1000, y: 1000 }, d);
    assert.ok(atingidoPeloKame({ x: o.x + d.x * 100, y: o.y + d.y * 100 }, o, d, g));
    assert.equal(atingidoPeloKame({ x: o.x - d.x * 40, y: o.y - d.y * 40 }, o, d, g), false);
  }
});
test('evolução é automática no próximo disparo; estágio atual fica estável', () => {
  // Kamehameha libera no 80 (Pedro, 01/12/2026): o primeiro disparo já sai no estágio 80.
  const { g, p, mob } = cena(80); p.targetId = mob(100).id; g.cast(p, 'kame'); assert.equal(p.charge.nivel, 80);
  p.level = 120; p.stats = statsFor(120); passar(g, .7); assert.equal(g.kamehamehas[0].nivel, 80);
  passar(g, 4.4); p.ki = p.stats.ki; g.cast(p, 'kame'); assert.equal(p.charge.nivel, 120);
});
test('safe zone, portal, desconexão e morte cancelam feixe; snapshot não vaza entre hunts', () => {
  for (const sair of [p => { p.connected = false; }, p => { p.hp = 0; }, (p, g) => g.levar(p, lugar('media')), p => { p.x = lugar('inicial').chegada.x; }]) {
    const { g, p, mob } = cena(); p.targetId = mob(100).id; g.cast(p, 'kame'); passar(g, .7); assert.equal(g.kamehamehas.length, 1);
    const outro = g.addPlayer('outro'); g.levar(outro, lugar('media'));
    assert.equal(g.snapshot(outro.id).kamehamehas.length, 0);
    sair(p, g); g.tick(.01); assert.equal(g.kamehamehas.length, 0);
  }
});
test('dano preserva os multiplicadores de SSJ e Kaioken sem acumular formas (Pedro, 09/11)', () => {
  for (const [forma, fator] of [['ssj',6],['kaioken',4.2*1.4],['base',4.2]]) {
    const { g, p, mob } = cena(CONFIG.skills.kame), m = mob(30); p.targetId = m.id; p.forma = forma;
    g.cast(p, 'kame'); passar(g, 1.7);
    const dano = Math.round(p.stats.attack * fator * 100 / (100 + (m.defesa ?? 1) * 3));
    assert.equal(m.maxHp - m.hp, dano);
  }
});

test('auto técnicas só inicia a carga dentro do alcance', () => {
  for (const dentro of [true, false]) {
    const { g, p, mob } = cena(CONFIG.skills.kame), m = mob(dentro ? 100 : 450); p.targetId = m.id; p.autoSkills = true; p.autoHunt = true;
    g.tick(.01); assert.equal(Boolean(p.charge), dentro);
    if (!dentro) assert.equal(p.charge,null,'não prepara fora do alcance');
  }
});
test('Kamehameha mira o selecionado mesmo com Auto Hunt OFF, mouse e corpo em outras direções', () => {
  const { g, p, mob } = cena(CONFIG.skills.kame), alvo = mob(0, 100), bloqueador = mob(20);
  p.targetId = alvo.id;p.facing={x:-1,y:0};p.aim=bloqueador;
  assert.ok(g.cast(p,'kame').ok);
  mesmaDirecao(p.charge.direction,norm(alvo.x-p.x,alvo.y-p.y));
  alvo.x+=40;g.tick(.01);mesmaDirecao(p.charge.direction,norm(alvo.x-p.x,alvo.y-p.y));
  passar(g,1);assert.ok(alvo.hp<alvo.maxHp);assert.equal(bloqueador.hp,bloqueador.maxHp);
});
test('sem alvo selecionado ou fora do alcance não gasta Ki nem entra em recarga', () => {
  const {g,p,mob}=cena();const alvo=mob(400),ki=p.ki,recarga=p.kameReady;
  for(const id of [null,alvo.id]) {p.targetId=id;assert.equal(g.cast(p,'kame').ok,false);assert.equal(p.ki,ki);assert.equal(p.kameReady,recarga);}
});
test('auto caça OFF: soco, rajada e Genki não viram o corpo para o alvo selecionado', () => {
  for (const skill of ['basic', 'ki', 'genki']) {
    const { g, p, mob } = cena(skill === 'genki' ? CONFIG.skills.genki : 50), m = mob(30); p.targetId = m.id;
    p.facing = { x: 0, y: 1 };
    assert.ok(g.cast(p, skill, true).ok); assert.deepEqual(p.facing, { x: 0, y: 1 });
  }
});
test('virar durante a carga orienta o feixe; após colisão o impacto fica fixo', () => {
  const { g, p, mob } = cena(CONFIG.skills.kame), emCima = mob(-KAME.mao, -100), naDireita = mob(100);
  p.targetId = emCima.id;g.cast(p, 'kame');
  g.setInput(p.id, { x: 0, y: -1 }); g.tick(.01);
  mesmaDirecao(p.charge.direction, p.facing);
  p.input = { x: 0, y: 0 }; passar(g, .7);
  mesmaDirecao(g.kamehamehas[0].direction, norm(emCima.x-p.x,emCima.y-p.y));
  passar(g, .25); // O estágio inicial é menor; aguarda o feixe crescer até o alvo.
  assert.ok(emCima.hp < emCima.maxHp);
  const fixo = structuredClone(g.snapshot(p.id).kamehamehas[0]);
  p.facing = { x: 1, y: 0 }; g.tick(.01);
  const k = g.kamehamehas[0]; assert.deepEqual(k.direction, fixo.direction);
  assert.deepEqual(k.impacto, fixo.impacto);
  passar(g, .6); assert.equal(naDireita.hp, naDireita.maxHp);
  assert.equal(g.events.filter(e => e.type === 'damage' && e.targetId === emCima.id).length, 1);
});
test('auto caça parada vira para o inimigo e acerta Kamehameha nas oito direções', () => {
  for (let i = 0; i < 8; i++) {
    const { g, p, mob } = cena(CONFIG.skills.kame), d = { x: Math.cos(i * Math.PI / 4), y: Math.sin(i * Math.PI / 4) };
    const m = mob(-KAME.mao + d.x * 40, d.y * 40);
    g.action(p.id, { type: 'hunt' }); p.autoAttack = false;
    p.facing = { x: -d.x, y: -d.y }; g.tick(.01);
    mesmaDirecao(p.facing, norm(m.x - p.x, m.y - p.y));
    mesmaDirecao(p.charge.direction, p.facing);
    passar(g, 1.7); assert.ok(m.hp < m.maxHp, 'acertou direção ' + i);
  }
});
test('auto caça acompanha durante carga e mantém impacto após colisão', () => {
  const { g, p, mob } = cena(CONFIG.skills.kame), m = mob(110);
  g.action(p.id, { type: 'hunt' }); p.autoAttack = false; g.tick(.01);
  assert.ok(p.charge);
  m.y += 50; g.tick(.01);
  mesmaDirecao(p.charge.direction, norm(m.x - p.x, m.y - p.y));
  passar(g, .7);
  const feixe = g.kamehamehas[0];
  mesmaDirecao(feixe.direction, norm(m.x - feixe.emissor.x, m.y - feixe.emissor.y));
  for (let i = 0; i < 90 && !feixe.impacto; i++) g.tick(.01);
  const impacto = structuredClone(g.kamehamehas[0].impacto);
  assert.ok(impacto);
  m.y -= 80; g.tick(.01);
  assert.deepEqual(g.kamehamehas[0].impacto, impacto);
  passar(g, .8); assert.ok(m.hp < m.maxHp);
});
test('renderização reutiliza imagens e quadros, aguarda carregamento e mantém escala uniforme', async () => {
  const anteriorImage = globalThis.Image, anteriorDocument = globalThis.document, imagens = [], canvases = [];
  globalThis.Image = class { complete = false; naturalWidth = 0; constructor() { imagens.push(this); } };
  globalThis.document = { createElement() {
    const c = { getContext: () => ({ drawImage() {}, createLinearGradient: () => ({ addColorStop() {} }), fillRect() {} }) };
    canvases.push(c); return c;
  } };
  try {
    const { desenharKame, carregarKame, desenharKameComProfundidade, kameSobrePersonagem } = await import('../public/render/vfx/kamehameha.mjs');
    const efeito = { x: 200, y: 200, direction: { x: -1, y: 0 }, nivel: 200, started: 0 }, escalas = [], rotacoes = [], desenhos = [];
    const ctx = { save() {}, restore() {}, translate() {}, rotate(a) { rotacoes.push(a); }, scale(x, y) { escalas.push([x, y]); }, drawImage(...args) { desenhos.push(args); } };
    assert.equal(desenharKame(ctx, efeito, .1), false);
    Object.assign(carregarKame(200), { complete: true, naturalWidth: 1772 });
    for (let i = 0; i < 16; i++) assert.ok(desenharKame(ctx, efeito, i * .08 + .001));
    for (let i = 0; i < 100; i++) desenharKame(ctx, efeito, .721);
    assert.equal(imagens.length, 1); assert.equal(canvases.length, 16);
    assert.ok(escalas.every(([x, y]) => x === y)); assert.ok(rotacoes.every(r => r === Math.PI));
    assert.ok(escalas.every(([x]) => x === estagioKame(200).escala * .5), 'metade do volume anterior');
    assert.ok(desenhos.every(([, x]) => x === -2), 'só margem transparente fica atrás das mãos');
    const g = geometriaKame(200, .721);
    assert.equal(g.raio, g.q.raio * g.estagio.escala * .5, 'largura de dano acompanha o feixe menor');
    assert.equal(desenharKame(ctx, efeito, 1.3), false);
    // O sprite, e não um retângulo de recorte, determina a oclusão quando olhamos para cima.
    for (const direction of [{ x: 0, y: -1 }, { x: 1, y: -1 }, { x: -1, y: -1 }, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: -1, y: 1 }]) {
      const ordem = [], camada = { ...ctx, drawImage() { ordem.push('feixe'); } };
      assert.ok(desenharKameComProfundidade(camada, { ...efeito, direction }, .721, () => ordem.push('personagem')));
      assert.equal(kameSobrePersonagem(direction), direction.y > 0);
      assert.deepEqual(ordem, direction.y > 0 ? ['feixe'] : ['feixe', 'personagem']);
    }
  } finally {
    if (anteriorImage === undefined) delete globalThis.Image; else globalThis.Image = anteriorImage;
    if (anteriorDocument === undefined) delete globalThis.document; else globalThis.document = anteriorDocument;
  }
});


test('silhueta do impacto gira nas oito direções e exclui cantos transparentes', () => {
  for(let i=0;i<8;i++) {
    const d={x:Math.cos(i*Math.PI/4),y:Math.sin(i*Math.PI/4)},impacto={contatoX:200,contatoY:200};
    const ponto=(a,l)=>({x:200+a*d.x-l*d.y,y:200+a*d.y+l*d.x});
    assert.ok(atingidoPeloImpactoKame(ponto(32,0),impacto,d));
    for(const [a,l] of [[95,95],[-40,0],[140,0]])assert.equal(atingidoPeloImpactoKame(ponto(a,l),impacto,d),false);
  }
});
test('alvo selecionado recebe dano completo e impacto persiste após sua morte', () => {
  const { g, p, mob } = cena(150);
  const distante = mob(180), centro = mob(92), esquerda = mob(92, -32), direita = mob(92,32), fora = mob(155), primeiro = mob(60);
  primeiro.hp = 1;p.targetId=primeiro.id;
  g.cast(p,'kame');passar(g,.8);
  assert.equal(primeiro.hp,0);
  assert.equal(g.kamehamehas.length,1);assert.ok(g.kamehamehas[0].impacto);
  for(const alvo of [centro,esquerda,direita]) assert.ok(alvo.hp<alvo.maxHp);
  for(const alvo of [distante,fora]) assert.equal(alvo.hp,alvo.maxHp);
  const pos=structuredClone(g.kamehamehas[0].impacto);
  p.x+=20;p.facing={x:0,y:-1};passar(g,.2);
  assert.deepEqual(g.kamehamehas[0].impacto,pos);
  for(const alvo of [primeiro,centro,esquerda,direita]) assert.equal(g.events.filter(e=>e.type==='damage'&&e.targetId===alvo.id).length,1);
  passar(g,1.4);assert.equal(g.kamehamehas.length,0);
});
test('folha de impacto contém grade 4 × 4 com transparência',async()=>{
  const png=await readFile(new URL('../public'+IMPACTO_KAME.imagem,import.meta.url));
  assert.equal(png.readUInt32BE(16),1024);assert.equal(png.readUInt32BE(20),1024);assert.equal(png[25],6);
});

test('alvo selecionado não é interceptado; dano secundário é dividido só entre mobs da silhueta',()=>{
  const {g,p,mob}=cena(CONFIG.skills.kame),bloqueador=mob(30),alvo=mob(110),a=mob(142),b=mob(142,32),fora=mob(200,90),outraHunt=mob(142,0,'media');
  p.targetId=alvo.id;const raw=p.stats.attack*4.2;
  assert.ok(g.cast(p,'kame').ok);passar(g,1.1);
  assert.equal(alvo.maxHp-alvo.hp,Math.round(raw*100/(100+(alvo.defesa??1)*3)));
  for(const m of [a,b])assert.equal(m.maxHp-m.hp,Math.round(raw/2*100/(100+(m.defesa??1)*3)));
  for(const m of [bloqueador,fora,outraHunt])assert.equal(m.hp,m.maxHp);
  passar(g,.5);for(const m of [alvo,a,b])assert.equal(g.events.filter(e=>e.type==='damage'&&e.targetId===m.id).length,1);
});
test('trocar seleção durante carga não redireciona técnica já iniciada; alvo inválido cancela',()=>{
  for(const invalidar of [m=>{m.hp=0;},m=>{m.area='media';}]){
    const {g,p,mob}=cena(CONFIG.skills.kame),alvo=mob(110),outro=mob(0,100);p.targetId=alvo.id;g.cast(p,'kame');p.targetId=outro.id;
    assert.equal(p.charge.targetId,alvo.id);invalidar(alvo);passar(g,1.1);assert.equal(outro.hp,outro.maxHp);assert.equal(g.kamehamehas.length,0);
  }
});

test('alvo selecionado colado ou sobreposto ao jogador também é atingido',()=>{
  for(const distancia of [0,5,19]){
    const {g,p,mob}=cena(CONFIG.skills.kame),alvo=mob(distancia-KAME.mao);p.targetId=alvo.id;
    assert.ok(g.cast(p,'kame').ok);passar(g,1);assert.ok(alvo.hp<alvo.maxHp);
  }
});

for(const nivel of [80,120,160,200])test('Auto Hunt nível '+nivel+': Kamehameha para no limite e avança após soltar',()=>{
  const {g,p,mob}=cena(nivel),alcance=estagioKame(nivel).alcance+KAME.mao;
  const alvo=mob(alcance+70-KAME.mao);
  p.autoHunt=true;p.autoSkills=true;p.autoAttack=false;
  g.steer=(e,m,dt,v)=>{e.x+=Math.min(m.x-e.x,dt*v);e.moving=true;return true;};
  g.tick(.01);
  assert.equal(p.charge,null);
  let disparo, ponto;
  for(let i=0;i<200&&!disparo;i++){
    g.tick(.01);
    if(p.charge && !ponto){
      const distancia=g.distanciaAoCorpo(p,alvo);
      assert.ok(distancia<=alcance&&distancia>alcance-p.stats.mobility*.02);
      ponto={x:p.x,y:p.y};
    }
    if(ponto){assert.equal(p.x,ponto.x);assert.equal(p.y,ponto.y);assert.equal(p.moving,false);}
    disparo=g.kamehamehas[0];
  }
  assert.ok(disparo);
  assert.deepEqual(disparo.emissor,ponto);
  // Fica parado só no quadro de soltar (0,5 s); depois volta a andar e o feixe segue do ponto de saída.
  for(let i=0;i<100&&g.emPoseDeDisparo(p);i++){assert.equal(p.x,ponto.x);g.tick(.01);}
  g.tick(.01);
  assert.ok(p.x>ponto.x);
  assert.deepEqual(disparo.emissor,ponto);
  passar(g, .5);
  assert.ok(alvo.hp<alvo.maxHp,'atinge o alvo mesmo com o lançador em movimento');
});
test('Kamehameha cancela a carga automática ao perder alcance ou pausar a caça',()=>{
  for(const pausar of [false,true]){
    const {g,p,mob}=cena(CONFIG.skills.kame);
    const alvo=mob(100);
    p.autoHunt=true;p.autoSkills=true;
    g.tick(.01);assert.ok(p.charge);
    if(pausar)g.action(p.id,{type:'hunt',enabled:false});
    else alvo.x+=400;
    passar(g,.9);
    assert.equal(p.charge,null);
    assert.equal(g.kamehamehas.length,0);
  }
});

test('Auto Hunt transfere a carga de Kamehameha para outro mob sem cobrar Ki novamente',()=>{
  const {g,p,mob}=cena(CONFIG.skills.kame),primeiro=mob(80),seguinte=mob(110);
  p.autoHunt=true;p.autoSkills=true;
  g.tick(.01);
  assert.ok(p.charge);assert.equal(p.charge.targetId,primeiro.id);
  const kiDepoisDoCast=p.ki;
  primeiro.hp=0;
  g.tick(.01);
  assert.ok(p.charge,'a animação de carga continua');
  assert.equal(p.charge.targetId,seguinte.id);
  assert.equal(p.ki,kiDepoisDoCast,'a troca de alvo não cobra Ki outra vez');
});

test('Auto Hunt escolhe Rajada de Ki em vez de Kamehameha quando o alvo cai com o golpe barato',()=>{
  const {g,p,mob}=cena(30),alvo=mob(100); // rajada libera no 30 (Pedro, 01/12/2026)
  p.autoHunt=true;p.autoSkills=true;p.autoAttack=true;
  alvo.hp=Math.round(p.stats.attack*1.2);
  const ki=p.ki;
  g.tick(.01);
  assert.equal(p.charge,null);
  assert.equal(ki-p.ki,7);
  assert.ok(g.projectiles.some(s=>s.kind==='ki'));
});

test('Auto Hunt não gasta Ki em alvo que o golpe básico derrota',()=>{
  const {g,p,mob}=cena(20),alvo=mob(25);
  p.autoHunt=true;p.autoSkills=true;p.autoAttack=true;alvo.hp=1;
  const ki=p.ki;
  g.tick(.01);
  assert.equal(alvo.hp,0);
  assert.equal(p.ki,ki);
  assert.equal(p.charge,null);
  assert.equal(g.projectiles.filter(s=>s.kind==='ki').length,0);
});
