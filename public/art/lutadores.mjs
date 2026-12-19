// Mobs que andam, socam de perto e disparam ki de longe, com as 3 folhas desenhadas (andar, soco, ki), recortadas
// por fatiar_caminhada.py. Planeta Vegeta, Planícies Vermelhas (decisão do Pedro, 05/11/2026): Tsufurujin
// Guerreiro (o mais fraco), Tsufurujin General (o mediano) e Hatchiyack (o mais forte, maior). Cânions (05/11):
// Nappa (o mais fraco, o mais corpulento), Raditz (o mediano) e Bardock (o mais forte). Campos de Lava (05/11):
// Oozaru e Oozaru Guerreiro (gigantes), e o chefe raro Oozaru Super (o maior; a folha de ki é o rugido com rajada pela boca).
// O quadro de impacto (coluna 3) cai no instante do dano, como no Veterano.
import { FOLHAS_NAMEK_NORTE } from './cenario/namek-norte.mjs';
import { art } from './assets.mjs';
import { drawWalk, drawSheet, GOLPE, ARTE_PROVISORIA } from './atlas.mjs';
import { strikeColumn } from '../render/mapa/camera.mjs';

// Altura na tela (Goku = 70). Provisório: o Hatchiyack é maior, o General um pouco maior que o Guerreiro.
// Pedro, 10/11/2026: Nail, Piccolo e Neva têm 1,25× a altura do Goku (70); antes 2× e depois 1,5×.
const ALTURA_NAMEK_NORTE = 70 * 1.25;
// `passo` = distância percorrida por ciclo de 4 quadros, medida no próprio desenho (10/11/2026): com a regra geral
// (96 × altura/70) os pés não acompanhavam o chão. Goku usa 1,25× o passo desenhado (77 → 96); aqui vale o mesmo
// fator, medido nas folhas de andar refeitas pelo Pedro com 1,5× o Goku: Nail 142 → 178 (passada larga), Piccolo
// 96 → 120, Neva 63 → 80 (passinho de ancião com cajado). O passo cresce com a altura: em 1,25× vale 5/6 disso
// (Nail 148, Piccolo 100, Neva 67).
// Folha nova = medir de novo.
export const LUTADORES = { nail: { altura:ALTURA_NAMEK_NORTE, passo: 148 }, piccoloDaimaoh: { altura:ALTURA_NAMEK_NORTE, passo: 100 }, neva: { altura:ALTURA_NAMEK_NORTE, passo: 67 }, tsufuruGuerreiro: { altura: 70 }, tsufuruGeneral: { altura: 76 }, hatchiyack: { altura: 92 },
  nappa: { altura: 84 }, raditz: { altura: 80 }, bardock: { altura: 76 },
  oozaru: { altura: 120 }, oozaruGuerreiro: { altura: 128 }, oozaruSuper: { altura: 175 },
  // Grande Cratera (06/11): Rei Vegeta (o mais fraco) e Broly (o mais forte, o maior dos humanoides).
  reiVegeta: { altura: 98 }, broly: { altura: 130 },
  // Oozaru Dourado (sem armadura): chefe raro dos Campos de Lava; o Oozaru Super (de armadura) fica guardado para outro planeta.
  oozaruDourado: { altura: 175 },
  // Cânions (06/11): Dodoria (baixo e largo) e Zarbon (alto).
  dodoria: { altura: 78 }, zarbon: { altura: 84 },
  // Terra Selvagem (Pedro, 25/11/2026), alturas PROVISÓRIAS. Dinossauros do Vale da Cachoeira (do mais fraco ao mais
  // forte: Estegossauro, Triceratops, Espinossauro, T-Rex); robôs do Pilaf no Descampado, com a Máquina Pilaf (chefe raro) a maior.
  estegossauro: { altura: 84 }, triceratops: { altura: 86 }, espinossauro: { altura: 110 }, tiranossauro: { altura: 125 },
  roboMai: { altura: 82 }, roboShu: { altura: 82 }, roboPilaf: { altura: 86 }, maquinaPilaf: { altura: 150 },
  // Yamcha com o Puar ao lado (Vale da Cachoeira, Pedro 25/11/2026); a altura é a do Yamcha.
  yamcha: { altura: 74 }, yamchaBoss: { altura: 84 },
  // Tao Pai Pai na Floresta do Sudeste (Pedro, 03/12/2026), no lugar do Dodoria; altura PROVISÓRIA, a de um adulto como o Yamcha.
  taoPaiPai: { altura: 76 },
  // Resto da Floresta do Sudeste (04/12/2026), alturas PROVISÓRIAS: Chaos pequeno, Tenshinhan alto; chefes um pouco maiores.
  chaos: { altura: 58 }, tenshinhan: { altura: 86 }, taoCyborg: { altura: 82 }, tenshinhanBoss: { altura: 94 }, mestreTsuru: { altura: 80 },
  // Freeza 3ª Forma: maior que os Namekuseijin da Cratera de Nail (87,5).
  freezaTerceira: { altura: 100 },
  // Rei Piccolo BOSS (Jarra Selada, 19/12/2026): arte provisória do Piccolo Daimaoh, 1,2× maior.
  reiPiccolo: { altura: ALTURA_NAMEK_NORTE * 1.2, passo: 120 },
  // Androides nas Montanhas Nevadas (Pedro, 25/11/2026): o 16 é bem maior (o GPT desenhou os três quase da mesma altura).
  androide18: { altura: 72 }, androide17: { altura: 74 }, c17Infernal: { altura: 76 }, superC17: { altura: 84 }, androide16: { altura: 96 },
  // Saga do Cell (Pedro, 25/11/2026): Cell Jr. e Cell Imperfeito no Deserto e na Ilha. Os demais ainda SEM sprite própria
  // usam a arte de outro mob (ARTE_PROVISORIA em atlas.mjs) até as folhas chegarem.
  cellJr: { altura: 60 }, cellImperfeito: { altura: 84 },
  c20: { altura: 78 }, cellSemiperfeito: { altura: 100 }, cellPerfeito: { altura: 92 }, androide17Pos: { altura: 74 }, androide18Pos: { altura: 72 } };
   // Pedro, 06/11: Rei +20%, Broly +35%
