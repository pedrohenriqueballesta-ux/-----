import { KAME } from './kamehameha.mjs';

export const MYSTIC_ATTACK = Object.freeze({
  id:'mysticAttack', nome:'Mystic Attack', nivel:20, ki:.08, kiLimite:40, recarga:8, dano:1.5,
  alcance:9*KAME.tile, alturaContato:28, alcanceMinPuxao:56,
  carga:.18, contato:.38, retracao:.53, dissipacao:.81, duracao:.88,
  icone:'/assets/skills/piccolo/piccolo_mystic_attack.png',
  imagem:'/assets/skills/piccolo/mystic_attack_rgba.png'
});
// 8% do Ki máximo, até o limite fixo (pedido de 28/12/2026, PROVISÓRIO).
export const custoMysticAttack = kiMaximo => Math.min(MYSTIC_ATTACK.kiLimite, Math.ceil(kiMaximo * MYSTIC_ATTACK.ki));

export function quadroMysticAttack(idade, acertou) {
  const t = MYSTIC_ATTACK;
  if (idade < 0 || idade >= t.duracao) return -1;
  if (idade < t.carga) return Math.min(2, Math.floor(idade*3/t.carga));
  if (idade < t.contato) return 3 + Math.min(4, Math.floor((idade-t.carga)*5/(t.contato-t.carga)));
  if (!acertou) return 7;
  if (idade < t.retracao) return 8;
  if (idade < t.dissipacao) return 9 + Math.min(3, Math.floor((idade-t.retracao)*4/(t.dissipacao-t.retracao)));
  return 13 + Math.min(2, Math.floor((idade-t.dissipacao)*3/(t.duracao-t.dissipacao)));
}
