import { compensacaoVidaFusao } from './vocacoes.mjs';
// Identidade das classes (30/12/2026): cada classe com um papel próprio, na hunt, no chefe e no duelo. O jogo usa
// `equipe` (PERFIL_PADRAO); `normal` não muda nada, e as outras duas ficam só para comparar. Números PROVISÓRIOS.
//   dano         multiplica o dano causado; `danoMobs`, se houver, vale no lugar dele contra monstros
//   resiste      fração do dano recebido que é cortada
//   defesaForma  aumento da defesa (classe + equipamento) em cada transformação; forma fora da lista não ganha nada
//   danoForma    multiplica o dano causado enquanto a transformação durar; forma fora da lista fica em 1
//   danoMagias   como `danoForma`, só nas magias do Goku: Kamehameha, Super Kamehameha, Ryuken e Genki Dama
//   cura         multiplica Cura de Vida e Regeneração Namekuseijin
//   superacao    bônus de dano que cresce com a vida perdida: 0 com a vida cheia, `maximo` em `piso` de vida ou menos
//   enfraquece   só pelas magias do Boo: quem leva o Raio de Chocolate (`chocolate` s) ou um pulso da Supernova (`nova` s)
//                causa `fracao` a menos de dano em todo mundo. Não acumula; vale o que acabar por último.
//                O Raio também quebra a defesa: o alvo toma `quebra` a mais de qualquer um enquanto durar
//                `porForma`, se houver, troca a quebra e os tempos conforme a transformação de quem lançou
// As fusões do Goku ficam de fora por decisão: nelas nenhum destes valores vale para ele.
export const PERFIS_CLASSES = Object.freeze({
  normal: Object.freeze({}),
  superacao: Object.freeze({
    vegeta: Object.freeze({}),
    goku: Object.freeze({ dano: .64, superacao: Object.freeze({ maximo: .3, piso: .25 }) }),
    piccolo: Object.freeze({ cura: 2, dano: 1.35 }),
    boo: Object.freeze({ resiste: .4, dano: 1.2 })
  }),
  controlador: Object.freeze({
    vegeta: Object.freeze({}),
    goku: Object.freeze({ dano: .63, resiste: .2 }),
    piccolo: Object.freeze({ cura: 2, dano: 1.3 }),
    boo: Object.freeze({ enfraquece: Object.freeze({ fracao: .4, quebra: .15, chocolate: 6, nova: 4 }), dano: 1.2 })
  }),
  // Mistura escolhida em 30/12/2026, pensada para grupo: Goku linha de frente que bate mais com pouca vida, Boo controlador,
  // Piccolo curandeiro e Vegeta atirador. Curar aliado depende da party, que ainda não existe.
  equipe: Object.freeze({
    // 01/01/2027: 10% a menos no Majin e no SSJ4 do Goku, os dois saltos que mais pesaram nos duelos. Igual na hunt e no duelo.
    vegeta: Object.freeze({ danoForma: Object.freeze({ majin: .9 }) }),
    // 01/01/2027: o Goku aguenta mais (vida em vocacoes.mjs e defesa por forma) e bate menos (era .56); o Piccolo bate menos
    // que o Vegeta (era 1.35); o Boo bate menos (era 1.18) e mantém o controle. Igual na hunt e no duelo (decidido).
    goku: Object.freeze({ dano: .42, resiste: .2, superacao: Object.freeze({ maximo: .2, piso: .25 }),
      defesaForma: Object.freeze({ kaioken: .05, ssj: .1, ssj2: .15, ssj3: .2, ssj4: .25 }), danoForma: Object.freeze({ ssj4: .9 }),
      danoMagias: Object.freeze({ ssj4: .7 }) }),   // 02/01/2027: no SSJ4 as magias eram 57% do dano dele; o soco não mudou
    // Piccolo e Boo: 20% a mais nas formas altas (01/01/2027); mesmo com set melhor eles não derrubavam ninguém.
    piccolo: Object.freeze({ cura: 2, dano: 1.1, danoForma: Object.freeze({ fusaoKami: 1.2, potencialDespertado: 1.2, orangePiccolo: 1.2 }) }),
    // O controle do Boo cresce a cada forma (02/01/2027); o enfraquecer fica em 35% para ele não dominar o Vegeta.
    boo: Object.freeze({ enfraquece: Object.freeze({ fracao: .35, quebra: .15, chocolate: 6, nova: 4, porForma: Object.freeze({
      superBoo: Object.freeze({ quebra: .2, chocolate: 6.5, nova: 4.5 }), buutenks: Object.freeze({ quebra: .25, chocolate: 7, nova: 5 }),
      buuhan: Object.freeze({ quebra: .3, chocolate: 7.5, nova: 5.5 }), kidBoo: Object.freeze({ quebra: .35, chocolate: 8, nova: 6 }) }) }), dano: .95,
      danoForma: Object.freeze({ superBoo: 1.2, buutenks: 1.2, buuhan: 1.2, kidBoo: 1.2 }) })
  })
});
export const PERFIL_PADRAO = 'equipe';
export const NOMES_PERFIS = Object.freeze({ normal: 'Normal', superacao: 'Goku Superação + Boo muralha', controlador: 'Goku tank + Boo controlador', equipe: 'Goku tank com Superação + Boo controlador' });

