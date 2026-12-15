import { randomUUID } from 'node:crypto';
import { mochilaComporta, reconciliarSlots, atualizarCapacidade } from '../../public/shared/nucleo/characters.mjs';
import { CONFIG } from '../../public/shared/nucleo/config.mjs';
import { ITENS_NEGOCIAVEIS, creditarZeni } from '../../public/shared/sistemas/itens-negociaveis.mjs';
import { idValido } from './registro.mjs';
import { criacaoConfiavel } from './condecoracoes.mjs';

export const EVENTO_TESTE = {
  id:'diagnostico-eventos', categoria:'diagnostico', modalidade:'publico', max:12, teste:true,
  nome:'Diagnóstico de eventos', descricao:'Ocorrência administrativa sem recompensas.',
  anuncioMs:20_000, aberturaMs:20_000, duracaoMs:60_000, validarContribuicao:({contexto})=>contexto?.simulador===true,
};

export function pessoaDosEventos(conta,p,teste=false) {
  const personagem=conta.personagens.find(c=>c.id===p.personagemId);
  return {
    conta:conta.id, personagem:p.personagemId, name:p.name, nivel:p.levelReal??p.level, planet:p.planet,
    area:p.area, x:p.x, y:p.y, vivo:p.hp>0, connected:p.connected, godmode:p.godmode, teste, contaDeTeste:conta.usuario==='dev',
    criadoEm:criacaoConfiavel(conta,personagem,Date.now()), estatisticas:{nivel:p.levelReal??p.level,abatesCacador:p.abatesCacador,abatesChefesRarosHunt:p.abatesChefesRarosHunt,bestiario:{...p.bestiarioAbates},frequenciaDiaria:conta.dailyReward?.recorde??0},
  };
}

export function prepararEntrega(game,p,premios) {
  const campos=['xp','level','hp','ki','stats','bonusPremium','barraTecnicas','inventory','slots','zeni'];
  const antes=Object.fromEntries(campos.map(k=>[k,p[k]]));
  const jogador={...p,...structuredClone(antes)}, itens={};
  const calculo=Object.assign(Object.create(game),{emit(){},notify(){},telemetria:null,nivelConfirmado:null});
  for (const r of premios) {
    if (r.tipo==='zeni') {
      if (!creditarZeni(jogador,r.quantidade)) return {ok:false,codigo:'limiteZeni'};
    } else if (r.tipo==='xp') calculo.awardXp(jogador,r.quantidade);
    else if (['equipamento','consumivel','material','bau','item'].includes(r.tipo)
      && Object.hasOwn(ITENS_NEGOCIAVEIS,r.item) && Object.hasOwn(CONFIG.itemWeights,r.item)) {
      itens[r.item]=(itens[r.item]??0)+r.quantidade;
    } else return {ok:false,codigo:'entregaPendente'};
  }
  if (Object.keys(itens).length) {
    if (!mochilaComporta(jogador,itens)) return {ok:false,codigo:'mochila'};
    for (const [id,quantidade] of Object.entries(itens)) jogador.inventory[id]=(jogador.inventory[id]??0)+quantidade;
    reconciliarSlots(jogador);
    atualizarCapacidade(jogador);
  }
  return {
    ok:true,
    aplicar:()=>{for (const campo of campos) p[campo]=jogador[campo];},
    desfazer:()=>Object.assign(p,antes),
  };
}

export function processarEventos(eventos,game,conta,p,d,{admin,simulador}) {
  const pessoa=pessoaDosEventos(conta,p,simulador&&admin);
  const operacao=d.operacao??'listar';
  if (operacao==='listar') return eventos.resumo(pessoa);
  if (['entrar','sair','resgatar'].includes(operacao)) {
    if (typeof d.id!=='string' || d.id.length>370 || conta.usuario==='dev' && !pessoa.teste) return {ok:false,codigo:'indisponivel'};
    if (operacao==='entrar') return eventos.entrar(d.id,pessoa);
    if (operacao==='sair') return eventos.sair(d.id,pessoa);
    return eventos.resgatar(d.id,pessoa,premios=>({
      ...prepararEntrega(game,p,premios),pessoaAposEntrega:()=>pessoaDosEventos(conta,p),
    }));
  }
  if (!admin) return {ok:false,codigo:'permissao'};
  if (operacao==='adminListar') return eventos.inspecionar();
  if (operacao==='adminCancelar' && typeof d.id==='string') return eventos.cancelar(d.id);
  if (['adminIniciar','adminTeste'].includes(operacao)) {
    if (operacao==='adminTeste' && !simulador) return {ok:false,codigo:'permissao'};
    const def=eventos.registro.get(operacao==='adminTeste'?EVENTO_TESTE.id:d.id);
    if (!def || def.agenda.tipo!=='manual' || (!!def.teste)!==(operacao==='adminTeste')) return {ok:false,codigo:'indisponivel'};
    const resultado=eventos.agendar(def.id,{inicio:eventos.agora()+Math.max(def.aberturaMs,2000)});
    if (resultado.ok) eventos.tick();
    return resultado;
  }
  if (operacao==='adminSimular' && simulador) {
    const o=eventos.ocorrencia(d.id);
    if (!o?.teste) return {ok:false,codigo:'indisponivel'};
    if (o.estado==='OPEN') {
      const id=randomUUID();
      return eventos.entrar(o.id,{...pessoa,conta:id,personagem:id,name:'Participante de diagnóstico',godmode:false,connected:true,vivo:true,nivel:1},{simulado:true});
    }
    if (o.estado==='ACTIVE') {
      let registrados=0;
      for (const participante of Object.values(o.participantes).filter(p=>p.simulado)) {
        if (eventos.contribuir({ocorrencia:o.id,personagem:participante.personagem,tipo:'objetivos',id:'diagnostico',valor:1,contexto:{simulador:true}})) registrados++;
      }
      return {ok:true,registrados};
    }
  }
  return {ok:false,codigo:'indisponivel'};
}
