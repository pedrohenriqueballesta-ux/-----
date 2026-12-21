import test from 'node:test';
import assert from 'node:assert/strict';
import { dropsEspecificos } from '../public/shared/sistemas/catalogo-itens.mjs';

// Ajustes de drop pedidos pelo Pedro em 17/12/2026: fontes novas com chance exata (sem o ajuste de raridade),
// somando às fontes que já existiam (que não mudam).
const chance = (mob, item) => dropsEspecificos(mob).find(d => d.item === item)?.chance;

test('Manto de Piccolo: 0,5% no Veterano de Namek; as outras fontes não mudam', () => {
  assert.equal(chance('veterano', 'capa-piccolo'), 0.005);
  assert.equal(chance('guerreiro', 'capa-piccolo'), undefined);
  assert.equal(chance('boss', 'capa-piccolo'), 0.063);
  assert.equal(chance('neva', 'capa-piccolo'), 0.018);
});

test('Kimono de Piccolo: 1% no Guerreiro de Namek; as outras fontes não mudam', () => {
  assert.equal(chance('guerreiro', 'kimono-piccolo'), 0.01);
  assert.equal(chance('veterano', 'kimono-piccolo'), undefined);
  assert.equal(chance('neva', 'kimono-piccolo'), 0.0225);
  assert.equal(chance('piccoloDaimaoh', 'kimono-piccolo'), 0.00083);
});

test('Turbante de Piccolo: 1% no Veterano de Namek; as outras fontes não mudam', () => {
  assert.equal(chance('veterano', 'turbante-piccolo'), 0.01);
  assert.equal(chance('guerreiro', 'turbante-piccolo'), undefined);
  assert.equal(chance('boss', 'turbante-piccolo'), 0.1215);
  assert.equal(chance('nail', 'turbante-piccolo'), 0.00297);
});

test('Botas Saiyajins: 1% no Cell Imperfeito; as outras fontes não mudam', () => {
  assert.equal(chance('cellImperfeito', 'botas-saiyajin'), 0.01);
  assert.equal(chance('cellJr', 'botas-saiyajin'), undefined);
  assert.equal(chance('reiVegeta', 'botas-saiyajin'), 0.01012);
  // 21/12/2026: saiu do Nappa, do Raditz e do Bardock (Floresta Seca).
  assert.equal(chance('nappa', 'botas-saiyajin'), undefined);
});

test('Fragmento de Armadura Saiyajin: 11% no Cell Imperfeito; as outras fontes não mudam', () => {
  assert.equal(chance('cellImperfeito', 'fragmento-saiyajin'), 0.11);
  assert.equal(chance('cellJr', 'fragmento-saiyajin'), undefined);
  assert.equal(chance('reiVegeta', 'fragmento-saiyajin'), 0.496);
  assert.equal(chance('freezaBoss', 'fragmento-saiyajin'), 0.74);
});

test('Fragmento de Armadura Saiyajin: Dodoria 15% e Zarbon 19% exatos; o Scouter neles não muda', () => {
  assert.equal(chance('dodoria', 'fragmento-saiyajin'), 0.15);
  assert.equal(chance('zarbon', 'fragmento-saiyajin'), 0.19);
  assert.equal(chance('taoPaiPai', 'fragmento-saiyajin'), 0.192);
  assert.equal(chance('tenshinhan', 'fragmento-saiyajin'), 0.24);
  assert.equal(chance('dodoria', 'scouter-danificado'), 0.104);
  assert.equal(chance('zarbon', 'scouter-danificado'), 0.144);
});

test('Aglomerado de Minério: Zarbon 22% e Dodoria 25% exatos; as outras fontes não mudam', () => {
  assert.equal(chance('zarbon', 'minerio'), 0.22);
  assert.equal(chance('dodoria', 'minerio'), 0.25);
  assert.equal(chance('cellImperfeito', 'minerio'), 0.304);
  assert.equal(chance('c20', 'minerio'), 1);
});

test('Armadura Saiyajin: drop de sorte de 0,02% no Dodoria e no Zarbon; as fontes antigas não mudam', () => {
  assert.equal(chance('dodoria', 'armadura-saiyajin'), 0.0002);
  assert.equal(chance('zarbon', 'armadura-saiyajin'), 0.0002);
  assert.equal(chance('reiVegeta', 'armadura-saiyajin'), 0.0021);
  assert.equal(chance('nappa', 'armadura-saiyajin'), 0.00135);
  assert.equal(chance('dodoria', 'scouter-raditz'), undefined);
});
