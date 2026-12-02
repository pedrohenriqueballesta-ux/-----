import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { statsFor } from '../public/shared/nucleo/characters.mjs';
import { NOVOS_ITENS } from '../public/shared/sistemas/catalogo-itens.mjs';

// Bug relatado (01/12/2026): "com a espada equipada o dano base não sobe". Conferido: o servidor soma o ataque da arma
// desde o #129; o bônus só é pequeno (Espada Z +53 ≈ +2% no nível 1000) perto da variação de ±10% do #92. Este teste
// garante que a arma continua somando no ataque e no dano de verdade. O tamanho do bônus fica para o balanceamento.
function socar(nivel, arma = null) {
  const g = new Game({ now: 1000, populate: false, randomCombat: () => .5 });
  const p = g.addPlayer('p', 'Goku', { level: nivel });
  g.levar(p, lugar('vegeta-lava')); p.x += 300; p.seguroAte = 0;
  if (arma) { p.inventory[arma] = 1; assert.equal(g.action(p.id, { type: 'equiparItem', item: arma }).ok, true, arma); }
  const m = g.addMob('oozaru', p.x + 30, p.y, p.area); m.hp = m.maxHp = 1e9;
  p.targetId = m.id;
  const antes = m.hp; assert.equal(g.cast(p, 'basic').ok, true);
  return { p, ataque: p.stats.attack, dano: antes - m.hp };
}

test('arma equipada soma o ataque dela no atributo e no dano do soco', () => {
  for (const [nivel, arma] of [[300, 'espada-z'], [830, 'lamina-grande-cratera'], [30, 'bastao-magico']]) {
    const sem = socar(nivel), com = socar(nivel, arma);
    assert.equal(com.p.equipamentos.arma, arma);
    assert.ok(Math.abs(com.ataque - sem.ataque - NOVOS_ITENS[arma].ataque) < 1e-9, arma + ': ataque + bônus da arma');
    assert.ok(com.dano > sem.dano, arma + ': dano maior com a arma (' + sem.dano + ' → ' + com.dano + ')');
  }
  // Números medidos em 01/12/2026 (variação fixa no meio): sem arma 366, com Espada Z 389 no nível 300.
  assert.deepEqual([socar(300).dano, socar(300, 'espada-z').dano], [366, 389]);
});

test('a janela de stats e o servidor usam o mesmo ataque com a arma', () => {
  const { p } = socar(300, 'espada-z');
  assert.equal(p.stats.attack, statsFor(300, 'goku', p.equipamentos).attack);
  assert.ok(p.stats.attack > statsFor(300, 'goku').attack);
});
