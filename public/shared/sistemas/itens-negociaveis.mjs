import {CONFIG} from '../nucleo/config.mjs';
import { NOVOS_ITENS } from './catalogo-itens.mjs';
import { ITENS_PREMIUM } from './itens-premium.mjs';
export const MAX_ZENI_NORMAL = 9999999;
const raridadeSemente = {15:'comum',30:'incomum',50:'raro',100:'lendario'};
export const ITENS_NEGOCIAVEIS = Object.freeze({ ...NOVOS_ITENS, ...ITENS_PREMIUM, ...Object.fromEntries([
 ['food','Presunto','comida','comum'],['ki','Poção de Ki','pocao_ki','comum'],
 ...CONFIG.seedPotencies.map(n=>['seed'+n,'Semente '+n+'%',n===30||n===50?'semente_dos_deuses_'+n:'semente_dos_deuses',raridadeSemente[n]])
].map(([id,nome,icone,raridade])=>[id,Object.freeze({id,nome,icone:'/assets/inventario/'+icone+'.png',tipo:'consumivel',raridade,peso:CONFIG.itemWeights[id],precoNpc:Math.floor(CONFIG.prices[id]*.5),negociavel:true})])) });
export const saldoReal = p => p.godmode && p.zeniReal != null ? p.zeniReal : p.zeni;
export function creditarZeni(p,valor) {
 const saldo=saldoReal(p);if(!Number.isSafeInteger(valor)||valor<0||saldo+valor>MAX_ZENI_NORMAL)return false;
 if(p.godmode&&p.zeniReal!=null){p.zeniReal+=valor;if(!p.godmodeOptions?.zeniInfinite)p.zeni=p.zeniReal;}else p.zeni+=valor;
 return true;
}
