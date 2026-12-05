import { MAKANKOSAPPO } from '../../shared/tecnicas/makankosappo.mjs';

const PASTA = '/assets/skills/piccolo/makankosappo/';
const ESCALA = .32 * 1.15;
const QUADRO_LARGURA = 576, QUADRO_ALTURA = 320, PIVO_X = 112, PIVO_Y = 160;
// Limites em pixels dos quadros originais. As faixas dos anéis e da ponta mantêm
// a largura natural sempre que há espaço. As lacunas absorvem o alongamento.
const QUADROS = [
  [165, 165],
  [255, 182],
  [324, 206],
  [395, 208, 262,324],
  [427, 213, 283,342],
  [441, 220, 275,345],
  [473, 214, 249,335, 349,416],
  [477, 216, 249,340, 349,424],
  [481, 207, 249,335, 352,425],
  [487, 211, 261,345, 359,435],
  [484, 215, 254,340, 353,428],
  [492, 213, 256,343, 360,434],
  [465, 196, 254,322, 354,415],
  [464, 193, 249,317, 351,415],
  [464, 192, 250,315, 349,406],
  [476, 189, 244,309, 345,402]
];

let feixeImagem, impactoImagem;
export function carregarMakankosappo() {
  if (feixeImagem) return;
  feixeImagem = new Image();
  feixeImagem.src = PASTA+'feixe.png';
  impactoImagem = new Image();
  impactoImagem.src = PASTA+'impacto.png';
}

export function segmentosMakankosappo(comprimento, quadro) {
  const [ponta, ...aneis] = QUADROS[quadro];
  if (quadro===0) return [{ origem:0, largura:ponta, x:-PIVO_X*ESCALA, destino:ponta*ESCALA }];
  const limites = [PIVO_X,...aneis,ponta-24,ponta];
  const protegida = limites.slice(1).reduce((total, fim, i) => total+(i%2===0 ? fim-limites[i] : 0),0);
  const escala = Math.min(ESCALA,comprimento/(ponta-PIVO_X));
  const escalaLacunas = (comprimento-protegida*escala)/(ponta-PIVO_X-protegida);
  let x = 0;
  const segmentos = [{ origem:0, largura:PIVO_X, x:-PIVO_X*ESCALA, destino:PIVO_X*ESCALA }];
  for (let i=1;i<limites.length;i++) {
    const origem=limites[i-1], largura=limites[i]-origem;
    const destino=largura*(i%2 ? escala : escalaLacunas);
    segmentos.push({ origem, largura, x, destino });
    x+=destino;
  }
  return segmentos;
}

export function desenharCargaMakankosappo(ctx, origem, idade) {
  if (!feixeImagem?.complete || !feixeImagem.naturalWidth) return;
  const largura = QUADROS[0][0], escala = ESCALA * .65;
  ctx.save();
  ctx.globalAlpha *= Math.min(1,(idade-.12)/.09);
  ctx.drawImage(feixeImagem, 0, 0, largura, QUADRO_ALTURA,
    origem.x-PIVO_X*escala, origem.y-PIVO_Y*escala, largura*escala, QUADRO_ALTURA*escala);
  ctx.restore();
}

export function desenharMakankosappo(ctx, efeito, tempo, origem) {
  if (!efeito.fim || !feixeImagem?.complete || !feixeImagem.naturalWidth) return;
  const idade = tempo-efeito.started;
  const fimEm = efeito.impacto?.started ?? efeito.bloqueadoEm;
  const aposContato = fimEm == null ? 0 : Math.max(0,tempo-fimEm);
  const espera = efeito.impacto ? MAKANKOSAPPO.sustentacao : 0;
  const dissipacao = Math.max(0,aposContato-espera)/MAKANKOSAPPO.dissipacao;
  if (idade < 0 || dissipacao >= 1) return;
  const dx = efeito.fim.x-origem.x, dy = efeito.fim.y-MAKANKOSAPPO.alturaContato-origem.y;
  const fracao = fimEm != null || efeito.fim.distancia <= 0 ? 1
    : Math.min(1,idade*MAKANKOSAPPO.velocidade/efeito.fim.distancia);
  const quadro = dissipacao > 0 ? 12+Math.floor(dissipacao*4)
    : fimEm != null ? 8+Math.min(3,Math.floor(aposContato/.035))
    : Math.min(7,Math.floor(fracao*8));
  const comprimento = Math.hypot(dx,dy)*fracao;
  const sx = quadro%4*QUADRO_LARGURA, sy = Math.floor(quadro/4)*QUADRO_ALTURA;
  ctx.save();
  ctx.translate(origem.x,origem.y);
  ctx.rotate(Math.atan2(dy,dx));
  ctx.globalAlpha *= 1-dissipacao;
  for (const {origem:recorte,largura,x,destino} of segmentosMakankosappo(comprimento,quadro)) {
    if (destino > 0) ctx.drawImage(feixeImagem,sx+recorte,sy,largura,QUADRO_ALTURA,
      x,-PIVO_Y*ESCALA,destino,QUADRO_ALTURA*ESCALA);
  }
  ctx.restore();
}

export function desenharImpactoMakankosappo(ctx, impacto, tempo) {
  const idade=tempo-impacto.started;
  const quadro=Math.floor(idade/MAKANKOSAPPO.impactoQuadro+1e-8);
  if (quadro < 0 || quadro >= MAKANKOSAPPO.impactoQuadros || !impactoImagem?.complete || !impactoImagem.naturalWidth) return;
  const lado=126*1.15;
  ctx.save();
  if (quadro===15) ctx.globalAlpha *= Math.max(0,16-idade/MAKANKOSAPPO.impactoQuadro);
  ctx.drawImage(impactoImagem,quadro%4*512,Math.floor(quadro/4)*512,512,512,
    impacto.x-lado/2,impacto.y-MAKANKOSAPPO.alturaContato-lado/2,lado,lado);
  ctx.restore();
}
