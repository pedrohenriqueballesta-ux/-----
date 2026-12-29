import {ITENS_PREMIUM} from '../sistemas/itens-premium.mjs';
import {custoTreinado} from './treinamento-config.mjs';
import { REGENERACAO_NAMEKUSEIJIN, custoRegeneracaoNamekuseijin } from './regeneracao-namekuseijin.mjs';
import { MYSTIC_ATTACK, custoMysticAttack } from './mystic-attack.mjs';
import { HELLZONE, LIGHT_GRENADE, GRANADAS_PICCOLO, custoGranadaPiccolo } from './granadas-piccolo.mjs';
import { MAKANKOSAPPO } from './makankosappo.mjs';
import {TECNICAS_BOO,custoTecnicaBoo} from './majin-boo.mjs';
import {CHOCOLATE_BEAM} from './chocolate-beam.mjs';
import {NOVOS_ITENS} from '../sistemas/catalogo-itens.mjs';
import {ITENS_NEGOCIAVEIS} from '../sistemas/itens-negociaveis.mjs';
import {CONFIG} from '../nucleo/config.mjs';
import {FORMAS_BOO,FORMAS_PICCOLO,FORMAS,formaDisponivel,formasDaVocacao,formaValidaPiccolo} from './formas.mjs';
import {consumivelValido,acaoConsumivel} from './consumiveis-hotkeys.mjs';
import {RYUKEN,usaRyuken} from './ryuken.mjs';
import {SUPER_KAME,usaSuperKame} from './kamehameha.mjs';
import {PURIFICADOR} from './purificador.mjs';
import {BIG_BANG_KAME} from './bigbang-kame.mjs';
import {GALICK} from './galick-gun.mjs';
import {FINAL_FLASH,formaFinalFlash} from './final-flash.mjs';
import {BIG_BANG_ATTACK,formaBigBangAttack} from './big-bang-attack.mjs';

// Rajada de Ki na aba Técnicas (Pedro, 01/12/2026): para ser arrastada para a action bar ela precisa de um ícone, que
// ainda depende de arte (prompt entregue ao Pedro). Quando o PNG chegar em ICONE_RAJADA_KI, trocar
// RAJADA_KI_NA_BARRA para true: a rajada entra no catálogo, na aba Técnicas de todas as vocações e na action bar.
export const ICONE_RAJADA_KI='/assets/skills/rajada-ki/icone.png';
export const RAJADA_KI_NA_BARRA=true;
export const nivelRajadaKi = vocacao => vocacao==='piccolo' ? 1 : CONFIG.skills.ki;
export const TECNICA_RAJADA_KI=Object.freeze({id:'skill:ki',nome:'Rajada de Ki',nivel:CONFIG.skills.ki,imagem:ICONE_RAJADA_KI,custo:`${CONFIG.skillCosts.ki} Ki`,recarga:`${CONFIG.skillCooldowns.ki.toLocaleString('pt-BR')} s`});

