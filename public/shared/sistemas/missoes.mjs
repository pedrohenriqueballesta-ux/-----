import { listarTasks, tasksHunt } from './tasks-hunt.mjs';
import {registrarAtividadePasse} from './battle-pass.mjs';
import {mochilaComporta} from '../nucleo/characters.mjs';
import {RECOMPENSA_PATRULHA} from './catalogo-itens.mjs';
import {creditarZeni,saldoReal,MAX_ZENI_NORMAL} from './itens-negociaveis.mjs';
import {listarSagaCell,entregarEtapaSaga} from './saga-cell.mjs';
import {listarSagaAndroides,entregarTaskAndroides,aceitarTaskAndroides,ID_TASK_ANDROIDES} from './saga-androides.mjs';
import {nivelDaTecnica,tecnicaPorId} from '../tecnicas/barra-tecnicas.mjs';
import {vocacaoDoPersonagem} from './vocacoes.mjs';

const marcosPorVocacao = {
 goku: [
  ['primeiros-passos', 'Primeiros passos', 'skill:kame'],
  ['dominio-ki', 'Domínio do Ki', 'form:ssj']
 ],
 vegeta: [
  ['vegeta-galick-gun', 'Galick Gun', 'skill:galick'],
  ['vegeta-super-saiyajin', 'Super Saiyajin de Vegeta', 'form:ssj']
 ],
 boo: [
  ['boo-raio-de-chocolate', 'Raio de Chocolate', 'skill:chocolateBeam'],
  ['boo-evil-boo', 'Evil Boo', 'form:evilBoo']
 ],
 piccolo: [
  ['piccolo-makankosappo', 'Makankosappo', 'skill:makankosappo'],
  ['piccolo-fusao-nail', 'Fusão com Nail', 'form:fusaoNail']
 ]
};
const recompensasPrincipais = [{zeni:30,xp:10},{zeni:60,xp:20}];
const missoesDeVocacao = Object.fromEntries(Object.entries(marcosPorVocacao).map(([vocacao, marcos]) => [
 vocacao, marcos.map(([id, nome, tecnicaId], indice) => {
  const tecnica = tecnicaPorId(tecnicaId);
  const meta = nivelDaTecnica(tecnica, vocacao);
  return {
   id, nome, vocacao, categoria:'principal', evento:'nivel', meta,
   descricao:`Alcance o nível ${meta} para desbloquear ${tecnica.nome}.`,
   requer:marcos[indice-1]?.[0], recompensa:recompensasPrincipais[indice]
  };
 })
]));

