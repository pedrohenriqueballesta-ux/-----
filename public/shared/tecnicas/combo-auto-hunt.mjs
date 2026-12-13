import { HELLZONE, LIGHT_GRENADE, GRANADAS_PICCOLO, custoGranadaPiccolo } from './granadas-piccolo.mjs';
import { custoTreinado } from './treinamento-config.mjs';
import { MYSTIC_ATTACK, custoMysticAttack } from './mystic-attack.mjs';
import { MAKANKOSAPPO } from './makankosappo.mjs';
import { CONFIG } from '../nucleo/config.mjs';
import { formasDaVocacao } from './formas.mjs';
import { TECNICAS_BOO, custoTecnicaBoo } from './majin-boo.mjs';
import { CHOCOLATE_BEAM } from './chocolate-beam.mjs';
import { GALICK } from './galick-gun.mjs';
import { RYUKEN } from './ryuken.mjs';
import { KAME, SUPER_KAME } from './kamehameha.mjs';
import { PURIFICADOR } from './purificador.mjs';
import { BIG_BANG_KAME } from './bigbang-kame.mjs';

const ofensivas = {
  piccolo: [LIGHT_GRENADE.id, HELLZONE.id, MAKANKOSAPPO.id, MYSTIC_ATTACK.id],
  boo: ['chocolateBeam', ...Object.keys(TECNICAS_BOO)],
  vegeta: ['galick', 'finalFlash', 'bigBangAttack'],
  goku: ['kame', 'superKamehameha', 'ryuken', 'genki', 'purificador', 'bigBangKame', 'barrier']
};
// Técnicas defensivas do combo (Pedro, 02/12/2026): disparam por % de vida, com prioridade sobre as de ataque e sem
// respeitar a reserva de Ki. Hoje só a Barreira de Ki do Goku.
export const DEFENSIVAS_COMBO = Object.freeze(['barrier']);
export const VIDA_PADRAO_BARREIRA = 50;
export const ehDefensiva = id => DEFENSIVAS_COMBO.includes(id);
const custos = { ...CONFIG.skillCosts, makankosappo:MAKANKOSAPPO.custo, galick: GALICK.custo, chocolateBeam:CHOCOLATE_BEAM.custo, ryuken: RYUKEN.custo, superKamehameha: SUPER_KAME.custo, purificador: PURIFICADOR.custo, bigBangKame: BIG_BANG_KAME.custo };

export const MAX_MINIMO_MOBS_COMBO = 4;
export const RAIO_MOBS_COMBO = 4 * KAME.tile;
export const minimoMobsPadrao = id => TECNICAS_BOO[id]?.minimoCombo ?? 1;

export const tecnicasDoCombo = vocacao => ofensivas[vocacao] || [];

export function comboPadrao(vocacao) {
  return { ordem: tecnicasDoCombo(vocacao).map(id => ehDefensiva(id) ? { id, ki: 0, vida: VIDA_PADRAO_BARREIRA } : { id, ki: 0 }), reserva: 20, buff: null, buffMaisAlto: false };
}

const porcentagem = n => Number.isInteger(n) && n >= 0 && n <= 100;

export function validarCombo(valor, vocacao) {
  const tecnicas = tecnicasDoCombo(vocacao);
  if (!valor || !porcentagem(valor.reserva) || !Array.isArray(valor.ordem) || valor.ordem.length > tecnicas.length) return null;
  if (valor.buffMaisAlto !== undefined && typeof valor.buffMaisAlto !== 'boolean') return null;
  if (valor.buff !== null && !formasDaVocacao(vocacao).some(f => f.forma === valor.buff)) return null;
  const vistos = new Set();
  for (const linha of valor.ordem) {
    if (!linha || !tecnicas.includes(linha.id) || !porcentagem(linha.ki) || vistos.has(linha.id)) return null;
    if (linha.minMobs !== undefined &&
      (!Number.isInteger(linha.minMobs) || linha.minMobs < 1 || linha.minMobs > MAX_MINIMO_MOBS_COMBO)) return null;
    if (ehDefensiva(linha.id) ? !(Number.isInteger(linha.vida) && linha.vida >= 1 && linha.vida <= 100) : linha.vida !== undefined) return null;
    vistos.add(linha.id);
  }
  return { ordem: valor.ordem.map(({ id, ki, minMobs, vida }) => ehDefensiva(id) ? { id, ki: 0, vida }
    : minMobs === undefined ? { id, ki } : { id, ki, minMobs }), reserva: valor.reserva, buff: valor.buff, buffMaisAlto: valor.buffMaisAlto ?? false };
}

export function kiPermiteCombo(p, id, minimo = 0) {
  const custo = Object.hasOwn(GRANADAS_PICCOLO,id) ? custoGranadaPiccolo(GRANADAS_PICCOLO[id],p.stats.ki) : id === MYSTIC_ATTACK.id ? custoMysticAttack(p.stats.ki) : Object.hasOwn(TECNICAS_BOO, id) ? custoTecnicaBoo(TECNICAS_BOO[id], p.stats.ki) : custos[id];
  return p.ki >= p.stats.ki * minimo / 100 && p.ki - custoTreinado(p, id, custo) >= p.stats.ki * p.comboAutoHunt.reserva / 100;
}
