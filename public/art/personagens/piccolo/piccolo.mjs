import { drawSheet, SHEET_VIEWS } from '../../atlas.mjs';
import { spriteFacing, walkStep } from '../../../render/mapa/camera.mjs';
import { GRANADAS_PICCOLO, HELLZONE } from '../../../shared/tecnicas/granadas-piccolo.mjs';
import { REGENERACAO_NAMEKUSEIJIN } from '../../../shared/tecnicas/regeneracao-namekuseijin.mjs';
import { MYSTIC_ATTACK } from '../../../shared/tecnicas/mystic-attack.mjs';
import { MAKANKOSAPPO } from '../../../shared/tecnicas/makankosappo.mjs';
import { FOLHAS_PICCOLO } from './folhas.mjs';
import { FOLHAS_PICCOLO_NAIL } from './folhas-nail.mjs';
import { FOLHAS_PICCOLO_POTENCIAL } from './folhas-potencial.mjs';
import { FOLHAS_PICCOLO_ORANGE } from './folhas-orange.mjs';
import { POTENCIAL_PICCOLO, ORANGE_PICCOLO } from '../../../shared/tecnicas/formas.mjs';

const folhasPorForma = new Map([
  ['fusaoNail', FOLHAS_PICCOLO_NAIL],
  ['fusaoKami', FOLHAS_PICCOLO_NAIL],
  [POTENCIAL_PICCOLO, FOLHAS_PICCOLO_POTENCIAL],
  [ORANGE_PICCOLO, FOLHAS_PICCOLO_ORANGE]
]);
export const folhasPiccolo = forma => folhasPorForma.get(forma) ?? FOLHAS_PICCOLO;

function ancorasPorFolha(folhas, base, fusao, potencial, orange) {
  if (folhas === FOLHAS_PICCOLO_ORANGE) return orange;
  if (folhas === FOLHAS_PICCOLO_POTENCIAL) return potencial;
  return folhas === FOLHAS_PICCOLO_NAIL ? fusao : base;
}

export const ALTURA_PICCOLO = 76;
const imagens = new Map();

function imagemDaFolha(folha) {
  if (!imagens.has(folha.file)) {
    const imagem = new Image();
    imagem.src = folha.file;
    imagens.set(folha.file, imagem);
  }
  return imagens.get(folha.file);
}

export function carregarPiccolo(forma) {
  for (const folha of Object.values(folhasPiccolo(forma))) imagemDaFolha(folha);
}

// Centro da palma direita no F3, em pixels absolutos da textura.
const PALMAS_RAJADA = [[585, 124], [650, 411], [722, 713], [719, 1002], [719, 1302]];

// Ponta dos dois dedos em F4, na ordem S, SE, E, NE, N.
const DEDOS_MAKANKOSAPPO = [[848,138],[949,425],[991,710],[996,991],[985,1282]];

function pontoPiccolo(pos, direcao, folha, coluna, pontos) {
  const { row, flip } = SHEET_VIEWS[spriteFacing(direcao)];
  const [, , , , ax, ay] = folha.frames[row][coluna];
  const [x, y] = pontos[row];
  const escala = ALTURA_PICCOLO / folha.referenceHeight;
  return { x: Math.round(pos.x) + (x - ax) * escala * (flip ? -1 : 1),
    y: Math.round(pos.y) + (y - ay) * escala + 6 };
}

// Nail e Kami-Sama compartilham a arte e os pontos do corpo sem turbante.
const PALMAS_FUSAO = [[590,130],[629,423],[717,711],[717,1013],[717,1308]];
const DEDOS_FUSAO = [[846,127],[907,418],[980,703],[1002,1007],[999,1292]];
const PALMAS_POTENCIAL = [[590,120],[610,408],[718,716],[716,1006],[696,1314]];
const DEDOS_POTENCIAL = [[852,134],[958,426],[994,710],[1002,992],[986,1282]];
const PALMAS_ORANGE = [[590,110],[650,422],[726,704],[732,1004],[718,1302]];
const DEDOS_ORANGE = [[850,128],[966,422],[994,706],[1002,1004],[996,1294]];
const TESTA_ORANGE = [[382,80],[396,376],[410,668],[422,960],[384,1262]];
export const testaMakankosappoOrange = (pos,direcao) =>
  pontoPiccolo(pos,direcao,FOLHAS_PICCOLO_ORANGE.makankosappo,1,TESTA_ORANGE);

