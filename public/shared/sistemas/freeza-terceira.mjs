// Freeza 3ª Forma (Pedro, 09/12/2026): chefe raro NOVO da Cratera de Nail (hunt do Piccolo Daimaoh, Namek). Nasce num
// ponto sorteado da hunt (não no círculo da Neva), volta em 3–6 h e derruba as peças do set da Força Freeza.
// Ataques: soco de perto, rajada de ki de longe e o especial Chuva de Raios da Morte (Crazy Finger Beam): aviso com a
// pose dos dois dedos e, ao soltar, uma sequência de raios finos, um atrás do outro, cada um PERSEGUINDO o alvo (golpe de
// chefe é target), com a arte do raio e do impacto (09/12/2026). E a Supernova (6ª folha, 09/12/2026). NÚMEROS PROVISÓRIOS.
export const FREEZA_TERCEIRA = 'freezaTerceira';
export const CHUVA_RAIOS_MORTE = Object.freeze({
  golpe: 'chuvaRaiosMorte', visual: 'raioMorte',
  alcance: 540, aviso: 0.6, raios: 8, intervalo: 0.25, recuperacao: 0.35, recarga: 9,
  danoTotal: 2.4,   // soma dos 8 raios, em ataques do chefe (cada raio = danoTotal ÷ raios)
  velocidade: 760
});
// Duração da sequência de raios (do primeiro ao último disparo).
export const duracaoChuva = (C = CHUVA_RAIOS_MORTE) => C.raios * C.intervalo;

// Supernova (Pedro, 09/12/2026): ergue o dedo, a bola cresce em cima dele durante a CARGA e é arremessada; a bola
// PERSEGUE o alvo (golpe de chefe é target) e, ao acertar, explode em área: quem estiver a até RAIO do alvo leva o mesmo
// dano. Recarga própria, separada da Chuva de Raios; a primeira só sai PRIMEIRA segundos depois de ele ver alguém.
// A bola reaproveita a arte da Supernova do Freeza BOSS. NÚMEROS PROVISÓRIOS.
export const SUPERNOVA_TERCEIRA = Object.freeze({
  golpe: 'supernovaTerceira', visual: 'supernovaTerceira',
  alcance: 480, carga: 1.4, recuperacao: 0.45, recarga: 20, primeira: 6,
  dano: 4.0,          // em ataques do chefe, no alvo e em quem estiver na área
  raio: 110, velocidade: 360,
  bola: { inicial: 12, final: 64 }   // diâmetro da bola (unidades do mundo) no começo e no fim da carga
});
// Ponta do dedo erguido (coluna 3 da folha da Supernova), em unidades do mundo a partir dos pés, por linha da folha
// (Sul, Sudeste, Leste, Nordeste, Norte); x positivo = para a direita sem espelhar. Medido no recorte, já com o +6 do desenho.
export const DEDO_SUPERNOVA = [[-26, 109], [-19, 107], [-13, 111], [6, 107], [8, 119]];