const FUSOES = new Set(['gogeta', 'vegito']);
const VAZIO = Object.freeze({});
const tracos = (perfil, p) => p?.vocacao && !FUSOES.has(p.forma) ? perfil[p.vocacao] ?? VAZIO : VAZIO;

export function bonusSuperacao(perfil, p) {
  const s = tracos(perfil, p).superacao;
  if (!s || !(p.stats?.hp > 0)) return 0;
  return s.maximo * Math.min(1, Math.max(0, 1 - p.hp / p.stats.hp) / (1 - s.piso));
}
// Fator do dano que sai de `autor` (jogador dono do golpe) ou de `atacante` (mob, clone ou jogador enfraquecido).
export function fatorDanoCausado(perfil, autor, atacante, agora, contraMob = false) {
  const t = tracos(perfil, autor), dano = (contraMob ? t.danoMobs : null) ?? t.dano ?? 1;
  const e = (autor ?? atacante)?.enfraquecido;
  return dano * (t.danoForma?.[autor?.forma] ?? 1) * (1 + bonusSuperacao(perfil, autor)) * (e && e.ate > agora ? 1 - e.fracao : 1);
}
export const fatorDanoRecebido = (perfil, alvo) => (1 - (tracos(perfil, alvo).resiste ?? 0)) *
  (alvo.vocacao === 'goku' && FUSOES.has(alvo.forma) ? compensacaoVidaFusao(alvo.level) : 1);
export const bonusDefesaDaForma = (perfil, p) => tracos(perfil, p).defesaForma?.[p.forma] ?? 0;
export const fatorDanoDaForma = (perfil, p) => tracos(perfil, p).danoForma?.[p.forma] ?? 1;
export const fatorMagiasDaForma = (perfil, p) => tracos(perfil, p).danoMagias?.[p.forma] ?? 1;
export const fatorCuraDaClasse = (perfil, p) => tracos(perfil, p).cura ?? 1;
export const fatorDefesaQuebrada = (alvo, agora) => alvo.defesaQuebrada?.ate > agora ? 1 + alvo.defesaQuebrada.fracao : 1;
export function enfraquecimento(perfil, p) {
  const e = tracos(perfil, p).enfraquece;
  if (!e) return null;
  const { porForma, ...base } = e;
  return { ...base, ...porForma?.[p.forma] };
}
export function enfraquecer(perfil, autor, alvo, agora, magia) {
  const e = enfraquecimento(perfil, autor);
  if (e && alvo.hp > 0) alvo.enfraquecido = { fracao: e.fracao, ate: Math.max(alvo.enfraquecido?.ate ?? 0, agora + e[magia]) };
  if (e && alvo.hp > 0 && magia === 'chocolate') alvo.defesaQuebrada = { fracao: e.quebra, ate: agora + e.chocolate };
}