export function palmaRajadaPiccolo(pos,direcao,forma) {
  const folhas = folhasPiccolo(forma);
  return pontoPiccolo(pos,direcao,folhas.rajada,2,ancorasPorFolha(folhas,PALMAS_RAJADA,PALMAS_FUSAO,PALMAS_POTENCIAL,PALMAS_ORANGE));
}
export function dedosMakankosappo(pos,direcao,forma) {
  const folhas = folhasPiccolo(forma);
  return pontoPiccolo(pos,direcao,folhas.makankosappo,3,ancorasPorFolha(folhas,DEDOS_MAKANKOSAPPO,DEDOS_FUSAO,DEDOS_POTENCIAL,DEDOS_ORANGE));
}

// Posição do punho direito em cada coluna do atlas original, na ordem S, SE, E, NE, N.
const PUNHOS_MYSTIC = [
  [[76,188],[90,478],[128,780],[156,1068],[192,1348]],
  [[366,156],[386,426],[404,718],[446,1010],[442,1314]],
  [[594,138],[682,424],[710,710],[732,1000],[732,1300]],
  [[858,162],[888,450],[918,748],[924,1054],[952,1342]]
];
export const colunaMystic = idade => idade < .06 ? 0 : idade < MYSTIC_ATTACK.carga ? 1 : idade < MYSTIC_ATTACK.dissipacao ? 2 : 3;
const PUNHOS_MYSTIC_FUSAO = [
  [[74,186],[80,489],[126,780],[158,1089],[185,1392]],
  [[361,146],[371,431],[406,721],[437,1025],[450,1310]],
  [[602,127],[680,426],[719,714],[729,1007],[728,1300]],
  [[857,158],[881,443],[899,776],[931,1075],[954,1392]]
];
const PUNHOS_MYSTIC_POTENCIAL = [
  [[78,178],[84,480],[124,778],[162,1084],[188,1382]],
  [[356,144],[380,432],[408,726],[436,1024],[438,1322]],
  [[598,134],[628,420],[722,716],[724,1008],[712,1310]],
  [[864,158],[886,452],[922,740],[930,1042],[948,1386]]
];
const PUNHOS_MYSTIC_ORANGE = [
  [[62,176],[74,476],[124,774],[174,1074],[202,1392]],
  [[356,136],[366,426],[404,718],[428,1032],[450,1336]],
  [[588,128],[652,422],[718,710],[740,1012],[730,1312]],
  [[852,166],[874,458],[914,748],[954,1046],[968,1382]]
];
export function punhoMystic(pos,direcao,coluna,forma) {
  const folhas = folhasPiccolo(forma);
  const pontos = ancorasPorFolha(folhas,PUNHOS_MYSTIC,PUNHOS_MYSTIC_FUSAO,PUNHOS_MYSTIC_POTENCIAL,PUNHOS_MYSTIC_ORANGE);
  return pontoPiccolo(pos,direcao,folhas.mysticAttack,coluna,pontos[coluna]);
}

