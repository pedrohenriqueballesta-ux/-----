import { GRANADAS_PICCOLO, HELLZONE } from '../../shared/tecnicas/granadas-piccolo.mjs';
import { REGENERACAO_NAMEKUSEIJIN } from '../../shared/tecnicas/regeneracao-namekuseijin.mjs';

const PASTA='/assets/skills/piccolo/';
const GRANADA_VISUAL={
  hellzoneGrenade:{prefixo:'hellzone',pivoVoo:280,carga:.43,voo:.29,impacto:.39,quadros:[4,5,6,7,8,9,10,11]},
  lightGrenade:{prefixo:'light',pivoVoo:306,carga:.28,voo:.41,impacto:.63,quadros:[4,5,8,9,10,11]}
};
const imagens=new Map();
function carregar(arquivo) {
  if (imagens.has(arquivo)) return;
  const img=new Image();
  img.src=arquivo;
  imagens.set(arquivo,img);
}
export function carregarGranadaPiccolo(id) {
  const {prefixo}=GRANADA_VISUAL[id];
  for (const fase of ['carga','trajeto','impacto']) carregar(PASTA+prefixo+'_'+fase+'.png');
}
export function carregarRegeneracaoPiccolo() {
  carregar(REGENERACAO_NAMEKUSEIJIN.imagem);
}

function quadroAtlas(ctx,arquivo,q,pos,w,h,ax,ay,escala,angulo=0,alfa=1) {
  const imagem=imagens.get(arquivo);
  if (!imagem?.complete || !imagem.naturalWidth || q<0 || q>=16) return;
  ctx.save();
  ctx.translate(pos.x,pos.y);
  if (angulo) ctx.rotate(angulo);
  ctx.globalAlpha*=alfa;
  ctx.drawImage(imagem,q%4*w,Math.floor(q/4)*h,w,h,-ax*escala,-ay*escala,w*escala,h*escala);
  ctx.restore();
}

export function desenharCargaGranadaPiccolo(ctx,carga,tempo,pos) {
  const t=GRANADAS_PICCOLO[carga.granadaPiccolo], v=GRANADA_VISUAL[t.id];
  const q=Math.min(9,Math.floor((tempo-carga.started)*10/t.carga));
  const centro=t===HELLZONE ? {x:pos.x,y:pos.y-37} : pos;
  quadroAtlas(ctx,PASTA+v.prefixo+'_carga.png',q,centro,416,480,208,240,v.carga);
}
export function desenharVooGranadaPiccolo(ctx,s,tempo,pos) {
  const v=GRANADA_VISUAL[s.tecnica], idade=Math.max(0,tempo-s.started);
  const q=v.quadros[Math.floor(idade/.045)%v.quadros.length];
  quadroAtlas(ctx,PASTA+v.prefixo+'_trajeto.png',q,pos,416,480,v.pivoVoo,240,v.voo,Math.atan2(s.dy,s.dx));
}
export function desenharImpactoGranadaPiccolo(ctx,e,tempo) {
  const t=GRANADAS_PICCOLO[e.tecnica], v=GRANADA_VISUAL[t.id];
  const q=Math.floor((tempo-e.at)/t.impactoQuadro+1e-8);
  quadroAtlas(ctx,PASTA+v.prefixo+'_impacto.png',q,{x:e.x,y:e.y-36},416,480,208,240,v.impacto);
}
export function desenharRegeneracaoPiccolo(ctx,carga,tempo,pos) {
  const t=REGENERACAO_NAMEKUSEIJIN;
  const q=Math.min(carga.liberada ? 15 : 6,Math.floor((tempo-carga.started)*16/t.pose+1e-8));
  quadroAtlas(ctx,t.imagem,q,pos,640,288,320,224,.44,0,q===7||q===8 ? .50 : .76);
}
