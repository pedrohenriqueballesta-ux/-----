import {confirmarNoJogo} from './confirmacao.mjs';
import {el,botao,selecionar,barra,recompensa,artigo,numero} from './hud-elementos.mjs';
import {avaliarResgateLote} from '../../shared/sistemas/resgate-lote.mjs';
import {areaPorId} from '../../shared/nucleo/config.mjs';
const estados={disponivel:'Disponível',andamento:'Em andamento',concluida:'Concluída',resgatada:'Recompensa resgatada',bloqueada:'Bloqueada'};
// Sem recompensa (saga ou task repetida, 20/12/2026), a etapa só se conclui: nada de "Resgatar recompensa".
const temRecompensa=m=>{const r=m.recompensa||{};return !!(r.zeni||r.xp||r.niveisXp||Object.keys(r.itens||{}).length);};
const estadoDe=m=>m.estado==='resgatada'&&!temRecompensa(m)?'Concluída':estados[m.estado];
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
  if(capacidade.lotara&&!await confirmarNoJogo({titulo:'Mochila cheia',texto:'As recompensas vão preencher toda a capacidade da mochila. Deseja continuar?',confirmar:'Resgatar'}))return;
  resgatando=true;resgatarTudo.disabled=true;
  try{for(const m of prontas){const r=await acao({type:'resgatarMissao',id:m.id});if(!r?.ok)break;}}
  finally{resgatando=false;resgatarTudo.disabled=!exibidas().some(m=>m.estado==='concluida');}
 };
 function cartao(m) {
  const a=artigo(m.nome,m.descricao);
  a.dataset.missao=m.id;
  const taskDeHunt=m.categoria==='task';
  const categoria=taskDeHunt?'Task de hunt':'Saga';
  a.append(el('small',estadoDe(m)+' · '+categoria));
  if(m.categoria==='saga'&&Number.isInteger(m.etapa))a.append(el('small','Etapa '+(m.etapa+1)));
  if(m.categoria==='saga'){
   const area=areaPorId(m.area);
   if(area?.nivel)a.append(el('small',`${area.name} · Níveis ${area.nivel.join('–')}`));
  }
  const podeAcompanhar=!taskDeHunt||['andamento','concluida'].includes(m.estado);
  if(podeAcompanhar) a.append(barra(m.progresso,m.meta),el('p',m.progresso+' / '+m.meta));
  if(m.bloqueio)a.append(el('p',m.bloqueio));
  a.append(recompensa(m.recompensa));
  botoes(m,a);
  return a;
 }
 // Botões de uma task ou etapa de saga (aceitar, resgatar, acompanhar).
 function botoes(m,destino){
  const taskDeHunt=m.categoria==='task';
  const podeAcompanhar=!taskDeHunt||['andamento','concluida'].includes(m.estado);
  if(m.estado==='disponivel'&&(taskDeHunt||m.aceitar&&!m.aceita)){
   destino.append(botao('Aceitar task',()=>acao({type:taskDeHunt?'aceitarTask':'aceitarMissao',id:m.id})));
  }else if(m.estado==='concluida'){
   destino.append(botao(temRecompensa(m)?'Resgatar recompensa':m.etapa!==undefined?'Concluir etapa':'Concluir',()=>acao({type:'resgatarMissao',id:m.id})));
  }
  if(podeAcompanhar)destino.append(botao(m.acompanhada?'Parar acompanhamento':'Acompanhar',()=>acao({type:'acompanharMissao',id:m.acompanhada?null:m.id})));
 }
 // Uma saga inteira num só cartão (Pedro, 18/12/2026): separadas em cartões, as etapas pareciam coisas diferentes.
 // Etapas já resgatadas ficam resumidas, a atual mostra uma barra por monstro ou chefe e as seguintes aparecem bloqueadas.
 // Saga dos Androides (20/12/2026): passos até o Super C17 na Sala Infernal, com os fragmentos e as passagens.
 function caminho(c){
  const caixa=el('div',null,'saga-caminho');
  const passos=el('ol');for(const p of c.passos)passos.append(el('li',p));
  const linha=el('div',null,'saga-objetivo');
  linha.append(el('span','Fragmentos do Inferno'),el('span',numero(Math.min(c.fragmentos,c.meta))+' / '+numero(c.meta)),barra(Math.min(c.fragmentos,c.meta),c.meta));
  if(c.fragmentos>=c.meta)linha.dataset.feito='';
  caixa.append(el('strong',c.titulo),passos,linha,
   el('small',(c.fragmentos>c.meta?'Fragmentos na mochila: '+numero(c.fragmentos)+' · ':'')+'Passagens Infernais na mochila: '+numero(c.passagens)),
   el('p',c.nota,'saga-caminho-nota'));
  return caixa;
 }
 function cartaoSaga(nome,etapas){
  const a=el('article',null,'hud-card saga-cartao');
  const feitas=etapas.filter(m=>m.estado==='resgatada').length;
  a.append(el('h3',nome),el('small',feitas===etapas.length?'Saga concluída':`Etapa ${Math.min(feitas+1,etapas.length)} de ${etapas.length}`),barra(feitas,etapas.length));
  const lista=el('ol',null,'saga-etapas');
  for(const m of etapas){
   const li=el('li',null,'saga-etapa');li.dataset.estado=m.estado;li.dataset.missao=m.id;
   const titulo=el('div',null,'saga-etapa-titulo');
   titulo.append(el('strong',(m.estado==='resgatada'?'✓ ':m.estado==='bloqueada'?'🔒 ':'')+(etapas.length>1?'Etapa '+((m.etapa??0)+1)+' · ':'')+(m.etapaNome||m.nome)),el('span',estadoDe(m)));
   li.append(titulo);
   if(m.estado!=='resgatada'){
    li.append(el('p',m.descricao));
    const area=areaPorId(m.area);
    if(area?.nivel)li.append(el('small',`${area.name} · Níveis ${area.nivel.join('–')}`));
    if(m.caminho)li.append(caminho(m.caminho));
   }
   if(['disponivel','andamento','concluida'].includes(m.estado)){
    for(const o of m.objetivos??[]){
     const linha=el('div',null,'saga-objetivo');
     linha.append(el('span',o.nome),el('span',numero(o.atual)+' / '+numero(o.meta)),barra(o.atual,o.meta));
     if(o.atual>=o.meta)linha.dataset.feito='';
     li.append(linha);
    }
    if(!m.objetivos)li.append(barra(m.progresso,m.meta),el('p',m.progresso+' / '+m.meta));
    if(m.bloqueio)li.append(el('p',m.bloqueio));
    li.append(recompensa(m.recompensa));
    const acoes=el('div',null,'hud-acoes');botoes(m,acoes);li.append(acoes);
   }else if(m.estado==='bloqueada')li.append(recompensa(m.recompensa));
   lista.append(li);
  }
  a.append(lista);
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
   // O filtro de estado escolhe quais sagas aparecem; dentro do cartão vão todas as etapas.
   const sagas=[...new Set(missoes.map(m=>m.saga))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
   lista.replaceChildren(...sagas.map(s=>cartaoSaga(s,atividades().filter(m=>m.categoria==='saga'&&m.saga===s).toSorted((a,b)=>(a.etapa??0)-(b.etapa??0)))));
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
