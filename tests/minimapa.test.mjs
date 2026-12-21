import test from 'node:test';
import assert from 'node:assert/strict';
import { MINIMAPA, tamanhoMinimapa, zoomMinimapa, vistaMinimapa, caixaConteudoMinimapa, pontoDoMinimapa, arrastarMinimapa } from '../public/render/mapa/minimapa.mjs';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/index.mjs';
import { PLANETS, ZONES, OBSTACLES } from '../public/shared/nucleo/config.mjs';
import { zoomFromWheel } from '../public/render/mapa/camera.mjs';

test('tamanho fica entre o atual e o dobro; zoom do minimapa tem limites independentes da câmera', () => {
  assert.equal(tamanhoMinimapa(.5), 1); assert.equal(tamanhoMinimapa(3), 2);
  for (const tamanho of [1,1.25,1.5,1.75,2]) assert.equal(tamanhoMinimapa(tamanho), tamanho);
  assert.equal(zoomMinimapa(1, -1e6), 4); assert.equal(zoomMinimapa(1, 1e6), 0.33);
  assert.equal(zoomFromWheel(1, -10000), 2, 'câmera preserva os próprios limites');
  assert.ok(Math.abs(zoomMinimapa(1, -16) - zoomMinimapa(1, -1, 1)) < 1e-9);
  assert.ok(Math.abs(zoomMinimapa(1, -600) - zoomMinimapa(1, -1, 2)) < 1e-9);
});

test('clique corresponde ao recorte exibido, com zoom e tamanhos diferentes', () => {
  const mundo = { w: 10000, h: 8000 }, jogador = { x: 5000, y: 4000 };
  for (const zoom of [1,1.5,2,4]) {
    const vista = vistaMinimapa(mundo, null, jogador, 240, 176, zoom);
    assert.equal(vista.w, MINIMAPA.vista / zoom);
    for (const tamanho of [1,1.5,2]) {
      const caixa = { left: 100, top: 70, width: 240 * tamanho, height: 176 * tamanho };
      const centro = pontoDoMinimapa(caixa.left + caixa.width / 2, caixa.top + caixa.height / 2, caixa, vista);
      assert.deepEqual(centro, jogador);
      const canto = pontoDoMinimapa(caixa.left + caixa.width, caixa.top + caixa.height, caixa, vista);
      assert.deepEqual(canto, { x: vista.x + vista.w, y: vista.y + vista.h });
      assert.equal(pontoDoMinimapa(caixa.left - 1, caixa.top, caixa, vista), null);
    }
  }
  assert.equal(pontoDoMinimapa(0, 0, { left: 0, top: 0, width: 0, height: 0 }, null), null);
});

test('clique usa a área interna visível do canvas quando o minimapa tem borda e escala CSS', () => {
  const vista = { x: 1000, y: 2000, w: 2400, h: 1760 };
  for (const escala of [.75, 1, 1.5, 2]) {
    const caixa = caixaConteudoMinimapa({ left: 100, top: 50, width: 242 * escala, height: 178 * escala },
      { offsetWidth: 242, offsetHeight: 178, clientLeft: 1, clientTop: 1, clientWidth: 240, clientHeight: 176 });
    assert.deepEqual(pontoDoMinimapa(caixa.left + caixa.width / 2, caixa.top + caixa.height / 2, caixa, vista), { x: 2200, y: 2880 });
    assert.deepEqual(pontoDoMinimapa(caixa.left + caixa.width, caixa.top + caixa.height, caixa, vista), { x: 3400, y: 3760 });
  }
});

test('minimapa e cliques permanecem dentro do lugar atual, inclusive nas bordas e com zoom afastado', () => {
  for (const area of ZONES) for (const zoom of [1,2,4]) {
    const mundo = PLANETS[area.planet];
    for (const jogador of [{ x: area.x, y: area.y }, { x: area.x + area.w, y: area.y + area.h }]) {
      const vista = vistaMinimapa(mundo, area, jogador, 480, 352, zoom);
      assert.ok(vista.x >= area.x - 1e-9 && vista.y >= area.y - 1e-9);
      assert.ok(vista.x + vista.w <= area.x + area.w + 1e-9 && vista.y + vista.h <= area.y + area.h + 1e-9);
    }
  }
});

