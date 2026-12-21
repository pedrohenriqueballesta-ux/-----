import test from 'node:test';
import assert from 'node:assert/strict';
import { PADRAO_PREFERENCIAS, preferenciasValidas } from '../public/shared/sistemas/preferencias.mjs';

// Números na tela (19/12/2026): dano causado, dano recebido e cura com opções separadas na Jogabilidade.
test('as três opções começam ligadas e aceitam só verdadeiro ou falso', () => {
  assert.deepEqual([PADRAO_PREFERENCIAS.danoCausado, PADRAO_PREFERENCIAS.danoRecebido, PADRAO_PREFERENCIAS.numerosCura], [true, true, true]);
  const p = preferenciasValidas({ danoCausado: false, danoRecebido: 'nao', numerosCura: false });
  assert.deepEqual([p.danoCausado, p.danoRecebido, p.numerosCura], [false, true, false]);
});

test('quem tinha desligado os "Números de dano" antigos continua sem os dois danos, mas pode religar', () => {
  const antigo = preferenciasValidas({ numerosDano: false });
  assert.deepEqual([antigo.danoCausado, antigo.danoRecebido, antigo.numerosCura], [false, false, true]);
  const religou = preferenciasValidas({ numerosDano: false, danoCausado: true, danoRecebido: false });
  assert.deepEqual([religou.danoCausado, religou.danoRecebido], [true, false]);
});
