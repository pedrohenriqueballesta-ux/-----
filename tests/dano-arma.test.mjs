import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';
import { statsFor, fatorArma, DIVISOR_ATK_ARMA } from '../public/shared/nucleo/characters.mjs';
import { NOVOS_ITENS } from '../public/shared/sistemas/catalogo-itens.mjs';

// Arma estilo Tibia (Pedro, 02/12/2026): o Atk da arma multiplica o ataque físico — ataque × (1 + Atk ÷ 50).
// Só golpes físicos; técnicas de Ki não usam a arma. Luvas e manoplas (braço) seguem somando ataque fixo.
function cena(nivel, vocacao = 'goku', equipar = []) {
  const g = new Game({ now: 1000, populate: false, randomCombat: () => .5 });
  const p = g.addPlayer('p', 'Teste', { level: nivel, vocacao });
  g.levar(p, lugar('vegeta-lava')); p.x += 300; p.seguroAte = 0;
  for (const id of equipar) { p.inventory[id] = 1; assert.equal(g.action(p.id, { type: 'equiparItem', item: id }).ok, true, id); }
  const m = g.addMob('oozaru', p.x + 30, p.y, p.area); m.hp = m.maxHp = 1e9; p.targetId = m.id;
  return { g, p, m };
}
const socar = (g, p, m) => { const antes = m.hp; assert.equal(g.cast(p, 'basic').ok, true); return antes - m.hp; };

test('Atk 30 bate mais que Atk 12: o fator é 1 + Atk ÷ 50', () => {
  assert.equal(DIVISOR_ATK_ARMA, 50);
  assert.ok(Math.abs(fatorArma(30) - 1.6) < 1e-12 && Math.abs(fatorArma(12) - 1.24) < 1e-12);
  assert.equal(fatorArma(0), 1);
  assert.ok(fatorArma(30) > fatorArma(12));
  // A arma não soma mais no ataque; fica como Atk.
  const base = statsFor(300, 'goku'), comEspada = statsFor(300, 'goku', { arma: 'espada-z' });
  assert.equal(comEspada.attack, base.attack);
  assert.equal(comEspada.atkArma, NOVOS_ITENS['espada-z'].ataque);
});

test('soco com arma: dano multiplicado pelo fator da arma, nas quatro vocações', () => {
  for (const vocacao of ['goku', 'vegeta', 'boo', 'piccolo']) {
    const sem = cena(300, vocacao), com = cena(300, vocacao, ['espada-z']);
    if (['boo','piccolo'].includes(vocacao)) { // Socos com carga curta.
      for (const c of [sem, com]) { c.g.cast(c.p, 'basic'); c.g.time = c.p.charge.until; c.g.updatePlayer(c.p, .01); }
      const dSem = 1e9 - sem.m.hp, dCom = 1e9 - com.m.hp;
      assert.ok(Math.abs(dCom / dSem - fatorArma(NOVOS_ITENS["espada-z"].ataque)) < .02, vocacao + ': ' + dSem + ' → ' + dCom);
      continue;
    }
    const dSem = socar(sem.g, sem.p, sem.m), dCom = socar(com.g, com.p, com.m);
    assert.ok(Math.abs(dCom / dSem - fatorArma(NOVOS_ITENS["espada-z"].ataque)) < .02, vocacao + ': ' + dSem + ' → ' + dCom);
  }
  // Nível abaixo do da arma: o jogo nem deixa equipar, e o atributo não conta a arma.
  assert.equal(statsFor(200, 'goku', { arma: 'espada-z' }).atkArma, 0);
});

test('técnicas de Ki não usam a arma; luvas e manoplas somam ataque fixo', () => {
  const sem = cena(300), com = cena(300, 'goku', ['espada-z']);
  for (const c of [sem, com]) { c.p.ki = c.p.stats.ki; assert.equal(c.g.cast(c.p, 'ki').ok, true); }
  const rajada = c => c.g.projectiles.find(s => s.owner === c.p.id && s.kind === 'ki').damage;
  assert.equal(rajada(com), rajada(sem));
  const luvas = statsFor(300, 'goku', { braco: 'manoplas-fronteira' });
  assert.equal(luvas.attack, statsFor(300, 'goku').attack + NOVOS_ITENS['manoplas-fronteira'].ataque);
  assert.equal(luvas.atkArma, 0);
});
