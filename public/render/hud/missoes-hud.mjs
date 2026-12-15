import {el,botao,selecionar,barra,recompensa,artigo} from './hud-elementos.mjs';
import {avaliarResgateLote} from '../../shared/sistemas/resgate-lote.mjs';
import {areaPorId} from '../../shared/nucleo/config.mjs';
const estados={disponivel:'Disponível',andamento:'Em andamento',concluida:'Concluída',resgatada:'Recompensa resgatada',bloqueada:'Bloqueada'};
export function montarMissoes(container,{acao,avisar}){
 const filtro=selecionar([['task','Tasks de hunt'],['saga','Sagas']],'Categoria de task');
 const filtroSaga=selecionar([['','Todas as sagas']],'Qual saga');
 const filtroTasks=selecionar([['todas','Todas'],...Object.entries(estados)],'Estado das tasks');
 const lista=el('div',null,'hud-lista'),resgatarTudo=botao('Resgatar tudo');
 const controles=el('div',null,'missoes-controles');
 controles.append(filtro,filtroSaga,filtroTasks,resgatarTudo);
 container.append(controles,lista);
 let estado,assinatura='',sagasAnteriores='',resgatando=false;
 const atividades=()=>estado?.self.missoes??[];
 const exibidas=()=>atividades().filter(m=>{
  const categoria=filtro.value;
  const corresponde=categoria==='saga' ? m.categoria==='saga'&&(!filtroSaga.value||m.saga===filtroSaga.value)
   : m.categoria==='task';
  return corresponde&&(filtroTasks.value==='todas'||m.estado===filtroTasks.value);
 });
 resgatarTudo.onclick=async()=>{
  if(resgatando)return;
  const prontas=exibidas().filter(m=>m.estado==='concluida');if(!prontas.length)return;
  const p=estado.self,capacidade=avaliarResgateLote(prontas.map(m=>m.recompensa),p.weight,p.stats.capacity);
  if(capacidade.faltam>.0001){avisar?.(`Libere ${capacidade.faltam.toLocaleString('pt-BR',{maximumFractionDigits:2})} kg na mochila para resgatar todas as recompensas.`);return;}
  if(capacidade.lotara&&!confirm('As recompensas vão preencher toda a capacidade da mochila. Deseja continuar?'))return;
  resgatando=true;resgatarTudo.disabled=true;
  try{for(const m of prontas){const r=await acao({type:'resgatarMissao',id:m.id});if(!r?.ok)break;}}
  finally{resgatando=false;resgatarTudo.disabled=!exibidas().some(m=>m.estado==='concluida');}
 };
 function cartao(m) {
  const a=artigo(m.nome,m.descricao);
  a.dataset.missao=m.id;
  const taskDeHunt=m.categoria==='task';
  const categoria=taskDeHunt?'Task de hunt':'Saga';
  a.append(el('small',estados[m.estado]+' · '+categoria));
  if(m.categoria==='saga'&&Number.isInteger(m.etapa))a.append(el('small','Etapa '+(m.etapa+1)));
  if(m.categoria==='saga'){
   const area=areaPorId(m.area);
   if(area?.nivel)a.append(el('small',`${area.name} · Níveis ${area.nivel.join('–')}`));
  }
  const podeAcompanhar=!taskDeHunt||['andamento','concluida'].includes(m.estado);
  if(podeAcompanhar) a.append(barra(m.progresso,m.meta),el('p',m.progresso+' / '+m.meta));
  if(m.bloqueio)a.append(el('p',m.bloqueio));
  a.append(recompensa(m.recompensa));
  const podeAceitar=m.estado==='disponivel'&&(taskDeHunt||m.aceitar&&!m.aceita);
  if(podeAceitar){
   a.append(botao('Aceitar task',()=>acao({type:taskDeHunt?'aceitarTask':'aceitarMissao',id:m.id})));
  }else if(m.estado==='concluida'){
   const resgatar=botao('Resgatar recompensa',()=>acao({type:'resgatarMissao',id:m.id}));
   resgatar.disabled=m.estado!=='concluida';
   a.append(resgatar);
  }
  if(podeAcompanhar)a.append(botao(m.acompanhada?'Parar acompanhamento':'Acompanhar',()=>acao({type:'acompanharMissao',id:m.acompanhada?null:m.id})));
  return a;
 }
 function render(){
  filtroSaga.hidden=filtro.value!=='saga';
  if(!filtroSaga.hidden){
   const sagas=[...new Set(atividades().filter(m=>m.categoria==='saga'&&m.saga).map(m=>m.saga))]
    .sort((a,b)=>a.localeCompare(b,'pt-BR'));
   const chave=JSON.stringify(sagas);
   if(chave!==sagasAnteriores){
    const selecionada=filtroSaga.value;
    filtroSaga.replaceChildren(...selecionar([['','Todas as sagas'],...sagas.map(s=>[s,s])],'Qual saga').children);
    filtroSaga.value=sagas.includes(selecionada)?selecionada:'';
    sagasAnteriores=chave;
   }
  }
  const missoes=exibidas();
  const sig=JSON.stringify([filtro.value,filtroSaga.value,filtroTasks.value,missoes]);
  if(sig===assinatura)return;
  assinatura=sig;
  resgatarTudo.disabled=resgatando||!missoes.some(m=>m.estado==='concluida');
  if(!missoes.length){
   lista.replaceChildren(el('p','Nenhuma atividade neste filtro.'));
   return;
  }
  if(filtro.value==='saga'){
   const ordenadas=missoes.toSorted((a,b)=>a.saga.localeCompare(b.saga,'pt-BR')||(a.etapa??0)-(b.etapa??0));
   lista.replaceChildren(...ordenadas.map(cartao));
   return;
  }
  const grupos = new Map();
  for (const missao of missoes) {
   const area = areaPorId(missao.area);
   const hunt = area?.nivel ? area : null;
   if (!grupos.has(hunt)) grupos.set(hunt, []);
   grupos.get(hunt).push(missao);
  }
  const ordenados = [...grupos].sort(([a], [b]) => (a?.nivel[0] ?? Infinity) - (b?.nivel[0] ?? Infinity));
  lista.replaceChildren(...ordenados.flatMap(([hunt, missoes]) => {
   const cartoes = missoes.map(cartao);
   if (!hunt && grupos.size === 1) return cartoes;
   const grupo = el('section', null, 'hud-lista missoes-grupo');
   const titulo = hunt ? `${hunt.name} · Níveis ${hunt.nivel.join('–')}` : 'Missões gerais';
   grupo.append(el('h3', titulo), ...cartoes);
   return grupo;
  }));
 }
 filtro.onchange=filtroSaga.onchange=filtroTasks.onchange=render;
 return s=>{estado=s;render();};
}
