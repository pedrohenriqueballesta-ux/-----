import { el } from './hud-elementos.mjs';
import { idiomaAtividades } from './textos-atividades.mjs';
import { ITENS_NEGOCIAVEIS } from '../../shared/sistemas/itens-negociaveis.mjs';

const textos={
 titulo:['Recompensas Diárias','Daily Rewards','Recompensas diarias'],
 atual:['Sequência atual','Current streak','Racha actual'], recorde:['Maior sequência','Longest streak','Mejor racha'],
 ciclos:['Ciclos completos','Completed cycles','Ciclos completos'], tempo:['Próximo dia em','Next day in','Próximo día en'],
 frequencia:['Bônus de frequência','Streak bonuses','Bonificaciones de racha'],
 ciclo:['Ciclo de recompensas','Reward cycle','Ciclo de recompensas'], dia:['Dia','Day','Día'],
 ativo:['Ativo','Active','Activo'], bloqueado:['Bloqueado','Locked','Bloqueado'],
 disponivel:['Disponível','Available','Disponible'], resgatada:['Resgatada','Claimed','Reclamada'],
 resgatar:['Resgatar recompensa','Claim reward','Reclamar recompensa'],
 aviso:['Recompensa diária disponível','Daily reward available','Recompensa diaria disponible'],
 confirmacao:['Recompensa recebida','Reward claimed','Recompensa recibida'],
 espaco:['Libere espaço na mochila ou na carteira.','Free space in your backpack or wallet.','Libera espacio en la mochila o cartera.'],
 persistencia:['Falha ao salvar. Tente de novo.','Save failed. Try again.','Error al guardar. Inténtalo de nuevo.'],
 indisponivel:['Resgate indisponível.','Claim unavailable.','Recompensa no disponible.'],
 hp:['Recuperação natural de vida','Natural health recovery','Recuperación natural de vida'],
 ki:['Recuperação natural de Ki','Natural Ki recovery','Recuperación natural de Ki'],
 xp:['XP de combate','Combat XP','EXP de combate'], zeni:['Zeni de combate','Combat Zeni','Zeni de combate'],
 loot:['Chance relativa de loot','Relative loot chance','Probabilidad relativa de botín'],
 semHp:['Ainda não há recuperação natural de vida.','Natural health recovery is unavailable.','La recuperación natural de vida no está disponible.'],
 suprimentos:['Baú de suprimentos','Supply chest','Cofre de suministros'],
 itens:['itens','items','artículos'],
 pocoes:['Poções','Potions','Pociones'],
 pontoTreino:['+1 ponto de treino','+1 training point','+1 punto de entrenamiento'],
 dividir:['Divida as poções','Split the potions','Reparte las pociones'],
 escolha:['Divida as poções antes de resgatar.','Split the potions before claiming.','Reparte las pociones antes de reclamar.']
};
const nomesItens={
 'pocao-energia':['Energy Potion','Poción de energía'],ki:['Ki Potion','Poción de Ki'],
 seed30:['Senzu Bean 30%','Semilla del ermitaño 30%'],minerio:['Ore Cluster','Aglomerado de mineral'],
 'cristal-vermelho':['Red Crystal','Cristal rojo'],food:['Ham','Jamón'],
 seed15:['Senzu Bean 15%','Semilla del ermitaño 15%'],
 'pocao-xp-10':['XP Potion · +10%','Poción de EXP · +10%'],'pocao-xp-15':['XP Potion · +15%','Poción de EXP · +15%']
};
const nomeItem=id=>nomesItens[id]?.[{en:0,es:1}[idiomaAtividades()]]??ITENS_NEGOCIAVEIS[id].nome;
export const tDaily=id=>textos[id]?.[{'pt-BR':0,en:1,es:2}[idiomaAtividades()]??0]??id;
const icones={hp:'/assets/inventario/novos/pocao-energia.png',ki:'/assets/inventario/pocao_ki.png',
 xp:'/assets/premium/catalogo/pocao-xp-10.png',zeni:'/assets/hud/personagem/zeni.png',loot:'/assets/inventario/cristal.png'};

