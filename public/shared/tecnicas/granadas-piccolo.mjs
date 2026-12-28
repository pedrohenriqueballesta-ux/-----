import { KAME } from './kamehameha.mjs';
import { norm } from '../nucleo/math.mjs';

const skill = (id,nome,icone,nivel,ki,recarga,carga,tiles,tilesPorSegundo,dano,raio,impactoQuadro,kiLimite) =>
  Object.freeze({ id,nome,nivel,ki,kiLimite,recarga,carga,alcance:tiles*KAME.tile,velocidade:tilesPorSegundo*KAME.tile,dano,
    raio:raio*KAME.tile,impactoQuadro,icone:'/assets/skills/piccolo/'+icone+'.png' });

export const HELLZONE = skill('hellzoneGrenade','Hellzone Grenade','piccolo_hellzone_grenade',150,20,25,.6,6,8,3.5,0,.04,100);
export const LIGHT_GRENADE = skill('lightGrenade','Light Grenade','piccolo_light_grenade',400,30,40,.8,8,10,6,3,.05,180);
export const GRANADAS_PICCOLO = Object.freeze({[HELLZONE.id]:HELLZONE,[LIGHT_GRENADE.id]:LIGHT_GRENADE});
// % do Ki máximo, até o limite fixo (pedido de 28/12/2026, PROVISÓRIO): sem ele o custo passava de 2.900 de Ki no nível 850.
export const custoGranadaPiccolo = (t,kiMaximo) => Math.min(t.kiLimite,Math.ceil(kiMaximo*t.ki/100));
export const DIRECOES_HELLZONE = Object.freeze([[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]]
  .map(([x,y])=>Object.freeze(norm(x,y))));