export const TECNICAS=Object.freeze([
 ...(RAJADA_KI_NA_BARRA?[TECNICA_RAJADA_KI]:[]),
 {id:'skill:makankosappo',nome:MAKANKOSAPPO.nome,nivel:MAKANKOSAPPO.nivel,imagem:MAKANKOSAPPO.icone,custo:MAKANKOSAPPO.custo+' Ki',recarga:MAKANKOSAPPO.recarga+' s'},
 {id:'skill:mysticAttack',nome:MYSTIC_ATTACK.nome,nivel:MYSTIC_ATTACK.nivel,imagem:MYSTIC_ATTACK.icone,custo:'8% do Ki máximo, até '+MYSTIC_ATTACK.kiLimite,recarga:MYSTIC_ATTACK.recarga+' s'},
 {id:'skill:regeneracaoNamekuseijin',nome:REGENERACAO_NAMEKUSEIJIN.nome,nivel:REGENERACAO_NAMEKUSEIJIN.nivel,imagem:REGENERACAO_NAMEKUSEIJIN.icone,
  custo:Math.round(REGENERACAO_NAMEKUSEIJIN.ki*100)+'% do Ki máximo',recarga:REGENERACAO_NAMEKUSEIJIN.recarga+' s'},
 ...Object.values(GRANADAS_PICCOLO).map(t=>({id:'skill:'+t.id,nome:t.nome,nivel:t.nivel,imagem:t.icone,custo:t.ki+'% do Ki máximo, até '+t.kiLimite,recarga:t.recarga+' s'})),
 ...Object.values(TECNICAS_BOO).map(t=>({id:'skill:'+t.id,nome:t.nome,nivel:t.nivel,imagem:t.icone,custo:t.ki+'% do Ki máximo, até '+t.kiLimite,recarga:t.recarga+' s'})),
 {id:'skill:chocolateBeam',nome:CHOCOLATE_BEAM.nome,nivel:CHOCOLATE_BEAM.nivel,imagem:CHOCOLATE_BEAM.icone,custo:CHOCOLATE_BEAM.custo+' Ki',recarga:CHOCOLATE_BEAM.recarga.toLocaleString('pt-BR')+' s'},
 {id:'skill:heal',nome:'Cura de Vida',nivel:1,icone:'sprite-cura',custo:'Conforme o nível',recarga:'0,7 s'},
 {id:'skill:basic',nome:'Ataque básico',nivel:1,icone:'sprite-soco',custo:'0 Ki',recarga:'0,45 s'},
 {id:'skill:dash',nome:'Imagem Residual',nivel:CONFIG.skills.dash,icone:'sprite-barrier',custo:'0 Ki',recarga:'4 s'},
 {id:'skill:kame',nome:'Kamehameha',nivel:CONFIG.skills.kame,icone:'sprite-kame',custo:`${CONFIG.skillCosts.kame} Ki`,recarga:`${CONFIG.skillCooldowns.kame} s`},
 {id:'skill:galick',nome:'Galick Gun',nivel:CONFIG.skills.galick,icone:'sprite-galick',custo:`${GALICK.custo} Ki`,recarga:`${GALICK.recarga} s`},
 {id:'skill:bigBangAttack',nome:'Big Bang Attack',nivel:BIG_BANG_ATTACK.nivel,imagem:BIG_BANG_ATTACK.icone,custo:`${BIG_BANG_ATTACK.custo} Ki`,recarga:`${BIG_BANG_ATTACK.recarga} s`},
 {id:'skill:finalFlash',nome:'Final Flash',nivel:FINAL_FLASH.nivel,imagem:FINAL_FLASH.icone,custo:`${FINAL_FLASH.custo} Ki`,recarga:`${FINAL_FLASH.recarga} s`},
 {id:'form:auto',nome:'Melhor transformação',nivel:FORMAS[0].nivel,icone:'sprite-kaioken',custo:`${CONFIG.transformacao.drenoKi} Ki/s`,recarga:'Sem recarga'},
 ...[...FORMAS, ...FORMAS_BOO, ...FORMAS_PICCOLO].map(f=>({id:'form:'+f.forma,nome:f.nome,nivel:f.nivel,imagem:f.icone||null,icone:FORMAS_PICCOLO.includes(f)?'sprite-transform':'sprite-kaioken',custo:`${CONFIG.transformacao.drenoKi} Ki/s`,recarga:'Sem recarga',duracao:f.duracao})),
 {id:'skill:barrier',nome:'Barreira de Ki',nivel:CONFIG.skills.barrier,icone:'sprite-barrier',custo:`${CONFIG.skillCosts.barrier} Ki`,recarga:`${CONFIG.skillCooldowns.barrier} s`},
 {id:'skill:genki',nome:'Genki Dama',nivel:CONFIG.skills.genki,icone:'sprite-genki',custo:`${CONFIG.skillCosts.genki} Ki`,recarga:`${CONFIG.skillCooldowns.genki} s`},
 {id:'skill:ryuken',nome:'Ryuken',nivel:CONFIG.skills.ryuken,icone:'sprite-ryuken',custo:`${RYUKEN.custo} Ki`,recarga:`${RYUKEN.recarga} s`},
 {id:'skill:purificador',nome:PURIFICADOR.nome,nivel:PURIFICADOR.nivel,imagem:PURIFICADOR.icone,custo:`${PURIFICADOR.custo} Ki`,recarga:`${PURIFICADOR.recarga} s`},
 {id:'skill:bigBangKame',nome:BIG_BANG_KAME.nome,nivel:BIG_BANG_KAME.nivel,imagem:BIG_BANG_KAME.icone,custo:`${BIG_BANG_KAME.custo} Ki`,recarga:`${BIG_BANG_KAME.recarga} s`},
 {id:'skill:superKamehameha',nome:'Super Kamehameha',nivel:CONFIG.skills.superKamehameha,icone:'sprite-super-kame',custo:`${SUPER_KAME.custo} Ki`,recarga:`${SUPER_KAME.recarga} s`},
 {id:'item:food',nome:'Presunto',nivel:1,imagem:'/assets/inventario/comida.png',custo:'1 item',recarga:'Durante o efeito'},
 {id:'item:ki',nome:'Poção de Ki',nivel:1,imagem:'/assets/inventario/pocao_ki.png',custo:'1 item',recarga:'0,7 s'},
 ...Object.values(NOVOS_ITENS).filter(item => item.consumo).map(item => ({
   id: 'item:' + item.id, nome: item.nome, nivel: 1, imagem: item.icone, custo: '1 item',
   recarga: item.consumo.tipo === 'comida' ? 'Durante o efeito' : '0,7 s compartilhada'
 })),
 ...Object.values(ITENS_PREMIUM).filter(item => item.bonusXp || item.bonusCapacidade).map(item => ({
   id: 'item:' + item.id, nome: item.nome, nivel: 1, imagem: item.icone, custo: '1 item',
   recarga: 'Renovação ao fim do efeito'
 })),
 ...CONFIG.seedPotencies.map(n=>({id:'item:seed'+n,nome:'Semente '+n+'%',nivel:1,imagem:ITENS_NEGOCIAVEIS['seed'+n].icone,custo:'1 item',recarga:'20 s'}))
]);
const ids=new Set(TECNICAS.map(t=>t.id));
// A lista do Profile mostra apenas magias e transformações do personagem.
// Ataques básicos, movimento e itens continuam utilizáveis por seus outros controles.
export const MAGIAS_PERSONAGEM=Object.freeze(TECNICAS.filter(t=>Object.hasOwn(GRANADAS_PICCOLO,t.id.slice(6))||['skill:basic','skill:ki','skill:makankosappo','skill:mysticAttack','skill:regeneracaoNamekuseijin','skill:chocolateBeam','skill:heal','skill:kame','skill:galick','skill:bigBangAttack','skill:finalFlash','skill:barrier','skill:genki','skill:ryuken','skill:superKamehameha','skill:purificador','skill:bigBangKame'].includes(t.id)||Object.hasOwn(TECNICAS_BOO,t.id.slice(6))||(t.id.startsWith('form:')&&t.id!=='form:auto')));
export const NOMES_TECNICAS_VEGETA=Object.freeze({'skill:heal':'Cura de Vida','skill:kame':'Kamehameha','skill:barrier':'Barreira de Ki','skill:ryuken':'Golpe do Orgulho'});
export const tecnicaPorId=id=>TECNICAS.find(t=>t.id===id)||null;
const tecnicasPiccolo = new Set(['skill:heal', 'skill:ki', 'skill:basic', 'skill:makankosappo', 'skill:mysticAttack', 'skill:regeneracaoNamekuseijin']);
export function tecnicaDaVocacao(id, vocacao = 'goku') {
 if(id?.startsWith('skill:') && Object.hasOwn(GRANADAS_PICCOLO,id.slice(6)))return vocacao==='piccolo';
 if(['skill:makankosappo','skill:mysticAttack','skill:regeneracaoNamekuseijin'].includes(id))return vocacao==='piccolo';
 if(vocacao==='piccolo'&&!id?.startsWith('form:'))return tecnicasPiccolo.has(id) || Boolean(id?.startsWith('item:'));
 if(id==='skill:chocolateBeam'||(id?.startsWith('skill:')&&Object.hasOwn(TECNICAS_BOO,id.slice(6))))return vocacao==='boo';
 if(vocacao==='boo'&&!id?.startsWith('form:'))return ['skill:heal','skill:basic','skill:ki'].includes(id) || Boolean(id?.startsWith('item:'));
 if(id==='skill:galick'||id==='skill:finalFlash'||id==='skill:bigBangAttack')return vocacao==='vegeta';
 if(id==='skill:purificador'||id==='skill:bigBangKame')return vocacao==='goku';
 if(!id?.startsWith('form:')||id==='form:auto')return true;
 return formasDaVocacao(vocacao).some(f=>f.forma===id.slice(5));
}

