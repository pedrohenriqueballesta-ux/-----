import { MYSTIC_ATTACK, quadroMysticAttack } from '../../shared/tecnicas/mystic-attack.mjs';

let atlas;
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

export function desenharMysticAttack(ctx, carga, tempo, origem, somenteClarao=false) {
  carregarMysticAttack();
  if (!atlas.complete || !atlas.naturalWidth) return;
  const idade=tempo-carga.started, quadro=quadroMysticAttack(idade,carga.liberada);
  if (quadro<0 || !carga.fim) return;
  const x=quadro%4*640, y=Math.floor(quadro/4)*256;
  const dx=carga.fim.x-origem.x,dy=carga.fim.y-MYSTIC_ATTACK.alturaContato-origem.y;
  const distancia=Math.hypot(dx,dy);
  const segmentos=segmentosMystic(distancia,quadro,carga.puxando&&idade>=MYSTIC_ATTACK.retracao);
  ctx.save();
  ctx.translate(origem.x,origem.y);
  ctx.rotate(Math.atan2(dy,dx));
  if (somenteClarao) {
    const centro=52*ESCALA;
    ctx.drawImage(atlas,x+108,y+76,104,104,-centro,-centro,2*centro,2*centro);
  } else if (!segmentos) {
    ctx.drawImage(atlas,x,y,640,256,-PIVO_X*ESCALA,-PIVO_Y*ESCALA,640*ESCALA,256*ESCALA);
  } else {
    const {comprimento,punho,base,ponta}=segmentos;
    const topo=-PIVO_Y*ESCALA, altura=256*ESCALA;
    const raiz=62, terminal=46, miolo=comprimento-punho-base;
    if (comprimento>0) {
      // As três faixas vêm do mesmo quadro. Só o miolo recebe o alongamento variável.
      ctx.drawImage(atlas,x,y,PIVO_X+raiz,256,-PIVO_X*ESCALA,topo,PIVO_X*ESCALA+base,altura);
      if (miolo>0) ctx.drawImage(atlas,x+PIVO_X+raiz,y,ponta-terminal-PIVO_X-raiz,256,base,topo,miolo+.15,altura);
      ctx.drawImage(atlas,x+ponta-terminal,y,terminal,256,comprimento-punho,topo,punho,altura);
    }
  }
  ctx.restore();
}
