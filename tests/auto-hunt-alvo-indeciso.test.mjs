import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, lugar } from '../public/shared/index.mjs';

// Relato do jogador (22/12/2026, Campos de Lava, gravado no servidor): com um Oozaru a 700 em linha reta (o raio de
// caça) mas a ~2.000 pelo caminho (contornando o vulcão), o Auto Hunt pegava o alvo, andava para o contorno, passava
// de 700, perdia o alvo, voltava a patrulhar e pegava de novo: ficou "batendo e voltando" no mesmo lugar sem parar.
function cena() {
  const g = new Game({ now: 1000, populate: false, random: () => .5 });
  const p = g.addPlayer('a', 'Goku', { level: 480 }); p.connected = true;
  g.levar(p, lugar('vegeta-lava')); Object.assign(p, { x: 7660, y: 2786, seguroAte: 0 });
  const longe = g.addMob('oozaru', 7926, 3433, 'vegeta-lava'); Object.assign(longe, { speed: 0, agressivo: false, homeX: 7926, homeY: 3433 });
  // Mob morto a leste: só serve de ponto de patrulha (como na gravação).
  const leste = g.addMob('oozaru', 8180, 2786, 'vegeta-lava'); Object.assign(leste, { hp: 0, deadUntil: Infinity, homeX: 8180, homeY: 2786 });
  assert.equal(g.action(p.id, { type: 'hunt', enabled: true }).ok, true);
  return { g, p, longe };
}

test('Auto Hunt não fica indeciso com alvo perto em linha reta e longe pelo caminho', () => {
  const { g, p, longe } = cena();
  let trocas = 0, comAlvo = null, venceuEm = null;
  for (let t = 0; t < 30 && venceuEm === null; t += .05) {
    p.inputAt = g.time; g.tick(.05);
    const agora = p.targetId === longe.id;
    if (comAlvo !== null && agora !== comAlvo && longe.hp > 0) trocas++;
    comAlvo = agora; if (longe.hp <= 0) venceuEm = t;
  }
  assert.ok(trocas <= 1, 'pegou e largou o alvo ' + trocas + ' vezes');
  // Sem decidir no vaivém, a patrulha contorna o vulcão e o Oozaru vira alvo já perto pelo caminho.
  assert.ok(venceuEm !== null, 'não chegou no Oozaru de trás do vulcão em 30 s (parou em ' + Math.round(p.x) + ',' + Math.round(p.y) + ')');
});

test('mob atrás de obstáculo com caminho curto continua sendo caçado (o limite é 1,5× o raio pelo caminho)', async () => {
  const { DESVIO_MAXIMO_CACA } = await import('../public/shared/nucleo/game.mjs');
  const { CONFIG } = await import('../public/shared/nucleo/config.mjs');
  const { caminhoPorTerra } = await import('../public/shared/mundo/passagem.mjs');
  assert.equal(DESVIO_MAXIMO_CACA, 1.5);
  // Do mesmo ponto da gravação, um Oozaru do lado de cá do vulcão: a linha reta é bloqueada? não importa, o caminho é curto.
  const g = new Game({ now: 1000, populate: false, random: () => .5 });
  const p = g.addPlayer('a', 'Goku', { level: 480 }); p.connected = true;
  g.levar(p, lugar('vegeta-lava')); Object.assign(p, { x: 7660, y: 2786, seguroAte: 0 });
  const perto = g.addMob('oozaru', 7300, 2786, 'vegeta-lava'); Object.assign(perto, { speed: 0, agressivo: false });
  const pontos = caminhoPorTerra('vegeta', p, perto, 'vegeta-lava', 40, true);
  assert.ok(pontos, 'cena: precisa haver caminho');
  assert.equal(g.alvoMaisProximo(p), perto);
  // O mesmo Oozaru atrás do vulcão (caminho ~2.000) não é escolhido, mesmo dentro do raio em linha reta.
  Object.assign(perto, { x: 7926, y: 3433 });
  assert.ok(Math.hypot(perto.x - p.x, perto.y - p.y) <= CONFIG.autoHuntRaio);
  assert.equal(g.alvoMaisProximo(p), null);
});