const MAOS_LIGHT_GRENADE = [
  [[131,171],[144,466],[152,741],[151,1048],[126,1365]],
  [[386,182],[404,485],[418,777],[414,1063],[390,1368]],
  [[640,201],[649,491],[676,786],[677,1074],[642,1371]],
  [[900,169],[932,464],[963,751],[979,1041],[894,1370]]
];
export function colunaGranadaPiccolo(carga,tempo) {
  if (carga.liberadaEm!==undefined) return 3;
  const t=GRANADAS_PICCOLO[carga.granadaPiccolo], progresso=(tempo-carga.started)/t.carga;
  if (t===HELLZONE) return progresso<.2 ? 0 : progresso<.4 ? 1 : progresso<.8 ? 2 : 3;
  return progresso<.2 ? 0 : progresso<.52 ? 1 : 2;
}
const MAOS_LIGHT_FUSAO = [
  [[126,181],[79,486],[104,782],[160,1087],[179,1385]],
  [[354,180],[370,464],[396,711],[422,1046],[432,1323]],
  [[648,185],[655,474],[660,723],[674,1051],[683,1316]],
  [[896,176],[914,469],[956,743],[957,1019],[894,1321]]
];
const MAOS_LIGHT_POTENCIAL = [
  [[128,178],[140,478],[128,778],[160,1080],[160,1390]],
  [[386,178],[392,482],[404,766],[422,1046],[406,1346]],
  [[638,200],[648,494],[668,778],[692,1064],[640,1370]],
  [[896,180],[934,474],[958,754],[976,1050],[896,1376]]
];
const MAOS_LIGHT_ORANGE = [
  [[130,178],[126,474],[120,778],[180,1082],[168,1388]],
  [[384,174],[394,472],[404,758],[416,1052],[400,1350]],
  [[640,192],[648,492],[666,752],[712,1036],[640,1356]],
  [[898,152],[924,462],[962,744],[984,1016],[894,1312]]
];
export function maosLightGrenade(pos,direcao,coluna,forma) {
  const folhas = folhasPiccolo(forma);
  const pontos = ancorasPorFolha(folhas,MAOS_LIGHT_GRENADE,MAOS_LIGHT_FUSAO,MAOS_LIGHT_POTENCIAL,MAOS_LIGHT_ORANGE);
  const mao=pontoPiccolo(pos,direcao,folhas.lightGrenade,coluna,pontos[coluna]);
  return {x:mao.x+direcao.x*4,y:mao.y+direcao.y*5};
}

export function drawPiccolo(ctx, player, pos, time, strikeProgress = null) {
  if (player.dead) return false;
  let acao = player.moving ? 'andar' : 'parado';
  let direcao = player.facing;
  let coluna = player.moving ? Math.floor(walkStep(pos.travelled ?? 0) / 4) : Math.floor(time * 5) % 4;
  const tempoRajada = time - player.rajadaStarted;
  const maka = player.makankosappo;
  const mystic = player.charge?.mysticAttack ? player.charge : null;
  const regen = player.charge?.regeneracaoNamekuseijin ? player.charge : null;
  const granada=player.charge?.granadaPiccolo ? player.charge
    : !player.charge && player.granadaPiccoloLancada && time>=player.granadaPiccoloLancada.liberadaEm && time-player.granadaPiccoloLancada.liberadaEm<.16 ? player.granadaPiccoloLancada : null;
  if (granada) {
    acao=granada.granadaPiccolo;
    direcao=granada.direction;
    coluna=colunaGranadaPiccolo(granada,time);
  } else if (regen) {
    acao = 'regeneracao';
    direcao = regen.direction;
    const idade=time-regen.started;
    coluna=idade<.2 ? 0 : idade<.4 ? 1 : idade<REGENERACAO_NAMEKUSEIJIN.pulso || !regen.liberada ? 2 : 3;
  } else if (mystic) {
    acao = 'mysticAttack';
    direcao = mystic.direction;
    coluna = colunaMystic(time-mystic.started);
  } else if (maka) {
    acao = 'makankosappo';
    direcao = maka.direction;
    const idade = time-maka.started;
    coluna = maka.disparado ? 3 : idade < .12 ? 0 : idade < MAKANKOSAPPO.carga-.14 ? 1 : 2;
  } else if (tempoRajada >= 0 && tempoRajada < .36) {
    acao = 'rajada';
    direcao = player.direcaoRajada ?? direcao;
    coluna = Math.min(3, Math.floor((tempoRajada + 1e-9) / .09));
  } else if (strikeProgress !== null) {
    acao = 'soco';
    direcao = player.direcaoSoco ?? direcao;
    coluna = Math.min(3, Math.floor(strikeProgress * 4));
  }
  const folhas = folhasPiccolo(player.forma);
  const folha = folhas[acao];
  const { parado } = folhas;
  return drawSheet(ctx, folha, imagemDaFolha(folha), pos, ALTURA_PICCOLO, direcao, coluna) ||
    drawSheet(ctx, parado, imagemDaFolha(parado), pos, ALTURA_PICCOLO, direcao, 0);
}
