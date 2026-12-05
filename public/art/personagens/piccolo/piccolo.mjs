import { drawSheet, SHEET_VIEWS } from '../../atlas.mjs';
import { spriteFacing, walkStep } from '../../../render/mapa/camera.mjs';
import { GRANADAS_PICCOLO, HELLZONE } from '../../../shared/tecnicas/granadas-piccolo.mjs';
import { REGENERACAO_NAMEKUSEIJIN } from '../../../shared/tecnicas/regeneracao-namekuseijin.mjs';
import { MYSTIC_ATTACK } from '../../../shared/tecnicas/mystic-attack.mjs';
import { MAKANKOSAPPO } from '../../../shared/tecnicas/makankosappo.mjs';
import { FOLHAS_PICCOLO } from './folhas.mjs';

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

export function carregarPiccolo() {
  for (const acao of ['parado', 'andar', 'soco', 'rajada', 'makankosappo', 'mysticAttack', 'regeneracao', 'hellzoneGrenade', 'lightGrenade']) imagemDaFolha(FOLHAS_PICCOLO[acao]);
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

export const palmaRajadaPiccolo = (pos,direcao) => pontoPiccolo(pos,direcao,FOLHAS_PICCOLO.rajada,2,PALMAS_RAJADA);
export const dedosMakankosappo = (pos,direcao) => pontoPiccolo(pos,direcao,FOLHAS_PICCOLO.makankosappo,3,DEDOS_MAKANKOSAPPO);

// Posição do punho direito em cada coluna do atlas original, na ordem S, SE, E, NE, N.
const PUNHOS_MYSTIC = [
  [[76,188],[90,478],[128,780],[156,1068],[192,1348]],
  [[366,156],[386,426],[404,718],[446,1010],[442,1314]],
  [[594,138],[682,424],[710,710],[732,1000],[732,1300]],
  [[858,162],[888,450],[918,748],[924,1054],[952,1342]]
];
export const colunaMystic = idade => idade < .06 ? 0 : idade < MYSTIC_ATTACK.carga ? 1 : idade < MYSTIC_ATTACK.dissipacao ? 2 : 3;
export const punhoMystic = (pos,direcao,coluna) => pontoPiccolo(pos,direcao,FOLHAS_PICCOLO.mysticAttack,coluna,PUNHOS_MYSTIC[coluna]);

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
export function maosLightGrenade(pos,direcao,coluna) {
  const mao=pontoPiccolo(pos,direcao,FOLHAS_PICCOLO.lightGrenade,coluna,MAOS_LIGHT_GRENADE[coluna]);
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
  const folha = FOLHAS_PICCOLO[acao];
  const { parado } = FOLHAS_PICCOLO;
  return drawSheet(ctx, folha, imagemDaFolha(folha), pos, ALTURA_PICCOLO, direcao, coluna) ||
    drawSheet(ctx, parado, imagemDaFolha(parado), pos, ALTURA_PICCOLO, direcao, 0);
}
