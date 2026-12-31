import { formasDaVocacao } from './formas.mjs';

// Barreira de Ki do Goku (DECIDIDO, Pedro, 01/12/2026): dura mais a cada transformação, +2 s por forma a partir de 4 s
// na base (Base 4 · Kaioken 6 · SSJ 8 · SSJ2 10 · SSJ3 12 · SSJ4 14 · Gogeta 16 · Vegetto 18). A recarga só começa
// quando a barreira acaba, para nunca ficar ligada sem parar. Valores PROVISÓRIOS para o balanceamento.
// Quanto ela segura (DECIDIDO em 30/12/2026): 45% contra monstros e 35% no duelo. Antes era 72%, e com isso um Goku 356
// aguentou 29 min contra um Piccolo 570.
export const BARREIRA = Object.freeze({ duracaoBase: 4, porForma: 2, reducao: .45, reducaoDuelo: .35 });

// Fração do dano que ainda passa com a barreira ligada; o treino de absorção (fator) multiplica a redução.
export const danoComBarreira = (fatorAbsorcao = 1, duelo = false) =>
  Math.max(0, 1 - (duelo ? BARREIRA.reducaoDuelo : BARREIRA.reducao) * fatorAbsorcao);

export function duracaoBarreira(forma = 'base', vocacao = 'goku') {
  const ordem = ['base', ...formasDaVocacao(vocacao).map(f => f.forma)];
  return BARREIRA.duracaoBase + BARREIRA.porForma * Math.max(0, ordem.indexOf(forma));
}
