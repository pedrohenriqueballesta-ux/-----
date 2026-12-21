import { DAILY_REWARD as config } from './daily-reward-config.mjs';
import { ITENS_NEGOCIAVEIS, MAX_ZENI_NORMAL, creditarZeni, saldoReal } from './itens-negociaveis.mjs';
import { mochilaComporta, reconciliarSlots } from '../nucleo/characters.mjs';

const DIA=86400000;
const formato=new Intl.DateTimeFormat('en-GB',{timeZone:config.fuso,year:'numeric',month:'numeric',day:'numeric',
 hour:'numeric',minute:'numeric',hourCycle:'h23'});
let janela;
function diaLocal(agora){
 const p=Object.fromEntries(formato.formatToParts(agora).map(({type,value})=>[type,Number(value)]));
 return Date.UTC(p.year,p.month-1,p.day)/DIA-Number(p.hour*60+p.minute<config.hora*60+config.minuto);
}
export function janelaDiaria(agora){
 if(janela&&agora>=janela.inicio&&agora<janela.renovaEm)return janela;
 const dia=diaLocal(agora);
 function fronteira(busca,direcao){
  let a=direcao<0?agora-2*DIA:agora,b=direcao<0?agora:agora+2*DIA;
  while(a<b){const m=Math.floor((a+b)/2);if(diaLocal(m)<busca)a=m+1;else b=m;}
  return a;
 }
 return janela={dia,inicio:fronteira(dia,-1),renovaEm:fronteira(dia+1,1)};
}
const tempoValido=n=>Number.isSafeInteger(n)&&n>0?n:null;
const inteiro=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function vincularDailyReward(conta,p){
 if(!conta.dailyReward){
  const legados=conta.personagens.map(c=>c.save?.missoes?.ultimoResgateDiario).filter(Number.isInteger);
  const legado=legados.length?Math.max(...legados):null;
  conta.dailyReward={versao:1,legado,sequencia:0,recorde:0,total:0,ciclos:0,primeiro:null,ultimo:null,xpAte:null,xpPercentual:0};
 }
 p.dailyReward=conta.dailyReward;
}
function progresso(dados,agora){
 const j=janelaDiaria(agora),ultimo=tempoValido(dados?.ultimo);
 const diaUltimo=ultimo?diaLocal(ultimo):null;
 const resgatada=(diaUltimo!==null&&diaUltimo>=j.dia)||dados?.legado===Math.floor(agora/DIA);
 const sequencia=diaUltimo!==null&&j.dia-diaUltimo<=1+config.toleranciaDias?inteiro(dados.sequencia):0;
 // Trilha separada da sequência, como no Tibia (decisão do Pedro, 16/12/2026): o dia do ciclo vem do total de
 // resgates da conta, que só anda resgatando e nunca zera. Faltar um dia zera a sequência (e os bônus de frequência),
 // mas o jogador continua a trilha de onde parou. Pular etapa continua impossível.
 const total=inteiro(dados?.total),diaCiclo=total?((total-1)%config.ciclo.length)+1:0;
 return {...j,resgatada,sequencia,diaCiclo,proximo:total%config.ciclo.length+1};
}
export function bonusDaily(p,agora=Date.now(),estado){
 const dados=p.dailyReward;
 if(!dados||p.godmode||p.salaTreino)return {hp:0,ki:0,xp:0,zeni:0,loot:0,xpTemporario:0};
 const {sequencia}=estado??progresso(dados,agora);
 const bonus={hp:0,ki:0,xp:0,zeni:0,loot:0,xpTemporario:dados.xpAte>agora?inteiro(dados.xpPercentual):0};
 for(const marco of config.marcos)if(sequencia>=marco.dias)bonus[marco.tipo]+=marco.valor;
 return bonus;
}
function recompensaDoNivel(r,nivel){
 const escala=r.escalaPorNivel;
 if(!escala)return r;
 const ajustar=(valor,spec)=>spec
  ?Math.max(spec.min??1,Math.min(spec.max??Number.MAX_SAFE_INTEGER,Math.floor(valor+nivel*spec.passo)))
  :valor;
 const premio={...r};
 if(r.zeni)premio.zeni=ajustar(r.zeni,escala.zeni);
 if(r.itens)premio.itens=Object.fromEntries(Object.entries(r.itens).map(([id,q])=>[id,ajustar(q,escala.itens?.[id])]));
 return premio;
}
export function resumoDaily(p,agora){
 const d=p.dailyReward;
 if(!d)return null;
 const estado=progresso(d,agora),{resgatada,sequencia,diaCiclo,proximo}=estado;
 return { agora,renovaEm:estado.renovaEm,resgatada,sequencia,diaCiclo,proximo,
  disponivel:!resgatada&&!p.godmode&&!p.salaTreino&&(p.levelReal??p.level)>=(config.ciclo[proximo-1].requisitoNivel??1),recorde:d.recorde,total:d.total,ciclos:d.ciclos,
  primeiro:d.primeiro,ultimo:d.ultimo,xpAte:d.xpAte,bonus:bonusDaily(p,agora,estado),
  marcos:config.marcos,ciclo:config.ciclo.map(r=>({...recompensaDoNivel(r,p.levelReal??p.level),
   icone:r.icone??(r.zeni?'/assets/hud/personagem/zeni.png':ITENS_NEGOCIAVEIS[Object.keys(r.itens)[0]].icone)}))};
}
// Prévia isolada para desenvolvimento. O personagem real nunca recebe esta sequência.
export function previaDaily(p,agora,{sequencia=0,dias=0}={}){
 const n=Number.isInteger(sequencia)?Math.min(730,Math.max(0,sequencia)):0;
 const delta=Number.isInteger(dias)?Math.max(-30,Math.min(30,dias)):0;
 const atual=agora+delta*DIA;
 const dailyReward={sequencia:n,recorde:n,total:n,ciclos:Math.floor(n/7),primeiro:n?agora-(n-1)*DIA:null,ultimo:n?agora:null};
 return resumoDaily({...p,godmode:false,salaTreino:null,dailyReward},atual);
}
// Recompensa de escolha (dia 1): o jogador divide o total entre os itens permitidos; a soma tem de fechar o total.
// Devolve só as quantidades positivas, ou null quando a divisão enviada não vale.
export function itensDaEscolha(regra,escolha){
 if(!escolha||typeof escolha!=='object'||Array.isArray(escolha))return null;
 const itens={};let soma=0;
 for(const [id,q] of Object.entries(escolha)){
  if(!regra.itens.includes(id)||!Number.isSafeInteger(q)||q<0)return null;
  soma+=q;if(q)itens[id]=q;
 }
 return soma===regra.total?itens:null;
}
export function resgatarDaily(p,agora,gravar,escolha){
 if(!p.dailyReward||p.godmode||p.salaTreino)return {ok:false,codigo:'indisponivel'};
 const dados=p.dailyReward,estado=progresso(dados,agora);
 if(estado.resgatada)return {ok:false,codigo:'resgatada'};
 const r=recompensaDoNivel(config.ciclo[estado.proximo-1],p.level);
 const itens=r.escolha?itensDaEscolha(r.escolha,escolha):r.itens??{};
 if(!itens)return {ok:false,codigo:'escolha'};
 if((r.requisitoNivel??1)>p.level)return {ok:false,codigo:'nivel'};
 const temItens=Object.keys(itens).length>0;
 const cardsAntes=p.prey.cards;
 if(saldoReal(p)+(r.zeni??0)>MAX_ZENI_NORMAL||(temItens&&!mochilaComporta(p,itens))||
  !Number.isSafeInteger(cardsAntes+(r.cardsPrey??0)))return {ok:false,codigo:'espaco'};
 const inventario={...p.inventory},slots=p.slots,zeni=p.zeni,anterior={...dados},creditoTreino=p.creditoTreinoDaily;
 try{
  for(const [id,q] of Object.entries(itens))p.inventory[id]=(p.inventory[id]??0)+q;
  if(temItens)p.slots=reconciliarSlots(p);
  if(r.cardsPrey)p.prey.cards+=r.cardsPrey;
  if(r.zeni)creditarZeni(p,r.zeni);
  if(r.pontoTreino)p.creditoTreinoDaily=inteiro(p.creditoTreinoDaily)+r.pontoTreino;
  const sequencia=estado.sequencia+1;
  Object.assign(dados,{sequencia,recorde:Math.max(inteiro(dados.recorde),sequencia),total:inteiro(dados.total)+1,
   ciclos:inteiro(dados.ciclos)+Number(estado.proximo===config.ciclo.length),primeiro:dados.primeiro??agora,ultimo:agora});
  if(r.xp){dados.xpAte=agora+r.xp.duracaoMs;dados.xpPercentual=r.xp.percentual;}
  gravar();
 }catch(e){
  p.inventory=inventario;p.slots=slots;p.zeni=zeni;p.creditoTreinoDaily=creditoTreino;p.prey.cards=cardsAntes;Object.assign(dados,anterior);
  return {ok:false,codigo:'persistencia'};
 }
 return {ok:true};
}