const MISSOES_GERAIS=Object.freeze([
 {id:'patrulha-inicial',nome:'Primeira patrulha',categoria:'secundaria',descricao:'Derrote 12 inimigos para receber a Armadura e as Botas de Patrulha (nível 5).',evento:'kills',meta:12,recompensa:{itens:RECOMPENSA_PATRULHA}},
 {id:'defensor',nome:'Defensor dos campos',categoria:'secundaria',descricao:'Derrote 20 inimigos.',evento:'kills',meta:20,recompensa:{zeni:50}},
 {id:'coletor',nome:'Recursos da expedição',categoria:'secundaria',descricao:'Recolha 10 drops deixados pelos inimigos.',evento:'coleta',meta:10,recompensa:{zeni:25,itens:{ki:1}}},
 {id:'caca-diaria',nome:'Caçada diária',categoria:'diaria',descricao:'Derrote 15 inimigos hoje (UTC).',evento:'kills',meta:15,recompensa:{zeni:40,xp:15}},
 {id:'tecnicas-diarias',nome:'Treino de técnicas',categoria:'diaria',descricao:'Ative 20 técnicas com sucesso hoje (UTC).',evento:'skills',meta:20,recompensa:{zeni:25}},
 {id:'coleta-diaria',nome:'Suprimentos do dia',categoria:'diaria',descricao:'Recolha 5 drops hoje (UTC).',evento:'coleta',meta:5,recompensa:{itens:{food:2}}},
 {id:'caca-semanal',nome:'Expedição semanal',categoria:'semanal',descricao:'Derrote 200 inimigos nesta semana (segunda-feira, UTC).',evento:'kills',meta:200,recompensa:{zeni:300,xp:100}},
 {id:'chefe-semanal',nome:'Desafio dos chefes',categoria:'semanal',descricao:'Derrote um chefe raro nesta semana.',evento:'bosses',meta:1,recompensa:{zeni:200,itens:{seed15:1}}}
]);
export const MISSOES = Object.freeze([...Object.values(missoesDeVocacao).flat(), ...MISSOES_GERAIS]);
const missoesDaVocacao = vocacao => MISSOES.filter(m => !m.vocacao || m.vocacao === vocacao);
const numero=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,1e9):0;
const contagens=v=>Object.fromEntries(['coleta','skills','kills','bosses'].map(k=>[k,numero(v?.[k])]));
export function periodos(agora=Date.now()){const dia=Math.floor(agora/86400000);return{diaria:dia,semanal:Math.floor((dia+3)/7)};}
export function restaurarMissoes(v,agora=Date.now(),vocacao='goku'){
 const chaves=periodos(agora);
 const missoes=missoesDaVocacao(vocacao);
 const idsValidos=new Set([...missoes,...tasksHunt()].map(m=>m.id));
 const ids=lista=>(Array.isArray(lista)?lista:[]).filter(id=>idsValidos.has(id));
 const resgatadas=new Set(ids(v?.resgatadas));
 // Saves antigos podiam resgatar a recompensa de Goku em qualquer vocação.
 if(vocacao!=='goku'&&Array.isArray(v?.resgatadas)){
  missoesDeVocacao.goku.forEach((antiga,indice)=>{
   const equivalente=missoesDeVocacao[vocacao]?.[indice];
   if(equivalente&&v.resgatadas.includes(antiga.id))resgatadas.add(equivalente.id);
  });
 }
 const tasksAtivas=Object.fromEntries(tasksHunt()
  .filter(t=>Object.hasOwn(v?.tasksAtivas??{},t.id)&&!resgatadas.has(t.id))
  .map(t=>[t.id,Math.min(t.meta,numero(v.tasksAtivas[t.id]))]));
 const acompanhada=missoes.some(m=>m.id===v?.acompanhada)||/^saga-(cell-[1-5]|androides-1)$/.test(v?.acompanhada)||Object.hasOwn(tasksAtivas,v?.acompanhada);
 const s={total:contagens(v?.total),resgatadas:[...resgatadas],tasksAtivas,acompanhada:acompanhada?v.acompanhada:null};
 for(const c of ['diaria','semanal'])s[c]=v?.[c]?.chave===chaves[c]?{chave:chaves[c],contagens:contagens(v[c].contagens),resgatadas:ids(v[c].resgatadas)}:{chave:chaves[c],contagens:contagens(),resgatadas:[]};
 return s;
}
export function renovarMissoes(p,agora=Date.now()){
 const chaves=periodos(agora);for(const c of ['diaria','semanal'])if(p.missoes[c].chave!==chaves[c])p.missoes[c]={chave:chaves[c],contagens:contagens(),resgatadas:[]};
}
export function registrarMissao(p,evento,valor=1,agora=Date.now()){
 registrarAtividadePasse(p,evento,valor,agora);
 renovarMissoes(p,agora);if(p.godmode||!Object.hasOwn(p.missoes.total,evento)||!Number.isSafeInteger(valor)||valor<1)return;
 for(const c of [p.missoes.total,p.missoes.diaria.contagens,p.missoes.semanal.contagens])c[evento]=Math.min(1e9,c[evento]+valor);
}
export function listarMissoes(p,agora=Date.now()){
 renovarMissoes(p,agora);
 const missoes=missoesDaVocacao(vocacaoDoPersonagem(p).id);
 return [...listarSagaAndroides(p),...listarSagaCell(p),...missoes.map(m=>{const periodo=p.missoes[m.categoria],resgatadas=periodo?.resgatadas||p.missoes.resgatadas;
 const progresso=Math.min(m.meta,m.evento==='nivel'?(p.levelReal??p.level):periodo?periodo.contagens[m.evento]:m.evento==='kills'?p.kills:p.missoes.total[m.evento]);
 const bloqueada=m.requer&&!p.missoes.resgatadas.includes(m.requer),resgatada=resgatadas.includes(m.id);
 return{...m,progresso,estado:resgatada?'resgatada':bloqueada?'bloqueada':progresso>=m.meta?'concluida':progresso?'andamento':'disponivel',acompanhada:p.missoes.acompanhada===m.id};}),...listarTasks(p)].map(m=>m.categoria==='saga'?{...m,acompanhada:p.missoes.acompanhada===m.id}:m);
}
export function resgatarMissao(g,p,id){
 const m=listarMissoes(p,g.agora()).find(m=>m.id===id);if(!m||m.estado!=='concluida')return{ok:false,reason:'Missão indisponível para resgate.'};
 if(p.godmode)return{ok:false,reason:'Desative o God Mode para resgatar recompensas.'};
 const r=m.recompensa,itens=r.itens||{};
 if(saldoReal(p)+(r.zeni||0)>MAX_ZENI_NORMAL||(Object.keys(itens).length && !mochilaComporta(p,itens)))return{ok:false,reason:'Libere espaço na mochila ou na carteira para receber a recompensa.'};
 if(m.categoria==='saga'){const r=id===ID_TASK_ANDROIDES?entregarTaskAndroides(p):entregarEtapaSaga(p,id);if(!r.ok)return r;if(r.aviso)g.notify(p,r.aviso);}
 else (p.missoes[m.categoria]?.resgatadas||p.missoes.resgatadas).push(id);
 if (m.categoria==='task') {
  delete p.missoes.tasksAtivas[id];
  if (p.missoes.acompanhada===id) p.missoes.acompanhada=null;
 }
 if(r.zeni)creditarZeni(p,r.zeni);for(const[k,q]of Object.entries(itens))p.inventory[k]=(p.inventory[k]||0)+q;
 registrarAtividadePasse(p,'missoes',1,g.agora());
 if(r.xp)g.awardXp(p,r.xp);g.notify(p,'Recompensa recebida: '+m.nome+'.');return{ok:true};
}
// Task que precisa ser aceita antes de contar (Saga dos Androides, 26/11/2026).
export function aceitarMissao(g,p,id){
 if(id!==ID_TASK_ANDROIDES)return{ok:false,reason:'Esta missão não precisa ser aceita.'};
 const r=aceitarTaskAndroides(p);if(r.ok)g.notify(p,r.aviso);return r;
}
