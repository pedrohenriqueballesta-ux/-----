// Aba Consumíveis do Auto Hunt (20/12/2026): poção de XP e extensor de mochila escolhidos são renovados sozinhos
// quando o efeito acaba, e a comida automática respeita a comida escolhida. São itens pagos: cada uso tem de
// gastar exatamente uma unidade, e nada pode ser gasto fora das condições.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { CONFIG, lugar } from '../public/shared/nucleo/config.mjs';
import { DURACAO_POCAO_XP } from '../public/shared/sistemas/bonus-premium.mjs';
import { DURACAO_EXTENSOR } from '../public/shared/sistemas/itens-premium.mjs';
import { consumivelValido, acaoConsumivel } from '../public/shared/tecnicas/consumiveis-hotkeys.mjs';

// Personagem dentro da hunt inicial, fora da zona segura, com o Auto Hunt ligado (como em auto-hunt.test.mjs).
function cena(inventario = {}) {
  const g = new Game({ now: 1000, populate: false });
  const p = g.addPlayer('p', 'Guerreiro', { level: 30 });
  g.levar(p, lugar('inicial')); p.x += 180; p.seguroAte = 0;
  Object.assign(p, { autoHunt: true, autoFood: false, autoHeal: false, autoAttack: false, autoSkills: false });
  Object.assign(p.inventory, inventario);
  const acao = data => g.action(p.id, data);
  const escolher = (campo, item) => acao({ type: 'escolherConsumivelAuto', campo, item });
  const ligar = (key, value = true) => acao({ type: 'toggle', key, value });
  return { g, p, acao, escolher, ligar };
}
const qtd = (p, id) => p.inventory[id] || 0;

test('poção de XP automática gasta exatamente uma por vez e renova só quando a atual acaba', () => {
  const { g, p, escolher, ligar } = cena({ 'pocao-xp-15': 2, 'pocao-xp-20': 3 });
  assert.ok(escolher('pocaoXp', 'pocao-xp-15').ok);
  assert.ok(ligar('autoPocaoXp').ok);
  g.updatePlayer(p, 0.05);
  assert.deepEqual(p.bonusPremium.xp, { percentual: 15, segundos: DURACAO_POCAO_XP - 0 });
  for (let i = 0; i < 50; i++) g.updatePlayer(p, 0.05);
  assert.equal(qtd(p, 'pocao-xp-15'), 1, 'não gasta outra com a poção ativa');
  assert.equal(qtd(p, 'pocao-xp-20'), 3, 'nunca usa a poção que não foi escolhida');
  g.updatePlayer(p, DURACAO_POCAO_XP);   // a primeira acaba neste passo
  g.updatePlayer(p, 0.05);               // e a próxima entra no seguinte
  assert.equal(qtd(p, 'pocao-xp-15'), 0);
  assert.equal(p.bonusPremium.xp.percentual, 15);
  g.updatePlayer(p, DURACAO_POCAO_XP);
  for (let i = 0; i < 20; i++) g.updatePlayer(p, 0.05);
  assert.equal(p.bonusPremium.xp, null, 'sem estoque da escolhida, fica sem poção');
  assert.equal(qtd(p, 'pocao-xp-15'), 0);
  assert.equal(qtd(p, 'pocao-xp-20'), 3);
});

test('extensor automático: um por vez, aumenta a capacidade e renova ao expirar', () => {
  const { g, p, escolher, ligar } = cena({ 'extensor-mochila-20': 2 });
  const base = p.stats.capacity;
  assert.ok(escolher('extensor', 'extensor-mochila-20').ok);
  assert.ok(ligar('autoExtensor').ok);
  g.updatePlayer(p, 0.05);
  assert.equal(p.bonusPremium.extensor.id, 'extensor-mochila-20');
  assert.equal(qtd(p, 'extensor-mochila-20'), 1);
  assert.ok(Math.abs(p.stats.capacity - base * 1.2) < 1e-9);
  for (let i = 0; i < 50; i++) g.updatePlayer(p, 0.05);
  assert.equal(qtd(p, 'extensor-mochila-20'), 1, 'não gasta outro com um ativo');
  g.updatePlayer(p, DURACAO_EXTENSOR);
  g.updatePlayer(p, 0.05);
  assert.equal(qtd(p, 'extensor-mochila-20'), 0);
  assert.equal(p.bonusPremium.extensor.id, 'extensor-mochila-20');
});