test('cada aumento de zoom altera o recorte, inclusive quando a área cabe inteira', () => {
  for (const mundo of [PLANETS.terra, { w: 300, h: 200 }, { w: 10000, h: 8000 }]) {
    let anterior = vistaMinimapa(mundo, null, null, 240, 176, 1);
    for (const zoom of [1.1,1.25,1.5,2,3,4]) {
      const atual = vistaMinimapa(mundo, null, null, 240, 176, zoom);
      assert.ok(atual.w < anterior.w && atual.h < anterior.h, 'zoom tem efeito visível');
      anterior = atual;
    }
  }
});

test('arrasto desloca só a visão, respeita bordas e mantém o clique alinhado com o mapa explorado', () => {
  const mundo = { w: 10000, h: 8000 }, limite = { x: 1000, y: 1000, w: 6000, h: 4000 };
  const vista = vistaMinimapa(mundo, limite, { x: 4000, y: 3000 }, 240, 176, 2);
  const caixa = { left: 10, top: 20, width: 240, height: 176 };
  const centro = arrastarMinimapa(vista, 60, 44, caixa, limite);
  assert.deepEqual(centro, { x: 3700, y: 2780 });
  const deslocada = vistaMinimapa(mundo, limite, centro, 240, 176, 2);
  assert.deepEqual(pontoDoMinimapa(130, 108, caixa, deslocada), centro);
  const borda = arrastarMinimapa(vista, -1e6, -1e6, caixa, limite);
  const final = vistaMinimapa(mundo, limite, borda, 240, 176, 2);
  assert.equal(final.x + final.w, limite.x + limite.w);
  assert.equal(final.y + final.h, limite.y + limite.h);
});

test('destino obtido pelo minimapa usa o movimento autoritativo e contorna estrutura sem atravessá-la', () => {
  const g = new Game({ now: 1000, populate: false }), p = g.addPlayer('p');
  // Avenida de cima da Cidade do Oeste (Terra): chão livre, y 1100.
  const Y = 1100; p.x = 700; p.y = Y;
  const obstaculo = { planet: 'terra', x: 900, y: Y, r: 55 };
  OBSTACLES.push(obstaculo);
  try {
    const vista = vistaMinimapa(PLANETS.terra, null, p, 240, 176);
    const caixa = { left: 20, top: 30, width: 480, height: 352 };
    const destino = pontoDoMinimapa(20 + (1100 - vista.x) / vista.w * 480, 30 + (Y - vista.y) / vista.h * 352, caixa, vista);
    assert.ok(Math.abs(destino.x - 1100) < 1e-9 && Math.abs(destino.y - Y) < 1e-9);
    assert.equal(g.action(p.id, { type: 'moveTo', ...destino }).ok, true);
    let desvio = 0;
    for (let i = 0; i < 400 && p.moveTo; i++) {
      g.tick(.05); desvio = Math.max(desvio, Math.abs(p.y - Y));
      assert.ok(Math.hypot(p.x - obstaculo.x, p.y - obstaculo.y) >= 70 - 1e-9);
    }
    assert.ok(desvio > 55, 'traçou desvio da estrutura');
    assert.ok(Math.hypot(p.x - 1100, p.y - Y) < 20, 'chegou ao destino');
    assert.equal(p.area, null); assert.equal(p.planet, 'terra');
  } finally { OBSTACLES.splice(OBSTACLES.indexOf(obstaculo), 1); }
});

test('snapshot marca chefe vivo para a bolinha dourada do minimapa; morto some', () => {
  const game = new Game({ now: 1000, populate: false, random: () => 0.5 });
  const p = game.addPlayer('p0'); game.levar(p, lugar('vegeta-lava'));
  const c = lugar('vegeta-lava').chegada;
  const comum = game.addMob('oozaru', c.x + 600, c.y, 'vegeta-lava');
  const chefe = game.addMob('oozaruDourado', c.x + 900, c.y, 'vegeta-lava');
  const raro = game.addMob('oozaru', c.x + 1200, c.y, 'vegeta-lava'); raro.raro = true;
  const porId = () => Object.fromEntries(game.snapshot(p.id).mobs.map(m => [m.id, m]));
  let mobs = porId();
  assert.equal(mobs[comum.id].chefe, false);
  assert.equal(mobs[chefe.id].chefe, true, 'tipo de chefe');
  assert.equal(mobs[raro.id].chefe, true, 'chefe raro sorteado');
  chefe.hp = 0; mobs = porId();
  assert.equal(mobs[chefe.id], undefined, 'chefe morto não vai para o minimapa');
});