export function tecnicasDoPerfil(vocacao) {
 return MAGIAS_PERSONAGEM.filter(({id})=>tecnicaDaVocacao(id,vocacao)
  &&(vocacao!=='vegeta'||id.startsWith('form:')||['skill:basic','skill:heal','skill:ki','skill:galick','skill:finalFlash','skill:bigBangAttack'].includes(id)));
}

export const acaoDaTecnica=(id, estado)=>id?.startsWith('skill:')?{type:'skill',skill:id.slice(6)}:id==='form:auto'?{type:'transform', ...(estado ? { forma: formaDisponivel(estado.level, estado.vocacao)?.forma } : {})}:id?.startsWith('form:')?{type:'transform',forma:id.slice(5)}:id?.startsWith('item:')?acaoConsumivel(id.slice(5)):null;
const SLOT_ALTERNADO_PICCOLO = ['skill:mysticAttack','skill:'+LIGHT_GRENADE.id];
const tecnicaAlternadaPiccolo = nivel => SLOT_ALTERNADO_PICCOLO[Number(nivel>=LIGHT_GRENADE.nivel)];

export function barraPadrao(hotkeys={},semente=15,nivel=1,forma='base',vocacao='goku'){
 if(vocacao==='boo')return ['skill:heal','skill:chocolateBeam','skill:cloneSummoning','skill:supernova','form:auto','skill:angryExplosion','item:food','item:ki'];
 if(vocacao==='vegeta')return ['skill:heal','skill:galick','skill:bigBangAttack',null,'form:auto','skill:finalFlash','item:food','item:ki'];
 const item=n=>consumivelValido(hotkeys[n])?'item:'+hotkeys[n]:hotkeys[n]===null?null:n===7?'item:seed'+(CONFIG.seedPotencies.includes(semente)?semente:15):'item:ki';
 if(vocacao==='piccolo')return ['skill:heal','skill:makankosappo',tecnicaAlternadaPiccolo(nivel),'skill:'+HELLZONE.id,'form:auto','skill:regeneracaoNamekuseijin',item(7),item(8)];
 return ['skill:heal',nivel>=CONFIG.skills.superKamehameha&&usaSuperKame({vocacao,forma})?'skill:superKamehameha':'skill:kame','skill:ryuken','skill:barrier','form:auto','skill:genki',item(7),item(8)];
}
export function atualizarBarraPadrao(p){
 if(p.vocacao==='piccolo'){
  if(p.barraPersonalizada || !SLOT_ALTERNADO_PICCOLO.includes(p.barraTecnicas?.[2]))return;
  const proxima=tecnicaAlternadaPiccolo(p.level);
  if(!p.barraTecnicas.includes(proxima))p.barraTecnicas[2]=proxima;
  return;
 }
 if(p.barraKameManual||!['skill:kame','skill:superKamehameha'].includes(p.barraTecnicas?.[1]))return;
 const proxima=barraPadrao(p.hotkeysConsumiveis,p.seedSelected,p.level,p.forma)[1];
 if(!p.barraTecnicas.includes(proxima))p.barraTecnicas[1]=proxima;
}
export function nivelDaTecnica(tecnica, vocacao) {
 if (tecnica.id==='skill:ki') return nivelRajadaKi(vocacao);
 if (!tecnica.id.startsWith('form:')) return tecnica.nivel;
 const formas = formasDaVocacao(vocacao);
 const forma = tecnica.id==='form:auto' ? formas[0] : formas.find(f => f.forma === tecnica.id.slice(5));
 return forma?.nivel ?? tecnica.nivel;
}

