// Quatro folhas originais do Pedro (02/12/2026): Gogeta (cabelo preto), aparência da transformação Gogeta do Goku.
// Kamehameha e Genki Dama ainda sem folha própria do Gogeta: usam as do Super Saiyajin até as folhas chegarem
// (prompt em docs/processo/prompts-chatgpt.md). A folha "Purificador de Almas" está guardada para a técnica futura.
import { GOKU_GOGETA_PARADO } from './goku-gogeta-parado.mjs';
import { GOKU_GOGETA_ANDAR } from './goku-gogeta-andar.mjs';
import { GOKU_GOGETA_SOCO } from './goku-gogeta-soco.mjs';
import { GOKU_GOGETA_RAJADA } from './goku-gogeta-rajada.mjs';
import { FOLHAS_GOKU_SSJ } from './goku-ssj.mjs';
export const FOLHAS_GOKU_GOGETA = Object.freeze({
  parado: [GOKU_GOGETA_PARADO, 'gokuGogetaParado'],
  andar: [GOKU_GOGETA_ANDAR, 'gokuGogetaAndar'],
  soco: [GOKU_GOGETA_SOCO, 'gokuGogetaSoco'],
  rajada: [GOKU_GOGETA_RAJADA, 'gokuGogetaRajada'],
  kamehameha: FOLHAS_GOKU_SSJ.kamehameha,
  genki: FOLHAS_GOKU_SSJ.genki
});
