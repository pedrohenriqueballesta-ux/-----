// Ryuken / Punho do Dragão: técnica do Goku a partir do Super Saiyajin 3.
import { CONFIG } from '../nucleo/config.mjs';
import { formasDaVocacao } from './formas.mjs';

const formas = formasDaVocacao('goku').filter(f => f.nivel >= CONFIG.skills.ssj3).map(f => f.forma);
// O dragão dourado sai do soco, voa até o alvo selecionado acompanhando-o e causa dano na área da erupção ancorada aos pés do alvo.
// Dano ×13,5 do ataque (1,5× o Kamehameha), 40 Ki, 10 s de recarga, alcance = o do Kamehameha no nível.
// O lançamento preserva o tempo da pose corporal. As fases do impacto são apenas visuais.
// A escala é compartilhada para que a base da erupção e a área de dano coincidam.
export const ALTURA_IMPACTO_RYUKEN = 74*6;
export const ESCALA_IMPACTO_RYUKEN = ALTURA_IMPACTO_RYUKEN/266;
export const RYUKEN_IMPACTO_FASES = Object.freeze([.28,.34,.60,.375]);
export const RYUKEN = Object.freeze({
  formas: Object.freeze(formas), custo: 40, recarga: 10, dano: 13.5,
  quadro: 0.06, quadros: 16,
  lancamento: 16 * 0.06,     // aura + energia no punho; o voo começa no último quadro
  impacto: RYUKEN_IMPACTO_FASES.reduce((total, fase) => total + fase, 0),
  velocidade: 250, colisao: 26, alturaAlvo: 22,
  sustentacao: 0.6           // segundos com o braço esticado depois que o dragão sai
});
export const usaRyuken = p => (p?.vocacao ?? 'goku') === 'goku' && RYUKEN.formas.includes(p?.forma);
// As formas posteriores ao SSJ3 mantêm o bônus de dano do SSJ4.
export const danoRyuken = forma => RYUKEN.formas.indexOf(forma) > 0 ? RYUKEN.dano * 1.5 : RYUKEN.dano;

export function estaNaBaseDoRyuken(mob, impacto) {
  // No quadro de pico a base cobre uma elipse de ~278 × 56 px, centrada 13 px
  // acima do pivô (256,416). A cabeça e o restante do corpo não entram na área.
  const x=(mob.x-impacto.x)/(139*ESCALA_IMPACTO_RYUKEN);
  const y=(mob.y-impacto.y+13*ESCALA_IMPACTO_RYUKEN)/(28*ESCALA_IMPACTO_RYUKEN);
  return x*x+y*y<=1;
}
