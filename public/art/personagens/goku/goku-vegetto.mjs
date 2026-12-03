// Folhas originais do Pedro (03/12/2026): Vegetto, aparência da transformação Vegetto do Goku. O cabelo veio vinho
// do ChatGPT e foi escurecido para preto por ferramentas/escurecer_cabelo.py (pedido do Pedro).
// Kamehameha e Genki Dama ainda usam as poses do Super Saiyajin até chegarem as folhas próprias do Vegetto.
import { GOKU_VEGETTO_PARADO } from './goku-vegetto-parado.mjs';
import { GOKU_VEGETTO_ANDAR } from './goku-vegetto-andar.mjs';
import { GOKU_VEGETTO_SOCO } from './goku-vegetto-soco.mjs';
import { GOKU_VEGETTO_RAJADA } from './goku-vegetto-rajada.mjs';
import { FOLHAS_GOKU_SSJ } from './goku-ssj.mjs';
export const FOLHAS_GOKU_VEGETTO = Object.freeze({
  parado: [GOKU_VEGETTO_PARADO, 'gokuVegettoParado'],
  andar: [GOKU_VEGETTO_ANDAR, 'gokuVegettoAndar'],
  soco: [GOKU_VEGETTO_SOCO, 'gokuVegettoSoco'],
  rajada: [GOKU_VEGETTO_RAJADA, 'gokuVegettoRajada'],
  kamehameha: FOLHAS_GOKU_SSJ.kamehameha,
  genki: FOLHAS_GOKU_SSJ.genki
});
