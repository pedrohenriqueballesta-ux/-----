import { formasDaVocacao } from './formas.mjs';

// Barreira de Ki do Goku (DECIDIDO, Pedro, 01/12/2026): dura mais a cada transformação, +2 s por forma a partir de 4 s
// na base (Base 4 · Kaioken 6 · SSJ 8 · SSJ2 10 · SSJ3 12 · SSJ4 14 · Gogeta 16 · Vegetto 18). A recarga só começa
// quando a barreira acaba, para nunca ficar ligada sem parar. Valores PROVISÓRIOS para o balanceamento.
export const BARREIRA = Object.freeze({ duracaoBase: 4, porForma: 2 });

export function duracaoBarreira(forma = 'base', vocacao = 'goku') {
  const ordem = ['base', ...formasDaVocacao(vocacao).map(f => f.forma)];
  return BARREIRA.duracaoBase + BARREIRA.porForma * Math.max(0, ordem.indexOf(forma));
}
