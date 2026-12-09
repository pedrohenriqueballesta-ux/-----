import { inteiro } from './registro.mjs';

export const SALA_DO_TEMPO_ID='sala-do-tempo';
export const DURACAO_SALA_DO_TEMPO_MS=30*60*1000;
const ORIGEM_SERVIDOR=Symbol('onda confirmada pela instância');
const ONDAS='especial-ondas';

export function definirSalaDoTempo(config,instancias) {
  if(config?.habilitada!==true) return null;
  if(!['reservar','reconectar','liberar'].every(k=>typeof instancias?.[k]==='function')
    || typeof config.chaveTentativa!=='function' || !inteiro(config.prazoReconexaoMs,0,DURACAO_SALA_DO_TEMPO_MS)) {
    throw new Error('Sala do Tempo exige adaptador de instância, chave diária e prazo de reconexão.');
  }
  return {
    id:SALA_DO_TEMPO_ID,categoria:'desafio',modalidade:'individual',
    nome:{'pt-BR':'Sala do Tempo',en:'Time Chamber',es:'Habitación del Tiempo'},
    descricao:{'pt-BR':'Conclua o máximo de ondas em até 30 minutos.',
      en:'Clear as many waves as possible in up to 30 minutes.',
      es:'Completa tantas oleadas como puedas en hasta 30 minutos.'},
    duracaoMs:DURACAO_SALA_DO_TEMPO_MS,aberturaMs:60_000,anuncioMs:60_000,
    prazoReconexaoMs:config.prazoReconexaoMs,pesos:{[ONDAS]:1},
    validarContribuicao:({p,tipo,valor,contexto})=>
      tipo===ONDAS && valor===1 && contexto?.origem===ORIGEM_SERVIDOR && contexto.onda===ondasConcluidas(p)+1,
  };
}

export function ondasConcluidas(participante) {
  return participante?.bruto?.[ONDAS]??0;
}

// Chamada interna do futuro controlador: somente após eliminar a onda inteira da instância.
export function contribuicaoDaOnda({ocorrencia,personagem,instancia,onda}) {
  if(typeof instancia!=='string' || !instancia || !inteiro(onda,1,1e9)) return null;
  return {ocorrencia,personagem,tipo:ONDAS,id:'onda-'+onda,valor:1,
    contexto:{origem:ORIGEM_SERVIDOR,instancia,onda}};
}
