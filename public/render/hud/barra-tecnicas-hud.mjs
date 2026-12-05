import { GRANADAS_PICCOLO, custoGranadaPiccolo } from '../../shared/tecnicas/granadas-piccolo.mjs';
import { custoRegeneracaoNamekuseijin } from '../../shared/tecnicas/regeneracao-namekuseijin.mjs';
import { custoMysticAttack } from '../../shared/tecnicas/mystic-attack.mjs';
import { MAKANKOSAPPO } from '../../shared/tecnicas/makankosappo.mjs';
import { TECNICAS_BOO, custoTecnicaBoo } from '../../shared/tecnicas/majin-boo.mjs';
import { CHOCOLATE_BEAM } from '../../shared/tecnicas/chocolate-beam.mjs';
import { GALICK } from '../../shared/tecnicas/galick-gun.mjs';
import { BIG_BANG_ATTACK, formaBigBangAttack } from '../../shared/tecnicas/big-bang-attack.mjs';
import { FINAL_FLASH, formaFinalFlash } from '../../shared/tecnicas/final-flash.mjs';
import {TECNICAS,tecnicaPorId,barraValida,acaoDaTecnica,tecnicaDisponivel,tecnicaDaVocacao,nivelDaTecnica,NOMES_TECNICAS_VEGETA} from '../../shared/tecnicas/barra-tecnicas.mjs';
import {formasDaVocacao,formaDisponivel,iconeDaForma} from '../../shared/tecnicas/formas.mjs';
import { atualizarContadorRecarga, recargaTecnica } from './recargas-hud.mjs';
import {curaPorNivel} from '../../shared/tecnicas/cura.mjs';
import {usaRyuken} from '../../shared/tecnicas/ryuken.mjs';
import {SUPER_KAME} from '../../shared/tecnicas/kamehameha.mjs';

