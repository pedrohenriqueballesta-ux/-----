// Identidade das classes (30/12/2026): cada classe com um papel próprio, na hunt, no chefe e no duelo. O jogo usa
// `equipe` (PERFIL_PADRAO); `normal` não muda nada, e as outras duas ficam só para comparar. Números PROVISÓRIOS.
//   dano         multiplica o dano causado; `danoMobs`, se houver, vale no lugar dele contra monstros
//   resiste      fração do dano recebido que é cortada
//   cura         multiplica Cura de Vida e Regeneração Namekuseijin
//   superacao    bônus de dano que cresce com a vida perdida: 0 com a vida cheia, `maximo` em `piso` de vida ou menos
//   enfraquece   só pelas magias do Boo: quem leva o Raio de Chocolate (`chocolate` s) ou um pulso da Supernova (`nova` s)
//                causa `fracao` a menos de dano em todo mundo. Não acumula; vale o que acabar por último.
//                O Raio também quebra a defesa: o alvo toma `quebra` a mais de qualquer um enquanto durar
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
    vegeta: Object.freeze({}),
    goku: Object.freeze({ dano: .56, resiste: .2, superacao: Object.freeze({ maximo: .2, piso: .25 }) }),
    piccolo: Object.freeze({ cura: 2, dano: 1.35 }),
    boo: Object.freeze({ enfraquece: Object.freeze({ fracao: .35, quebra: .15, chocolate: 6, nova: 4 }), dano: 1.18 })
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
  return dano * (1 + bonusSuperacao(perfil, autor)) * (e && e.ate > agora ? 1 - e.fracao : 1);
}
export const fatorDanoRecebido = (perfil, alvo) => 1 - (tracos(perfil, alvo).resiste ?? 0);
export const fatorCuraDaClasse = (perfil, p) => tracos(perfil, p).cura ?? 1;
export const fatorDefesaQuebrada = (alvo, agora) => alvo.defesaQuebrada?.ate > agora ? 1 + alvo.defesaQuebrada.fracao : 1;
export const enfraquecimento = (perfil, p) => tracos(perfil, p).enfraquece ?? null;
export function enfraquecer(perfil, autor, alvo, agora, magia) {
  const e = enfraquecimento(perfil, autor);
  if (e && alvo.hp > 0) alvo.enfraquecido = { fracao: e.fracao, ate: Math.max(alvo.enfraquecido?.ate ?? 0, agora + e[magia]) };
  if (e && alvo.hp > 0 && magia === 'chocolate') alvo.defesaQuebrada = { fracao: e.quebra, ate: agora + e.chocolate };
}