export function montarDaily(container,acao){
 container.classList.add('daily-painel');
 const resumo=el('div',null,'daily-resumo'),frequencia=el('div',null,'daily-grade daily-bonus'),ciclo=el('div',null,'daily-grade daily-ciclo');
 const status=el('p',null,'hud-nota'),relogio=el('time'), resgatar=el('button',tDaily('resgatar'));
 resgatar.type='button';resgatar.disabled=true;resgatar.className='daily-resgatar';
 resgatar.onclick=async()=>{
  if(resgatar.disabled)return;
  resgatar.disabled=true;
  const divisao=escolhaAtual();
  const r=await acao({type:'resgatarRecompensaDiaria',...(divisao?{escolha:divisao}:{})});
  status.textContent=tDaily(r?.ok?'confirmacao':r?.codigo??'indisponivel');
  if(!r?.ok)resgatar.disabled=!estado?.disponivel;
 };
 status.setAttribute('role','status');
 // Dia de escolha (dia 1): um controle deslizante divide o total entre os dois itens; a soma sempre fecha o total.
 const escolha=el('div',null,'daily-escolha'),deslizante=el('input'),rotulos=el('div',null,'daily-escolha-rotulos');
 deslizante.type='range';deslizante.min='0';deslizante.step='1';deslizante.setAttribute('aria-label',tDaily('dividir'));
 escolha.hidden=true;escolha.append(el('strong',tDaily('dividir')),deslizante,rotulos);
 let regraEscolha=null;
 const escolhaAtual=()=>{
  if(!regraEscolha)return null;
  const [a,b]=regraEscolha.itens,qa=Number(deslizante.value);
  return {[a]:qa,[b]:regraEscolha.total-qa};
 };
 const mostrarEscolha=()=>{const e=escolhaAtual();if(e)rotulos.replaceChildren(...Object.entries(e).map(([id,q])=>el('span',q+' × '+nomeItem(id))));};
 deslizante.oninput=mostrarEscolha;
 resumo.append(relogio);
 container.append(resumo,el('h3',tDaily('frequencia')),frequencia,el('h3',tDaily('ciclo')),ciclo,resgatar,status,escolha);
 let estado,base=0,assinatura='';
 function atualizarRelogio(){
  if(!estado)return;
  const restante=Math.max(0,Math.ceil((estado.renovaEm-estado.agora-(performance.now()-base))/1000));
  const partes=[Math.floor(restante/3600),Math.floor(restante/60)%60,restante%60];
  relogio.textContent=tDaily('tempo')+' '+partes.map(n=>String(n).padStart(2,'0')).join(':');
 }
 function cartao(titulo,icone,principal,chave,descricao){
  const c=el('article',null,'daily-cartao'),arte=el('span',null,'daily-arte'),img=el('img');
  img.src=icone;img.alt='';c.dataset.estado=chave;c.title=descricao;
  img.width=36;img.height=36;
  arte.append(img);
  c.tabIndex=0;c.setAttribute('aria-label',descricao);
  c.append(el('small',titulo),arte,el('strong',principal),el('small',(chave==='resgatada'?'✓ ':'')+tDaily(chave)));
  return c;
 }
 const timer=setInterval(atualizarRelogio,1000);
 return { fechar(){clearInterval(timer);}, atualizar(premio){
  if(!premio)return;
  estado=premio;base=performance.now();atualizarRelogio();
  const {agora,...dados}=premio,sig=JSON.stringify(dados);
  if(sig===assinatura)return;
  assinatura=sig;
  resumo.replaceChildren(...[['atual',premio.sequencia],['recorde',premio.recorde],['ciclos',premio.ciclos]]
   .map(([id,n])=>el('span',tDaily(id)+' · '+n)),relogio);
  frequencia.replaceChildren(...premio.marcos.map(m=>{
   const rotulo=tDaily(m.tipo),valor='+'+m.valor+'%',ativo=premio.sequencia>=m.dias&&m.tipo!=='hp'&&Boolean(premio.bonus[m.tipo]);
   return cartao(tDaily('dia')+' '+m.dias,icones[m.tipo],rotulo+' '+valor,ativo?'ativo':'bloqueado',
    rotulo+' '+valor+' · '+tDaily('dia')+' '+m.dias+(m.tipo==='hp'?' · '+tDaily('semHp'):''));
  }));
  const dia=premio.resgatada?premio.diaCiclo:premio.proximo;
  ciclo.replaceChildren(...premio.ciclo.map((r,i)=>{
   const n=i+1,e=n===dia?(premio.resgatada?'resgatada':'disponivel'):n<dia?'resgatada':'bloqueado';
   const itens=Object.entries(r.itens??{}).map(([id,q])=>q+' × '+nomeItem(id));
   const valor=r.escolha?r.escolha.total+' × '+tDaily('pocoes'):r.cardsPrey?r.cardsPrey+' × Prey Card':r.pontoTreino?tDaily('pontoTreino'):r.zeni?r.zeni+' Z':r.xp?'+'+r.xp.percentual+'% XP · '+r.xp.duracaoMs/60000+' min':itens.length>1
    ?tDaily('suprimentos')+' · '+Object.values(r.itens).reduce((a,b)=>a+b,0)+' '+tDaily('itens'):itens[0];
   const descricao=r.escolha?valor+' ('+r.escolha.itens.map(nomeItem).join(' / ')+')':itens.join(' · ')||valor;
   return cartao(tDaily('dia')+' '+n,r.icone,valor,e,descricao+' · '+tDaily(e));
  }));
  resgatar.disabled=!premio.disponivel;
  const regra=premio.disponivel?premio.ciclo[premio.proximo-1]?.escolha:null;
  if(regra&&(!regraEscolha||regraEscolha.total!==regra.total)){
   deslizante.max=String(regra.total);deslizante.value=String(Math.floor(regra.total/2));
  }
  regraEscolha=regra??null;escolha.hidden=!regra;
  // O controle fica logo acima do botão, só no dia de escolha.
  if(regra&&escolha.nextSibling!==resgatar&&container.insertBefore)container.insertBefore(escolha,resgatar);
  mostrarEscolha();
 }};
}
