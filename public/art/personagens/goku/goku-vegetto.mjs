// Folhas originais do Pedro (03/12/2026): Vegetto, aparência da transformação Vegetto do Goku. As quatro primeiras
// vieram com o cabelo vinho do ChatGPT e foram escurecidas para preto por ferramentas/escurecer_cabelo.py (pedido do
// Pedro); Kamehameha e Genki Dama já chegaram com o cabelo preto.
import { GOKU_VEGETTO_PARADO } from './goku-vegetto-parado.mjs';
import { GOKU_VEGETTO_ANDAR } from './goku-vegetto-andar.mjs';
import { GOKU_VEGETTO_SOCO } from './goku-vegetto-soco.mjs';
import { GOKU_VEGETTO_RAJADA } from './goku-vegetto-rajada.mjs';
import { GOKU_VEGETTO_KAMEHAMEHA } from './goku-vegetto-kamehameha.mjs';
import { GOKU_VEGETTO_GENKI } from './goku-vegetto-genki.mjs';
import { GOKU_VEGETTO_BIGBANG } from './goku-vegetto-bigbang.mjs';
export const FOLHAS_GOKU_VEGETTO = Object.freeze({
  parado: [GOKU_VEGETTO_PARADO, 'gokuVegettoParado'],
  andar: [GOKU_VEGETTO_ANDAR, 'gokuVegettoAndar'],
  soco: [GOKU_VEGETTO_SOCO, 'gokuVegettoSoco'],
  rajada: [GOKU_VEGETTO_RAJADA, 'gokuVegettoRajada'],
  kamehameha: [GOKU_VEGETTO_KAMEHAMEHA, 'gokuVegettoKamehameha'],
  genki: [GOKU_VEGETTO_GENKI, 'gokuVegettoGenki'],
  // Big Bang Kamehameha (técnica exclusiva do Vegetto): abre os braços, uma esfera em cada mão, junta no peito, dispara.
  bigbang: [GOKU_VEGETTO_BIGBANG, 'gokuVegettoBigbang']
});