export function tecnicaDisponivel(id,estado){
 const tecnica=tecnicaPorId(id);
 const temKi=custo=>estado.ki>=custoTreinado(estado,id.slice(6),custo);
 const granada=GRANADAS_PICCOLO[id?.slice(6)];
 if(granada&&estado) return estado.vocacao==='piccolo'&&formaValidaPiccolo(estado.forma)&&estado.level>=granada.nivel&&
  temKi(custoGranadaPiccolo(granada,estado.stats?.ki))&&!(estado[granada.id+'Remaining']>0);
 const boo=TECNICAS_BOO[id?.slice(6)];
 if(boo&&estado) return estado.vocacao==='boo'&&estado.level>=boo.nivel&&
  temKi(custoTecnicaBoo(boo,estado.stats.ki))&&!(estado[boo.id+'Remaining']>0);
 return Boolean(tecnica&&estado&&estado.level>=nivelDaTecnica(tecnica,estado.vocacao)&&tecnicaDaVocacao(id,estado.vocacao)&&
   (id!=='skill:ki'||(temKi(CONFIG.skillCosts.ki)&&!(estado.shotRemaining>0)))&&
   (id!=='skill:chocolateBeam'||(temKi(CHOCOLATE_BEAM.custo)&&!(estado.chocolateBeamRemaining>0)))&&
   (id!=='skill:regeneracaoNamekuseijin'||(formaValidaPiccolo(estado.forma)&&temKi(custoRegeneracaoNamekuseijin(estado.stats?.ki))&&!(estado.regeneracaoNamekuseijinRemaining>0)))&&
   (id!=='skill:mysticAttack'||(formaValidaPiccolo(estado.forma)&&temKi(custoMysticAttack(estado.stats?.ki))&&!(estado.mysticAttackRemaining>0)))&&
   (id!=='skill:makankosappo'||(formaValidaPiccolo(estado.forma)&&temKi(MAKANKOSAPPO.custo)&&!(estado.makankosappoRemaining>0)))&&
   (id!=='skill:galick'||(temKi(GALICK.custo)&&!(estado.galickRemaining>0)))&&
   (id!=='skill:finalFlash'||(formaFinalFlash(estado.forma)&&temKi(FINAL_FLASH.custo)&&!(estado.finalFlashRemaining>0)))&&
   (id!=='skill:bigBangAttack'||(formaBigBangAttack(estado.forma)&&temKi(BIG_BANG_ATTACK.custo)&&!(estado.bigBangAttackRemaining>0)))&&
   (id!=='skill:ryuken'||usaRyuken(estado))&&
   (id!=='skill:superKamehameha'||usaSuperKame(estado))&&
   (id!=='skill:purificador'||(estado.forma===PURIFICADOR.forma&&temKi(PURIFICADOR.custo)&&!(estado.purificadorRemaining>0)))&&
   (id!=='skill:bigBangKame'||(estado.forma===BIG_BANG_KAME.forma&&temKi(BIG_BANG_KAME.custo)&&!(estado.bigBangKameRemaining>0))));
}
export function barraValida(valor,hotkeys={},semente=15){
 if(!Array.isArray(valor)||valor.length!==8)return barraPadrao(hotkeys,semente);
 const vistos=new Set();return valor.map(id=>{
  if(id===null||!ids.has(id)||vistos.has(id))return null;
  vistos.add(id);return id;
 });
}