let slots=[],acao=null,estado=null,instalado=false;
const trilho=()=>document.querySelector('.hud-tecnicas-trilho');
const formaMostrada = s => formaDisponivel(s?.level || 1, s?.vocacao) || formasDaVocacao(s?.vocacao)[0];
const icone=(t,s)=>{
 const f=t.id==='form:auto'?formaMostrada(s):null;
 const forma = f?.forma || (t.id.startsWith('form:') ? t.id.slice(5) : null);
 const imagem=forma?iconeDaForma(forma,s?.vocacao||'goku'):t.imagem;
 const classe = forma && s?.vocacao==='piccolo' ? 'sprite-transform' : t.icone || 'sprite-kame';
 const span=document.createElement('span');span.className='tecnica-icone '+(imagem?'consumivel-personalizado':classe);span.setAttribute('aria-hidden','true');
 if(imagem)span.style.backgroundImage=`url("${imagem}")`;
 return span;
};
function enviar(novos){
 const validada=barraValida(novos);if(validada.some((v,i)=>v!==novos[i]))return;
 slots=validada;acao?.({type:'configurarBarra',slots:[...slots]});desenhar();
}
function desenhar(){
 const root=trilho();if(!root)return;
 for(let i=0;i<8;i++){
  let b=root.children[i];if(!b){b=document.createElement('button');b.type='button';b.className='tecnica';b.dataset.barraSlot=String(i);root.append(b);}
  const id=slots[i],t=tecnicaPorId(id),f=t?.id==='form:auto'?formaMostrada(estado):null;
  const boo=TECNICAS_BOO[id?.slice(6)];
  const nome=(id==='skill:makankosappo'&&estado?.makankosappoVersao?'Makankosappo V'+estado.makankosappoVersao:null)||(id==='skill:galick'&&estado?.galickVersao?'Galick Gun V'+estado.galickVersao:f?.nome)||(estado?.vocacao==='vegeta'?NOMES_TECNICAS_VEGETA[id]||t?.nome:t?.nome)||'Vazio',nivel=f?.nivel??(t?nivelDaTecnica(t,estado?.vocacao):1),galick=id==='skill:galick', bloqueada=Boolean(t&&(estado?.level<nivel||!tecnicaDaVocacao(id,estado?.vocacao))), finalFlash=id==='skill:finalFlash', bigBang=id==='skill:bigBangAttack', semKi=(Object.hasOwn(GRANADAS_PICCOLO,id?.slice(6))&&estado?.ki<custoGranadaPiccolo(GRANADAS_PICCOLO[id.slice(6)],estado?.stats?.ki))||(id==='skill:regeneracaoNamekuseijin'&&estado?.ki<custoRegeneracaoNamekuseijin(estado?.stats?.ki))||(id==='skill:mysticAttack'&&estado?.ki<custoMysticAttack(estado?.stats?.ki))||(id==='skill:makankosappo'&&estado?.ki<MAKANKOSAPPO.custo)||(boo&&estado?.stats&&estado.ki<custoTecnicaBoo(boo,estado.stats.ki))||(id==='skill:chocolateBeam'&&estado?.ki<CHOCOLATE_BEAM.custo)||(galick&&estado?.ki<GALICK.custo)||(finalFlash&&estado?.ki<FINAL_FLASH.custo)||(bigBang&&estado?.ki<BIG_BANG_ATTACK.custo);
  if(b.dataset.tecnica!==(id||'')){b.dataset.tecnica=id||'';delete b.dataset.formIcon;if(id)b.dataset.skill=id;else b.removeAttribute('data-skill');b.replaceChildren();const k=document.createElement('kbd');k.textContent=String(i+1);b.append(k);if(t)b.append(icone(t,estado));else{const vazio=document.createElement('span');vazio.className='tecnica-icone slot-vazio';b.append(vazio);}const strong=document.createElement('strong');strong.textContent=nome;b.append(strong);const small=document.createElement('small');b.append(small);}
  if (id?.startsWith('form:')) {
   const chaveIcone = (estado?.vocacao || 'goku') + ':' + (f?.forma || id);
   if (b.dataset.formIcon !== chaveIcone) {
    b.querySelector('.tecnica-icone').replaceWith(icone(t,estado));
    b.dataset.formIcon = chaveIcone;
   }
  }
  b.querySelector('strong').textContent=nome;
  const item=id?.startsWith('item:')?id.slice(5):null;
  const quantidade=item?estado?.inventory?.[item]||0:null;
  const restante = recargaTecnica(estado, id);
  atualizarContadorRecarga(b.querySelector('.tecnica-icone'), restante);
  const formaRequerida = (finalFlash && !formaFinalFlash(estado?.forma)) || (bigBang && !formaBigBangAttack(estado?.forma)) ? 'SSJ1 ou superior'
    : id==='skill:ryuken' && !usaRyuken(estado) ? 'SSJ3 ou superior'
    : id==='skill:superKamehameha' && estado?.forma!==SUPER_KAME.forma ? 'SSJ4' : null;
  const formaIncorreta = Boolean(formaRequerida);
  b.classList.toggle('locked',bloqueada||semKi);b.classList.toggle('cooling',Boolean(restante>0));b.classList.toggle('consumivel-vazio',!id);b.classList.toggle('consumivel-indisponivel',Boolean(item&&(!quantidade||restante>0)));
  b.classList.toggle('consumivel-slot',Boolean(item));
  b.classList.toggle('fora-da-forma',Boolean(formaIncorreta));
  b.classList.toggle('active',Boolean(id?.startsWith('form:')&&estado?.forma!=='base'&&(id==='form:auto'?f?.forma===estado?.forma:id==='form:'+estado?.forma)));
  b.draggable=Boolean(id);b.disabled=false;
  b.querySelector('small').textContent=t?bloqueada?((galick||finalFlash||bigBang)&&estado?.vocacao!=='vegeta'?'Vegeta':'NV. '+nivel):item?`${quantidade}`:semKi?'Ki insuficiente':t.custo:'';
  b.title=t?`${nome} · Nv. ${nivel} · ${t.custo} · recarga ${t.recarga}${formaIncorreta?' · requer '+formaRequerida:''}`:'Slot vazio · arraste uma técnica';
  b.setAttribute('aria-label',`Tecla ${i+1}: ${nome}${bloqueada?' · bloqueada até o nível '+nivel:formaIncorreta?' · requer transformação':restante>0?' · recarga de '+Math.ceil(restante)+' segundos':''}`);
 }
}
export function instalarBarraTecnicas(enviarAcao){
 if(instalado)return;instalado=true;acao=enviarAcao;const root=trilho();root.replaceChildren();slots=barraValida(null);
 root.addEventListener('click',e=>{const b=e.target.closest('[data-barra-slot]');if(!b)return;const id=slots[Number(b.dataset.barraSlot)];if(tecnicaDisponivel(id,estado)){const uso=acaoDaTecnica(id,estado);if(uso)acao(uso);}});
 root.addEventListener('dragstart',e=>{const b=e.target.closest('[data-barra-slot]');if(!b||!slots[Number(b.dataset.barraSlot)]){e.preventDefault();return;}e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-dbi-barra',b.dataset.barraSlot);});
 root.addEventListener('dragover',e=>{if(e.target.closest('[data-barra-slot]')&&['application/x-dbi-barra','application/x-dbi-tecnica','application/x-dbi-consumivel'].some(t=>e.dataTransfer.types.includes(t))){e.preventDefault();e.dataTransfer.dropEffect='move';}});
 root.addEventListener('drop',e=>{
  const b=e.target.closest('[data-barra-slot]');if(!b)return;e.preventDefault();e.stopPropagation();const destino=Number(b.dataset.barraSlot),novos=[...slots],origem=e.dataTransfer.getData('application/x-dbi-barra');
  if(origem!==''){const i=Number(origem);[novos[i],novos[destino]]=[novos[destino],novos[i]];enviar(novos);return;}
  const item=e.dataTransfer.getData('application/x-dbi-consumivel');const id=e.dataTransfer.getData('application/x-dbi-tecnica')||(item?'item:'+item:null),t=tecnicaPorId(id);
  if(!t||estado?.level<nivelDaTecnica(t,estado?.vocacao)||!tecnicaDaVocacao(id,estado?.vocacao))return;
  const anterior=novos.indexOf(id);if(anterior>=0)novos[anterior]=novos[destino];novos[destino]=id;enviar(novos);
 });
}
export function atualizarBarraTecnicas(s){estado=s;slots=barraValida(s.barraTecnicas,s.hotkeysConsumiveis,s.seedSelected);desenhar();}
export function dadosTecnica(t,s){
 if(t.id==='skill:heal'){const cura=s?.cura||curaPorNivel(s?.level||1);return {...t,custo:`${cura.custo} Ki`,recarga:`${cura.cooldown} s`};}
 return t;
}
export {TECNICAS};
