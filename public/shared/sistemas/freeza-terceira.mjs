// Freeza 3ª Forma (Pedro, 09/12/2026): chefe raro NOVO da Cratera de Nail (hunt do Piccolo Daimaoh, Namek). Nasce num
// ponto sorteado da hunt (não no círculo da Neva), volta em 3–6 h e derruba as peças do set da Força Freeza.
// Ataques: soco de perto, rajada de ki de longe e o especial Chuva de Raios da Morte (Crazy Finger Beam): aviso com a
// pose dos dois dedos e, ao soltar, uma sequência de raios finos, um atrás do outro, cada um PERSEGUINDO o alvo (golpe de
// chefe é target). A arte do impacto ainda vai chegar; até lá o raio é desenhado por código. NÚMEROS PROVISÓRIOS.
export const FREEZA_TERCEIRA = 'freezaTerceira';
export const CHUVA_RAIOS_MORTE = Object.freeze({
  golpe: 'chuvaRaiosMorte', visual: 'raioMorte',
  alcance: 540, aviso: 0.6, raios: 8, intervalo: 0.25, recuperacao: 0.35, recarga: 9,
  danoTotal: 2.4,   // soma dos 8 raios, em ataques do chefe (cada raio = danoTotal ÷ raios)
  velocidade: 760
});
// Duração da sequência de raios (do primeiro ao último disparo).
export const duracaoChuva = (C = CHUVA_RAIOS_MORTE) => C.raios * C.intervalo;