export function drawLutador(ctx, tipo, x, y, moving, facing, phase, attackProgress = null, travelled = 0, tiro = false, tempo = 0) {
  const pos = { x, y, travelled }, altura = LUTADORES[tipo].altura;
  const arte = tipo === 'yamchaBoss' ? 'yamcha' : tipo;
  // `tiro`: true = ataque de longe (folha Ki); texto = golpe especial com folha própria (ex.: 'Absorcao' do C20).
  const [sheet, key] = GOLPE[arte + (tiro === true ? 'Ki' : tiro || '')] || GOLPE[arte];
  // Oozaru Dourado: a folha do ataque de longe foi feita para um raio; com a bola (Pedro, 06/11) o quadro do disparo
  // (que tem um pedaço de raio na boca) é trocado pelo da boca aberta com a energia.
  let coluna = attackProgress !== null ? strikeColumn(attackProgress) : 0;
  if (tipo === 'oozaruDourado' && tiro && coluna === 2) coluna = 1;
  const folhas = FOLHAS_NAMEK_NORTE[ARTE_PROVISORIA[tipo] ?? tipo];
  const alturaAtaque = folhas ? altura * sheet.referenceHeight / folhas.andar[0].referenceHeight : altura;
  // Rei Piccolo BOSS: cor própria sobre a folha do Piccolo Daimaoh (provisório, até a arte dele chegar).
  const tingir = tipo === 'reiPiccolo' && typeof ctx.save === 'function';
  if (tingir) { ctx.save(); ctx.filter = 'hue-rotate(-75deg) saturate(1.35) brightness(.92)'; }
  try {
    if (attackProgress !== null && drawSheet(ctx, sheet, art[key], pos, alturaAtaque, facing, coluna)) return true;
    // Passo proporcional ao tamanho: o gigante anda mais por ciclo, senão os pés "patinam" (Goku: 70 de altura, 96 por ciclo).
    // Parado: folha PARADO (parado.mjs) pelo drawWalk, quando o mob tiver uma.
    return drawWalk(ctx, arte, pos, altura, facing, moving, LUTADORES[tipo].passo ?? 96 * Math.max(1, altura / 70), phase, tempo);
  } finally { if (tingir) ctx.restore(); }
}