test('itens pagos nunca são gastos fora das condições', () => {
  const casos = {
    'opção desligada': (c) => { c.escolher('pocaoXp', 'pocao-xp-10'); c.escolher('extensor', 'extensor-mochila-10'); },
    'Auto Hunt desligado': (c) => { c.p.autoHunt = false; },
    'na cidade': (c) => { c.g.levar(c.p, lugar('vila')); c.p.autoHunt = true; },
    'God Mode': (c) => { c.acao({ type: 'godmode' }); },
    'morto': (c) => { c.p.hp = 0; },
    'desconectado': (c) => { c.p.connected = false; },
    'nada escolhido': () => {},
  };
  for (const [nome, preparar] of Object.entries(casos)) {
    const c = cena({ 'pocao-xp-10': 1, 'extensor-mochila-10': 1 });
    c.p.connected = true;
    if (nome !== 'opção desligada') { c.ligar('autoPocaoXp'); c.ligar('autoExtensor'); }
    if (!['opção desligada', 'nada escolhido'].includes(nome)) {
      c.escolher('pocaoXp', 'pocao-xp-10'); c.escolher('extensor', 'extensor-mochila-10');
    }
    preparar(c);
    for (let i = 0; i < 20; i++) c.g.updatePlayer(c.p, 0.05);
    assert.equal(qtd(c.p, 'pocao-xp-10'), 1, nome + ': poção');
    assert.equal(qtd(c.p, 'extensor-mochila-10'), 1, nome + ': extensor');
    assert.equal(c.p.bonusPremium.xp, null, nome);
    assert.equal(c.p.bonusPremium.extensor, null, nome);
  }
});

test('uso manual e automático no mesmo instante não gastam duas unidades', () => {
  const { g, p, acao, escolher, ligar } = cena({ 'pocao-xp-10': 2, 'extensor-mochila-10': 2 });
  escolher('pocaoXp', 'pocao-xp-10'); escolher('extensor', 'extensor-mochila-10');
  ligar('autoPocaoXp'); ligar('autoExtensor');
  assert.ok(acao({ type: 'usarConsumivel', item: 'pocao-xp-10' }).ok);
  assert.ok(acao({ type: 'usarConsumivel', item: 'extensor-mochila-10' }).ok);
  assert.equal(acao({ type: 'usarConsumivel', item: 'pocao-xp-10' }).ok, false);
  assert.equal(acao({ type: 'usarConsumivel', item: 'extensor-mochila-10' }).ok, false);
  for (let i = 0; i < 20; i++) g.updatePlayer(p, 0.05);
  assert.equal(qtd(p, 'pocao-xp-10'), 1);
  assert.equal(qtd(p, 'extensor-mochila-10'), 1);
});

test('escolha valida campo e item; null limpa a escolha', () => {
  const { p, escolher, ligar } = cena();
  for (const [campo, item] of [['pocaoXp', 'extensor-mochila-10'], ['extensor', 'pocao-xp-10'], ['pocaoXp', 'pocao-xp-99'],
    ['comida', 'pocao-xp-10'], ['comida', '__proto__'], ['pocaoXp', 'constructor'], ['__proto__', null], ['xp', 'pocao-xp-10'], ['pocaoXp', 10]])
    assert.equal(escolher(campo, item).ok, false, campo + ' / ' + item);
  assert.ok(escolher('pocaoXp', 'pocao-xp-20').ok); assert.equal(p.pocaoXpAuto, 'pocao-xp-20');
  assert.ok(escolher('pocaoXp', null).ok); assert.equal(p.pocaoXpAuto, null);
  assert.ok(escolher('comida', 'carne-oozaru').ok); assert.equal(p.comidaEscolhida, 'carne-oozaru');
  assert.ok(escolher('comida', 'food').ok);
  assert.equal(ligar('autoPocaoXp', true).ok, true);
  assert.equal(ligar('autoQualquer', true).ok, false);
});

