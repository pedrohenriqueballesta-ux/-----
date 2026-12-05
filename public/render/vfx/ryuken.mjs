// Ryuken: aura e energia no punho durante a pose original, dragão ondulante no voo
// e erupção ancorada no chão após o dano confirmado pelo servidor.
import { RYUKEN, RYUKEN_IMPACTO_FASES, ALTURA_IMPACTO_RYUKEN, ESCALA_IMPACTO_RYUKEN } from '../../shared/tecnicas/ryuken.mjs';
import { GOKU_SSJ3_RYUKEN } from '../../art/personagens/goku/goku-ssj3-ryuken.mjs';
import { GOKU_SSJ4_SOCO } from '../../art/personagens/goku/goku-ssj4-soco.mjs';
import { GOKU_GOGETA_SOCO } from '../../art/personagens/goku/goku-gogeta-soco.mjs';
import { GOKU_VEGETTO_SOCO } from '../../art/personagens/goku/goku-vegetto-soco.mjs';
import { FOLHAS_GOKU_BASE } from '../../art/personagens/goku/goku-base.mjs';
import { SHEET_VIEWS } from '../../art/sheet-views.mjs';
import { spriteFacing } from '../mapa/camera.mjs';

export { ALTURA_IMPACTO_RYUKEN };
export const RYUKEN_ARTE = Object.freeze({
  aura: { imagem: '/assets/skills/ryuken/aura/spritesheet.png', largura: 512, altura: 768, ancora: [256, 688], escala: 74 / 500 },
  lancamento: { imagem: '/assets/skills/ryuken/lancamento/spritesheet.png', largura: 768, altura: 512, ancora: [220, 256], escala: 74 / 400 },
  voo: { imagem: '/assets/skills/ryuken/voo/spritesheet.png', largura: 384, altura: 256, ancora: [320, 128], escala: .56 },
  impacto: { imagem: '/assets/skills/ryuken/impacto/spritesheet.png', largura: 512, altura: 512, ancora: [256, 416], escala: ESCALA_IMPACTO_RYUKEN }
});
const QUADROS_IMPACTO = [4,4,5,3];
const APARECIMENTO = .05;
const QUADROS_INICIAIS = 4;
const DURACAO_INICIAL = APARECIMENTO * QUADROS_INICIAIS;
const imagens = new Map();
export function carregarRyuken() {
  for (const fase of Object.keys(RYUKEN_ARTE)) if (!imagens.has(fase)) {
    const img = new Image(); img.src = RYUKEN_ARTE[fase].imagem; imagens.set(fase,img);
  }
}
export function quadroRyuken(fase, idade) {
  if (!Number.isFinite(idade) || idade < 0) return -1;
  if (fase === 'voo') {
    if (idade < DURACAO_INICIAL) return Math.min(QUADROS_INICIAIS-1,Math.floor((idade+1e-9)/APARECIMENTO));
    return QUADROS_INICIAIS + Math.floor((idade-DURACAO_INICIAL+1e-9)/.065) % (RYUKEN.quadros-QUADROS_INICIAIS);
  }
  if (fase === 'impacto') {
    let quadro = 0;
    for (const [i,duracao] of RYUKEN_IMPACTO_FASES.entries()) {
      const n = QUADROS_IMPACTO[i];
      if (idade+1e-9 < duracao) return quadro + Math.floor((idade+1e-9)/(duracao/n));
      quadro += n;
      idade -= duracao;
    }
    return -1;
  }
  const quadro = Math.floor((idade+1e-9)/RYUKEN.quadro);
  return quadro < RYUKEN.quadros ? quadro : -1;
}
function desenharFase(ctx,fase,quadro,x,y,dx=1,dy=0,girar=true,escalaExtra=1) {
  if (quadro < 0) return false;
  carregarRyuken();
  const img = imagens.get(fase), a = RYUKEN_ARTE[fase], e = a.escala*escalaExtra;
  if (!img.complete || !img.naturalWidth) return false;
  ctx.save();
  ctx.translate(x,y);
  if (girar) {
    ctx.rotate(Math.atan2(dy,dx));
    if (dx<0) ctx.scale(1,-1);
  } else if (dx<0) ctx.scale(-1,1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img,quadro%4*a.largura,Math.floor(quadro/4)*a.altura,a.largura,a.altura,
    -a.ancora[0]*e,-a.ancora[1]*e,a.largura*e,a.altura*e);
  ctx.restore();
  return true;
}

// Centro do punho no quadro de soco usado no disparo, nas cinco direções originais.
const PUNHOS_RYUKEN = {
  ssj3: [GOKU_SSJ3_RYUKEN, [[573,188],[660,516],[706,785],[702,1062],[671,1368]]],
  ssj4: [GOKU_SSJ4_SOCO, [[537,189],[620,519],[665,790],[666,1061],[619,1365]]],
  gogeta: [GOKU_GOGETA_SOCO, [[584,184],[627,477],[684,789],[685,1101],[660,1407]]],
  vegito: [GOKU_VEGETTO_SOCO, [[519,185],[555,493],[617,806],[633,1123],[602,1432]]]
};
export function punhoRyuken(pos,direcao,forma) {
  const {row,flip} = SHEET_VIEWS[spriteFacing(direcao)];
  const [folha,punhos] = PUNHOS_RYUKEN[forma] ?? PUNHOS_RYUKEN.ssj3;
  const [, , , , ax,ay] = folha.frames[row][2];
  const [x,y] = punhos[row];
  const escala = 70/FOLHAS_GOKU_BASE.andar[0].referenceHeight;
  return {x:Math.round(pos.x)+(x-ax)*escala*(flip?-1:1),y:Math.round(pos.y)+(y-ay)*escala+6};
}

export function desenharAuraRyuken(ctx,jogador,pos,tempo) {
  const r = jogador?.ryuken;
  if (!r || jogador.dead) return false;
  return desenharFase(ctx,'aura',quadroRyuken('aura',tempo-r.started),pos.x,pos.y,r.direction.x,r.direction.y,false);
}
export function desenharLancamentoRyuken(ctx,jogador,pos,tempo) {
  const r = jogador?.ryuken;
  if (!r || jogador.dead) return false;
  const d = r.direction, punho = punhoRyuken(pos,d,jogador.forma);
  // Os últimos quadros antigos já mostravam outro dragão. Mantém apenas a energia redonda.
  const quadro = Math.min(8,quadroRyuken('lancamento',Math.min(tempo-r.started,RYUKEN.lancamento-1e-6)));
  return desenharFase(ctx,'lancamento',quadro,punho.x,punho.y,d.x,d.y);
}
export function desenharVooRyuken(ctx,s,tempo,pos=s,punho=null) {
  const idade = tempo-s.started;
  let {x,y} = pos;
  if (punho && s.inicioVoo && idade<DURACAO_INICIAL) {
    const entrada = 1-Math.max(0,idade)/DURACAO_INICIAL;
    x += (punho.x-s.inicioVoo.x)*entrada;
    y += (punho.y-s.inicioVoo.y)*entrada;
  }
  return desenharFase(ctx,'voo',quadroRyuken('voo',idade),x,y,s.dx,s.dy);
}
export function desenharImpactoRyuken(ctx,e,tempo,altura=ALTURA_IMPACTO_RYUKEN) {
  return desenharFase(ctx,'impacto',quadroRyuken('impacto',tempo-e.started),e.x,e.y,1,0,false,altura/ALTURA_IMPACTO_RYUKEN);
}
