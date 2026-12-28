import { listarTasks, tasksHunt } from './tasks-hunt.mjs';
import { CHEFES_TASK } from './chefes-task.mjs';
import { xpForLevel } from './progressao.mjs';
import {registrarAtividadePasse} from './battle-pass.mjs';
import {mochilaComporta} from '../nucleo/characters.mjs';
import {creditarZeni,saldoReal,MAX_ZENI_NORMAL} from './itens-negociaveis.mjs';
import {listarSagaCell,entregarEtapaSaga} from './saga-cell.mjs';
import {listarSagaAndroides,entregarTaskAndroides,aceitarTaskAndroides,ID_TASK_ANDROIDES} from './saga-androides.mjs';

const numero=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,1e9):0;
// Meta antiga de task que mudou (22/12/2026: Porunga 2.000 → 5.000). Save de antes da mudança com a meta antiga batida
// continua com a task pronta para resgatar.
const META_ANTIGA={'task-dificil':2000};
export function restaurarMissoes(v){
 const idsValidos=new Set(tasksHunt().map(m=>m.id));
 const resgatadas=new Set((Array.isArray(v?.resgatadas)?v.resgatadas:[]).filter(id=>idsValidos.has(id)));
 const saveAntigo=!v?.chefesTaskEncontros;
 const contagem=t=>{const n=numero(v.tasksAtivas[t.id]);return saveAntigo&&n>=(META_ANTIGA[t.id]??Infinity)?t.meta:Math.min(t.meta,n);};
 const tasksAtivas=Object.fromEntries(tasksHunt()
  .filter(t=>Object.hasOwn(v?.tasksAtivas??{},t.id)&&(t.repetivel||!resgatadas.has(t.id)))
  .map(t=>[t.id,t.id==='task-vegeta-planicies' && v.alvoPlaniciesVermelhas!==t.tipo ? 0 : contagem(t)]));
 const acompanhada=/^saga-(cell-[1-5]|androides-1)$/.test(v?.acompanhada)||Object.hasOwn(tasksAtivas,v?.acompanhada);
 const chefesTaskVencidos = CHEFES_TASK.map(c=>c.type).filter(tipo=>Array.isArray(v?.chefesTaskVencidos)&&v.chefesTaskVencidos.includes(tipo));
 // Chefe de task repetível: encontros ainda por vencer (um por conclusão). Save antigo: o encontro que a regra de antes
 // ainda devia (task cumprida ou resgatada e chefe nunca vencido) vira 1.
 const chefesTaskEncontros=Object.fromEntries(CHEFES_TASK.filter(c=>c.repetivel).map(c=>{
  const id='task-'+c.area;
  // Chefe que virou repetível depois (Neva, 28/12/2026): o save ainda não tem o contador dele e segue a mesma regra.
  const n=saveAntigo||!Object.hasOwn(v.chefesTaskEncontros,c.type)?Number(!chefesTaskVencidos.includes(c.type)&&(resgatadas.has(id)||tasksAtivas[id]>=tasksHunt().find(t=>t.id===id).meta))
   :numero(v.chefesTaskEncontros[c.type]);
  return [c.type,n];
 }));
 const s={resgatadas:[...resgatadas],tasksAtivas,alvoPlaniciesVermelhas:'hatchiyack',chefesTaskVencidos,chefesTaskEncontros,acompanhada:acompanhada?v.acompanhada:null};
 s.ultimoResgateDiario=Number.isSafeInteger(v?.ultimoResgateDiario)?v.ultimoResgateDiario:null;
 return s;
}
export function listarMissoes(p){
 const sagas=[...listarSagaAndroides(p),...listarSagaCell(p)]
  .map(m=>({...m,acompanhada:p.missoes.acompanhada===m.id}));
 return [...sagas,...listarTasks(p)];
}
export function resgatarMissao(g,p,id){
 const m=listarMissoes(p).find(m=>m.id===id);if(!m||m.estado!=='concluida')return{ok:false,reason:'Missão indisponível para resgate.'};
 if(p.godmode)return{ok:false,reason:'Desative o God Mode para resgatar recompensas.'};
 const r=m.recompensa,itens=r.itens||{};
 if(saldoReal(p)+(r.zeni||0)>MAX_ZENI_NORMAL||(Object.keys(itens).length && !mochilaComporta(p,itens)))return{ok:false,reason:'Libere espaço na mochila ou na carteira para receber a recompensa.'};
 if(m.categoria==='saga'){const r=id===ID_TASK_ANDROIDES?entregarTaskAndroides(p):entregarEtapaSaga(p,id);if(!r.ok)return r;if(r.aviso)g.notify(p,r.aviso);}
 else if(!p.missoes.resgatadas.includes(id))p.missoes.resgatadas.push(id);
 if (m.categoria==='task') {
  delete p.missoes.tasksAtivas[id];
  if (p.missoes.acompanhada===id) p.missoes.acompanhada=null;
 }
 if(r.zeni)creditarZeni(p,r.zeni);for(const[k,q]of Object.entries(itens))p.inventory[k]=(p.inventory[k]||0)+q;
 registrarAtividadePasse(p,'missoes',1,g.agora());
 if(r.niveisXp)g.awardXp(p,Math.round(xpForLevel(p.level)*r.niveisXp),false,false);
 else if(r.xp)g.awardXp(p,r.xp);
 // Etapa repetida da Saga do Cell (sem recompensa): avisa só que a etapa foi concluída.
 // Task repetida com recompensa só na primeira vez (Yamcha, Porunga, Neva): só avisa a conclusão.
 g.notify(p,(r.zeni||r.xp||r.niveisXp||Object.keys(itens).length?'Recompensa recebida: ':m.categoria==='task'?'Task concluída: ':'Etapa concluída: ')+m.nome+'.');return{ok:true};
}
// Task que precisa ser aceita antes de contar (Saga dos Androides, 26/11/2026).
export function aceitarMissao(g,p,id){
 if(id!==ID_TASK_ANDROIDES)return{ok:false,reason:'Esta missão não precisa ser aceita.'};
 const r=aceitarTaskAndroides(p);if(r.ok)g.notify(p,r.aviso);return r;
}