test('escolhas e opções sobrevivem ao save; personagem novo começa com tudo desligado', () => {
  const { g, p, escolher, ligar } = cena();
  assert.equal(p.autoPocaoXp, false); assert.equal(p.autoExtensor, false);
  assert.equal(p.pocaoXpAuto, null); assert.equal(p.extensorAuto, null); assert.equal(p.comidaEscolhida, null);
  escolher('pocaoXp', 'pocao-xp-15'); escolher('extensor', 'extensor-mochila-20'); escolher('comida', 'fruta-namek');
  ligar('autoPocaoXp'); ligar('autoExtensor');
  const volta = g.addPlayer('volta', 'Guerreiro', JSON.parse(JSON.stringify(g.exportPlayer(p))));
  assert.deepEqual([volta.autoPocaoXp, volta.pocaoXpAuto, volta.autoExtensor, volta.extensorAuto, volta.comidaEscolhida],
    [true, 'pocao-xp-15', true, 'extensor-mochila-20', 'fruta-namek']);
  const lixo = g.addPlayer('lixo', 'Guerreiro', { ...g.exportPlayer(p), autoPocaoXp: 'sim', pocaoXpAuto: 'extensor-mochila-10', extensorAuto: 'x', comidaEscolhida: 'ki' });
  assert.deepEqual([lixo.autoPocaoXp, lixo.pocaoXpAuto, lixo.extensorAuto, lixo.comidaEscolhida], [false, null, null, null]);
});

test('comida escolhida é a usada; quando acaba, passa para outra e avisa uma vez', () => {
  const { g, p, escolher } = cena({ food: 0, 'fruta-namek': 1, 'carne-dinossauro': 5 });
  p.autoFood = true;
  escolher('comida', 'fruta-namek');
  p.hp = p.stats.hp * 0.5;               // só a vida está baixa: a ordem automática pegaria carne de dinossauro
  g.updatePlayer(p, 0.05);
  assert.equal(p.foodId, 'fruta-namek', 'respeita a escolha do jogador');
  assert.equal(qtd(p, 'fruta-namek'), 0);
  const avisos = () => g.events.filter(e => e.type === 'message' && e.playerId === p.id && /acabou: a comida automática/.test(e.text)).length;
  p.foodUntil = 0; p.hp = p.stats.hp * 0.5;
  g.updatePlayer(p, 0.05);
  assert.equal(p.foodId, 'carne-dinossauro');
  assert.equal(avisos(), 1);
  p.foodUntil = 0; p.hp = p.stats.hp * 0.5;
  g.updatePlayer(p, 0.05);
  assert.equal(avisos(), 1, 'não repete o aviso');
  assert.equal(qtd(p, 'carne-dinossauro'), 3);
  // Sem HP/Ki baixos não come nada, nem a escolhida.
  p.inventory['fruta-namek'] = 1; p.foodUntil = 0; p.hp = p.stats.hp; p.ki = p.stats.ki;
  g.updatePlayer(p, 0.05);
  assert.equal(qtd(p, 'fruta-namek'), 1);
  assert.ok(CONFIG.autoFoodLimiteHp < 1);
});

test('extensor vale como consumível na mochila e nos atalhos', () => {
  assert.equal(consumivelValido('extensor-mochila-10'), true);
  assert.deepEqual(acaoConsumivel('extensor-mochila-20'), { type: 'usarConsumivel', item: 'extensor-mochila-20' });
});
