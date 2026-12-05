import { MYSTIC_ATTACK, quadroMysticAttack } from '../../shared/tecnicas/mystic-attack.mjs';

import { POTENCIAL_PICCOLO, ORANGE_PICCOLO } from '../../shared/tecnicas/formas.mjs';

let atlas;
const atlasPorForma = new Map();

function texturaMystic(forma) {
  const laranja = forma === ORANGE_PICCOLO;
  if (!laranja && forma !== POTENCIAL_PICCOLO) return atlas;
  if (atlasPorForma.has(forma)) return atlasPorForma.get(forma);
  const tela = document.createElement('canvas');
  tela.width = atlas.naturalWidth;
  tela.height = atlas.naturalHeight;
  const ctx = tela.getContext('2d');
  ctx.drawImage(atlas, 0, 0);
  const imagem = ctx.getImageData(0, 0, tela.width, tela.height);
  const pixels = imagem.data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i+3]) continue;
    const r = pixels[i], g = pixels[i+1], b = pixels[i+2];
    // Só desloca verdes saturados. Sombras, contornos vermelhos e núcleos brancos ficam intactos.
    const verde = Math.min(1, Math.max(0, (g - Math.max(r,b) - 8) / 64));
    pixels[i] = r + (Math.min(255,g * (laranja ? 1.23 : 1.13)) - r) * verde;
    pixels[i+1] = g * (1 - (laranja ? .42 : .10) * verde);
    if (laranja) {
      // Aquece os segmentos rosados claros sem mexer no contorno escuro nem no núcleo branco.
      const rosa = Math.min(1, Math.max(0, (Math.min(r-g,b-g)-10)/50)) * Math.min(1, g/130);
      pixels[i+1] += (r-g) * .53 * rosa;
      pixels[i+2] = b * (1 - .38 * rosa);
    }
  }
  ctx.putImageData(imagem, 0, 0);
  atlasPorForma.set(forma,tela);
  return tela;
}
export function carregarMysticAttack() {
  if (!atlas) {
    atlas = new Image();
    atlas.src = MYSTIC_ATTACK.imagem;
  }
}

const PIVO_X=160, PIVO_Y=128, ESCALA=.28, ALCANCE_FONTE=445;
const PONTAS=[null,null,null,387,404,477,561,605,604,577,508,430,381,null,null,null];

export function segmentosMystic(distancia, quadro, acompanhandoAlvo) {
  const ponta=PONTAS[quadro];
  if (!ponta) return null;
  const comprimento=acompanhandoAlvo || quadro===7 || quadro===8
    ? distancia : distancia*(ponta-PIVO_X)/ALCANCE_FONTE;
  const punho=Math.min(46*ESCALA,comprimento*.55);
  const base=Math.min(62*ESCALA,comprimento-punho);
  return { ponta, comprimento, punho, base };
}

export function desenharMysticAttack(ctx, carga, tempo, origem, somenteClarao=false, forma) {
  carregarMysticAttack();
  if (!atlas.complete || !atlas.naturalWidth) return;
  const idade=tempo-carga.started, quadro=quadroMysticAttack(idade,carga.liberada);
  if (quadro<0 || !carga.fim) return;
  const textura = texturaMystic(forma);
  const x=quadro%4*640, y=Math.floor(quadro/4)*256;
  const dx=carga.fim.x-origem.x,dy=carga.fim.y-MYSTIC_ATTACK.alturaContato-origem.y;
  const distancia=Math.hypot(dx,dy);
  const segmentos=segmentosMystic(distancia,quadro,carga.puxando&&idade>=MYSTIC_ATTACK.retracao);
  ctx.save();
  ctx.translate(origem.x,origem.y);
  ctx.rotate(Math.atan2(dy,dx));
  if (somenteClarao) {
    const centro=52*ESCALA;
    ctx.drawImage(textura,x+108,y+76,104,104,-centro,-centro,2*centro,2*centro);
  } else if (!segmentos) {
    ctx.drawImage(textura,x,y,640,256,-PIVO_X*ESCALA,-PIVO_Y*ESCALA,640*ESCALA,256*ESCALA);
  } else {
    const {comprimento,punho,base,ponta}=segmentos;
    const topo=-PIVO_Y*ESCALA, altura=256*ESCALA;
    const raiz=62, terminal=46, miolo=comprimento-punho-base;
    if (comprimento>0) {
      // As três faixas vêm do mesmo quadro. Só o miolo recebe o alongamento variável.
      ctx.drawImage(textura,x,y,PIVO_X+raiz,256,-PIVO_X*ESCALA,topo,PIVO_X*ESCALA+base,altura);
      if (miolo>0) ctx.drawImage(textura,x+PIVO_X+raiz,y,ponta-terminal-PIVO_X-raiz,256,base,topo,miolo+.15,altura);
      ctx.drawImage(textura,x+ponta-terminal,y,terminal,256,comprimento-punho,topo,punho,altura);
    }
  }
  ctx.restore();
}
