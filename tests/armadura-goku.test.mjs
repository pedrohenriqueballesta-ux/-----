import test from 'node:test';
import assert from 'node:assert/strict';
import { NOVOS_ITENS, dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';
import { tasksHunt } from '../public/shared/sistemas/tasks-hunt.mjs';
import { createPlayer, migrarSave, SAVE_SCHEMA } from '../public/shared/nucleo/characters.mjs';
import { Mercado } from '../public/shared/sistemas/mercado.mjs';

// Pedro, 01/12/2026: a Couraça Vulcânica deixou de existir. A recompensa da task dos Oozarus (Campos de Lava) é a
// Armadura do Goku (antigo Gi de Goku), com os atributos da Couraça, exclusiva da task e do Oozaru Dourado BOSS (2%).

test('Armadura do Goku tem os atributos da Couraça e só duas fontes: task dos Oozarus e Oozaru Dourado BOSS', () => {
  const a = NOVOS_ITENS['gi-goku'];
  assert.equal(a.nome, 'Armadura do Goku');
  assert.deepEqual([a.slot, a.nivel, a.defesa, a.kiPorSegundo, a.raridade, a.peso], ['peito', 470, 42, 5.2, 'epico', 6.8]);
  assert.equal(a.icone, '/assets/inventario/novos/gi-goku.png');
  assert.deepEqual(a.origem.drops, { oozaruDourado: .02 });
  assert.equal(a.origem.futura, undefined);
  assert.ok(dropsEspecificos('oozaruDourado').some(d => d.item === 'gi-goku' && d.chance === .02));
  const fontes = tasksHunt().filter(t => t.recompensa.itens['gi-goku']);
  assert.deepEqual(fontes.map(t => [t.area, t.tipo]), [['vegeta-lava', 'oozaru']]);
  // Nenhum outro mob derruba a armadura.
  for (const item of Object.values(NOVOS_ITENS)) if (item.id !== 'gi-goku') assert.notEqual(item.id, 'couraca-vulcanica');
  assert.equal(NOVOS_ITENS['couraca-vulcanica'], undefined);
});

test('save com a Couraça (mochila, equipada e grade) vira Armadura do Goku', () => {
  assert.equal(SAVE_SCHEMA, 2);
  const antigo = {
    schema: 1, name: 'Veterano', level: 520, mercadoId: 'c' + '0'.repeat(24),
    inventory: { 'couraca-vulcanica': 1, 'gi-goku': 1, food: 3 },
    equipamentos: { peito: 'couraca-vulcanica' },
    slots: [{ item: 'couraca-vulcanica', qty: 1 }, { item: 'gi-goku', qty: 1 }]
  };
  const migrado = migrarSave(structuredClone(antigo));
  assert.equal(migrado.schema, 2);
  assert.equal(migrado.inventory['gi-goku'], 2);
  assert.equal(migrado.inventory['couraca-vulcanica'], undefined);
  assert.equal(migrado.equipamentos.peito, 'gi-goku');
  assert.ok(migrado.slots.every(s => s.item === 'gi-goku'));
  assert.ok(!JSON.stringify(migrado).includes('couraca-vulcanica'));

  const p = createPlayer('v', 'Veterano', structuredClone(antigo));
  assert.equal(p.equipamentos.peito, 'gi-goku');
  assert.equal(p.inventory['gi-goku'], 2);
  // Save já na versão 2 não é mexido de novo.
  assert.deepEqual(migrarSave(structuredClone(migrado)), migrado);
});

test('anúncio antigo da Couraça no mercado volta como Armadura do Goku', () => {
  const m = new Mercado();
  m.restaurar({ revisao: 1, serial: 1, ofertas: [{ id: 'oferta-1', vendedorId: 'c' + '1'.repeat(24), vendedor: 'Veterano',
    item: 'couraca-vulcanica', quantidade: 1, preco: 50000, criadoEm: 1 }], creditos: [] });
  const ofertas = [...m.ofertas.values()];
  assert.equal(ofertas.length, 1);
  assert.equal(ofertas[0].item, 'gi-goku');
});
